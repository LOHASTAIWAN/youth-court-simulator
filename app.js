/* ==========================================================================
   少年法庭模擬審判工作台 — Interactive Application Logic
   支援：301–312 實名報到、男生組／女生組合議庭、全班一人一票白板姓名牆
   ========================================================================== */

let currentCat = 1;
let currentAgeFilter = "all";
let searchQuery = "";
let selectedCaseId = "1-1";
let selectedGroup = "男生組";
let chosenVerdictIdx = -1;
let chosenConditions = new Set();
let draftReason = "";
let hearingMode = "grid"; // "grid" | "focus"
let activeSpeakerIdx = 0;

// 個人投票暫存狀態
let myVoteGuilty = null; // true (有罪/成立) | false (無罪/不付審理)
let myVoteSentenceIdx = -1; // 0..5
let myVoteReason = "";

let classVerdicts = JSON.parse(localStorage.getItem("youth_court_verdicts_v2") || "[]");
let allCaseVotes = JSON.parse(localStorage.getItem("youth_court_jury_votes_2026") || "{}");

function saveVerdictsStorage() {
  localStorage.setItem("youth_court_verdicts_v2", JSON.stringify(classVerdicts));
}

function saveVotesStorage() {
  localStorage.setItem("youth_court_jury_votes_2026", JSON.stringify(allCaseVotes));
}

function onStudentAuthChanged(student) {
  if (student && !student.isTeacher) {
    selectedGroup = student.group;
  }
  loadMyExistingVoteForCase();
  renderBench();
  renderWhiteboardSection();
}

/* ==========================================================================
   Toast & Subtle Courtroom Sound (Web Audio API)
   ========================================================================== */
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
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
  if (!display) return;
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
   三節課指定案件（每節最多5案）× 自由瀏覽開關 × 案件編號 (#01–#30)
   ========================================================================== */
const COURSE_CONFIG_KEY = "youth_court_course_config_v1";
const DEFAULT_COURSE_CONFIG = {
  lessons: {
    1: ["1-1", "1-2", "2-1", "3-1", "4-1"],
    2: ["5-1", "6-1", "7-1", "8-1", "9-1"],
    3: ["1-3", "3-3", "7-3", "9-2", "10-1"]
  },
  freeBrowseAllowed: false
};

function getCaseSeq(caseId) {
  const idx = CASES_DATA.findIndex((c) => c.id === caseId);
  return idx >= 0 ? String(idx + 1).padStart(2, "0") : "00";
}

function loadCourseConfig() {
  // 支援老師分享的 ?cfg= 同步連結，自動匯入三節課指定案件與自由瀏覽開關
  try {
    const cfgParam = new URLSearchParams(window.location.search).get("cfg");
    if (cfgParam) {
      const decoded = JSON.parse(decodeURIComponent(atob(cfgParam)));
      if (decoded && decoded.lessons) {
        const clean = {
          lessons: {
            1: (decoded.lessons[1] || []).slice(0, 5),
            2: (decoded.lessons[2] || []).slice(0, 5),
            3: (decoded.lessons[3] || []).slice(0, 5)
          },
          freeBrowseAllowed: Boolean(decoded.freeBrowseAllowed)
        };
        localStorage.setItem(COURSE_CONFIG_KEY, JSON.stringify(clean));
        return clean;
      }
    }
  } catch (_) {}

  try {
    const raw = localStorage.getItem(COURSE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.lessons) return parsed;
    }
  } catch (_) {}
  return JSON.parse(JSON.stringify(DEFAULT_COURSE_CONFIG));
}

let courseConfig = loadCourseConfig();
// 關鍵規則：頁面載入／重整首頁當下的快照！老師打開「自由瀏覽」後，學生須點左上角回首頁或重整首頁才會看到開關
const pageLoadedFreeBrowseAllowed = Boolean(courseConfig.freeBrowseAllowed);
let activeLesson = 1; // 1 | 2 | 3
let studentFreeBrowseOn = false;
let teacherEditingLesson = 1;
let teacherDraftConfig = null;

function isFreeBrowseActive() {
  if (typeof isTeacherUser === "function" && isTeacherUser()) return studentFreeBrowseOn;
  return pageLoadedFreeBrowseAllowed && studentFreeBrowseOn;
}

function getAllowedCasesPool() {
  if (isFreeBrowseActive()) return CASES_DATA;
  const ids = (courseConfig.lessons && courseConfig.lessons[activeLesson]) || [];
  const pool = CASES_DATA.filter((c) => ids.includes(c.id));
  return pool.length ? pool : CASES_DATA.slice(0, 5);
}

function selectActiveLesson(lessonNum) {
  activeLesson = lessonNum;
  studentFreeBrowseOn = false;
  currentAgeFilter = "all";
  searchQuery = "";
  const searchEl = document.getElementById("caseSearchInput");
  if (searchEl) searchEl.value = "";
  updateAgeButtons();
  const pool = getAllowedCasesPool();
  if (pool.length) {
    currentCat = pool[0].catId;
    selectedCaseId = pool[0].id;
    resetDeliberationDraft();
  }
  renderCourseLessonBar();
  syncLessonOnlyVisibility();
  renderCategories();
  renderCaseList();
  renderBench();
  renderWhiteboardSection();
}

function toggleStudentFreeBrowse(checked) {
  studentFreeBrowseOn = Boolean(checked);
  currentAgeFilter = "all";
  updateAgeButtons();
  const pool = getAllowedCasesPool();
  if (pool.length && !pool.some((c) => c.id === selectedCaseId)) {
    currentCat = pool[0].catId;
    selectedCaseId = pool[0].id;
    resetDeliberationDraft();
  }
  renderCourseLessonBar();
  syncLessonOnlyVisibility();
  renderCategories();
  renderCaseList();
  renderBench();
  renderWhiteboardSection();
  showToast(studentFreeBrowseOn ? `已開啟自由瀏覽：可瀏覽全部 ${CASES_DATA.length} 個案件` : `已切回「第${["","一","二","三"][activeLesson]}節課」指定案件`);
}

function goHomeRefresh(e) {
  if (e) e.preventDefault();
  window.location.href = "index.html";
}

function renderCourseLessonBar() {
  const bar = document.getElementById("courseLessonBar");
  if (!bar) return;
  const teacher = typeof isTeacherUser === "function" && isTeacherUser();
  const canSeeFreeSwitch = teacher || pageLoadedFreeBrowseAllowed;
  const lessonNames = { 1: "第一節課", 2: "第二節課", 3: "第三節課" };
  const totalCases = CASES_DATA.length;

  bar.innerHTML = `
    <div class="course-tabs">
      <span style="font-weight:800;font-size:0.86rem;color:var(--navy);">📚 指定課程：</span>
      ${[1, 2, 3].map((n) => {
        const cnt = ((courseConfig.lessons && courseConfig.lessons[n]) || []).length;
        const active = !isFreeBrowseActive() && activeLesson === n;
        return `<button type="button" class="course-tab-btn ${active ? "active" : ""}" onclick="selectActiveLesson(${n})">${lessonNames[n]}（${cnt} 案）</button>`;
      }).join("")}
    </div>
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
      ${canSeeFreeSwitch ? `
        <label class="free-browse-switch" title="切換是否自由瀏覽全部 ${totalCases} 個案例">
          <input type="checkbox" ${studentFreeBrowseOn ? "checked" : ""} onchange="toggleStudentFreeBrowse(this.checked)" />
          <span>🌐 自由瀏覽全部 ${totalCases} 案${studentFreeBrowseOn ? "（開啟中）" : ""}</span>
        </label>
      ` : `
        <span style="font-size:0.78rem;color:var(--ink-muted);">目前僅開放老師指定的 3 節課案件（老師開放自由瀏覽後，點左上角圖示重整首頁即顯示開關）</span>
      `}
      ${teacher ? `<button type="button" class="btn btn-sm btn-primary" onclick="openCourseSettingsModal()">⚙️ 修改 3 節課／自由瀏覽</button>` : ""}
    </div>
  `;
}

