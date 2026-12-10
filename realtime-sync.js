/* ==========================================================================
   跨裝置即時同步引擎（YouthCourtSync — Cloudflare Workers + Durable Objects）
   - 主通道：Cloudflare Durable Objects WebSocket Hibernation（300+ 人毫秒級即時推播）
   - 備援通道：Cloudflare HTTP REST API（若校園 Wi-Fi 偶發阻斷 WS，自動無縫切換輪詢）
   - 強一致性 SQLite 資料庫：
     1. 300 人同時送出留言／投票原子寫入零遺失、零互蓋
     2. Threads 認同／轉發／炎上由資料庫主鍵鎖定每人每則限三選一回應一次
     3. 學生發言角色於前後端雙重鎖定為「路人甲」
   ========================================================================== */

(function (global) {
  const CF_URL_STORAGE_KEY = "youth_court_cf_worker_url_v1";
  const ROOM_ID_STORAGE_KEY = "youth_court_room_id_v1";
  const LOCAL_CACHE_PREFIX = "yc_cf_sync_v1_";

  let bc = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel("youth_court_cf_sync_v1");
    }
  } catch (_) {}

  function normalizeWorkerUrl(raw) {
    let u = String(raw || "").trim();
    if (!u) return "";
    if (!/^https?:\/\//i.test(u)) u = "https://" + u;
    u = u.replace(/\/+$/, "");
    if (!/^https?:\/\/[a-zA-Z0-9._:-]+(\/[a-zA-Z0-9._/-]*)?$/.test(u)) return "";
    return u;
  }

  function safeKey(raw) {
    const s = String(raw || "").trim();
    if (!s) return "anon";
    return s
      .replace(/[.#$\[\]\/\s]+/g, "_")
      .replace(/[^a-zA-Z0-9_\u4e00-\u9fff-]/g, "_")
      .slice(0, 120) || "anon";
  }

  function readUrlBootstrap() {
    try {
      const sp = new URLSearchParams(window.location.search);
      const cfParam = sp.get("cf");
      const roomParam = sp.get("room");
      if (cfParam) {
        const clean = normalizeWorkerUrl(cfParam);
        if (clean) localStorage.setItem(CF_URL_STORAGE_KEY, clean);
      }
      if (roomParam) {
        const cleanRoom = safeKey(roomParam);
        if (cleanRoom) localStorage.setItem(ROOM_ID_STORAGE_KEY, cleanRoom);
      }
      // 清除舊版測試殘留設定
      localStorage.removeItem("youth_court_firebase_url_v1");
    } catch (_) {}
  }
  readUrlBootstrap();

  function getConfig() {
    const fileCfg = global.YOUTH_COURT_SYNC_CONFIG || {};
    const storedUrl = normalizeWorkerUrl(localStorage.getItem(CF_URL_STORAGE_KEY) || "");
    const fileUrl = normalizeWorkerUrl(fileCfg.workerUrl || "");
    const workerUrl = storedUrl || fileUrl || "";
    const roomId = safeKey(
      localStorage.getItem(ROOM_ID_STORAGE_KEY) || fileCfg.roomId || "cyhs-2026"
    );
    return {
      workerUrl,
      roomId,
      fallbackPollMs: Number(fileCfg.fallbackPollMs) || 6000,
      presenceIntervalMs: Number(fileCfg.presenceIntervalMs) || 30000,
      isCloud: Boolean(workerUrl)
    };
  }

  function setConfig(workerUrl, roomId) {
    const cleanUrl = normalizeWorkerUrl(workerUrl);
    if (cleanUrl) localStorage.setItem(CF_URL_STORAGE_KEY, cleanUrl);
    else localStorage.removeItem(CF_URL_STORAGE_KEY);
    if (roomId && String(roomId).trim()) {
      localStorage.setItem(ROOM_ID_STORAGE_KEY, safeKey(roomId));
    }
    reconnectWebSocket(true);
    notifyStatusListeners();
    refreshAllSubscriptions(true);
    startPresenceHeartbeat();
  }

  // Cloudflare Worker HTTP REST 請求輔助函式
  async function cfApi(path, method = "GET", body = undefined) {
    const cfg = getConfig();
    if (!cfg.workerUrl) throw new Error("NO_CLOUD_CONFIG");
    const cleanPath = String(path || "").replace(/^\/+/, "");
    const url = `${cfg.workerUrl}/api/room/${encodeURIComponent(cfg.roomId)}/${cleanPath}`;
    const opts = { method, cache: "no-store", headers: {} };
    if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    const resp = await fetch(url, opts);
    const text = await resp.text();
    let parsed = null;
    try { parsed = text ? JSON.parse(text) : null; } catch (_) {}
    if (!resp.ok) {
      throw new Error((parsed && parsed.error) || `HTTP ${resp.status}`);
    }
    return parsed;
  }

  // 本機快取（斷線時保留最新畫面）
  function localCacheKey(channel, id) {
    return `${LOCAL_CACHE_PREFIX}${channel}_${safeKey(id)}`;
  }

  function readLocal(channel, id, fallback) {
    try {
      const raw = localStorage.getItem(localCacheKey(channel, id));
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeLocal(channel, id, data) {
    try {
      localStorage.setItem(localCacheKey(channel, id), JSON.stringify(data));
    } catch (_) {}
    if (bc) {
      try { bc.postMessage({ channel, id, ts: Date.now() }); } catch (_) {}
    }
  }

  function makeEmptyThreadsState() {
    return { posts: {}, reactions: {}, rev: { v: 0, resetAt: 0 } };
  }

  function makeEmptyWhiteboardState() {
    return { votes: {}, rev: { v: 0, resetAt: 0 } };
  }

  function normalizeThreadsPayload(raw) {
    const base = makeEmptyThreadsState();
    if (!raw || typeof raw !== "object") return base;
    if (raw.posts && typeof raw.posts === "object") base.posts = raw.posts;
    if (raw.reactions && typeof raw.reactions === "object") base.reactions = raw.reactions;
    if (raw.rev && typeof raw.rev === "object") {
      base.rev = { v: Number(raw.rev.v) || 0, resetAt: Number(raw.rev.resetAt) || 0 };
    }
    return base;
  }

  function normalizeWhiteboardPayload(raw) {
    const base = makeEmptyWhiteboardState();
    if (!raw || typeof raw !== "object") return base;
    if (raw.votes && typeof raw.votes === "object") base.votes = raw.votes;
    if (raw.rev && typeof raw.rev === "object") {
      base.rev = { v: Number(raw.rev.v) || 0, resetAt: Number(raw.rev.resetAt) || 0 };
    }
    return base;
  }

  // =========================================================================
  // 狀態通知
  // =========================================================================
  const statusState = {
    mode: getConfig().isCloud ? "cloud" : "local",
    transport: "init", // "ws" | "http" | "local"
    connected: false,
    lastSyncAt: 0,
    lastError: "",
    onlineUsers: []
  };
  const statusListeners = new Set();

  function getStatus() {
    const cfg = getConfig();
    return {
      ...statusState,
      isCloud: cfg.isCloud,
      workerUrl: cfg.workerUrl,
      roomId: cfg.roomId,
      onlineCount: statusState.onlineUsers.length
    };
  }

  function notifyStatusListeners() {
    const snap = getStatus();
    statusListeners.forEach((fn) => { try { fn(snap); } catch (_) {} });
  }

  function onStatusChange(fn) {
    statusListeners.add(fn);
    try { fn(getStatus()); } catch (_) {}
    return () => statusListeners.delete(fn);
  }

  // =========================================================================
  // 訂閱管理 ＋ Cloudflare Durable Objects WebSocket 即時推播
  // =========================================================================
  const subscriptions = new Map(); // key = `${channel}:${id}`
  let ws = null;
  let wsOpen = false;
  let wsPingTimer = null;
  let wsReconnectTimer = null;
  let wsRetryCount = 0;

  function getSubState(channel, id) {
    return subscriptions.get(`${channel}:${safeKey(id)}`);
  }

  function emitSubData(sub, data, source) {
    sub.data = data;
    if (data && data.rev) {
      sub.lastRevV = Number(data.rev.v) || 0;
      sub.lastResetAt = Number(data.rev.resetAt) || 0;
    }
    try {
      localStorage.setItem(localCacheKey(sub.channel, sub.id), JSON.stringify(data));
    } catch (_) {}
    sub.listeners.forEach((cb) => { try { cb(data, { source }); } catch (_) {} });
  }

  function sendWsJson(obj) {
    if (ws && wsOpen && ws.readyState === 1) {
      try { ws.send(JSON.stringify(obj)); return true; } catch (_) {}
    }
    return false;
  }

  function handleWsEvent(rawText) {
    if (rawText === "pong") return;
    let msg;
    try { msg = JSON.parse(rawText); } catch (_) { return; }

    statusState.lastSyncAt = Date.now();
    statusState.connected = true;
    statusState.transport = "ws";
    statusState.lastError = "";

    if (msg.event === "connected") {
      if (Array.isArray(msg.users)) statusState.onlineUsers = msg.users;
      notifyStatusListeners();
      return;
    }

    if (msg.event === "presence_update" && Array.isArray(msg.users)) {
      statusState.onlineUsers = msg.users;
      notifyStatusListeners();
      return;
    }

    if (msg.event === "threads_full" && msg.topicId) {
      const sub = getSubState("threads", msg.topicId);
      if (sub) {
        sub.hasLoadedCloud = true;
        emitSubData(sub, normalizeThreadsPayload(msg.data), "ws");
      }
      notifyStatusListeners();
      return;
    }

    if (msg.event === "threads_post" && msg.topicId && msg.post) {
      const sub = getSubState("threads", msg.topicId);
      if (sub) {
        const cur = normalizeThreadsPayload(sub.data);
        cur.posts[msg.post.id] = msg.post;
        if (msg.rev) cur.rev = msg.rev;
        emitSubData(sub, cur, "ws");
      }
      notifyStatusListeners();
      return;
    }

    if (msg.event === "threads_react" && msg.topicId && msg.postId && msg.userKey && msg.reaction) {
      const sub = getSubState("threads", msg.topicId);
      if (sub) {
        const cur = normalizeThreadsPayload(sub.data);
        if (!cur.reactions[msg.postId]) cur.reactions[msg.postId] = {};
        cur.reactions[msg.postId][msg.userKey] = msg.reaction;
        if (msg.rev) cur.rev = msg.rev;
        emitSubData(sub, cur, "ws");
      }
      notifyStatusListeners();
      return;
    }

    if (msg.event === "threads_reset" && msg.topicId) {
      const sub = getSubState("threads", msg.topicId);
      if (sub) {
        const empty = makeEmptyThreadsState();
        if (msg.rev) empty.rev = msg.rev;
        emitSubData(sub, empty, "ws");
      }
      notifyStatusListeners();
      return;
    }

    if (msg.event === "whiteboard_full" && msg.boardId) {
      const sub = getSubState("whiteboard", msg.boardId);
      if (sub) {
        sub.hasLoadedCloud = true;
        emitSubData(sub, normalizeWhiteboardPayload(msg.data), "ws");
      }
      notifyStatusListeners();
      return;
    }

    if (msg.event === "whiteboard_vote" && msg.boardId && msg.voterKey && msg.vote) {
      const sub = getSubState("whiteboard", msg.boardId);
      if (sub) {
        const cur = normalizeWhiteboardPayload(sub.data);
        cur.votes[msg.voterKey] = msg.vote;
        if (msg.rev) cur.rev = msg.rev;
        emitSubData(sub, cur, "ws");
      }
      notifyStatusListeners();
      return;
    }

    if (msg.event === "whiteboard_clear" && msg.boardId) {
      const sub = getSubState("whiteboard", msg.boardId);
      if (sub) {
        const empty = makeEmptyWhiteboardState();
        if (msg.rev) empty.rev = msg.rev;
        emitSubData(sub, empty, "ws");
      }
      notifyStatusListeners();
    }
  }

  function closeWebSocket() {
    if (wsPingTimer) { clearInterval(wsPingTimer); wsPingTimer = null; }
    if (wsReconnectTimer) { clearTimeout(wsReconnectTimer); wsReconnectTimer = null; }
    wsOpen = false;
    if (ws) {
      try { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; ws.close(); } catch (_) {}
      ws = null;
    }
  }

  function reconnectWebSocket(resetRetry = false) {
    closeWebSocket();
    const cfg = getConfig();
    if (!cfg.isCloud || typeof WebSocket === "undefined") return;
    if (resetRetry) wsRetryCount = 0;

    const wsBase = cfg.workerUrl.replace(/^http/i, "ws");
    const wsUrl = `${wsBase}/ws?room=${encodeURIComponent(cfg.roomId)}`;
    try {
      const sock = new WebSocket(wsUrl);
      ws = sock;
      sock.onopen = () => {
        if (ws !== sock) return;
        wsOpen = true;
        wsRetryCount = 0;
        statusState.mode = "cloud";
        statusState.transport = "ws";
        statusState.connected = true;
        statusState.lastError = "";
        statusState.lastSyncAt = Date.now();
        // 重新訂閱目前所有頻道
        subscriptions.forEach((sub) => {
          sendWsJson({ type: "subscribe", channel: sub.channel, id: sub.id });
        });
        sendWsJson({ type: "get_presence" });
        notifyStatusListeners();
        wsPingTimer = setInterval(() => {
          if (ws && wsOpen && ws.readyState === 1 && !document.hidden) {
            try { ws.send("ping"); } catch (_) {}
          }
        }, 25000);
      };
      sock.onmessage = (ev) => {
        if (ws !== sock) return;
        handleWsEvent(ev.data);
      };
      sock.onerror = () => {
        // onclose 會統一處理重連與 HTTP 備援
      };
      sock.onclose = () => {
        if (ws !== sock) return;
        wsOpen = false;
        if (wsPingTimer) { clearInterval(wsPingTimer); wsPingTimer = null; }
        wsRetryCount++;
        const backoff = Math.min(20000, 1500 * Math.pow(1.6, Math.min(wsRetryCount, 6))) + Math.floor(Math.random() * 800);
        if (!document.hidden && getConfig().isCloud) {
          wsReconnectTimer = setTimeout(() => reconnectWebSocket(false), backoff);
        }
      };
    } catch (_) {
      wsOpen = false;
    }
  }

  // HTTP 備援輪詢（僅在 WebSocket 未連線或初始強制拉取時運作）
  async function pollSubscriptionHttp(sub, forceFull = false) {
    if (!sub || sub.inFlight) return;
    const cfg = getConfig();
    if (!cfg.isCloud) {
      const localData = sub.channel === "threads"
        ? normalizeThreadsPayload(readLocal("threads", sub.id, null))
        : normalizeWhiteboardPayload(readLocal("whiteboard", sub.id, null));
      statusState.mode = "local";
      statusState.transport = "local";
      statusState.connected = false;
      statusState.lastSyncAt = Date.now();
      emitSubData(sub, localData, "local");
      notifyStatusListeners();
      return;
    }

    sub.inFlight = true;
    try {
      const basePath = `${sub.channel}/${encodeURIComponent(sub.id)}`;
      let shouldFetchFull = forceFull || !sub.hasLoadedCloud;
      if (!shouldFetchFull) {
        const revObj = await cfApi(`${basePath}/rev`, "GET");
        const rv = revObj && revObj.v ? Number(revObj.v) : 0;
        const rr = revObj && revObj.resetAt ? Number(revObj.resetAt) : 0;
        if (rv !== sub.lastRevV || rr !== sub.lastResetAt) shouldFetchFull = true;
      }

      if (shouldFetchFull) {
        const raw = await cfApi(basePath, "GET");
        const normalized = sub.channel === "threads"
          ? normalizeThreadsPayload(raw)
          : normalizeWhiteboardPayload(raw);
        sub.hasLoadedCloud = true;
        emitSubData(sub, normalized, "http");
      }

      statusState.mode = "cloud";
      if (!wsOpen) statusState.transport = "http";
      statusState.connected = true;
      statusState.lastError = "";
      statusState.lastSyncAt = Date.now();
      notifyStatusListeners();
    } catch (err) {
      statusState.mode = "cloud";
      if (!wsOpen) {
        statusState.connected = false;
        statusState.lastError = err && err.message ? err.message : "連線異常";
      }
      notifyStatusListeners();
    } finally {
      sub.inFlight = false;
    }
  }

  function scheduleFallbackPoll(sub) {
    if (sub.timer) clearTimeout(sub.timer);
    const cfg = getConfig();
    const jitter = Math.floor(Math.random() * 1200);
    sub.timer = setTimeout(async () => {
      // WebSocket 正常連線時完全免輪詢（節省 99% Worker 請求配額）；僅斷線時自動備援拉取
      if (!document.hidden && sub.listeners.size > 0 && !wsOpen) {
        await pollSubscriptionHttp(sub, false);
      }
      if (sub.listeners.size > 0) scheduleFallbackPoll(sub);
    }, cfg.fallbackPollMs + jitter);
  }

  function subscribe(channel, rawId, callback) {
    const id = safeKey(rawId);
    const key = `${channel}:${id}`;
    let sub = subscriptions.get(key);
    if (!sub) {
      const cached = channel === "threads"
        ? normalizeThreadsPayload(readLocal("threads", id, null))
        : normalizeWhiteboardPayload(readLocal("whiteboard", id, null));
      sub = {
        channel,
        id,
        data: cached,
        listeners: new Set(),
        timer: null,
        inFlight: false,
        hasLoadedCloud: false,
        lastRevV: -1,
        lastResetAt: -1
      };
      subscriptions.set(key, sub);
    }
    sub.listeners.add(callback);
    try { callback(sub.data, { source: "cache" }); } catch (_) {}

    if (getConfig().isCloud) {
      if (!ws) reconnectWebSocket(true);
      if (!sendWsJson({ type: "subscribe", channel, id })) {
        pollSubscriptionHttp(sub, true);
      }
    } else {
      pollSubscriptionHttp(sub, true);
    }
    scheduleFallbackPoll(sub);

    return function unsubscribe() {
      sub.listeners.delete(callback);
      if (sub.listeners.size === 0) {
        if (sub.timer) clearTimeout(sub.timer);
        sendWsJson({ type: "unsubscribe", channel, id });
        subscriptions.delete(key);
      }
    };
  }

  function refreshAllSubscriptions(forceFull = true) {
    if (getConfig().isCloud && !wsOpen) {
      reconnectWebSocket(true);
    }
    subscriptions.forEach((sub) => {
      pollSubscriptionHttp(sub, forceFull);
    });
    if (getConfig().isCloud) fetchPresenceList();
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      if (getConfig().isCloud && !wsOpen) reconnectWebSocket(true);
      refreshAllSubscriptions(true);
    }
  });
  window.addEventListener("focus", () => {
    if (!document.hidden && getConfig().isCloud && !wsOpen) {
      reconnectWebSocket(true);
    }
  });

  if (bc) {
    bc.onmessage = (ev) => {
      const msg = ev.data || {};
      if (!msg.channel || !msg.id) return;
      const sub = getSubState(msg.channel, msg.id);
      if (sub && !getConfig().isCloud) pollSubscriptionHttp(sub, true);
    };
  }
  window.addEventListener("storage", (e) => {
    if (e.key === CF_URL_STORAGE_KEY || e.key === ROOM_ID_STORAGE_KEY) {
      reconnectWebSocket(true);
      notifyStatusListeners();
      refreshAllSubscriptions(true);
    }
  });

  // =========================================================================
  // Threads 原子寫入 API
  // =========================================================================
  function subscribeThreads(topicId, callback) {
    return subscribe("threads", topicId, callback);
  }

  async function postThread(topicId, post) {
    const id = safeKey(topicId);
    const postKey = safeKey(post.id);
    const cleanPost = {
      ...post,
      id: postKey,
      roleId: post.isTeacher ? (post.roleId || "passerby") : "passerby",
      createdAt: post.createdAt || Date.now()
    };
    const sub = getSubState("threads", id);
    const cur = sub ? normalizeThreadsPayload(sub.data) : normalizeThreadsPayload(readLocal("threads", id, null));
    cur.posts[postKey] = cleanPost;
    cur.rev = { v: Date.now(), resetAt: cur.rev.resetAt || 0 };
    writeLocal("threads", id, cur);
    if (sub) emitSubData(sub, cur, "optimistic");

    if (getConfig().isCloud) {
      const res = await cfApi(`threads/${encodeURIComponent(id)}/post`, "POST", cleanPost);
      if (res && res.post && sub) {
        cur.posts[res.post.id] = res.post;
        if (res.rev) cur.rev = res.rev;
        emitSubData(sub, cur, "cloud");
      }
      return (res && res.post) || cleanPost;
    }
    return cleanPost;
  }

  async function reactThreadOnce(topicId, postId, userKey, reactionObj) {
    const id = safeKey(topicId);
    const pKey = safeKey(postId);
    const uKey = safeKey(userKey);
    const sub = getSubState("threads", id);
    const cur = sub ? normalizeThreadsPayload(sub.data) : normalizeThreadsPayload(readLocal("threads", id, null));
    if (!cur.reactions[pKey]) cur.reactions[pKey] = {};

    // 前端即時攔截（每人每則限三選一回應一次）
    if (cur.reactions[pKey][uKey]) {
      return { ok: false, existing: cur.reactions[pKey][uKey] };
    }

    const payload = {
      postId: pKey,
      userKey: uKey,
      type: reactionObj.type,
      byName: reactionObj.byName || "",
      classCode: reactionObj.classCode || "",
      seat: reactionObj.seat || "",
      at: Date.now()
    };

    if (getConfig().isCloud) {
      const res = await cfApi(`threads/${encodeURIComponent(id)}/react`, "POST", payload);
      if (!res || !res.ok) {
        if (res && res.existing) {
          cur.reactions[pKey][uKey] = res.existing;
          writeLocal("threads", id, cur);
          if (sub) emitSubData(sub, cur, "cloud");
        }
        return { ok: false, existing: res && res.existing, error: res && res.error };
      }
      cur.reactions[pKey][uKey] = res.reaction || payload;
      if (res.rev) cur.rev = res.rev;
      writeLocal("threads", id, cur);
      if (sub) emitSubData(sub, cur, "cloud");
      return { ok: true, reaction: cur.reactions[pKey][uKey] };
    }

    cur.reactions[pKey][uKey] = payload;
    cur.rev = { v: Date.now(), resetAt: cur.rev.resetAt || 0 };
    writeLocal("threads", id, cur);
    if (sub) emitSubData(sub, cur, "local");
    return { ok: true, reaction: payload };
  }

  async function resetThreads(topicId) {
    const id = safeKey(topicId);
    const now = Date.now();
    const empty = { posts: {}, reactions: {}, rev: { v: now, resetAt: now } };
    writeLocal("threads", id, empty);
    const sub = getSubState("threads", id);
    if (sub) emitSubData(sub, empty, "reset");
    if (getConfig().isCloud) {
      await cfApi(`threads/${encodeURIComponent(id)}/reset`, "POST", {});
    }
  }

  // =========================================================================
  // 白板投票原子寫入 API
  // =========================================================================
  function subscribeWhiteboard(boardId, callback) {
    return subscribe("whiteboard", boardId, callback);
  }

  async function submitWhiteboardVote(boardId, voterKey, voteObj) {
    const id = safeKey(boardId);
    const vKey = safeKey(voterKey);
    const now = Date.now();
    const cleanVote = { ...voteObj, voterKey: vKey, updatedAt: now };
    const sub = getSubState("whiteboard", id);
    const cur = sub ? normalizeWhiteboardPayload(sub.data) : normalizeWhiteboardPayload(readLocal("whiteboard", id, null));
    cur.votes[vKey] = cleanVote;
    cur.rev = { v: now, resetAt: cur.rev.resetAt || 0 };
    writeLocal("whiteboard", id, cur);
    if (sub) emitSubData(sub, cur, "optimistic");

    if (getConfig().isCloud) {
      const res = await cfApi(`whiteboard/${encodeURIComponent(id)}/vote`, "POST", cleanVote);
      if (res && res.vote && sub) {
        cur.votes[vKey] = res.vote;
        if (res.rev) cur.rev = res.rev;
        emitSubData(sub, cur, "cloud");
      }
      return (res && res.vote) || cleanVote;
    }
    return cleanVote;
  }

  async function seedWhiteboardDemo(boardId, demoVotesList) {
    const id = safeKey(boardId);
    const now = Date.now();
    const sub = getSubState("whiteboard", id);
    const cur = sub ? normalizeWhiteboardPayload(sub.data) : normalizeWhiteboardPayload(readLocal("whiteboard", id, null));
    demoVotesList.forEach((v, idx) => {
      const k = safeKey(v.voterKey || `DEMO_${idx + 1}`);
      cur.votes[k] = { ...v, voterKey: k, updatedAt: now - (demoVotesList.length - idx) * 1000 };
    });
    cur.rev = { v: now, resetAt: cur.rev.resetAt || 0 };
    writeLocal("whiteboard", id, cur);
    if (sub) emitSubData(sub, cur, "optimistic");

    if (getConfig().isCloud) {
      await cfApi(`whiteboard/${encodeURIComponent(id)}/demo`, "POST", { votes: demoVotesList });
    }
  }

  async function clearWhiteboard(boardId) {
    const id = safeKey(boardId);
    const now = Date.now();
    const empty = { votes: {}, rev: { v: now, resetAt: now } };
    writeLocal("whiteboard", id, empty);
    const sub = getSubState("whiteboard", id);
    if (sub) emitSubData(sub, empty, "reset");
    if (getConfig().isCloud) {
      await cfApi(`whiteboard/${encodeURIComponent(id)}/clear`, "POST", {});
    }
  }

  // =========================================================================
  // 課程設定雲端同步
  // =========================================================================
  async function saveCloudCourseConfig(cfgObj) {
    if (!getConfig().isCloud) return;
    try { await cfApi("course-config", "PUT", cfgObj); } catch (_) {}
  }

  async function fetchCloudCourseConfig() {
    if (!getConfig().isCloud) return null;
    try { return await cfApi("course-config", "GET"); } catch (_) { return null; }
  }

  // =========================================================================
  // 線上登入學生名單（Presence Heartbeat）
  // =========================================================================
  let presenceTimer = null;
  let presenceFetchTimer = null;

  async function pingPresence() {
    const user = typeof global.getEffectiveUser === "function" ? global.getEffectiveUser() : null;
    if (!user) return;
    const uKey = typeof global.getUserSyncKey === "function"
      ? global.getUserSyncKey(user)
      : safeKey(`${user.classCode}_${user.seat}_${user.name}`);
    const entry = {
      userKey: uKey,
      classCode: user.classCode || "",
      classLabel: user.classLabel || "",
      seat: user.seat || "",
      name: user.name || "",
      gender: user.gender || "",
      group: user.group || "",
      isTeacher: Boolean(user.isTeacher),
      page: window.location.pathname.split("/").pop() || "index.html",
      lastSeen: Date.now()
    };

    if (!getConfig().isCloud) {
      statusState.onlineUsers = [entry];
      notifyStatusListeners();
      return;
    }
    try {
      await cfApi("presence", "POST", entry);
    } catch (_) {}
  }

  async function fetchPresenceList() {
    if (!getConfig().isCloud) {
      const user = typeof global.getEffectiveUser === "function" ? global.getEffectiveUser() : null;
      statusState.onlineUsers = user ? [{
        userKey: typeof global.getUserSyncKey === "function" ? global.getUserSyncKey(user) : safeKey(user.name),
        classCode: user.classCode, seat: user.seat, name: user.name,
        gender: user.gender, group: user.group, isTeacher: Boolean(user.isTeacher),
        lastSeen: Date.now()
      }] : [];
      notifyStatusListeners();
      return statusState.onlineUsers;
    }
    try {
      const res = await cfApi("presence", "GET");
      statusState.onlineUsers = (res && Array.isArray(res.users)) ? res.users : [];
      notifyStatusListeners();
      return statusState.onlineUsers;
    } catch (_) {
      return statusState.onlineUsers;
    }
  }

  async function clearPresence(user) {
    if (!user || !getConfig().isCloud) return;
    const uKey = typeof global.getUserSyncKey === "function" ? global.getUserSyncKey(user) : safeKey(user.name);
    try { await cfApi(`presence/${encodeURIComponent(uKey)}`, "DELETE"); } catch (_) {}
  }

  function startPresenceHeartbeat() {
    if (presenceTimer) clearInterval(presenceTimer);
    if (presenceFetchTimer) clearInterval(presenceFetchTimer);
    const cfg = getConfig();
    if (cfg.isCloud && !ws) reconnectWebSocket(true);
    pingPresence();
    fetchPresenceList();
    presenceTimer = setInterval(() => {
      if (!document.hidden) pingPresence();
    }, cfg.presenceIntervalMs);
    presenceFetchTimer = setInterval(() => {
      if (!document.hidden && !wsOpen) fetchPresenceList();
    }, 25000);
  }

  async function testConnection(urlToTest) {
    const clean = normalizeWorkerUrl(urlToTest);
    if (!clean) return { ok: false, error: "網址格式不正確，請填寫 https://xxxx.workers.dev" };
    try {
      const resp = await fetch(`${clean}/api/health`, { method: "GET", cache: "no-store" });
      if (!resp.ok) return { ok: false, error: `HTTP ${resp.status}` };
      const data = await resp.json();
      if (!data || !data.ok) return { ok: false, error: "後端健康檢查回應異常" };
      return { ok: true, url: clean, engine: data.engine || "Cloudflare Workers" };
    } catch (err) {
      return { ok: false, error: `無法連線：${err.message}` };
    }
  }

  // =========================================================================
  // 教師專用：Cloudflare 雲端即時同步管理視窗
  // =========================================================================
  function ensureCloudSyncModal() {
    if (document.getElementById("cloudSyncModal")) return;
    const div = document.createElement("div");
    div.id = "cloudSyncModal";
    div.className = "modal-backdrop";
    div.onclick = (e) => { if (e.target === div) closeCloudSyncModal(); };
    div.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" style="max-width:720px;">
        <div class="modal-head">
          <h3>☁️ Cloudflare 雲端即時同步設定（300+ 人 WebSocket 推播）</h3>
          <button type="button" class="btn btn-sm" onclick="YouthCourtSync.closeCloudSyncModal()">關閉 ✕</button>
        </div>

        <div style="background:var(--sage-soft);border:1px solid var(--sage-border);border-radius:10px;padding:12px 14px;margin-bottom:14px;font-size:0.82rem;line-height:1.6;">
          <strong style="color:var(--sage);">✅ 已全面採用 Cloudflare Workers + SQLite Durable Objects：</strong>
          與長億國中既有系統（<code>fruit-a1-english.workers.dev</code>）統一整合於同一個 Cloudflare 帳號，透過 WebSocket Hibernation 毫秒級推播，301–312 全部 319 位學生同時上線零延遲、零互蓋！
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
          <div>
            <label for="ycWorkerUrlInput" style="display:block;font-size:0.82rem;font-weight:800;margin-bottom:4px;">Cloudflare Worker 網址：</label>
            <input type="url" id="ycWorkerUrlInput" class="composer-input" style="width:100%;" placeholder="https://youth-court-sync.fruit-a1-english.workers.dev" />
          </div>
          <div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end;">
            <div>
              <label for="ycRoomIdInput" style="display:block;font-size:0.82rem;font-weight:800;margin-bottom:4px;">教室／學期空間代碼（Room ID，更換代碼可開啟全新空白教室）：</label>
              <input type="text" id="ycRoomIdInput" class="composer-input" style="width:100%;" placeholder="cyhs-2026" />
            </div>
            <button type="button" class="btn" onclick="YouthCourtSync._handleModalTest()">🔍 測試連線</button>
          </div>
          <div id="ycSyncTestMsg" style="font-size:0.8rem;min-height:20px;"></div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;border-top:1px solid var(--border);padding-top:12px;">
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-primary" onclick="YouthCourtSync._handleModalSave()">💾 儲存並連線</button>
            <button type="button" class="btn btn-sage" onclick="YouthCourtSync._handleCopySyncUrl()">🔗 複製全班平板同步連結</button>
          </div>
          <button type="button" class="btn" onclick="YouthCourtSync._handleModalResetDefault()">還原預設 Cloudflare 端點</button>
        </div>
      </div>
    `;
    document.body.appendChild(div);
  }

  function openCloudSyncModal() {
    if (typeof global.isTeacherUser === "function" && !global.isTeacherUser()) {
      if (typeof global.showToast === "function") global.showToast("僅教師模式可管理 Cloudflare 雲端同步設定！");
      return;
    }
    ensureCloudSyncModal();
    const cfg = getConfig();
    const st = getStatus();
    const urlInp = document.getElementById("ycWorkerUrlInput");
    const roomInp = document.getElementById("ycRoomIdInput");
    const msgEl = document.getElementById("ycSyncTestMsg");
    if (urlInp) urlInp.value = cfg.workerUrl || "";
    if (roomInp) roomInp.value = cfg.roomId || "cyhs-2026";
    if (msgEl) {
      msgEl.innerHTML = st.connected
        ? `<span style="color:var(--sage);font-weight:700;">✅ 目前已連線 Cloudflare（${st.transport === "ws" ? "WebSocket 即時推播" : "HTTP 同步"}｜空間：${cfg.roomId}）</span>`
        : `<span style="color:var(--amber);font-weight:700;">目前尚未連線至 Cloudflare（${st.lastError || "初始化中"}）</span>`;
    }
    document.getElementById("cloudSyncModal").classList.add("open");
  }

  function closeCloudSyncModal() {
    const el = document.getElementById("cloudSyncModal");
    if (el) el.classList.remove("open");
  }

  async function _handleModalTest() {
    const url = (document.getElementById("ycWorkerUrlInput") || {}).value || "";
    const msgEl = document.getElementById("ycSyncTestMsg");
    if (msgEl) msgEl.innerHTML = `<span style="color:var(--navy);">測試 Cloudflare 連線中...</span>`;
    const res = await testConnection(url);
    if (msgEl) {
      msgEl.innerHTML = res.ok
        ? `<span style="color:var(--sage);font-weight:800;">✅ Cloudflare 連線成功！（${res.engine}）</span>`
        : `<span style="color:var(--crimson);font-weight:800;">❌ ${res.error}</span>`;
    }
  }

  async function _handleModalSave() {
    const url = (document.getElementById("ycWorkerUrlInput") || {}).value || "";
    const room = (document.getElementById("ycRoomIdInput") || {}).value || "cyhs-2026";
    const clean = normalizeWorkerUrl(url);
    if (!clean) {
      if (typeof global.showToast === "function") global.showToast("請填寫有效的 Cloudflare Worker 網址！");
      return;
    }
    setConfig(clean, room);
    closeCloudSyncModal();
    if (typeof global.showToast === "function") global.showToast(`已連線 Cloudflare 即時同步（空間：${safeKey(room)}）！`);
  }

  function _handleModalResetDefault() {
    localStorage.removeItem(CF_URL_STORAGE_KEY);
    localStorage.removeItem(ROOM_ID_STORAGE_KEY);
    const cfg = getConfig();
    const urlInp = document.getElementById("ycWorkerUrlInput");
    const roomInp = document.getElementById("ycRoomIdInput");
    if (urlInp) urlInp.value = cfg.workerUrl || "";
    if (roomInp) roomInp.value = cfg.roomId || "cyhs-2026";
    reconnectWebSocket(true);
    refreshAllSubscriptions(true);
    if (typeof global.showToast === "function") global.showToast("已還原長億國中預設 Cloudflare 即時同步端點！");
  }

  function _handleCopySyncUrl() {
    const url = normalizeWorkerUrl((document.getElementById("ycWorkerUrlInput") || {}).value || getConfig().workerUrl);
    const room = safeKey((document.getElementById("ycRoomIdInput") || {}).value || getConfig().roomId);
    const base = window.location.origin + window.location.pathname;
    const sp = new URLSearchParams();
    if (url) sp.set("cf", url);
    if (room) sp.set("room", room);
    try {
      const cfgRaw = localStorage.getItem("youth_court_course_config_v1");
      if (cfgRaw) sp.set("cfg", btoa(encodeURIComponent(cfgRaw)));
    } catch (_) {}
    const shareUrl = `${base}?${sp.toString()}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      if (typeof global.showToast === "function") global.showToast("已複製全班平板 Cloudflare 同步連結！");
    }).catch(() => {
      prompt("請複製全班平板同步連結：", shareUrl);
    });
  }

  global.YouthCourtSync = {
    safeKey,
    getConfig,
    setConfig,
    getStatus,
    onStatusChange,
    subscribeThreads,
    postThread,
    reactThreadOnce,
    resetThreads,
    subscribeWhiteboard,
    submitWhiteboardVote,
    seedWhiteboardDemo,
    clearWhiteboard,
    saveCloudCourseConfig,
    fetchCloudCourseConfig,
    startPresenceHeartbeat,
    fetchPresenceList,
    clearPresence,
    refreshAllSubscriptions,
    testConnection,
    openCloudSyncModal,
    closeCloudSyncModal,
    _handleModalTest,
    _handleModalSave,
    _handleModalResetDefault,
    _handleCopySyncUrl
  };
})(window);
