/* ==========================================================================
   即時雲端資料庫同步引擎（cloud-sync.js v6.0）
   後端引擎：Cloudflare Workers + SQLite Durable Objects + WebSocket Hibernation
   預設端點：https://youth-court-sync.fruit-a1-english.workers.dev（免設定自動連線）
   - 嚴格以班級（101–111、301–312）隔離：topicId = <班級>__<案號>__<平台>，boardId = <班級>__<案號>
   - 全網規範：每案每人限投 1 票、Threads 最多可選擇扮演 4 個角色留言（限 4 則，皆可隨時修改更新，禁止刪除或清除）
   - 學生登出只清除個人登入身分，絕不刪除資料庫中的串文與投票紀錄
   ========================================================================== */

const YC_API_URL_KEY = "youth_court_cloud_api_url_v5";
const YC_TEACHER_CLASS_KEY = "youth_court_teacher_view_class_v5";
const YC_OFFLINE_QUEUE_KEY = "youth_court_offline_queue_v5";
const YC_COURSE_CONFIG_KEY = "youth_court_course_config_v2";
const MAX_POSTS_PER_CASE = 4;
const MIN_MESSAGE_CHARS = 1;
const MAX_MESSAGE_CHARS = 50;

function countMessageChars(str) {
  return Array.from(String(str || "").trim()).length;
}

function clampMessageChars(str, maxLen = MAX_MESSAGE_CHARS) {
  return Array.from(String(str || "").trim()).slice(0, maxLen).join("");
}

function formatCharCounterMeta(str) {
  const len = countMessageChars(str);
  if (len < MIN_MESSAGE_CHARS) {
    return {
      len,
      ok: false,
      css: "char-counter-short",
      text: `目前 0 / ${MAX_MESSAGE_CHARS} 字（${MAX_MESSAGE_CHARS} 字以內即可）`
    };
  }
  if (len > MAX_MESSAGE_CHARS) {
    return {
      len,
      ok: false,
      css: "char-counter-over",
      text: `目前 ${len} / ${MAX_MESSAGE_CHARS} 字（超過 ${len - MAX_MESSAGE_CHARS} 字，請精簡至 ${MAX_MESSAGE_CHARS} 字以內）`
    };
  }
  return {
    len,
    ok: true,
    css: "char-counter-ok",
    text: `✅ 目前 ${len} / ${MAX_MESSAGE_CHARS} 字（尚可輸入 ${MAX_MESSAGE_CHARS - len} 字）`
  };
}

// 點選「無罪／有罪」或「裁定主文」時跳出大字清晰確認小視窗，按下確定按鍵才消失
let _ycChoiceConfirmCallback = null;

function closeChoiceConfirmModal() {
  const existing = document.getElementById("ycChoiceConfirmModal");
  if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
  _ycChoiceConfirmCallback = null;
}

function confirmChoiceModalAction() {
  const cb = _ycChoiceConfirmCallback;
  closeChoiceConfirmModal();
  if (typeof cb === "function") cb();
}