/* ==========================================================================
   Filtering, Search & Case List
   ========================================================================== */
function renderCategories() {
  const grid = document.getElementById("categoryGrid");
  const pool = getAllowedCasesPool();
  const freeMode = isFreeBrowseActive();
  const isCatActiveMode = currentAgeFilter === "all" && !searchQuery;

  grid.innerHTML = CATEGORIES.map((c) => {
    const countInPool = pool.filter((item) => item.catId === c.id).length;
    const locked = !freeMode && countInPool === 0;
    const active = isCatActiveMode && currentCat === c.id && (!locked);
    const barWidth = Math.min(100, Math.round((c.weight / 24) * 100));
    const rightText = freeMode ? c.pct : (countInPool > 0 ? `本節 ${countInPool} 案` : "本節未開放");
    return `
      <button class="cat-pill ${c.isMicro ? "cat-pill-micro" : ""} ${active ? "active" : ""} ${locked ? "cat-locked" : ""}" onclick="selectCategory(${c.id})">
        <div class="cat-pill-top">
          <span class="cat-name">${c.isMicro ? "🔍 " : ""}${c.id}. ${c.name}</span>
          <span class="cat-pct">${rightText}</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width:${barWidth}%"></div>
        </div>
      </button>
    `;
  }).join("");
}

function selectCategory(catId) {
  const pool = getAllowedCasesPool();
  const freeMode = isFreeBrowseActive();
  const inCat = pool.filter((c) => c.catId === catId);
  if (!freeMode && inCat.length === 0) {
    showToast(`此案類未排入「第${["","一","二","三"][activeLesson]}節課」指定案件，請切換其他節次或有標示本節案數的類別！`);
    return;
  }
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
  renderWhiteboardSection();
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
  renderWhiteboardSection();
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
  renderWhiteboardSection();
}

function updateAgeButtons() {
  const pool = isFreeBrowseActive() ? CASES_DATA : getAllowedCasesPool();
  const minorCnt = pool.filter((c) => !c.isAdult).length;
  const adultCnt = pool.filter((c) => c.isAdult).length;
  const allBtn = document.getElementById("age-all");
  const minorBtn = document.getElementById("age-minor");
  const adultBtn = document.getElementById("age-adult");
  if (allBtn) allBtn.textContent = `全部 (${pool.length}案)`;
  if (minorBtn) minorBtn.textContent = `14–17歲 少事法 (${minorCnt})`;
  if (adultBtn) adultBtn.textContent = `18歲成年邊界 (${adultCnt})`;

  ["all", "minor", "adult"].forEach((k) => {
    const btn = document.getElementById(`age-${k}`);
    if (btn) btn.classList.toggle("active", currentAgeFilter === k);
  });
}

