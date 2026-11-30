/* ==========================================================================
   少年法庭模擬審判工作台 — Interactive Application Logic
   ========================================================================== */

let currentCat = 1;
let currentAgeFilter = "all";
let searchQuery = "";
let selectedCaseId = "1-1";
let selectedGroup = "第1組";
let chosenVerdictIdx = -1;
let chosenConditions = new Set();
let draftReason = "";
let hearingMode = "grid"; // "grid" | "focus"
let activeSpeakerIdx = 0; // 0: youth, 1: victim, 2: officer, 3: prosecutor

let classVerdicts = JSON.parse(localStorage.getItem("youth_court_verdicts_2026") || "[]");

function saveVerdictsStorage() {
  localStorage.setItem("youth_court_verdicts_2026", JSON.stringify(classVerdicts));
}

/* ==========================================================================
   Toast & Subtle Courtroom Sound (Web Audio API)
   ========================================================================== */
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

function playGavelChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(72, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.28, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.19);
  } catch (_) {
    // Ignore audio context restrictions
  }
}

/* ==========================================================================
   Theme, Font Size, Lesson Guide & Legal Reference Modal
   ========================================================================== */
function initPreferences() {
  const savedTheme = localStorage.getItem("youth_court_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  document.getElementById("themeToggleBtn").textContent = savedTheme === "dark" ? "明亮" : "深色";

  const savedFont = localStorage.getItem("youth_court_font") || "normal";
  if (savedFont === "large") {
    document.documentElement.setAttribute("data-font", "large");
    document.getElementById("fontToggleBtn").textContent = "A-";
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("youth_court_theme", next);
  document.getElementById("themeToggleBtn").textContent = next === "dark" ? "明亮" : "深色";
  showToast(next === "dark" ? "已切換為深色投影模式" : "已切換為明亮法典模式");
}

function toggleFontSize() {
  const isLarge = document.documentElement.getAttribute("data-font") === "large";
  if (isLarge) {
    document.documentElement.removeAttribute("data-font");
    localStorage.setItem("youth_court_font", "normal");
    document.getElementById("fontToggleBtn").textContent = "A+";
    showToast("已切換為標準字體");
  } else {
    document.documentElement.setAttribute("data-font", "large");
    localStorage.setItem("youth_court_font", "large");
    document.getElementById("fontToggleBtn").textContent = "A-";
    showToast("已切換為課堂投影大字體");
  }
}

function toggleLessonGuide() {
  const panel = document.getElementById("lessonPanel");
  const btn = document.getElementById("lessonToggleBtn");
  const icon = document.getElementById("lessonToggleIcon");
  const collapsed = panel.classList.toggle("collapsed");
  btn.setAttribute("aria-expanded", String(!collapsed));
  icon.textContent = collapsed ? "展開 ▼" : "收合 ▲";
}

function openLawModal() {
  document.getElementById("lawModal").classList.add("open");
}

function closeLawModal() {
  document.getElementById("lawModal").classList.remove("open");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeLawModal();
});

/* ==========================================================================
   Classroom Countdown Timer
   ========================================================================== */
let secondsLeft = 900;
let timerInterval = null;

function renderTimer() {
  const display = document.getElementById("timerDisplay");
  const m = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const s = String(secondsLeft % 60).padStart(2, "0");
  display.textContent = `${m}:${s}`;
  display.classList.toggle("urgent", secondsLeft > 0 && secondsLeft <= 30);
}

function setTimer(mins, autoStart = false) {
  clearInterval(timerInterval);
  timerInterval = null;
  secondsLeft = mins * 60;
  document.getElementById("timerToggleBtn").textContent = "開始";
  renderTimer();
  if (autoStart) toggleTimer();
}

function toggleTimer() {
  const btn = document.getElementById("timerToggleBtn");
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    btn.textContent = "繼續";
  } else {
    if (secondsLeft === 0) secondsLeft = 120;
    btn.textContent = "暫停";
    timerInterval = setInterval(() => {
      if (secondsLeft > 0) {
        secondsLeft--;
        renderTimer();
        if (secondsLeft === 0) {
          clearInterval(timerInterval);
          timerInterval = null;
          btn.textContent = "時間到";
          playGavelChime();
          showToast("計時結束！請主審法官主持下一階段。");
        }
      }
    }, 1000);
  }
}

