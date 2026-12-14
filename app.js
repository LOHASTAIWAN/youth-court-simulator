/* ==========================================================================
   長億高中國中部法庭模擬審判工作台 — 主頁互動邏輯 (v5.0)
   - 10 大經典兩難案件 × 三節課指定（每節最多5案）× 重整觸發自由瀏覽開關
   - 每案完整少事法／刑法／民法條文依據 ＋ 未成年／已成年量刑切換
   - 合併簡化為單一班級合議庭（按班級 301–312 隔離存檔）
   - 預設新分頁全版啟動：Threads／LINE 班級討論室 ＋ 四象限便利貼大白板（免重登）
   ========================================================================== */

let currentCat = 0;
let currentAgeFilter = "all";
let searchQuery = "";
let selectedCaseId = CASES_DATA[0].id;
let benchAgeSimMode = null; // null = 跟隨該案實際年齡, "minor" | "adult"
let hearingMode = "grid";   // "grid" | "focus"
let activeSpeakerIdx = 0;

// 單一合議庭評議草稿
let chosenVerdictIdx = -1;
let chosenConditions = new Set();
let draftReason = "";

/* ==========================================================================
   Toast 與法槌音效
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
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.19);
  } catch (_) {}
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* ==========================================================================
   主題、大字體與側邊欄收合
   ========================================================================== */
function initPreferences() {
  const savedTheme = localStorage.getItem("youth_court_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  document.getElementById("themeToggleBtn").textContent = savedTheme === "dark" ? "明亮" : "深色";
  if (localStorage.getItem("youth_court_font") === "large") {
    document.documentElement.setAttribute("data-font", "large");
    document.getElementById("fontToggleBtn").textContent = "A-";
  }
}

function toggleTheme() {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("youth_court_theme", next);
  document.getElementById("themeToggleBtn").textContent = next === "dark" ? "明亮" : "深色";
  showToast(next === "dark" ? "已切換為深色投影模式" : "已切換為明亮法典模式");
}

function toggleFontSize() {
  const isLarge = document.getElementById("fontToggleBtn") && document.documentElement.getAttribute("data-font") === "large";
  if (isLarge) {
    document.documentElement.removeAttribute("data-font");
    localStorage.setItem("youth_court_font", "normal");
    document.getElementById("fontToggleBtn").textContent = "A+";
    showToast("已切換為標準字體");
  } else {
    document.documentElement.setAttribute("data-font", "large");
    localStorage.setItem("youth_court_font", "large");
    document.getElementById("fontToggleBtn").textContent = "A-";
    showToast("已切換為課堂大螢幕字體");
  }
}

function toggleCaseSidebar() {
  const ws = document.getElementById("mainWorkspace");
  const btn = document.getElementById("sidebarToggleBtn");
  if (!ws || !btn) return;
  const collapsed = ws.classList.toggle("sidebar-collapsed");
  btn.textContent = collapsed ? "▶ 展開左側案件列表" : "◀ 收合左側案件列表（右方案情全版）";
}

function goHomeRefresh(e) {
  if (e) e.preventDefault();
  window.location.href = "index.html";
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeCourseSettingsModal();
});

/* ==========================================================================
   三節課指定案件（每節最多 5 案）× 自由瀏覽開關（重整首頁才顯現）
   預設：第一節課唯一優先案件為「楊承勳命案（0-1）」，其餘案件先隱藏（教師可設定開放）
   ========================================================================== */
const COURSE_CONFIG_KEY = "youth_court_course_config_v2";
const VALID_CASE_IDS = new Set(CASES_DATA.map((c) => c.id));
const DEFAULT_COURSE_CONFIG = {
  version: 2,
  lessons: {
    1: ["0-1"],
    2: [],
    3: []
  },
  freeBrowseAllowed: false
};

function sanitizeCourseConfig(rawCfg) {
  if (!rawCfg || !rawCfg.lessons) return JSON.parse(JSON.stringify(DEFAULT_COURSE_CONFIG));
  const cleanLessons = {};
  [1, 2, 3].forEach((n) => {
    const arr = Array.isArray(rawCfg.lessons[n]) ? rawCfg.lessons[n].filter((id) => VALID_CASE_IDS.has(id)).slice(0, 5) : [];
    cleanLessons[n] = (n === 1 && !arr.length) ? ["0-1"] : arr;
  });
  return {
    version: 2,
    lessons: cleanLessons,
    freeBrowseAllowed: Boolean(rawCfg.freeBrowseAllowed)
  };
}

function loadCourseConfig() {
  try {
    const cfgParam = new URLSearchParams(window.location.search).get("cfg");
    if (cfgParam) {
      const decoded = JSON.parse(decodeURIComponent(atob(cfgParam)));
      const clean = sanitizeCourseConfig(decoded);
      localStorage.setItem(COURSE_CONFIG_KEY, JSON.stringify(clean));
      return clean;
    }
  } catch (_) {}

  try {
    const raw = localStorage.getItem(COURSE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version >= 2) {
        const clean = sanitizeCourseConfig(parsed);
        localStorage.setItem(COURSE_CONFIG_KEY, JSON.stringify(clean));
        return clean;
      }
    }
  } catch (_) {}
  return JSON.parse(JSON.stringify(DEFAULT_COURSE_CONFIG));
}

let courseConfig = loadCourseConfig();
// 頁面載入當下快照：老師開啟「自由瀏覽」後，學生必須點擊左上角回首頁或重整首頁才會看到自由瀏覽開關
const pageLoadedFreeBrowseAllowed = Boolean(courseConfig.freeBrowseAllowed);
let activeLesson = 1;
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
  return pool.length ? pool : [CASES_DATA[0]];
}

function selectActiveLesson(lessonNum) {
  const ids = (courseConfig.lessons && courseConfig.lessons[lessonNum]) || [];
  if (!ids.length && !(typeof isTeacherUser === "function" && isTeacherUser())) {
    showToast("此節課目前由教師設定暫時隱藏，尚未開放案件！");
    return;
  }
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
    loadSavedVerdictIntoDraft();
  }
  renderAllHome();
}