function openChoiceConfirmModal({ badge = "確認您的選擇", title = "", subtitle = "", detail = "", accent = "gold", onConfirm }) {
  if (typeof document === "undefined") {
    if (typeof onConfirm === "function") onConfirm();
    return;
  }
  closeChoiceConfirmModal();
  _ycChoiceConfirmCallback = onConfirm;

  const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const accentCls = accent === "sage" ? "accent-sage" : (accent === "crimson" ? "accent-crimson" : "accent-gold");
  const btnStyle = accent === "sage"
    ? "background:#16a34a;color:#fff;border-color:#15803d;"
    : (accent === "crimson" ? "background:#dc2626;color:#fff;border-color:#b91c1c;" : "");

  const wrap = document.createElement("div");
  wrap.id = "ycChoiceConfirmModal";
  wrap.className = "yc-choice-modal-backdrop";
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.innerHTML = `
    <div class="yc-choice-modal-card ${accentCls}">
      <div class="yc-choice-modal-badge">${esc(badge)}</div>
      <div class="yc-choice-modal-title">${esc(title)}</div>
      ${subtitle ? `<div class="yc-choice-modal-sub">${esc(subtitle)}</div>` : ""}
      ${detail ? `<div class="yc-choice-modal-detail">${esc(detail)}</div>` : ""}
      <div class="yc-choice-modal-actions">
        <button type="button" class="btn" style="min-height:46px;padding:0 18px;font-size:0.95rem;" onclick="closeChoiceConfirmModal()">✕ 取消重選</button>
        <button type="button" class="btn btn-primary yc-choice-confirm-btn" style="${btnStyle}" onclick="confirmChoiceModalAction()">✅ 確定選擇</button>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
  const confirmBtn = wrap.querySelector(".yc-choice-confirm-btn");
  if (confirmBtn) setTimeout(() => confirmBtn.focus(), 30);
}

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

// 解析發言槽位鍵：每人每案最多扮演 4 個角色留言（slot 1..4，向下相容舊版無 __s1 後綴資料）
function parsePostSlotKey(rawKey) {
  const str = String(rawKey || "").trim();
  const m = str.match(/^(.+)__s([1-4])$/);
  if (m) {
    const slot = Number(m[2]);
    return { studentId: m[1], slot, slotKey: `${m[1]}__s${slot}` };
  }
  return { studentId: str, slot: 1, slotKey: `${str}__s1` };
}

function makePostSlotKey(studentId, slot) {
  const s = Math.min(MAX_POSTS_PER_CASE, Math.max(1, Number(slot) || 1));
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
  const maxAttempts = 3;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
      const data = await res.json().catch(() => ({ ok: res.ok }));
      if (res.ok) return { ok: true, mode: "cloud", data };
      if ((res.status === 429 || res.status >= 500) && attempt < maxAttempts - 1) {
        const waitMs = (attempt + 1) * 350 + Math.floor(Math.random() * 250);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      if (res.status === 429 || res.status >= 500) {
        enqueueCloudRequest(url, method, body);
        return { ok: true, mode: "queued", status: res.status };
      }
      return { ok: false, status: res.status, error: data.error || "雲端寫入失敗" };
    } catch (err) {
      if (attempt < maxAttempts - 1) {
        const waitMs = (attempt + 1) * 350 + Math.floor(Math.random() * 250);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      enqueueCloudRequest(url, method, body);
      return { ok: true, mode: "queued", error: err.message };
    }
  }
  enqueueCloudRequest(url, method, body);
  return { ok: true, mode: "queued" };
}

/* ==========================================================================
   將 Cloudflare Durable Object 的 threads_posts 轉為「每人每案最多 4 個角色留言」
   並完整保留每一則的「未修改原稿＋歷次修改紀錄（history）」供教師稽核
   ========================================================================== */
function normalizeCloudThreadsPayload(data, classCode, topicKey, platform) {
  const rawPosts = (data && data.posts) ? Object.values(data.posts) : [];
  const rawReactions = (data && data.reactions) ? data.reactions : {};

  // 先保留每個 post_id 的反應明細（userKey -> { type, ... }）
  const rxByPost = {};
  Object.keys(rawReactions).forEach((pid) => {
    const map = {};
    Object.entries(rawReactions[pid] || {}).forEach(([uk, rx]) => {
      if (rx && ["likes", "reposts", "anger"].includes(rx.type)) {
        map[String(uk)] = rx.type;
      }
    });
    rxByPost[pid] = map;
  });

  // 依 slotKey（studentId__s1..s4）蒐集所有版本，按時間正序排列以保留「未修改原稿」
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
    // 彙整該則留言各版本的互動者（每人對每則留言三選一僅限一次，修改留言也不會重設）
    const reactedBy = {};
    const rx = { likes: 0, reposts: 0, anger: 0 };
    list.forEach((item) => {
      const m = rxByPost[item.id] || {};
      Object.entries(m).forEach(([uk, type]) => {
        if (!reactedBy[uk]) {
          reactedBy[uk] = type;
          rx[type]++;
        }
      });
    });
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
      reactedBy,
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
  const reason = clampMessageChars(voteData.reason, MAX_MESSAGE_CHARS);
  const verdictCode = String(voteData.verdictCode || "").slice(0, 8);
  const verdictText = String(voteData.verdictText || "").trim().slice(0, 120);
  const conditions = Array.isArray(voteData.conditions)
    ? voteData.conditions.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 10)
    : [];

  // 建立完整修改歷史（含第 1 版未修改原稿：含立場、主文、附帶條件與理由）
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
        verdictCode: existing.verdictCode || "",
        verdictText: existing.verdictText || "",
        conditions: Array.isArray(existing.conditions) ? existing.conditions : [],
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
    verdictCode,
    verdictText,
    conditions,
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
    verdictCode,
    verdictText,
    conditions,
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

// 取得該案適用的「合議庭裁定主文選項」（附建議對應刑期級數與立場）
function getUnifiedVerdictOptions(caseId) {
  if (caseId === "0-1") {
    return [
      { code: "A", title: "維持現行 12年／11年，強化機構心理矯正與返校追蹤", law: "少事法第27・81條", text: "維持二審定讞刑度（12年／11年），強化少年矯正學校心理治療與出獄前再犯評估", score: 32, defaultSeverity: 4, defaultGuilty: false, camp: "restorative", tag: "修復矯正｜4級" },
      { code: "B", title: "維持 12年／11年，但修法提高重罪假釋門檻（1/3 → 1/2）", law: "建議修正少事法第81條", text: "維持有期徒刑 12年／11年，建議修法將少年殺人重罪假釋門檻由 1/3 提高至 1/2 並通知被害家屬", score: 56, defaultSeverity: 6, defaultGuilty: true, camp: "balanced", tag: "折衷修法｜6級" },
      { code: "C", title: "主張加重有期徒刑至 15–20 年，保障被害人參與權", law: "建議檢討刑法第18條", text: "主張預謀攜械殺人少年犯提高量刑至 15–20 年，並保障被害人卷宗知情與假釋陳述權", score: 76, defaultSeverity: 8, defaultGuilty: true, camp: "punitive", tag: "從重追究｜8級" },
      { code: "D", title: "主張比照成年重罪（國民法官審理、25–30年或無期）", law: "建議修正刑法第63條", text: "主張 15 歲以上極端校園殺人排除少年輕判與前科塗銷，納入國民法官並重判 25–30 年", score: 94, defaultSeverity: 10, defaultGuilty: true, camp: "punitive", tag: "嚴懲防衛｜10級" }
    ];
  }
  const base = typeof VERDICT_OPTIONS !== "undefined" ? VERDICT_OPTIONS : [];
  const defaultSevs = [1, 3, 5, 7, 9, 10];
  return base.map((v, i) => ({
    ...v,
    defaultSeverity: defaultSevs[i] || 5,
    defaultGuilty: i >= 2
  }));
}

// 取得該案適用的「附帶修復與矯正條件」選項清單
function getUnifiedRepairConditions(caseId) {
  if (caseId === "0-1") {
    return [
      "修法提高少年重大暴力犯罪假釋門檻（1/3 → 1/2）",
      "強化國家代位補償，解決民事 1,782 萬「債權憑證」困境",
      "建立「離開少觀所 → 返校」強制社工與輔導銜接機制",
      "賦予學校明確合法的違禁品與刀械安全檢查權限",
      "重大殺人案不適用 3 年前科塗銷，強化再犯追蹤",
      "保障被害家屬對假釋審查的知情權與陳述意見權",
      "落實校園緊急求救鈴與同儕反霸凌通報機制"
    ];
  }
  return typeof REPAIR_CONDITIONS !== "undefined" ? REPAIR_CONDITIONS : [];
}

// 依全班個人整合投票自動即時彙整「本班合議庭多數決最終裁定」
function computeClassConsensusFromVotes(votes, caseId) {
  const list = Array.isArray(votes) ? votes : [];
  const total = list.length;
  if (!total) return null;

  const opts = getUnifiedVerdictOptions(caseId);
  const gCount = list.filter((v) => v.guilty).length;
  const ngCount = total - gCount;
  const avgSev = (list.reduce((a, v) => a + (Number(v.severity) || 5), 0) / total).toFixed(1);

  const verdictCounts = {};
  const condCounts = {};

  list.forEach((v) => {
    let vLabel = v.verdictText || "";
    let vCode = v.verdictCode || "";
    if (!vLabel && Number.isInteger(v.sentenceIdx) && opts[v.sentenceIdx]) {
      vLabel = opts[v.sentenceIdx].text;
      vCode = opts[v.sentenceIdx].code;
    }
    if (!vLabel && opts.length) {
      const fallbackIdx = Math.min(opts.length - 1, Math.max(0, Math.floor(((Number(v.severity) || 5) - 1) / (10 / opts.length))));
      vLabel = opts[fallbackIdx].text;
      vCode = opts[fallbackIdx].code;
    }
    if (vLabel) {
      if (!verdictCounts[vLabel]) verdictCounts[vLabel] = { code: vCode, text: vLabel, count: 0 };
      verdictCounts[vLabel].count++;
    }
    if (Array.isArray(v.conditions)) {
      v.conditions.forEach((c) => {
        const clean = String(c || "").trim();
        if (clean) condCounts[clean] = (condCounts[clean] || 0) + 1;
      });
    }
  });

  const sortedVerdicts = Object.values(verdictCounts).sort((a, b) => b.count - a.count);
  const topVerdict = sortedVerdicts[0] || null;
  const topConditions = Object.entries(condCounts)
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
  const sampleReasons = list
    .filter((v) => v.reason && v.reason.trim())
    .slice(0, 3)
    .map((v) => `${v.isTeacher ? "老師" : v.seat + "號"}：「${v.reason.trim()}」`);

  return {
    total,
    gCount,
    ngCount,
    gPct: Math.round((gCount / total) * 100),
    ngPct: 100 - Math.round((gCount / total) * 100),
    avgSev,
    topVerdict: topVerdict
      ? { ...topVerdict, pct: Math.round((topVerdict.count / total) * 100) }
      : null,
    verdictBreakdown: sortedVerdicts,
    topConditions,
    sampleReasons
  };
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

  // 決定寫入的槽位（嚴格限制 1..4，每人每案最多扮演 4 個角色留言）
  let slot = Number(postData.slot);
  if (!(slot >= 1 && slot <= MAX_POSTS_PER_CASE)) {
    slot = MAX_POSTS_PER_CASE;
    for (let s = 1; s <= MAX_POSTS_PER_CASE; s++) {
      if (!map[makePostSlotKey(studentId, s)]) {
        slot = s;
        break;
      }
    }
  }

  const slotKey = makePostSlotKey(studentId, slot);
  const existing = map[slotKey];
  const now = Date.now();
  const postId = `p_${slotKey}_${now}`;
  const cleanText = clampMessageChars(postData.text, MAX_MESSAGE_CHARS);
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
    reactedBy: existing && existing.reactedBy && typeof existing.reactedBy === "object" ? { ...existing.reactedBy } : {},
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
    authorKey: slotKey, // 以 studentId__s1..s4 區分最多四則發言槽位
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
  if (!["likes", "reposts", "anger"].includes(field)) return { ok: false };
  const key = postStoreKey(classCode, topicKey, "threads");
  const map = readNormalizedPostMap(classCode, topicKey, "threads");
  const target = map[targetSlotKey] || map[makePostSlotKey(targetSlotKey, 1)];
  const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
  if (!target || !user) return { ok: false };

  const uid = String(user.studentId);
  if (!target.reactedBy || typeof target.reactedBy !== "object") target.reactedBy = {};

  // 每人對每則留言的「認同／轉發／炎上」三選一僅限回應一次
  if (target.reactedBy[uid]) {
    return { ok: false, duplicate: true, existingType: target.reactedBy[uid] };
  }

  target.reactedBy[uid] = field;
  target[field] = (target[field] || 0) + 1;
  map[target.slotKey] = target;
  writeLocalMap(key, map);
  broadcastSyncEvent({ type: "post_updated", classCode, topicKey, platform: "threads" });

  const topicId = makeTopicId(classCode, topicKey, "threads");
  const cloudRes = await sendToWorker(`/threads/${encodeURIComponent(topicId)}/react`, "POST", {
    postId: target.id,
    userKey: uid,
    type: field,
    byName: user.name,
    classCode: user.classCode,
    seat: user.seat
  });

  // 若伺服器端判定已於其他裝置／分頁回應過，回滾樂觀計數並以伺服器原紀錄為準
  if (cloudRes && cloudRes.data && cloudRes.data.duplicate) {
    const existingType = (cloudRes.data.existing && cloudRes.data.existing.type) || field;
    const latestMap = readNormalizedPostMap(classCode, topicKey, "threads");
    const cur = latestMap[target.slotKey];
    if (cur) {
      if (!cur.reactedBy || typeof cur.reactedBy !== "object") cur.reactedBy = {};
      cur[field] = Math.max(0, (cur[field] || 1) - 1);
      cur.reactedBy[uid] = existingType;
      latestMap[target.slotKey] = cur;
      writeLocalMap(key, latestMap);
      broadcastSyncEvent({ type: "post_updated", classCode, topicKey, platform: "threads" });
    }
    return { ok: false, duplicate: true, existingType, cloudRes };
  }

  return { ok: true, field, cloudRes };
}

/* ==========================================================================
   第二節課自動切換指定三案（#11 案號 6-1、#09 案號 5-1、#15 案號 7-2）
   與 教師隨時暫停／恢復「Threads 模擬討論」及「合議庭 × 白板投票」全域即時管控
   ========================================================================== */
const YC_LESSON2_AUTO_CASES = ["6-1", "5-1", "7-2"];
const YC_LESSON3_AUTO_CASES = ["6-2", "6-3", "5-2"];
const YC_LESSON1_MIN_STUDENTS = 10; // 該班在《楊承勳命案》Threads 與白板投票皆達 10 位不重複學生即自動進入第二／三節課指定案件
const YC_FEATURE_PAUSE_KEY = "yc_feature_pause_state_v1";
const YC_CTRL_BOARD_ID = "ctrl__global_pause";
const _lesson1InFlight = new Map();
const _lesson1MemoryCache = new Map();

function lesson1ProgressKey(classCode) {
  return `yc_l1_progress_v2_${String(classCode || "default")}`;
}

function countUniqueStudentsFromThreadsPayload(data) {
  const set = new Set();
  if (!data || typeof data !== "object") return 0;
  const rawList = Array.isArray(data.posts)
    ? data.posts
    : (data.posts && typeof data.posts === "object" ? Object.values(data.posts) : (Array.isArray(data) ? data : []));
  rawList.forEach((p) => {
    if (!p || typeof p !== "object" || p.isTeacher) return;
    const rawKey = String(p.studentId || p.authorKey || "").trim();
    const sid = rawKey.replace(/__s[1-4]$/, "").trim();
    if (sid && sid !== "TEACHER") set.add(sid);
  });
  return set.size;
}

function countUniqueStudentsFromWhiteboardPayload(data) {
  const set = new Set();
  if (!data || typeof data !== "object") return 0;
  const rawList = Array.isArray(data.votes)
    ? data.votes
    : (data.votes && typeof data.votes === "object" ? Object.values(data.votes) : (Array.isArray(data) ? data : []));
  rawList.forEach((v) => {
    if (!v || typeof v !== "object" || v.isTeacher) return;
    const sid = String(v.studentId || v.voterKey || "").trim();
    if (sid && sid !== "TEACHER" && sid !== "class_verdict" && sid !== "teacher_ctrl") set.add(sid);
  });
  return set.size;
}

function countLocalLesson1UniqueStudents(classCode) {
  const tSet = new Set();
  getClassPosts(classCode, "0-1", "threads").forEach((p) => {
    if (!p || p.isTeacher) return;
    const sid = String(p.studentId || "").replace(/__s[1-4]$/, "").trim();
    if (sid && sid !== "TEACHER") tSet.add(sid);
  });
  const wSet = new Set();
  getClassVotes(classCode, "0-1").forEach((v) => {
    if (!v || v.isTeacher) return;
    const sid = String(v.studentId || "").trim();
    if (sid && sid !== "TEACHER") wSet.add(sid);
  });
  return { threadsStudents: tSet.size, votesStudents: wSet.size };
}

function getLesson1ProgressCache(classCode) {
  const cc = String(classCode || "").trim();
  if (!cc) {
    return {
      classCode: "",
      checked: false,
      completed: false,
      minStudents: YC_LESSON1_MIN_STUDENTS,
      threadsCount: 0,
      votesCount: 0,
      threadsStudents: 0,
      votesStudents: 0,
      checkedAt: 0
    };
  }
  const localCounts = countLocalLesson1UniqueStudents(cc);
  const mem = _lesson1MemoryCache.get(cc) || null;
  let stored = null;
  try {
    const raw = localStorage.getItem(lesson1ProgressKey(cc));
    if (raw) stored = JSON.parse(raw);
  } catch (_) {}
  const best = (mem && stored)
    ? ((mem.checkedAt || 0) >= (stored.checkedAt || 0) ? mem : stored)
    : (mem || stored);

  const threadsStudents = Math.max(localCounts.threadsStudents, Number(best && best.threadsStudents) || 0);
  const votesStudents = Math.max(localCounts.votesStudents, Number(best && best.votesStudents) || 0);
  const completed = threadsStudents >= YC_LESSON1_MIN_STUDENTS && votesStudents >= YC_LESSON1_MIN_STUDENTS;
  return {
    classCode: cc,
    checked: Boolean((best && best.checked) || completed),
    completed,
    minStudents: YC_LESSON1_MIN_STUDENTS,
    threadsCount: threadsStudents,
    votesCount: votesStudents,
    threadsStudents,
    votesStudents,
    checkedAt: Number(best && best.checkedAt) || 0
  };
}

function saveLesson1ProgressCache(classCode, status) {
  const cc = String(classCode || "").trim();
  if (!cc) return;
  const record = {
    classCode: cc,
    checked: true,
    completed: Boolean(status.completed),
    minStudents: YC_LESSON1_MIN_STUDENTS,
    threadsCount: Number(status.threadsStudents ?? status.threadsCount) || 0,
    votesCount: Number(status.votesStudents ?? status.votesCount) || 0,
    threadsStudents: Number(status.threadsStudents ?? status.threadsCount) || 0,
    votesStudents: Number(status.votesStudents ?? status.votesCount) || 0,
    checkedAt: Date.now()
  };
  _lesson1MemoryCache.set(cc, record);
  try {
    localStorage.setItem(lesson1ProgressKey(cc), JSON.stringify(record));
  } catch (_) {}
}

// 登入後檢查該班級在資料庫是否已完成「第一節課唯一討論案件：楊承勳命案（0-1）」
// 條件：該班在 Threads 模擬討論與白板投票皆達 10 位不重複學生（>= 10人）
async function checkClassLesson1Completed(classCode, force = false) {
  const cc = String(classCode || "").trim();
  if (!cc) {
    return {
      classCode: "",
      checked: true,
      completed: false,
      minStudents: YC_LESSON1_MIN_STUDENTS,
      threadsCount: 0,
      votesCount: 0,
      threadsStudents: 0,
      votesStudents: 0
    };
  }

  const cached = getLesson1ProgressCache(cc);
  // 若本地已確認兩者皆達 10 人，或 30 秒內剛查過資料庫且非強制重查，直接回傳（節省 Cloudflare 額度）
  if (!force && (cached.completed || (cached.checked && cached.checkedAt && Date.now() - cached.checkedAt < 30000))) {
    return cached;
  }

  const api = getCloudApiUrl();
  if (!api) {
    saveLesson1ProgressCache(cc, cached);
    return { ...cached, checked: true };
  }

  if (_lesson1InFlight.has(cc)) return _lesson1InFlight.get(cc);

  const task = (async () => {
    try {
      const roomBase = `${api}/api/room/${encodeURIComponent(getRoomId())}`;
      const tTopicId = makeTopicId(cc, "0-1", "threads");
      const boardId = makeBoardId(cc, "0-1");
      const [tRes, wbRes] = await Promise.all([
        fetch(`${roomBase}/threads/${encodeURIComponent(tTopicId)}`, { cache: "no-store" }),
        fetch(`${roomBase}/whiteboard/${encodeURIComponent(boardId)}`, { cache: "no-store" })
      ]);

      let remoteThreadsStudents = 0;
      let remoteVotesStudents = 0;

      if (tRes && tRes.ok) {
        const tJson = await tRes.json();
        // 直接從遠端 JSON 計算不重複學生人數（不受公用平板 localStorage 容量已滿影響！）
        remoteThreadsStudents = countUniqueStudentsFromThreadsPayload(tJson);
        try { mergeRemoteThreads(cc, "0-1", "threads", tJson); } catch (_) {}
      }
      if (wbRes && wbRes.ok) {
        const wbJson = await wbRes.json();
        remoteVotesStudents = countUniqueStudentsFromWhiteboardPayload(wbJson);
        try { mergeRemoteWhiteboard(cc, "0-1", wbJson); } catch (_) {}
      }

      const localCounts = countLocalLesson1UniqueStudents(cc);
      const threadsStudents = Math.max(remoteThreadsStudents, localCounts.threadsStudents);
      const votesStudents = Math.max(remoteVotesStudents, localCounts.votesStudents);
      const completed = threadsStudents >= YC_LESSON1_MIN_STUDENTS && votesStudents >= YC_LESSON1_MIN_STUDENTS;

      const status = {
        classCode: cc,
        checked: true,
        completed,
        minStudents: YC_LESSON1_MIN_STUDENTS,
        threadsCount: threadsStudents,
        votesCount: votesStudents,
        threadsStudents,
        votesStudents,
        checkedAt: Date.now()
      };
      saveLesson1ProgressCache(cc, status);
      return status;
    } catch (_) {
      const fallback = getLesson1ProgressCache(cc);
      return { ...fallback, checked: true };
    } finally {
      _lesson1InFlight.delete(cc);
    }
  })();

  _lesson1InFlight.set(cc, task);
  return task;
}

function sanitizeCasePauses(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  Object.entries(raw).forEach(([cid, val]) => {
    if (!cid || !val || typeof val !== "object") return;
    const entry = {};
    if (typeof val.threads === "boolean") entry.threads = val.threads;
    if (typeof val.whiteboard === "boolean") entry.whiteboard = val.whiteboard;
    if (Object.keys(entry).length) out[String(cid)] = entry;
  });
  return out;
}

function getFeaturePauseState() {
  let state = { pauseThreads: false, pauseWhiteboard: false, casePauses: {}, updatedAt: 0, updatedBy: "" };
  try {
    const rawCfg = localStorage.getItem(YC_COURSE_CONFIG_KEY);
    if (rawCfg) {
      const cfg = JSON.parse(rawCfg);
      if (cfg && typeof cfg === "object") {
        state.pauseThreads = Boolean(cfg.pauseThreads);
        state.pauseWhiteboard = Boolean(cfg.pauseWhiteboard);
        state.casePauses = sanitizeCasePauses(cfg.casePauses);
        state.updatedAt = Number(cfg.updatedAt) || 0;
      }
    }
  } catch (_) {}
  try {
    const raw = localStorage.getItem(YC_FEATURE_PAUSE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && (Number(parsed.updatedAt) || 0) >= state.updatedAt) {
        state = {
          pauseThreads: Boolean(parsed.pauseThreads),
          pauseWhiteboard: Boolean(parsed.pauseWhiteboard),
          casePauses: sanitizeCasePauses(parsed.casePauses !== undefined ? parsed.casePauses : state.casePauses),
          updatedAt: Number(parsed.updatedAt) || 0,
          updatedBy: String(parsed.updatedBy || "")
        };
      }
    }
  } catch (_) {}
  return state;
}

function isThreadsPaused(caseId) {
  const st = getFeaturePauseState();
  const cid = caseId ? String(caseId) : "";
  if (cid && st.casePauses && st.casePauses[cid] && typeof st.casePauses[cid].threads === "boolean") {
    return st.casePauses[cid].threads;
  }
  return Boolean(st.pauseThreads);
}

function isWhiteboardPaused(caseId) {
  const st = getFeaturePauseState();
  const cid = caseId ? String(caseId) : "";
  if (cid && st.casePauses && st.casePauses[cid] && typeof st.casePauses[cid].whiteboard === "boolean") {
    return st.casePauses[cid].whiteboard;
  }
  return Boolean(st.pauseWhiteboard);
}

function pauseStateSignature(st) {
  return JSON.stringify({
    t: Boolean(st && st.pauseThreads),
    w: Boolean(st && st.pauseWhiteboard),
    c: sanitizeCasePauses(st && st.casePauses)
  });
}

function applyRemoteControlState(payload) {
  if (!payload || typeof payload !== "object") return false;
  let changed = false;
  const cur = getFeaturePauseState();
  const curSig = pauseStateSignature(cur);
  const rawTs = Number(payload.updatedAt) || (payload.courseConfig && Number(payload.courseConfig.updatedAt)) || 0;
  const ts = rawTs > 0 ? rawTs : (cur.updatedAt ? 0 : Date.now());
  const srcCfg = (payload.courseConfig && typeof payload.courseConfig === "object") ? payload.courseConfig : null;

  const hasPauseFields =
    typeof payload.pauseThreads === "boolean" ||
    typeof payload.pauseWhiteboard === "boolean" ||
    (payload.casePauses && typeof payload.casePauses === "object") ||
    (srcCfg && (typeof srcCfg.pauseThreads === "boolean" || typeof srcCfg.pauseWhiteboard === "boolean" || (srcCfg.casePauses && typeof srcCfg.casePauses === "object")));

  if (hasPauseFields && ts >= (cur.updatedAt || 0)) {
    const nextThreads = typeof payload.pauseThreads === "boolean"
      ? payload.pauseThreads
      : (srcCfg && typeof srcCfg.pauseThreads === "boolean" ? srcCfg.pauseThreads : cur.pauseThreads);
    const nextWb = typeof payload.pauseWhiteboard === "boolean"
      ? payload.pauseWhiteboard
      : (srcCfg && typeof srcCfg.pauseWhiteboard === "boolean" ? srcCfg.pauseWhiteboard : cur.pauseWhiteboard);
    const nextCasePauses = payload.casePauses && typeof payload.casePauses === "object"
      ? sanitizeCasePauses(payload.casePauses)
      : (srcCfg && srcCfg.casePauses && typeof srcCfg.casePauses === "object"
          ? sanitizeCasePauses(srcCfg.casePauses)
          : cur.casePauses);

    const nextState = {
      pauseThreads: nextThreads,
      pauseWhiteboard: nextWb,
      casePauses: nextCasePauses,
      updatedAt: ts,
      updatedBy: String(payload.updatedBy || "指導老師")
    };
    const nextSig = pauseStateSignature(nextState);
    if (nextSig !== curSig || ts > (cur.updatedAt || 0)) {
      try { localStorage.setItem(YC_FEATURE_PAUSE_KEY, JSON.stringify(nextState)); } catch (_) {}
      // 同步寫回本地 courseConfig 確保兩份快取永遠一致
      try {
        const rawCfg = localStorage.getItem(YC_COURSE_CONFIG_KEY);
        const baseCfg = srcCfg || (rawCfg ? JSON.parse(rawCfg) : null);
        if (baseCfg && baseCfg.version >= 2) {
          const syncedCfg = {
            ...baseCfg,
            pauseThreads: nextThreads,
            pauseWhiteboard: nextWb,
            casePauses: nextCasePauses,
            updatedAt: ts
          };
          localStorage.setItem(YC_COURSE_CONFIG_KEY, JSON.stringify(syncedCfg));
        }
      } catch (_) {}
      if (nextSig !== curSig) changed = true;
    }
  }

  if (srcCfg && srcCfg.version >= 2 && srcCfg.lessons && ts >= (cur.updatedAt || 0)) {
    try {
      const prevRaw = localStorage.getItem(YC_COURSE_CONFIG_KEY) || "";
      const mergedRemoteCfg = {
        ...srcCfg,
        casePauses: sanitizeCasePauses(srcCfg.casePauses !== undefined ? srcCfg.casePauses : payload.casePauses),
        updatedAt: ts
      };
      const nextRaw = JSON.stringify(mergedRemoteCfg);
      if (prevRaw !== nextRaw) {
        localStorage.setItem(YC_COURSE_CONFIG_KEY, nextRaw);
        if (mergedRemoteCfg.threadsTimerMinutes && typeof window !== "undefined" && window.YCThreadsTimer && typeof window.YCThreadsTimer.syncFromCourseConfig === "function") {
          window.YCThreadsTimer.syncFromCourseConfig(mergedRemoteCfg.threadsTimerMinutes);
        }
        changed = true;
      }
    } catch (_) {}
  }
  return changed;
}

async function setFeaturePauseState(partial, sourceLabel = "指導老師") {
  const cur = getFeaturePauseState();
  const now = Date.now();
  const nextCasePauses = partial.casePauses !== undefined
    ? sanitizeCasePauses(partial.casePauses)
    : sanitizeCasePauses(cur.casePauses);

  const nextState = {
    pauseThreads: typeof partial.pauseThreads === "boolean" ? partial.pauseThreads : cur.pauseThreads,
    pauseWhiteboard: typeof partial.pauseWhiteboard === "boolean" ? partial.pauseWhiteboard : cur.pauseWhiteboard,
    casePauses: nextCasePauses,
    updatedAt: now,
    updatedBy: sourceLabel
  };
  try { localStorage.setItem(YC_FEATURE_PAUSE_KEY, JSON.stringify(nextState)); } catch (_) {}

  // 同步更新本地 courseConfig 快取並寫入雲端
  let mergedCfg = null;
  try {
    const rawCfg = localStorage.getItem(YC_COURSE_CONFIG_KEY);
    const parsed = rawCfg ? JSON.parse(rawCfg) : null;
    const baseCfg = (parsed && parsed.version >= 2 && parsed.lessons)
      ? parsed
      : {
          version: 2,
          lessons: { 1: ["0-1"], 2: [...YC_LESSON2_AUTO_CASES], 3: [...YC_LESSON3_AUTO_CASES] },
          manualLesson2Override: false,
          manualLesson3Override: false,
          freeBrowseAllowed: false,
          threadsTimerMinutes: 10
        };
    mergedCfg = {
      ...baseCfg,
      pauseThreads: nextState.pauseThreads,
      pauseWhiteboard: nextState.pauseWhiteboard,
      casePauses: nextCasePauses,
      updatedAt: now
    };
    localStorage.setItem(YC_COURSE_CONFIG_KEY, JSON.stringify(mergedCfg));
  } catch (_) {}

  broadcastSyncEvent({ type: "pause_updated", ...nextState });

  // 立即更新本機畫面（零延遲回應教師點擊），再平行推播至雲端 WebSocket 與 /course-config
  if (typeof window !== "undefined" && typeof window.onTeacherPauseStateChanged === "function") {
    window.onTeacherPauseStateChanged(nextState);
  }

  const ctrlPayload = {
    voterKey: "teacher_ctrl",
    name: "教師管控",
    pauseThreads: nextState.pauseThreads,
    pauseWhiteboard: nextState.pauseWhiteboard,
    casePauses: nextCasePauses,
    courseConfig: mergedCfg || undefined,
    updatedAt: now,
    updatedBy: sourceLabel
  };
  const reqs = [sendToWorker(`/whiteboard/${encodeURIComponent(YC_CTRL_BOARD_ID)}/vote`, "POST", ctrlPayload)];
  if (mergedCfg) {
    reqs.push(sendToWorker(`/course-config`, "PUT", mergedCfg));
  }
  await Promise.all(reqs);
  return nextState;
}

async function toggleTeacherCasePause(caseId, feature) {
  if (typeof isTeacherUser === "function" && !isTeacherUser()) {
    if (typeof showToast === "function") showToast("僅教師模式可開啟或關閉案件討論與投票！");
    return;
  }
  const cid = String(caseId || "").trim();
  if (!cid) return;
  const cur = getFeaturePauseState();
  const nextCasePauses = sanitizeCasePauses(cur.casePauses);
  const currentlyPaused = feature === "threads" ? isThreadsPaused(cid) : isWhiteboardPaused(cid);
  const nextPaused = !currentlyPaused;
  if (!nextCasePauses[cid]) nextCasePauses[cid] = {};
  nextCasePauses[cid][feature === "threads" ? "threads" : "whiteboard"] = nextPaused;

  await setFeaturePauseState({ casePauses: nextCasePauses }, "指導老師");
  if (typeof showToast === "function") {
    const featName = feature === "threads" ? "Threads 模擬討論" : "合議庭 × 白板投票";
    showToast(nextPaused
      ? `⏸️ 已即時關閉「案號 ${cid}」的 ${featName}（全班平板同步鎖定）！`
      : `▶️ 已即時開放「案號 ${cid}」的 ${featName}（全班平板同步解鎖）！`);
  }
}

async function toggleTeacherFeaturePause(feature) {
  if (typeof isTeacherUser === "function" && !isTeacherUser()) {
    if (typeof showToast === "function") showToast("僅教師模式可操作暫停／恢復功能！");
    return;
  }
  const cur = getFeaturePauseState();
  const nextCasePauses = sanitizeCasePauses(cur.casePauses);
  const key = feature === "threads" ? "threads" : "whiteboard";
  const nextGlobalPaused = feature === "threads" ? !cur.pauseThreads : !cur.pauseWhiteboard;
  // 切換全站開關時，清除各案該項目的個別覆寫，讓全站狀態一致明瞭
  Object.keys(nextCasePauses).forEach((cid) => {
    delete nextCasePauses[cid][key];
    if (!Object.keys(nextCasePauses[cid]).length) delete nextCasePauses[cid];
  });
  const patch = feature === "threads"
    ? { pauseThreads: nextGlobalPaused, casePauses: nextCasePauses }
    : { pauseWhiteboard: nextGlobalPaused, casePauses: nextCasePauses };
  const next = await setFeaturePauseState(patch, "指導老師");
  if (typeof showToast === "function") {
    if (feature === "threads") {
      showToast(next.pauseThreads
        ? "⏸️ 已立即暫停全站「Threads 模擬討論」（學生平板即時鎖定）！"
        : "▶️ 已恢復開放全站所有案件的「Threads 模擬討論」！");
    } else {
      showToast(next.pauseWhiteboard
        ? "⏸️ 已立即暫停全站「合議庭裁定 × 白板投票」（學生平板即時鎖定）！"
        : "▶️ 已恢復開放全站所有案件的「合議庭裁定 × 白板投票」！");
    }
  }
}

function renderTeacherQuickPauseBarHtml(caseId) {
  if (typeof isTeacherUser !== "function" || !isTeacherUser()) return "";
  const st = getFeaturePauseState();
  const cid = caseId ? String(caseId) : "";
  const caseThreadsPaused = cid ? isThreadsPaused(cid) : st.pauseThreads;
  const caseWbPaused = cid ? isWhiteboardPaused(cid) : st.pauseWhiteboard;
  const caseObj = (cid && typeof CASES_DATA !== "undefined") ? CASES_DATA.find((x) => x.id === cid) : null;
  const caseTag = caseObj ? `#${caseObj.seq}（${cid}）` : (cid ? `案號 ${cid}` : "");

  return `
    <div class="teacher-pause-bar" role="region" aria-label="教師即時開啟與關閉控制列">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <span style="font-weight:900;font-size:0.84rem;color:var(--crimson);">🔐 教師即時開關${caseTag ? `｜本案 ${caseTag}` : ""}：</span>
        ${cid ? `
          <button type="button" class="btn btn-sm ${caseThreadsPaused ? "btn-danger" : "btn-sage"}" onclick="toggleTeacherCasePause('${cid}', 'threads')" title="即時單獨開啟或關閉此案件的 Threads 模擬討論">
            ${caseThreadsPaused ? "🔴 本案 Threads 已關閉（點此開放）" : "🟢 本案 Threads 開放中（點此關閉）"}
          </button>
          <button type="button" class="btn btn-sm ${caseWbPaused ? "btn-danger" : "btn-sage"}" onclick="toggleTeacherCasePause('${cid}', 'whiteboard')" title="即時單獨開啟或關閉此案件的合議庭 × 白板投票">
            ${caseWbPaused ? "🔴 本案白板已關閉（點此開放）" : "🟢 本案白板開放中（點此關閉）"}
          </button>
        ` : ""}
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <span style="font-size:0.74rem;color:var(--ink-muted);font-weight:700;">全站：</span>
        <button type="button" class="btn btn-sm ${st.pauseThreads ? "btn-danger" : ""}" onclick="toggleTeacherFeaturePause('threads')">
          ${st.pauseThreads ? "▶️ 全站恢復 Threads" : "⏸️ 全站暫停 Threads"}
        </button>
        <button type="button" class="btn btn-sm ${st.pauseWhiteboard ? "btn-danger" : ""}" onclick="toggleTeacherFeaturePause('whiteboard')">
          ${st.pauseWhiteboard ? "▶️ 全站恢復白板" : "⏸️ 全站暫停白板"}
        </button>
      </div>
    </div>
  `;
}

