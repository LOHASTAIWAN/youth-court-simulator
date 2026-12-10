/* ==========================================================================
   共用互動模組：Threads 社群輿論即時模擬器 ＋ 輿論溫度計
   - 支援 Cloudflare Workers + Durable Objects 跨裝置即時同步（300+ 位登入學生即時更新）
   - 規則 1：所有學生嚴格鎖定僅能扮演「路人甲」（教師模式保留示範角色切換）
   - 規則 2：每則串文（含自己、同學與預設貼文）之「認同／轉發／炎上」每人限三選一回應一次並鎖定
   - 規則 3：重置討論串與 Google Docs／Sheets 匯出僅教師模式可見與操作
   ========================================================================== */

const SOCIAL_SIM_ROLES = [
  {
    id: "perpetrator",
    name: "加害者（及家屬）",
    avatar: "加",
    avClass: "av-perpetrator",
    heatDelta: -4,
    guide: "【角色心境】犯錯後面對排山倒海的指責與標籤，心裡既愧疚又害怕未來全毀；家屬也在自責與被肉搜的壓力中喘不過氣。",
    quickLines: [
      "我真的知道錯了，也願意打工分期賠償、接受輔導，拜託大家不要連我家人也一起肉搜攻擊……",
      "事發後我們全家每天都在自責與道歉，能不能給還沒成年的孩子一個改過自新的機會？"
    ]
  },
  {
    id: "victim",
    name: "被害人家屬",
    avatar: "被",
    avClass: "av-victim",
    heatDelta: 6,
    guide: "【角色心境】承受真實的財產損失、身體傷害或心理創傷。看著網路上討論「要給少年機會」，內心最在意的是：那我們的公道與傷痛誰來還？",
    quickLines: [
      "大家只看到他年紀小、家境可憐，那我們無辜受害的創傷跟損失，難道就活該自認倒楣嗎？",
      "如果沒有負起應有的責任，只靠口頭道歉跟幾次輔導，我們家屬根本無法安心過日子。"
    ]
  },
  {
    id: "lawyer",
    name: "辯護律師",
    avatar: "律",
    avClass: "av-lawyer",
    heatDelta: -8,
    guide: "【角色心境】堅守法治與正當程序，提醒社會區分「懲罰」與「預防再犯」，呼籲在判決前完整檢視年齡、動機與社會安全網破口。",
    quickLines: [
      "依法論法，我們必須依照行為時的年齡與具體事證量刑，不能讓網路公審取代法院的專業調查。",
      "單純把青少年貼上標籤或一味重罰，往往無法解決根本問題，反而可能推向更高的再犯風險。"
    ]
  },
  {
    id: "passerby",
    name: "路人甲",
    avatar: "路",
    avClass: "av-passerby",
    heatDelta: -2,
    guide: "【路人甲視角】你是滑手機看到這則社會新聞與各方留言的一般公民／網友。請先冷靜看完案情與多方聲音，再寫下你真實、負責任的公民觀察，不要盲目跟著帶風向或網路肉搜。",
    quickLines: [
      "剛看新聞標題我也覺得應該重罰，但點進來看完兩邊處境之後，突然覺得法官真的好難當……",
      "大家先別急著肉搜或開罵吧，新聞常常只剪最聳動的十秒，完整卷宗看完再討論比較客觀。",
      "同情處境跟追究責任應該分開看：該給被害人的賠償與公道不能少，但也該思考怎麼避免下一次悲劇。"
    ]
  },
  {
    id: "troll",
    name: "正義魔人",
    avatar: "魔",
    avClass: "av-troll",
    heatDelta: 12,
    guide: "【角色心境】習慣在鍵盤後方用最激烈的字眼宣洩情緒，主張「不用管背景一律重罰」，並喜歡號召網友轉發、出征與肉搜。",
    quickLines: [
      "笑死，每次出事就拿「未滿18歲」當免死金牌！台灣法律太輕了啦，直接全部抓去關才對！#恐龍法官",
      "幫這種人講話的根本都是聖母吧？大家快轉發這篇，把學校跟家裡住址都肉搜出來讓社會教訓他！"
    ]
  }
];

const REACTION_META = {
  likes: { icon: "🤍", activeIcon: "❤️", label: "認同" },
  reposts: { icon: "🔁", activeIcon: "🔁", label: "轉發" },
  anger: { icon: "🔥", activeIcon: "🔥", label: "炎上" }
};

function escapeSimHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getSimRole(id, customRoles) {
  const list = Array.isArray(customRoles) && customRoles.length ? customRoles : SOCIAL_SIM_ROLES;
  return list.find((r) => r.id === id) || list.find((r) => r.id === "passerby") || SOCIAL_SIM_ROLES[3];
}