function toggleStudentFreeBrowse(checked) {
  studentFreeBrowseOn = Boolean(checked);
  currentAgeFilter = "all";
  updateAgeButtons();
  const pool = getAllowedCasesPool();
  if (pool.length && !pool.some((c) => c.id === selectedCaseId)) {
    currentCat = pool[0].catId;
    selectedCaseId = pool[0].id;
    loadSavedVerdictIntoDraft();
  }
  renderAllHome();
  showToast(studentFreeBrowseOn ? `已開啟自由瀏覽：可瀏覽全部 ${CASES_DATA.length} 案` : `已切回「第${["","一","二","三"][activeLesson]}節課」指定案件`);
}

function renderCourseLessonBar() {
  const bar = document.getElementById("courseLessonBar");
  if (!bar) return;
  const teacher = typeof isTeacherUser === "function" && isTeacherUser();
  const canSeeFreeSwitch = teacher || pageLoadedFreeBrowseAllowed;
  const lessonNames = { 1: "第一節課", 2: "第二節課", 3: "第三節課" };

  // 學生只看到已有開放案件的節次（預設僅第一節課：楊承勳命案）；其餘節次隱藏直到教師設定開放
  const visibleLessons = [1, 2, 3].filter((n) => {
    const cnt = ((courseConfig.lessons && courseConfig.lessons[n]) || []).length;
    return n === 1 || cnt > 0;
  });

  bar.innerHTML = `
    <div class="course-tabs">
      <span style="font-weight:800;font-size:0.88rem;color:var(--navy);">📚 指定課程：</span>
      ${visibleLessons.map((n) => {
        const cnt = ((courseConfig.lessons && courseConfig.lessons[n]) || []).length;
        const active = !isFreeBrowseActive() && activeLesson === n;
        const label = n === 1 && cnt === 1 && courseConfig.lessons[1][0] === "0-1"
          ? `第一節課：🚨 楊承勳命案（唯一優先）`
          : `${lessonNames[n]}（${cnt} 案）`;
        return `<button type="button" class="course-tab-btn ${active ? "active" : ""}" onclick="selectActiveLesson(${n})">${label}</button>`;
      }).join("")}
      <a href="yang-case.html" class="btn btn-sm btn-danger" style="text-decoration:none;font-weight:800;">📖 進入《楊承勳命案》專題網頁 →</a>
    </div>
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
      ${canSeeFreeSwitch ? `
        <label class="free-browse-switch" title="切換是否自由瀏覽全部 ${CASES_DATA.length} 案（楊承勳命案＋20大台日真實改編案）">
          <input type="checkbox" ${studentFreeBrowseOn ? "checked" : ""} onchange="toggleStudentFreeBrowse(this.checked)" />
          <span>🌐 自由瀏覽全部 ${CASES_DATA.length} 案${studentFreeBrowseOn ? "（開啟中）" : ""}</span>
        </label>
      ` : `
        <span style="font-size:0.8rem;color:var(--ink-muted);">目前僅開放本節指定案件（其餘 20 大台日真實改編案件暫時隱藏，老師開放後點左上角回首頁即顯示）</span>
      `}
      ${teacher ? `<button type="button" class="btn btn-sm btn-primary" onclick="openCourseSettingsModal()">⚙️ 教師設定（開放其他20案／3節課）</button>` : ""}
    </div>
  `;
}

/* ==========================================================================
   案件分類顯示（預設隱藏未開放案件；僅顯示本節已開放案件或自由瀏覽全部）
   ========================================================================== */