function getFilteredCases() {
  let list = getAllowedCasesPool();
  const freeMode = isFreeBrowseActive();
  if (searchQuery) {
    list = list.filter((c) =>
      c.id.toLowerCase().includes(searchQuery) ||
      getCaseSeq(c.id).includes(searchQuery) ||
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
  // 指定課程模式下，若該案類有案件就顯示全部本節指定案件（方便學生一次看到本節全部最多5案）；自由瀏覽模式依案類篩選
  if (!freeMode) return list;
  return list.filter((c) => c.catId === currentCat);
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

function renderCaseList() {
  const listEl = document.getElementById("caseList");
  const countEl = document.getElementById("caseCountLabel");
  const statusEl = document.getElementById("filterStatusLabel");
  const cases = getFilteredCases();
  const freeMode = isFreeBrowseActive();

  countEl.textContent = `顯示 ${cases.length} 筆案件`;
  if (searchQuery) {
    statusEl.textContent = `搜尋：「${searchQuery}」`;
  } else if (!freeMode) {
    statusEl.textContent = `第${["","一","二","三"][activeLesson]}節課指定案件`;
  } else if (currentAgeFilter === "minor") {
    statusEl.textContent = "15–17歲《少事法》";
  } else if (currentAgeFilter === "adult") {
    statusEl.textContent = "18歲成年邊界";
  } else {
    const cat = CATEGORIES.find((c) => c.id === currentCat);
    statusEl.textContent = cat ? `第${cat.id}類：${cat.name}` : "";
  }

  if (!cases.length) {
    listEl.innerHTML = `<div class="empty-state" style="padding:24px 14px;">查無符合條件的案件，請嘗試其他節次或關鍵字。</div>`;
    return;
  }

  listEl.innerHTML = cases.map((c) => `
    <div class="case-card ${c.id === selectedCaseId ? "selected" : ""}" onclick="selectCase('${c.id}')">
      <div class="case-card-top">
        <span class="case-id"><span class="case-num-badge">#${getCaseSeq(c.id)}</span>案號 ${c.id}｜${c.catName.split("：")[1]}</span>
        <span class="age-tag ${c.isAdult ? "age-adult" : "age-minor"}">${c.age}歲${c.isAdult ? " 成年" : " 少年"}</span>
      </div>
      <h4>${c.title}</h4>
      <p>${escapeHtml(formatFactSnippet(c.fact))}</p>
    </div>
  `).join("");
}

function resetDeliberationDraft() {
  benchAgeSimMode = null;
  chosenVerdictIdx = -1;
  chosenConditions.clear();
  draftReason = "";
  activeSpeakerIdx = 0;
  loadMyExistingVoteForCase();
}

function selectCase(id, doRender = true) {
  selectedCaseId = id;
  resetDeliberationDraft();
  if (doRender) {
    renderCaseList();
    renderBench();
    renderWhiteboardSection();
  }
}

function pickRandomCase() {
  const allowed = getAllowedCasesPool();
  const pool = allowed.filter((c) => c.id !== selectedCaseId);
  const source = pool.length ? pool : allowed;
  const rand = source[Math.floor(Math.random() * source.length)];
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
  renderWhiteboardSection();

  const bench = document.getElementById("courtBench");
  bench.classList.remove("shuffling");
  void bench.offsetWidth;
  bench.classList.add("shuffling");
  playGavelChime();
  showToast(`已隨機抽中：編號 #${getCaseSeq(rand.id)}（案號 ${rand.id}）《${rand.title}》`);
}

/* ==========================================================================
   Courtroom Bench & Interactive Hearing Perspectives
   ========================================================================== */
let benchAgeSimMode = null; // null = follow case's actual age, "minor" | "adult"

function setBenchAgeSimMode(mode) {
  benchAgeSimMode = mode;
  renderBench();
}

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
  const law = typeof getCaseLawDetail === "function" ? getCaseLawDetail(c.id) : null;
  const activeAgeMode = benchAgeSimMode || (c.isAdult ? "adult" : "minor");
  const isHypothetical = (activeAgeMode === "adult") !== Boolean(c.isAdult);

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
            <span style="font-size:0.78rem;color:var(--ink-muted);">第 ${activeSpeakerIdx + 1} / 4 位立場陳述</span>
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

  const lawCardHtml = law ? `
    <div style="background:var(--bg-subtle);border:1px solid var(--border-strong);border-radius:12px;padding:14px 16px;margin-top:10px;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
        <div style="font-weight:800;font-size:0.86rem;color:var(--brass);">
          ⚖️ 適用法制量尺及條文依據（少事法 × 刑法 × 民法）
        </div>
        <div class="segmented" role="group" aria-label="切換成年與未成年量刑標準">
          <button type="button" class="${activeAgeMode === "minor" ? "active" : ""}" onclick="setBenchAgeSimMode('minor')">🔵 未成年（14–17歲 限制責任能力）</button>
          <button type="button" class="${activeAgeMode === "adult" ? "active" : ""}" onclick="setBenchAgeSimMode('adult')">🔴 已成年（滿18歲 完全責任能力）</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-bottom:10px;font-size:0.81rem;">
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
          <div style="font-weight:800;color:var(--navy);margin-bottom:2px;">📘 少事法依據</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(law.youthLaw)}</div>
        </div>
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
          <div style="font-weight:800;color:var(--crimson);margin-bottom:2px;">📕 刑法／特別刑法依據</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(law.criminalLaw)}</div>
        </div>
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
          <div style="font-weight:800;color:var(--sage);margin-bottom:2px;">📗 民法賠償依據</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(law.civilLaw)}</div>
        </div>
      </div>

      <div class="age-outcome-box ${activeAgeMode === "minor" ? "outcome-17" : "outcome-18"}" style="padding:11px 14px;font-size:0.84rem;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
          <strong>${activeAgeMode === "minor" ? "🔵 未成年（14–17歲 限制責任行為能力）量刑與賠償標準" : "🔴 已成年（滿18歲 完全刑事與民事責任能力）量刑與賠償標準"}</strong>
          <span class="badge ${isHypothetical ? "badge-brass" : (c.isAdult ? "age-adult" : "age-minor")}" style="font-size:0.72rem;">
            ${isHypothetical ? "假設切換情境對照" : "本案實際年齡標準"}
          </span>
        </div>
        <div>${escapeHtml(activeAgeMode === "minor" ? law.minorStandard : law.adultStandard)}</div>
      </div>
    </div>
  ` : `<div class="law-strip">適用法制量尺：${c.lawTag}</div>`;

  bench.innerHTML = `
    <div class="bench-header">
      <div class="bench-meta-row">
        <div class="bench-badges">
          <span class="badge badge-brass">編號 #${getCaseSeq(c.id)}｜案號 ${c.id}｜${c.catName}</span>
          <span class="badge ${c.isAdult ? "age-adult" : "age-minor"}">
            行為人年齡：${c.age} 歲（${c.isAdult ? "滿18歲完全刑事責任能力" : "14–17歲限制責任能力"}）
          </span>
        </div>
        <span style="font-size:0.78rem;color:var(--ink-muted);font-family:var(--font-mono);">${c.rank}</span>
      </div>
      <h2>${c.title}</h2>
      ${lawCardHtml}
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
        <h3>男生組／女生組合議庭裁判模擬器</h3>
        <div class="group-selector-wrap">
          <label for="groupSelect" style="color:var(--ink-secondary);font-weight:700;">代表組別：</label>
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
        <button class="btn btn-sage" onclick="submitToClassSummary()">登錄至男女合議庭總表</button>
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

/* ==========================================================================
   全班同學每人一票 ＋ 課堂互動投票白板
   ========================================================================== */
function getVotesForCurrentCase() {
  return allCaseVotes[selectedCaseId] || [];
}

function loadMyExistingVoteForCase() {
  const student = typeof getCurrentStudent === "function" ? getCurrentStudent() : null;
  myVoteGuilty = null;
  myVoteSentenceIdx = -1;
  myVoteReason = "";
  if (!student) return;
  const votes = getVotesForCurrentCase();
  const mine = votes.find((v) => v.voterKey === `${student.classCode}-${student.seat}-${student.name}`);
  if (mine) {
    myVoteGuilty = mine.guilty;
    myVoteSentenceIdx = mine.sentenceIdx;
    myVoteReason = mine.reason || "";
  }
}

function selectMyGuilt(isGuilty) {
  if (typeof requireVerifiedUser === "function" && !requireVerifiedUser("參與陪審團投票")) return;
  myVoteGuilty = isGuilty;
  if (!isGuilty && myVoteSentenceIdx > 0) {
    myVoteSentenceIdx = 0; // 無罪／不付審理預設對應第0項
  } else if (isGuilty && myVoteSentenceIdx <= 0) {
    myVoteSentenceIdx = 2; // 有罪預設對應保護管束
  }
  renderWhiteboardSection();
}

function selectMySentence(idx) {
  if (typeof requireVerifiedUser === "function" && !requireVerifiedUser("參與陪審團投票")) return;
  myVoteSentenceIdx = idx;
  if (idx === 0) myVoteGuilty = false;
  else if (myVoteGuilty === null || myVoteGuilty === false) myVoteGuilty = true;
  renderWhiteboardSection();
}

function submitIndividualVote() {
  const student = typeof requireVerifiedUser === "function"
    ? requireVerifiedUser("投下陪審團選票")
    : (typeof getCurrentStudent === "function" ? getCurrentStudent() : null);
  if (!student) return;
  if (myVoteGuilty === null || myVoteSentenceIdx < 0) {
    showToast("請先選擇「有罪／無罪」與「判決量刑」再投下神聖一票！");
    return;
  }

  const votes = allCaseVotes[selectedCaseId] || [];
  const voterKey = `${student.classCode}-${student.seat}-${student.name}`;
  const existingIdx = votes.findIndex((v) => v.voterKey === voterKey);
  const changedMind = existingIdx >= 0;

  const record = {
    voterKey,
    classCode: student.classCode,
    seat: student.seat,
    name: student.name,
    gender: student.gender,
    group: student.group,
    isTeacher: Boolean(student.isTeacher),
    guilty: myVoteGuilty,
    sentenceIdx: myVoteSentenceIdx,
    score: VERDICT_OPTIONS[myVoteSentenceIdx].score,
    reason: myVoteReason.trim().slice(0, 100),
    changedMind,
    timestamp: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })
  };

  if (existingIdx >= 0) votes[existingIdx] = record;
  else votes.push(record);

  allCaseVotes[selectedCaseId] = votes;
  saveVotesStorage();
  playGavelChime();
  renderWhiteboardSection();
  showToast(changedMind ? `${student.name} 已更新投票意向並同步至白板！` : `${student.name} 的投票磁鐵已貼上課堂白板！`);
}

function getWhiteboardBucket(vote) {
  if (!vote.guilty || vote.sentenceIdx === 0) return "free";
  if (vote.sentenceIdx === 1) return "light";
  if (vote.sentenceIdx === 2 || vote.sentenceIdx === 3) return "mid";
  return "heavy";
}

function renderWhiteboardSection() {
  const c = CASES_DATA.find((item) => item.id === selectedCaseId) || CASES_DATA[0];
  const votes = getVotesForCurrentCase();
  const student = typeof getCurrentStudent === "function" ? getCurrentStudent() : null;

  const jumpBtn = document.getElementById("jumpWhiteboardBtn");
  if (jumpBtn) jumpBtn.textContent = `全班投票白板 (${votes.length}票)`;

  const sub = document.getElementById("whiteboardCaseSubtitle");
  if (sub) {
    sub.textContent = `目前投票案件：案號 ${c.id}《${c.title}》（${c.age}歲）｜每人一票，聽完辯論亦可隨時改票`;
  }

  // 1. Render Ballot Box
  const ballotEl = document.getElementById("voteBallotBox");
  const voterIdentity = student
    ? (student.isTeacher ? "指導老師（演示投票）" : `${student.classLabel} ${student.seat}號 ${student.name}（${student.group}）`)
    : "尚未報到";

  ballotEl.innerHTML = `
    <div class="ballot-row" style="justify-content:space-between;">
      <strong style="font-family:var(--font-serif);font-size:1rem;">我的陪審團選票（投票人：${escapeHtml(voterIdentity)}）</strong>
      <span style="font-size:0.78rem;color:var(--ink-muted);">步驟 1 選有罪／無罪 → 步驟 2 選量刑 → 步驟 3 貼上白板</span>
    </div>

    <div class="guilt-toggle">
      <button type="button" class="guilt-btn ${myVoteGuilty === false ? "active-not-guilty" : ""}" onclick="selectMyGuilt(false)">
        <strong style="color:var(--sage);">🟢 無罪 ／ 不付審理（原諒與社福輔導）</strong>
        <span>認為情有可原、缺乏惡意或應以非司法資源協助</span>
      </button>
      <button type="button" class="guilt-btn ${myVoteGuilty === true ? "active-guilty" : ""}" onclick="selectMyGuilt(true)">
        <strong style="color:var(--crimson);">🔴 有罪 ／ 成立觸法（須依法裁處矯正）</strong>
        <span>認為已侵害他人權益或公共安全，須承擔法律處分</span>
      </button>
    </div>

    <div class="ballot-sentence-grid">
      ${VERDICT_OPTIONS.map((v, i) => `
        <button type="button" class="sentence-pill ${myVoteSentenceIdx === i ? "active" : ""}" onclick="selectMySentence(${i})">
          ${v.code}. ${v.title}
        </button>
      `).join("")}
    </div>

    <div class="ballot-reason-row">
      <input
        type="text"
        class="ballot-reason-input"
        maxlength="100"
        placeholder="選填：一句話寫下我的理由（會顯示在白板姓名磁鐵下方，限40字）..."
        value="${escapeHtml(myVoteReason)}"
        oninput="myVoteReason = this.value"
      />
      <button type="button" class="btn btn-primary" onclick="submitIndividualVote()">📌 投下一票並貼上白板</button>
    </div>
  `;

  // 2. Render Classroom Whiteboard
  const wbEl = document.getElementById("classroomWhiteboard");
  const total = votes.length;
  const guiltyVotes = votes.filter((v) => v.guilty);
  const notGuiltyVotes = votes.filter((v) => !v.guilty);
  const guiltyPct = total ? Math.round((guiltyVotes.length / total) * 100) : 50;
  const notGuiltyPct = total ? 100 - guiltyPct : 50;

  const boyVotes = votes.filter((v) => v.gender === "男");
  const girlVotes = votes.filter((v) => v.gender === "女");
  const boyAvg = boyVotes.length ? Math.round(boyVotes.reduce((s, v) => s + v.score, 0) / boyVotes.length) : null;
  const girlAvg = girlVotes.length ? Math.round(girlVotes.reduce((s, v) => s + v.score, 0) / girlVotes.length) : null;
  const boyGuiltyPct = boyVotes.length ? Math.round((boyVotes.filter((v) => v.guilty).length / boyVotes.length) * 100) : null;
  const girlGuiltyPct = girlVotes.length ? Math.round((girlVotes.filter((v) => v.guilty).length / girlVotes.length) * 100) : null;

  const buckets = { free: [], light: [], mid: [], heavy: [] };
  votes.forEach((v) => buckets[getWhiteboardBucket(v)].push(v));

  const renderMagnet = (v) => {
    const cls = v.isTeacher ? "magnet-teacher" : (v.gender === "男" ? "magnet-boy" : "magnet-girl");
    const tag = v.isTeacher ? "師" : `${v.classCode}-${v.seat}`;
    return `
      <div class="name-magnet ${cls}" title="${escapeHtml(v.name)}｜${VERDICT_OPTIONS[v.sentenceIdx].title}${v.reason ? "｜理由：" + v.reason : ""}">
        <div class="magnet-top">
          <span class="magnet-class">${escapeHtml(tag)}</span>
          <span>${escapeHtml(v.name)}</span>
          ${v.changedMind ? `<span style="font-size:0.65rem;color:var(--brass);">↺改票</span>` : ""}
        </div>
        ${v.reason ? `<div class="magnet-reason">「${escapeHtml(v.reason)}」</div>` : ""}
      </div>
    `;
  };

  let insightMsg = "等待全班同學投下第一票！每位同學的姓名磁鐵會依量刑輕重貼在下方白板，方便全班一眼看懂意見分歧。";
  if (total > 0) {
    const changedCount = votes.filter((v) => v.changedMind).length;
    if (Math.abs(guiltyPct - 50) <= 15) {
      insightMsg = `⚖️ 白板呈現高度拉鋸（有罪 ${guiltyPct}% vs 無罪 ${notGuiltyPct}%）！同一個客觀事實，為什麼全班意見幾乎對半？這正是法院審判最困難的地方——在「同情處境」與「公平正義」之間沒有標準答案。`;
    } else if (guiltyPct >= 75) {
      insightMsg = `🔥 全班明顯傾向有罪裁處（${guiltyPct}%）！請少數派同學分享看法：當多數人與社會輿論都喊重罰時，少數派還敢堅持自己的判斷嗎？法院該跟著民意走，還是獨立審判？`;
    } else {
      insightMsg = `🌱 全班多數傾向修復與從輕保護（無罪／不付審理 ${notGuiltyPct}%）！試著換位思考：如果今天你是被害人或家屬，看到這份白板結果心裡會有什麼感受？`;
    }
    if (changedCount > 0) {
      insightMsg += `（目前已有 ${changedCount} 位同學在討論後「改票」，展現了傾聽不同立場帶來的思辨轉變！）`;
    }
  }

  wbEl.innerHTML = `
    <div class="wb-top-stats">
      <div class="tug-card">
        <div class="tug-labels">
          <span style="color:var(--sage);">🟢 無罪／不付審理：${notGuiltyVotes.length} 票（${total ? notGuiltyPct : 0}%）</span>
          <span style="color:var(--crimson);">🔴 有罪／成立觸法：${guiltyVotes.length} 票（${total ? guiltyPct : 0}%）</span>
        </div>
        <div class="tug-bar">
          <div class="tug-not-guilty" style="width:${notGuiltyPct}%"></div>
          <div class="tug-guilty" style="width:${guiltyPct}%"></div>
        </div>
        <div style="font-size:0.76rem;color:var(--ink-muted);margin-top:8px;">
          本案總投票數：<strong>${total}</strong> 人（藍邊磁鐵＝男生組、紅邊磁鐵＝女生組）
        </div>
      </div>

      <div class="tug-card">
        <div style="font-weight:800;font-size:0.84rem;margin-bottom:4px;">男生組 vs 女生組 投票傾向對比</div>
        <div class="gender-compare-row">
          <span style="color:var(--navy);font-weight:700;">男生組（${boyVotes.length}人）</span>
          <span>${boyVotes.length ? `有罪率 ${boyGuiltyPct}%｜平均量刑 ${boyAvg} 分` : "尚未投票"}</span>
        </div>
        <div class="gender-compare-row">
          <span style="color:var(--crimson);font-weight:700;">女生組（${girlVotes.length}人）</span>
          <span>${girlVotes.length ? `有罪率 ${girlGuiltyPct}%｜平均量刑 ${girlAvg} 分` : "尚未投票"}</span>
        </div>
      </div>
    </div>

    <div class="wb-columns">
      <div class="wb-col wb-col-free">
        <div class="wb-col-head">
          <span style="color:var(--sage);">🟢 無罪／不付審理</span>
          <span>${buckets.free.length} 人</span>
        </div>
        <div class="magnet-list">
          ${buckets.free.length ? buckets.free.map(renderMagnet).join("") : `<span style="font-size:0.76rem;color:var(--ink-muted);">尚無人選此項</span>`}
        </div>
      </div>

      <div class="wb-col wb-col-light">
        <div class="wb-col-head">
          <span style="color:var(--navy);">🔵 訓誡／假日輔導</span>
          <span>${buckets.light.length} 人</span>
        </div>
        <div class="magnet-list">
          ${buckets.light.length ? buckets.light.map(renderMagnet).join("") : `<span style="font-size:0.76rem;color:var(--ink-muted);">尚無人選此項</span>`}
        </div>
      </div>

      <div class="wb-col wb-col-mid">
        <div class="wb-col-head">
          <span style="color:var(--amber);">🟡 保護管束／安置</span>
          <span>${buckets.mid.length} 人</span>
        </div>
        <div class="magnet-list">
          ${buckets.mid.length ? buckets.mid.map(renderMagnet).join("") : `<span style="font-size:0.76rem;color:var(--ink-muted);">尚無人選此項</span>`}
        </div>
      </div>

      <div class="wb-col wb-col-heavy">
        <div class="wb-col-head">
          <span style="color:var(--crimson);">🔴 感化教育／刑法</span>
          <span>${buckets.heavy.length} 人</span>
        </div>
        <div class="magnet-list">
          ${buckets.heavy.length ? buckets.heavy.map(renderMagnet).join("") : `<span style="font-size:0.76rem;color:var(--ink-muted);">尚無人選此項</span>`}
        </div>
      </div>
    </div>

    <div class="wb-insight-box">${insightMsg}</div>
  `;
}

function loadDemoWhiteboardVotes() {
  const demoList = [
    { voterKey: "DEMO-1", classCode: "模擬", seat: "01", name: "林宇軒", gender: "男", group: "男生組", guilty: false, sentenceIdx: 0, score: 10, reason: "他只是想救阿嬤，應先社福幫忙" },
    { voterKey: "DEMO-2", classCode: "模擬", seat: "05", name: "陳冠宇", gender: "男", group: "男生組", guilty: true, sentenceIdx: 2, score: 48, reason: "保護管束加打工分期賠錢最公平" },
    { voterKey: "DEMO-3", classCode: "模擬", seat: "08", name: "張博翔", gender: "男", group: "男生組", guilty: true, sentenceIdx: 4, score: 82, reason: "不重罰詐騙集團只會一直找未成年" },
    { voterKey: "DEMO-4", classCode: "模擬", seat: "11", name: "黃柏翰", gender: "男", group: "男生組", guilty: true, sentenceIdx: 1, score: 25, reason: "初犯又被騙，假日輔導提醒就好" },
    { voterKey: "DEMO-5", classCode: "模擬", seat: "14", name: "吳承恩", gender: "男", group: "男生組", guilty: true, sentenceIdx: 2, score: 48, reason: "退休老師60萬也是辛苦錢" },
    { voterKey: "DEMO-6", classCode: "模擬", seat: "16", name: "李彥廷", gender: "男", group: "男生組", guilty: true, sentenceIdx: 5, score: 95, reason: "犯法就要負全責，不能拿家境當藉口" },
    { voterKey: "DEMO-7", classCode: "模擬", seat: "19", name: "許芷晴", gender: "女", group: "女生組", guilty: false, sentenceIdx: 0, score: 10, reason: "社會安全網漏接了，不該毀他一生" },
    { voterKey: "DEMO-8", classCode: "模擬", seat: "21", name: "蔡宜庭", gender: "女", group: "女生組", guilty: true, sentenceIdx: 1, score: 25, reason: "讓社工介入同時寫信向老師道歉" },
    { voterKey: "DEMO-9", classCode: "模擬", seat: "23", name: "鄭羽彤", gender: "女", group: "女生組", guilty: true, sentenceIdx: 2, score: 48, reason: "同情他，但還是要有法治界線", changedMind: true },
    { voterKey: "DEMO-10", classCode: "模擬", seat: "25", name: "謝沛珊", gender: "女", group: "女生組", guilty: true, sentenceIdx: 3, score: 62, reason: "安排安置與職訓避免再被吸收" },
    { voterKey: "DEMO-11", classCode: "模擬", seat: "27", name: "楊舒涵", gender: "女", group: "女生組", guilty: true, sentenceIdx: 2, score: 48, reason: "要保護被害人也要給改過機會" },
    { voterKey: "DEMO-12", classCode: "模擬", seat: "28", name: "周品妤", gender: "女", group: "女生組", guilty: true, sentenceIdx: 4, score: 82, reason: "車手害死太多家庭必須嚇阻" }
  ];
  const existingReal = (allCaseVotes[selectedCaseId] || []).filter((v) => !v.voterKey.startsWith("DEMO-"));
  allCaseVotes[selectedCaseId] = [...demoList, ...existingReal];
  saveVotesStorage();
  renderWhiteboardSection();
  showToast("已載入 12 位模擬同學投票至課堂白板！");
}

function clearCaseVotes() {
  if (!getVotesForCurrentCase().length) return;
  if (confirm("確定要清空目前這個案件的白板投票紀錄嗎？")) {
    allCaseVotes[selectedCaseId] = [];
    saveVotesStorage();
    loadMyExistingVoteForCase();
    renderWhiteboardSection();
    showToast("已清空本案投票白板");
  }
}

/* ==========================================================================
   Decree Preview & 男生組 vs 女生組 Class Summary
   ========================================================================== */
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
    showToast("請先點選一項「裁判主文」再登錄！");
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

  classVerdicts.sort((a, b) => (a.group === "男生組" ? -1 : 1));
  saveVerdictsStorage();
  renderBench();
  renderClassSummary();
  playGavelChime();
  showToast(`已成功登錄 ${selectedGroup} 合議庭判決（光譜 ${score} 分）`);

  document.getElementById("classSummarySection").scrollIntoView({ behavior: "smooth" });
}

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
    avgLabel.textContent = "尚無登錄判決（請男生組、女生組於上方裁量器登錄）";
    pinsLayer.innerHTML = "";
    grid.innerHTML = `
      <div class="empty-state">
        <div style="font-family:var(--font-serif);font-size:1.05rem;font-weight:700;color:var(--ink);margin-bottom:6px;">
          目前尚未有合議庭登錄判決結果
        </div>
        <div style="font-size:0.85rem;">
          請「男生組」與「女生組」在上方裁判模擬器完成評議並點擊「登錄至男女合議庭總表」，或點擊右上角「載入男女對比示範」。
        </div>
      </div>`;
    return;
  }

  const avg = Math.round(totalScore / total);
  const avgMeta = getStanceMeta(avg);
  needle.style.left = `${avg}%`;
  needleText.textContent = `平均 ${avg} 分`;
  avgLabel.textContent = `兩組平均指數：${avg} 分（整體偏向：${avgMeta.label}）`;

  pinsLayer.innerHTML = classVerdicts.map((v) => {
    const shortTag = v.group.startsWith("男") ? "男" : "女";
    return `
      <button
        type="button"
        class="group-pin"
        style="left:${v.score}%;"
        title="${v.group}｜${v.caseTitle}｜${v.score}分"
        onclick="highlightGroupCard('${v.group}')"
      >${shortTag}</button>
    `;
  }).join("");

  grid.innerHTML = classVerdicts.map((v, idx) => {
    const meta = getStanceMeta(v.score);
    const badgeColor = v.group === "男生組" ? "background:var(--navy);color:#fff;" : "background:var(--crimson);color:#fff;";
    return `
      <div class="group-result-card" data-group="${v.group}">
        <div>
          <div class="group-card-head">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="group-badge" style="${badgeColor}">${v.group}合議庭</span>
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
  if (confirm("確定要清空男生組與女生組的判決紀錄嗎？")) {
    classVerdicts = [];
    saveVerdictsStorage();
    renderBench();
    renderClassSummary();
    showToast("已清空合議庭判決紀錄");
  }
}

function loadDemoVerdicts() {
  classVerdicts = [
    {
      group: "男生組", caseId: "1-1", catName: "第1類：詐欺罪",
      caseTitle: "偏鄉隔代教養的「高薪打工」陷阱", age: 16, isAdult: false,
      verdictText: "交付保護管束（最長3年），並命為勞動服務（第42條第1項第2款）",
      conditions: ["向被害人正式寫信／當庭道歉", "擬定打工分期賠償計畫（父母連帶）", "禁止深夜外出與接觸特定同儕"],
      reason: "雖然同情阿豪想幫洗腎阿嬤付醫藥費，但退休老師60萬元養老金歸零同樣令人心痛；採保護管束搭配分期賠償才能兼顧雙方正義。",
      score: 42
    },
    {
      group: "女生組", caseId: "1-1", catName: "第1類：詐欺罪",
      caseTitle: "偏鄉隔代教養的「高薪打工」陷阱", age: 16, isAdult: false,
      verdictText: "訓誡，並予以假日生活輔導 3–10 次（第42條第1項第1款）",
      conditions: ["向被害人正式寫信／當庭道歉", "強制接受心理諮商／創傷輔導"],
      reason: "阿豪無前科且遭詐騙集團以假識別證精準利用，屬社會安全網漏接個案，應啟動社福急難救助與假日法治輔導，而非貼上犯罪標籤。",
      score: 21
    }
  ];
  saveVerdictsStorage();
  renderBench();
  renderClassSummary();
  showToast("已載入男生組 vs 女生組對比示範數據");
}

function exportAllVerdicts() {
  if (!classVerdicts.length) {
    showToast("目前尚無任何組別判決紀錄可匯出！");
    return;
  }
  const avg = Math.round(classVerdicts.reduce((s, v) => s + v.score, 0) / classVerdicts.length);
  const avgMeta = getStanceMeta(avg);
  let report = `【少年法庭模擬審判｜男生組 vs 女生組判決結果比較報告】\n`;
  report += `總計組數：${classVerdicts.length} 組｜平均光譜指數：${avg} 分（${avgMeta.label}）\n`;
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
    showToast("已將男生組 vs 女生組判決比較報告複製到剪貼簿！");
  });
}