/* ==========================================================================
   Filtering, Search & Case List
   ========================================================================== */
function renderCategories() {
  const grid = document.getElementById("categoryGrid");
  const isCatActiveMode = currentAgeFilter === "all" && !searchQuery;
  grid.innerHTML = CATEGORIES.map((c) => {
    const active = isCatActiveMode && currentCat === c.id;
    const barWidth = Math.min(100, Math.round((c.weight / 24) * 100));
    return `
      <button class="cat-pill ${active ? "active" : ""}" onclick="selectCategory(${c.id})">
        <div class="cat-pill-top">
          <span class="cat-name">${c.id}. ${c.name}</span>
          <span class="cat-pct">${c.pct}</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width:${barWidth}%"></div>
        </div>
      </button>
    `;
  }).join("");
}

function selectCategory(catId) {
  currentCat = catId;
  currentAgeFilter = "all";
  searchQuery = "";
  document.getElementById("caseSearchInput").value = "";
  updateAgeButtons();
  const filtered = getFilteredCases();
  if (filtered.length) selectCase(filtered[0].id, false);
  renderCategories();
  renderCaseList();
  renderBench();
}

function filterAge(type) {
  currentAgeFilter = type;
  updateAgeButtons();
  const filtered = getFilteredCases();
  if (filtered.length && !filtered.some((c) => c.id === selectedCaseId)) {
    selectedCaseId = filtered[0].id;
    resetDeliberationDraft();
  }
  renderCategories();
  renderCaseList();
  renderBench();
}

function handleSearch(val) {
  searchQuery = val.trim().toLowerCase();
  const filtered = getFilteredCases();
  if (filtered.length && !filtered.some((c) => c.id === selectedCaseId)) {
    selectedCaseId = filtered[0].id;
    resetDeliberationDraft();
  }
  renderCategories();
  renderCaseList();
  renderBench();
}

function updateAgeButtons() {
  ["all", "minor", "adult"].forEach((k) => {
    document.getElementById(`age-${k}`).classList.toggle("active", currentAgeFilter === k);
  });
}

function getFilteredCases() {
  let list = CASES_DATA;
  if (searchQuery) {
    list = list.filter((c) =>
      c.id.toLowerCase().includes(searchQuery) ||
      c.title.toLowerCase().includes(searchQuery) ||
      c.catName.toLowerCase().includes(searchQuery) ||
      c.fact.toLowerCase().includes(searchQuery) ||
      c.lawTag.toLowerCase().includes(searchQuery)
    );
    if (currentAgeFilter === "minor") list = list.filter((c) => !c.isAdult);
    if (currentAgeFilter === "adult") list = list.filter((c) => c.isAdult);
    return list;
  }
  if (currentAgeFilter === "minor") return list.filter((c) => !c.isAdult);
  if (currentAgeFilter === "adult") return list.filter((c) => c.isAdult);
  return list.filter((c) => c.catId === currentCat);
}

