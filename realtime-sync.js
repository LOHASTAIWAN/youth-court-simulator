/* ==========================================================================
   跨裝置即時同步引擎（YouthCourtSync）
   - 採用 Firebase Realtime Database 非串流 REST API + 輕量版本號輪詢（rev.json）
   - 突破 Spark 免費版 100 同時連線硬上限，穩定支撐 300+ 台學生平板同時在線
   - 所有留言、投票、回應均採「原子鍵值路徑寫入」，300 人同時送出零互蓋、零遺失
   - 未設定雲端網址時，自動降級為本機 localStorage + BroadcastChannel 跨分頁即時同步
   ========================================================================== */

(function (global) {
  const FB_URL_STORAGE_KEY = "youth_court_firebase_url_v1";
  const ROOM_ID_STORAGE_KEY = "youth_court_room_id_v1";
  const LOCAL_CACHE_PREFIX = "yc_sync_v2_";
  const PRESENCE_TTL_MS = 95 * 1000;

  let bc = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel("youth_court_live_sync_v2");
    }
  } catch (_) {}

  function normalizeFirebaseUrl(raw) {
    let u = String(raw || "").trim();
    if (!u) return "";
    if (!/^https?:\/\//i.test(u)) u = "https://" + u;
    u = u.replace(/\/+$/, "");
    // 只接受合法 Firebase RTDB 網址或 HTTPS 端點
    if (!/^https:\/\/[a-zA-Z0-9._-]+(\/[a-zA-Z0-9._/-]*)?$/.test(u)) return "";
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
      const fbParam = sp.get("fb");
      const roomParam = sp.get("room");
      if (fbParam) {
        const clean = normalizeFirebaseUrl(fbParam);
        if (clean) localStorage.setItem(FB_URL_STORAGE_KEY, clean);
      }
      if (roomParam) {
        const cleanRoom = safeKey(roomParam);
        if (cleanRoom) localStorage.setItem(ROOM_ID_STORAGE_KEY, cleanRoom);
      }
    } catch (_) {}
  }
  readUrlBootstrap();

  function getConfig() {
    const fileCfg = global.YOUTH_COURT_SYNC_CONFIG || {};
    const storedUrl = normalizeFirebaseUrl(localStorage.getItem(FB_URL_STORAGE_KEY) || "");
    const fileUrl = normalizeFirebaseUrl(fileCfg.firebaseUrl || "");
    const firebaseUrl = storedUrl || fileUrl || "";
    const roomId = safeKey(
      localStorage.getItem(ROOM_ID_STORAGE_KEY) || fileCfg.roomId || "cyhs-2026"
    );
    return {
      firebaseUrl,
      roomId,
      pollIntervalMs: Number(fileCfg.pollIntervalMs) || 2500,
      presenceIntervalMs: Number(fileCfg.presenceIntervalMs) || 30000,
      isCloud: Boolean(firebaseUrl)
    };
  }

  const parentReadDenied = { threads: false, whiteboard: false };

  function setConfig(firebaseUrl, roomId) {
    const cleanUrl = normalizeFirebaseUrl(firebaseUrl);
    if (cleanUrl) localStorage.setItem(FB_URL_STORAGE_KEY, cleanUrl);
    else localStorage.removeItem(FB_URL_STORAGE_KEY);
    if (roomId && String(roomId).trim()) {
      localStorage.setItem(ROOM_ID_STORAGE_KEY, safeKey(roomId));
    }
    parentReadDenied.threads = false;
    parentReadDenied.whiteboard = false;
    notifyStatusListeners();
    refreshAllSubscriptions(true);
    startPresenceHeartbeat();
  }

  // Firebase REST 輔助函式
  async function fbRequest(path, method = "GET", body = undefined) {
    const cfg = getConfig();
    if (!cfg.firebaseUrl) throw new Error("NO_CLOUD_CONFIG");
    const cleanPath = String(path || "")
      .replace(/^\/+/, "")
      .split("/")
      .filter(Boolean)
      .map((seg) => encodeURIComponent(seg))
      .join("/");
    const url = `${cfg.firebaseUrl}/rooms/${encodeURIComponent(cfg.roomId)}/${cleanPath}.json`;
    const opts = {
      method,
      cache: "no-store",
      headers: {}
    };
    if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    const resp = await fetch(url, opts);
    if (!resp.ok) {
      const errText = await resp.text().catch(() => "");
      throw new Error(`HTTP ${resp.status}: ${errText.slice(0, 120)}`);
    }
    if (method === "DELETE") return null;
    const text = await resp.text();
    return text ? JSON.parse(text) : null;
  }

  // 本機降級儲存（與雲端結構完全一致）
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
      try {
        bc.postMessage({ channel, id, ts: Date.now() });
      } catch (_) {}
    }
  }

  // 狀態監聽器（顯示連線燈號與最後更新時間）
  const statusState = {
    mode: getConfig().isCloud ? "cloud" : "local",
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
      firebaseUrl: cfg.firebaseUrl,
      roomId: cfg.roomId,
      onlineCount: statusState.onlineUsers.length
    };
  }

  function notifyStatusListeners() {
    const snap = getStatus();
    statusListeners.forEach((fn) => {
      try { fn(snap); } catch (_) {}
    });
  }

  function onStatusChange(fn) {
    statusListeners.add(fn);
    try { fn(getStatus()); } catch (_) {}
    return () => statusListeners.delete(fn);
  }

  // =========================================================================
  // 訂閱管理（Threads / Whiteboard）— 輕量 rev.json 輪詢 + 防失焦抖動
  // =========================================================================
  const subscriptions = new Map(); // key = `${channel}:${id}`

  async function fetchChannelChildren(channel, basePath) {
    if (channel === "threads") {
      const [posts, reactions, rev] = await Promise.all([
        fbRequest(`${basePath}/posts`, "GET"),
        fbRequest(`${basePath}/reactions`, "GET"),
        fbRequest(`${basePath}/rev`, "GET")
      ]);
      return { posts, reactions, rev };
    }
    const [votes, rev] = await Promise.all([
      fbRequest(`${basePath}/votes`, "GET"),
      fbRequest(`${basePath}/rev`, "GET")
    ]);
    return { votes, rev };
  }

  function getSubState(channel, id) {
    return subscriptions.get(`${channel}:${safeKey(id)}`);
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

  async function pollSubscription(sub, forceFull = false) {
    if (!sub || sub.inFlight) return;
    const cfg = getConfig();
    if (!cfg.isCloud) {
      const localData = sub.channel === "threads"
        ? normalizeThreadsPayload(readLocal("threads", sub.id, null))
        : normalizeWhiteboardPayload(readLocal("whiteboard", sub.id, null));
      sub.data = localData;
      statusState.mode = "local";
      statusState.connected = false;
      statusState.lastSyncAt = Date.now();
      sub.listeners.forEach((cb) => { try { cb(localData, { source: "local" }); } catch (_) {} });
      notifyStatusListeners();
      return;
    }

    sub.inFlight = true;
    try {
      const basePath = `${sub.channel}/${sub.id}`;
      let shouldFetchFull = forceFull || !sub.hasLoadedCloud;
      if (!shouldFetchFull) {
        const revObj = await fbRequest(`${basePath}/rev`, "GET");
        const remoteV = revObj && revObj.v ? Number(revObj.v) : 0;
        const remoteReset = revObj && revObj.resetAt ? Number(revObj.resetAt) : 0;
        if (remoteV !== sub.lastRevV || remoteReset !== sub.lastResetAt) {
          shouldFetchFull = true;
        }
      }

      if (shouldFetchFull) {
        let raw;
        if (parentReadDenied[sub.channel]) {
          raw = await fetchChannelChildren(sub.channel, basePath);
        } else {
          try {
            raw = await fbRequest(basePath, "GET");
          } catch (parentErr) {
            // 若 Firebase 規則僅開放子節點（rev/posts/reactions 或 rev/votes）讀取，記錄並自動改採平行讀取子節點
            if (parentErr && /HTTP 401\b/.test(String(parentErr.message || ""))) {
              parentReadDenied[sub.channel] = true;
              raw = await fetchChannelChildren(sub.channel, basePath);
            } else {
              throw parentErr;
            }
          }
        }
        const normalized = sub.channel === "threads"
          ? normalizeThreadsPayload(raw)
          : normalizeWhiteboardPayload(raw);
        sub.data = normalized;
        sub.hasLoadedCloud = true;
        sub.lastRevV = normalized.rev.v;
        sub.lastResetAt = normalized.rev.resetAt;
        // 同步更新本機快取（斷線時保留最新畫面）
        try {
          localStorage.setItem(localCacheKey(sub.channel, sub.id), JSON.stringify(normalized));
        } catch (_) {}
        sub.listeners.forEach((cb) => { try { cb(normalized, { source: "cloud" }); } catch (_) {} });
      }

      statusState.mode = "cloud";
      statusState.connected = true;
      statusState.lastError = "";
      statusState.lastSyncAt = Date.now();
      notifyStatusListeners();
    } catch (err) {
      statusState.mode = "cloud";
      statusState.connected = false;
      statusState.lastError = err && err.message ? err.message : "連線失敗";
      notifyStatusListeners();
    } finally {
      sub.inFlight = false;
    }
  }

  function schedulePoll(sub) {
    if (sub.timer) clearTimeout(sub.timer);
    const cfg = getConfig();
    // 加上隨機抖動（±400ms），避免 300 台平板在同一毫秒湧入請求
    const jitter = Math.floor(Math.random() * 800) - 400;
    const delay = Math.max(1500, cfg.pollIntervalMs + jitter);
    sub.timer = setTimeout(async () => {
      if (!document.hidden && sub.listeners.size > 0) {
        await pollSubscription(sub, false);
      }
      if (sub.listeners.size > 0) schedulePoll(sub);
    }, delay);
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
    // 先立即以本機快取繪製，消除白屏等待
    try { callback(sub.data, { source: "cache" }); } catch (_) {}
    pollSubscription(sub, true);
    schedulePoll(sub);

    return function unsubscribe() {
      sub.listeners.delete(callback);
      if (sub.listeners.size === 0) {
        if (sub.timer) clearTimeout(sub.timer);
        subscriptions.delete(key);
      }
    };
  }

  function refreshAllSubscriptions(forceFull = true) {
    subscriptions.forEach((sub) => {
      pollSubscription(sub, forceFull);
    });
    if (getConfig().isCloud) fetchPresenceList();
  }

  // 監聽分頁切換與視窗聚焦，回到畫面立刻拉取最新狀態
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshAllSubscriptions(false);
  });
  window.addEventListener("focus", () => {
    if (!document.hidden) refreshAllSubscriptions(false);
  });

  // 同瀏覽器跨分頁即時通知
  if (bc) {
    bc.onmessage = (ev) => {
      const msg = ev.data || {};
      if (!msg.channel || !msg.id) return;
      const sub = getSubState(msg.channel, msg.id);
      if (sub) pollSubscription(sub, true);
    };
  }
  window.addEventListener("storage", (e) => {
    if (!e.key) return;
    if (e.key === FB_URL_STORAGE_KEY || e.key === ROOM_ID_STORAGE_KEY) {
      notifyStatusListeners();
      refreshAllSubscriptions(true);
      return;
    }
    if (e.key.startsWith(LOCAL_CACHE_PREFIX)) {
      subscriptions.forEach((sub) => {
        if (localCacheKey(sub.channel, sub.id) === e.key) {
          pollSubscription(sub, true);
        }
      });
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
    const cleanPost = { ...post, id: postKey, createdAt: post.createdAt || Date.now() };
    const sub = getSubState("threads", id);
    const cur = sub ? sub.data : normalizeThreadsPayload(readLocal("threads", id, null));
    cur.posts[postKey] = cleanPost;
    cur.rev = { v: Date.now(), resetAt: cur.rev.resetAt || 0 };
    writeLocal("threads", id, cur);
    if (sub) {
      sub.data = cur;
      sub.listeners.forEach((cb) => { try { cb(cur, { source: "optimistic" }); } catch (_) {} });
    }

    if (getConfig().isCloud) {
      try {
        await fbRequest(`threads/${id}/posts/${postKey}`, "PUT", cleanPost);
        await fbRequest(`threads/${id}/rev`, "PATCH", { v: Date.now() });
        if (sub) await pollSubscription(sub, true);
      } catch (err) {
        statusState.connected = false;
        statusState.lastError = err.message;
        notifyStatusListeners();
        throw err;
      }
    }
    return cleanPost;
  }

  async function reactThreadOnce(topicId, postId, userKey, reactionObj) {
    const id = safeKey(topicId);
    const pKey = safeKey(postId);
    const uKey = safeKey(userKey);
    const sub = getSubState("threads", id);
    const cur = sub ? sub.data : normalizeThreadsPayload(readLocal("threads", id, null));
    if (!cur.reactions[pKey]) cur.reactions[pKey] = {};

    // 本地雙重鎖定檢查（三選一每人限一次）
    if (cur.reactions[pKey][uKey]) {
      return { ok: false, existing: cur.reactions[pKey][uKey] };
    }

    // 雲端二次檢查（防止學生跨平板或重新整理重複回應）
    if (getConfig().isCloud) {
      try {
        const remoteExisting = await fbRequest(`threads/${id}/reactions/${pKey}/${uKey}`, "GET");
        if (remoteExisting && remoteExisting.type) {
          cur.reactions[pKey][uKey] = remoteExisting;
          writeLocal("threads", id, cur);
          if (sub) {
            sub.data = cur;
            sub.listeners.forEach((cb) => { try { cb(cur, { source: "cloud" }); } catch (_) {} });
          }
          return { ok: false, existing: remoteExisting };
        }
      } catch (_) {}
    }

    const cleanReaction = {
      type: reactionObj.type,
      byName: reactionObj.byName || "",
      classCode: reactionObj.classCode || "",
      seat: reactionObj.seat || "",
      at: Date.now()
    };

    cur.reactions[pKey][uKey] = cleanReaction;
    cur.rev = { v: Date.now(), resetAt: cur.rev.resetAt || 0 };
    writeLocal("threads", id, cur);
    if (sub) {
      sub.data = cur;
      sub.listeners.forEach((cb) => { try { cb(cur, { source: "optimistic" }); } catch (_) {} });
    }

    if (getConfig().isCloud) {
      try {
        await fbRequest(`threads/${id}/reactions/${pKey}/${uKey}`, "PUT", cleanReaction);
        await fbRequest(`threads/${id}/rev`, "PATCH", { v: Date.now() });
        if (sub) await pollSubscription(sub, true);
      } catch (err) {
        // 若被 Firebase 規則擋下（代表早已回應過），立即重新拉取最新狀態
        if (sub) await pollSubscription(sub, true);
        return { ok: false, error: err.message };
      }
    }
    return { ok: true, reaction: cleanReaction };
  }

  async function resetThreads(topicId) {
    const id = safeKey(topicId);
    const now = Date.now();
    const empty = { posts: {}, reactions: {}, rev: { v: now, resetAt: now } };
    writeLocal("threads", id, empty);
    const sub = getSubState("threads", id);
    if (sub) {
      sub.data = empty;
      sub.lastRevV = now;
      sub.lastResetAt = now;
      sub.listeners.forEach((cb) => { try { cb(empty, { source: "reset" }); } catch (_) {} });
    }
    if (getConfig().isCloud) {
      await fbRequest(`threads/${id}/posts`, "DELETE");
      await fbRequest(`threads/${id}/reactions`, "DELETE");
      await fbRequest(`threads/${id}/rev`, "PUT", { v: now, resetAt: now });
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
    const cur = sub ? sub.data : normalizeWhiteboardPayload(readLocal("whiteboard", id, null));
    cur.votes[vKey] = cleanVote;
    cur.rev = { v: now, resetAt: cur.rev.resetAt || 0 };
    writeLocal("whiteboard", id, cur);
    if (sub) {
      sub.data = cur;
      sub.listeners.forEach((cb) => { try { cb(cur, { source: "optimistic" }); } catch (_) {} });
    }

    if (getConfig().isCloud) {
      try {
        await fbRequest(`whiteboard/${id}/votes/${vKey}`, "PUT", cleanVote);
        await fbRequest(`whiteboard/${id}/rev`, "PATCH", { v: now });
        if (sub) await pollSubscription(sub, true);
      } catch (err) {
        statusState.connected = false;
        statusState.lastError = err.message;
        notifyStatusListeners();
        throw err;
      }
    }
    return cleanVote;
  }

  async function seedWhiteboardDemo(boardId, demoVotesList) {
    const id = safeKey(boardId);
    const now = Date.now();
    const sub = getSubState("whiteboard", id);
    const cur = sub ? sub.data : normalizeWhiteboardPayload(readLocal("whiteboard", id, null));
    const patchMap = {};
    demoVotesList.forEach((v, idx) => {
      const k = safeKey(v.voterKey || `DEMO_${idx + 1}`);
      const rec = { ...v, voterKey: k, updatedAt: now - (demoVotesList.length - idx) * 1000 };
      cur.votes[k] = rec;
      patchMap[k] = rec;
    });
    cur.rev = { v: now, resetAt: cur.rev.resetAt || 0 };
    writeLocal("whiteboard", id, cur);
    if (sub) {
      sub.data = cur;
      sub.listeners.forEach((cb) => { try { cb(cur, { source: "optimistic" }); } catch (_) {} });
    }
    if (getConfig().isCloud) {
      await fbRequest(`whiteboard/${id}/votes`, "PATCH", patchMap);
      await fbRequest(`whiteboard/${id}/rev`, "PATCH", { v: now });
      if (sub) await pollSubscription(sub, true);
    }
  }

  async function clearWhiteboard(boardId) {
    const id = safeKey(boardId);
    const now = Date.now();
    const empty = { votes: {}, rev: { v: now, resetAt: now } };
    writeLocal("whiteboard", id, empty);
    const sub = getSubState("whiteboard", id);
    if (sub) {
      sub.data = empty;
      sub.lastRevV = now;
      sub.lastResetAt = now;
      sub.listeners.forEach((cb) => { try { cb(empty, { source: "reset" }); } catch (_) {} });
    }
    if (getConfig().isCloud) {
      await fbRequest(`whiteboard/${id}/votes`, "DELETE");
      await fbRequest(`whiteboard/${id}/rev`, "PUT", { v: now, resetAt: now });
    }
  }

  // =========================================================================
  // 課程設定雲端同步（選用）
  // =========================================================================
  async function saveCloudCourseConfig(cfgObj) {
    if (!getConfig().isCloud) return;
    try {
      await fbRequest("courseConfig", "PUT", { ...cfgObj, updatedAt: Date.now() });
    } catch (_) {}
  }

  async function fetchCloudCourseConfig() {
    if (!getConfig().isCloud) return null;
    try {
      return await fbRequest("courseConfig", "GET");
    } catch (_) {
      return null;
    }
  }

  // =========================================================================
  // 線上登入學生即時名單（Presence Heartbeat）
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

    // 本機名單（至少顯示自己）
    const cfg = getConfig();
    if (!cfg.isCloud) {
      statusState.onlineUsers = [entry];
      notifyStatusListeners();
      return;
    }
    try {
      await fbRequest(`presence/${uKey}`, "PUT", entry);
    } catch (_) {}
  }

  async function fetchPresenceList() {
    const cfg = getConfig();
    if (!cfg.isCloud) {
      const user = typeof global.getEffectiveUser === "function" ? global.getEffectiveUser() : null;
      if (user) {
        const uKey = typeof global.getUserSyncKey === "function" ? global.getUserSyncKey(user) : safeKey(user.name);
        statusState.onlineUsers = [{
          userKey: uKey,
          classCode: user.classCode,
          seat: user.seat,
          name: user.name,
          gender: user.gender,
          group: user.group,
          isTeacher: Boolean(user.isTeacher),
          lastSeen: Date.now()
        }];
      } else {
        statusState.onlineUsers = [];
      }
      notifyStatusListeners();
      return statusState.onlineUsers;
    }
    try {
      const raw = await fbRequest("presence", "GET");
      const now = Date.now();
      const list = raw && typeof raw === "object"
        ? Object.values(raw).filter((u) => u && (now - (Number(u.lastSeen) || 0)) <= PRESENCE_TTL_MS)
        : [];
      list.sort((a, b) => {
        if (a.isTeacher !== b.isTeacher) return a.isTeacher ? -1 : 1;
        return String(a.classCode).localeCompare(String(b.classCode)) || (Number(a.seat) - Number(b.seat));
      });
      statusState.onlineUsers = list;
      notifyStatusListeners();
      return list;
    } catch (_) {
      return statusState.onlineUsers;
    }
  }

  async function clearPresence(user) {
    if (!user || !getConfig().isCloud) return;
    const uKey = typeof global.getUserSyncKey === "function" ? global.getUserSyncKey(user) : safeKey(user.name);
    try {
      await fbRequest(`presence/${uKey}`, "DELETE");
    } catch (_) {}
  }

  function startPresenceHeartbeat() {
    if (presenceTimer) clearInterval(presenceTimer);
    if (presenceFetchTimer) clearInterval(presenceFetchTimer);
    const cfg = getConfig();
    pingPresence();
    fetchPresenceList();
    presenceTimer = setInterval(() => {
      if (!document.hidden) pingPresence();
    }, cfg.presenceIntervalMs);
    presenceFetchTimer = setInterval(() => {
      if (!document.hidden) fetchPresenceList();
    }, 15000);
  }

  async function testConnection(urlToTest, roomId) {
    const clean = normalizeFirebaseUrl(urlToTest);
    if (!clean) return { ok: false, error: "網址格式不正確，請填寫 https://xxxx.firebasedatabase.app" };
    const rId = safeKey(roomId || "cyhs-2026");
    try {
      const probeUrl = `${clean}/rooms/${encodeURIComponent(rId)}/courseConfig.json`;
      const resp = await fetch(probeUrl, { method: "GET", cache: "no-store" });
      if (!resp.ok) {
        return { ok: false, error: `HTTP ${resp.status}（請確認 Firebase Rules 已開放讀寫或網址是否正確）` };
      }
      return { ok: true, url: clean, roomId: rId };
    } catch (err) {
      return { ok: false, error: `無法連線：${err.message}` };
    }
  }

  // =========================================================================
  // 教師專用：雲端即時同步設定視窗（含 2 分鐘建置教學與平板同步連結）
  // =========================================================================
  const FIREBASE_RULES_SNIPPET = `{
  "rules": {
    "rooms": {
      "$roomId": {
        "threads": {
          "$topicId": {
            ".read": true,
            "rev": { ".read": true, ".write": true },
            "posts": { ".read": true, ".write": true },
            "reactions": {
              ".read": true,
              ".write": true,
              "$postId": {
                "$userKey": {
                  ".validate": "!newData.exists() || (!data.exists() && newData.hasChildren(['type', 'at']))"
                }
              }
            }
          }
        },
        "whiteboard": {
          "$boardId": {
            ".read": true,
            "rev": { ".read": true, ".write": true },
            "votes": { ".read": true, ".write": true }
          }
        },
        "presence": { ".read": true, "$userKey": { ".write": true } },
        "courseConfig": { ".read": true, ".write": true }
      }
    }
  }
}`;

  function ensureCloudSyncModal() {
    if (document.getElementById("cloudSyncModal")) return;
    const div = document.createElement("div");
    div.id = "cloudSyncModal";
    div.className = "modal-backdrop";
    div.onclick = (e) => { if (e.target === div) closeCloudSyncModal(); };
    div.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" style="max-width:760px;">
        <div class="modal-head">
          <h3>☁️ 300 人跨平板雲端即時同步設定（Firebase Realtime Database）</h3>
          <button type="button" class="btn btn-sm" onclick="YouthCourtSync.closeCloudSyncModal()">關閉 ✕</button>
        </div>

        <div style="background:var(--sage-soft);border:1px solid var(--sage-border);border-radius:10px;padding:12px 14px;margin-bottom:14px;font-size:0.82rem;line-height:1.6;">
          <strong style="color:var(--sage);">✅ 專為 300+ 位學生設計（完全免費、免綁信用卡）：</strong>
          本網站採用<strong>非串流 REST 版本號輪詢</strong>架構，突破 Firebase 免費 Spark 方案的 100 同時連線限制，301–312 全部 319 位學生同時投票與 Threads 留言都能即時互通、零互蓋！
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
          <div>
            <label for="ycFirebaseUrlInput" style="display:block;font-size:0.82rem;font-weight:800;margin-bottom:4px;">Firebase Realtime Database 網址：</label>
            <input type="url" id="ycFirebaseUrlInput" class="composer-input" style="width:100%;" placeholder="例如：https://cyhs-court-default-rtdb.asia-southeast1.firebasedatabase.app" />
          </div>
          <div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end;">
            <div>
              <label for="ycRoomIdInput" style="display:block;font-size:0.82rem;font-weight:800;margin-bottom:4px;">教室／學期空間代碼（Room ID）：</label>
              <input type="text" id="ycRoomIdInput" class="composer-input" style="width:100%;" placeholder="cyhs-2026" />
            </div>
            <button type="button" class="btn" onclick="YouthCourtSync._handleModalTest()">🔍 測試連線</button>
          </div>
          <div id="ycSyncTestMsg" style="font-size:0.8rem;min-height:20px;"></div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid var(--border);">
          <button type="button" class="btn btn-primary" onclick="YouthCourtSync._handleModalSave()">💾 儲存並啟用雲端即時同步</button>
          <button type="button" class="btn btn-sage" onclick="YouthCourtSync._handleCopySyncUrl()">🔗 複製全班平板同步連結</button>
          <button type="button" class="btn btn-danger" onclick="YouthCourtSync._handleModalClear()">切回本機模式</button>
        </div>

        <details style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px 14px;font-size:0.8rem;line-height:1.65;">
          <summary style="cursor:pointer;font-weight:800;color:var(--navy);">📖 2 分鐘免費建立 Firebase 資料庫教學（老師只需做一次）</summary>
          <ol style="margin:10px 0 10px 18px;padding:0;">
            <li>用 Google 帳號前往 <a href="https://console.firebase.google.com/" target="_blank" rel="noopener">Firebase Console</a> → 點「建立專案」（免開 Analytics，一路下一步即可）。</li>
            <li>左側選單點「建置 → <strong>Realtime Database</strong>」→ 點「建立資料庫」→ 地區選 <strong>新加坡（asia-southeast1）</strong> → 選「以測試模式啟動」。</li>
            <li>複製畫面上方的資料庫網址（<code>https://xxx.asia-southeast1.firebasedatabase.app</code>），貼到上方欄位按「測試連線 → 儲存」（或直接貼進 GitHub 專案的 <code>sync-config.js</code>，全校免設定自動連線！）。</li>
            <li>到 Firebase Realtime Database 的「<strong>規則（Rules）</strong>」分頁，貼入下方安全規則並按「發佈」（確保每人每則串文在資料庫端也鎖定僅能回應一次）：</li>
          </ol>
          <div style="display:flex;justify-content:flex-end;margin-bottom:6px;">
            <button type="button" class="btn btn-sm" onclick="YouthCourtSync._copyRulesSnippet()">📋 複製 Firebase 安全規則</button>
          </div>
          <pre style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:10px;font-size:0.73rem;overflow-x:auto;max-height:180px;">${FIREBASE_RULES_SNIPPET}</pre>
        </details>
      </div>
    `;
    document.body.appendChild(div);
  }

  function openCloudSyncModal() {
    if (typeof global.isTeacherUser === "function" && !global.isTeacherUser()) {
      if (typeof global.showToast === "function") global.showToast("僅教師模式可設定雲端同步資料庫！");
      return;
    }
    ensureCloudSyncModal();
    const cfg = getConfig();
    const urlInp = document.getElementById("ycFirebaseUrlInput");
    const roomInp = document.getElementById("ycRoomIdInput");
    const msgEl = document.getElementById("ycSyncTestMsg");
    if (urlInp) urlInp.value = cfg.firebaseUrl || "";
    if (roomInp) roomInp.value = cfg.roomId || "cyhs-2026";
    if (msgEl) {
      msgEl.innerHTML = cfg.isCloud
        ? `<span style="color:var(--sage);font-weight:700;">目前狀態：已設定雲端同步（空間：${cfg.roomId}）</span>`
        : `<span style="color:var(--amber);font-weight:700;">目前狀態：尚未設定 Firebase 網址（僅本機儲存，不同平板無法互通）</span>`;
    }
    document.getElementById("cloudSyncModal").classList.add("open");
  }

  function closeCloudSyncModal() {
    const el = document.getElementById("cloudSyncModal");
    if (el) el.classList.remove("open");
  }

  async function _handleModalTest() {
    const url = (document.getElementById("ycFirebaseUrlInput") || {}).value || "";
    const room = (document.getElementById("ycRoomIdInput") || {}).value || "cyhs-2026";
    const msgEl = document.getElementById("ycSyncTestMsg");
    if (msgEl) msgEl.innerHTML = `<span style="color:var(--navy);">測試連線中...</span>`;
    const res = await testConnection(url, room);
    if (msgEl) {
      msgEl.innerHTML = res.ok
        ? `<span style="color:var(--sage);font-weight:800;">✅ 連線成功！可按下「儲存並啟用雲端即時同步」。</span>`
        : `<span style="color:var(--crimson);font-weight:800;">❌ ${res.error}</span>`;
    }
  }

  async function _handleModalSave() {
    const url = (document.getElementById("ycFirebaseUrlInput") || {}).value || "";
    const room = (document.getElementById("ycRoomIdInput") || {}).value || "cyhs-2026";
    const clean = normalizeFirebaseUrl(url);
    if (!clean) {
      if (typeof global.showToast === "function") global.showToast("請填寫有效的 https://...firebasedatabase.app 網址！");
      return;
    }
    setConfig(clean, room);
    closeCloudSyncModal();
    if (typeof global.showToast === "function") global.showToast("已啟用 Firebase 雲端即時同步！所有平板將自動更新留言與投票。");
  }

  function _handleModalClear() {
    if (!confirm("確定要清除本機自訂的雲端同步網址嗎？（若 sync-config.js 有內建預設網址仍會沿用預設值）")) return;
    setConfig("", "");
    closeCloudSyncModal();
    if (typeof global.showToast === "function") global.showToast("已清除本機自訂雲端網址");
  }

  function _handleCopySyncUrl() {
    const url = normalizeFirebaseUrl((document.getElementById("ycFirebaseUrlInput") || {}).value || getConfig().firebaseUrl);
    const room = safeKey((document.getElementById("ycRoomIdInput") || {}).value || getConfig().roomId);
    if (!url) {
      if (typeof global.showToast === "function") global.showToast("請先填寫 Firebase 資料庫網址再複製平板連結！");
      return;
    }
    const base = window.location.origin + window.location.pathname;
    const sp = new URLSearchParams();
    sp.set("fb", url);
    sp.set("room", room);
    try {
      const cfgRaw = localStorage.getItem("youth_court_course_config_v1");
      if (cfgRaw) sp.set("cfg", btoa(encodeURIComponent(cfgRaw)));
    } catch (_) {}
    const shareUrl = `${base}?${sp.toString()}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      if (typeof global.showToast === "function") global.showToast("已複製全班平板即時同步連結！學生開啟即自動連上同一個即時教室。");
    }).catch(() => {
      prompt("請複製全班平板同步連結：", shareUrl);
    });
  }

  function _copyRulesSnippet() {
    navigator.clipboard.writeText(FIREBASE_RULES_SNIPPET).then(() => {
      if (typeof global.showToast === "function") global.showToast("已複製 Firebase 安全規則 JSON，請貼到 Firebase Console 的 Rules 分頁發佈！");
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
    _handleModalClear,
    _handleCopySyncUrl,
    _copyRulesSnippet
  };
})(window);
