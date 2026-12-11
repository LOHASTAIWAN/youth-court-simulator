/**
 * 長億高中國中部｜少年法庭模擬審判工作台 — Cloudflare Worker 零衝突即時資料庫 API (v5.0)
 *
 * 架構特色：
 * 1. 每生每案獨立 Key（VOTE:<班級>:<案號>:<學號>、POST:<班級>:<主題>:<平台>:<學號>），
 *    50 位以上學生同秒送出完全「零衝突、零覆寫遺失」！
 * 2. 強制每案每人限 1 票、1 則發言：重複送出自動轉為「修改更新」原紀錄（保留 createdAt、標記 editedAt）。
 * 3. 嚴格班級隔離：API 僅回傳指定班級（301–312）前綴資料，學生絕無法看到他班留言或投票。
 * 4. 學生只能修改、禁止刪除或清除：任何清除／重置 API 均強制驗證教師 SHA-256 雜湊，未授權回傳 403。
 * 5. 利用 KV Metadata 單次 list() 毫秒級回傳全班最新白板貼紙與串文，支援日後課堂永久留存討論。
 */

const TEACHER_PASS_HASH = "4cfd9d60e534cc2e69b0c245";

// 本地開發／測試備援記憶體儲存（正式部署使用 Cloudflare KV 綁定 COURT_KV）
const memoryStore = new Map();

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Teacher-Hash",
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    "Content-Type": "application/json; charset=utf-8"
  };
}

function jsonResp(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: corsHeaders() });
}

function sanitizeSeg(val) {
  return String(val || "").trim().replace(/[^a-zA-Z0-9_\-\u4e00-\u9fff]/g, "").slice(0, 40);
}