function renderCategories() {
  const grid = document.getElementById("categoryGrid");
  const titleEl = document.getElementById("filterSectionTitle");
  const controlsWrap = document.getElementById("filterControlsWrap");
  const pool = getAllowedCasesPool();
  const freeMode = isFreeBrowseActive();
  const activeCase = CASES_DATA.find((x) => x.id === selectedCaseId);

  // 若目前僅開放唯一優先特案（楊承勳命案），隱藏其餘 20 大案並呈現專題導引橫幅
  if (!freeMode && pool.length === 1 && pool[0].id === "0-1") {
    if (titleEl) titleEl.textContent = "🚨 第一節課最優先唯一討論案件：楊承勳命案（其他 20 大台日改編案暫時隱藏，教師可於設定開放）";
    if (controlsWrap) controlsWrap.style.display = "none";
    grid.style.display = "block";
    grid.innerHTML = `
      <div style="background:linear-gradient(135deg, var(--crimson-soft) 0%, var(--amber-soft) 100%);border:2px solid var(--crimson-border);border-radius:14px;padding:18px 20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
        <div style="max-width:760px;">
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
            <span class="badge age-adult">第一節課唯一優先特案</span>
            <span class="badge badge-brass">刑事二審定讞 12年／11年 · 民事二審判賠 1,782 萬</span>
            <span class="badge age-minor">① Threads 限時10分(最多4角色) → ② 合議庭 → ③ 白板(限1票)</span>
          </div>
          <h3 style="font-family:var(--font-serif);font-size:1.22rem;margin-bottom:4px;color:var(--ink);">
            新北校園割頸案（楊承勳命案）：少年事件處理法、假釋門檻與公平正義之辯
          </h3>
          <p style="font-size:0.88rem;color:var(--ink-secondary);line-height:1.65;">
            完整整理案件始末、社會輿論與網友激辯、受害家屬不滿、《少事法》爭議、量刑過輕 vs 教化機會、民事賠償 1,782 萬合理性、一二審判決主文與假釋 1/3 規定，並依序進行「Threads 限時 10 分鐘討論 → 先討論合議庭 → 再白板投票」！
          </p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
          <a href="yang-case.html" class="btn btn-danger" style="text-decoration:none;padding:12px 20px;font-size:0.95rem;font-weight:900;">
            🔥 進入「楊承勳命案」獨立專題網頁 →
          </a>
        </div>
      </div>
    `;
    return;
  }

  if (controlsWrap) controlsWrap.style.display = "";
  grid.style.display = "";
  if (titleEl) {
    titleEl.textContent = freeMode
      ? "開放自由瀏覽：楊承勳命案 ＋ 台灣前十大未成年犯罪類型 × 20大台日真實改編案（含5件性剝削／性暴力）"
      : `第${["","一","二","三"][activeLesson]}節課開放案件分類（共 ${pool.length} 案，其餘未指定案件已隱藏）`;
  }

  // 只渲染「已開放」的分類，隱藏未開放的案件類別
  const visibleCats = freeMode
    ? CATEGORIES
    : CATEGORIES.filter((c) => pool.some((item) => item.catId === c.id));

  grid.innerHTML = visibleCats.map((c) => {
    const matchInPool = pool.find((item) => item.catId === c.id);
    const active = activeCase && activeCase.catId === c.id;
    const barWidth = Math.min(100, Math.round((c.weight / 24) * 100));
    const rightText = c.isSpecial ? "最優先特案" : (freeMode ? `#${String(c.id).padStart(2, "0")} · ${c.pct}` : `本節 #${matchInPool.seq}`);
    const prefix = c.isSpecial ? "🚨 " : `${c.id}. `;
    return `
      <button class="cat-pill ${active ? "active" : ""}" onclick="selectCategory(${c.id})">
        <div class="cat-pill-top">
          <span class="cat-name">${prefix}${c.name}</span>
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
  const match = pool.find((c) => c.catId === catId);
  if (!match) {
    showToast(`此案類目前尚未開放！`);
    return;
  }
  currentCat = catId;
  currentAgeFilter = "all";
  searchQuery = "";
  const searchEl = document.getElementById("caseSearchInput");
  if (searchEl) searchEl.value = "";
  updateAgeButtons();
  selectedCaseId = match.id;
  loadSavedVerdictIntoDraft();
  renderAllHome();
}

function filterAge(type) {
  currentAgeFilter = type;
  updateAgeButtons();
  const filtered = getFilteredCases();
  if (filtered.length && !filtered.some((c) => c.id === selectedCaseId)) {
    selectedCaseId = filtered[0].id;
    loadSavedVerdictIntoDraft();
  }
  renderAllHome();
}

function handleSearch(val) {
  searchQuery = val.trim().toLowerCase();
  const filtered = getFilteredCases();
  if (filtered.length && !filtered.some((c) => c.id === selectedCaseId)) {
    selectedCaseId = filtered[0].id;
    loadSavedVerdictIntoDraft();
  }
  renderAllHome();
}

function updateAgeButtons() {
  ["all", "minor", "adult"].forEach((k) => {
    const el = document.getElementById(`age-${k}`);
    if (el) el.classList.toggle("active", currentAgeFilter === k);
  });
}

function getFilteredCases() {
  let list = getAllowedCasesPool();
  if (searchQuery) {
    list = list.filter((c) =>
      c.id.toLowerCase().includes(searchQuery) ||
      c.seq.includes(searchQuery) ||
      c.title.toLowerCase().includes(searchQuery) ||
      c.catName.toLowerCase().includes(searchQuery) ||
      c.fact.toLowerCase().includes(searchQuery) ||
      c.lawTag.toLowerCase().includes(searchQuery)
    );
  }
  if (currentAgeFilter === "minor") return list.filter((c) => !c.isAdult);
  if (currentAgeFilter === "adult") return list.filter((c) => c.isAdult);
  return list;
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
  if (searchQuery) statusEl.textContent = `搜尋：「${searchQuery}」`;
  else if (!freeMode) statusEl.textContent = `第${["","一","二","三"][activeLesson]}節課指定案件`;
  else if (currentAgeFilter === "minor") statusEl.textContent = "15–17歲《少事法》";
  else if (currentAgeFilter === "adult") statusEl.textContent = "18歲成年邊界";
  else statusEl.textContent = "自由瀏覽全部 20 大台日案";

  if (!cases.length) {
    listEl.innerHTML = `<div class="empty-state" style="padding:24px 14px;">查無符合條件的案件，請切換節次或清除搜尋。</div>`;
    return;
  }

  listEl.innerHTML = cases.map((c) => `
    <div class="case-card ${c.id === selectedCaseId ? "selected" : ""}" onclick="selectCase('${c.id}')">
      <div class="case-card-top">
        <span class="case-id"><span class="case-num-badge">#${c.seq}</span>案號 ${c.id}｜${c.catName.split("：")[1]}</span>
        <span class="age-tag ${c.isAdult ? "age-adult" : "age-minor"}">${c.age}歲${c.isAdult ? " 成年" : " 少年"}</span>
      </div>
      ${c.sourceTag ? `<div style="margin-bottom:5px;"><span class="source-origin-badge">${escapeHtml(c.sourceTag.split("（")[0])}</span></div>` : ""}
      <h4>${c.title}</h4>
      <p>${escapeHtml(formatFactSnippet(c.fact))}</p>
    </div>
  `).join("");
}

function selectCase(id) {
  selectedCaseId = id;
  benchAgeSimMode = null;
  activeSpeakerIdx = 0;
  loadSavedVerdictIntoDraft();
  renderAllHome();
  if (window.__YC_WS_ONLINE__ && typeof window.__YC_SYNC_WAKE__ === "function") {
    // WebSocket 連線正常時由 WS subscribe 即時推播（0 次 HTTP 請求）
    window.__YC_SYNC_WAKE__();
  } else {
    pullClassRealtimeSync(getActiveClassCode(), selectedCaseId, selectedCaseId, { includeConfig: false }).then((r) => {
      if (r.synced) {
        renderLaunchHub();
        renderClassSummary();
      }
    });
  }
}

/* ==========================================================================
   右側審判席（卷宗 ＋ 法制量尺與成年/未成年切換 ＋ 四方立場 ＋ 單一簡化合議庭）
   ========================================================================== */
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

function loadSavedVerdictIntoDraft() {
  const saved = getClassVerdict(getActiveClassCode(), selectedCaseId);
  if (saved) {
    chosenVerdictIdx = Number.isInteger(saved.verdictIdx) ? saved.verdictIdx : -1;
    chosenConditions = new Set(Array.isArray(saved.conditions) ? saved.conditions : []);
    draftReason = saved.reason || "";
  } else {
    chosenVerdictIdx = -1;
    chosenConditions = new Set();
    draftReason = "";
  }
}

function chooseVerdict(idx) {
  chosenVerdictIdx = idx;
  renderLaunchHub();
}

function toggleCondition(idx) {
  const cond = REPAIR_CONDITIONS[idx];
  if (chosenConditions.has(cond)) chosenConditions.delete(cond);
  else chosenConditions.add(cond);
  renderLaunchHub();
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
  if (score <= 35) return { label: "修復保護派", shortLabel: "修復保護", css: "stance-restorative" };
  if (score <= 69) return { label: "折衷平衡派", shortLabel: "折衷平衡", css: "stance-balanced" };
  return { label: "嚴懲防衛派", shortLabel: "嚴懲防衛", css: "stance-punitive" };
}

function renderBench() {
  const c = CASES_DATA.find((item) => item.id === selectedCaseId) || CASES_DATA[0];
  const bench = document.getElementById("courtBench");
  const law = getCaseLawDetail(c.id);
  const classCode = getActiveClassCode();
  const classLabel = getActiveClassLabel(classCode);
  const activeAgeMode = benchAgeSimMode || (c.isAdult ? "adult" : "minor");
  const isHypothetical = (activeAgeMode === "adult") !== Boolean(c.isAdult);

  const roles = [
    { css: "role-youth", title: "少年與辯護輔佐人", pillar: "情｜處境與動機", text: c.youth },
    { css: "role-victim", title: "被害人與家屬", pillar: "理｜創傷與損害填補", text: c.victim },
    { css: "role-officer", title: "少年調查官", pillar: "矯｜再犯風險與資源", text: c.officer },
    { css: "role-prosecutor", title: "檢察官／社會公益", pillar: "法｜治安底線與預防", text: c.prosecutor }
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
            <span style="font-size:0.8rem;color:var(--ink-muted);">第 ${activeSpeakerIdx + 1} / 4 位立場陳述</span>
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

  const lawCardHtml = `
    <div style="background:var(--bg-subtle);border:1px solid var(--border-strong);border-radius:12px;padding:15px 17px;margin-top:12px;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
        <div style="font-weight:800;font-size:0.88rem;color:var(--brass);">
          ⚖️ 適用法制量尺及條文依據（少事法 × 刑法 × 民法）
        </div>
        <div class="segmented" role="group" aria-label="切換成年與未成年量刑標準">
          <button type="button" class="${activeAgeMode === "minor" ? "active" : ""}" onclick="setBenchAgeSimMode('minor')">🔵 未成年（14–17歲 限制責任能力）</button>
          <button type="button" class="${activeAgeMode === "adult" ? "active" : ""}" onclick="setBenchAgeSimMode('adult')">🔴 已成年（滿18歲 完全責任能力）</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-bottom:10px;font-size:0.84rem;">
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:9px 11px;">
          <div style="font-weight:800;color:var(--navy);margin-bottom:2px;">📘 少事法依據</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(law.youthLaw)}</div>
        </div>
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:9px 11px;">
          <div style="font-weight:800;color:var(--crimson);margin-bottom:2px;">📕 刑法／特別刑法依據</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(law.criminalLaw)}</div>
        </div>
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:9px 11px;">
          <div style="font-weight:800;color:var(--sage);margin-bottom:2px;">📗 民法賠償依據</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(law.civilLaw)}</div>
        </div>
      </div>

      <div class="age-outcome-box ${activeAgeMode === "minor" ? "outcome-17" : "outcome-18"}" style="padding:12px 15px;font-size:0.88rem;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
          <strong>${activeAgeMode === "minor" ? "🔵 未成年（14–17歲 限制責任行為能力）量刑與賠償標準" : "🔴 已成年（滿18歲 完全刑事與民事責任能力）量刑與賠償標準"}</strong>
          <span class="badge ${isHypothetical ? "badge-brass" : (c.isAdult ? "age-adult" : "age-minor")}" style="font-size:0.74rem;">
            ${isHypothetical ? "假設切換情境對照" : "本案實際年齡標準"}
          </span>
        </div>
        <div>${escapeHtml(activeAgeMode === "minor" ? law.minorStandard : law.adultStandard)}</div>
      </div>
    </div>
  `;

  const dedicatedCtaHtml = c.dedicatedUrl ? `
    <div style="margin-top:12px;background:var(--crimson-soft);border:1.5px solid var(--crimson-border);border-radius:10px;padding:12px 15px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
      <div style="font-size:0.88rem;color:var(--ink);">
        <strong style="color:var(--crimson);">🚨 本案設有獨立深度專題網頁：</strong>
        完整收錄「案件始末時間軸、社會輿論與網友激辯、家屬不滿、少事法爭議、量刑 vs 教化、1,782萬民事賠償、一二審主文摘要與 1/3 假釋規定」。
      </div>
      <a href="${c.dedicatedUrl}" class="btn btn-sm btn-danger" style="text-decoration:none;font-weight:800;">📖 開啟《楊承勳命案》專題網頁 →</a>
    </div>
  ` : "";

  bench.innerHTML = `
    <div class="bench-header">
      <div class="bench-meta-row">
        <div class="bench-badges">
          <span class="badge badge-brass">編號 #${c.seq}｜案號 ${c.id}｜${c.catName}</span>
          <span class="badge ${c.isAdult ? "age-adult" : "age-minor"}">
            行為人年齡：${c.age} 歲（${c.isAdult ? "滿18歲完全刑事責任能力" : "14–17歲限制責任能力"}）
          </span>
          ${c.sourceTag ? `<span class="source-origin-badge">${escapeHtml(c.sourceTag)}</span>` : ""}
        </div>
        <span style="font-size:0.8rem;color:var(--ink-muted);font-family:var(--font-mono);">${c.rank}</span>
      </div>
      <h2>${c.title}</h2>
      ${dedicatedCtaHtml}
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
  `;
}

let homeVerdictEditorOpen = false;

function getHomeVerdictOptions(caseId) {
  if (caseId === "0-1") {
    return [
      { code: "A", title: "維持現行 12年／11年，強化機構心理矯正與返校追蹤", law: "少事法第27・81條", text: "維持二審定讞刑度（12年／11年），強化少年矯正學校心理治療與出獄前再犯評估", score: 32, camp: "restorative", tag: "修復矯正｜32分" },
      { code: "B", title: "維持 12年／11年，但修法提高重罪假釋門檻（1/3 → 1/2）", law: "建議修正少事法第81條", text: "維持有期徒刑 12年／11年，建議修法將少年殺人重罪假釋門檻由 1/3 提高至 1/2 並通知被害家屬", score: 56, camp: "balanced", tag: "折衷修法｜56分" },
      { code: "C", title: "主張加重有期徒刑至 15–20 年，保障被害人參與權", law: "建議檢討刑法第18條", text: "主張預謀攜械殺人少年犯提高量刑至 15–20 年，並保障被害人卷宗知情與假釋陳述權", score: 76, camp: "punitive", tag: "從重追究｜76分" },
      { code: "D", title: "主張比照成年重罪（國民法官審理、25–30年或無期）", law: "建議修正刑法第63條", text: "主張 15 歲以上極端校園殺人排除少年輕判與前科塗銷，納入國民法官並重判 25–30 年", score: 94, camp: "punitive", tag: "嚴懲防衛｜94分" }
    ];
  }
  return VERDICT_OPTIONS;
}

function toggleHomeVerdictEditor() {
  homeVerdictEditorOpen = !homeVerdictEditorOpen;
  if (homeVerdictEditorOpen) loadSavedVerdictIntoDraft();
  renderLaunchHub();
}

function applyHomeMajorityConsensus() {
  const votes = getClassVotes(getActiveClassCode(), selectedCaseId);
  if (!votes.length) {
    showToast("目前尚未有同學貼上白板便利貼，請先至白板投票再帶入共識！");
    return;
  }
  const avgSev = votes.reduce((a, v) => a + (Number(v.severity) || 5), 0) / votes.length;
  const gCount = votes.filter((v) => v.guilty).length;
  const ngCount = votes.length - gCount;
  const opts = getHomeVerdictOptions(selectedCaseId);
  if (selectedCaseId === "0-1") {
    chosenVerdictIdx = avgSev >= 8.5 ? 3 : (avgSev >= 6.5 ? 2 : (avgSev >= 4.5 ? 1 : 0));
  } else {
    chosenVerdictIdx = Math.min(opts.length - 1, avgSev <= 2 ? 0 : (avgSev <= 4 ? 1 : (avgSev <= 6 ? 2 : (avgSev <= 8 ? 3 : (avgSev < 9.5 ? 4 : 5)))));
  }
  const topReasons = votes.filter((v) => v.reason).slice(0, 3).map((v) => `${v.seat}號：「${v.reason}」`).join("；");
  draftReason = `依本班白板便利貼多數共識（共 ${votes.length} 票：有罪 ${gCount} 票 vs 無罪/從輕 ${ngCount} 票，平均刑期強度 ${avgSev.toFixed(1)}/10），綜合同學理由（${topReasons || "詳見便利貼"}），作出以上合議庭最終裁定。`;
  homeVerdictEditorOpen = true;
  renderLaunchHub();
  showToast("已依白板多數決自動帶入裁定草案，確認後點擊「釘上金色裁定便利貼」即存檔！");
}

function chooseVerdict(idx) {
  chosenVerdictIdx = idx;
  renderLaunchHub();
}

function toggleCondition(idx) {
  const cond = REPAIR_CONDITIONS[idx];
  if (chosenConditions.has(cond)) chosenConditions.delete(cond);
  else chosenConditions.add(cond);
  renderLaunchHub();
}

function buildDecreeText(c) {
  const opts = getHomeVerdictOptions(c.id);
  const reason = draftReason.trim() || "本班合議庭綜合考量行為人年齡、成長處境、犯後態度及被害人損害填補，作出兼顧矯正與社會正義之裁定。";
  const verdict = (chosenVerdictIdx >= 0 && opts[chosenVerdictIdx]) ? opts[chosenVerdictIdx].text : "尚未選擇主文";
  const conds = chosenConditions.size ? Array.from(chosenConditions).join("、") : "無額外附帶條件";
  return `案號／案類：#${c.seq}（${c.id}）｜${c.catName}（${c.title}）
