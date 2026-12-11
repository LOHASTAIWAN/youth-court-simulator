/* ==========================================================================
   即時雲端資料庫同步引擎（cloud-sync.js v5.0）
   - 嚴格以班級（301–312）隔離：學生僅能檢視與互動所屬班級紀錄
   - 每案每人限 1 票、1 則發言（可隨時修改更新，禁止刪除或清除）
   - 支援 Cloudflare Worker 即時雲端同步（2秒輪詢＋離線重送佇列）與跨分頁 BroadcastChannel 即時同步
   - 學生登出只清除個人登入身分，絕不刪除資料庫中的串文與投票紀錄
   ========================================================================== */

const YC_API_URL_KEY = "youth_court_cloud_api_url_v5";
const YC_TEACHER_CLASS_KEY = "youth_court_teacher_view_class_v5";
const YC_OFFLINE_QUEUE_KEY = "youth_court_offline_queue_v5";
const DEFAULT_CLOUD_API_URL = ""; // 部署 worker.js 後可填入 https://youth-court-backend.xxxx.workers.dev 或由教師後台設定

const YC_CHANNEL = typeof BroadcastChannel !== "undefined"
  ? new BroadcastChannel("youth_court_realtime_v5")
  : null;

function initCloudApiFromUrl() {
  try {
    const api = new URLSearchParams(window.location.search).get("api");
    if (api && /^https?:\/\//i.test(api.trim())) {
      localStorage.setItem(YC_API_URL_KEY, api.trim().replace(/\/+$/, ""));
    }
  } catch (_) {}
}
initCloudApiFromUrl();

function getCloudApiUrl() {
  try {
    const saved = (localStorage.getItem(YC_API_URL_KEY) || "").trim();
    if (saved) return saved.replace(/\/+$/, "");
  } catch (_) {}
  return DEFAULT_CLOUD_API_URL;
}

function setCloudApiUrl(url) {
  const clean = String(url || "").trim().replace(/\/+$/, "");
  if (clean) localStorage.setItem(YC_API_URL_KEY, clean);
  else localStorage.removeItem(YC_API_URL_KEY);
}

// 取得目前應顯示與寫入的班級代碼（學生鎖死為自己班級；教師可切換 301–312）
function getActiveClassCode() {
  const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
  if (user && !user.isTeacher && user.classCode) {
    return String(user.classCode);
  }
  try {
    const saved = localStorage.getItem(YC_TEACHER_CLASS_KEY);
    if (saved && /^3(0[1-9]|1[0-2])$/.test(saved)) return saved;
  } catch (_) {}
  return "301";
}

function setTeacherViewClass(classCode) {
  if (typeof isTeacherUser === "function" && !isTeacherUser()) return;
  localStorage.setItem(YC_TEACHER_CLASS_KEY, String(classCode));
  broadcastSyncEvent({ type: "class_changed", classCode });
}

function getActiveClassLabel(classCode) {
  const code = classCode || getActiveClassCode();
  if (typeof CLASS_CODE_TO_LABEL !== "undefined" && CLASS_CODE_TO_LABEL[code]) {
    return `${CLASS_CODE_TO_LABEL[code]}（${code}）`;
  }
  return `${code} 班`;
}

// 依學號穩定配發 6 種高質感便利貼顏色（同一位學生永遠是同一張辨識色貼紙）
const STICKY_COLORS = [
  { name: "butter", bg: "#fef3c7", border: "#f59e0b", ink: "#451a03" },
  { name: "sky", bg: "#e0f2fe", border: "#0284c7", ink: "#0c4a6e" },
  { name: "mint", bg: "#dcfce7", border: "#16a34a", ink: "#14532d" },
  { name: "rose", bg: "#ffe4e6", border: "#e11d48", ink: "#4c0519" },
  { name: "peach", bg: "#ffedd5", border: "#ea580c", ink: "#431407" },
  { name: "lavender", bg: "#ede9fe", border: "#7c3aed", ink: "#2e1065" }
];

function getStickyColorIndex(studentId) {
  const str = String(studentId || "0");
  let sum = 0;
  for (let i = 0; i < str.length; i++) sum = (sum * 31 + str.charCodeAt(i)) % 997;
  return sum % STICKY_COLORS.length;
}