// 5 大角色扮演 × Threads 社群輿論模擬器（動態跟隨目前審理案件）
let lastSocialCaseId = "";
window.caseSocialSim = typeof SocialSimController === "function"
  ? new SocialSimController("caseSocialSim", "caseSocialSimMount", "youth_court_social_v1")
  : null;

function syncCaseSocialSim(force = false) {
  if (!window.caseSocialSim) return;
  if (!force && lastSocialCaseId === selectedCaseId) return;
  const c = CASES_DATA.find((item) => item.id === selectedCaseId) || CASES_DATA[0];
  lastSocialCaseId = c.id;
  const seeds = buildCaseSocialSeeds(c);
  const shortCat = c.catName.includes("：") ? c.catName.split("：")[1] : c.catName;
  window.caseSocialSim.loadTopic({
    topicKey: c.id,
    topicTitle: `案號 ${c.id}｜${c.title}（${c.age}歲）`,
    hashtag: `#${shortCat} #案號${c.id} #少年法庭模擬審判`,
    seedThreads: seeds.threads
  });
}

const _origRenderWhiteboardSection = renderWhiteboardSection;
renderWhiteboardSection = function () {
  _origRenderWhiteboardSection();
  syncCaseSocialSim();
};

function toggleCaseSidebar() {
  const ws = document.getElementById("mainWorkspace");
  const btn = document.getElementById("sidebarToggleBtn");
  if (!ws || !btn) return;
  const collapsed = ws.classList.toggle("sidebar-collapsed");
  btn.textContent = collapsed ? "▶ 展開左側案件列表" : "◀ 收合左側案件列表（右方案情全版）";
}