行為人年齡：${c.age} 歲（${c.isAdult ? "已滿18歲，適用一般刑法" : "未滿18歲，適用少年事件處理法"}）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【合議庭最終裁定主文】
${verdict}

【附帶修復與矯正條件】
${conds}

【合議庭共同理由】
${reason}`;
}

function copyVerdict() {
  const c = CASES_DATA.find((item) => item.id === selectedCaseId);
  const classLabel = getActiveClassLabel(getActiveClassCode());
  const saved = getClassVerdict(getActiveClassCode(), c.id);
  const txt = saved
    ? `【${classLabel}模擬合議庭最終裁定書】\n案件：#${c.seq}《${c.title}》\n主文：${saved.verdictText}\n條件：${saved.conditions && saved.conditions.length ? saved.conditions.join("、") : "無"}\n理由：${saved.reason}`
    : `【${classLabel}模擬法庭裁定書】\n` + buildDecreeText(c);
  navigator.clipboard.writeText(txt).then(() => {
    showToast("已複製本班合議庭裁定書至剪貼簿！");
  });
}

async function saveSingleCourtVerdict() {
  const user = requireVerifiedUser("儲存合議庭最終裁定");
  if (!user) return;
  const opts = getHomeVerdictOptions(selectedCaseId);
  if (chosenVerdictIdx < 0 || !opts[chosenVerdictIdx]) {
    showToast("請先點選一項「最終裁定主文」再儲存！");
    return;
  }
  const c = CASES_DATA.find((item) => item.id === selectedCaseId);
  const classCode = getActiveClassCode();
  const condArr = Array.from(chosenConditions);
  const opt = opts[chosenVerdictIdx];
  const reasonEl = document.getElementById("reasonInput");
  draftReason = (reasonEl ? reasonEl.value : draftReason).trim() || "本班合議庭綜合全班白板便利貼投票共識與情理法，作出最終裁定。";

  await saveClassVerdict({
    classCode,
    caseId: c.id,
    caseTitle: c.title,
    isYangDedicated: c.id === "0-1",
    verdictIdx: chosenVerdictIdx,
    verdictText: opt.text,
    conditions: condArr,
    reason: draftReason,
    score: opt.score,
    updatedBy: user.isTeacher ? "指導老師" : `${user.seat}號 ${user.name}`
  });

  playGavelChime();
  homeVerdictEditorOpen = false;
  renderLaunchHub();
  showToast(`👑 已將「${getActiveClassLabel(classCode)}」合議庭最終裁定金色便利貼釘上白板！`);
}

