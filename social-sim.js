/* ==========================================================================
   共用互動模組：5 大角色扮演 × Threads 社群輿論模擬器 ＋ 輿論溫度計
   可供 index.html、micro-crime.html 與 age18.html 直接掛載使用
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
    guide: "【角色心境】習慣在鍵盤後方用最激烈的字眼宣洩情緒，主張「不用管背景一律重罰」，並喜歡號召網友轉發、出征與肉搜。",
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

// 針對少年法庭案件自動生成貼合案情的 Threads 初始討論串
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
      anger: 196
    },
    {
      id: `${c.id}-t2`,
      roleId: "victim",
      author: "被害人親友發聲",
      time: "18 分鐘前",
      text: `${c.victim} 請問網路上喊著「他還小」的人，有想過我們現在每天過得有多痛苦嗎？`,
      likes: 430,
      reposts: 115,
      anger: 88
    },
    {
      id: `${c.id}-t3`,
      roleId: "perpetrator",
      author: "當事人／家屬（匿名）",
      time: "12 分鐘前",
      text: `${c.youth} 我們沒有要逃避責任，只希望社會能看清楚前因後果，不要直接把一個${c.age}歲的孩子宣判社會性死亡。`,
      likes: 119,
      reposts: 27,
      anger: 164
    },
    {
      id: `${c.id}-t4`,
      roleId: "lawyer",
      author: "少年法治觀察律師",
      time: "7 分鐘前",
      text: `本案適用「${c.lawTag}」。${c.officer} 法院必須在「被害人正義」與「防止再犯」之間做專業權衡，不能只靠網路風向判案。`,
      likes: 195,
      reposts: 48,
      anger: 72
    },
    {
      id: `${c.id}-t5`,
      roleId: "passerby",
      author: "吃瓜路人小安",
      time: "3 分鐘前",
      text: `滑完這串留言完全陷入兩難……一邊覺得被害人太無辜，一邊又覺得${c.age}歲的成長背景好複雜，如果我是法官真的不知道怎麼判。`,
      likes: 142,
      reposts: 19,
      anger: 11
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
    this.topicKey = "";
    this.topicTitle = "";
    this.hashtag = "";
    this.seedThreads = [];
    this.threadsPosts = [];
  }

  loadTopic({ topicKey, topicTitle, hashtag, seedThreads }) {
    this.topicKey = topicKey;
    this.topicTitle = topicTitle;
    this.hashtag = hashtag || "#法治思辨";
    this.seedThreads = seedThreads || [];

    const tKey = `${this.storagePrefix}_threads_${topicKey}`;
    this.threadsPosts = JSON.parse(localStorage.getItem(tKey) || "null") || this.seedThreads.map((x) => ({ ...x }));
    this.render();
  }

  save() {
    localStorage.setItem(`${this.storagePrefix}_threads_${this.topicKey}`, JSON.stringify(this.threadsPosts));
  }

  setRole(id) {
    this.roleId = id;
    this.render();
  }

  react(idx, field) {
    if (typeof requireVerifiedUser === "function" && !requireVerifiedUser("按讚或互動")) return;
    if (!this.threadsPosts[idx]) return;
    this.threadsPosts[idx][field]++;
    this.save();
    this.render();
  }

  fillQuickLine(idx) {
    const r = getSimRole(this.roleId);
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
      roleId: this.roleId,
      seedThreads: this.seedThreads
    };
    localStorage.setItem("social_full_payload_v1", JSON.stringify(payload));
    window.open(`social-full.html?topic=${encodeURIComponent(this.topicKey)}`, "_blank", "noopener");
  }

  submit(e) {
    e.preventDefault();
    const student = typeof requireVerifiedUser === "function"
      ? requireVerifiedUser("在 Threads 發言討論")
      : (typeof getCurrentStudent === "function" ? getCurrentStudent() : null);
    if (!student) return;

    const input = document.getElementById(`${this.containerId}_input`);
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    const role = getSimRole(this.roleId);
    const displayName = student.isTeacher
      ? `指導老師（飾 ${role.name}）`
      : `${student.classCode} ${student.seat}號 ${student.name}`;

    this.threadsPosts.unshift({
      id: "t-" + Date.now(),
      roleId: this.roleId,
      author: displayName,
      time: "剛剛",
      text,
      likes: 1,
      reposts: 0,
      anger: this.roleId === "troll" ? 3 : 0
    });

    this.save();
    this.render();
    if (typeof showToast === "function") {
      showToast(`已以「${role.name}」身分發佈至 Threads！`);
    }
  }

  reset() {
    if (typeof isTeacherUser === "function" && !isTeacherUser()) {
      if (typeof showToast === "function") showToast("僅教師模式可重置討論串！");
      return;
    }
    if (!confirm("確定要將這個案件的 Threads 模擬討論串重置回初始訊息嗎？")) return;
    localStorage.removeItem(`${this.storagePrefix}_threads_${this.topicKey}`);
    this.threadsPosts = this.seedThreads.map((x) => ({ ...x }));
    this.render();
    if (typeof showToast === "function") showToast("已重置 Threads 討論串");
  }

  exportDocs() {
    if (typeof isTeacherUser === "function" && !isTeacherUser()) {
      if (typeof showToast === "function") showToast("僅教師模式可匯出 Google Docs！");
      return;
    }
    const heat = this.computeHeat();
    const nowStr = new Date().toLocaleString("zh-TW");
    const roleCounts = SOCIAL_SIM_ROLES.map((r) => {
      const cnt = this.threadsPosts.filter((p) => p.roleId === r.id).length;
      return `${r.name}：${cnt} 則`;
    }).join(" ｜ ");
    const rowsHtml = this.threadsPosts.map((p, idx) => {
      const r = getSimRole(p.roleId);
      return `<tr>
        <td>${idx + 1}</td>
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
        <div><strong>匯出時間：</strong>${nowStr} ｜ <strong>總串文數：</strong>${this.threadsPosts.length} 則</div>
        <div><strong>角色分布：</strong>${roleCounts}</div>
      </div>
      <h2>Threads 串文完整紀錄</h2>
      <table>
        <tr>
          <th style="width:6%;">#</th>
          <th style="width:16%;">扮演角色</th>
          <th style="width:18%;">顯示身分</th>
          <th style="width:10%;">時間</th>
          <th style="width:36%;">串文內容</th>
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
    if (typeof isTeacherUser === "function" && !isTeacherUser()) {
      if (typeof showToast === "function") showToast("僅教師模式可匯出！");
      return;
    }
    const heat = this.computeHeat();
    let txt = `【長億高中國中部｜Threads 社群輿論模擬紀錄】\n`;
    txt += `主題：${this.topicTitle}\n標籤：${this.hashtag}｜目前輿論熱度：${heat}°｜共 ${this.threadsPosts.length} 則\n`;
    txt += `====================================================\n\n`;
    this.threadsPosts.forEach((p, i) => {
      const r = getSimRole(p.roleId);
      txt += `${i + 1}. [${r.name}] ${p.author}（${p.time}）\n   ${p.text}\n   (認同 ${p.likes}｜轉發 ${p.reposts}｜炎上 ${p.anger})\n\n`;
    });
    navigator.clipboard.writeText(txt).then(() => {
      if (typeof showToast === "function") showToast("已複製 Threads 紀錄，可直接貼至 Google Docs！");
    });
  }

  _buildSheetsData() {
    const heat = this.computeHeat();
    const headers = ["討論主題", "序號", "扮演角色", "顯示身分/班級座號姓名", "時間", "串文內容", "認同數", "轉發數", "炎上數", "輿論熱度"];
    const rows = this.threadsPosts.map((p, idx) => [
      this.topicTitle,
      idx + 1,
      getSimRole(p.roleId).name,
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
    if (typeof isTeacherUser === "function" && !isTeacherUser()) {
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
    if (typeof isTeacherUser === "function" && !isTeacherUser()) {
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

  computeHeat() {
    let score = 56;
    this.threadsPosts.forEach((p) => {
      score += getSimRole(p.roleId).heatDelta * 0.55;
      if (p.anger > p.likes) score += 2;
    });
    return Math.max(10, Math.min(96, Math.round(score)));
  }

  render() {
    const mount = document.getElementById(this.containerId);
    if (!mount) return;

    const inst = this.instanceName;
    const role = getSimRole(this.roleId);
    const heat = this.computeHeat();
    const heatTitle = heat >= 72
      ? `🔥 高度炎上公審（輿論熱度 ${heat}°）`
      : (heat >= 45 ? `⚡ 立場激烈拉鋸（輿論熱度 ${heat}°）` : `🌿 趨向理性對話（輿論熱度 ${heat}°）`);

    const feedHtml = `
      <div class="platform-topbar">
        <strong>🌀 Threads 公開串文｜${escapeSimHtml(this.hashtag)}</strong>
        <span style="font-size:0.78rem;color:var(--ink-muted);">共 ${this.threadsPosts.length} 則串文</span>
      </div>
      <form class="composer-box" onsubmit="window.${inst}.submit(event)">
        <div style="font-size:0.78rem;color:var(--ink-muted);">
          目前正以 <strong>${role.name}</strong> 立場在 Threads 發言（實名顯示）：
        </div>
        <div class="composer-row">
          <input type="text" id="${this.containerId}_input" class="composer-input" placeholder="寫下這個角色會在 Threads 上發表的看法..." required />
          <button type="submit" class="btn btn-primary">發佈串文</button>
        </div>
      </form>
      <div>
        ${this.threadsPosts.map((p, idx) => {
          const r = getSimRole(p.roleId);
          return `
            <div class="threads-post">
              <div class="thread-avatar ${r.avClass}">${r.avatar}</div>
              <div>
                <div class="thread-head">
                  <span class="thread-author">${escapeSimHtml(p.author)}</span>
                  <span class="thread-role-tag">${r.name}</span>
                  <span class="thread-time">${escapeSimHtml(p.time)}</span>
                </div>
                <div class="thread-body">${escapeSimHtml(p.text)}</div>
                <div class="thread-actions">
                  <button type="button" class="thread-act-btn" onclick="window.${inst}.react(${idx}, 'likes')">🤍 認同 ${p.likes}</button>
                  <button type="button" class="thread-act-btn" onclick="window.${inst}.react(${idx}, 'reposts')">🔁 轉發 ${p.reposts}</button>
                  <button type="button" class="thread-act-btn" onclick="window.${inst}.react(${idx}, 'anger')">🔥 炎上 ${p.anger}</button>
                </div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    const isTeacher = typeof isTeacherUser === "function" && isTeacherUser();
    const fullPageBtn = this.isFullPage
      ? ""
      : `<button type="button" class="btn btn-sm btn-primary" onclick="window.${inst}.openFullPage()" title="在新分頁開啟全版 Threads 輿論討論區">↗ 新開全版討論區</button>`;

    const teacherBoxHtml = isTeacher ? `
      <div style="border-top:1px dashed var(--border-strong);padding-top:12px;margin-top:4px;display:flex;flex-direction:column;gap:6px;">
        <div style="font-size:0.76rem;font-weight:800;color:var(--brass);">🔐 教師專用管理與輸出</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          <button type="button" class="btn btn-sm btn-primary" onclick="window.${inst}.exportDocs()">📝 匯出 Docs</button>
          <button type="button" class="btn btn-sm" onclick="window.${inst}.copyForDocs()">📋 複製貼 Docs</button>
          <button type="button" class="btn btn-sm btn-sage" onclick="window.${inst}.exportSheetsCsv()">📊 匯出 Sheets</button>
          <button type="button" class="btn btn-sm" onclick="window.${inst}.copyForSheetsTsv()">📋 複製貼 Sheets</button>
        </div>
        <button type="button" class="btn btn-sm btn-danger" style="width:100%;" onclick="window.${inst}.reset()">🔐 教師管理：重置本題討論串</button>
      </div>
    ` : "";

    mount.innerHTML = `
      <div class="summary-header" style="border-bottom:none;padding-bottom:8px;margin-bottom:10px;">
        <div>
          <h2 style="font-family:var(--font-serif);font-size:1.28rem;">💬 5 大角色扮演 × Threads 社群輿論模擬現場</h2>
          <p style="font-size:0.85rem;color:var(--ink-muted);">目前討論主題：<strong>${escapeSimHtml(this.topicTitle)}</strong>（須實名驗證通過才能發言互動，觀察輿論溫度如何牽動判決！）</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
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
          <div class="section-label">Threads 輿論即時溫度計</div>
          <div style="font-family:var(--font-serif);font-size:1.05rem;font-weight:700;">${heatTitle}</div>
          <div class="heat-meter-track">
            <div class="heat-needle" style="left:${heat}%;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.74rem;color:var(--ink-muted);margin-bottom:14px;">
            <span>🟢 理性對話</span>
            <span>🟡 分歧拉鋸</span>
            <span>🔴 網路公審炎上</span>
          </div>

          <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px 14px;margin-bottom:14px;font-size:0.83rem;line-height:1.65;">
            <div style="font-weight:800;margin-bottom:4px;color:var(--brass);">目前扮演角色：${role.name}</div>
            <div>${role.guide}</div>
          </div>

          <div style="font-size:0.78rem;font-weight:700;color:var(--ink-muted);margin-bottom:6px;">點選下方靈感句，快速代入角色發言：</div>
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
  }
}