const YC_DEFAULT_PILOT_CLASSES = ["301", "302", "303"];

function getStoredPilotConfig() {
  let pilotClasses = [...YC_DEFAULT_PILOT_CLASSES];
  let pilotAllClasses = false;
  try {
    const raw = localStorage.getItem(YC_COURSE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.pilotClasses)) {
        pilotClasses = parsed.pilotClasses.map(String);
      }
      if (parsed && typeof parsed.pilotAllClasses === "boolean") {
        pilotAllClasses = parsed.pilotAllClasses;
      }
    }
  } catch (_) {}
  return { pilotClasses, pilotAllClasses };
}

function isCurrentUserInCleanPilot() {
  try {
    const p = new URLSearchParams(window.location.search);
    if (p.get("ui") === "clean") return true;
    if (p.get("ui") === "classic") return false;
  } catch (_) {}
  const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
  if (!user) return false;
  if (user.isTeacher) {
    try {
      return sessionStorage.getItem("yc_teacher_clean_preview_v1") === "clean";
    } catch (_) {
      return false;
    }
  }
  const { pilotClasses, pilotAllClasses } = getStoredPilotConfig();
  return pilotAllClasses || pilotClasses.includes(String(user.classCode));
}

// 供各分頁（whiteboard.html / social-full.html）查詢目前身分可見之案件清單
// 預設同時開放第一節（0-1）、第二節指定3案（#11・#09・#15）與第三節指定3案（#12・#13・#10）；試用新版班級開放全部 21 案自由瀏覽
function getVisibleCasesForPicker() {
  if (typeof CASES_DATA === "undefined") return [];
  if (typeof isTeacherUser === "function" && isTeacherUser()) return CASES_DATA;
  if (isCurrentUserInCleanPilot()) return CASES_DATA;
  let cfg = {
    version: 2,
    lessons: { 1: ["0-1"], 2: [...YC_LESSON2_AUTO_CASES], 3: [...YC_LESSON3_AUTO_CASES] },
    manualLesson2Override: false,
    manualLesson3Override: false,
    freeBrowseAllowed: false
  };
  try {
    const raw = localStorage.getItem(YC_COURSE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version >= 2 && parsed.lessons) cfg = parsed;
    }
  } catch (_) {}
  if (cfg.freeBrowseAllowed) return CASES_DATA;

  const l1Ids = Array.isArray(cfg.lessons[1]) && cfg.lessons[1].length ? cfg.lessons[1] : ["0-1"];
  const l2Ids = (cfg.manualLesson2Override && Array.isArray(cfg.lessons[2]))
    ? cfg.lessons[2]
    : (Array.isArray(cfg.lessons[2]) && cfg.lessons[2].length ? cfg.lessons[2] : YC_LESSON2_AUTO_CASES);
  const l3Ids = (cfg.manualLesson3Override && Array.isArray(cfg.lessons[3]))
    ? cfg.lessons[3]
    : (Array.isArray(cfg.lessons[3]) && cfg.lessons[3].length ? cfg.lessons[3] : YC_LESSON3_AUTO_CASES);

  const mergedIds = [];
  [...l2Ids, ...l3Ids, ...l1Ids].forEach((id) => {
    if (!mergedIds.includes(id)) mergedIds.push(id);
  });
  const ordered = mergedIds.map((id) => CASES_DATA.find((c) => c.id === id)).filter(Boolean);
  return ordered.length ? ordered : CASES_DATA.slice(0, 7);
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
  const now = Date.now();
  const pause = getFeaturePauseState();
  const cleanCasePauses = sanitizeCasePauses(config.casePauses !== undefined ? config.casePauses : pause.casePauses);
  const fullCfg = {
    ...config,
    version: 2,
    pauseThreads: typeof config.pauseThreads === "boolean" ? config.pauseThreads : pause.pauseThreads,
    pauseWhiteboard: typeof config.pauseWhiteboard === "boolean" ? config.pauseWhiteboard : pause.pauseWhiteboard,
    casePauses: cleanCasePauses,
    updatedAt: now
  };
  const nextPauseState = {
    pauseThreads: fullCfg.pauseThreads,
    pauseWhiteboard: fullCfg.pauseWhiteboard,
    casePauses: cleanCasePauses,
    updatedAt: now,
    updatedBy: "指導老師"
  };
  try {
    localStorage.setItem(YC_COURSE_CONFIG_KEY, JSON.stringify(fullCfg));
    localStorage.setItem(YC_FEATURE_PAUSE_KEY, JSON.stringify(nextPauseState));
  } catch (_) {}
  broadcastSyncEvent({ type: "config_updated", ...nextPauseState });
  if (typeof window !== "undefined" && typeof window.onTeacherPauseStateChanged === "function") {
    window.onTeacherPauseStateChanged(nextPauseState);
  }
  const [cfgRes] = await Promise.all([
    sendToWorker(`/course-config`, "PUT", fullCfg),
    sendToWorker(`/whiteboard/${encodeURIComponent(YC_CTRL_BOARD_ID)}/vote`, "POST", {
      voterKey: "teacher_ctrl",
      name: "教師管控",
      pauseThreads: fullCfg.pauseThreads,
      pauseWhiteboard: fullCfg.pauseWhiteboard,
      casePauses: cleanCasePauses,
      courseConfig: fullCfg,
      updatedAt: now,
      updatedBy: "指導老師"
    })
  ]);
  return cfgRes;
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
    const rRxCnt = rp.reactedBy ? Object.keys(rp.reactedBy).length : 0;
    const lRxCnt = lp && lp.reactedBy ? Object.keys(lp.reactedBy).length : 0;
    if (
      !lp ||
      (rp.updatedAt || 0) > (lp.updatedAt || 0) ||
      rLen > lLen ||
      rp.likes !== lp.likes ||
      rp.reposts !== lp.reposts ||
      rp.anger !== lp.anger ||
      rRxCnt !== lRxCnt
    ) {
      // 保留遠端完整 reactedBy 並合併本機尚未回傳的互動紀錄
      const mergedRx = { ...(lp && lp.reactedBy ? lp.reactedBy : {}), ...(rp.reactedBy || {}) };
      local[slotKey] = { ...rp, reactedBy: mergedRx };
      changed = true;
    }
  });
  if (changed) writeLocalMap(key, local);
  return changed;
}