/* ==========================================================================
   整合互動區：白板投票 × 合議庭最終裁定（彩色便利貼整合牆）＋ Threads 討論啟動卡
   ========================================================================== */
function openFullSocial() {
  if (!requireVerifiedUser("進入 Threads 討論室")) return;
  window.open(`social-full.html?topic=${encodeURIComponent(selectedCaseId)}`, "_blank", "noopener");
}

function openFullWhiteboard() {
  if (!requireVerifiedUser("進入白板投票與合議庭整合大白板")) return;
  window.open(`whiteboard.html?case=${encodeURIComponent(selectedCaseId)}`, "_blank", "noopener");
}

function renderLaunchHub() {
  const c = CASES_DATA.find((item) => item.id === selectedCaseId) || CASES_DATA[0];
  const classCode = getActiveClassCode();
  const classLabel = getActiveClassLabel(classCode);
  const votes = getClassVotes(classCode, c.id);
  const tPosts = getClassPosts(classCode, c.id, "threads");
  const savedVerdict = getClassVerdict(classCode, c.id);
  const opts = getHomeVerdictOptions(c.id);
  const isTeacher = typeof isTeacherUser === "function" && isTeacherUser();

  const topWbBtn = document.getElementById("jumpWhiteboardBtn");
  if (topWbBtn) topWbBtn.textContent = `🏛️ 合議庭 × 白板 (${votes.length})`;
  const topSocialBtn = document.getElementById("topSocialBtn");
  if (topSocialBtn) topSocialBtn.textContent = `⚡ Threads 討論 (${tPosts.length})`;

  const gCount = votes.filter((v) => v.guilty).length;
  const ngCount = votes.length - gCount;
  const gPct = votes.length ? Math.round((gCount / votes.length) * 100) : 50;
  const ngPct = votes.length ? 100 - gPct : 50;
  const avgSev = votes.length
    ? (votes.reduce((a, v) => a + (Number(v.severity) || 5), 0) / votes.length).toFixed(1)
    : "—";

  const hub = document.getElementById("launchHubSection");
  if (!hub) return;

  // 若正在輸入合議庭理由，避免背景推播重繪打斷游標
  const activeEl = document.activeElement;
  if (activeEl && activeEl.id === "reasonInput") return;

  const timerText = window.YCThreadsTimer ? window.YCThreadsTimer.format() : "10:00";
  const timerRunning = window.YCThreadsTimer && window.YCThreadsTimer.running;

  const stickyNotesHtml = votes.length
    ? votes.slice(0, 18).map((v) => {
        const pal = getStickyPalette(v.colorIdx !== undefined ? v.colorIdx : getStickyColorIndex(v.studentId));
        return `
          <div class="compact-sticky-note" style="--note-bg:${pal.bg};--note-border:${pal.border};--note-ink:${pal.ink};">
            <div class="compact-sticky-who">
              <span>${v.isTeacher ? "🔐老師" : `${escapeHtml(v.seat)}號 ${escapeHtml(v.name)}`}</span>
              <span style="font-size:0.68rem;">${v.severity || 5}/10</span>
            </div>
            <div class="compact-sticky-tag">${v.guilty ? "🔴 有罪" : "🟢 無罪/從輕"}</div>
            <div class="compact-sticky-text">「${escapeHtml(v.reason || "無填寫理由")}」</div>
          </div>
        `;
      }).join("")
    : `<div class="empty-state" style="width:100%;padding:20px;">請先完成上方「STEP 1 Threads 討論」與「STEP 2 合議庭討論」，再點按鈕開啟大白板貼上您的彩色便利貼！</div>`;

  hub.innerHTML = `
    <!-- 課堂三步驟順序對齊導覽條 -->
    <div class="flow-sequence-bar" role="navigation" aria-label="課堂思辨三步驟順序">
      <span style="font-weight:900;font-size:0.84rem;color:var(--ink-secondary);">📌 課堂進行順序：</span>
      <span class="flow-step-chip step-neon">⚡ STEP 1 優先｜🌀 Threads 5大角色討論（限時 10 分鐘）</span>
      <span class="flow-arrow">➜</span>
      <span class="flow-step-chip step-court">🏛️ STEP 2 先討論｜合議庭最終裁定（金色主便利貼）</span>
      <span class="flow-arrow">➜</span>
      <span class="flow-step-chip step-vote">🗳️ STEP 3 再投票｜全班彩色便利貼白板投票</span>
    </div>

    <!-- ① 最優先呈現：🌀 Threads 5 大角色扮演即時輿論現場（霓虹閃爍標示限時 10 分鐘） -->
    <div class="neon-threads-priority-card">
      <div class="neon-priority-top">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          <span class="neon-flash-pill">⚡ STEP 1 優先討論｜🚨 限時 10 分鐘</span>
          <span class="badge" style="background:rgba(56,189,248,0.2);color:#e0f2fe;border:1px solid rgba(56,189,248,0.45);">🏫 ${escapeHtml(classLabel)} 專屬 Threads</span>
          <span class="badge" style="background:rgba(244,63,94,0.22);color:#ffe4e6;border:1px solid rgba(244,63,94,0.45);">目前已有 ${tPosts.length} 則學生串文</span>
        </div>
        <div class="neon-timer-bar">
          <span style="font-size:0.78rem;color:#94a3b8;font-weight:700;">⏱️ 討論倒數</span>
          <span class="neon-countdown-text ${window.YCThreadsTimer && window.YCThreadsTimer.seconds <= 60 ? "urgent" : ""}">${timerText}</span>
          <button type="button" class="neon-timer-btn" onclick="window.YCThreadsTimer.toggle()">${timerRunning ? "⏸ 暫停" : "▶ 開始"}</button>
          <button type="button" class="neon-timer-btn" onclick="window.YCThreadsTimer.reset()">↺ 10:00</button>
        </div>
      </div>

      <h3>🌀 Threads 5 大角色扮演即時輿論現場（請優先進行）</h3>
      <p>
        針對「<strong>編號 #${c.seq}《${escapeHtml(c.title)}》</strong>」，請全班在<strong>限時 10 分鐘</strong>內自由切換扮演加害者、被害人家屬、辯護律師、路人甲或正義魔人發表觀點。
        全網即時同步，每人每案最多可選擇扮演 <strong>4 個角色留言</strong>（皆可隨時修改、不可刪除），僅看得到 <strong>${escapeHtml(classLabel)}</strong> 同班同學留言！
      </p>

      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
        <button type="button" class="btn neon-cta-btn" onclick="openFullSocial()">
          🚀 優先開啟全版 Threads 討論（限時 10 分鐘・最多 4 角色・免重登）
        </button>
        ${isTeacher ? `<a href="teacher-records.html?class=${encodeURIComponent(classCode)}&case=${encodeURIComponent(c.id)}" class="btn btn-sm btn-danger" style="text-decoration:none;">📋 教師稽核總表（含未修改原稿）</a>` : ""}
      </div>
    </div>

    <!-- ② 接續呈現：🏛️ STEP 2 先討論合議庭最終裁定 ➜ 🗳️ STEP 3 再全班白板投票（彩色便利貼整合牆） -->
    <div class="unified-verdict-board">
      <div class="unified-verdict-head">
        <div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px;">
            <span class="badge badge-brass">🏫 ${escapeHtml(classLabel)}｜STEP 2 先討論合議庭 ➜ STEP 3 再白板投票</span>
            <span class="badge age-minor">彩色便利貼 ${votes.length} 張 · 平均刑期 ${avgSev}/10</span>
          </div>
          <h3>🏛️🗳️ 合議庭最終裁定 × 白板投票整合牆（彩色便利貼）</h3>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${isTeacher ? `<a href="teacher-records.html?class=${encodeURIComponent(classCode)}&case=${encodeURIComponent(c.id)}" class="btn btn-sm btn-danger" style="text-decoration:none;">📋 教師稽核總表（含未修改原稿）</a>` : ""}
          <button type="button" class="btn btn-sage" onclick="openFullWhiteboard()">↗ 開啟全版合議庭 × 四象限白板投票（限 1 票・免重登）</button>
        </div>
      </div>

      <!-- STEP 2 先討論：合議庭最終裁定（金色超大主便利貼） -->
      <div class="verdict-master-sticky">
        <div class="verdict-master-top">
          <span class="verdict-master-badge">🏛️ STEP 2 先討論｜${escapeHtml(classLabel)} 合議庭最終裁定（金色主便利貼）</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-primary" onclick="toggleHomeVerdictEditor()">
              ${homeVerdictEditorOpen ? "收合編輯" : (savedVerdict ? "✏️ 修改合議庭裁定" : "🏛️ 開始合議庭討論與宣示裁定")}
            </button>
            <button type="button" class="btn btn-sm" style="background:#fff;border-color:#d97706;color:#78350f;" onclick="applyHomeMajorityConsensus()">✨ 依白板多數決更新</button>
            ${savedVerdict ? `<button type="button" class="btn btn-sm" style="background:#fff;border-color:#d97706;color:#78350f;" onclick="copyVerdict()">📋 複製裁定書</button>` : ""}
          </div>
        </div>

        ${savedVerdict ? `
          <div class="verdict-master-main">【本班合議庭裁定主文】${escapeHtml(savedVerdict.verdictText)}</div>
          <div class="verdict-master-meta">
            ${savedVerdict.conditions && savedVerdict.conditions.length ? `<div><strong>附帶條件：</strong>${escapeHtml(savedVerdict.conditions.join("、"))}</div>` : ""}
            <div><strong>合議庭共同理由：</strong>${escapeHtml(savedVerdict.reason)}</div>
            <div style="font-size:0.74rem;margin-top:3px;opacity:0.85;">宣示記錄者：${escapeHtml(savedVerdict.updatedBy || "")} · ${escapeHtml(savedVerdict.timeStr || "")}</div>
          </div>
        ` : `
          <div class="verdict-master-main" style="opacity:0.85;">請先進行本班合議庭口頭評議並釘上金色裁定便利貼，完成討論後再請全班於下方「STEP 3 白板投票」貼上個人彩色便利貼表態！</div>
        `}

        ${homeVerdictEditorOpen ? `
          <div class="verdict-quick-editor">
            <div style="font-weight:800;font-size:0.85rem;color:var(--ink);margin-bottom:7px;">① 選擇合議庭裁定主文：</div>
            <div class="verdict-options" style="margin-bottom:10px;">
              ${opts.map((v, idx) => `
                <button type="button" class="verdict-btn ${chosenVerdictIdx === idx ? "chosen" : ""}" onclick="chooseVerdict(${idx})">
                  <div class="verdict-title" style="font-size:0.84rem;">${v.code}. ${v.title}</div>
                  <div class="verdict-meta"><span>${v.law}</span><span>${v.tag}</span></div>
                </button>
              `).join("")}
            </div>
            <div style="font-weight:800;font-size:0.83rem;color:var(--ink);margin-bottom:5px;">② 附帶修復與矯正條件（可複選）：</div>
            <div class="conditions-wrap" style="margin-bottom:10px;">
              ${REPAIR_CONDITIONS.map((cond, idx) => `
                <span class="cond-chip ${chosenConditions.has(cond) ? "active" : ""}" onclick="toggleCondition(${idx})">
                  ${chosenConditions.has(cond) ? "✓" : "+"} ${cond}
                </span>
              `).join("")}
            </div>
            <textarea id="reasonInput" style="min-height:66px;margin-bottom:10px;" placeholder="③ 輸入本班合議庭共同裁定理由..." oninput="draftReason = this.value">${escapeHtml(draftReason)}</textarea>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sage" onclick="saveSingleCourtVerdict()">💾 釘上金色裁定便利貼（即時存檔）</button>
              <button type="button" class="btn" onclick="toggleHomeVerdictEditor()">取消</button>
            </div>
          </div>
        ` : ""}
      </div>

      <!-- STEP 3 再白板投票：全班立場拉鋸條 ＋ 大小適當的彩色便利貼牆 -->
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <span style="font-weight:900;font-size:0.9rem;color:var(--sage);">🗳️ STEP 3 再白板投票：合議庭討論後，每位同學貼上自己的彩色便利貼（每人 1 票）</span>
        <button type="button" class="btn btn-sm btn-sage" onclick="openFullWhiteboard()">🗳️ 立即前往大白板貼便利貼 →</button>
      </div>
      <div style="margin-bottom:8px;">
        <div class="tug-labels" style="font-size:0.82rem;">
          <span style="color:var(--sage);">🟢 無罪／從輕：${ngCount} 人</span>
          <span style="color:var(--crimson);">🔴 有罪／追究：${gCount} 人</span>
        </div>
        <div class="tug-bar" style="height:11px;">
          <div class="tug-not-guilty" style="width:${ngPct}%"></div>
          <div class="tug-guilty" style="width:${gPct}%"></div>
        </div>
      </div>

      <div class="compact-sticky-wall">${stickyNotesHtml}</div>
      ${votes.length > 18 ? `<div style="font-size:0.8rem;color:var(--ink-muted);margin-bottom:8px;">僅預覽前 18 張便利貼，點擊上方「開啟全版合議庭 × 四象限白板投票」可檢視全班 ${votes.length} 張便利貼並匯出 PDF／Docs！</div>` : ""}
    </div>
  `;
}