function openFullWhiteboard() {
  window.open(`whiteboard.html?case=${encodeURIComponent(selectedCaseId)}`, "_blank", "noopener");
}

/* ==========================================================================
   教師課程設定視窗（三節課每節最多 5 案 ＋ 自由瀏覽開關 ＋ 平板同步連結）
   ========================================================================== */
function openCourseSettingsModal() {
  if (typeof isTeacherUser === "function" && !isTeacherUser()) {
    showToast("僅教師模式可修改三節課指定案件與自由瀏覽開關！");
    return;
  }
  teacherDraftConfig = JSON.parse(JSON.stringify(courseConfig));
  teacherEditingLesson = activeLesson || 1;
  const toggle = document.getElementById("teacherFreeBrowseToggle");
  const label = document.getElementById("teacherFreeBrowseLabel");
  if (toggle) {
    toggle.checked = Boolean(teacherDraftConfig.freeBrowseAllowed);
    toggle.onchange = () => {
      teacherDraftConfig.freeBrowseAllowed = toggle.checked;
      if (label) label.textContent = toggle.checked ? "目前：已開放（學生重整首頁可見）" : "目前：關閉";
    };
  }
  if (label) label.textContent = teacherDraftConfig.freeBrowseAllowed ? "目前：已開放（學生重整首頁可見）" : "目前：關閉";
  renderTeacherCoursePicker();
  document.getElementById("courseSettingsModal").classList.add("open");
}

