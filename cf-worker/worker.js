/* ==========================================================================
   長億高中國中部法庭模擬審判工作台 — Cloudflare Workers + SQLite Durable Objects
   - 支援 300+ 台學生平板透過 WebSocket Hibernation 毫秒級即時推播
   - 內嵌 SQLite 強一致性儲存，300 人同時送出留言／投票零衝突、零遺失
   - 資料庫層強制鎖定：
     1. 非教師身分留言一律鎖定 roleId = "passerby"（路人甲）
     2. Threads 認同／轉發／炎上以 PRIMARY KEY (topic_id, post_id, user_key) 強制每人每則限回應一次
   - 同時提供完整 HTTP REST API 作為備援，校園網路任何環境皆穩定可用
   ========================================================================== */

import { DurableObject } from "cloudflare:workers";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
};

const VALID_REACTIONS = new Set(["likes", "reposts", "anger"]);
const PRESENCE_TTL_MS = 95 * 1000;

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" }
  });
}

function safeId(raw, fallback = "default") {
  const s = String(raw || "").trim();
  if (!s) return fallback;
  return s.replace(/[^a-zA-Z0-9_\u4e00-\u9fff-]/g, "_").slice(0, 120) || fallback;
}

export class CourtRoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;

    // 讓 Cloudflare Edge 自動處理 ping/pong 心跳，不喚醒休眠中的 Durable Object
    if (typeof this.ctx.setWebSocketAutoResponse === "function" && typeof WebSocketRequestResponsePair === "function") {
      this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    }

    this._initSchema();
  }

  _initSchema() {
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS threads_posts (
        topic_id TEXT NOT NULL,
        post_id TEXT NOT NULL,
        role_id TEXT NOT NULL,
        author TEXT NOT NULL,
        author_key TEXT NOT NULL,
        class_code TEXT NOT NULL DEFAULT '',
        seat TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL DEFAULT '',
        gender TEXT NOT NULL DEFAULT '',
        grp TEXT NOT NULL DEFAULT '',
        is_teacher INTEGER NOT NULL DEFAULT 0,
        text TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (topic_id, post_id)
      );

      CREATE TABLE IF NOT EXISTS threads_reactions (
        topic_id TEXT NOT NULL,
        post_id TEXT NOT NULL,
        user_key TEXT NOT NULL,
        type TEXT NOT NULL,
        by_name TEXT NOT NULL DEFAULT '',
        class_code TEXT NOT NULL DEFAULT '',
        seat TEXT NOT NULL DEFAULT '',
        at INTEGER NOT NULL,
        PRIMARY KEY (topic_id, post_id, user_key)
      );

      CREATE TABLE IF NOT EXISTS whiteboard_votes (
        board_id TEXT NOT NULL,
        voter_key TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (board_id, voter_key)
      );

      CREATE TABLE IF NOT EXISTS revs (
        channel_key TEXT PRIMARY KEY,
        rev INTEGER NOT NULL DEFAULT 0,
        reset_at INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS presence (
        user_key TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        last_seen INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS kv_meta (
        k TEXT PRIMARY KEY,
        v TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_posts_topic_time ON threads_posts (topic_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_rx_topic ON threads_reactions (topic_id);
      CREATE INDEX IF NOT EXISTS idx_wb_board ON whiteboard_votes (board_id, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_presence_seen ON presence (last_seen);
    `);
  }

  _bumpRev(channelKey, resetAt = null) {
    const now = Date.now();
    const cur = this._getRev(channelKey);
    const nextReset = resetAt !== null ? resetAt : cur.resetAt;
    const nextV = Math.max(now, cur.v + 1);
    this.sql.exec(
      "INSERT INTO revs (channel_key, rev, reset_at) VALUES (?, ?, ?) ON CONFLICT(channel_key) DO UPDATE SET rev = excluded.rev, reset_at = excluded.reset_at",
      channelKey, nextV, nextReset
    );
    return { v: nextV, resetAt: nextReset };
  }

  _getRev(channelKey) {
    const rows = this.sql.exec("SELECT rev, reset_at FROM revs WHERE channel_key = ?", channelKey).toArray();
    if (!rows.length) return { v: 0, resetAt: 0 };
    return { v: Number(rows[0].rev) || 0, resetAt: Number(rows[0].reset_at) || 0 };
  }

  _readThreads(topicId) {
    const postRows = this.sql.exec(
      "SELECT * FROM threads_posts WHERE topic_id = ? ORDER BY created_at DESC LIMIT 600",
      topicId
    ).toArray();
    const posts = {};
    for (const r of postRows) {
      posts[r.post_id] = {
        id: r.post_id,
        roleId: r.role_id,
        author: r.author,
        authorKey: r.author_key,
        classCode: r.class_code,
        seat: r.seat,
        name: r.name,
        gender: r.gender,
        group: r.grp,
        isTeacher: Boolean(r.is_teacher),
        text: r.text,
        createdAt: Number(r.created_at) || 0
      };
    }

    const rxRows = this.sql.exec(
      "SELECT post_id, user_key, type, by_name, class_code, seat, at FROM threads_reactions WHERE topic_id = ?",
      topicId
    ).toArray();
    const reactions = {};
    for (const r of rxRows) {
      if (!reactions[r.post_id]) reactions[r.post_id] = {};
      reactions[r.post_id][r.user_key] = {
        type: r.type,
        byName: r.by_name,
        classCode: r.class_code,
        seat: r.seat,
        at: Number(r.at) || 0
      };
    }

    return { posts, reactions, rev: this._getRev(`threads:${topicId}`) };
  }

  _readWhiteboard(boardId) {
    const rows = this.sql.exec(
      "SELECT voter_key, payload_json FROM whiteboard_votes WHERE board_id = ? ORDER BY updated_at DESC LIMIT 600",
      boardId
    ).toArray();
    const votes = {};
    for (const r of rows) {
      try {
        votes[r.voter_key] = JSON.parse(r.payload_json);
      } catch (_) {}
    }
    return { votes, rev: this._getRev(`whiteboard:${boardId}`) };
  }

  _readPresence() {
    const cutoff = Date.now() - PRESENCE_TTL_MS;
    this.sql.exec("DELETE FROM presence WHERE last_seen < ?", cutoff);
    const rows = this.sql.exec("SELECT payload_json FROM presence ORDER BY last_seen DESC LIMIT 500").toArray();
    const users = [];
    for (const r of rows) {
      try {
        const u = JSON.parse(r.payload_json);
        if (u && u.userKey) users.push(u);
      } catch (_) {}
    }
    users.sort((a, b) => {
      if (Boolean(a.isTeacher) !== Boolean(b.isTeacher)) return a.isTeacher ? -1 : 1;
      return String(a.classCode || "").localeCompare(String(b.classCode || "")) || (Number(a.seat || 0) - Number(b.seat || 0));
    });
    return users;
  }

  _broadcast(payload, filterFn = null) {
    const sockets = this.ctx.getWebSockets();
    if (!sockets || !sockets.length) return;
    const raw = JSON.stringify(payload);
    for (const ws of sockets) {
      try {
        if (filterFn) {
          const att = ws.deserializeAttachment() || {};
          if (!filterFn(att)) continue;
        }
        ws.send(raw);
      } catch (_) {
        try { ws.close(1011, "send error"); } catch (__) {}
      }
    }
  }

  webSocketMessage(ws, message) {
    if (typeof message !== "string") return;
    if (message === "ping") {
      try { ws.send("pong"); } catch (_) {}
      return;
    }
    let msg;
    try { msg = JSON.parse(message); } catch (_) { return; }
    const att = ws.deserializeAttachment() || { threads: [], whiteboards: [] };
    if (!Array.isArray(att.threads)) att.threads = [];
    if (!Array.isArray(att.whiteboards)) att.whiteboards = [];

    if (msg.type === "subscribe") {
      const id = safeId(msg.id);
      if (msg.channel === "threads") {
        if (!att.threads.includes(id)) att.threads.push(id);
        ws.serializeAttachment(att);
        ws.send(JSON.stringify({ event: "threads_full", topicId: id, data: this._readThreads(id) }));
      } else if (msg.channel === "whiteboard") {
        if (!att.whiteboards.includes(id)) att.whiteboards.push(id);
        ws.serializeAttachment(att);
        ws.send(JSON.stringify({ event: "whiteboard_full", boardId: id, data: this._readWhiteboard(id) }));
      }
    } else if (msg.type === "unsubscribe") {
      const id = safeId(msg.id);
      if (msg.channel === "threads") {
        att.threads = att.threads.filter((x) => x !== id);
      } else if (msg.channel === "whiteboard") {
        att.whiteboards = att.whiteboards.filter((x) => x !== id);
      }
      ws.serializeAttachment(att);
    } else if (msg.type === "get_presence") {
      ws.send(JSON.stringify({ event: "presence_update", users: this._readPresence() }));
    }
  }

  webSocketClose(ws) {
    try { ws.close(); } catch (_) {}
  }

  webSocketError(ws) {
    try { ws.close(); } catch (_) {}
  }

  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const segments = url.pathname.replace(/^\/+|\/+$/g, "").split("/");

    // WebSocket 升級連線：/ws
    if (segments[0] === "ws") {
      const upgradeHeader = request.headers.get("Upgrade");
      if (!upgradeHeader || upgradeHeader.toLowerCase() !== "websocket") {
        return jsonResp({ error: "Expected WebSocket upgrade" }, 426);
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ threads: [], whiteboards: [] });
      try {
        server.send(JSON.stringify({ event: "connected", serverTime: Date.now(), users: this._readPresence() }));
      } catch (_) {}
      return new Response(null, { status: 101, webSocket: client });
    }

    // 路由格式：/api/room/:roomId/<resource>/...
    // segments: ['api', 'room', roomId, resource, id, action]
    const resource = segments[3] || "";
    const id = safeId(segments[4] || "");
    const action = segments[5] || "";

    try {
      // === 1. THREADS ===
      if (resource === "threads" && id) {
        if (request.method === "GET" && !action) {
          return jsonResp(this._readThreads(id));
        }

        if (request.method === "GET" && action === "rev") {
          return jsonResp(this._getRev(`threads:${id}`));
        }

        if (request.method === "POST" && action === "post") {
          const body = await request.json();
          const text = String(body.text || "").trim().slice(0, 400);
          if (!text) return jsonResp({ ok: false, error: "留言內容不可為空" }, 400);

          const postId = safeId(body.id || `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
          const isTeacher = body.isTeacher ? 1 : 0;
          // 伺服器端強制規則：學生一律鎖定扮演「路人甲」
          const roleId = isTeacher ? safeId(body.roleId || "passerby", "passerby") : "passerby";
          const createdAt = Number(body.createdAt) || Date.now();
          const cleanPost = {
            id: postId,
            roleId,
            author: String(body.author || "匿名").slice(0, 80),
            authorKey: safeId(body.authorKey || "anon"),
            classCode: String(body.classCode || "").slice(0, 20),
            seat: String(body.seat || "").slice(0, 10),
            name: String(body.name || "").slice(0, 40),
            gender: String(body.gender || "").slice(0, 8),
            group: String(body.group || "").slice(0, 20),
            isTeacher: Boolean(isTeacher),
            text,
            createdAt
          };

          this.sql.exec(
            `INSERT INTO threads_posts
              (topic_id, post_id, role_id, author, author_key, class_code, seat, name, gender, grp, is_teacher, text, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(topic_id, post_id) DO NOTHING`,
            id, cleanPost.id, cleanPost.roleId, cleanPost.author, cleanPost.authorKey,
            cleanPost.classCode, cleanPost.seat, cleanPost.name, cleanPost.gender,
            cleanPost.group, isTeacher, cleanPost.text, cleanPost.createdAt
          );
          const rev = this._bumpRev(`threads:${id}`);
          this._broadcast(
            { event: "threads_post", topicId: id, post: cleanPost, rev },
            (att) => Array.isArray(att.threads) && att.threads.includes(id)
          );
          return jsonResp({ ok: true, post: cleanPost, rev });
        }

        if (request.method === "POST" && action === "react") {
          const body = await request.json();
          const postId = safeId(body.postId);
          const userKey = safeId(body.userKey);
          const type = String(body.type || "");
          if (!postId || !userKey || !VALID_REACTIONS.has(type)) {
            return jsonResp({ ok: false, error: "無效的互動參數" }, 400);
          }

          // 資料庫端原子檢查：每人對每則串文限三選一回應一次
          const existingRows = this.sql.exec(
            "SELECT type, by_name, class_code, seat, at FROM threads_reactions WHERE topic_id = ? AND post_id = ? AND user_key = ?",
            id, postId, userKey
          ).toArray();
          if (existingRows.length) {
            const ex = existingRows[0];
            return jsonResp({
              ok: false,
              duplicate: true,
              existing: { type: ex.type, byName: ex.by_name, classCode: ex.class_code, seat: ex.seat, at: Number(ex.at) || 0 }
            });
          }

          const rx = {
            type,
            byName: String(body.byName || "").slice(0, 40),
            classCode: String(body.classCode || "").slice(0, 20),
            seat: String(body.seat || "").slice(0, 10),
            at: Date.now()
          };
          this.sql.exec(
            "INSERT OR IGNORE INTO threads_reactions (topic_id, post_id, user_key, type, by_name, class_code, seat, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            id, postId, userKey, rx.type, rx.byName, rx.classCode, rx.seat, rx.at
          );
          const rev = this._bumpRev(`threads:${id}`);
          this._broadcast(
            { event: "threads_react", topicId: id, postId, userKey, reaction: rx, rev },
            (att) => Array.isArray(att.threads) && att.threads.includes(id)
          );
          return jsonResp({ ok: true, reaction: rx, rev });
        }

        if (request.method === "POST" && action === "reset") {
          this.sql.exec("DELETE FROM threads_posts WHERE topic_id = ?", id);
          this.sql.exec("DELETE FROM threads_reactions WHERE topic_id = ?", id);
          const now = Date.now();
          const rev = this._bumpRev(`threads:${id}`, now);
          this._broadcast(
            { event: "threads_reset", topicId: id, rev },
            (att) => Array.isArray(att.threads) && att.threads.includes(id)
          );
          return jsonResp({ ok: true, rev });
        }
      }

      // === 2. WHITEBOARD ===
      if (resource === "whiteboard" && id) {
        if (request.method === "GET" && !action) {
          return jsonResp(this._readWhiteboard(id));
        }

        if (request.method === "GET" && action === "rev") {
          return jsonResp(this._getRev(`whiteboard:${id}`));
        }

        if (request.method === "POST" && action === "vote") {
          const body = await request.json();
          const voterKey = safeId(body.voterKey);
          if (!voterKey || !body.name) {
            return jsonResp({ ok: false, error: "投票資料不完整" }, 400);
          }
          const now = Date.now();
          const cleanVote = {
            ...body,
            voterKey,
            reason: String(body.reason || "").trim().slice(0, 200),
            updatedAt: now
          };
          this.sql.exec(
            "INSERT INTO whiteboard_votes (board_id, voter_key, payload_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(board_id, voter_key) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at",
            id, voterKey, JSON.stringify(cleanVote), now
          );
          const rev = this._bumpRev(`whiteboard:${id}`);
          this._broadcast(
            { event: "whiteboard_vote", boardId: id, voterKey, vote: cleanVote, rev },
            (att) => Array.isArray(att.whiteboards) && att.whiteboards.includes(id)
          );
          return jsonResp({ ok: true, vote: cleanVote, rev });
        }

        if (request.method === "POST" && action === "demo") {
          const body = await request.json();
          const votesList = Array.isArray(body.votes) ? body.votes.slice(0, 60) : [];
          const now = Date.now();
          for (let i = 0; i < votesList.length; i++) {
            const v = votesList[i];
            const vk = safeId(v.voterKey || `DEMO_${i + 1}`);
            const clean = { ...v, voterKey: vk, updatedAt: now - (votesList.length - i) * 1000 };
            this.sql.exec(
              "INSERT INTO whiteboard_votes (board_id, voter_key, payload_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(board_id, voter_key) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at",
              id, vk, JSON.stringify(clean), clean.updatedAt
            );
          }
          const rev = this._bumpRev(`whiteboard:${id}`);
          const full = this._readWhiteboard(id);
          this._broadcast(
            { event: "whiteboard_full", boardId: id, data: full },
            (att) => Array.isArray(att.whiteboards) && att.whiteboards.includes(id)
          );
          return jsonResp({ ok: true, rev, count: Object.keys(full.votes).length });
        }

        if (request.method === "POST" && action === "clear") {
          this.sql.exec("DELETE FROM whiteboard_votes WHERE board_id = ?", id);
          const now = Date.now();
          const rev = this._bumpRev(`whiteboard:${id}`, now);
          this._broadcast(
            { event: "whiteboard_clear", boardId: id, rev },
            (att) => Array.isArray(att.whiteboards) && att.whiteboards.includes(id)
          );
          return jsonResp({ ok: true, rev });
        }
      }

      // === 3. PRESENCE（即時在線登入學生名單） ===
      if (resource === "presence") {
        if (request.method === "GET") {
          return jsonResp({ users: this._readPresence() });
        }
        if (request.method === "POST") {
          const body = await request.json();
          const uKey = safeId(body.userKey);
          if (!uKey || !body.name) return jsonResp({ ok: false }, 400);
          const now = Date.now();
          const entry = {
            userKey: uKey,
            classCode: String(body.classCode || "").slice(0, 20),
            classLabel: String(body.classLabel || "").slice(0, 20),
            seat: String(body.seat || "").slice(0, 10),
            name: String(body.name || "").slice(0, 40),
            gender: String(body.gender || "").slice(0, 8),
            group: String(body.group || "").slice(0, 20),
            isTeacher: Boolean(body.isTeacher),
            page: String(body.page || "").slice(0, 40),
            lastSeen: now
          };
          const prevRows = this.sql.exec("SELECT user_key FROM presence WHERE user_key = ?", uKey).toArray();
          const isNewOnline = prevRows.length === 0;
          this.sql.exec(
            "INSERT INTO presence (user_key, payload_json, last_seen) VALUES (?, ?, ?) ON CONFLICT(user_key) DO UPDATE SET payload_json = excluded.payload_json, last_seen = excluded.last_seen",
            uKey, JSON.stringify(entry), now
          );
          const users = this._readPresence();
          if (isNewOnline) {
            this._broadcast({ event: "presence_update", users });
          }
          return jsonResp({ ok: true, onlineCount: users.length });
        }
        if (request.method === "DELETE" && id) {
          this.sql.exec("DELETE FROM presence WHERE user_key = ?", id);
          const users = this._readPresence();
          this._broadcast({ event: "presence_update", users });
          return jsonResp({ ok: true, onlineCount: users.length });
        }
      }

      // === 4. COURSE CONFIG ===
      if (resource === "course-config") {
        if (request.method === "GET") {
          const rows = this.sql.exec("SELECT v FROM kv_meta WHERE k = 'courseConfig'").toArray();
          return jsonResp(rows.length ? JSON.parse(rows[0].v) : null);
        }
        if (request.method === "PUT") {
          const body = await request.json();
          const now = Date.now();
          this.sql.exec(
            "INSERT INTO kv_meta (k, v, updated_at) VALUES ('courseConfig', ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at",
            JSON.stringify({ ...body, updatedAt: now }), now
          );
          return jsonResp({ ok: true, updatedAt: now });
        }
      }

      return jsonResp({ error: "Not Found" }, 404);
    } catch (err) {
      return jsonResp({ ok: false, error: err && err.message ? err.message : "Internal Error" }, 500);
    }
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/api/health") {
      return jsonResp({
        ok: true,
        service: "youth-court-sync",
        engine: "Cloudflare Workers + SQLite Durable Objects + WebSocket Hibernation",
        serverTime: new Date().toISOString()
      });
    }

    let roomId = "cyhs-2026";
    if (url.pathname.startsWith("/ws")) {
      roomId = safeId(url.searchParams.get("room") || "cyhs-2026", "cyhs-2026");
    } else {
      const m = url.pathname.match(/^\/api\/room\/([^/]+)/);
      if (m) roomId = safeId(decodeURIComponent(m[1]), "cyhs-2026");
    }

    const doId = env.COURT_ROOM.idFromName(roomId);
    const stub = env.COURT_ROOM.get(doId);
    return stub.fetch(request);
  }
};
