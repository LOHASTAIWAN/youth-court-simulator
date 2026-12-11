/* ==========================================================================
   即時雲端資料庫同步引擎（cloud-sync.js v6.0）
   後端引擎：Cloudflare Workers + SQLite Durable Objects + WebSocket Hibernation
   預設端點：https://youth-court-sync.fruit-a1-english.workers.dev（免設定自動連線）
   - 嚴格以班級（101–111、301–312）隔離：topicId = <班級>__<案號>__<平台>，boardId = <班級>__<案號>
   - 全網規範：每案每人限投 1 票、限發 2 則留言（皆可隨時修改更新，禁止刪除或清除）
   - 學生登出只清除個人登入身分，絕不刪除資料庫中的串文與投票紀錄
   ========================================================================== */

const YC_API_URL_KEY = "youth_court_cloud_api_url_v5";
const YC_TEACHER_CLASS_KEY = "youth_court_teacher_view_class_v5";
const YC_OFFLINE_QUEUE_KEY = "youth_court_offline_queue_v5";
const YC_COURSE_CONFIG_KEY = "youth_court_course_config_v2";
const MAX_POSTS_PER_CASE = 2;

const DEFAULT_CLOUD_API_URL =
  (typeof window !== "undefined" && window.YOUTH_COURT_SYNC_CONFIG && window.YOUTH_COURT_SYNC_CONFIG.workerUrl) ||
  "https://youth-court-sync.fruit-a1-english.workers.dev";
const DEFAULT_ROOM_ID =
  (typeof window !== "undefined" && window.YOUTH_COURT_SYNC_CONFIG && window.YOUTH_COURT_SYNC_CONFIG.roomId) ||
  "cyhs-2026";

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

function getRoomId() {
  return DEFAULT_ROOM_ID;
}

function setCloudApiUrl(url) {
  const clean = String(url || "").trim().replace(/\/+$/, "");
  if (clean) localStorage.setItem(YC_API_URL_KEY, clean);
  else localStorage.removeItem(YC_API_URL_KEY);
}