function formatSimTime(ts, fallbackStr) {
  if (!ts) return fallbackStr || "剛剛";
  try {
    return new Date(ts).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch (_) {
    return fallbackStr || "剛剛";
  }
}

// 針對少年法庭案件自動生成貼合案情的 Threads 初始討論串（背景情境串文）
function buildCaseSocialSeeds(c) {
  const shortCat = c.catName.includes("：") ? c.catName.split("：")[1] : c.catName;
  const agePhrase = c.isAdult ? `剛滿${c.age}歲就犯法` : `才${c.age}歲就敢這樣`;
  const threads = [
    {
      id: `${c.id}-t1`,
      roleId: "troll",
      author: "正義鍵盤俠_007",
      time: "24 分鐘前",
      text: `剛剛看到新聞快氣死！【${c.title}】${agePhrase}，還有人在喊要給機會？${shortCat}就是判太輕才會一直發生啦，支持一律重罰！ #${shortCat} #法律太輕`,
      likes: 284,
      reposts: 92,
      anger: 196,
      isSeed: true
    },
    {
      id: `${c.id}-t2`,
      roleId: "victim",
      author: "被害人親友發聲",
      time: "18 分鐘前",
      text: `${c.victim} 請問網路上喊著「他還小」的人，有想過我們現在每天過得有多痛苦嗎？`,
      likes: 430,
      reposts: 115,
      anger: 88,
      isSeed: true
    },
    {
      id: `${c.id}-t3`,
      roleId: "perpetrator",
      author: "當事人／家屬（匿名）",
      time: "12 分鐘前",
      text: `${c.youth} 我們沒有要逃避責任，只希望社會能看清楚前因後果，不要直接把一個${c.age}歲的孩子宣判社會性死亡。`,
      likes: 119,
      reposts: 27,
      anger: 164,
      isSeed: true
    },
    {
      id: `${c.id}-t4`,
      roleId: "lawyer",
      author: "少年法治觀察律師",
      time: "7 分鐘前",
      text: `本案適用「${c.lawTag}」。${c.officer} 法院必須在「被害人正義」與「防止再犯」之間做專業權衡，不能只靠網路風向判案。`,
      likes: 195,
      reposts: 48,
      anger: 72,
      isSeed: true
    },
    {
      id: `${c.id}-t5`,
      roleId: "passerby",
      author: "吃瓜路人小安",
      time: "3 分鐘前",
      text: `滑完這串留言完全陷入兩難……一邊覺得被害人太無辜，一邊又覺得${c.age}歲的成長背景好複雜，如果我是法官真的不知道怎麼判。`,
      likes: 142,
      reposts: 19,
      anger: 11,
      isSeed: true
    }
  ];

  return { threads };
}

class SocialSimController {
  constructor(instanceName, containerId, storagePrefix) {
    this.instanceName = instanceName;
    this.containerId = containerId;
    this.storagePrefix = storagePrefix;
    this.roleId = "passerby";
    this.roles = SOCIAL_SIM_ROLES;
    this.topicKey = "";
    this.syncTopicId = "";
    this.topicTitle = "";
    this.hashtag = "";
    this.seedThreads = [];
    this.remotePostsMap = {};
    this.remoteReactionsMap = {};
    this.pendingReactions = new Set();
    this.filterClass = "all"; // "all" | "students" | "301".."312"
    this.searchKeyword = "";
    this.unsubscribeSync = null;
    this.unsubscribeStatus = null;
    this.shellRenderedForKey = "";
    this.shellRenderedTeacher = null;
    this.shellRenderedUserKey = "";

    if (window.YouthCourtSync && typeof window.YouthCourtSync.onStatusChange === "function") {
      this.unsubscribeStatus = window.YouthCourtSync.onStatusChange(() => {
        this.renderSyncStatus();
      });
    }
  }

  _isTeacher() {
    return typeof isTeacherUser === "function" && isTeacherUser();
  }

  _effectiveRoleId() {
    // 規則 3：所有學生嚴格鎖定只能扮演路人甲
    return this._isTeacher() ? (this.roleId || "passerby") : "passerby";
  }

  _getCurrentUserKey() {
    const u = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
    if (!u) return "";
    if (typeof getUserSyncKey === "function") return getUserSyncKey(u);
    return `${u.classCode}_${u.seat}_${u.name}`;
  }

  loadTopic({ topicKey, topicTitle, hashtag, seedThreads, roles }) {
    this.topicKey = topicKey;
    this.topicTitle = topicTitle;
    this.hashtag = hashtag || "#法治思辨";
    this.roles = Array.isArray(roles) && roles.length ? roles : SOCIAL_SIM_ROLES;
    this.seedThreads = (seedThreads || []).map((x) => ({
      ...x,
      id: window.YouthCourtSync ? window.YouthCourtSync.safeKey(x.id) : x.id,
      isSeed: true,
      baseLikes: Number(x.likes) || 0,
      baseReposts: Number(x.reposts) || 0,
      baseAnger: Number(x.anger) || 0
    }));
    if (!this._isTeacher()) this.roleId = "passerby";

    const nextSyncId = `${this.storagePrefix}_${topicKey}`;
    if (this.unsubscribeSync) {
      this.unsubscribeSync();
      this.unsubscribeSync = null;
    }
    this.syncTopicId = nextSyncId;
    this.remotePostsMap = {};
    this.remoteReactionsMap = {};
    this.shellRenderedForKey = "";

    this.render();

    if (window.YouthCourtSync && typeof window.YouthCourtSync.subscribeThreads === "function") {
      this.unsubscribeSync = window.YouthCourtSync.subscribeThreads(this.syncTopicId, (payload) => {
        this.remotePostsMap = (payload && payload.posts) || {};
        this.remoteReactionsMap = (payload && payload.reactions) || {};
        this.renderLiveParts();
      });
    }
  }

  // 合併所有即時登入學生留言（依最新排序置頂）＋ 預設新聞脈絡串文，並依每則貼文的唯一使用者回應 map 計算精確數據
  getMergedPosts() {
    const livePosts = Object.values(this.remotePostsMap || {})
      .filter((p) => p && p.id && p.text)
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0))
      .map((p) => ({
        ...p,
        isSeed: false,
        roleId: p.isTeacher ? (p.roleId || "passerby") : "passerby",
        baseLikes: 0,
        baseReposts: 0,
        baseAnger: 0,
        time: formatSimTime(p.createdAt, p.time)
      }));

    const combined = [...livePosts, ...this.seedThreads];
    return combined.map((p) => {
      const rxMap = this.remoteReactionsMap[p.id] || {};
      let rxLikes = 0, rxReposts = 0, rxAnger = 0;
      Object.values(rxMap).forEach((entry) => {
        if (!entry || !entry.type) return;
        if (entry.type === "likes") rxLikes++;
        else if (entry.type === "reposts") rxReposts++;
        else if (entry.type === "anger") rxAnger++;
      });
      return {
        ...p,
        likes: (p.baseLikes || 0) + rxLikes,
        reposts: (p.baseReposts || 0) + rxReposts,
        anger: (p.baseAnger || 0) + rxAnger,
        reactionUsersCount: Object.keys(rxMap).length,
        reactionsMap: rxMap
      };
    });
  }

  setRole(id) {
    if (!this._isTeacher()) {
      this.roleId = "passerby";
      if (typeof showToast === "function") {
        showToast("所有學生統一扮演「路人甲」視角參與討論！");
      }
      return;
    }
    this.roleId = id;
    this.shellRenderedForKey = "";
    this.render();
  }

  setFilterClass(val) {
    this.filterClass = val || "all";
    this.renderLiveParts();
  }

  setSearchKeyword(val) {
    this.searchKeyword = String(val || "").trim();
    this.renderLiveParts();
  }

  manualRefresh() {
    if (window.YouthCourtSync && typeof window.YouthCourtSync.refreshAllSubscriptions === "function") {
      window.YouthCourtSync.refreshAllSubscriptions(true);
      if (typeof showToast === "function") showToast("已即時同步最新 Threads 留言與互動！");
    }
  }

  async react(postId, field) {
    const user = typeof requireVerifiedUser === "function"
      ? requireVerifiedUser("對串文進行認同／轉發／炎上")
      : (typeof getEffectiveUser === "function" ? getEffectiveUser() : null);
    if (!user) return;
    if (!REACTION_META[field]) return;

    const pKey = window.YouthCourtSync ? window.YouthCourtSync.safeKey(postId) : postId;
    const uKey = this._getCurrentUserKey();
    if (!uKey) return;

    const existing = this.remoteReactionsMap[pKey] && this.remoteReactionsMap[pKey][uKey];
    if (existing) {
      const prevLabel = (REACTION_META[existing.type] && REACTION_META[existing.type].label) || existing.type;
      if (typeof showToast === "function") {
        showToast(`您已對這則串文回應過「${prevLabel}」，每則內容每人限三選一回應一次！`);
      }
      return;
    }

    if (this.pendingReactions.has(pKey)) return;
    this.pendingReactions.add(pKey);
    try {
      if (window.YouthCourtSync && typeof window.YouthCourtSync.reactThreadOnce === "function") {
        const res = await window.YouthCourtSync.reactThreadOnce(this.syncTopicId, pKey, uKey, {
          type: field,
          byName: user.name,
          classCode: user.classCode,
          seat: user.seat
        });
        if (!res.ok) {
          const prevType = res.existing && res.existing.type;
          const prevLabel = (REACTION_META[prevType] && REACTION_META[prevType].label) || "回應";
          if (typeof showToast === "function") {
            showToast(res.existing
              ? `您已對這則串文回應過「${prevLabel}」，每則內容每人限三選一回應一次！`
              : "此則串文您已回應過或暫時無法送出，已自動更新最新狀態。");
          }
          return;
        }
        if (typeof showToast === "function") {
          showToast(`已送出「${REACTION_META[field].label}」（本則串文已鎖定，每人限回應一次）`);
        }
      }
    } finally {
      this.pendingReactions.delete(pKey);
    }
  }

  fillQuickLine(idx) {
    const r = getSimRole(this._effectiveRoleId(), this.roles);
    const input = document.getElementById(`${this.containerId}_input`);
    if (input && r.quickLines[idx]) {
      input.value = r.quickLines[idx];
      input.focus();
    }
  }

  openFullPage() {
    const payload = {
      storagePrefix: this.storagePrefix,
      topicKey: this.topicKey,
      topicTitle: this.topicTitle,
      hashtag: this.hashtag,
      roleId: this._effectiveRoleId(),
      seedThreads: this.seedThreads,
      roles: this.roles
    };
    localStorage.setItem("social_full_payload_v1", JSON.stringify(payload));
    window.open(`social-full.html?topic=${encodeURIComponent(this.topicKey)}`, "_blank", "noopener");
  }

  async submit(e) {
    e.preventDefault();
    const student = typeof requireVerifiedUser === "function"
      ? requireVerifiedUser("在 Threads 發言討論")
      : (typeof getEffectiveUser === "function" ? getEffectiveUser() : null);
    if (!student) return;

    const input = document.getElementById(`${this.containerId}_input`);
    if (!input) return;
    const text = input.value.trim().slice(0, 350);
    if (!text) return;

    // 規則 3：學生強制鎖定扮演「路人甲」
    const roleId = student.isTeacher ? (this.roleId || "passerby") : "passerby";
    const role = getSimRole(roleId, this.roles);
    const uKey = this._getCurrentUserKey();
    const displayName = student.isTeacher
      ? `指導老師（飾 ${role.name}）`
      : `${student.classCode} ${student.seat}號 ${student.name}`;

    const postId = `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const postObj = {
      id: postId,
      roleId,
      author: displayName,
      authorKey: uKey,
      classCode: student.isTeacher ? "師" : String(student.classCode || ""),
      seat: student.isTeacher ? "0" : String(student.seat || ""),
      name: student.name || "",
      gender: student.gender || "",
      group: student.group || "",
      isTeacher: Boolean(student.isTeacher),
      text,
      createdAt: Date.now()
    };

    input.value = "";
    try {
      if (window.YouthCourtSync && typeof window.YouthCourtSync.postThread === "function") {
        await window.YouthCourtSync.postThread(this.syncTopicId, postObj);
      }
      if (typeof showToast === "function") {
        showToast(`已以「${role.name}」身分即時發佈至 Threads！`);
      }
    } catch (err) {
      input.value = text;
      if (typeof showToast === "function") {
        showToast(`發佈失敗，請檢查網路連線：${err.message}`);
      }
    }
  }

  async reset() {
    if (!this._isTeacher()) {
      if (typeof showToast === "function") showToast("僅教師模式可重置討論串！");
      return;
    }
    if (!confirm("確定要將這個主題的 Threads 即時討論串（含所有學生留言與互動回應）全部重置回預設狀態嗎？所有連線平板將同步清空！")) return;
    try {
      if (window.YouthCourtSync && typeof window.YouthCourtSync.resetThreads === "function") {
        await window.YouthCourtSync.resetThreads(this.syncTopicId);
      }
      if (typeof showToast === "function") showToast("已同步重置全校平板的 Threads 討論串！");
    } catch (err) {
      if (typeof showToast === "function") showToast(`重置失敗：${err.message}`);
    }
  }

  exportDocs() {
    if (!this._isTeacher()) {
      if (typeof showToast === "function") showToast("僅教師模式可匯出 Google Docs！");
      return;
    }
    const posts = this.getMergedPosts();
    const studentPosts = posts.filter((p) => !p.isSeed);
    const heat = this.computeHeat(posts);
    const nowStr = new Date().toLocaleString("zh-TW");
    const rowsHtml = posts.map((p, idx) => {
      const r = getSimRole(p.roleId, this.roles);
      const srcTag = p.isSeed ? "系統情境" : (p.isTeacher ? "教師示範" : `${p.classCode || ""} 學生`);
      return `<tr>
        <td>${idx + 1}</td>
        <td>${escapeSimHtml(srcTag)}</td>
        <td>${escapeSimHtml(r.name)}</td>
        <td><strong>${escapeSimHtml(p.author)}</strong></td>
        <td>${escapeSimHtml(p.time)}</td>
        <td>${escapeSimHtml(p.text)}</td>
        <td>🤍${p.likes} / 🔁${p.reposts} / 🔥${p.anger}</td>
      </tr>`;
    }).join("");
    const bodyHtml = `
      <h1>長億高中國中部｜Threads 社群輿論模擬紀錄</h1>
      <div class="meta">
        <div><strong>討論主題：</strong>${escapeSimHtml(this.topicTitle)}</div>
        <div><strong>標籤：</strong>${escapeSimHtml(this.hashtag)} ｜ <strong>輿論熱度：</strong>${heat}°</div>
        <div><strong>匯出時間：</strong>${nowStr} ｜ <strong>學生實名串文：</strong>${studentPosts.length} 則（總計 ${posts.length} 則）</div>
      </div>
      <h2>Threads 串文完整紀錄（依最新留言排序）</h2>
      <table>
        <tr>
          <th style="width:5%;">#</th>
          <th style="width:10%;">來源</th>
          <th style="width:12%;">角色</th>
          <th style="width:16%;">顯示身分</th>
          <th style="width:10%;">時間</th>
          <th style="width:33%;">串文內容</th>
          <th style="width:14%;">互動數據</th>
        </tr>
        ${rowsHtml}
      </table>
    `;
    const safeKey = String(this.topicKey || "topic").replace(/[^a-zA-Z0-9_-]/g, "_");
    if (typeof cyhsExportGoogleDocs === "function") {
      cyhsExportGoogleDocs(`長億國中_Threads輿論紀錄_${safeKey}.doc`, `Threads輿論_${this.topicTitle}`, bodyHtml);
    }
    if (typeof showToast === "function") showToast("已下載 Threads Google Docs／Word 檔（.doc），上傳雲端硬碟即可用 Google 文件開啟！");
  }

  copyForDocs() {
    if (!this._isTeacher()) {
      if (typeof showToast === "function") showToast("僅教師模式可匯出！");
      return;
    }
    const posts = this.getMergedPosts();
    const studentPosts = posts.filter((p) => !p.isSeed);
    const heat = this.computeHeat(posts);
    let txt = `【長億高中國中部｜Threads 社群輿論模擬紀錄】\n`;
    txt += `主題：${this.topicTitle}\n標籤：${this.hashtag}｜目前輿論熱度：${heat}°｜學生留言 ${studentPosts.length} 則（總計 ${posts.length} 則）\n`;
    txt += `====================================================\n\n`;
    posts.forEach((p, i) => {
      const r = getSimRole(p.roleId, this.roles);
      txt += `${i + 1}. [${r.name}] ${p.author}（${p.time}）\n   ${p.text}\n   (認同 ${p.likes}｜轉發 ${p.reposts}｜炎上 ${p.anger})\n\n`;
    });
    navigator.clipboard.writeText(txt).then(() => {
      if (typeof showToast === "function") showToast("已複製 Threads 紀錄，可直接貼至 Google Docs！");
    });
  }

  _buildSheetsData() {
    const posts = this.getMergedPosts();
    const heat = this.computeHeat(posts);
    const headers = ["討論主題", "序號", "來源", "班級", "座號", "扮演角色", "顯示身分", "時間", "串文內容", "認同數", "轉發數", "炎上數", "輿論熱度"];
    const rows = posts.map((p, idx) => [
      this.topicTitle,
      idx + 1,
      p.isSeed ? "系統情境" : (p.isTeacher ? "教師" : "學生"),
      p.isSeed ? "-" : (p.classCode || ""),
      p.isSeed ? "-" : (p.seat || ""),
      getSimRole(p.roleId, this.roles).name,
      p.author,
      p.time,
      p.text,
      p.likes,
      p.reposts,
      p.anger,
      `${heat}°`
    ]);
    return { headers, rows };
  }

  exportSheetsCsv() {
    if (!this._isTeacher()) {
      if (typeof showToast === "function") showToast("僅教師模式可匯出 Google Sheets！");
      return;
    }
    const { headers, rows } = this._buildSheetsData();
    const safeKey = String(this.topicKey || "topic").replace(/[^a-zA-Z0-9_-]/g, "_");
    if (typeof cyhsExportGoogleSheetsCsv === "function") {
      cyhsExportGoogleSheetsCsv(`長億國中_Threads輿論統計_${safeKey}.csv`, headers, rows);
    }
    if (typeof showToast === "function") showToast("已下載 Google Sheets 試算表檔（.csv），可直接匯入 Google 試算表！");
  }

  copyForSheetsTsv() {
    if (!this._isTeacher()) {
      if (typeof showToast === "function") showToast("僅教師模式可複製表格！");
      return;
    }
    const { headers, rows } = this._buildSheetsData();
    if (typeof cyhsCopyGoogleSheetsTsv === "function") {
      cyhsCopyGoogleSheetsTsv(headers, rows).then(() => {
        if (typeof showToast === "function") showToast("已複製表格（TSV），直接到 Google Sheets 貼上即可自動分欄！");
      });
    }
  }

  computeHeat(postsList) {
    const posts = postsList || this.getMergedPosts();
    let score = 54;
    let totalLikes = 0, totalAnger = 0, totalReposts = 0;
    posts.forEach((p) => {
      if (p.isSeed) score += getSimRole(p.roleId, this.roles).heatDelta * 0.45;
      else score += getSimRole(p.roleId, this.roles).heatDelta * 0.25;
      totalLikes += p.likes;
      totalReposts += p.reposts;
      totalAnger += p.anger;
    });
    const totalRx = totalLikes + totalReposts + totalAnger;
    if (totalRx > 0) {
      const angerRatio = (totalAnger + totalReposts * 0.35) / totalRx;
      score += (angerRatio - 0.32) * 45;
    }
    return Math.max(10, Math.min(96, Math.round(score)));
  }

  renderSyncStatus() {
    const el = document.getElementById(`${this.containerId}_syncBar`);
    if (!el || !window.YouthCourtSync) return;
    const st = window.YouthCourtSync.getStatus();
    const timeStr = st.lastSyncAt ? formatSimTime(st.lastSyncAt, "") : "--:--:--";
    const isTeacher = this._isTeacher();
    const studentOnlineCount = (st.onlineUsers || []).filter((u) => !u.isTeacher).length;
    const modeTag = st.transport === "ws" ? "Cloudflare 即時推播中" : "Cloudflare 雲端同步中";

    if (st.isCloud && st.connected) {
      el.innerHTML = `
        <span class="sync-pill sync-live"><span class="sync-dot"></span>${modeTag}（線上學生 ${studentOnlineCount} 人）</span>
        <span class="sync-time">更新於 ${timeStr}</span>
        <button type="button" class="btn btn-sm" style="padding:3px 9px;font-size:0.74rem;" onclick="window.${this.instanceName}.manualRefresh()">↻ 立即同步</button>
      `;
    } else if (st.isCloud && !st.connected) {
      el.innerHTML = `
        <span class="sync-pill sync-warn"><span class="sync-dot"></span>Cloudflare 連線重試中（${escapeSimHtml(st.lastError || "請稍候")}）</span>
        <button type="button" class="btn btn-sm" style="padding:3px 9px;font-size:0.74rem;" onclick="window.${this.instanceName}.manualRefresh()">↻ 重試</button>
        ${isTeacher ? `<button type="button" class="btn btn-sm btn-primary" style="padding:3px 9px;font-size:0.74rem;" onclick="YouthCourtSync.openCloudSyncModal()">⚙️ 檢查設定</button>` : ""}
      `;
    } else {
      el.innerHTML = `
        <span class="sync-pill sync-local"><span class="sync-dot"></span>本機模式（尚未設定 Cloudflare Worker 網址）</span>
        ${isTeacher ? `<button type="button" class="btn btn-sm btn-primary" style="padding:3px 9px;font-size:0.74rem;" onclick="YouthCourtSync.openCloudSyncModal()">☁️ 設定 Cloudflare 即時同步</button>` : ""}
      `;
    }
  }

  // 僅更新動態區塊（貼文串、溫度計、人數統計、同步燈號），絕對不干擾正在輸入文字的 <input>！
  renderLiveParts() {
    const feedEl = document.getElementById(`${this.containerId}_feedList`);
    const countEl = document.getElementById(`${this.containerId}_postCount`);
    const heatEl = document.getElementById(`${this.containerId}_heatBox`);
    const classSel = document.getElementById(`${this.containerId}_classFilter`);
    if (!feedEl) {
      this.render();
      return;
    }

    this.renderSyncStatus();

    const inst = this.instanceName;
    const allPosts = this.getMergedPosts();
    const studentPosts = allPosts.filter((p) => !p.isSeed);
    const myUserKey = this._getCurrentUserKey();

    // 動態補充已發言班級選項（保留使用者目前選擇）
    if (classSel) {
      const countsByClass = {};
      studentPosts.forEach((p) => {
        if (p.classCode && p.classCode !== "師") {
          countsByClass[p.classCode] = (countsByClass[p.classCode] || 0) + 1;
        }
      });
      const classCodes = Object.keys(countsByClass).sort();
      const opts = [
        `<option value="all">全部串文（含新聞脈絡 ${allPosts.length} 則）</option>`,
        `<option value="students">僅看登入同學發言（${studentPosts.length} 則）</option>`,
        ...classCodes.map((cc) => `<option value="${escapeSimHtml(cc)}">${escapeSimHtml(cc)} 班留言（${countsByClass[cc]} 則）</option>`)
      ].join("");
      if (classSel.innerHTML !== opts) {
        const prev = this.filterClass;
        classSel.innerHTML = opts;
        classSel.value = prev;
        if (!classSel.value) {
          this.filterClass = "all";
          classSel.value = "all";
        }
      }
    }

    const q = this.searchKeyword.toLowerCase();
    const visiblePosts = allPosts.filter((p) => {
      if (this.filterClass === "students" && p.isSeed) return false;
      if (this.filterClass !== "all" && this.filterClass !== "students") {
        if (p.isSeed || String(p.classCode) !== this.filterClass) return false;
      }
      if (!q) return true;
      return (
        String(p.author || "").toLowerCase().includes(q) ||
        String(p.text || "").toLowerCase().includes(q) ||
        String(p.classCode || "").toLowerCase().includes(q)
      );
    });

    if (countEl) {
      countEl.textContent = `同學即時留言 ${studentPosts.length} 則 ｜ 顯示 ${visiblePosts.length} / ${allPosts.length} 則`;
    }

    if (heatEl) {
      const heat = this.computeHeat(allPosts);
      const heatTitle = heat >= 72
        ? `🔥 高度炎上公審（輿論熱度 ${heat}°）`
        : (heat >= 45 ? `⚡ 立場激烈拉鋸（輿論熱度 ${heat}°）` : `🌿 趨向理性對話（輿論熱度 ${heat}°）`);
      heatEl.innerHTML = `
        <div class="section-label">Threads 輿論即時溫度計</div>
        <div style="font-family:var(--font-serif);font-size:1.05rem;font-weight:700;">${heatTitle}</div>
        <div class="heat-meter-track">
          <div class="heat-needle" style="left:${heat}%;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:0.74rem;color:var(--ink-muted);">
          <span>🟢 理性對話</span>
          <span>🟡 分歧拉鋸</span>
          <span>🔴 網路公審炎上</span>
        </div>
      `;
    }

    if (!visiblePosts.length) {
      feedEl.innerHTML = `<div class="empty-state" style="padding:28px 16px;">目前篩選條件下尚無串文，成為第一位以「路人甲」視角發聲的同學吧！</div>`;
      return;
    }

    feedEl.innerHTML = visiblePosts.map((p) => {
      const r = getSimRole(p.roleId, this.roles);
      const myReaction = myUserKey && p.reactionsMap ? p.reactionsMap[myUserKey] : null;
      const locked = Boolean(myReaction);
      const isMine = Boolean(myUserKey && p.authorKey === myUserKey);

      const renderActBtn = (field, count) => {
        const meta = REACTION_META[field];
        const isChosen = myReaction && myReaction.type === field;
        const cls = isChosen
          ? "thread-act-btn reacted-chosen"
          : (locked ? "thread-act-btn reacted-locked" : "thread-act-btn");
        const icon = isChosen ? meta.activeIcon : meta.icon;
        const label = isChosen ? `已${meta.label}` : meta.label;
        const safeId = escapeSimHtml(p.id).replace(/'/g, "");
        return `<button type="button" class="${cls}" ${locked ? "disabled aria-disabled=\"true\"" : `onclick="window.${inst}.react('${safeId}', '${field}')"`} title="${locked ? "每則串文每人限三選一回應一次" : `點選${meta.label}（每則內容限三選一回應一次）`}">${icon} ${label} ${count}</button>`;
      };

      const sourceBadge = p.isSeed
        ? `<span class="thread-src-badge src-seed">預設情境</span>`
        : (p.isTeacher
          ? `<span class="thread-src-badge src-teacher">指導老師</span>`
          : `<span class="thread-src-badge ${p.gender === "男" ? "src-boy" : "src-girl"}">${isMine ? "我的留言" : "同學即時"}</span>`);

      return `
        <div class="threads-post ${!p.isSeed ? "threads-post-live" : ""} ${isMine ? "threads-post-mine" : ""}">
          <div class="thread-avatar ${r.avClass}">${r.avatar}</div>
          <div style="min-width:0;">
            <div class="thread-head">
              <span class="thread-author">${escapeSimHtml(p.author)}</span>
              <span class="thread-role-tag">${r.name}</span>
              ${sourceBadge}
              <span class="thread-time">${escapeSimHtml(p.time)}</span>
            </div>
            <div class="thread-body">${escapeSimHtml(p.text)}</div>
            <div class="thread-actions">
              ${renderActBtn("likes", p.likes)}
              ${renderActBtn("reposts", p.reposts)}
              ${renderActBtn("anger", p.anger)}
              ${locked ? `<span class="thread-rx-done-tag">✓ 已回應（每人限一次）</span>` : ""}
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  render() {
    const mount = document.getElementById(this.containerId);
    if (!mount) return;

    const isTeacher = this._isTeacher();
    const myUserKey = this._getCurrentUserKey();
    if (!isTeacher) this.roleId = "passerby";

    // 若外殼已對同主題、同身分繪製過，僅刷新即時資料避免打斷學生打字
    if (
      this.shellRenderedForKey === this.syncTopicId &&
      this.shellRenderedTeacher === isTeacher &&
      this.shellRenderedUserKey === myUserKey &&
      document.getElementById(`${this.containerId}_feedList`)
    ) {
      this.renderLiveParts();
      return;
    }

    this.shellRenderedForKey = this.syncTopicId;
    this.shellRenderedTeacher = isTeacher;
    this.shellRenderedUserKey = myUserKey;

    const inst = this.instanceName;
    const roleId = this._effectiveRoleId();
    const role = getSimRole(roleId, this.roles);
    const curUser = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
    const curNameText = curUser
      ? (curUser.isTeacher ? `指導老師（飾 ${role.name}）` : `${curUser.classCode} ${curUser.seat}號 ${curUser.name}・扮演「路人甲」`)
      : "尚未報到驗證";

    const fullPageBtn = this.isFullPage
      ? ""
      : `<button type="button" class="btn btn-sm btn-primary" onclick="window.${inst}.openFullPage()" title="在新分頁開啟全版 Threads 輿論討論區">↗ 新開全版討論區</button>`;

    const roleAreaHtml = isTeacher
      ? `
        <div class="role-locked-banner teacher-mode">
          <span>🔐 <strong>學生端已鎖定僅能扮演「路人甲」</strong>；以下為教師演示專用角色切換：</span>
        </div>
        <div class="role-selector-bar">
          ${this.roles.map((r) => `
            <button type="button" class="role-pill-btn ${roleId === r.id ? "active" : ""}" onclick="window.${inst}.setRole('${r.id}')">
              教師演示：${r.name}
            </button>
          `).join("")}
        </div>
      `
      : `
        <div class="role-locked-banner">
          <span class="role-locked-pill">👤 固定角色：路人甲</span>
          <span>每位同學統一扮演<strong>「路人甲」</strong>（一般公民旁觀視角）實名留言；對自己與其他同學的每則串文，「認同／轉發／炎上」限三選一回應一次。</span>
        </div>
      `;

    const teacherBoxHtml = isTeacher ? `
      <div style="border-top:1px dashed var(--border-strong);padding-top:12px;margin-top:4px;display:flex;flex-direction:column;gap:6px;">
        <div style="font-size:0.76rem;font-weight:800;color:var(--brass);">🔐 教師專用管理與輸出</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          <button type="button" class="btn btn-sm btn-primary" onclick="window.${inst}.exportDocs()">📝 匯出 Docs</button>
          <button type="button" class="btn btn-sm" onclick="window.${inst}.copyForDocs()">📋 複製貼 Docs</button>
          <button type="button" class="btn btn-sm btn-sage" onclick="window.${inst}.exportSheetsCsv()">📊 匯出 Sheets</button>
          <button type="button" class="btn btn-sm" onclick="window.${inst}.copyForSheetsTsv()">📋 複製貼 Sheets</button>
        </div>
        <button type="button" class="btn btn-sm" style="width:100%;" onclick="YouthCourtSync.openCloudSyncModal()">☁️ 雲端同步資料庫設定</button>
        <button type="button" class="btn btn-sm btn-danger" style="width:100%;" onclick="window.${inst}.reset()">🔐 教師管理：重置本題討論串</button>
      </div>
    ` : "";

    mount.innerHTML = `
      <div class="summary-header" style="border-bottom:none;padding-bottom:8px;margin-bottom:8px;">
        <div>
          <h2 style="font-family:var(--font-serif);font-size:1.28rem;">💬 Threads 社群輿論即時模擬現場（路人甲公民視角）</h2>
          <p style="font-size:0.85rem;color:var(--ink-muted);">目前討論主題：<strong>${escapeSimHtml(this.topicTitle)}</strong>｜所有登入學生留言即時更新，每則串文限三選一回應一次</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          ${fullPageBtn}
        </div>
      </div>

      <div class="sync-status-bar" id="${this.containerId}_syncBar"></div>

      ${roleAreaHtml}

      <div class="social-sim-layout" style="margin-bottom:0;">
        <div class="threads-shell">
          <div class="platform-topbar">
            <strong>🌀 Threads 公開串文｜${escapeSimHtml(this.hashtag)}</strong>
            <span id="${this.containerId}_postCount" style="font-size:0.78rem;color:var(--ink-muted);">載入中...</span>
          </div>

          <form class="composer-box" onsubmit="window.${inst}.submit(event)">
            <div style="font-size:0.78rem;color:var(--ink-muted);display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
              <span>發言身分：<strong>${escapeSimHtml(curNameText)}</strong></span>
              <span>送出後所有在線同學與老師白板將即時看到</span>
            </div>
            <div class="composer-row">
              <input type="text" id="${this.containerId}_input" class="composer-input" maxlength="350" placeholder="以「路人甲」視角寫下你的真實想法與觀察（限 350 字）..." required />
              <button type="submit" class="btn btn-primary">即時發佈</button>
            </div>
          </form>

          <div class="threads-filter-bar">
            <select id="${this.containerId}_classFilter" class="threads-filter-select" onchange="window.${inst}.setFilterClass(this.value)" aria-label="依班級篩選串文">
              <option value="all">全部串文</option>
              <option value="students">僅看登入同學發言</option>
            </select>
            <input type="search" class="threads-filter-search" placeholder="搜尋同學姓名、班級或留言關鍵字..." value="${escapeSimHtml(this.searchKeyword)}" oninput="window.${inst}.setSearchKeyword(this.value)" />
          </div>

          <div id="${this.containerId}_feedList" class="threads-feed-scroll"></div>
        </div>

        <aside class="heat-panel">
          <div id="${this.containerId}_heatBox" style="margin-bottom:14px;"></div>

          <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px 14px;margin-bottom:14px;font-size:0.83rem;line-height:1.65;">
            <div style="font-weight:800;margin-bottom:4px;color:var(--brass);">目前角色：${role.name}</div>
            <div>${role.guide}</div>
          </div>

          <div style="font-size:0.78rem;font-weight:700;color:var(--ink-muted);margin-bottom:6px;">點選下方靈感句，快速代入「${role.name}」發言：</div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">
            ${role.quickLines.map((line, i) => `
              <button type="button" class="prompt-chip" style="text-align:left;padding:7px 10px;line-height:1.45;" onclick="window.${inst}.fillQuickLine(${i})">
                「${escapeSimHtml(line)}」
              </button>
            `).join("")}
          </div>

          ${teacherBoxHtml}
        </aside>
      </div>
    `;

    this.renderLiveParts();
  }
}