function getStickyPalette(idx) {
  return STICKY_COLORS[Math.abs(Number(idx) || 0) % STICKY_COLORS.length];
}

// 本地持久儲存鍵（絕不因學生登出而刪除！）
function voteStoreKey(classCode, caseId) {
  return `yc_db_v5_votes_${classCode}_${caseId}`;
}
function postStoreKey(classCode, topicKey, platform) {
  return `yc_db_v5_posts_${classCode}_${topicKey}_${platform}`;
}
function verdictStoreKey(classCode, caseId) {
  return `yc_db_v5_verdict_${classCode}_${caseId}`;
}

function readLocalMap(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function writeLocalMap(key, obj) {
  try {
    localStorage.setItem(key, JSON.stringify(obj));
  } catch (_) {}
}

function broadcastSyncEvent(payload) {
  if (YC_CHANNEL) {
    try { YC_CHANNEL.postMessage({ ...payload, ts: Date.now() }); } catch (_) {}
  }
}

// 離線補傳佇列
function enqueueCloudWrite(payload) {
  try {
    const q = JSON.parse(localStorage.getItem(YC_OFFLINE_QUEUE_KEY) || "[]");
    q.push({ payload, ts: Date.now() });
    localStorage.setItem(YC_OFFLINE_QUEUE_KEY, JSON.stringify(q.slice(-100)));
  } catch (_) {}
}

async function flushOfflineQueue() {
  const api = getCloudApiUrl();
  if (!api) return;
  let q = [];
  try { q = JSON.parse(localStorage.getItem(YC_OFFLINE_QUEUE_KEY) || "[]"); } catch (_) {}
  if (!q.length) return;
  const remaining = [];
  for (const item of q) {
    try {
      const res = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload)
      });
      if (!res.ok) remaining.push(item);
    } catch (_) {
      remaining.push(item);
    }
  }
  localStorage.setItem(YC_OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
}

async function postToCloud(payload) {
  const api = getCloudApiUrl();
  if (!api) return { ok: true, mode: "local" };
  try {
    const headers = { "Content-Type": "application/json" };
    if (typeof TEACHER_PASS_HASH !== "undefined" && typeof isTeacherUser === "function" && isTeacherUser()) {
      headers["X-Teacher-Hash"] = TEACHER_PASS_HASH;
    }
    const res = await fetch(api, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({ ok: res.ok }));
    if (!res.ok) return { ok: false, status: res.status, error: data.error || "雲端寫入失敗" };
    return { ok: true, mode: "cloud", data };
  } catch (err) {
    enqueueCloudWrite(payload);
    return { ok: true, mode: "queued", error: err.message };
  }
}

/* ==========================================================================
   公開資料存取 API（班級隔離 ＋ 每人限1票／1則發言，可修改不可刪除）
   ========================================================================== */
function getClassVotes(classCode, caseId) {
  const map = readLocalMap(voteStoreKey(classCode, caseId));
  return Object.values(map).sort((a, b) => (a.seatNum || 0) - (b.seatNum || 0) || (a.createdAt || 0) - (b.createdAt || 0));
}

function getStudentVote(classCode, caseId, studentId) {
  const map = readLocalMap(voteStoreKey(classCode, caseId));
  return map[String(studentId)] || null;
}

async function upsertClassVote(voteData) {
  const classCode = String(voteData.classCode);
  const caseId = String(voteData.caseId);
  const studentId = String(voteData.studentId);
  const key = voteStoreKey(classCode, caseId);
  const map = readLocalMap(key);
  const existing = map[studentId];
  const now = Date.now();

  const record = {
    studentId,
    classCode,
    caseId,
    seat: String(voteData.seat || "0"),
    seatNum: parseInt(voteData.seat, 10) || 0,
    name: String(voteData.name || ""),
    gender: String(voteData.gender || ""),
    isTeacher: Boolean(voteData.isTeacher),
    guilty: Boolean(voteData.guilty),
    severity: Math.max(1, Math.min(10, Number(voteData.severity) || 5)),
    quadrant: String(voteData.quadrant || computeQuadrant(Boolean(voteData.guilty), Number(voteData.severity) || 5)),
    sentenceIdx: Number.isInteger(voteData.sentenceIdx) ? voteData.sentenceIdx : 2,
    score: Number(voteData.score) || 48,
    reason: String(voteData.reason || "").trim().slice(0, 120),
    colorIdx: getStickyColorIndex(studentId),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
    edited: Boolean(existing),
    timeStr: new Date(now).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })
  };

  map[studentId] = record;
  writeLocalMap(key, map);
  broadcastSyncEvent({ type: "vote_updated", classCode, caseId });

  const cloudRes = await postToCloud({ action: "upsert_vote", ...record });
  return { record, cloudRes };
}