function renderCaseList() {
  const listEl = document.getElementById("caseList");
  const countEl = document.getElementById("caseCountLabel");
  const statusEl = document.getElementById("filterStatusLabel");
  const cases = getFilteredCases();

  countEl.textContent = `顯示 ${cases.length} 筆案件`;
  if (searchQuery) {
    statusEl.textContent = `搜尋：「${searchQuery}」`;
  } else if (currentAgeFilter === "minor") {
    statusEl.textContent = "15–17歲《少事法》";
  } else if (currentAgeFilter === "adult") {
    statusEl.textContent = "18歲成年邊界";
  } else {
    const cat = CATEGORIES.find((c) => c.id === currentCat);
    statusEl.textContent = cat ? `第${cat.id}類：${cat.name}` : "";
  }

  if (!cases.length) {
    listEl.innerHTML = `<div class="empty-state" style="padding:24px 14px;">查無符合條件的案件，請嘗試其他關鍵字。</div>`;
    return;
  }

  listEl.innerHTML = cases.map((c) => `
    <div class="case-card ${c.id === selectedCaseId ? "selected" : ""}" onclick="selectCase('${c.id}')">
      <div class="case-card-top">
        <span class="case-id">案號 ${c.id}｜${c.catName.split("：")[1]}</span>
        <span class="age-tag ${c.isAdult ? "age-adult" : "age-minor"}">${c.age}歲${c.isAdult ? " 成年" : " 少年"}</span>
      </div>
      <h4>${c.title}</h4>
      <p>${escapeHtml(formatFactSnippet(c.fact))}</p>
    </div>
  `).join("");
}

function formatFactSnippet(fact) {
  const lines = fact.split("\n").map((l) => l.trim()).filter(Boolean);
  const storyLine = lines.find((l) => l.startsWith("【人物與經過】")) || lines[0] || "";
  return storyLine.replace(/^【[^】]+】/, "").trim();
}

function formatFactHtml(fact) {
  const lines = fact.split("\n").map((l) => l.trim()).filter(Boolean);
  return lines.map((line) => {
    if (line.startsWith("【時間與地點】")) {
      const content = escapeHtml(line.replace("【時間與地點】", "").trim());
      return `<div class="fact-dateline"><span class="fact-dateline-tag">時間與地點</span><span>${content}</span></div>`;
    }
    if (line.startsWith("【人物與經過】")) {
      const content = escapeHtml(line.replace("【人物與經過】", "").trim());
      return `<p class="fact-para">${content}</p>`;
    }
    return `<p class="fact-para">${escapeHtml(line)}</p>`;
  }).join("");
}

function resetDeliberationDraft() {
  chosenVerdictIdx = -1;
  chosenConditions.clear();
  draftReason = "";
  activeSpeakerIdx = 0;
}

function selectCase(id, doRender = true) {
  selectedCaseId = id;
  resetDeliberationDraft();
  if (doRender) {
    renderCaseList();
    renderBench();
  }
}

function pickRandomCase() {
  const pool = CASES_DATA.filter((c) => c.id !== selectedCaseId);
  const rand = pool[Math.floor(Math.random() * pool.length)];
  currentAgeFilter = "all";
  searchQuery = "";
  document.getElementById("caseSearchInput").value = "";
  currentCat = rand.catId;
  selectedCaseId = rand.id;
  resetDeliberationDraft();
  updateAgeButtons();
  renderCategories();
  renderCaseList();
  renderBench();

  const bench = document.getElementById("courtBench");
  bench.classList.remove("shuffling");
  void bench.offsetWidth;
  bench.classList.add("shuffling");
  playGavelChime();
  showToast(`已隨機抽中：案號 ${rand.id}《${rand.title}》`);
}

/* ==========================================================================
   Courtroom Bench & Interactive Hearing Perspectives
   ========================================================================== */
function setHearingMode(mode) {
  hearingMode = mode;
  renderBench();
}

function setActiveSpeaker(idx) {
  activeSpeakerIdx = idx;
  renderBench();
}