// 取得目前應顯示與寫入的班級代碼（學生鎖死為自己班級；教師可切換 101–111、301–312）
function getActiveClassCode() {
  const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
  if (user && !user.isTeacher && user.classCode) {
    return String(user.classCode);
  }
  try {
    const saved = localStorage.getItem(YC_TEACHER_CLASS_KEY);
    if (saved && /^(1(0[1-9]|1[0-1])|3(0[1-9]|1[0-2]))$/.test(saved)) return saved;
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

// 依學號穩定配發 6 種高質感便利貼顏色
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

// 嚴格班級隔離的 Durable Object 頻道鍵
function makeBoardId(classCode, caseId) {
  return `${classCode}__${caseId}`;
}
function makeTopicId(classCode, topicKey, platform) {
  return `${classCode}__${topicKey}__${platform}`;
}
function makeVerdictBoardId(classCode, caseId) {
  return `verdict__${classCode}__${caseId}`;
}

// 解析發言槽位鍵：每人每案限 slot 1 與 slot 2（向下相容舊版無 __s1 後綴資料）
function parsePostSlotKey(rawKey) {
  const str = String(rawKey || "").trim();
  const m = str.match(/^(.+)__s([12])$/);
  if (m) {
    const slot = Number(m[2]);
    return { studentId: m[1], slot, slotKey: `${m[1]}__s${slot}` };
  }
  return { studentId: str, slot: 1, slotKey: `${str}__s1` };
}

function makePostSlotKey(studentId, slot) {
  const s = Number(slot) === 2 ? 2 : 1;
  return `${String(studentId)}__s${s}`;
}

// 本地持久快取鍵（絕不因學生登出而刪除！）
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

// 讀取本地留言表並自動將舊版單則 key（studentId）正規化為 slotKey（studentId__s1）
function readNormalizedPostMap(classCode, topicKey, platform) {
  const key = postStoreKey(classCode, topicKey, platform);
  const raw = readLocalMap(key);
  const out = {};
  let migrated = false;
  Object.entries(raw).forEach(([k, val]) => {
    if (!val || typeof val !== "object") return;
    const parsed = parsePostSlotKey(val.slotKey || k);
    const prev = out[parsed.slotKey];
    if (!prev || (Number(val.updatedAt) || Number(val.createdAt) || 0) >= (Number(prev.updatedAt) || Number(prev.createdAt) || 0)) {
      out[parsed.slotKey] = {
        ...val,
        studentId: parsed.studentId,
        slot: parsed.slot,
        slotKey: parsed.slotKey
      };
    }
    if (k !== parsed.slotKey) migrated = true;
  });
  if (migrated) writeLocalMap(key, out);
  return out;
}

function broadcastSyncEvent(payload) {
  if (YC_CHANNEL) {
    try { YC_CHANNEL.postMessage({ ...payload, ts: Date.now() }); } catch (_) {}
  }
}

function computeQuadrant(guilty, severity) {
  const heavy = Number(severity) >= 6;
  if (guilty && heavy) return "Q1";     // 右上：有罪＋重判／長刑期
  if (!guilty && heavy) return "Q2";    // 左上：無罪／從輕＋長期輔導介入
  if (!guilty && !heavy) return "Q3";   // 左下：無罪／不付審理＋輕度提醒
  return "Q4";                          // 右下：有罪＋輕判／短刑期
}

// 離線補傳佇列
function enqueueCloudRequest(url, method, body) {
  try {
    const q = JSON.parse(localStorage.getItem(YC_OFFLINE_QUEUE_KEY) || "[]");
    q.push({ url, method, body, ts: Date.now() });
    localStorage.setItem(YC_OFFLINE_QUEUE_KEY, JSON.stringify(q.slice(-100)));
  } catch (_) {}
}

async function flushOfflineQueue() {
  let q = [];
  try { q = JSON.parse(localStorage.getItem(YC_OFFLINE_QUEUE_KEY) || "[]"); } catch (_) {}
  if (!q.length) return;
  const remaining = [];
  for (const item of q) {
    try {
      const res = await fetch(item.url, {
        method: item.method || "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.body)
      });
      if (!res.ok) remaining.push(item);
    } catch (_) {
      remaining.push(item);
    }
  }
  localStorage.setItem(YC_OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
}

async function sendToWorker(path, method, body) {
  const api = getCloudApiUrl();
  if (!api) return { ok: true, mode: "local" };
  const url = `${api}/api/room/${encodeURIComponent(getRoomId())}${path}`;
  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({ ok: res.ok }));
    if (!res.ok) return { ok: false, status: res.status, error: data.error || "雲端寫入失敗" };
    return { ok: true, mode: "cloud", data };
  } catch (err) {
    enqueueCloudRequest(url, method, body);
    return { ok: true, mode: "queued", error: err.message };
  }
}

/* ==========================================================================
   將 Cloudflare Durable Object 的 threads_posts 轉為「每人每案限 2 則」
   並完整保留每一則的「未修改原稿＋歷次修改紀錄（history）」供教師稽核
   ========================================================================== */
function normalizeCloudThreadsPayload(data, classCode, topicKey, platform) {
  const rawPosts = (data && data.posts) ? Object.values(data.posts) : [];
  const rawReactions = (data && data.reactions) ? data.reactions : {};

  // 先計算每個 post_id 的反應數
  const rxCountByPost = {};
  Object.keys(rawReactions).forEach((pid) => {
    const counts = { likes: 0, reposts: 0, anger: 0 };
    Object.values(rawReactions[pid] || {}).forEach((rx) => {
      if (rx && counts[rx.type] !== undefined) counts[rx.type]++;
    });
    rxCountByPost[pid] = counts;
  });

  // 依 slotKey（studentId__s1 或 studentId__s2）蒐集所有版本，按時間正序排列以保留「未修改原稿」
  const versionsBySlot = {};
  rawPosts.forEach((p) => {
    const rawAk = String(p.authorKey || p.id || "").trim();
    if (!rawAk) return;
    const { studentId, slot, slotKey } = parsePostSlotKey(rawAk);
    if (slot < 1 || slot > MAX_POSTS_PER_CASE) return;
    if (!versionsBySlot[slotKey]) versionsBySlot[slotKey] = [];
    versionsBySlot[slotKey].push({ ...p, _studentId: studentId, _slot: slot, _slotKey: slotKey });
  });

  const validRoles = ["perpetrator", "victim", "lawyer", "passerby", "troll"];
  const resolveRole = (p) => (validRoles.includes(p.group) ? p.group : (validRoles.includes(p.roleId) ? p.roleId : "passerby"));

  const normalizedMap = {};
  Object.entries(versionsBySlot).forEach(([slotKey, list]) => {
    list.sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
    const latest = list[list.length - 1];
    const first = list[0];
    const rx = rxCountByPost[latest.id] || { likes: 0, reposts: 0, anger: 0 };
    const ts = Number(latest.createdAt) || Date.now();
    const firstTs = Number(first.createdAt) || ts;

    const history = list.map((item, idx) => {
      const t = Number(item.createdAt) || ts;
      return {
        version: idx + 1,
        isOriginal: idx === 0,
        id: item.id,
        roleId: resolveRole(item),
        text: item.text || "",
        createdAt: t,
        time: new Date(t).toLocaleString("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      };
    });

    normalizedMap[slotKey] = {
      id: latest.id,
      slotKey,
      slot: latest._slot,
      studentId: latest._studentId,
      classCode: latest.classCode || classCode,
      topicKey,
      platform: "threads",
      seat: String(latest.seat || "0"),
      name: String(latest.name || ""),
      author: latest.author || `${latest.classCode || classCode} ${latest.seat || ""}號 ${latest.name || ""}`,
      roleId: resolveRole(latest),
      text: latest.text || "",
      likes: rx.likes,
      reposts: rx.reposts,
      anger: rx.anger,
      createdAt: firstTs,
      updatedAt: ts,
      edited: list.length > 1,
      revisionCount: list.length,
      originalText: first.text || "",
      originalRoleId: resolveRole(first),
      originalTime: new Date(firstTs).toLocaleString("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }),
      history,
      time: new Date(ts).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })
    };
  });
  return normalizedMap;
}

/* ==========================================================================
   公開資料存取 API（班級隔離 ＋ 每人限 1 票／2 則發言，完整保留未修改原稿）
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
  const timeFull = new Date(now).toLocaleString("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  const timeShort = new Date(now).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" });

  const severity = Math.max(1, Math.min(10, Number(voteData.severity) || 5));
  const guilty = Boolean(voteData.guilty);
  const quadrant = String(voteData.quadrant || computeQuadrant(guilty, severity));
  const reason = String(voteData.reason || "").trim().slice(0, 120);

  // 建立完整修改歷史（含第 1 版未修改原稿）
  let prevHistory = [];
  if (existing) {
    if (Array.isArray(existing.history) && existing.history.length) {
      prevHistory = existing.history.slice(-15);
    } else {
      const origTs = existing.createdAt || existing.updatedAt || now;
      prevHistory = [{
        version: 1,
        isOriginal: true,
        guilty: Boolean(existing.guilty),
        severity: Number(existing.severity) || 5,
        quadrant: existing.quadrant || computeQuadrant(Boolean(existing.guilty), Number(existing.severity) || 5),
        reason: existing.reason || "",
        at: origTs,
        timeStr: existing.timeStr || new Date(origTs).toLocaleString("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      }];
    }
  }

  const nextEntry = {
    version: prevHistory.length + 1,
    isOriginal: prevHistory.length === 0,
    guilty,
    severity,
    quadrant,
    reason,
    at: now,
    timeStr: timeFull
  };
  const history = [...prevHistory, nextEntry];

  const record = {
    voterKey: studentId,
    studentId,
    classCode,
    caseId,
    seat: String(voteData.seat || "0"),
    seatNum: parseInt(voteData.seat, 10) || 0,
    name: String(voteData.name || ""),
    gender: String(voteData.gender || ""),
    isTeacher: Boolean(voteData.isTeacher),
    guilty,
    severity,
    quadrant,
    sentenceIdx: Number.isInteger(voteData.sentenceIdx) ? voteData.sentenceIdx : 2,
    score: Number(voteData.score) || 48,
    reason,
    colorIdx: getStickyColorIndex(studentId),
    createdAt: existing ? (existing.createdAt || now) : now,
    updatedAt: now,
    edited: history.length > 1,
    revisionCount: history.length,
    history,
    timeStr: timeShort
  };

  map[studentId] = record;
  writeLocalMap(key, map);
  broadcastSyncEvent({ type: "vote_updated", classCode, caseId });

  const boardId = makeBoardId(classCode, caseId);
  const cloudRes = await sendToWorker(`/whiteboard/${encodeURIComponent(boardId)}/vote`, "POST", record);
  return { record, cloudRes };
}

function getClassPosts(classCode, topicKey, platform = "threads") {
  const map = readNormalizedPostMap(classCode, topicKey, "threads");
  const arr = Object.values(map);
  return arr.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
}

function getStudentPosts(classCode, topicKey, platform, studentId) {
  const map = readNormalizedPostMap(classCode, topicKey, "threads");
  const sid = String(studentId);
  const res = [];
  for (let s = 1; s <= MAX_POSTS_PER_CASE; s++) {
    const p = map[makePostSlotKey(sid, s)];
    if (p) res.push(p);
  }
  return res;
}

function getStudentPostBySlot(classCode, topicKey, platform, studentId, slot) {
  const map = readNormalizedPostMap(classCode, topicKey, "threads");
  return map[makePostSlotKey(studentId, slot)] || null;
}

function getStudentPost(classCode, topicKey, platform, studentId) {
  const list = getStudentPosts(classCode, topicKey, "threads", studentId);
  return list.length ? list[list.length - 1] : null;
}

async function upsertClassPost(postData) {
  const classCode = String(postData.classCode);
  const topicKey = String(postData.topicKey);
  const platform = "threads";
  const studentId = String(postData.studentId);
  const key = postStoreKey(classCode, topicKey, platform);
  const map = readNormalizedPostMap(classCode, topicKey, platform);

  // 決定寫入的槽位（嚴格限制 1 或 2，絕不超過每人每案 2 則）
  let slot = Number(postData.slot);
  if (slot !== 1 && slot !== 2) {
    const has1 = Boolean(map[makePostSlotKey(studentId, 1)]);
    const has2 = Boolean(map[makePostSlotKey(studentId, 2)]);
    if (!has1) slot = 1;
    else if (!has2) slot = 2;
    else slot = 2;
  }

  const slotKey = makePostSlotKey(studentId, slot);
  const existing = map[slotKey];
  const now = Date.now();
  const postId = `p_${slotKey}_${now}`;
  const cleanText = String(postData.text || "").trim().slice(0, 240);
  const roleId = String(postData.roleId || "passerby");
  const timeFull = new Date(now).toLocaleString("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

  let prevHistory = [];
  if (existing) {
    if (Array.isArray(existing.history) && existing.history.length) {
      prevHistory = existing.history.slice(-15);
    } else {
      const origTs = existing.createdAt || now;
      prevHistory = [{
        version: 1,
        isOriginal: true,
        id: existing.id,
        roleId: existing.roleId || "passerby",
        text: existing.text || "",
        createdAt: origTs,
        time: new Date(origTs).toLocaleString("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      }];
    }
  }
  const history = [...prevHistory, {
    version: prevHistory.length + 1,
    isOriginal: prevHistory.length === 0,
    id: postId,
    roleId,
    text: cleanText,
    createdAt: now,
    time: timeFull
  }];

  const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
  const record = {
    id: postId,
    slotKey,
    slot,
    studentId,
    classCode,
    topicKey,
    platform,
    seat: String(postData.seat || "0"),
    name: user ? user.name : String(postData.author || ""),
    author: String(postData.author || ""),
    roleId,
    text: cleanText,
    likes: existing ? (existing.likes || 0) : 0,
    reposts: existing ? (existing.reposts || 0) : 0,
    anger: existing ? (existing.anger || 0) : 0,
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
    edited: history.length > 1,
    revisionCount: history.length,
    originalText: history[0].text,
    originalRoleId: history[0].roleId,
    originalTime: history[0].time,
    history,
    time: new Date(now).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })
  };

  map[slotKey] = record;
  writeLocalMap(key, map);
  broadcastSyncEvent({ type: "post_updated", classCode, topicKey, platform });

  const topicId = makeTopicId(classCode, topicKey, platform);
  const cloudRes = await sendToWorker(`/threads/${encodeURIComponent(topicId)}/post`, "POST", {
    id: postId,
    roleId: record.roleId,
    group: record.roleId, // 保留扮演角色於 SQLite grp 欄位
    author: record.author,
    authorKey: slotKey, // 以 studentId__s1 / studentId__s2 區分兩則發言槽位
    classCode,
    seat: record.seat,
    name: user ? user.name : record.author,
    gender: user ? (user.gender || "") : "",
    isTeacher: Boolean(user && user.isTeacher),
    text: record.text,
    createdAt: now
  });
  return { record, cloudRes };
}

async function reactClassPost(classCode, topicKey, targetSlotKey, field) {
  const key = postStoreKey(classCode, topicKey, "threads");
  const map = readNormalizedPostMap(classCode, topicKey, "threads");
  const target = map[targetSlotKey] || map[makePostSlotKey(targetSlotKey, 1)];
  const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
  if (!target || !user) return { ok: false };

  target[field] = (target[field] || 0) + 1;
  map[target.slotKey] = target;
  writeLocalMap(key, map);
  broadcastSyncEvent({ type: "post_updated", classCode, topicKey, platform: "threads" });

  const topicId = makeTopicId(classCode, topicKey, "threads");
  return sendToWorker(`/threads/${encodeURIComponent(topicId)}/react`, "POST", {
    postId: target.id,
    userKey: String(user.studentId),
    type: field,
    byName: user.name,
    classCode: user.classCode,
    seat: user.seat
  });
}

// 供各分頁（whiteboard.html / social-full.html）查詢目前身分可見之案件清單
function getVisibleCasesForPicker() {
  if (typeof CASES_DATA === "undefined") return [];
  if (typeof isTeacherUser === "function" && isTeacherUser()) return CASES_DATA;
  let cfg = { version: 2, lessons: { 1: ["0-1"], 2: [], 3: [] }, freeBrowseAllowed: false };
  try {
    const raw = localStorage.getItem(YC_COURSE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version >= 2 && parsed.lessons) cfg = parsed;
    }
  } catch (_) {}
  if (cfg.freeBrowseAllowed) return CASES_DATA;
  const allowedIds = new Set([
    ...(Array.isArray(cfg.lessons[1]) ? cfg.lessons[1] : ["0-1"]),
    ...(Array.isArray(cfg.lessons[2]) ? cfg.lessons[2] : []),
    ...(Array.isArray(cfg.lessons[3]) ? cfg.lessons[3] : [])
  ]);
  if (!allowedIds.size) allowedIds.add("0-1");
  return CASES_DATA.filter((c) => allowedIds.has(c.id));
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
    voterKey: "class_verdict",
    name: `${classCode}班合議庭`,
    classCode,
    caseId,
    updatedAt: now,
    timeStr: new Date(now).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })
  };
  try { localStorage.setItem(verdictStoreKey(classCode, caseId), JSON.stringify(record)); } catch (_) {}
  broadcastSyncEvent({ type: "verdict_updated", classCode, caseId });
  const vBoardId = makeVerdictBoardId(classCode, caseId);
  const cloudRes = await sendToWorker(`/whiteboard/${encodeURIComponent(vBoardId)}/vote`, "POST", record);
  return { record, cloudRes };
}

async function saveCourseConfigCloud(config) {
  return sendToWorker(`/course-config`, "PUT", { ...config, version: 2 });
}

/* ==========================================================================
   從 Cloudflare Durable Objects 拉取指定班級最新資料（HTTP + WebSocket 推播）
   ========================================================================== */
function mergeRemoteWhiteboard(classCode, caseId, data) {
  const votesObj = (data && data.votes) ? data.votes : {};
  const key = voteStoreKey(classCode, caseId);
  const local = readLocalMap(key);
  let changed = false;
  Object.values(votesObj).forEach((rv) => {
    const sid = String(rv.studentId || rv.voterKey || "");
    if (!sid) return;
    const lv = local[sid];
    if (!lv || (rv.updatedAt || 0) > (lv.updatedAt || 0)) {
      local[sid] = { ...rv, studentId: sid, voterKey: sid };
      changed = true;
    }
  });
  if (changed) writeLocalMap(key, local);
  return changed;
}

function mergeRemoteThreads(classCode, topicKey, platform, data) {
  const remoteMap = normalizeCloudThreadsPayload(data, classCode, topicKey, "threads");
  const key = postStoreKey(classCode, topicKey, "threads");
  const local = readNormalizedPostMap(classCode, topicKey, "threads");
  let changed = false;
  Object.entries(remoteMap).forEach(([slotKey, rp]) => {
    const lp = local[slotKey];
    const rLen = Array.isArray(rp.history) ? rp.history.length : 1;
    const lLen = lp && Array.isArray(lp.history) ? lp.history.length : 0;
    if (
      !lp ||
      (rp.updatedAt || 0) > (lp.updatedAt || 0) ||
      rLen > lLen ||
      rp.likes !== lp.likes ||
      rp.reposts !== lp.reposts ||
      rp.anger !== lp.anger
    ) {
      local[slotKey] = rp;
      changed = true;
    }
  });
  if (changed) writeLocalMap(key, local);
  return changed;
}

async function pullClassRealtimeSync(classCode, caseId, topicKey) {
  const api = getCloudApiUrl();
  if (!api || !classCode) return { synced: false, changed: false, mode: "local" };

  await flushOfflineQueue();

  const roomBase = `${api}/api/room/${encodeURIComponent(getRoomId())}`;
  const boardId = makeBoardId(classCode, caseId);
  const tTopicId = makeTopicId(classCode, topicKey || caseId, "threads");
  const vBoardId = makeVerdictBoardId(classCode, caseId);

  try {
    const [wbRes, tRes, vdRes, cfgRes] = await Promise.all([
      fetch(`${roomBase}/whiteboard/${encodeURIComponent(boardId)}`, { cache: "no-store" }),
      fetch(`${roomBase}/threads/${encodeURIComponent(tTopicId)}`, { cache: "no-store" }),
      fetch(`${roomBase}/whiteboard/${encodeURIComponent(vBoardId)}`, { cache: "no-store" }),
      fetch(`${roomBase}/course-config`, { cache: "no-store" })
    ]);

    let changed = false;
    if (wbRes.ok) changed = mergeRemoteWhiteboard(classCode, caseId, await wbRes.json()) || changed;
    if (tRes.ok) changed = mergeRemoteThreads(classCode, topicKey || caseId, "threads", await tRes.json()) || changed;

    if (vdRes.ok) {
      const vd = await vdRes.json();
      const cv = vd && vd.votes && vd.votes.class_verdict;
      if (cv) {
        const cur = getClassVerdict(classCode, caseId);
        if (!cur || (cv.updatedAt || 0) > (cur.updatedAt || 0)) {
          localStorage.setItem(verdictStoreKey(classCode, caseId), JSON.stringify(cv));
          changed = true;
        }
      }
    }

    if (cfgRes.ok) {
      const remoteCfg = await cfgRes.json();
      if (remoteCfg && remoteCfg.version >= 2 && remoteCfg.lessons) {
        localStorage.setItem(YC_COURSE_CONFIG_KEY, JSON.stringify(remoteCfg));
      }
    }

    return { synced: true, changed, mode: "cloud" };
  } catch (_) {
    return { synced: false, changed: false, mode: "offline" };
  }
}

/* ==========================================================================
   教師專用完整稽核查詢 API：抓取指定班級 × 指定案件的所有學生留言與投票（含未修改原稿）
   ========================================================================== */
async function fetchTeacherAuditData(classCode, caseId, topicKey) {
  const tk = topicKey || caseId;
  await pullClassRealtimeSync(classCode, caseId, tk);

  const votes = getClassVotes(classCode, caseId);
  const posts = getClassPosts(classCode, tk, "threads");
  const verdict = getClassVerdict(classCode, caseId);

  const byStudent = {};
  const ensureStudent = (sid, meta) => {
    const key = String(sid || "UNKNOWN");
    if (!byStudent[key]) {
      byStudent[key] = {
        studentId: key,
        classCode: meta.classCode || classCode,
        seat: String(meta.seat || "0"),
        seatNum: parseInt(meta.seat, 10) || 0,
        name: meta.name || meta.author || key,
        isTeacher: Boolean(meta.isTeacher),
        vote: null,
        slot1: null,
        slot2: null
      };
    } else {
      if (meta.name && (!byStudent[key].name || byStudent[key].name === key)) byStudent[key].name = meta.name;
      if (meta.seat && (!byStudent[key].seat || byStudent[key].seat === "0")) {
        byStudent[key].seat = String(meta.seat);
        byStudent[key].seatNum = parseInt(meta.seat, 10) || 0;
      }
    }
    return byStudent[key];
  };

  votes.forEach((v) => {
    const st = ensureStudent(v.studentId || v.voterKey, v);
    const hist = Array.isArray(v.history) && v.history.length
      ? v.history
      : [{
          version: 1,
          isOriginal: true,
          guilty: Boolean(v.guilty),
          severity: Number(v.severity) || 5,
          quadrant: v.quadrant || computeQuadrant(Boolean(v.guilty), Number(v.severity) || 5),
          reason: v.reason || "",
          at: v.createdAt || v.updatedAt || Date.now(),
          timeStr: v.timeStr || ""
        }];
    st.vote = { ...v, history: hist, edited: hist.length > 1, revisionCount: hist.length };
  });

  posts.forEach((p) => {
    const cleanName = p.name || String(p.author || "").replace(/^\d+\s+\d+號\s*/, "").trim();
    const st = ensureStudent(p.studentId, { ...p, name: cleanName });
    const hist = Array.isArray(p.history) && p.history.length
      ? p.history
      : [{
          version: 1,
          isOriginal: true,
          id: p.id,
          roleId: p.roleId || "passerby",
          text: p.text || "",
          createdAt: p.createdAt || p.updatedAt || Date.now(),
          time: p.time || ""
        }];
    const enriched = { ...p, history: hist, edited: hist.length > 1, revisionCount: hist.length };
    if (p.slot === 2) st.slot2 = enriched;
    else st.slot1 = enriched;
  });

  const students = Object.values(byStudent).sort((a, b) => {
    if (a.isTeacher !== b.isTeacher) return a.isTeacher ? -1 : 1;
    return (a.seatNum - b.seatNum) || String(a.studentId).localeCompare(String(b.studentId));
  });

  return { classCode, caseId, topicKey: tk, students, votes, posts, verdict };
}

// 啟動 Cloudflare WebSocket 即時推播 ＋ HTTP 備援輪詢（僅保留 Threads 與白板，移除 LINE）
function startRealtimePolling(getParamsFn, onUpdateFn, intervalMs = 4500) {
  let ws = null;
  let subscribedSig = "";
  let closed = false;
  let pingTimer = null;

  function subscribeChannels() {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const p = getParamsFn();
    if (!p || !p.classCode) return;
    const sig = `${p.classCode}|${p.caseId}|${p.topicKey}`;
    if (sig === subscribedSig) return;
    subscribedSig = sig;
    const tk = p.topicKey || p.caseId;
    ws.send(JSON.stringify({ type: "subscribe", channel: "whiteboard", id: makeBoardId(p.classCode, p.caseId) }));
    ws.send(JSON.stringify({ type: "subscribe", channel: "whiteboard", id: makeVerdictBoardId(p.classCode, p.caseId) }));
    ws.send(JSON.stringify({ type: "subscribe", channel: "threads", id: makeTopicId(p.classCode, tk, "threads") }));
  }

  function connectWs() {
    const api = getCloudApiUrl();
    if (!api || typeof WebSocket === "undefined" || closed) return;
    try {
      const wsUrl = api.replace(/^http/i, "ws") + `/ws?room=${encodeURIComponent(getRoomId())}`;
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        subscribedSig = "";
        subscribeChannels();
        clearInterval(pingTimer);
        pingTimer = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) ws.send("ping");
        }, 25000);
      };
      ws.onmessage = (evt) => {
        if (evt.data === "pong") return;
        let msg;
        try { msg = JSON.parse(evt.data); } catch (_) { return; }
        const p = getParamsFn();
        if (!p || !p.classCode) return;
        const tk = p.topicKey || p.caseId;
        let updated = false;

        if (msg.event === "whiteboard_full" && msg.boardId === makeBoardId(p.classCode, p.caseId)) {
          updated = mergeRemoteWhiteboard(p.classCode, p.caseId, msg.data);
        } else if (msg.event === "whiteboard_vote" && msg.boardId === makeBoardId(p.classCode, p.caseId) && msg.vote) {
          updated = mergeRemoteWhiteboard(p.classCode, p.caseId, { votes: { [msg.voterKey]: msg.vote } });
        } else if (msg.event === "whiteboard_vote" && msg.boardId === makeVerdictBoardId(p.classCode, p.caseId) && msg.vote) {
          localStorage.setItem(verdictStoreKey(p.classCode, p.caseId), JSON.stringify(msg.vote));
          updated = true;
        } else if (msg.event === "threads_full" && msg.topicId === makeTopicId(p.classCode, tk, "threads")) {
          updated = mergeRemoteThreads(p.classCode, tk, "threads", msg.data);
        } else if (msg.event === "threads_post" || msg.event === "threads_react") {
          pullClassRealtimeSync(p.classCode, p.caseId, tk).then((r) => {
            if (r.changed && typeof onUpdateFn === "function") onUpdateFn(r);
          });
          return;
        }

        if (updated && typeof onUpdateFn === "function") {
          onUpdateFn({ synced: true, changed: true, mode: "websocket" });
        }
      };
      ws.onclose = () => {
        clearInterval(pingTimer);
        if (!closed) setTimeout(connectWs, 3500);
      };
    } catch (_) {}
  }

  connectWs();

  let busy = false;
  const tick = async () => {
    subscribeChannels();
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

  return () => {
    closed = true;
    clearInterval(timer);
    clearInterval(pingTimer);
    if (ws) try { ws.close(); } catch (_) {}
  };
}