// 直接於記憶體合併 WebSocket 推播的單筆 threads_post（0 次 HTTP 請求，徹底消除 30 台平板同時回拉風暴）
function mergeSingleThreadPost(classCode, topicKey, rawPost) {
  if (!rawPost || typeof rawPost !== "object") return false;
  const rawAk = String(rawPost.authorKey || rawPost.id || "").trim();
  if (!rawAk) return false;
  const { studentId, slot, slotKey } = parsePostSlotKey(rawAk);
  if (slot < 1 || slot > MAX_POSTS_PER_CASE) return false;

  const key = postStoreKey(classCode, topicKey, "threads");
  const local = readNormalizedPostMap(classCode, topicKey, "threads");
  const prev = local[slotKey];
  const validRoles = ["perpetrator", "victim", "lawyer", "passerby", "troll"];
  const roleId = validRoles.includes(rawPost.group)
    ? rawPost.group
    : (validRoles.includes(rawPost.roleId) ? rawPost.roleId : "passerby");
  const ts = Number(rawPost.createdAt) || Date.now();
  const timeFull = new Date(ts).toLocaleString("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

  let history = prev && Array.isArray(prev.history) ? [...prev.history] : [];
  if (!history.length && prev) {
    history.push({
      version: 1,
      isOriginal: true,
      id: prev.id,
      roleId: prev.roleId || "passerby",
      text: prev.text || "",
      createdAt: prev.createdAt || ts,
      time: prev.originalTime || prev.time || timeFull
    });
  }
  const dup = history.some((h) => h.id === rawPost.id);
  if (!dup) {
    history.push({
      version: history.length + 1,
      isOriginal: history.length === 0,
      id: rawPost.id,
      roleId,
      text: rawPost.text || "",
      createdAt: ts,
      time: timeFull
    });
    history.sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
    history = history.map((h, i) => ({ ...h, version: i + 1, isOriginal: i === 0 }));
  }

  const first = history[0];
  const latest = history[history.length - 1];
  local[slotKey] = {
    id: latest.id,
    slotKey,
    slot,
    studentId,
    classCode,
    topicKey,
    platform: "threads",
    seat: String(rawPost.seat || (prev && prev.seat) || "0"),
    name: rawPost.name || (prev && prev.name) || "",
    author: rawPost.author || (prev && prev.author) || "匿名",
    roleId: latest.roleId,
    text: latest.text,
    likes: prev ? (prev.likes || 0) : 0,
    reposts: prev ? (prev.reposts || 0) : 0,
    anger: prev ? (prev.anger || 0) : 0,
    reactedBy: prev && prev.reactedBy && typeof prev.reactedBy === "object" ? { ...prev.reactedBy } : {},
    createdAt: first.createdAt,
    updatedAt: latest.createdAt,
    edited: history.length > 1,
    revisionCount: history.length,
    originalText: first.text,
    originalRoleId: first.roleId,
    originalTime: first.time,
    history,
    time: new Date(latest.createdAt).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })
  };
  writeLocalMap(key, local);
  return true;
}