function renderClassSummary() {
  // 已整合至上方的「白板投票 × 合議庭最終裁定」彩色便利貼整合牆
}

/* ==========================================================================
   教師課程設定與雲端資料庫連線管理視窗
   ========================================================================== */
function openCourseSettingsModal() {
  if (typeof isTeacherUser === "function" && !isTeacherUser()) {
    showToast("僅教師模式可開啟課程與雲端設定！");
    return;
  }
  teacherDraftConfig = JSON.parse(JSON.stringify(courseConfig));
  teacherEditingLesson = activeLesson || 1;

  const apiInput = document.getElementById("cloudApiInput");
  if (apiInput) apiInput.value = getCloudApiUrl();

  const toggle = document.getElementById("teacherFreeBrowseToggle");
  const label = document.getElementById("teacherFreeBrowseLabel");
  if (toggle) {
    toggle.checked = Boolean(teacherDraftConfig.freeBrowseAllowed);
    toggle.onchange = () => {
      teacherDraftConfig.freeBrowseAllowed = toggle.checked;
      if (label) label.textContent = toggle.checked ? "目前：已開放（學生點左上角回首頁或重整可見）" : "目前：關閉";
    };
  }
  if (label) label.textContent = teacherDraftConfig.freeBrowseAllowed ? "目前：已開放（學生點左上角回首頁或重整可見）" : "目前：關閉";
  renderTeacherCoursePicker();
  document.getElementById("courseSettingsModal").classList.add("open");
}