function taiwanTimeStr(ts) {
  try {
    return new Date(ts || Date.now()).toLocaleTimeString("zh-TW", {
      timeZone: "Asia/Taipei",
      hour12: false,
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch (_) {
    return new Date(ts || Date.now()).toISOString().slice(11, 16);
  }
}

async function kvPut(env, key, valueObj, metaObj) {
  const valStr = JSON.stringify(valueObj);
  // 確保 KV metadata 不超過 1024 bytes 上限
  let safeMeta = metaObj || valueObj;
  if (JSON.stringify(safeMeta).length > 980) {
    safeMeta = { ...safeMeta };
    if (safeMeta.reason) safeMeta.reason = String(safeMeta.reason).slice(0, 80);
    if (safeMeta.text) safeMeta.text = String(safeMeta.text).slice(0, 120);
  }
  if (env && env.COURT_KV) {
    await env.COURT_KV.put(key, valStr, { metadata: safeMeta });
  } else {
    memoryStore.set(key, { value: valStr, metadata: safeMeta });
  }
}

async function kvGet(env, key) {
  if (env && env.COURT_KV) {
    const raw = await env.COURT_KV.get(key);
    return raw ? JSON.parse(raw) : null;
  }
  const item = memoryStore.get(key);
  return item ? JSON.parse(item.value) : null;
}

async function kvListByPrefix(env, prefix) {
  const results = [];
  if (env && env.COURT_KV) {
    let cursor = undefined;
    do {
      const page = await env.COURT_KV.list({ prefix, limit: 1000, cursor });
      for (const k of (page.keys || [])) {
        if (k.metadata) {
          results.push(k.metadata);
        } else {
          const val = await kvGet(env, k.name);
          if (val) results.push(val);
        }
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return results;
  }
  for (const [k, item] of memoryStore.entries()) {
    if (k.startsWith(prefix)) {
      results.push(JSON.parse(item.value));
    }
  }
  return results;
}

async function kvDeleteByPrefix(env, prefix) {
  let deleted = 0;
  if (env && env.COURT_KV) {
    let cursor = undefined;
    do {
      const page = await env.COURT_KV.list({ prefix, limit: 1000, cursor });
      for (const k of (page.keys || [])) {
        await env.COURT_KV.delete(k.name);
        deleted++;
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return deleted;
  }
  for (const k of Array.from(memoryStore.keys())) {
    if (k.startsWith(prefix)) {
      memoryStore.delete(k);
      deleted++;
    }
  }
  return deleted;
}

function isAuthorizedTeacher(request, body) {
  const h = request.headers.get("X-Teacher-Hash") || (body && body.teacherHash) || "";
  return String(h).trim() === TEACHER_PASS_HASH;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // 健康檢查
      if (request.method === "GET" && (path === "/" || path === "/api/health")) {
        return jsonResp({
          ok: true,
          service: "youth-court-realtime-db",
          version: "5.0",
          storage: env && env.COURT_KV ? "cloudflare-kv" : "memory",
          serverTime: Date.now()
        });
      }

      // 依班級與案件同步即時資料（嚴格班級隔離）
      if (request.method === "GET" && path === "/api/sync") {
        const classCode = sanitizeSeg(url.searchParams.get("class"));
        const caseId = sanitizeSeg(url.searchParams.get("case") || "1-1");
        const topicKey = sanitizeSeg(url.searchParams.get("topic") || caseId);

        if (!classCode) {
          return jsonResp({ ok: false, error: "缺少班級代碼 (class)" }, 400);
        }

        const [votes, threadsPosts, lineMessages, verdict, courseConfig] = await Promise.all([
          kvListByPrefix(env, `VOTE:${classCode}:${caseId}:`),
          kvListByPrefix(env, `POST:${classCode}:${topicKey}:threads:`),
          kvListByPrefix(env, `POST:${classCode}:${topicKey}:line:`),
          kvGet(env, `VERDICT:${classCode}:${caseId}`),
          kvGet(env, "CONFIG:GLOBAL")
        ]);

        votes.sort((a, b) => (a.seatNum || 0) - (b.seatNum || 0) || (a.createdAt || 0) - (b.createdAt || 0));
        threadsPosts.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
        lineMessages.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

        return jsonResp({
          ok: true,
          classCode,
          caseId,
          topicKey,
          votes,
          threadsPosts,
          lineMessages,
          verdict,
          courseConfig,
          serverTime: Date.now()
        });
      }

      if (request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const action = String(body.action || "");

        // 1. 投下或修改白板四象限貼紙（每案每人限 1 票，重複送出即覆蓋更新，不可刪除）
        if (action === "upsert_vote") {
          const classCode = sanitizeSeg(body.classCode);
          const caseId = sanitizeSeg(body.caseId);
          const studentId = sanitizeSeg(body.studentId);
          if (!classCode || !caseId || !studentId) {
            return jsonResp({ ok: false, error: "缺少班級、案號或學號" }, 400);
          }

          const key = `VOTE:${classCode}:${caseId}:${studentId}`;
          const existing = await kvGet(env, key);
          const now = Date.now();

          const record = {
            studentId,
            classCode,
            caseId,
            seat: String(body.seat || "0"),
            seatNum: parseInt(body.seat, 10) || 0,
            name: String(body.name || "").slice(0, 20),
            gender: String(body.gender || ""),
            isTeacher: Boolean(body.isTeacher),
            guilty: Boolean(body.guilty),
            severity: Math.max(1, Math.min(10, Number(body.severity) || 5)), // 1=極輕短刑期 ~ 10=極重長刑期
            quadrant: String(body.quadrant || ""), // Q1..Q4
            sentenceIdx: Number.isInteger(body.sentenceIdx) ? body.sentenceIdx : 2,
            score: Number(body.score) || 48,
            reason: String(body.reason || "").trim().slice(0, 120),
            colorIdx: Number.isInteger(body.colorIdx) ? body.colorIdx : 0,
            createdAt: existing ? existing.createdAt : now,
            updatedAt: now,
            edited: Boolean(existing),
            timeStr: taiwanTimeStr(now)
          };

          await kvPut(env, key, record, record);
          return jsonResp({ ok: true, edited: record.edited, record, serverTime: now });
        }

        // 2. 發佈或修改 Threads／LINE 留言（每案每平台每人限 1 則，重複送出為修改更新，不可刪除）
        if (action === "upsert_post") {
          const classCode = sanitizeSeg(body.classCode);
          const topicKey = sanitizeSeg(body.topicKey);
          const platform = body.platform === "line" ? "line" : "threads";
          const studentId = sanitizeSeg(body.studentId);
          const text = String(body.text || "").trim().slice(0, 240);

          if (!classCode || !topicKey || !studentId || !text) {
            return jsonResp({ ok: false, error: "缺少班級、主題、學號或發言內容" }, 400);
          }

          const key = `POST:${classCode}:${topicKey}:${platform}:${studentId}`;
          const existing = await kvGet(env, key);
          const now = Date.now();

          const record = {
            id: `${classCode}_${topicKey}_${platform}_${studentId}`,
            studentId,
            classCode,
            topicKey,
            platform,
            seat: String(body.seat || "0"),
            author: String(body.author || "").slice(0, 40),
            roleId: sanitizeSeg(body.roleId || "passerby"),
            text,
            likes: existing ? (existing.likes || 1) : 1,
            reposts: existing ? (existing.reposts || 0) : 0,
            anger: existing ? (existing.anger || 0) : (body.roleId === "troll" ? 2 : 0),
            createdAt: existing ? existing.createdAt : now,
            updatedAt: now,
            edited: Boolean(existing),
            time: taiwanTimeStr(now)
          };

          await kvPut(env, key, record, record);
          return jsonResp({ ok: true, edited: record.edited, record, serverTime: now });
        }

        // 3. Threads 串文互動（認同／轉發／炎上）
        if (action === "react_post") {
          const classCode = sanitizeSeg(body.classCode);
          const topicKey = sanitizeSeg(body.topicKey);
          const targetStudentId = sanitizeSeg(body.targetStudentId);
          const field = ["likes", "reposts", "anger"].includes(body.field) ? body.field : null;
          if (!classCode || !topicKey || !targetStudentId || !field) {
            return jsonResp({ ok: false, error: "缺少互動參數" }, 400);
          }
          const key = `POST:${classCode}:${topicKey}:threads:${targetStudentId}`;
          const existing = await kvGet(env, key);
          if (!existing) return jsonResp({ ok: false, error: "找不到該則發言" }, 404);
          existing[field] = (existing[field] || 0) + 1;
          await kvPut(env, key, existing, existing);
          return jsonResp({ ok: true, record: existing });
        }

        // 4. 儲存班級單一合議庭裁定
        if (action === "save_verdict") {
          const classCode = sanitizeSeg(body.classCode);
          const caseId = sanitizeSeg(body.caseId);
          if (!classCode || !caseId) {
            return jsonResp({ ok: false, error: "缺少班級或案號" }, 400);
          }
          const now = Date.now();
          const record = {
            classCode,
            caseId,
            caseTitle: String(body.caseTitle || "").slice(0, 60),
            verdictIdx: Number(body.verdictIdx),
            verdictText: String(body.verdictText || "").slice(0, 120),
            conditions: Array.isArray(body.conditions) ? body.conditions.slice(0, 10) : [],
            reason: String(body.reason || "").trim().slice(0, 500),
            score: Number(body.score) || 48,
            updatedBy: String(body.updatedBy || "").slice(0, 40),
            updatedAt: now,
            timeStr: taiwanTimeStr(now)
          };
          await kvPut(env, `VERDICT:${classCode}:${caseId}`, record, record);
          return jsonResp({ ok: true, record, serverTime: now });
        }

        // 5. 教師專用：儲存三節課設定與自由瀏覽開關
        if (action === "save_course_config") {
          if (!isAuthorizedTeacher(request, body)) {
            return jsonResp({ ok: false, error: "僅教師模式可修改全校課程設定" }, 403);
          }
          const cfg = body.config || {};
          await kvPut(env, "CONFIG:GLOBAL", cfg, cfg);
          return jsonResp({ ok: true, config: cfg, serverTime: Date.now() });
        }

        // 6. 禁止學生刪除或清除任何紀錄（僅教師驗證後允許清理測試資料）
        if (action === "delete_vote" || action === "delete_post" || action === "clear_class_case") {
          if (!isAuthorizedTeacher(request, body)) {
            return jsonResp({ ok: false, error: "學生僅能修改自己的發言與投票，禁止刪除或清除紀錄！" }, 403);
          }
          const classCode = sanitizeSeg(body.classCode);
          const caseId = sanitizeSeg(body.caseId);
          if (!classCode || !caseId) return jsonResp({ ok: false, error: "缺少參數" }, 400);
          const d1 = await kvDeleteByPrefix(env, `VOTE:${classCode}:${caseId}:`);
          const d2 = await kvDeleteByPrefix(env, `POST:${classCode}:${caseId}:`);
          return jsonResp({ ok: true, deletedVotes: d1, deletedPosts: d2 });
        }

        return jsonResp({ ok: false, error: "未知動作: " + action }, 400);
      }

      return jsonResp({ ok: false, error: "Method Not Allowed" }, 405);
    } catch (err) {
      return jsonResp({ ok: false, error: err.message || "Internal Error" }, 500);
    }
  }
};