// 直接於記憶體合併 WebSocket 推播的 threads_react（0 次 HTTP 請求，且保證每人每則僅計一次）
function applyThreadReactionEvent(classCode, topicKey, postId, reaction, userKey) {
  if (!postId || !reaction || !reaction.type) return false;
  const field = reaction.type;
  if (!["likes", "reposts", "anger"].includes(field)) return false;
  const key = postStoreKey(classCode, topicKey, "threads");
  const local = readNormalizedPostMap(classCode, topicKey, "threads");
  const uk = userKey ? String(userKey) : "";
  let changed = false;
  Object.keys(local).forEach((sk) => {
    const p = local[sk];
    if (p && p.id === postId) {
      if (!p.reactedBy || typeof p.reactedBy !== "object") p.reactedBy = {};
      if (uk && p.reactedBy[uk]) return; // 已計入此人回應，避免重複加一
      const me = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
      if (!uk && me && reaction.byName && reaction.byName === me.name && String(reaction.seat || "") === String(me.seat || "")) {
        return;
      }
      if (uk) p.reactedBy[uk] = field;
      p[field] = (Number(p[field]) || 0) + 1;
      changed = true;
    }
  });
  if (changed) writeLocalMap(key, local);
  return changed;
}

const YC_CONFIG_TTL_MS =
  (typeof window !== "undefined" && window.YOUTH_COURT_SYNC_CONFIG && window.YOUTH_COURT_SYNC_CONFIG.configTtlMs) ||
  300000;