function computeQuadrant(guilty, severity) {
  const heavy = Number(severity) >= 6;
  if (guilty && heavy) return "Q1";     // 右上：有罪＋重判／長刑期
  if (!guilty && heavy) return "Q2";    // 左上：無罪／從輕＋長期輔導介入
  if (!guilty && !heavy) return "Q3";   // 左下：無罪／不付審理＋輕度提醒
  return "Q4";                          // 右下：有罪＋輕判／短刑期
}

function getClassPosts(classCode, topicKey, platform) {
  const map = readLocalMap(postStoreKey(classCode, topicKey, platform));
  const arr = Object.values(map);
  if (platform === "line") {
    return arr.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }
  return arr.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
}

function getStudentPost(classCode, topicKey, platform, studentId) {
  const map = readLocalMap(postStoreKey(classCode, topicKey, platform));
  return map[String(studentId)] || null;
}

async function upsertClassPost(postData) {
  const classCode = String(postData.classCode);
  const topicKey = String(postData.topicKey);
  const platform = postData.platform === "line" ? "line" : "threads";
  const studentId = String(postData.studentId);
  const key = postStoreKey(classCode, topicKey, platform);
  const map = readLocalMap(key);
  const existing = map[studentId];
  const now = Date.now();

  const record = {
    id: `${classCode}_${topicKey}_${platform}_${studentId}`,
    studentId,
    classCode,
    topicKey,
    platform,
    seat: String(postData.seat || "0"),
    author: String(postData.author || ""),
    roleId: String(postData.roleId || "passerby"),
    text: String(postData.text || "").trim().slice(0, 240),
    likes: existing ? (existing.likes || 1) : 1,
    reposts: existing ? (existing.reposts || 0) : 0,
    anger: existing ? (existing.anger || 0) : (postData.roleId === "troll" ? 2 : 0),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
    edited: Boolean(existing),
    time: new Date(now).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })
  };

  map[studentId] = record;
  writeLocalMap(key, map);
  broadcastSyncEvent({ type: "post_updated", classCode, topicKey, platform });

  const cloudRes = await postToCloud({ action: "upsert_post", ...record });
  return { record, cloudRes };
}

async function reactClassPost(classCode, topicKey, targetStudentId, field) {
  const key = postStoreKey(classCode, topicKey, "threads");
  const map = readLocalMap(key);
  if (map[targetStudentId]) {
    map[targetStudentId][field] = (map[targetStudentId][field] || 0) + 1;
    writeLocalMap(key, map);
    broadcastSyncEvent({ type: "post_updated", classCode, topicKey, platform: "threads" });
  }
  return postToCloud({
    action: "react_post",
    classCode,
    topicKey,
    targetStudentId,
    field
  });
}

function getClassVerdict(classCode, caseId) {
  try {
    const raw = localStorage.getItem(verdictStoreKey(classCode, caseId));
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

async function saveClassVerdict(verdictData) {
  const classCode = String(verdictData.classCode);
  const caseId = String(verdictData.caseId);
  const now = Date.now();
  const record = {
    ...verdictData,
    classCode,
    caseId,
    updatedAt: now,
    timeStr: new Date(now).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })
  };
  try { localStorage.setItem(verdictStoreKey(classCode, caseId), JSON.stringify(record)); } catch (_) {}
  broadcastSyncEvent({ type: "verdict_updated", classCode, caseId });
  const cloudRes = await postToCloud({ action: "save_verdict", ...record });
  return { record, cloudRes };
}