function renderBench() {
  const c = CASES_DATA.find((item) => item.id === selectedCaseId) || CASES_DATA[0];
  const bench = document.getElementById("courtBench");
  const submittedGroups = new Set(classVerdicts.map((v) => v.group));

  const roles = [
    { key: "youth", css: "role-youth", title: "少年與辯護輔佐人", pillar: "情｜處境與動機", text: c.youth },
    { key: "victim", css: "role-victim", title: "被害人與家屬", pillar: "理｜創傷與損害填補", text: c.victim },
    { key: "officer", css: "role-officer", title: "少年調查官", pillar: "矯｜再犯風險與資源", text: c.officer },
    { key: "prosecutor", css: "role-prosecutor", title: "檢察官／社會公益", pillar: "法｜治安底線與預防", text: c.prosecutor }
  ];

  let perspectivesHTML = "";
  if (hearingMode === "focus") {
    const r = roles[activeSpeakerIdx];
    perspectivesHTML = `
      <div class="role-tabs">
        ${roles.map((role, i) => `
          <button class="btn btn-sm ${activeSpeakerIdx === i ? "btn-primary" : ""}" onclick="setActiveSpeaker(${i})">
            ${i + 1}. ${role.title}
          </button>
        `).join("")}
      </div>
      <div class="perspectives-grid focus-mode">
        <div class="role-card ${r.css}">
          <div class="role-card-head">
            <h4>${r.title}</h4>
            <span class="role-pillar">${r.pillar}</span>
          </div>
          <p>${r.text}</p>
          <div class="focus-speaker-bar">
            <button class="btn btn-sm" onclick="setTimer(2, true)">⏱ 啟動 2 分鐘陳述計時</button>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-sm" onclick="setActiveSpeaker((activeSpeakerIdx + 3) % 4)">◀ 上一方</button>
              <button class="btn btn-sm btn-primary" onclick="setActiveSpeaker((activeSpeakerIdx + 1) % 4)">下一位陳述 ▶</button>
            </div>
          </div>
        </div>
      </div>
    `;
  } else {
    perspectivesHTML = `
      <div class="perspectives-grid">
        ${roles.map((r) => `
          <div class="role-card ${r.css}">
            <div class="role-card-head">
              <h4>${r.title}</h4>
              <span class="role-pillar">${r.pillar}</span>
            </div>
            <p>${r.text}</p>
          </div>
        `).join("")}
      </div>
    `;
  }

  const liveScoreText = chosenVerdictIdx >= 0
    ? `預估光譜：${computeSpectrumScore(chosenVerdictIdx, chosenConditions.size)} 分（${getStanceMeta(computeSpectrumScore(chosenVerdictIdx, chosenConditions.size)).shortLabel}）`
    : "尚未選擇裁判主文";

  bench.innerHTML = `
    <div class="bench-header">
      <div class="bench-meta-row">
        <div class="bench-badges">
          <span class="badge badge-brass">案號 ${c.id}｜${c.catName}</span>
          <span class="badge ${c.isAdult ? "age-adult" : "age-minor"}">
            行為人年齡：${c.age} 歲（${c.isAdult ? "滿18歲完全刑事責任能力" : "14–17歲限制責任能力"}）
          </span>
        </div>
        <span style="font-size:0.78rem;color:var(--ink-muted);font-family:var(--font-mono);">${c.rank}</span>
      </div>
      <h2>${c.title}</h2>
      <div class="law-strip">適用法制量尺：${c.lawTag}</div>
    </div>

    <div class="fact-dossier">
      <div class="section-label">客觀案情卷宗（中立事實報導）</div>
      ${formatFactHtml(c.fact)}
    </div>

    <div class="hearing-header">
      <h3>四方立場與情理法衝突</h3>
      <div class="segmented">
        <button class="${hearingMode === "grid" ? "active" : ""}" onclick="setHearingMode('grid')">四方全覽</button>
        <button class="${hearingMode === "focus" ? "active" : ""}" onclick="setHearingMode('focus')">開庭焦點模式</button>
      </div>
    </div>

    ${perspectivesHTML}

    <div class="judge-panel">
      <div class="judge-top-row">
        <h3>學生合議庭裁判模擬器</h3>
        <div class="group-selector-wrap">
          <label for="groupSelect" style="color:var(--ink-secondary);font-weight:700;">宣判組別：</label>
          <select id="groupSelect" onchange="selectedGroup = this.value">
            ${GROUPS.map((g) => `
              <option value="${g}" ${selectedGroup === g ? "selected" : ""}>
                ${g}合議庭${submittedGroups.has(g) ? " ✓ 已登錄" : ""}
              </option>
            `).join("")}
          </select>
        </div>
      </div>

      <div class="verdict-options">
        ${VERDICT_OPTIONS.map((v, idx) => `
          <button class="verdict-btn ${chosenVerdictIdx === idx ? "chosen" : ""}" onclick="chooseVerdict(${idx})">
            <div class="verdict-btn-top">
              <span class="verdict-title">${v.code}. ${v.title}</span>
            </div>
            <div class="verdict-meta">
              <span>${v.law}</span>
              <span><span class="camp-dot dot-${v.camp}"></span>${v.tag}</span>
            </div>
          </button>
        `).join("")}
      </div>

      <div class="conditions-header">
        <span>附帶修復式正義與矯正條件（可複選，每項使光譜往修復端微調 2 分，上限 8 分）：</span>
        <span class="live-score-badge">${liveScoreText}</span>
      </div>
      <div class="conditions-wrap">
        ${REPAIR_CONDITIONS.map((cond, idx) => `
          <span class="cond-chip ${chosenConditions.has(cond) ? "active" : ""}" onclick="toggleCondition(${idx})">
            ${chosenConditions.has(cond) ? "✓" : "+"} ${cond}
          </span>
        `).join("")}
      </div>

      <div class="prompt-chips" aria-label="判決理由引導句">
        ${REASON_PROMPTS.map((p, i) => `
          <button type="button" class="prompt-chip" onclick="appendReasonPrompt(${i})">+ 套用觀點 ${i + 1}</button>
        `).join("")}
      </div>

      <textarea
        id="reasonInput"
        placeholder="請輸入合議庭判決理由（例如：為何兼顧少年更生與被害人正義？如何避免再犯？）..."
        oninput="draftReason = this.value"
      >${escapeHtml(draftReason)}</textarea>

      <div class="judge-actions">
        <button class="btn btn-sage" onclick="submitToClassSummary()">登錄至全班判決總表</button>
        <button class="btn btn-primary" onclick="generateVerdict()">預覽正式裁定書</button>
        <button class="btn" onclick="copyVerdict()">複製本組裁定書</button>
      </div>

      <div class="decree-preview" id="decreePreview">
        <div class="decree-header">
          <h4 id="decreeTitle">模擬少年法庭裁定書</h4>
          <div class="decree-sub" id="decreeSub"></div>
        </div>
        <div class="decree-body" id="decreeBody"></div>
        <div class="decree-seal">模擬少年<br/>法庭之印</div>
      </div>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function chooseVerdict(idx) {
  chosenVerdictIdx = idx;
  renderBench();
}

function toggleCondition(idx) {
  const cond = REPAIR_CONDITIONS[idx];
  if (chosenConditions.has(cond)) chosenConditions.delete(cond);
  else chosenConditions.add(cond);
  renderBench();
}

function appendReasonPrompt(idx) {
  const snippet = REASON_PROMPTS[idx];
  draftReason = draftReason ? `${draftReason.trim()} ${snippet}` : snippet;
  const textarea = document.getElementById("reasonInput");
  if (textarea) {
    textarea.value = draftReason;
    textarea.focus();
  }
}

function computeSpectrumScore(verdictIdx, condCount) {
  const base = VERDICT_OPTIONS[verdictIdx].score;
  return Math.max(0, Math.min(100, base - Math.min(8, condCount * 2)));
}

function getStanceMeta(score) {
  if (score <= 35) return { label: "修復保護派", shortLabel: "修復保護", css: "stance-restorative", camp: "restorative" };
  if (score <= 69) return { label: "折衷平衡派", shortLabel: "折衷平衡", css: "stance-balanced", camp: "balanced" };
  return { label: "嚴懲防衛派", shortLabel: "嚴懲防衛", css: "stance-punitive", camp: "punitive" };
}

function buildDecreeText(c) {
  const reason = draftReason.trim() || "合議庭綜合考量行為人年齡、成長處境、犯後態度及被害人損害填補，作出兼顧矯正與社會正義之裁定。";
  const verdict = chosenVerdictIdx >= 0 ? VERDICT_OPTIONS[chosenVerdictIdx].text : "尚未選擇主文（請點選上方處分選項）";
  const conds = chosenConditions.size ? Array.from(chosenConditions).join("、") : "無額外附帶條件";

  return `案號／案類：${c.id}｜${c.catName}（${c.title}）
行為人年齡：${c.age} 歲（${c.isAdult ? "已滿18歲，適用一般刑法" : "未滿18歲，適用少年事件處理法"}）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【主文處分】
${verdict}

【附帶修復與矯正條件】
${conds}

【合議庭理由】
${reason}`;
}

function generateVerdict() {
  const c = CASES_DATA.find((item) => item.id === selectedCaseId);
  const preview = document.getElementById("decreePreview");
  document.getElementById("decreeTitle").textContent = c.isAdult ? "模擬地方法院刑事判決書" : "模擬少年法庭保護處分裁定書";
  document.getElementById("decreeSub").textContent = `${selectedGroup}合議庭宣示｜中華民國 115 年度少模擬字第 ${c.id} 號`;
  document.getElementById("decreeBody").textContent = buildDecreeText(c);
  preview.classList.add("visible");
}

function copyVerdict() {
  const c = CASES_DATA.find((item) => item.id === selectedCaseId);
  generateVerdict();
  const header = `【${c.isAdult ? "模擬地方法院刑事判決書" : "模擬少年法庭裁定書"}｜${selectedGroup}合議庭】\n`;
  navigator.clipboard.writeText(header + buildDecreeText(c)).then(() => {
    showToast(`已複製 ${selectedGroup} 裁定書至剪貼簿`);
  });
}

function submitToClassSummary() {
  if (chosenVerdictIdx < 0) {
    showToast("請先點選一項「裁判主文」再登錄至全班總表！");
    return;
  }
  const c = CASES_DATA.find((item) => item.id === selectedCaseId);
  const reason = draftReason.trim() || "合議庭綜合考量行為人年齡、成長處境、犯後態度及被害人損害填補，作出兼顧矯正與社會正義之裁定。";
  const condArr = Array.from(chosenConditions);
  const score = computeSpectrumScore(chosenVerdictIdx, condArr.length);

  const entry = {
    group: selectedGroup,
    caseId: c.id,
    catName: c.catName,
    caseTitle: c.title,
    age: c.age,
    isAdult: c.isAdult,
    verdictText: VERDICT_OPTIONS[chosenVerdictIdx].text,
    conditions: condArr,
    reason: reason,
    score: score,
    timestamp: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })
  };

  const existingIdx = classVerdicts.findIndex((v) => v.group === selectedGroup);
  if (existingIdx >= 0) classVerdicts[existingIdx] = entry;
  else classVerdicts.push(entry);

  classVerdicts.sort((a, b) => a.group.localeCompare(b.group, "zh-Hant"));
  saveVerdictsStorage();
  renderBench();
  renderClassSummary();
  playGavelChime();
  showToast(`已成功登錄 ${selectedGroup} 判決（光譜 ${score} 分）`);

  document.getElementById("classSummarySection").scrollIntoView({ behavior: "smooth" });
}

/* ==========================================================================
   Class Summary & Multi-Pin Judicial Spectrum
   ========================================================================== */
function highlightGroupCard(groupName) {
  document.querySelectorAll(".group-result-card").forEach((card) => {
    const match = card.getAttribute("data-group") === groupName;
    card.classList.toggle("highlighted", match);
    if (match) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

function renderClassSummary() {
  const grid = document.getElementById("groupVerdictsGrid");
  const pinsLayer = document.getElementById("groupPinsLayer");
  const jumpBtn = document.getElementById("jumpSummaryBtn");
  jumpBtn.textContent = `全班總表 (${classVerdicts.length}組)`;

  let restCount = 0, balCount = 0, punCount = 0, totalScore = 0;

  classVerdicts.forEach((item) => {
    totalScore += item.score;
    const meta = getStanceMeta(item.score);
    if (meta.camp === "restorative") restCount++;
    else if (meta.camp === "balanced") balCount++;
    else punCount++;
  });

  document.getElementById("countRestorative").textContent = `${restCount} 組`;
  document.getElementById("countBalanced").textContent = `${balCount} 組`;
  document.getElementById("countPunitive").textContent = `${punCount} 組`;

  const total = classVerdicts.length;
  document.getElementById("ratioRestorative").style.width = total ? `${(restCount / total) * 100}%` : "0%";
  document.getElementById("ratioBalanced").style.width = total ? `${(balCount / total) * 100}%` : "0%";
  document.getElementById("ratioPunitive").style.width = total ? `${(punCount / total) * 100}%` : "0%";

  const needle = document.getElementById("spectrumNeedle");
  const needleText = document.getElementById("needleScoreText");
  const avgLabel = document.getElementById("spectrumAvgLabel");

  if (total === 0) {
    needle.style.left = "50%";
    needleText.textContent = "平均 50 分";
    avgLabel.textContent = "尚無登錄判決（請各組於上方裁量器登錄）";
    pinsLayer.innerHTML = "";
    grid.innerHTML = `
      <div class="empty-state">
        <div style="font-family:var(--font-serif);font-size:1.05rem;font-weight:700;color:var(--ink);margin-bottom:6px;">
          目前尚未有任何組別登錄判決結果
        </div>
        <div style="font-size:0.85rem;">
          請各組在上方「學生合議庭裁判模擬器」選擇組別、處分主文與理由後點擊「登錄至全班判決總表」，或點擊右上角「載入示範數據」預覽效果。
        </div>
      </div>`;
    return;
  }

  const avg = Math.round(totalScore / total);
  const avgMeta = getStanceMeta(avg);
  needle.style.left = `${avg}%`;
  needleText.textContent = `平均 ${avg} 分`;
  avgLabel.textContent = `全班平均指數：${avg} 分（整體偏向：${avgMeta.label}）`;

  // Plot individual group pins along the spectrum bar
  pinsLayer.innerHTML = classVerdicts.map((v) => {
    const num = v.group.replace(/[^0-9]/g, "") || "?";
    return `
      <button
        type="button"
        class="group-pin"
        style="left:${v.score}%;"
        title="${v.group}｜${v.caseTitle}｜${v.score}分"
        onclick="highlightGroupCard('${v.group}')"
      >G${num}</button>
    `;
  }).join("");

  grid.innerHTML = classVerdicts.map((v, idx) => {
    const meta = getStanceMeta(v.score);
    return `
      <div class="group-result-card" data-group="${v.group}">
        <div>
          <div class="group-card-head">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="group-badge">${v.group}</span>
              <span class="stance-pill ${meta.css}">${meta.label}（${v.score}分）</span>
            </div>
            <button class="btn btn-sm" onclick="deleteGroupVerdict(${idx})" title="刪除此組紀錄">✕</button>
          </div>
          <div class="group-case-title">
            案號 ${v.caseId}｜${v.caseTitle}（${v.age}歲）
          </div>
          <div class="group-verdict-box">
            <strong>裁判主文：</strong>${v.verdictText}
          </div>
          <div class="group-conds">
            <strong>附帶條件：</strong>${v.conditions.length ? v.conditions.join("、") : "無"}
          </div>
        </div>
        <div class="group-reason">
          <strong>判決理由：</strong>${escapeHtml(v.reason)}
        </div>
      </div>
    `;
  }).join("");
}

function deleteGroupVerdict(idx) {
  const removed = classVerdicts.splice(idx, 1)[0];
  saveVerdictsStorage();
  renderBench();
  renderClassSummary();
  if (removed) showToast(`已刪除 ${removed.group} 的判決紀錄`);
}

function clearAllVerdicts() {
  if (!classVerdicts.length) return;
  if (confirm("確定要清空全班所有組別的判決紀錄嗎？")) {
    classVerdicts = [];
    saveVerdictsStorage();
    renderBench();
    renderClassSummary();
    showToast("已清空全班判決紀錄");
  }
}

function loadDemoVerdicts() {
  classVerdicts = [
    {
      group: "第1組", caseId: "1-1", catName: "第1類：詐欺罪",
      caseTitle: "偏鄉隔代教養的「高薪打工」陷阱", age: 16, isAdult: false,
      verdictText: "訓誡，並予以假日生活輔導 3–10 次（第42條第1項第1款）",
      conditions: ["向被害人正式寫信／當庭道歉", "擬定打工分期賠償計畫（父母連帶）"],
      reason: "阿豪為籌洗腎阿嬤醫藥費遭詐騙集團利用，惡性非深，應以假日輔導與社福介入取代重罰，避免貼標籤。",
      score: 21
    },
    {
      group: "第2組", caseId: "1-1", catName: "第1類：詐欺罪",
      caseTitle: "偏鄉隔代教養的「高薪打工」陷阱", age: 16, isAdult: false,
      verdictText: "交付保護管束（最長3年），並命為勞動服務（第42條第1項第2款）",
      conditions: ["向被害人正式寫信／當庭道歉", "擬定打工分期賠償計畫（父母連帶）", "禁止深夜外出與接觸特定同儕"],
      reason: "同情其孝心，但退休老師60萬積蓄歸零同樣令人心痛；保護管束搭配分期賠償才能兼顧被害人正義。",
      score: 42
    },
    {
      group: "第3組", caseId: "3-1", catName: "第3類：一般傷害罪",
      caseTitle: "長期遭言語霸凌後的「美工刀反擊」", age: 15, isAdult: false,
      verdictText: "交付保護管束（最長3年），並命為勞動服務（第42條第1項第2款）",
      conditions: ["強制接受心理諮商／創傷輔導", "父母須接受親職教育課程"],
      reason: "阿凱長期遭霸凌求助無門才失控反擊，應強制心理創傷諮商並追究校園輔導責任，同時建立不能持利器傷人界線。",
      score: 44
    },
    {
      group: "第4組", caseId: "9-1", catName: "第9類：公共危險罪",
      caseTitle: "深夜跑山壓車撞傷晨運老農", age: 17, isAdult: false,
      verdictText: "令入感化教育處所施以感化教育（第42條第1項第4款）",
      conditions: ["擬定打工分期賠償計畫（父母連帶）", "父母須接受親職教育課程"],
      reason: "為拍抖音無照逆向競速導致老農終身坐輪椅，行為極端自私且後果不可逆，必須施以感化教育深刻反省。",
      score: 78
    }
  ];
  saveVerdictsStorage();
  renderBench();
  renderClassSummary();
  showToast("已載入 4 組對比示範數據");
}

function exportAllVerdicts() {
  if (!classVerdicts.length) {
    showToast("目前尚無任何組別判決紀錄可匯出！");
    return;
  }
  const avg = Math.round(classVerdicts.reduce((s, v) => s + v.score, 0) / classVerdicts.length);
  const avgMeta = getStanceMeta(avg);
  let report = `【少年法庭模擬審判｜全班各組判決結果與光譜比較報告】\n`;
  report += `總計組數：${classVerdicts.length} 組｜全班平均光譜指數：${avg} 分（${avgMeta.label}）\n`;
  report += `====================================================\n\n`;
  classVerdicts.forEach((v) => {
    const meta = getStanceMeta(v.score);
    report += `■ ${v.group}｜${meta.label}（${v.score}分）\n`;
    report += `  審理案件：案號 ${v.caseId}《${v.caseTitle}》（${v.age}歲）\n`;
    report += `  裁判主文：${v.verdictText}\n`;
    report += `  附帶條件：${v.conditions.length ? v.conditions.join("、") : "無"}\n`;
    report += `  判決理由：${v.reason}\n\n`;
  });
  navigator.clipboard.writeText(report).then(() => {
    showToast("已將全班各組判決比較報告複製到剪貼簿！");
  });
}

// Initialize
initPreferences();
renderTimer();
renderCategories();
renderCaseList();
renderBench();
renderClassSummary();
