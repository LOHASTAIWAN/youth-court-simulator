/* ==========================================================================
   共用互動模組：5 大角色扮演 × Threads／LINE 班級專屬即時輿論模擬器 (v5.0)
   - 嚴格班級隔離：僅顯示自己班級（301–312）同學的發言紀錄
   - 每案每人限發 1 則（可隨時修改更新，禁止刪除或清除）
   - 即時寫入雲端資料庫（cloud-sync.js）並 2 秒自動同步全班新留言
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
    guide: "【角色心境】滑手機看到新聞的一般網友。原本覺得很誇張，但看完各方說法後發現案情比新聞標題複雜許多，開始猶豫不決。",
    quickLines: [
      "剛看新聞標題我也覺得應該重罰，但點進來看完兩邊處境之後，突然覺得法官真的好難當……",
      "大家先別急著肉搜或開罵吧，新聞常常只剪最聳動的十秒，完整卷宗看完再討論比較客觀。"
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
      "笑死，每次出事就拿「未滿18歲」當免死金牌！台灣法律太輕了啦，直接全部抓去關才對！#恐龍法官",
      "幫這種人講話的根本都是聖母吧？大家快轉發這篇，把學校跟家裡住址都肉搜出來讓社會教訓他！"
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
  const shortCat = c.catName.includes("：") ? c.catName.split("：")[1] : c.catName;
  const agePhrase = c.isAdult ? `剛滿${c.age}歲就犯法` : `才${c.age}歲就敢這樣`;
  const threads = [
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
  ];
  const line = [
    {
      id: `${c.id}-seed-l1`, isSeed: true, roleId: "troll", author: "情境引導｜社區張大哥", time: "19:42",
      text: `【轉發新聞】大家快看《${c.title}》，${agePhrase}！這種不重罰以後還得了？`
    },
    {
      id: `${c.id}-seed-l2`, isSeed: true, roleId: "passerby", author: "情境引導｜隔壁同學", time: "19:44",
      text: `我剛剛也有看到！可是點進去看完整案情，背後原因好像沒那麼簡單耶……大家怎麼看？`
    }
  ];
  return { threads, line };
}

class SocialSimController {
  constructor(instanceName, containerId) {
    this.instanceName = instanceName;
    this.containerId = containerId;
    this.platform = "threads";
    this.roleId = "passerby";
    this.topicKey = "1-1";
    this.topicTitle = "";
    this.hashtag = "";
    this.seedThreads = [];
    this.seedLine = [];
    this.isFullPage = false;
    this.draftText = "";
    this.loadedExistingForKey = "";
  }

  loadTopic({ topicKey, topicTitle, hashtag, seedThreads, seedLine }) {
    this.topicKey = topicKey;
    this.topicTitle = topicTitle;
    this.hashtag = hashtag || "#法治思辨";
    this.seedThreads = seedThreads || [];
    this.seedLine = seedLine || [];
    this.loadedExistingForKey = "";
    this.prefillMyExistingPost();
    this.render();
  }

  getClassCode() {
    return typeof getActiveClassCode === "function" ? getActiveClassCode() : "301";
  }

  getMyPost() {
    const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
    if (!user || typeof getStudentPost !== "function") return null;
    return getStudentPost(this.getClassCode(), this.topicKey, this.platform, user.studentId);
  }

  prefillMyExistingPost() {
    const keySig = `${this.getClassCode()}|${this.topicKey}|${this.platform}`;
    if (this.loadedExistingForKey === keySig) return;
    this.loadedExistingForKey = keySig;
    const mine = this.getMyPost();
    if (mine) {
      this.draftText = mine.text;
      this.roleId = mine.roleId || this.roleId;
    } else {
      this.draftText = "";
    }
  }

  setRole(id) {
    this.roleId = id;
    this.render();
  }

  setPlatform(plat) {
    this.platform = plat;
    this.loadedExistingForKey = "";
    this.prefillMyExistingPost();
    this.render();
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
    }
  }

  async react(targetStudentId, field) {
    if (typeof requireVerifiedUser === "function" && !requireVerifiedUser("按讚或互動")) return;
    if (typeof reactClassPost === "function") {
      await reactClassPost(this.getClassCode(), this.topicKey, targetStudentId, field);
    }
    this.render();
  }

  async submit(e) {
    e.preventDefault();
    const student = typeof requireVerifiedUser === "function"
      ? requireVerifiedUser("在 Threads／LINE 發言討論")
      : (typeof getEffectiveUser === "function" ? getEffectiveUser() : null);
    if (!student) return;

    const input = document.getElementById(`${this.containerId}_input`);
    const text = (input ? input.value : this.draftText).trim();
    if (!text) return;

    const classCode = this.getClassCode();
    const role = getSimRole(this.roleId);
    const displayName = student.isTeacher
      ? `指導老師（${classCode}班）`
      : `${student.classCode} ${student.seat}號 ${student.name}`;

    const res = await upsertClassPost({
      classCode,
      topicKey: this.topicKey,
      platform: this.platform,
      studentId: student.studentId,
      seat: student.seat,
      author: displayName,
      roleId: this.roleId,
      text
    });

    this.draftText = text;
    this.loadedExistingForKey = `${classCode}|${this.topicKey}|${this.platform}`;
    this.render();

    if (typeof showToast === "function") {
      const modeTag = res.cloudRes && res.cloudRes.mode === "cloud" ? "（已即時存檔至雲端資料庫）" : "（已即時存檔）";
      showToast(res.record.edited
        ? `已修改更新您在 ${classCode} 班的發言！${modeTag}`
        : `已成功以「${role.name}」在 ${classCode} 班發表發言！${modeTag}`);
    }
  }

  openFullPage() {
    const payload = {
      topicKey: this.topicKey,
      topicTitle: this.topicTitle,
      hashtag: this.hashtag,
      platform: this.platform,
      seedThreads: this.seedThreads,
      seedLine: this.seedLine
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

  render() {
    const mount = document.getElementById(this.containerId);
    if (!mount) return;

    // 保留正在輸入的草稿游標內容
    const existingInput = document.getElementById(`${this.containerId}_input`);
    if (existingInput && document.activeElement === existingInput) {
      this.draftText = existingInput.value;
    }

    this.prefillMyExistingPost();

    const inst = this.instanceName;
    const classCode = this.getClassCode();
    const classLabel = typeof getActiveClassLabel === "function" ? getActiveClassLabel(classCode) : `${classCode}班`;
    const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
    const myStudentId = user ? String(user.studentId) : "";
    const role = getSimRole(this.roleId);

    const studentThreads = typeof getClassPosts === "function" ? getClassPosts(classCode, this.topicKey, "threads") : [];
    const studentLine = typeof getClassPosts === "function" ? getClassPosts(classCode, this.topicKey, "line") : [];
    const myPost = this.getMyPost();

    const allThreads = [...studentThreads, ...this.seedThreads];
    const allLine = [...this.seedLine, ...studentLine];
    const heat = this.computeHeat([...studentThreads, ...studentLine]);
    const heatTitle = heat >= 72
      ? `🔥 高度炎上公審（輿論熱度 ${heat}°）`
      : (heat >= 45 ? `⚡ 立場激烈拉鋸（輿論熱度 ${heat}°）` : `🌿 趨向理性對話（輿論熱度 ${heat}°）`);

    const syncStatus = typeof getCloudApiUrl === "function" && getCloudApiUrl()
      ? `<span class="sync-badge sync-online">● 雲端資料庫即時同步中</span>`
      : `<span class="sync-badge sync-local">● 本機即時同步（教師可於設定連結 Cloudflare 雲端）</span>`;

    const submitLabel = myPost
      ? (this.platform === "threads" ? "✏️ 修改我的唯一串文" : "✏️ 修改我的唯一留言")
      : (this.platform === "threads" ? "發佈串文（限 1 則）" : "傳送留言（限 1 則）");

    const composerHint = myPost
      ? `✅ 您已在本案發表 1 則留言（最後更新 ${myPost.time}），可隨時修改內容或角色，但<strong>不可刪除或清除</strong>。`
      : `📢 規則：每案每人限發表 <strong>1 則</strong>，送出後可隨時修改更新（不可刪除），全班 <strong>${classLabel}</strong> 即時可見！`;

    const feedHtml = this.platform === "threads"
      ? `
        <div class="platform-topbar">
          <strong>🌀 Threads 串文｜${escapeSimHtml(classLabel)} 專屬討論室</strong>
          <span style="font-size:0.8rem;color:var(--ink-muted);">本班已有 <strong>${studentThreads.length}</strong> 位同學發言</span>
        </div>
        <form class="composer-box" onsubmit="window.${inst}.submit(event)">
          <div style="font-size:0.82rem;color:var(--ink-secondary);line-height:1.5;">
            目前扮演 <strong>${role.name}</strong> ｜ ${composerHint}
          </div>
          <div class="composer-row">
            <input type="text" id="${this.containerId}_input" class="composer-input" maxlength="240"
              value="${escapeSimHtml(this.draftText)}"
              oninput="window.${inst}.draftText = this.value"
              placeholder="寫下你扮演「${role.name}」的觀點（最多240字）..." required />
            <button type="submit" class="btn btn-primary">${submitLabel}</button>
          </div>
        </form>
        <div>
          ${allThreads.map((p) => {
            const r = getSimRole(p.roleId);
            const isMine = !p.isSeed && String(p.studentId) === myStudentId;
            return `
              <div class="threads-post ${isMine ? "my-post-highlight" : ""}">
                <div class="thread-avatar ${r.avClass}">${r.avatar}</div>
                <div>
                  <div class="thread-head">
                    <span class="thread-author">${escapeSimHtml(p.author)}</span>
                    <span class="thread-role-tag">${r.name}</span>
                    ${isMine ? `<span class="badge badge-brass" style="padding:1px 7px;font-size:0.7rem;">我的發言</span>` : ""}
                    ${p.edited ? `<span style="font-size:0.72rem;color:var(--brass);font-weight:700;">（已修改）</span>` : ""}
                    <span class="thread-time">${escapeSimHtml(p.time || "")}</span>
                  </div>
                  <div class="thread-body">${escapeSimHtml(p.text)}</div>
                  ${p.isSeed ? `<div class="thread-actions"><span>📰 情境範例串文（點上方發表您的觀點）</span></div>` : `
                    <div class="thread-actions">
                      <button type="button" class="thread-act-btn" onclick="window.${inst}.react('${escapeSimHtml(p.studentId)}', 'likes')">🤍 認同 ${p.likes || 0}</button>
                      <button type="button" class="thread-act-btn" onclick="window.${inst}.react('${escapeSimHtml(p.studentId)}', 'reposts')">🔁 轉發 ${p.reposts || 0}</button>
                      <button type="button" class="thread-act-btn" onclick="window.${inst}.react('${escapeSimHtml(p.studentId)}', 'anger')">🔥 炎上 ${p.anger || 0}</button>
                    </div>
                  `}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `
      : `
        <div class="platform-topbar">
          <strong>💚 LINE 群組｜${escapeSimHtml(classLabel)} 專屬討論室</strong>
          <span style="font-size:0.8rem;color:var(--ink-muted);">本班已有 <strong>${studentLine.length}</strong> 位同學留言</span>
        </div>
        <div class="line-room" id="${this.containerId}_lineScroll">
          ${allLine.map((m) => {
            const r = getSimRole(m.roleId);
            const isMine = !m.isSeed && String(m.studentId) === myStudentId;
            return `
              <div class="line-msg-row ${isMine ? "mine" : ""}">
                <div class="thread-avatar ${r.avClass}" style="width:36px;height:36px;font-size:0.8rem;flex-shrink:0;">${r.avatar}</div>
                <div class="line-bubble-wrap">
                  <div class="line-sender">${escapeSimHtml(m.author)} · ${r.name}${m.edited ? " (已修改)" : ""}</div>
                  <div class="line-bubble">${escapeSimHtml(m.text)}</div>
                </div>
                <div class="line-meta">${m.isSeed ? "情境" : "已存檔"}<br/>${escapeSimHtml(m.time || "")}</div>
              </div>
            `;
          }).join("")}
        </div>
        <form class="composer-box" onsubmit="window.${inst}.submit(event)">
          <div style="font-size:0.82rem;color:var(--ink-secondary);line-height:1.5;">
            目前扮演 <strong>${role.name}</strong> ｜ ${composerHint}
          </div>
          <div class="composer-row">
            <input type="text" id="${this.containerId}_input" class="composer-input" maxlength="240"
              value="${escapeSimHtml(this.draftText)}"
              oninput="window.${inst}.draftText = this.value"
              placeholder="輸入「${role.name}」在 LINE 群組的留言（限1則，可修改）..." required />
            <button type="submit" class="btn btn-sage">${submitLabel}</button>
          </div>
        </form>
      `;

    const fullPageBtn = this.isFullPage
      ? ""
      : `<button type="button" class="btn btn-sm btn-primary" onclick="window.${inst}.openFullPage()">↗ 新分頁全版討論</button>`;

    mount.innerHTML = `
      <div class="class-room-banner">
        <div>
          <strong>🏫 ${escapeSimHtml(classLabel)} 專屬 Threads／LINE 討論室</strong>
          <span>本區資料依班級獨立存檔，僅同班同學可見；每人每案限發言 1 則（可修改、不可刪除）。</span>
        </div>
        ${syncStatus}
      </div>

      <div class="summary-header" style="border-bottom:none;padding-bottom:8px;margin-bottom:10px;">
        <div>
          <h2 style="font-family:var(--font-serif);font-size:1.32rem;">💬 5 大角色扮演 × Threads／LINE 輿論現場</h2>
          <p style="font-size:0.88rem;color:var(--ink-muted);">討論案件：<strong>${escapeSimHtml(this.topicTitle)}</strong></p>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          <div class="segmented" role="tablist" aria-label="切換社群平台">
            <button class="${this.platform === "threads" ? "active" : ""}" onclick="window.${inst}.setPlatform('threads')">🌀 Threads 串文 (${studentThreads.length})</button>
            <button class="${this.platform === "line" ? "active" : ""}" onclick="window.${inst}.setPlatform('line')">💚 LINE 群組 (${studentLine.length})</button>
          </div>
          ${fullPageBtn}
        </div>
      </div>

      <div class="role-selector-bar">
        ${SOCIAL_SIM_ROLES.map((r) => `
          <button type="button" class="role-pill-btn ${this.roleId === r.id ? "active" : ""}" onclick="window.${inst}.setRole('${r.id}')">
            扮演：${r.name}
          </button>
        `).join("")}
      </div>

      <div class="social-sim-layout" style="margin-bottom:0;">
        <div class="threads-shell">${feedHtml}</div>

        <aside class="heat-panel">
          <div class="section-label">本班輿論即時溫度計</div>
          <div style="font-family:var(--font-serif);font-size:1.08rem;font-weight:700;">${heatTitle}</div>
          <div class="heat-meter-track">
            <div class="heat-needle" style="left:${heat}%;"></div>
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

    if (this.platform === "line") {
      const scrollEl = document.getElementById(`${this.containerId}_lineScroll`);
      if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
    }
  }
}