function closeCourseSettingsModal() {
  const modal = document.getElementById("courseSettingsModal");
  if (modal) modal.classList.remove("open");
}

async function testCloudApiConnection() {
  const url = (document.getElementById("cloudApiInput").value || "").trim().replace(/\/+$/, "");
  if (!url) { showToast("請先輸入 Cloudflare Worker 網址！"); return; }
  try {
    const res = await fetch(`${url}/api/health`, { cache: "no-store" });
    const data = await res.json();
    if (res.ok && data.ok) {
      showToast(`✅ 雲端資料庫連線成功！（儲存引擎：${data.storage}）`);
    } else {
      showToast("⚠️ 伺服器有回應但格式不符，請確認部署的是本專案 worker.js");
    }
  } catch (err) {
    showToast("❌ 連線失敗，請檢查網址與 CORS 設定：" + err.message);
  }
}

function saveCloudApiFromModal() {
  const url = (document.getElementById("cloudApiInput").value || "").trim().replace(/\/+$/, "");
  setCloudApiUrl(url);
  showToast(url ? "已儲存雲端資料庫網址！點「複製全班平板同步連結」即可同步給學生" : "已切換為本機同步模式");
  renderLaunchHub();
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
      showToast("每節課最多只能指定 5 種案件！請先取消其中一案。");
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
          <div style="font-weight:800;"><span class="case-num-badge">#${c.seq}</span>案號 ${c.id}（${c.age}歲）</div>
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
  showToast("已還原預設（第一節課僅開放楊承勳命案，其餘隱藏），請按「儲存課程設定」生效");
}