// 從雲端拉取指定班級＋案件的最新即時狀態並合併到本地持久快取
let lastSyncDigest = "";
async function pullClassRealtimeSync(classCode, caseId, topicKey) {
  const api = getCloudApiUrl();
  if (!api || !classCode) return { synced: false, mode: "local" };

  await flushOfflineQueue();

  try {
    const url = `${api}/api/sync?class=${encodeURIComponent(classCode)}&case=${encodeURIComponent(caseId)}&topic=${encodeURIComponent(topicKey || caseId)}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return { synced: false, mode: "error" };
    const data = await res.json();
    if (!data || !data.ok) return { synced: false, mode: "error" };

    // 合併 votes（以 studentId 為鍵，較新 updatedAt 勝出，確保零遺失）
    const vKey = voteStoreKey(classCode, caseId);
    const localVotes = readLocalMap(vKey);
    (data.votes || []).forEach((rv) => {
      const lv = localVotes[rv.studentId];
      if (!lv || (rv.updatedAt || 0) >= (lv.updatedAt || 0)) {
        localVotes[rv.studentId] = rv;
      }
    });
    writeLocalMap(vKey, localVotes);

    // 合併 threads posts
    const tKey = postStoreKey(classCode, topicKey || caseId, "threads");
    const localT = readLocalMap(tKey);
    (data.threadsPosts || []).forEach((rp) => {
      const lp = localT[rp.studentId];
      if (!lp || (rp.updatedAt || 0) >= (lp.updatedAt || 0)) {
        localT[rp.studentId] = rp;
      }
    });
    writeLocalMap(tKey, localT);

    // 合併 line messages
    const lKey = postStoreKey(classCode, topicKey || caseId, "line");
    const localL = readLocalMap(lKey);
    (data.lineMessages || []).forEach((rp) => {
      const lp = localL[rp.studentId];
      if (!lp || (rp.updatedAt || 0) >= (lp.updatedAt || 0)) {
        localL[rp.studentId] = rp;
      }
    });
    writeLocalMap(lKey, localL);

    if (data.verdict) {
      try { localStorage.setItem(verdictStoreKey(classCode, caseId), JSON.stringify(data.verdict)); } catch (_) {}
    }

    if (data.courseConfig && data.courseConfig.lessons) {
      try { localStorage.setItem("youth_court_course_config_v1", JSON.stringify(data.courseConfig)); } catch (_) {}
    }

    const digest = JSON.stringify({
      v: Object.keys(localVotes).length,
      vu: Object.values(localVotes).reduce((s, x) => s + (x.updatedAt || 0), 0),
      t: Object.keys(localT).length,
      tu: Object.values(localT).reduce((s, x) => s + (x.updatedAt || 0) + (x.likes || 0) + (x.anger || 0), 0),
      l: Object.keys(localL).length,
      lu: Object.values(localL).reduce((s, x) => s + (x.updatedAt || 0), 0),
      vd: data.verdict ? data.verdict.updatedAt : 0
    });
    const changed = digest !== lastSyncDigest;
    lastSyncDigest = digest;
    return { synced: true, changed, mode: "cloud", serverTime: data.serverTime };
  } catch (_) {
    return { synced: false, mode: "offline" };
  }
}

// 啟動 2 秒即時同步輪詢器（分頁隱藏時自動暫停省電）
function startRealtimePolling(getParamsFn, onUpdateFn, intervalMs = 2000) {
  let busy = false;
  const tick = async () => {
    if (busy || document.hidden) return;
    const p = getParamsFn();
    if (!p || !p.classCode) return;
    busy = true;
    try {
      const res = await pullClassRealtimeSync(p.classCode, p.caseId, p.topicKey);
      if (res.synced && res.changed && typeof onUpdateFn === "function") {
        onUpdateFn(res);
      }
    } finally {
      busy = false;
    }
  };
  tick();
  const timer = setInterval(tick, intervalMs);

  if (YC_CHANNEL) {
    YC_CHANNEL.onmessage = () => {
      if (typeof onUpdateFn === "function") onUpdateFn({ synced: true, changed: true, mode: "broadcast" });
    };
  }
  window.addEventListener("storage", (e) => {
    if (e.key && e.key.startsWith("yc_db_v5_")) {
      if (typeof onUpdateFn === "function") onUpdateFn({ synced: true, changed: true, mode: "storage" });
    }
  });
  return () => clearInterval(timer);
}