function closeCourseSettingsModal() {
  const modal = document.getElementById("courseSettingsModal");
  if (modal) modal.classList.remove("open");
}

function switchTeacherEditLesson(num) {
  teacherEditingLesson = num;
  renderTeacherCoursePicker();
}

function toggleTeacherCaseSelection(caseId) {
  const arr = teacherDraftConfig.lessons[teacherEditingLesson] || [];
  const idx = arr.indexOf(caseId);
  if (idx >= 0) {
    arr.splice(idx, 1);
  } else {
    if (arr.length >= 5) {
      showToast("每節課最多只能指定 5 種案件！請先取消勾選其中一案。");
      renderTeacherCoursePicker();
      return;
    }
    arr.push(caseId);
  }
  teacherDraftConfig.lessons[teacherEditingLesson] = arr;
  renderTeacherCoursePicker();
}

function renderTeacherCoursePicker() {
  if (!teacherDraftConfig) return;
  [1, 2, 3].forEach((n) => {
    const tab = document.getElementById(`tLessonTab${n}`);
    const cnt = (teacherDraftConfig.lessons[n] || []).length;
    if (tab) {
      tab.textContent = `第${["","一","二","三"][n]}節課 (${cnt}/5)`;
      tab.classList.toggle("active", teacherEditingLesson === n);
    }
  });

  const currentArr = teacherDraftConfig.lessons[teacherEditingLesson] || [];
  const badge = document.getElementById("teacherLessonCountBadge");
  if (badge) badge.textContent = `第${["","一","二","三"][teacherEditingLesson]}節課已選 ${currentArr.length} / 5 案`;

  const grid = document.getElementById("teacherCasePickerGrid");
  if (!grid) return;
  grid.innerHTML = CASES_DATA.map((c) => {
    const checked = currentArr.includes(c.id);
    return `
      <label class="picker-item ${checked ? "checked" : ""}">
        <input type="checkbox" ${checked ? "checked" : ""} onchange="toggleTeacherCaseSelection('${c.id}')" />
        <div>
          <div style="font-weight:800;"><span class="case-num-badge">#${getCaseSeq(c.id)}</span>案號 ${c.id}（${c.age}歲）</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(c.title)}</div>
        </div>
      </label>
    `;
  }).join("");
}