async function saveCourseSettings() {
  if (!teacherDraftConfig) return;
  courseConfig = sanitizeCourseConfig(teacherDraftConfig);
  localStorage.setItem(COURSE_CONFIG_KEY, JSON.stringify(courseConfig));
  await saveCourseConfigCloud(courseConfig);
  closeCourseSettingsModal();

  const pool = getAllowedCasesPool();
  if (pool.length && !pool.some((c) => c.id === selectedCaseId)) {
    selectedCaseId = pool[0].id;
    loadSavedVerdictIntoDraft();
  }
  renderAllHome();
  showToast(courseConfig.freeBrowseAllowed
    ? "已儲存並開放自由瀏覽！（學生點左上角回首頁或重整首頁即可看到開關）"
    : "已儲存三節課指定案件設定！");
}

function copyTabletSyncLink() {
  const cfgObj = teacherDraftConfig || courseConfig;
  const encoded = btoa(encodeURIComponent(JSON.stringify(cfgObj)));
  const api = getCloudApiUrl();
  const base = window.location.origin + window.location.pathname;
  const url = api ? `${base}?api=${encodeURIComponent(api)}&cfg=${encoded}` : `${base}?cfg=${encoded}`;
  navigator.clipboard.writeText(url).then(() => {
    showToast("已複製全班平板同步連結（含三節課設定與雲端資料庫網址）！");
  }).catch(() => {
    prompt("請複製以下全班平板同步連結：", url);
  });
}

/* ==========================================================================
   統一渲染與即時同步啟動
   ========================================================================== */
function syncTeacherAdminButtons() {
  const teacher = typeof isTeacherUser === "function" && isTeacherUser();
  const btn = document.getElementById("courseSettingsBtn");
  if (btn) btn.style.display = teacher ? "" : "none";
}

function renderAllHome() {
  syncTeacherAdminButtons();
  renderCourseLessonBar();
  renderCategories();
  renderCaseList();
  renderBench();
  renderLaunchHub();
  renderClassSummary();
}

function onStudentAuthChanged() {
  loadSavedVerdictIntoDraft();
  renderAllHome();
}

function onTeacherClassChanged() {
  loadSavedVerdictIntoDraft();
  renderAllHome();
}

// Init
initPreferences();
initStudentAuthGate();
const initialPool = getAllowedCasesPool();
if (initialPool.length && !initialPool.some((c) => c.id === selectedCaseId)) {
  selectedCaseId = initialPool[0].id;
}
loadSavedVerdictIntoDraft();
renderAllHome();
startRealtimePolling(
  () => ({ classCode: getActiveClassCode(), caseId: selectedCaseId, topicKey: selectedCaseId }),
  () => {
    renderLaunchHub();
    renderClassSummary();
  },
  20000
);
