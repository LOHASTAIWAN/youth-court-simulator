/* ==========================================================================
   共用互動模組：5 大角色扮演 × Threads 班級專屬即時輿論模擬器 (v7.0)
   - 移除 LINE 討論，全網專注保留 🌀 Threads 公開串文模擬
   - 嚴格班級隔離：僅顯示自己班級（101–111、301–312）同學的發言紀錄
   - 全網統一規範：每案每人限發 2 則留言（皆可隨時修改更新，禁止刪除或清除）
   - 教師管理者模式：可直接展開檢視每位學生的「未修改原稿＋歷次修改紀錄」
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
      "我真的知道錯了，也願意承擔責任並接受長期輔導與矯正，拜託大家不要連我家人也一起肉搜攻擊……",
      "事發後我們全家每天都在自責與道歉，能不能給還沒成年的孩子一個改過自新的機會？"
    ]
  },
  {
    id: "victim",
    name: "被害人家屬",
    avatar: "被",
    avClass: "av-victim",
    heatDelta: 6,
    guide: "【角色心境】承受真實的財產損失、身體傷害或失去摯愛的創傷。看著網路上討論「要給少年機會」，內心最在意的是：那我們的公道與傷痛誰來還？",
    quickLines: [
      "大家只看到他年紀小、需要教化，那我們無辜受害的傷痛與逝去的生命，難道就只能默默承受嗎？",
      "如果沒有負起應有的代價，只靠輕判、早早假釋跟口頭道歉，我們家屬根本無法安心過日子。"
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
    guide: "【角色心境】滑手機看到新聞的一般網友。原本覺得很誇張，但看完各方說法與判決理由後發現案情比新聞標題複雜許多，開始深入思考制度問題。",
    quickLines: [
      "剛看新聞標題我也覺得應該重罰，但點進來看完法條、假釋門檻跟兩邊處境之後，發現制度漏洞比想像中複雜……",
      "大家先別急著肉搜或開罵吧，與其單純發洩情緒，更應該討論怎麼補齊校園安全網跟修法。"
    ]
  },
  {
    id: "troll",
    name: "正義魔人",
    avatar: "魔",
    avClass: "av-troll",
    heatDelta: 12,
    guide: "【角色心境】習慣在鍵盤後方用最激烈的字眼宣洩情緒，主張「不用管背景一律重罰」，並喜歡號召網友出征、肉搜與轉發。",
    quickLines: [
      "笑死，每次出事就拿「未滿18歲」當免死金牌！台灣法律太輕了啦，直接全部抓去關到老才對！#恐龍法官",
      "幫這種人講話的根本都是聖母吧？大家快轉發這篇，把個資跟住址都肉搜出來讓社會教訓他！"
    ]
  }
];

function escapeSimHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getSimRole(id) {
  return SOCIAL_SIM_ROLES.find((r) => r.id === id) || SOCIAL_SIM_ROLES[3];
}

function buildCaseSocialSeeds(c) {
  if (c && c.id === "0-1") {
    return {
      threads: [
        {
          id: "0-1-seed-t1", isSeed: true, roleId: "troll", author: "情境引導｜憤怒鍵盤俠", time: "新聞熱議",
          text: "在校園連刺同學10刀害命，一審只判9年8年、二審改判12年11年，結果少事法第81條關1/3就能假釋？最快4年多就出來！這根本鼓勵幫派找國中生動手吧！#少事法修法",
          likes: 342, reposts: 118, anger: 275
        },
        {
          id: "0-1-seed-t2", isSeed: true, roleId: "victim", author: "情境引導｜被害家屬心聲", time: "新聞熱議",
          text: "孩子只是提醒愛惜公物就在教室外沒了命。刑事排除國民法官、民事判賠1,782萬卻說沒財產只拿得到債權憑證，大家一直談修復與教化，誰來修復我們破碎的家？",
          likes: 528, reposts: 194, anger: 89
        },
        {
          id: "0-1-seed-t3", isSeed: true, roleId: "lawyer", author: "情境引導｜少年司法學者", time: "新聞熱議",
          text: "依《刑法》第63條與國際兒童權利公約精神，未滿18歲不得判死刑或無期徒刑。本案真正的結構破口在於「離開少觀所返校後的輔導斷鏈」與校園安全機制，而非把所有少年視為無可救藥。",
          likes: 164, reposts: 47, anger: 112
        },
        {
          id: "0-1-seed-t4", isSeed: true, roleId: "passerby", author: "情境引導｜路過的國中生", time: "新聞熱議",
          text: "網路上很多人想肉搜加害者照片，但衛福部跟法院提醒會違反《兒少權法》第69條與《少事法》第83條被罰最高15萬元……一邊是校園安全恐懼，一邊是保護兒少隱私，到底界線該劃在哪裡？",
          likes: 205, reposts: 61, anger: 23
        }
      ]
    };
  }

  const shortCat = c.catName.includes("：") ? c.catName.split("：")[1] : c.catName;
  const agePhrase = c.isAdult ? `剛滿${c.age}歲就犯法` : `才${c.age}歲就敢這樣`;
  return {
    threads: [
      {
        id: `${c.id}-seed-t1`, isSeed: true, roleId: "troll", author: "情境引導｜正義鍵盤俠", time: "新聞熱議",
        text: `剛看到新聞快氣死！【${c.title}】${agePhrase}，還有人喊要給機會？${shortCat}就是判太輕才會一直發生啦，支持一律重罰！ #${shortCat}`,
        likes: 128, reposts: 42, anger: 96
      },
      {
        id: `${c.id}-seed-t2`, isSeed: true, roleId: "victim", author: "情境引導｜被害方親友", time: "新聞熱議",
        text: `${c.victim} 請問網路上喊著「他還小」的人，有想過我們每天過得有多痛苦嗎？`,
        likes: 215, reposts: 58, anger: 44
      },
      {
        id: `${c.id}-seed-t3`, isSeed: true, roleId: "lawyer", author: "情境引導｜少年法治律師", time: "新聞熱議",
        text: `本案適用「${c.lawTag}」。${c.officer} 法院必須在被害人正義與防止再犯之間做專業權衡，不能只靠網路風向判案。`,
        likes: 98, reposts: 26, anger: 31
      }
    ]
  };
}

class SocialSimController {
  constructor(instanceName, containerId) {
    this.instanceName = instanceName;
    this.containerId = containerId;
    this.platform = "threads";
    this.roleId = "passerby";
    this.topicKey = "0-1";
    this.topicTitle = "";
    this.hashtag = "";
    this.seedThreads = [];
    this.isFullPage = false;
    this.draftText = "";
    this.activeSlot = 1; // 1..4（每人每案最多可扮演 4 個角色留言）
    this.loadedExistingForKey = "";
    this.isComposing = false;
    this.sortBy = "latest"; // "latest" | "total" | "likes" | "reposts" | "anger"
    this.roleFilter = "all"; // "all" | "perpetrator" | "victim" | "lawyer" | "passerby" | "troll"
    this._shellKey = "";
    this._liveTimer = null;
  }

  loadTopic({ topicKey, topicTitle, hashtag, seedThreads }) {
    this.topicKey = topicKey;
    this.topicTitle = topicTitle;
    this.hashtag = hashtag || "#法治思辨";
    this.seedThreads = seedThreads || [];
    this.roleFilter = "all";
    this.loadedExistingForKey = "";
    this._shellKey = "";
    this.syncComposerSlot(false);
    this.render(true);
  }

  getClassCode() {
    return typeof getActiveClassCode === "function" ? getActiveClassCode() : "301";
  }

  getMyPosts() {
    const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
    if (!user || typeof getStudentPosts !== "function") return [];
    return getStudentPosts(this.getClassCode(), this.topicKey, "threads", user.studentId);
  }

  getMyPostForSlot(slot) {
    const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
    if (!user || typeof getStudentPostBySlot !== "function") return null;
    return getStudentPostBySlot(this.getClassCode(), this.topicKey, "threads", user.studentId, slot);
  }

  getMaxSlots() {
    return typeof MAX_POSTS_PER_CASE === "number" ? MAX_POSTS_PER_CASE : 4;
  }

  findNextFreeSlot() {
    const maxSlots = this.getMaxSlots();
    for (let s = 1; s <= maxSlots; s++) {
      if (!this.getMyPostForSlot(s)) return s;
    }
    return 0;
  }

  syncComposerSlot(forceReload) {
    const keySig = `${this.getClassCode()}|${this.topicKey}|threads`;
    if (!forceReload && this.loadedExistingForKey === keySig) return;
    this.loadedExistingForKey = keySig;
    const maxSlots = this.getMaxSlots();
    const freeSlot = this.findNextFreeSlot();
    if (freeSlot) {
      this.activeSlot = freeSlot;
      this.draftText = "";
      // 若目前角色已使用過，自動挑一個尚未扮演的角色方便直接發言
      const usedRoles = new Set(this.getMyPosts().map((p) => p.roleId));
      if (usedRoles.has(this.roleId)) {
        const nextUnused = SOCIAL_SIM_ROLES.find((r) => !usedRoles.has(r.id));
        if (nextUnused) this.roleId = nextUnused.id;
      }
    } else {
      const last = this.getMyPostForSlot(maxSlots) || this.getMyPostForSlot(1);
      this.activeSlot = last ? last.slot : maxSlots;
      this.draftText = last ? last.text : "";
      if (last && last.roleId) this.roleId = last.roleId;
    }
  }

  selectSlot(slot, focusInput = true) {
    const maxSlots = this.getMaxSlots();
    const s = Math.min(maxSlots, Math.max(1, Number(slot) || 1));
    this.activeSlot = s;
    const existing = this.getMyPostForSlot(s);
    if (existing) {
      this.draftText = existing.text;
      this.roleId = existing.roleId || this.roleId;
    } else {
      this.draftText = "";
      const usedRoles = new Set(this.getMyPosts().map((p) => p.roleId));
      if (usedRoles.has(this.roleId)) {
        const nextUnused = SOCIAL_SIM_ROLES.find((r) => !usedRoles.has(r.id));
        if (nextUnused) this.roleId = nextUnused.id;
      }
    }
    this.loadedExistingForKey = `${this.getClassCode()}|${this.topicKey}|threads`;
    this.render(true);
    if (focusInput) {
      const input = document.getElementById(`${this.containerId}_input`);
      if (input) {
        input.scrollIntoView({ behavior: "smooth", block: "center" });
        input.focus();
      }
    }
  }

  setRole(id) {
    this.roleId = id;
    const myPosts = this.getMyPosts();
    const sameRolePost = myPosts.find((p) => p.roleId === id);
    if (sameRolePost) {
      // 該角色已發言過：自動切至該則以便修改
      this.activeSlot = sameRolePost.slot;
      this.draftText = sameRolePost.text;
    } else {
      // 該角色尚未發言：若有空槽自動切到下一個可用槽位
      const freeSlot = this.findNextFreeSlot();
      if (freeSlot) {
        this.activeSlot = freeSlot;
        this.draftText = "";
      }
    }
    this.loadedExistingForKey = `${this.getClassCode()}|${this.topicKey}|threads`;
    this.render(true);
  }

  fillQuickLine(idx) {
    const r = getSimRole(this.roleId);
    if (r.quickLines[idx]) {
      this.draftText = r.quickLines[idx];
      const input = document.getElementById(`${this.containerId}_input`);
      if (input) {
        input.value = this.draftText;
        input.focus();
      }
      this.updateCharCounter(this.draftText);
    }
  }

  onDraftInput(val) {
    this.draftText = val;
    this.updateCharCounter(val);
  }

  updateCharCounter(val) {
    const el = document.getElementById(`${this.containerId}_charCounter`);
    if (!el || typeof formatCharCounterMeta !== "function") return;
    const meta = formatCharCounterMeta(val);
    el.className = `char-counter-bar ${meta.css}`;
    el.textContent = meta.text;
  }

  async react(targetSlotKey, field) {
    if (typeof requireVerifiedUser === "function" && !requireVerifiedUser("對留言按讚或回應")) return;
    const isT = typeof isTeacherUser === "function" && isTeacherUser();
    if (!isT && typeof isThreadsPaused === "function" && isThreadsPaused(this.topicKey)) {
      if (typeof showToast === "function") showToast("⏸️ 老師目前已關閉本案的「Threads 模擬討論」，暫時無法互動回應！");
      return;
    }
    const labels = { likes: "認同", reposts: "轉發", anger: "炎上" };
    if (typeof reactClassPost === "function") {
      const res = await reactClassPost(this.getClassCode(), this.topicKey, targetSlotKey, field);
      if (res && res.duplicate) {
        const chosen = labels[res.existingType] || "已回應";
        if (typeof showToast === "function") {
          showToast(`每則留言僅有 1 次回應機會，您已對這則留言選擇「${chosen}」！`);
        }
      } else if (res && res.ok) {
        if (typeof showToast === "function") {
          showToast(`已送出「${labels[field] || "回應"}」（每人對每則留言三選一限回應 1 次）`);
        }
      }
    }
    this.patchLiveFeed();
  }

  async submit(e) {
    e.preventDefault();
    const student = typeof requireVerifiedUser === "function"
      ? requireVerifiedUser("在 Threads 發言討論")
      : (typeof getEffectiveUser === "function" ? getEffectiveUser() : null);
    if (!student) return;
    if (!student.isTeacher && typeof isThreadsPaused === "function" && isThreadsPaused(this.topicKey)) {
      if (typeof showToast === "function") showToast("⏸️ 老師目前已關閉本案的「Threads 模擬討論」，請等候老師重新開放！");
      return;
    }

    const input = document.getElementById(`${this.containerId}_input`);
    const text = (input ? input.value : this.draftText).trim();
    const minLen = typeof MIN_MESSAGE_CHARS === "number" ? MIN_MESSAGE_CHARS : 1;
    const maxLen = typeof MAX_MESSAGE_CHARS === "number" ? MAX_MESSAGE_CHARS : 50;
    const charLen = typeof countMessageChars === "function" ? countMessageChars(text) : Array.from(text).length;

    if (charLen < minLen) {
      if (typeof showToast === "function") {
        showToast(`請先輸入 Threads 角色留言（${maxLen} 字以內即可）！`);
      }
      if (input) input.focus();
      return;
    }
    if (charLen > maxLen) {
      if (typeof showToast === "function") {
        showToast(`Threads 角色留言超過上限！目前 ${charLen} 字，請精簡至 ${maxLen} 字以內！`);
      }
      if (input) input.focus();
      return;
    }

    const classCode = this.getClassCode();
    const role = getSimRole(this.roleId);
    const maxSlots = this.getMaxSlots();
    let slotToUse = Math.min(maxSlots, Math.max(1, Number(this.activeSlot) || 1));

    // 確保每位學生最多扮演 4 個「不同」角色：若在另一個槽位已用過相同角色，自動引導覆蓋該角色槽位
    const myPosts = this.getMyPosts();
    const dupRolePost = myPosts.find((p) => p.roleId === this.roleId && p.slot !== slotToUse);
    if (dupRolePost) {
      slotToUse = dupRolePost.slot;
    }

    const displayName = student.isTeacher
      ? `指導老師（${classCode}班）`
      : `${student.classCode} ${student.seat}號 ${student.name}`;

    const res = await upsertClassPost({
      classCode,
      topicKey: this.topicKey,
      platform: "threads",
      studentId: student.studentId,
      slot: slotToUse,
      seat: student.seat,
      author: displayName,
      roleId: this.roleId,
      text
    });

    const nextFree = this.findNextFreeSlot();
    if (nextFree) {
      this.activeSlot = nextFree;
      this.draftText = "";
      const usedRoles = new Set(this.getMyPosts().map((p) => p.roleId));
      const nextUnused = SOCIAL_SIM_ROLES.find((r) => !usedRoles.has(r.id));
      if (nextUnused) this.roleId = nextUnused.id;
    } else {
      this.activeSlot = slotToUse;
      this.draftText = text;
    }
    this.loadedExistingForKey = `${classCode}|${this.topicKey}|threads`;
    this.render(true);

    if (typeof showToast === "function") {
      const modeTag = res.cloudRes && res.cloudRes.mode === "cloud" ? "（已即時存檔至雲端資料庫）" : "（已即時存檔）";
      showToast(res.record.edited
        ? `已修改更新您在 ${classCode} 班扮演「${role.name}」的第 ${slotToUse} 則留言！${modeTag}`
        : `已成功以「${role.name}」在 ${classCode} 班發表第 ${slotToUse} / ${maxSlots} 個角色留言！${modeTag}`);
    }
  }

  openFullPage() {
    const payload = {
      topicKey: this.topicKey,
      topicTitle: this.topicTitle,
      hashtag: this.hashtag,
      seedThreads: this.seedThreads
    };
    try { localStorage.setItem("social_full_payload_v1", JSON.stringify(payload)); } catch (_) {}
    window.open(`social-full.html?topic=${encodeURIComponent(this.topicKey)}`, "_blank", "noopener");
  }

  computeHeat(classPosts) {
    let score = 54;
    classPosts.forEach((p) => {
      score += getSimRole(p.roleId).heatDelta * 0.65;
      if ((p.anger || 0) > (p.likes || 0)) score += 2;
    });
    return Math.max(10, Math.min(96, Math.round(score)));
  }

  buildSyncBadgeHtml() {
    return typeof getCloudApiUrl === "function" && getCloudApiUrl()
      ? (window.__YC_WS_ONLINE__
          ? `<span class="sync-badge sync-online">● WebSocket 零輪詢即時同步</span>`
          : `<span class="sync-badge sync-online">● 雲端資料庫即時同步中</span>`)
      : `<span class="sync-badge sync-local">● 本機即時同步</span>`;
  }

  setSort(sortKey) {
    const allowed = ["latest", "total", "likes", "reposts", "anger"];
    this.sortBy = allowed.includes(sortKey) ? sortKey : "latest";
    this.patchLiveFeed();
  }

  setRoleFilter(roleKey) {
    const allowed = ["all", ...SOCIAL_SIM_ROLES.map((r) => r.id)];
    this.roleFilter = allowed.includes(roleKey) ? roleKey : "all";
    this.patchLiveFeed();
  }

  sortStudentThreads(posts) {
    const arr = Array.isArray(posts) ? [...posts] : [];
    const totalOf = (p) => (Number(p.likes) || 0) + (Number(p.reposts) || 0) + (Number(p.anger) || 0);
    const tsOf = (p) => Number(p.updatedAt || p.createdAt) || 0;
    if (this.sortBy === "likes") {
      return arr.sort((a, b) => (Number(b.likes) || 0) - (Number(a.likes) || 0) || totalOf(b) - totalOf(a) || tsOf(b) - tsOf(a));
    }
    if (this.sortBy === "reposts") {
      return arr.sort((a, b) => (Number(b.reposts) || 0) - (Number(a.reposts) || 0) || totalOf(b) - totalOf(a) || tsOf(b) - tsOf(a));
    }
    if (this.sortBy === "anger") {
      return arr.sort((a, b) => (Number(b.anger) || 0) - (Number(a.anger) || 0) || totalOf(b) - totalOf(a) || tsOf(b) - tsOf(a));
    }
    if (this.sortBy === "total") {
      return arr.sort((a, b) => totalOf(b) - totalOf(a) || tsOf(b) - tsOf(a));
    }
    return arr.sort((a, b) => tsOf(b) - tsOf(a));
  }

  filterByRole(posts) {
    if (!this.roleFilter || this.roleFilter === "all") return posts;
    return (Array.isArray(posts) ? posts : []).filter((p) => p.roleId === this.roleFilter);
  }

  buildSortBarInnerHtml(studentThreads = []) {
    const inst = this.instanceName;
    const opts = [
      { key: "latest", label: "🕒 最新" },
      { key: "total", label: "🏆 總回應" },
      { key: "likes", label: "🤍 認同" },
      { key: "reposts", label: "🔁 轉發" },
      { key: "anger", label: "🔥 炎上" }
    ];
    const uniqueStudents = new Set(studentThreads.map((p) => String(p.studentId || p.author || "")).filter(Boolean)).size;
    const sumLikes = studentThreads.reduce((acc, p) => acc + (Number(p.likes) || 0), 0);
    const sumReposts = studentThreads.reduce((acc, p) => acc + (Number(p.reposts) || 0), 0);
    const sumAnger = studentThreads.reduce((acc, p) => acc + (Number(p.anger) || 0), 0);
    const roleCounts = {};
    studentThreads.forEach((p) => { roleCounts[p.roleId] = (roleCounts[p.roleId] || 0) + 1; });

    return `
      <div class="threads-sort-row">
        <div class="threads-sort-group">
          <span class="threads-sort-label">📊 排序：</span>
          <div class="threads-sort-pills" role="group" aria-label="Threads 串文排序方式">
            ${opts.map((o) => `
              <button type="button" class="threads-sort-btn ${this.sortBy === o.key ? "active" : ""}" onclick="window.${inst}.setSort('${o.key}')">
                ${o.label}
              </button>
            `).join("")}
          </div>
        </div>
        <div class="threads-live-stats" aria-label="本班即時統計">
          <span>👥 <strong>${uniqueStudents}</strong> 人發言</span>
          <span>🤍 <strong>${sumLikes}</strong></span>
          <span>🔁 <strong>${sumReposts}</strong></span>
          <span>🔥 <strong>${sumAnger}</strong></span>
        </div>
      </div>
      <div class="threads-filter-row" role="group" aria-label="依扮演角色篩選串文">
        <span class="threads-sort-label">🎭 角色篩選：</span>
        <button type="button" class="threads-role-pill ${this.roleFilter === "all" ? "active" : ""}" onclick="window.${inst}.setRoleFilter('all')">
          全部 (${studentThreads.length})
        </button>
        ${SOCIAL_SIM_ROLES.map((r) => {
          const shortName = r.name.replace(/（.*?）/g, "");
          const cnt = roleCounts[r.id] || 0;
          return `
            <button type="button" class="threads-role-pill ${this.roleFilter === r.id ? "active" : ""}" onclick="window.${inst}.setRoleFilter('${r.id}')">
              ${shortName} (${cnt})
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  buildFeedItemsHtml(allThreads, myStudentId, isTeacher, maxSlots) {
    const inst = this.instanceName;
    if (!allThreads.length) {
      return `<div class="empty-state" style="padding:20px 14px;">目前此角色分類尚無串文，切換「全部」或點上方搶先扮演發言！</div>`;
    }
    let studentRank = 0;
    return allThreads.map((p) => {
      const r = getSimRole(p.roleId);
      const isMine = !p.isSeed && String(p.studentId) === myStudentId;
      const slotNum = Math.min(maxSlots, Math.max(1, Number(p.slot) || 1));
      const targetKey = p.slotKey || `${p.studentId}__s${slotNum}`;
      const hist = Array.isArray(p.history) ? p.history : [];

      let rankBadgeHtml = "";
      if (!p.isSeed && this.sortBy !== "latest") {
        studentRank++;
        const metricVal = this.sortBy === "likes"
          ? (Number(p.likes) || 0)
          : (this.sortBy === "reposts"
              ? (Number(p.reposts) || 0)
              : (this.sortBy === "anger"
                  ? (Number(p.anger) || 0)
                  : ((Number(p.likes) || 0) + (Number(p.reposts) || 0) + (Number(p.anger) || 0))));
        if (studentRank <= 3 && metricVal > 0) {
          const medal = ["🥇", "🥈", "🥉"][studentRank - 1];
          const metricName = { total: "總回應", likes: "認同", reposts: "轉發", anger: "炎上" }[this.sortBy] || "熱度";
          rankBadgeHtml = `<span class="threads-rank-badge rank-${studentRank}">${medal} 第${studentRank}名（${metricName} ${metricVal}）</span>`;
        }
      }

      const teacherHistoryHtml = (isTeacher && !p.isSeed && hist.length > 0) ? `
        <details style="margin-top:8px;background:var(--bg-subtle);border:1px dashed var(--brass);border-radius:8px;padding:6px 10px;font-size:0.78rem;">
          <summary style="cursor:pointer;font-weight:800;color:var(--brass);">
            🔐 教師檢視完整歷程：${hist.length > 1 ? `含未修改原稿共 ${hist.length} 版` : "原始未修改（1 版）"}
          </summary>
          <div style="margin-top:6px;display:flex;flex-direction:column;gap:5px;">
            ${hist.map((h) => `
              <div style="padding:5px 8px;border-radius:6px;background:var(--surface);border-left:3px solid ${h.isOriginal ? "var(--sage)" : "var(--amber)"};">
                <div style="font-weight:800;color:${h.isOriginal ? "var(--sage)" : "var(--amber)"};">
                  ${h.isOriginal ? "🟢 未修改原稿（第1版）" : `🟡 修改版（第${h.version}版）`} · ${escapeSimHtml(getSimRole(h.roleId).name)} · ${escapeSimHtml(h.time || "")}
                </div>
                <div style="color:var(--ink);margin-top:2px;">${escapeSimHtml(h.text)}</div>
              </div>
            `).join("")}
          </div>
        </details>
      ` : "";

      const threadsPausedForStudent = Boolean(!isTeacher && typeof isThreadsPaused === "function" && isThreadsPaused(this.topicKey));
      const myReaction = (!p.isSeed && myStudentId && p.reactedBy && typeof p.reactedBy === "object")
        ? (p.reactedBy[myStudentId] || "")
        : "";
      const hasReacted = Boolean(myReaction);
      const rxBtn = (field, emoji, label, count) => {
        const isChosen = myReaction === field;
        const locked = hasReacted || threadsPausedForStudent;
        const cls = isChosen ? "thread-act-btn reacted-chosen" : (locked ? "thread-act-btn reacted-locked" : "thread-act-btn");
        const text = isChosen ? `✅ 已${label} ${count}` : `${emoji} ${label} ${count}`;
        const tip = isChosen
          ? `您已對這則留言選擇「${label}」（每則留言三選一僅限 1 次）`
          : (threadsPausedForStudent ? "老師目前已關閉本案 Threads 模擬討論" : (hasReacted ? "每則留言僅有 1 次回應機會，您已回應過此則留言" : `對這則留言選擇「${label}」（每則留言三選一僅限 1 次）`));
        return `<button type="button" class="${cls}" ${locked ? "disabled" : ""} title="${tip}" onclick="window.${inst}.react('${escapeSimHtml(targetKey)}', '${field}')">${text}</button>`;
      };

      return `
        <div class="threads-post ${isMine ? "my-post-highlight" : ""}">
          <div class="thread-avatar ${r.avClass}">${r.avatar}</div>
          <div>
            <div class="thread-head">
              ${rankBadgeHtml}
              <span class="thread-author">${escapeSimHtml(p.author)}</span>
              <span class="thread-role-tag">${r.name}</span>
              ${!p.isSeed ? `<span style="font-size:0.72rem;color:var(--ink-muted);font-family:var(--font-mono);">#${slotNum}</span>` : ""}
              ${isMine ? `<span class="badge badge-brass" style="padding:1px 7px;font-size:0.7rem;">我的第 ${slotNum} 角色</span>` : ""}
              ${p.edited ? `<span style="font-size:0.72rem;color:var(--brass);font-weight:700;">（已修改）</span>` : ""}
              <span class="thread-time">${escapeSimHtml(p.time || "")}</span>
            </div>
            <div class="thread-body">${escapeSimHtml(p.text)}</div>
            ${teacherHistoryHtml}
            ${p.isSeed ? `<div class="thread-actions"><span>📰 情境範例串文（點上方發表您的觀點）</span></div>` : `
              <div class="thread-actions">
                ${rxBtn("likes", "🤍", "認同", p.likes || 0)}
                ${rxBtn("reposts", "🔁", "轉發", p.reposts || 0)}
                ${rxBtn("anger", "🔥", "炎上", p.anger || 0)}
                ${threadsPausedForStudent ? `<span class="thread-reacted-note">⏸️ 本案討論關閉中</span>` : (hasReacted ? `<span class="thread-reacted-note">🔒 已回應（每則限 1 次）</span>` : `<span class="thread-reacted-note">三選一限 1 次</span>`)}
                ${isMine && !threadsPausedForStudent ? `<button type="button" class="thread-act-btn" style="color:var(--brass);font-weight:800;" onclick="window.${inst}.selectSlot(${slotNum})">✏️ 修改這則</button>` : ""}
              </div>
            `}
          </div>
        </div>
      `;
    }).join("");
  }

  // 防打斷防卡頓：僅局部更新串文列表、排序篩選列與溫度計，絕不重建輸入框（解決平板打字中斷與多人同時送出卡頓）
  patchLiveFeed() {
    const feedEl = document.getElementById(`${this.containerId}_feedList`);
    if (!feedEl) {
      this.render(true);
      return;
    }
    const maxSlots = this.getMaxSlots();
    const classCode = this.getClassCode();
    const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
    const isTeacher = typeof isTeacherUser === "function" && isTeacherUser();
    const myStudentId = user ? String(user.studentId) : "";
    const studentThreads = this.sortStudentThreads(
      typeof getClassPosts === "function" ? getClassPosts(classCode, this.topicKey, "threads") : []
    );
    const filteredStudent = this.filterByRole(studentThreads);
    const filteredSeeds = this.filterByRole(this.seedThreads);
    const allThreads = [...filteredStudent, ...filteredSeeds];

    const barEl = document.getElementById(`${this.containerId}_sortBar`);
    if (barEl) {
      barEl.innerHTML = this.buildSortBarInnerHtml(studentThreads);
    }

    feedEl.innerHTML = this.buildFeedItemsHtml(allThreads, myStudentId, isTeacher, maxSlots);

    const countEl = document.getElementById(`${this.containerId}_postCount`);
    if (countEl) countEl.textContent = String(studentThreads.length);

    const heat = this.computeHeat(studentThreads);
    const heatTitle = heat >= 72
      ? `🔥 高度炎上公審（輿論熱度 ${heat}°）`
      : (heat >= 45 ? `⚡ 立場激烈拉鋸（輿論熱度 ${heat}°）` : `🌿 趨向理性對話（輿論熱度 ${heat}°）`);
    const heatTitleEl = document.getElementById(`${this.containerId}_heatTitle`);
    if (heatTitleEl) heatTitleEl.textContent = heatTitle;
    const heatNeedleEl = document.getElementById(`${this.containerId}_heatNeedle`);
    if (heatNeedleEl) heatNeedleEl.style.left = `${heat}%`;

    const syncEl = document.getElementById(`${this.containerId}_syncStatus`);
    if (syncEl) syncEl.innerHTML = this.buildSyncBadgeHtml();
  }

  // 節流合併多人同時送出的推播事件（120ms 批次局部更新），完全不卡頓且絕不干擾打字
  // 若教師切換暫停狀態則立即全區重繪以鎖定／解鎖輸入框
  scheduleLiveRender() {
    clearTimeout(this._liveTimer);
    this._liveTimer = setTimeout(() => {
      this._liveTimer = null;
      const curPaused = typeof isThreadsPaused === "function" && isThreadsPaused(this.topicKey);
      if (this._lastPausedState !== undefined && this._lastPausedState !== curPaused) {
        this.render(true);
        return;
      }
      const existingInput = document.getElementById(`${this.containerId}_input`);
      if (existingInput) {
        this.patchLiveFeed();
      } else {
        this.render(true);
      }
    }, 120);
  }

  render(forceFull = false) {
    const mount = document.getElementById(this.containerId);
    if (!mount) return;

    const threadsPaused = typeof isThreadsPaused === "function" && isThreadsPaused(this.topicKey);
    const existingInput = document.getElementById(`${this.containerId}_input`);
    const isTypingInInput = Boolean(existingInput && (document.activeElement === existingInput || this.isComposing));
    if (existingInput && isTypingInInput) {
      this.draftText = existingInput.value;
    }

    this.syncComposerSlot(false);

    const inst = this.instanceName;
    const maxSlots = this.getMaxSlots();
    const classCode = this.getClassCode();
    const classLabel = typeof getActiveClassLabel === "function" ? getActiveClassLabel(classCode) : `${classCode}班`;
    const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
    const isTeacher = typeof isTeacherUser === "function" && isTeacherUser();
    const myStudentId = user ? String(user.studentId) : "";
    const role = getSimRole(this.roleId);
    const lockedByPause = Boolean(threadsPaused && !isTeacher);

    const studentThreads = this.sortStudentThreads(
      typeof getClassPosts === "function" ? getClassPosts(classCode, this.topicKey, "threads") : []
    );
    const myPosts = this.getMyPosts();
    const usedRoles = new Set(myPosts.map((p) => p.roleId));
    const usedCount = myPosts.length;
    const activeExisting = this.getMyPostForSlot(this.activeSlot);

    const nextShellKey = `${classCode}|${this.topicKey}|${this.activeSlot}|${this.roleId}|${usedCount}|${isTeacher}|${myStudentId}|${this.isFullPage}|${threadsPaused}`;

    // 若外框已掛載且暫停狀態未變，且（使用者正在輸入/組字，或僅為他人新留言推播），絕不重建整個 DOM！只做局部更新！
    const pauseChanged = this._lastPausedState !== undefined && this._lastPausedState !== threadsPaused;
    if (!pauseChanged && existingInput && ((!forceFull && this._shellKey === nextShellKey) || (!forceFull && isTypingInInput))) {
      this.patchLiveFeed();
      return;
    }

    this._lastPausedState = threadsPaused;
    this._shellKey = nextShellKey;
    const allThreads = [...this.filterByRole(studentThreads), ...this.filterByRole(this.seedThreads)];
    const heat = this.computeHeat(studentThreads);
    const heatTitle = heat >= 72
      ? `🔥 高度炎上公審（輿論熱度 ${heat}°）`
      : (heat >= 45 ? `⚡ 立場激烈拉鋸（輿論熱度 ${heat}°）` : `🌿 趨向理性對話（輿論熱度 ${heat}°）`);

    const syncStatus = this.buildSyncBadgeHtml();

    const slotBtnsHtml = [];
    for (let s = 1; s <= maxSlots; s++) {
      const sp = this.getMyPostForSlot(s);
      const prevFilled = s === 1 || Boolean(this.getMyPostForSlot(s - 1)) || Boolean(sp);
      const rShort = sp ? getSimRole(sp.roleId).name.replace(/（.*?）/g, "") : "";
      slotBtnsHtml.push(`
        <button type="button" class="btn btn-sm ${this.activeSlot === s ? "btn-primary" : ""}" onclick="window.${inst}.selectSlot(${s})" ${(!prevFilled || lockedByPause) ? "disabled title='目前無法切換'" : ""}>
          ${sp ? `✏️ #${s} ${escapeSimHtml(rShort)}` : `➕ 第 ${s} 角色`}
        </button>
      `);
    }

    const slotSwitcherHtml = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:6px;">
        <span class="badge ${usedCount >= maxSlots ? "badge-brass" : "age-minor"}" style="font-size:0.75rem;">
          已扮演角色額度：${usedCount} / ${maxSlots} 個角色
        </span>
        ${slotBtnsHtml.join("")}
      </div>
    `;

    const submitLabel = lockedByPause
      ? "⏸️ 本案關閉中"
      : (activeExisting
          ? `✏️ 更新第 ${this.activeSlot} 則（${role.name.replace(/（.*?）/g, "")}）`
          : `發佈第 ${this.activeSlot}/${maxSlots} 角色串文`);

    const composerHint = usedCount >= maxSlots
      ? `✅ 您已扮演 <strong>${maxSlots} 個角色</strong>（達本案上限），目前正在編輯「第 ${this.activeSlot} 則」（可隨時修改內容或替換角色，<strong>不可刪除</strong>）。`
      : (activeExisting
          ? `✏️ 正在修改您的「第 ${this.activeSlot} 則」角色發言（最後更新 ${activeExisting.time}），送出後將即時覆蓋更新。`
          : `📢 規則：每案每人最多可選擇扮演 <strong>${maxSlots} 個不同角色</strong>留言（目前剩餘 <strong>${maxSlots - usedCount}</strong> 個角色額度），送出後可修改不可刪除，全班 <strong>${classLabel}</strong> 即時可見！`);

    const pauseBannerHtml = threadsPaused ? `
      <div class="feature-paused-banner" role="alert">
        <div>
          <strong>⏸️ 老師目前已關閉本案（${escapeSimHtml(this.topicKey)}）的「Threads 模擬討論」</strong>
          <span>目前僅可閱讀同班同學已發表的串文，暫停新增、修改與認同／轉發／炎上回應，請專心聽講或等候老師重新開放！</span>
        </div>
        ${isTeacher ? `<button type="button" class="btn btn-sm btn-sage" onclick="toggleTeacherCasePause('${escapeSimHtml(this.topicKey)}', 'threads')">▶️ 立即開放本案 Threads 模擬討論</button>` : ""}
      </div>
    ` : "";

    const feedHtml = `
      <div class="platform-topbar">
        <strong>🌀 Threads 公開串文｜${escapeSimHtml(classLabel)} 專屬討論室</strong>
        <span style="font-size:0.8rem;color:var(--ink-muted);">本班已有 <strong id="${this.containerId}_postCount">${studentThreads.length}</strong> 則學生發言（每人最多扮演 ${maxSlots} 個角色）</span>
      </div>
      ${pauseBannerHtml}
      <form class="composer-box ${lockedByPause ? "is-paused-locked" : ""}" onsubmit="window.${inst}.submit(event)">
        ${slotSwitcherHtml}
        <div style="font-size:0.82rem;color:var(--ink-secondary);line-height:1.5;">
          目前扮演 <strong>${role.name}</strong> ｜ ${composerHint}
        </div>
        <div class="composer-row">
          <input type="text" id="${this.containerId}_input" class="composer-input" maxlength="50" autocomplete="off"
            ${lockedByPause ? "disabled" : ""}
            value="${escapeSimHtml(this.draftText)}"
            oncompositionstart="window.${inst}.isComposing = true"
            oncompositionend="window.${inst}.isComposing = false; window.${inst}.onDraftInput(this.value)"
            oninput="window.${inst}.onDraftInput(this.value)"
            placeholder="${lockedByPause ? "⏸️ 老師已關閉本案 Threads 模擬討論，目前僅可閱讀留言..." : `寫下你扮演「${role.name}」的第 ${this.activeSlot} 則 Threads 觀點（50 字以內即可）...`}" required />
          <button type="submit" class="btn btn-primary" ${lockedByPause ? "disabled" : ""}>${submitLabel}</button>
        </div>
        ${(() => {
          const meta = typeof formatCharCounterMeta === "function"
            ? formatCharCounterMeta(this.draftText)
            : { css: "char-counter-short", text: "字數限制：50 字以內即可" };
          return `<div id="${this.containerId}_charCounter" class="char-counter-bar ${meta.css}">${meta.text}</div>`;
        })()}
      </form>
      <div id="${this.containerId}_sortBar" class="threads-sort-bar">
        ${this.buildSortBarInnerHtml(studentThreads)}
      </div>
      <div id="${this.containerId}_feedList">
        ${this.buildFeedItemsHtml(allThreads, myStudentId, isTeacher, maxSlots)}
      </div>
    `;

    const fullPageBtn = this.isFullPage
      ? ""
      : `<button type="button" class="btn btn-sm btn-primary" onclick="window.${inst}.openFullPage()">↗ 新分頁全版討論</button>`;
    const teacherAuditBtn = isTeacher
      ? `<a href="teacher-records.html?class=${encodeURIComponent(classCode)}&case=${encodeURIComponent(this.topicKey)}" target="_blank" rel="noopener" class="btn btn-sm btn-danger" style="text-decoration:none;">📋 教師稽核總表（含未修改）</a>`
      : "";
    const timerMins = window.YCThreadsTimer ? window.YCThreadsTimer.getMinutes() : 10;
    const timerBarHtml = window.YCThreadsTimer && typeof window.YCThreadsTimer.renderTimerBarHtml === "function"
      ? window.YCThreadsTimer.renderTimerBarHtml()
      : "";
    const teacherQuickBarHtml = typeof renderTeacherQuickPauseBarHtml === "function" ? renderTeacherQuickPauseBarHtml(this.topicKey) : "";

    mount.innerHTML = `
      ${teacherQuickBarHtml}
      <div class="social-neon-banner">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
          <span class="neon-flash-pill">${threadsPaused ? "⏸️ Threads 暫停中" : `⚡ STEP 1 優先呈現｜🚨 限時 <span class="neon-timer-mins-text">${timerMins}</span> 分鐘`}</span>
          <span style="font-size:0.86rem;color:#e2e8f0;font-weight:700;">請先在 Threads 扮演最多 4 個角色討論（50 字內・認同／轉發／炎上每則限回應 1 次），<span class="neon-timer-mins-text">${timerMins}</span> 分鐘後進入「🏛️🗳️ STEP 2 合議庭裁定 × 白板投票」！</span>
        </div>
        ${timerBarHtml}
      </div>

      <div class="class-room-banner">
        <div>
          <strong>🏫 ${escapeSimHtml(classLabel)} 專屬 Threads 討論室</strong>
          <span>本區資料依班級獨立存檔，僅同班同學可見；全網統一規範：每人每案最多可扮演 <strong>${maxSlots} 個角色留言</strong>（50 字以內即可，可修改、不可刪除）。</span>
        </div>
        <span id="${this.containerId}_syncStatus">${syncStatus}</span>
      </div>

      <div class="summary-header" style="border-bottom:none;padding-bottom:8px;margin-bottom:10px;">
        <div>
          <h2 style="font-family:var(--font-serif);font-size:1.32rem;">🌀 5 大角色扮演 × Threads 輿論現場（每人最多扮演 ${maxSlots} 個角色）</h2>
          <p style="font-size:0.88rem;color:var(--ink-muted);">討論案件：<strong>${escapeSimHtml(this.topicTitle)}</strong></p>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          ${teacherAuditBtn}
          ${fullPageBtn}
        </div>
      </div>

      <div class="role-selector-bar">
        ${SOCIAL_SIM_ROLES.map((r) => `
          <button type="button" class="role-pill-btn ${this.roleId === r.id ? "active" : ""}" onclick="window.${inst}.setRole('${r.id}')">
            ${usedRoles.has(r.id) ? "✅ " : ""}扮演：${r.name}
          </button>
        `).join("")}
      </div>

      <div class="social-sim-layout" style="margin-bottom:0;">
        <div class="threads-shell">${feedHtml}</div>

        <aside class="heat-panel">
          <div class="section-label">本班輿論即時溫度計</div>
          <div id="${this.containerId}_heatTitle" style="font-family:var(--font-serif);font-size:1.08rem;font-weight:700;">${heatTitle}</div>
          <div class="heat-meter-track">
            <div id="${this.containerId}_heatNeedle" class="heat-needle" style="left:${heat}%;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.76rem;color:var(--ink-muted);margin-bottom:14px;">
            <span>🟢 理性對話</span>
            <span>🟡 分歧拉鋸</span>
            <span>🔴 網路公審炎上</span>
          </div>

          <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:13px 15px;margin-bottom:14px;font-size:0.86rem;line-height:1.68;">
            <div style="font-weight:800;margin-bottom:4px;color:var(--brass);">目前扮演角色：${role.name}</div>
            <div>${role.guide}</div>
          </div>

          <div style="font-size:0.8rem;font-weight:700;color:var(--ink-muted);margin-bottom:6px;">點選下方靈感句，快速代入發言：</div>
          <div style="display:flex;flex-direction:column;gap:7px;">
            ${role.quickLines.map((line, i) => `
              <button type="button" class="prompt-chip" style="text-align:left;padding:8px 11px;line-height:1.5;font-size:0.8rem;" onclick="window.${inst}.fillQuickLine(${i})">
                「${escapeSimHtml(line)}」
              </button>
            `).join("")}
          </div>
        </aside>
      </div>
    `;
  }
}

// 共用 Threads 輿論討論倒數計時器（預設 10 分鐘，可隨時調整 1–60 分鐘並支援雲端課程同步）
window.YCThreadsTimer = window.YCThreadsTimer || (function () {
  const STORAGE_KEY = "yc_threads_timer_mins_v1";
  const PRESETS = [3, 5, 8, 10, 12, 15, 20];

  function clampMins(val) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n) || n < 1) return 10;
    return Math.min(60, n);
  }

  function loadInitialMinutes() {
    try {
      const savedLocal = localStorage.getItem(STORAGE_KEY);
      if (savedLocal) return clampMins(savedLocal);
      const rawCfg = localStorage.getItem(typeof YC_COURSE_CONFIG_KEY === "string" ? YC_COURSE_CONFIG_KEY : "youth_court_course_config_v2");
      if (rawCfg) {
        const parsed = JSON.parse(rawCfg);
        if (parsed && parsed.threadsTimerMinutes) return clampMins(parsed.threadsTimerMinutes);
      }
    } catch (_) {}
    return 10;
  }

  const initMins = loadInitialMinutes();
  const state = {
    defaultMinutes: initMins,
    seconds: initMins * 60,
    running: false,
    intervalId: null,
    getMinutes() {
      return this.defaultMinutes;
    },
    format() {
      const m = String(Math.floor(this.seconds / 60)).padStart(2, "0");
      const s = String(this.seconds % 60).padStart(2, "0");
      return `${m}:${s}`;
    },
    renderSelectOptions() {
      const cur = this.defaultMinutes;
      const list = PRESETS.includes(cur) ? PRESETS : [...PRESETS, cur].sort((a, b) => a - b);
      return list.map((m) =>
        `<option value="${m}" ${m === cur ? "selected" : ""}>${m} 分鐘${m === 10 ? "（預設）" : ""}</option>`
      ).join("") + `<option value="custom">⚙️ 自訂分鐘...</option>`;
    },
    renderTimerBarHtml() {
      const m = this.defaultMinutes;
      const txt = this.format();
      const totalSec = m * 60;
      const toggleLabel = this.running ? "⏸ 暫停" : (this.seconds < totalSec && this.seconds > 0 ? "▶ 繼續" : "▶ 開始");
      return `
        <div class="neon-timer-bar">
          <span style="font-size:0.78rem;color:#94a3b8;font-weight:700;">⏱️ 討論倒數</span>
          <span class="neon-countdown-text ${this.seconds <= 60 ? "urgent" : ""}">${txt}</span>
          <select class="neon-timer-select" aria-label="設定 Threads 討論限時分鐘數" title="調整討論時間（預設 10 分鐘，可選 1–60 分鐘）" onchange="window.YCThreadsTimer.handleSelectChange(this)">
            ${this.renderSelectOptions()}
          </select>
          <button type="button" class="neon-timer-btn neon-timer-toggle-btn" onclick="window.YCThreadsTimer.toggle()">${toggleLabel}</button>
          <button type="button" class="neon-timer-btn neon-timer-reset-btn" onclick="window.YCThreadsTimer.reset()">↺ ${String(m).padStart(2, "0")}:00</button>
        </div>
      `;
    },
    syncDom() {
      const txt = this.format();
      const m = this.defaultMinutes;
      const totalSec = m * 60;
      const urgent = this.seconds <= 60;
      const toggleLabel = this.running ? "⏸ 暫停" : (this.seconds < totalSec && this.seconds > 0 ? "▶ 繼續" : "▶ 開始");

      document.querySelectorAll(".neon-countdown-text").forEach((el) => {
        el.textContent = txt;
        el.classList.toggle("urgent", urgent);
      });
      document.querySelectorAll(".neon-timer-mins-text").forEach((el) => {
        el.textContent = String(m);
      });
      document.querySelectorAll(".neon-timer-toggle-btn").forEach((btn) => {
        btn.textContent = toggleLabel;
      });
      document.querySelectorAll(".neon-timer-reset-btn").forEach((btn) => {
        btn.textContent = `↺ ${String(m).padStart(2, "0")}:00`;
      });
      document.querySelectorAll(".neon-timer-select").forEach((sel) => {
        sel.innerHTML = this.renderSelectOptions();
        sel.value = String(m);
      });
    },
    setMinutes(mins, options = {}) {
      const clean = clampMins(mins);
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.running = false;
      this.defaultMinutes = clean;
      this.seconds = clean * 60;
      try { localStorage.setItem(STORAGE_KEY, String(clean)); } catch (_) {}
      this.syncDom();
      if (!options.silent && typeof showToast === "function") {
        showToast(`⏱️ 已將 Threads 討論限時調整為 ${clean} 分鐘！`);
      }
    },
    syncFromCourseConfig(remoteMins) {
      const clean = clampMins(remoteMins);
      if (this.running || clean === this.defaultMinutes) return;
      this.defaultMinutes = clean;
      this.seconds = clean * 60;
      try { localStorage.setItem(STORAGE_KEY, String(clean)); } catch (_) {}
      this.syncDom();
    },
    handleSelectChange(selEl) {
      if (!selEl) return;
      if (selEl.value === "custom") {
        this.promptCustomMinutes();
        return;
      }
      this.setMinutes(Number(selEl.value));
    },
    promptCustomMinutes() {
      const raw = prompt("請輸入 Threads 討論限時分鐘數（1–60 分鐘，預設為 10 分鐘）：", String(this.defaultMinutes));
      if (raw === null) {
        this.syncDom();
        return;
      }
      const n = Math.round(Number(raw));
      if (!Number.isFinite(n) || n < 1 || n > 60) {
        if (typeof showToast === "function") showToast("請輸入 1 到 60 之間的整數分鐘數！");
        this.syncDom();
        return;
      }
      this.setMinutes(n);
    },
    toggle() {
      if (this.running) {
        clearInterval(this.intervalId);
        this.intervalId = null;
        this.running = false;
      } else {
        if (this.seconds <= 0) this.seconds = this.defaultMinutes * 60;
        this.running = true;
        this.intervalId = setInterval(() => {
          if (this.seconds > 0) {
            this.seconds--;
            this.syncDom();
          } else {
            clearInterval(this.intervalId);
            this.intervalId = null;
            this.running = false;
            this.syncDom();
            if (typeof showToast === "function") {
              showToast(`⏰ Threads 討論 ${this.defaultMinutes} 分鐘時間到！請進入下一步：一站式白板投票 × 合議庭裁定！`);
            }
          }
        }, 1000);
      }
      this.syncDom();
    },
    reset() {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.running = false;
      this.seconds = this.defaultMinutes * 60;
      this.syncDom();
    }
  };
  return state;
})();