function resetCourseConfigDefault() {
  teacherDraftConfig = JSON.parse(JSON.stringify(DEFAULT_COURSE_CONFIG));
  const toggle = document.getElementById("teacherFreeBrowseToggle");
  const label = document.getElementById("teacherFreeBrowseLabel");
  if (toggle) toggle.checked = false;
  if (label) label.textContent = "目前：關閉";
  renderTeacherCoursePicker();
  showToast("已還原預設三節課清單（請記得按「儲存課程設定」）");
}

function saveCourseSettings() {
  if (!teacherDraftConfig) return;
  courseConfig = JSON.parse(JSON.stringify(teacherDraftConfig));
  localStorage.setItem(COURSE_CONFIG_KEY, JSON.stringify(courseConfig));
  closeCourseSettingsModal();

  // 更新目前可選案件（注意：不改動 pageLoadedFreeBrowseAllowed，確保學生端仍須點左上角回首頁／重整才會看到自由瀏覽開關）
  const pool = getAllowedCasesPool();
  if (pool.length && !pool.some((c) => c.id === selectedCaseId)) {
    currentCat = pool[0].catId;
    selectedCaseId = pool[0].id;
    resetDeliberationDraft();
  }
  renderCourseLessonBar();
  syncLessonOnlyVisibility();
  renderCategories();
  renderCaseList();
  renderBench();
  renderWhiteboardSection();
  showToast(courseConfig.freeBrowseAllowed
    ? "已儲存課程設定！已開放自由瀏覽（學生點左上角回首頁或重整首頁後可見開關）"
    : "已儲存三節課指定案件設定！");
}

function copyTabletSyncLink() {
  const cfgObj = teacherDraftConfig || courseConfig;
  const encoded = btoa(encodeURIComponent(JSON.stringify(cfgObj)));
  const base = window.location.origin + window.location.pathname;
  const url = `${base}?cfg=${encoded}`;
  navigator.clipboard.writeText(url).then(() => {
    showToast("已複製全班平板同步連結！學生開啟此網址會自動套用您的 3 節課與自由瀏覽設定");
  }).catch(() => {
    prompt("請複製以下全班平板同步連結：", url);
  });
}

function syncLessonOnlyVisibility() {
  const teacher = typeof isTeacherUser === "function" && isTeacherUser();
  const freeActive = isFreeBrowseActive();
  const filterSec = document.getElementById("filterSection");
  if (filterSec) {
    filterSec.style.display = (teacher || freeActive) ? "" : "none";
  }
  const drawerBtn = document.getElementById("microDrawerOpenBtn");
  if (drawerBtn) {
    drawerBtn.style.display = (teacher || pageLoadedFreeBrowseAllowed) ? "" : "none";
  }
  if (typeof syncNavCourseVisibility === "function") {
    syncNavCourseVisibility();
  }
}

function syncTeacherAdminButtons() {
  const teacher = typeof isTeacherUser === "function" && isTeacherUser();
  ["clearWbBtn", "demoWbBtn", "courseSettingsBtn", "wbExportDocsBtn", "wbExportSheetsBtn", "wbCopySheetsBtn"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = teacher ? "" : "none";
  });
  renderCourseLessonBar();
  syncLessonOnlyVisibility();
}

function exportIndexWhiteboardDocs() {
  if (typeof isTeacherUser === "function" && !isTeacherUser()) {
    showToast("僅教師模式可匯出 Google Docs！");
    return;
  }
  const c = CASES_DATA.find((item) => item.id === selectedCaseId) || CASES_DATA[0];
  const votes = getVotesForCurrentCase();
  if (!votes.length) {
    showToast("本案目前尚無投票資料可匯出！");
    return;
  }
  const gCnt = votes.filter((v) => v.guilty).length;
  const ngCnt = votes.length - gCnt;
  const rowsHtml = votes.map((v, i) => `<tr>
    <td>${i + 1}</td>
    <td>${escapeHtml(v.isTeacher ? "教師" : `${v.classCode} ${v.seat}號`)}</td>
    <td><strong>${escapeHtml(v.name)}</strong></td>
    <td>${escapeHtml(v.group || "")}</td>
    <td>${v.guilty ? "有罪／成立" : "無罪／不付審理"}</td>
    <td>${escapeHtml(VERDICT_OPTIONS[v.sentenceIdx].title)}</td>
    <td>${escapeHtml(v.reason || "（未填寫）")}</td>
  </tr>`).join("");
  const bodyHtml = `
    <h1>長億高中國中部｜課堂投票白板彙整報告</h1>
    <div class="meta">
      <div><strong>審理案件：</strong>編號 #${getCaseSeq(c.id)}（案號 ${c.id}）《${escapeHtml(c.title)}》（${c.age} 歲）</div>
      <div><strong>投票統計：</strong>共 ${votes.length} 人｜無罪／不付審理 ${ngCnt} 票 vs 有罪／成立觸法 ${gCnt} 票</div>
      <div><strong>匯出時間：</strong>${new Date().toLocaleString("zh-TW")}</div>
    </div>
    <table>
      <tr><th>#</th><th>班級座號</th><th>姓名</th><th>組別</th><th>立場</th><th>選擇量刑</th><th>投票理由</th></tr>
      ${rowsHtml}
    </table>
  `;
  if (typeof cyhsExportGoogleDocs === "function") {
    cyhsExportGoogleDocs(`長億國中_投票白板_${c.id}.doc`, `投票白板_${c.id}`, bodyHtml);
  }
  showToast("已下載白板 Google Docs／Word 檔（.doc），上傳雲端硬碟即可用 Google 文件開啟！");
}

function _buildIndexWbSheetsData() {
  const c = CASES_DATA.find((item) => item.id === selectedCaseId) || CASES_DATA[0];
  const votes = getVotesForCurrentCase();
  const headers = ["案號", "案名", "序號", "班級", "座號", "姓名", "組別", "有罪/無罪", "選擇量刑", "光譜分數", "是否改票", "投票時間", "投票理由"];
  const rows = votes.map((v, i) => [
    c.id,
    c.title,
    i + 1,
    v.isTeacher ? "教師" : v.classCode,
    v.isTeacher ? "0" : v.seat,
    v.name,
    v.group || "",
    v.guilty ? "有罪／成立觸法" : "無罪／不付審理",
    VERDICT_OPTIONS[v.sentenceIdx].title,
    v.score,
    v.changedMind ? "是" : "否",
    v.timestamp || "",
    v.reason || ""
  ]);
  return { c, votes, headers, rows };
}