const YC_IDLE_PAUSE_MS =
  (typeof window !== "undefined" && window.YOUTH_COURT_SYNC_CONFIG && window.YOUTH_COURT_SYNC_CONFIG.idlePauseMs) ||
  900000;
const YC_CONFIG_FETCHED_AT_KEY = "yc_course_config_fetched_at_v8";
const _inFlightPulls = new Map();

async function fetchCourseConfigIfStale(force = false) {
  const api = getCloudApiUrl();
  if (!api) return false;
  try {
    const lastTs = Number(localStorage.getItem(YC_CONFIG_FETCHED_AT_KEY) || "0");
    if (!force && lastTs && Date.now() - lastTs < YC_CONFIG_TTL_MS) return false;
    const roomBase = `${api}/api/room/${encodeURIComponent(getRoomId())}`;
    const res = await fetch(`${roomBase}/course-config`, { cache: "no-store" });
    if (res.ok) {
      const remoteCfg = await res.json();
      if (remoteCfg && remoteCfg.version >= 2 && remoteCfg.lessons) {
        const changed = applyRemoteControlState({
          courseConfig: remoteCfg,
          pauseThreads: remoteCfg.pauseThreads,
          pauseWhiteboard: remoteCfg.pauseWhiteboard,
          casePauses: remoteCfg.casePauses,
          updatedAt: Number(remoteCfg.updatedAt) || 0,
          updatedBy: "指導老師"
        });
        if (remoteCfg.threadsTimerMinutes && typeof window !== "undefined" && window.YCThreadsTimer && typeof window.YCThreadsTimer.syncFromCourseConfig === "function") {
          window.YCThreadsTimer.syncFromCourseConfig(remoteCfg.threadsTimerMinutes);
        }
        if (changed && typeof window !== "undefined" && typeof window.onTeacherPauseStateChanged === "function") {
          window.onTeacherPauseStateChanged(getFeaturePauseState());
        }
      }
      localStorage.setItem(YC_CONFIG_FETCHED_AT_KEY, String(Date.now()));
      return true;
    }
  } catch (_) {}
  return false;
}

async function pullClassRealtimeSync(classCode, caseId, topicKey, options = {}) {
  const api = getCloudApiUrl();
  if (!api || !classCode) return { synced: false, changed: false, mode: "local" };

  const tk = topicKey || caseId;
  const dedupeKey = `${classCode}|${caseId}|${tk}`;
  if (_inFlightPulls.has(dedupeKey)) return _inFlightPulls.get(dedupeKey);

  const task = (async () => {
    await flushOfflineQueue();

    const roomBase = `${api}/api/room/${encodeURIComponent(getRoomId())}`;
    const boardId = makeBoardId(classCode, caseId);
    const tTopicId = makeTopicId(classCode, tk, "threads");
    const vBoardId = makeVerdictBoardId(classCode, caseId);

    // 節流：預設 5 分鐘內跨分頁不重複請求 /course-config，大幅省下無效流量
    let needConfig = Boolean(options.forceConfig);
    if (!needConfig && options.includeConfig !== false) {
      try {
        const lastCfg = Number(localStorage.getItem(YC_CONFIG_FETCHED_AT_KEY) || "0");
        if (!lastCfg || Date.now() - lastCfg >= YC_CONFIG_TTL_MS) needConfig = true;
      } catch (_) {}
    }

    try {
      const reqs = [
        fetch(`${roomBase}/whiteboard/${encodeURIComponent(boardId)}`, { cache: "no-store" }),
        fetch(`${roomBase}/threads/${encodeURIComponent(tTopicId)}`, { cache: "no-store" }),
        fetch(`${roomBase}/whiteboard/${encodeURIComponent(vBoardId)}`, { cache: "no-store" }),
        fetch(`${roomBase}/whiteboard/${encodeURIComponent(YC_CTRL_BOARD_ID)}`, { cache: "no-store" })
      ];
      if (needConfig) reqs.push(fetch(`${roomBase}/course-config`, { cache: "no-store" }));

      const [wbRes, tRes, vdRes, ctrlRes, cfgRes] = await Promise.all(reqs);

      let changed = false;
      let controlChanged = false;
      if (wbRes && wbRes.ok) changed = mergeRemoteWhiteboard(classCode, caseId, await wbRes.json()) || changed;
      if (tRes && tRes.ok) changed = mergeRemoteThreads(classCode, tk, "threads", await tRes.json()) || changed;

      if (vdRes && vdRes.ok) {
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

      if (ctrlRes && ctrlRes.ok) {
        const ctrlJson = await ctrlRes.json();
        const ctrl = ctrlJson && ctrlJson.votes && ctrlJson.votes.teacher_ctrl;
        if (ctrl && applyRemoteControlState(ctrl)) {
          changed = true;
          controlChanged = true;
        }
      }

      if (cfgRes && cfgRes.ok) {
        const remoteCfg = await cfgRes.json();
        if (remoteCfg && remoteCfg.version >= 2 && remoteCfg.lessons) {
          if (applyRemoteControlState({ ...remoteCfg, courseConfig: remoteCfg })) {
            changed = true;
            controlChanged = true;
          }
          if (remoteCfg.threadsTimerMinutes && typeof window !== "undefined" && window.YCThreadsTimer && typeof window.YCThreadsTimer.syncFromCourseConfig === "function") {
            window.YCThreadsTimer.syncFromCourseConfig(remoteCfg.threadsTimerMinutes);
          }
        }
        try { localStorage.setItem(YC_CONFIG_FETCHED_AT_KEY, String(Date.now())); } catch (_) {}
      }

      return { synced: true, changed, controlChanged, mode: "cloud" };
    } catch (_) {
      return { synced: false, changed: false, mode: "offline" };
    } finally {
      _inFlightPulls.delete(dedupeKey);
    }
  })();

  _inFlightPulls.set(dedupeKey, task);
  return task;
}

/* ==========================================================================
   教師專用完整稽核查詢 API：抓取指定班級 × 指定案件的所有學生留言與投票（含未修改原稿）
   ========================================================================== */
async function fetchTeacherAuditData(classCode, caseId, topicKey) {
  const tk = topicKey || caseId;
  await pullClassRealtimeSync(classCode, caseId, tk, { includeConfig: false });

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
        slot2: null,
        slot3: null,
        slot4: null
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
    const slotNum = Math.min(MAX_POSTS_PER_CASE, Math.max(1, Number(p.slot) || 1));
    st[`slot${slotNum}`] = enriched;
  });

  const students = Object.values(byStudent).sort((a, b) => {
    if (a.isTeacher !== b.isTeacher) return a.isTeacher ? -1 : 1;
    return (a.seatNum - b.seatNum) || String(a.studentId).localeCompare(String(b.studentId));
  });

  return { classCode, caseId, topicKey: tk, students, votes, posts, verdict };
}

function formatAuditTimeRange(firstMs, lastMs) {
  const f = Number(firstMs) || 0;
  const l = Number(lastMs) || 0;
  if (!f && !l) return "有紀錄（時間未載）";
  const a = f || l;
  const b = l || f;
  const d1 = new Date(a);
  const d2 = new Date(b);
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
  const md = (d) => `${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
  const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (ymd(d1) === ymd(d2)) {
    return hm(d1) === hm(d2) ? `${ymd(d1)} ${hm(d1)}` : `${ymd(d1)} ${hm(d1)} – ${hm(d2)}`;
  }
  return `${ymd(d1)} ${hm(d1)} ～ ${md(d2)} ${hm(d2)}`;
}

/* ==========================================================================
   教師專用班級已討論案件總覽掃描 API（列出本班已討論過的案件、時間、人數與角色分佈）
   ========================================================================== */
async function fetchClassDiscussedCasesOverview(classCode, topics, options = {}) {
  const list = Array.isArray(topics) ? topics : [];
  const api = getCloudApiUrl();
  const roomBase = api ? `${api}/api/room/${encodeURIComponent(getRoomId())}` : "";
  const skipRemote = Boolean(options.localOnly) || !roomBase;
  const onProgress = typeof options.onProgress === "function" ? options.onProgress : null;
  const batchSize = 6;
  let completed = 0;

  if (!skipRemote && list.length) {
    for (let i = 0; i < list.length; i += batchSize) {
      const batch = list.slice(i, i + batchSize);
      await Promise.all(batch.map(async (topic) => {
        const cid = topic.id;
        const boardId = makeBoardId(classCode, cid);
        const tTopicId = makeTopicId(classCode, cid, "threads");
        try {
          const [wbRes, tRes] = await Promise.all([
            fetch(`${roomBase}/whiteboard/${encodeURIComponent(boardId)}`, { cache: "no-store" }),
            fetch(`${roomBase}/threads/${encodeURIComponent(tTopicId)}`, { cache: "no-store" })
          ]);
          if (wbRes && wbRes.ok) mergeRemoteWhiteboard(classCode, cid, await wbRes.json());
          if (tRes && tRes.ok) mergeRemoteThreads(classCode, cid, "threads", await tRes.json());
        } catch (_) {}
        completed++;
        if (onProgress) onProgress(completed, list.length);
      }));
    }
  }

  const byId = {};
  const discussed = [];

  list.forEach((topic) => {
    const cid = topic.id;
    const votes = getClassVotes(classCode, cid);
    const posts = getClassPosts(classCode, cid, "threads");

    const allStudents = new Set();
    const voteStudents = new Set();
    const postStudents = new Set();
    const roleCounts = { perpetrator: 0, victim: 0, lawyer: 0, passerby: 0, troll: 0 };
    const timestamps = [];
    const pushTs = (val) => {
      const n = Number(val);
      if (Number.isFinite(n) && n > 1577836800000) timestamps.push(n);
    };

    votes.forEach((v) => {
      const sid = String(v.studentId || v.voterKey || "").trim();
      if (sid) {
        allStudents.add(sid);
        voteStudents.add(sid);
      }
      pushTs(v.createdAt);
      pushTs(v.updatedAt);
      if (Array.isArray(v.history)) v.history.forEach((h) => pushTs(h.at));
    });

    posts.forEach((p) => {
      const sid = String(p.studentId || "").trim();
      if (sid) {
        allStudents.add(sid);
        postStudents.add(sid);
      }
      const rid = p.roleId || "passerby";
      if (Object.prototype.hasOwnProperty.call(roleCounts, rid)) roleCounts[rid]++;
      pushTs(p.createdAt);
      pushTs(p.updatedAt);
      if (Array.isArray(p.history)) p.history.forEach((h) => pushTs(h.createdAt));
    });

    const firstTimeMs = timestamps.length ? Math.min(...timestamps) : 0;
    const lastTimeMs = timestamps.length ? Math.max(...timestamps) : 0;
    const item = {
      id: cid,
      label: topic.label || cid,
      studentCount: allStudents.size,
      voteStudentCount: voteStudents.size,
      postStudentCount: postStudents.size,
      voteCount: votes.length,
      postCount: posts.length,
      roleCounts,
      firstTimeMs,
      lastTimeMs,
      timeRangeStr: formatAuditTimeRange(firstTimeMs, lastTimeMs),
      hasData: allStudents.size > 0 || votes.length > 0 || posts.length > 0
    };
    byId[cid] = item;
    if (item.hasData) discussed.push(item);
  });

  discussed.sort((a, b) => (b.lastTimeMs - a.lastTimeMs) || (b.studentCount - a.studentCount));

  return {
    classCode,
    scannedAt: Date.now(),
    totalTopics: list.length,
    discussed,
    byId
  };
}

/* ==========================================================================
   v8.0 WebSocket-First「零 HTTP 輪詢」省流即時同步引擎
   - 徹底解決 Cloudflare Workers 免費方案每日 10 萬次請求上限警示（節省 97%+ 流量）：
     1. 學生未登入前（停在登入畫面）不啟動任何連線與請求
     2. WebSocket 連線正常時「完全停止 HTTP 定時輪詢」，所有更新皆由 WS 毫秒級推播
     3. threads_post / threads_react 改由記憶體即時合併，消除 30 台平板同時回拉風暴
     4. ping/pong 由 Cloudflare WebSocket Hibernation 自動回應（不計入 Worker 請求）
     5. 僅在 WebSocket 斷線時才啟動 20 秒低頻 HTTP 備援，且分頁隱藏或閒置 15 分鐘自動暫停
   ========================================================================== */
function startRealtimePolling(getParamsFn, onUpdateFn, fallbackIntervalMs = 20000) {
  let ws = null;
  let subscribedSig = "";
  let closed = false;
  let pingTimer = null;
  let reconnectTimer = null;
  let fallbackTimer = null;
  let initialFallbackTimer = null;
  let reconnectAttempt = 0;
  let wsDeliveredOnce = false;
  let lastActivityAt = Date.now();
  const baseFallbackMs = Math.max(
    18000,
    Number(fallbackIntervalMs) ||
      (typeof window !== "undefined" && window.YOUTH_COURT_SYNC_CONFIG && window.YOUTH_COURT_SYNC_CONFIG.fallbackPollMs) ||
      20000
  );

  function isUserLoggedIn() {
    if (typeof getEffectiveUser !== "function") return true;
    return Boolean(getEffectiveUser());
  }

  function isIdleTooLong() {
    return Date.now() - lastActivityAt > YC_IDLE_PAUSE_MS;
  }

  const markActivity = () => {
    const wasIdle = isIdleTooLong();
    lastActivityAt = Date.now();
    if (wasIdle && !closed && isUserLoggedIn()) {
      ensureConnected();
    }
  };
  if (typeof window !== "undefined") {
    ["pointerdown", "keydown", "touchstart"].forEach((ev) => {
      window.addEventListener(ev, markActivity, { passive: true });
    });
  }

  function subscribeChannels(force = false) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    if (!isUserLoggedIn()) return;
    const p = getParamsFn();
    if (!p || !p.classCode) return;
    const tk = p.topicKey || p.caseId;
    const sig = `${p.classCode}|${p.caseId}|${tk}`;
    if (!force && sig === subscribedSig) return;
    subscribedSig = sig;
    ws.send(JSON.stringify({ type: "subscribe", channel: "whiteboard", id: makeBoardId(p.classCode, p.caseId) }));
    ws.send(JSON.stringify({ type: "subscribe", channel: "whiteboard", id: makeVerdictBoardId(p.classCode, p.caseId) }));
    ws.send(JSON.stringify({ type: "subscribe", channel: "whiteboard", id: YC_CTRL_BOARD_ID }));
    ws.send(JSON.stringify({ type: "subscribe", channel: "threads", id: makeTopicId(p.classCode, tk, "threads") }));
  }

  function connectWs() {
    const api = getCloudApiUrl();
    if (!api || typeof WebSocket === "undefined" || closed || !isUserLoggedIn() || document.hidden || isIdleTooLong()) {
      return;
    }
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
    try {
      const wsUrl = api.replace(/^http/i, "ws") + `/ws?room=${encodeURIComponent(getRoomId())}`;
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        reconnectAttempt = 0;
        if (typeof window !== "undefined") window.__YC_WS_ONLINE__ = true;
        subscribedSig = "";
        subscribeChannels(true);
        flushOfflineQueue();
        fetchCourseConfigIfStale(false);
        clearInterval(pingTimer);
        // 55 秒一次 Hibernation 自動回應 ping（0 次 Worker 請求額度消耗）
        pingTimer = setInterval(() => {
          if (document.hidden || isIdleTooLong()) {
            try { ws && ws.close(); } catch (_) {}
            return;
          }
          if (ws && ws.readyState === WebSocket.OPEN) ws.send("ping");
        }, 55000);
      };
      ws.onmessage = (evt) => {
        if (evt.data === "pong") return;
        let msg;
        try { msg = JSON.parse(evt.data); } catch (_) { return; }
        const p = getParamsFn();
        if (!p || !p.classCode) return;
        const tk = p.topicKey || p.caseId;
        const boardId = makeBoardId(p.classCode, p.caseId);
        const vBoardId = makeVerdictBoardId(p.classCode, p.caseId);
        const tTopicId = makeTopicId(p.classCode, tk, "threads");
        let updated = false;
        let controlChanged = false;

        if (msg.event === "whiteboard_full" && msg.boardId === YC_CTRL_BOARD_ID) {
          const ctrl = msg.data && msg.data.votes && msg.data.votes.teacher_ctrl;
          if (ctrl && applyRemoteControlState(ctrl)) {
            updated = true;
            controlChanged = true;
          }
        } else if (msg.event === "whiteboard_vote" && msg.boardId === YC_CTRL_BOARD_ID && msg.vote) {
          if (applyRemoteControlState(msg.vote)) {
            updated = true;
            controlChanged = true;
          }
        } else if (msg.event === "whiteboard_full" && msg.boardId === boardId) {
          wsDeliveredOnce = true;
          updated = mergeRemoteWhiteboard(p.classCode, p.caseId, msg.data);
        } else if (msg.event === "whiteboard_full" && msg.boardId === vBoardId) {
          wsDeliveredOnce = true;
          const cv = msg.data && msg.data.votes && msg.data.votes.class_verdict;
          if (cv) {
            const cur = getClassVerdict(p.classCode, p.caseId);
            if (!cur || (cv.updatedAt || 0) > (cur.updatedAt || 0)) {
              localStorage.setItem(verdictStoreKey(p.classCode, p.caseId), JSON.stringify(cv));
              updated = true;
            }
          }
        } else if (msg.event === "whiteboard_vote" && msg.boardId === boardId && msg.vote) {
          updated = mergeRemoteWhiteboard(p.classCode, p.caseId, { votes: { [msg.voterKey]: msg.vote } });
        } else if (msg.event === "whiteboard_vote" && msg.boardId === vBoardId && msg.vote) {
          localStorage.setItem(verdictStoreKey(p.classCode, p.caseId), JSON.stringify(msg.vote));
          updated = true;
        } else if (msg.event === "whiteboard_clear" && msg.boardId === boardId) {
          writeLocalMap(voteStoreKey(p.classCode, p.caseId), {});
          updated = true;
        } else if (msg.event === "threads_full" && msg.topicId === tTopicId) {
          wsDeliveredOnce = true;
          updated = mergeRemoteThreads(p.classCode, tk, "threads", msg.data);
        } else if (msg.event === "threads_post" && msg.topicId === tTopicId && msg.post) {
          // 零 HTTP 請求：直接於記憶體合併單筆新貼文／修改紀錄
          updated = mergeSingleThreadPost(p.classCode, tk, msg.post);
        } else if (msg.event === "threads_react" && msg.topicId === tTopicId && msg.reaction) {
          // 零 HTTP 請求：直接於記憶體更新按讚／轉發／炎上數並記錄已回應者
          updated = applyThreadReactionEvent(p.classCode, tk, msg.postId, msg.reaction, msg.userKey);
        } else if (msg.event === "threads_reset" && msg.topicId === tTopicId) {
          writeLocalMap(postStoreKey(p.classCode, tk, "threads"), {});
          updated = true;
        }

        if (controlChanged && typeof window !== "undefined" && typeof window.onTeacherPauseStateChanged === "function") {
          window.onTeacherPauseStateChanged(getFeaturePauseState());
        }
        if (updated && typeof onUpdateFn === "function") {
          onUpdateFn({ synced: true, changed: true, mode: controlChanged ? "control_ws" : "websocket", controlChanged });
        }
      };
      ws.onclose = () => {
        if (typeof window !== "undefined") window.__YC_WS_ONLINE__ = false;
        clearInterval(pingTimer);
        ws = null;
        if (!closed && isUserLoggedIn() && !document.hidden && !isIdleTooLong()) {
          const delay = Math.min(30000, 3500 * Math.pow(1.6, Math.min(reconnectAttempt++, 5)));
          clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(connectWs, delay);
        }
      };
      ws.onerror = () => {
        try { ws && ws.close(); } catch (_) {}
      };
    } catch (_) {}
  }

  let busy = false;
  const fallbackTick = async () => {
    if (closed || !isUserLoggedIn() || document.hidden || isIdleTooLong()) return;
    // 若 WebSocket 連線中，只檢查切換訂閱（0 次 HTTP 請求），絕不發送 HTTP 輪詢！
    if (ws && ws.readyState === WebSocket.OPEN) {
      subscribeChannels(false);
      return;
    }
    if (!ws) connectWs();
    if (busy) return;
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

  function ensureConnected() {
    if (closed || !isUserLoggedIn()) return;
    connectWs();
    clearTimeout(initialFallbackTimer);
    // 給 WebSocket 1.8 秒先送出初始資料；只有當 WS 尚未送達時才改走 1 次 HTTP 備援
    initialFallbackTimer = setTimeout(() => {
      if (!wsDeliveredOnce && !document.hidden && isUserLoggedIn()) {
        fallbackTick();
      }
    }, 1800);
  }

  if (isUserLoggedIn()) {
    ensureConnected();
  }

  // 每 2 秒僅在本機檢查「案件／班級是否切換」並送 WS subscribe（0 HTTP 請求）
  const watchSubTimer = setInterval(() => {
    if (!closed && ws && ws.readyState === WebSocket.OPEN && isUserLoggedIn()) {
      subscribeChannels(false);
    }
  }, 1500);

  // 僅在 WebSocket 斷線時才執行低頻（>=20秒）HTTP 備援輪詢
  fallbackTimer = setInterval(fallbackTick, baseFallbackMs);

  // 分頁切回前景時自動喚醒 WebSocket（離開時關閉以零消耗）
  const onVisChange = () => {
    if (document.hidden) {
      clearTimeout(reconnectTimer);
    } else if (!closed && isUserLoggedIn()) {
      lastActivityAt = Date.now();
      if (!ws || ws.readyState !== WebSocket.OPEN) connectWs();
      else subscribeChannels(false);
    }
  };
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisChange);
  }

  // 登入成功後由 students-auth 呼叫喚醒
  if (typeof window !== "undefined") {
    window.__YC_SYNC_WAKE__ = () => {
      lastActivityAt = Date.now();
      wsDeliveredOnce = false;
      ensureConnected();
      if (ws && ws.readyState === WebSocket.OPEN) subscribeChannels(true);
    };
  }

  if (YC_CHANNEL) {
    YC_CHANNEL.onmessage = (evt) => {
      const data = evt && evt.data;
      const isCtrl = Boolean(data && (data.type === "pause_updated" || data.type === "config_updated"));
      if (isCtrl && typeof window !== "undefined" && typeof window.onTeacherPauseStateChanged === "function") {
        window.onTeacherPauseStateChanged(getFeaturePauseState());
      }
      if (typeof onUpdateFn === "function") onUpdateFn({ synced: true, changed: true, mode: "broadcast", controlChanged: isCtrl });
    };
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key && (e.key.startsWith("yc_db_v5_") || e.key === YC_FEATURE_PAUSE_KEY || e.key === YC_COURSE_CONFIG_KEY)) {
        const isCtrl = e.key === YC_FEATURE_PAUSE_KEY || e.key === YC_COURSE_CONFIG_KEY;
        if (isCtrl && typeof window.onTeacherPauseStateChanged === "function") {
          window.onTeacherPauseStateChanged(getFeaturePauseState());
        }
        if (typeof onUpdateFn === "function") onUpdateFn({ synced: true, changed: true, mode: "storage", controlChanged: isCtrl });
      }
    });
  }

  return () => {
    closed = true;
    clearInterval(fallbackTimer);
    clearInterval(watchSubTimer);
    clearInterval(pingTimer);
    clearTimeout(reconnectTimer);
    clearTimeout(initialFallbackTimer);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisChange);
    if (ws) try { ws.close(); } catch (_) {}
  };
}