function exportIndexWhiteboardSheets() {
  if (typeof isTeacherUser === "function" && !isTeacherUser()) {
    showToast("僅教師模式可匯出 Google Sheets！");
    return;
  }
  const { c, votes, headers, rows } = _buildIndexWbSheetsData();
  if (!votes.length) {
    showToast("本案目前尚無投票資料可匯出！");
    return;
  }
  if (typeof cyhsExportGoogleSheetsCsv === "function") {
    cyhsExportGoogleSheetsCsv(`長億國中_投票白板_${c.id}.csv`, headers, rows);
  }
  showToast("已下載白板 Google Sheets 試算表檔（.csv）！");
}

function copyIndexWhiteboardSheetsTsv() {
  if (typeof isTeacherUser === "function" && !isTeacherUser()) {
    showToast("僅教師模式可複製表格！");
    return;
  }
  const { votes, headers, rows } = _buildIndexWbSheetsData();
  if (!votes.length) {
    showToast("本案目前尚無投票資料可複製！");
    return;
  }
  if (typeof cyhsCopyGoogleSheetsTsv === "function") {
    cyhsCopyGoogleSheetsTsv(headers, rows).then(() => {
      showToast("已複製白板表格（TSV），直接貼上 Google Sheets 即可自動分欄！");
    });
  }
}

const _origOnStudentAuthChanged = onStudentAuthChanged;
onStudentAuthChanged = function (student) {
  _origOnStudentAuthChanged(student);
  syncTeacherAdminButtons();
  updateAgeButtons();
  renderCategories();
  renderCaseList();
  renderBench();
  if (window.caseSocialSim) window.caseSocialSim.render();
};

window.addEventListener("storage", (e) => {
  if (e.key === "youth_court_jury_votes_2026") {
    allCaseVotes = JSON.parse(e.newValue || "{}");
    renderWhiteboardSection();
  }
  if (e.key && e.key.startsWith("youth_court_social_v1")) {
    syncCaseSocialSim(true);
  }
});

// Initialize
initPreferences();
if (typeof initStudentAuthGate === "function") {
  initStudentAuthGate();
  const s = getCurrentStudent();
  if (s && !s.isTeacher) selectedGroup = s.group;
}
// 支援網址參數 ?case=11-1 直接定位案件（遵守教師自由瀏覽權限規則）
const reqCaseId = new URLSearchParams(window.location.search).get("case");
const reqCaseObj = reqCaseId ? CASES_DATA.find((c) => c.id === reqCaseId) : null;
const initialPool = getAllowedCasesPool();
if (reqCaseObj) {
  const inLesson = initialPool.some((c) => c.id === reqCaseObj.id);
  const canUnlockFree = (typeof isTeacherUser === "function" && isTeacherUser()) || pageLoadedFreeBrowseAllowed;
  if (inLesson) {
    currentCat = reqCaseObj.catId;
    selectedCaseId = reqCaseObj.id;
  } else if (canUnlockFree) {
    studentFreeBrowseOn = true;
    currentCat = reqCaseObj.catId;
    selectedCaseId = reqCaseObj.id;
  } else if (initialPool.length) {
    currentCat = initialPool[0].catId;
    selectedCaseId = initialPool[0].id;
    setTimeout(() => showToast(`「案號 ${reqCaseObj.id}」未排入目前指定課程；教師開啟自由瀏覽後即可直接開啟。`), 400);
  }
} else if (initialPool.length && !initialPool.some((c) => c.id === selectedCaseId)) {
  currentCat = initialPool[0].catId;
  selectedCaseId = initialPool[0].id;
}
syncTeacherAdminButtons();
updateAgeButtons();
loadMyExistingVoteForCase();
renderTimer();
renderCourseLessonBar();
renderCategories();
renderCaseList();
renderBench();
renderWhiteboardSection();
renderClassSummary();
syncCaseSocialSim(true);

/* ==========================================================================
   右側獨立抽屜：20個生活化微型犯罪 × 心理學與社會邊界感實例
   ========================================================================== */
let microDrawerCat = "all";
const microDrawerOpenIds = new Set(["01"]);

function openMicroBoundaryDrawer() {
  const el = document.getElementById("microBoundaryDrawer");
  if (!el) return;
  el.classList.add("open");
  renderMicroBoundaryDrawer();
}

function closeMicroBoundaryDrawer() {
  const el = document.getElementById("microBoundaryDrawer");
  if (el) el.classList.remove("open");
}

function setMicroDrawerFilter(cat) {
  microDrawerCat = cat;
  renderMicroBoundaryDrawer();
}

function toggleMicroDrawerItem(id) {
  if (microDrawerOpenIds.has(id)) microDrawerOpenIds.delete(id);
  else microDrawerOpenIds.add(id);
  renderMicroBoundaryDrawer();
}

function renderMicroBoundaryDrawer() {
  if (typeof MICRO_CRIMES_20 === "undefined") return;
  const filterWrap = document.getElementById("microDrawerFilters");
  const listEl = document.getElementById("microDrawerList");
  const searchEl = document.getElementById("microDrawerSearch");
  if (!filterWrap || !listEl) return;

  const cats = [
    { id: "all", label: "全部 (20)" },
    { id: "material", label: "物質邊界" },
    { id: "order", label: "身體秩序" },
    { id: "digital", label: "數位隱私" },
    { id: "traffic", label: "交通紅線" },
    { id: "trap", label: "打工責任" }
  ];
  filterWrap.innerHTML = cats.map((c) => `
    <button type="button" class="micro20-filter-btn ${microDrawerCat === c.id ? "active" : ""}" onclick="setMicroDrawerFilter('${c.id}')">${c.label}</button>
  `).join("");

  const q = (searchEl ? searchEl.value : "").trim().toLowerCase();
  const items = MICRO_CRIMES_20.filter((item) => {
    if (microDrawerCat !== "all" && item.cat !== microDrawerCat) return false;
    if (!q) return true;
    return (
      item.id.includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.os.toLowerCase().includes(q) ||
      item.boundaryTag.toLowerCase().includes(q) ||
      item.law.toLowerCase().includes(q)
    );
  });

  if (!items.length) {
    listEl.innerHTML = `<div class="empty-state" style="padding:20px;">查無符合的微型犯罪項目</div>`;
    return;
  }

  listEl.innerHTML = items.map((item) => {
    const isOpen = microDrawerOpenIds.has(item.id);
    return `
      <div class="micro20-item ${isOpen ? "open" : ""}" onclick="toggleMicroDrawerItem('${item.id}')">
        <div class="micro20-head">
          <span class="micro20-num">${item.id}</span>
          <div class="micro20-title">${escapeHtml(item.title)}</div>
          <span style="font-size:0.74rem;color:var(--ink-muted);">${isOpen ? "▲" : "▼"}</span>
        </div>
        <div class="micro20-meta">
          <span class="micro20-tag">${escapeHtml(item.boundaryTag)}</span>
          ${item.isPublic ? `<span class="micro20-tag tag-public">公訴罪（不能撤告）</span>` : `<span class="micro20-tag">${escapeHtml(item.catLabel)}</span>`}
        </div>
        <div class="micro20-detail">
          <div style="color:var(--ink);font-weight:700;margin-bottom:4px;">💭 學生內心 OS：${escapeHtml(item.os)}</div>
          <div style="margin-bottom:4px;"><strong style="color:var(--navy);">🧭 邊界對照：</strong>${escapeHtml(item.boundaryNote)}</div>
          <div style="margin-bottom:4px;"><strong style="color:var(--crimson);">⚖️ 法條定性：</strong>${escapeHtml(item.law)}</div>
          <div><strong style="color:var(--brass);">📌 踩線代價：</strong>${escapeHtml(item.consequence)}</div>
        </div>
      </div>
    `;
  }).join("");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMicroBoundaryDrawer();
});
