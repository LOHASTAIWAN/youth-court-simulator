/* ==========================================================================
   極簡三層全頁模式 (clean-ui.js)
   - 班級白名單試用模式：預設中三 301、302、303 三班自動啟用，其餘班級維持原版零干擾
   - 老師可於「教師設定」隨時增減試用班級、一鍵預覽新版，或一鍵全面切換全校正式版
   - 三層專注流程：
     1) 課程入口全頁：第2節課3案 ／ 第3節課3案 ／ 全部21案自由瀏覽
     2) 進入課程全頁：頁面上方只顯示本節3案選項（或21案篩選）
     3) 單一案件全頁：置頂三大按鈕（本案動畫・本案 Threads 討論區・本案白板投票區）＋ 回首頁 ／ 回到這節課程
   ========================================================================== */

const DEFAULT_CLEAN_PILOT_CLASSES = ["301", "302", "303"];
const CLEAN_TEACHER_PREVIEW_KEY = "yc_teacher_clean_preview_v1";

const cleanState = {
  view: "home",        // "home" | "lesson" | "case"
  lesson: "2",         // "2" | "3" | "all"
  caseId: "6-1",
  caseTab: "story",    // "story" | "law" | "roles"
  ageSim: null,        // null | "minor" | "adult"
  allSearch: "",
  allCatId: 0,
  allAgeFilter: "all",
  moreMenuOpen: false
};

function getCleanPilotClasses() {
  if (typeof courseConfig !== "undefined" && courseConfig && Array.isArray(courseConfig.pilotClasses)) {
    return courseConfig.pilotClasses.map(String);
  }
  return [...DEFAULT_CLEAN_PILOT_CLASSES];
}

function isCleanPilotAllEnabled() {
  return Boolean(typeof courseConfig !== "undefined" && courseConfig && courseConfig.pilotAllClasses);
}

function isClassInCleanPilot(classCode) {
  if (isCleanPilotAllEnabled()) return true;
  if (!classCode) return false;
  return getCleanPilotClasses().includes(String(classCode));
}

function isCleanUiActive() {
  const params = new URLSearchParams(window.location.search);
  const uiParam = params.get("ui");
  if (uiParam === "classic") {
    try { sessionStorage.setItem(CLEAN_TEACHER_PREVIEW_KEY, "classic"); } catch (_) {}
    return false;
  }
  if (uiParam === "clean") {
    try { sessionStorage.setItem(CLEAN_TEACHER_PREVIEW_KEY, "clean"); } catch (_) {}
    return true;
  }

  const user = typeof getEffectiveUser === "function" ? getEffectiveUser() : null;
  if (!user) return false;

  if (user.isTeacher) {
    try {
      const pref = sessionStorage.getItem(CLEAN_TEACHER_PREVIEW_KEY);
      if (pref === "clean") return true;
      if (pref === "classic") return false;
    } catch (_) {}
    return false;
  }

  return isClassInCleanPilot(user.classCode);
}

function setTeacherCleanPreview(enable) {
  try {
    sessionStorage.setItem(CLEAN_TEACHER_PREVIEW_KEY, enable ? "clean" : "classic");
  } catch (_) {}
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("ui", enable ? "clean" : "classic");
    if (enable && !url.searchParams.get("view")) url.searchParams.set("view", "home");
    window.history.replaceState({}, "", url.toString());
  } catch (_) {}
  if (enable) {
    cleanState.view = "home";
  }
  syncCleanUiMode();
  if (typeof showToast === "function") {
    showToast(enable ? "✨ 已切換為「新版極簡全頁介面」預覽模式！" : "📋 已切回原版工作台介面！");
  }
}

function parseCleanUrlState() {
  const p = new URLSearchParams(window.location.search);
  const v = p.get("view");
  const l = p.get("lesson") || p.get("from");
  const cid = p.get("case") || p.get("topic");
  if (l === "2" || l === "3" || l === "all") cleanState.lesson = l;
  if (cid && typeof CASES_DATA !== "undefined" && CASES_DATA.some((c) => c.id === cid)) {
    cleanState.caseId = cid;
    if (!l) {
      if (["6-1", "5-1", "7-2"].includes(cid)) cleanState.lesson = "2";
      else if (["6-2", "6-3", "5-2"].includes(cid)) cleanState.lesson = "3";
      else cleanState.lesson = "all";
    }
  }
  if (v === "home" || v === "lesson" || v === "case") {
    cleanState.view = v;
  } else if (cid) {
    cleanState.view = "case";
  } else if (l) {
    cleanState.view = "lesson";
  }
}

function syncCleanUrl() {
  if (!isCleanUiActive()) return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("view", cleanState.view);
    if (cleanState.view === "lesson" || cleanState.view === "case") {
      url.searchParams.set("lesson", cleanState.lesson);
    } else {
      url.searchParams.delete("lesson");
    }
    if (cleanState.view === "case") {
      url.searchParams.set("case", cleanState.caseId);
    } else {
      url.searchParams.delete("case");
    }
    window.history.replaceState({}, "", url.toString());
  } catch (_) {}
}

function getCleanLessonCases(lessonKey) {
  if (lessonKey === "2") {
    const ids = typeof getEffectiveLessonCaseIds === "function" ? getEffectiveLessonCaseIds(2) : ["6-1", "5-1", "7-2"];
    const list = (ids.length ? ids : ["6-1", "5-1", "7-2"])
      .map((id) => CASES_DATA.find((c) => c.id === id))
      .filter(Boolean);
    return list.slice(0, 3);
  }
  if (lessonKey === "3") {
    const ids = typeof getEffectiveLessonCaseIds === "function" ? getEffectiveLessonCaseIds(3) : ["6-2", "6-3", "5-2"];
    const list = (ids.length ? ids : ["6-2", "6-3", "5-2"])
      .map((id) => CASES_DATA.find((c) => c.id === id))
      .filter(Boolean);
    return list.slice(0, 3);
  }
  return CASES_DATA;
}

function getCleanLessonLabel(lessonKey) {
  if (lessonKey === "2") return "第二節課（指定 3 案）";
  if (lessonKey === "3") return "第三節課（指定 3 案）";
  return `全部 ${CASES_DATA.length} 案自由瀏覽`;
}

function goCleanHome() {
  cleanState.view = "home";
  cleanState.moreMenuOpen = false;
  syncCleanUrl();
  renderCleanUi();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function goCleanLesson(lessonKey) {
  cleanState.view = "lesson";
  cleanState.lesson = String(lessonKey || "2");
  cleanState.moreMenuOpen = false;
  if (cleanState.lesson === "2" || cleanState.lesson === "3") {
    const cases = getCleanLessonCases(cleanState.lesson);
    if (cases.length && !cases.some((c) => c.id === cleanState.caseId)) {
      cleanState.caseId = cases[0].id;
    }
  }
  syncCleanUrl();
  renderCleanUi();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function goCleanCase(caseId, lessonKey) {
  if (lessonKey) cleanState.lesson = String(lessonKey);
  cleanState.caseId = String(caseId);
  cleanState.view = "case";
  cleanState.caseTab = "story";
  cleanState.ageSim = null;
  cleanState.moreMenuOpen = false;
  // 同步主狀態，讓 WebSocket 訂閱自動切到本案以取得即時則數與票數
  if (typeof selectedCaseId !== "undefined") {
    selectedCaseId = cleanState.caseId;
  }
  syncCleanUrl();
  renderCleanUi();
  window.scrollTo({ top: 0, behavior: "instant" });
  if (typeof window.__YC_SYNC_WAKE__ === "function") {
    window.__YC_SYNC_WAKE__();
  } else if (typeof pullClassRealtimeSync === "function" && typeof getActiveClassCode === "function") {
    pullClassRealtimeSync(getActiveClassCode(), cleanState.caseId, cleanState.caseId, { includeConfig: false }).then(() => {
      if (isCleanUiActive() && cleanState.view === "case") renderCleanUi();
    });
  }
}

function setCleanCaseTab(tab) {
  cleanState.caseTab = tab;
  renderCleanUi();
}

function setCleanAgeSim(mode) {
  cleanState.ageSim = mode;
  renderCleanUi();
}

function toggleCleanMoreMenu(e) {
  if (e) e.stopPropagation();
  cleanState.moreMenuOpen = !cleanState.moreMenuOpen;
  const menu = document.getElementById("cleanMoreMenu");
  if (menu) menu.classList.toggle("open", cleanState.moreMenuOpen);
}

function onCleanAllSearch(val) {
  cleanState.allSearch = String(val || "").trim().toLowerCase();
  renderCleanAll21GridOnly();
}

function setCleanAllCat(catId) {
  cleanState.allCatId = Number(catId) || 0;
  renderCleanUi();
}

function setCleanAllAge(mode) {
  cleanState.allAgeFilter = mode;
  renderCleanUi();
}

document.addEventListener("click", () => {
  if (cleanState.moreMenuOpen) {
    cleanState.moreMenuOpen = false;
    const menu = document.getElementById("cleanMoreMenu");
    if (menu) menu.classList.remove("open");
  }
});

function buildCleanIdentityHtml() {
  const s = typeof getCurrentStudent === "function" ? getCurrentStudent() : null;
  if (!s) return "";
  if (s.isTeacher) {
    const viewCls = typeof getTeacherViewClass === "function" ? getTeacherViewClass() : "301";
    const opts = typeof CLASS_OPTIONS !== "undefined" ? CLASS_OPTIONS : [];
    const grouped = {};
    opts.forEach((c) => {
      if (!grouped[c.grade]) grouped[c.grade] = [];
      grouped[c.grade].push(c);
    });
    const optHtml = Object.entries(grouped).map(([grade, arr]) =>
      `<optgroup label="${escapeHtml(grade)}">${arr.map((c) =>
        `<option value="${c.code}" ${viewCls === c.code ? "selected" : ""}>${c.code} ${c.label}</option>`
      ).join("")}</optgroup>`
    ).join("");
    return `
      <div class="student-status-chip">
        <span class="student-chip-tag tag-teacher">🔐 教師</span>
        <select style="border:1px solid var(--border-strong);border-radius:7px;padding:2px 6px;font-size:0.78rem;font-weight:800;background:var(--surface);color:var(--ink);" onchange="setTeacherViewClass(this.value)" aria-label="教師檢視班級">
          ${optHtml}
        </select>
      </div>
    `;
  }
  const tagCls = s.gender === "男" ? "tag-boy" : "tag-girl";
  return `
    <div class="student-status-chip">
      <span class="student-chip-tag ${tagCls}">${escapeHtml(s.classCode)}班 ${escapeHtml(s.seat)}號</span>
      <span class="student-chip-name">${escapeHtml(s.name)}</span>
    </div>
  `;
}

function renderCleanHeaderHtml() {
  const isTeacher = typeof isTeacherUser === "function" && isTeacherUser();
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const isLarge = document.documentElement.getAttribute("data-font") === "large";
  return `
    <header class="clean-header">
      <div class="clean-header-inner">
        <button type="button" class="clean-brand-btn" onclick="goCleanHome()" title="回到課程首頁">
          <div class="brand-seal" aria-hidden="true" style="width:26px;height:26px;border-radius:7px;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 3v18"/><path d="M5 7h14"/>
              <path d="M5 7l-2.5 6a3.5 3.5 0 0 0 5 0L5 7Z"/>
              <path d="M19 7l-2.5 6a3.5 3.5 0 0 0 5 0L19 7Z"/>
              <path d="M8 21h8"/>
            </svg>
          </div>
          <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
            <span class="neon-brand-title" style="font-size:0.9rem;line-height:1.15;"><span class="brand-emoji">🌈🚨</span>青少年法治教育與個人與法律界限</span>
            <span class="brand-sub-drama" style="font-size:0.66rem;">我們與惡的距離</span>
          </div>
        </button>

        <div class="clean-header-actions">
          <a href="newyear-board.html?ui=clean" class="btn btn-sm btn-newyear-festive" title="臨時限定！進入本班 2027 新年雙面閃卡心願大白板">🎆 2027新年牆</a>
          <div class="clean-more-wrap">
            <button type="button" class="btn btn-sm" onclick="toggleCleanMoreMenu(event)">📚 專題 ▾</button>
            <div class="clean-more-menu ${cleanState.moreMenuOpen ? "open" : ""}" id="cleanMoreMenu" onclick="event.stopPropagation()">
              <a class="clean-more-item" href="age-law-guide.html">📜 年齡與民刑法對照</a>
              <a class="clean-more-item" href="age18.html">🚧 台灣 18 歲界線故事</a>
              <a class="clean-more-item" href="between-us.html">🎭 我們與惡的距離輿論法庭</a>
            </div>
          </div>
          ${isTeacher ? `<button type="button" class="btn btn-sm btn-primary" onclick="openCourseSettingsModal()">⚙️ 設定</button>` : ""}
          ${isTeacher ? `<button type="button" class="btn btn-sm" onclick="setTeacherCleanPreview(false)">原版</button>` : ""}
          <button type="button" class="btn btn-sm btn-icon" onclick="toggleFontSize(); renderCleanUi();" title="切換投影大字體">${isLarge ? "A-" : "A+"}</button>
          <button type="button" class="btn btn-sm btn-icon" onclick="toggleTheme(); renderCleanUi();" title="切換深色／明亮">${isDark ? "明亮" : "深色"}</button>
          ${buildCleanIdentityHtml()}
          <button type="button" class="btn btn-sm btn-logout-prominent" onclick="logoutAndClearMyRecords(true)">登出</button>
        </div>
      </div>
    </header>
  `;
}

function renderCleanPortalView() {
  const classCode = typeof getActiveClassCode === "function" ? getActiveClassCode() : "";
  const classLabel = typeof getActiveClassLabel === "function" ? getActiveClassLabel(classCode) : `${classCode}班`;
  const l2Cases = getCleanLessonCases("2");
  const l3Cases = getCleanLessonCases("3");
  const isAllMode = isCleanPilotAllEnabled();

  return `
    <div class="clean-portal-hero">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;width:100%;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
          <h2 style="margin:0;font-size:1.12rem;">請選擇課程：<strong>第 2 節</strong> 或 <strong>第 3 節</strong>（各 3 案）</h2>
          <span class="clean-pilot-pill">🏫 ${escapeHtml(classLabel)}｜${isAllMode ? "正式版" : "301–303 試用"}</span>
        </div>
        <span style="font-size:0.8rem;color:var(--ink-muted);">點選案件後預設直達「動畫・Threads・白板投票」三大選項</span>
      </div>
    </div>

    <div class="clean-course-grid">
      <!-- 第二節課 3 案（主視覺放大） -->
      <button type="button" class="clean-course-card accent-l2" onclick="goCleanLesson('2')">
        <div>
          <div class="clean-course-kicker">🟣 重點課程｜指定 3 案・附日漫真人配音動畫</div>
          <h3>第二節課（3 案）</h3>
          <p class="clean-course-desc">網路私密照外流、匿名公審誹謗與派對「積極同意」界線。</p>
          <div class="clean-case-preview-list">
            ${l2Cases.map((c) => `
              <div class="clean-case-preview-item">
                <span class="case-num-badge">#${c.seq}</span>
                <span>${escapeHtml(c.title.slice(0, 18))}${c.title.length > 18 ? "…" : ""}</span>
              </div>
            `).join("")}
          </div>
        </div>
        <div class="clean-course-cta">進入第二節課（3 案）→</div>
      </button>

      <!-- 第三節課 3 案（主視覺放大） -->
      <button type="button" class="clean-course-card accent-l3" onclick="goCleanLesson('3')">
        <div>
          <div class="clean-course-kicker">🔥 重點課程｜指定 3 案・附日漫真人配音動畫</div>
          <h3>第三節課（3 案）</h3>
          <p class="clean-course-desc">校園 AI Deepfake 換臉、遊戲點數誘拍共犯與迴轉壽司千萬求償。</p>
          <div class="clean-case-preview-list">
            ${l3Cases.map((c) => `
              <div class="clean-case-preview-item">
                <span class="case-num-badge">#${c.seq}</span>
                <span>${escapeHtml(c.title.slice(0, 18))}${c.title.length > 18 ? "…" : ""}</span>
              </div>
            `).join("")}
          </div>
        </div>
        <div class="clean-course-cta">進入第三節課（3 案）→</div>
      </button>

      <!-- 全部 21 案自由瀏覽（精簡輔助卡） -->
      <button type="button" class="clean-course-card accent-all" onclick="goCleanLesson('all')">
        <div>
          <div class="clean-course-kicker">🌐 完整題庫｜自由搜尋</div>
          <h3>全部 ${CASES_DATA.length} 案自由瀏覽</h3>
          <p class="clean-course-desc">探索台灣前十大未成年犯罪類型完整案例，支援搜尋與案類篩選。</p>
          <div class="clean-case-preview-list">
            <div class="clean-case-preview-item"><span class="case-num-badge">TOP 1–5</span><span>詐欺・竊盜・傷害・妨害自由・名譽</span></div>
            <div class="clean-case-preview-item"><span class="case-num-badge">TOP 6–10</span><span>性剝削・性暴力・毒品・競速・恐嚇</span></div>
            <div class="clean-case-preview-item"><span class="case-num-badge">${CASES_DATA.length} 案</span><span>皆支援 Threads 與白板投票</span></div>
          </div>
        </div>
        <div class="clean-course-cta">自由瀏覽全部 ${CASES_DATA.length} 案 →</div>
      </button>
    </div>
  `;
}

function renderCleanLesson3View() {
  const isL2 = cleanState.lesson === "2";
  const cases = getCleanLessonCases(cleanState.lesson);
  const classCode = typeof getActiveClassCode === "function" ? getActiveClassCode() : "";
  const otherLesson = isL2 ? "3" : "2";

  return `
    <div class="clean-lesson-topbar">
      <div class="clean-nav-group">
        <button type="button" class="clean-back-btn" onclick="goCleanHome()">🏠 回首頁</button>
        <span class="badge ${isL2 ? "age-minor" : "age-adult"}" style="font-size:0.86rem;padding:6px 12px;">
          ${isL2 ? "🟣 第二節課｜只顯示本節 3 案" : "🔥 第三節課｜只顯示本節 3 案"}
        </span>
      </div>
      <div class="clean-nav-group">
        <button type="button" class="btn btn-sm" onclick="goCleanLesson('${otherLesson}')">
          切換至第${otherLesson === "2" ? "二" : "三"}節課 (3案) ⇄
        </button>
        <button type="button" class="btn btn-sm" onclick="goCleanLesson('all')">🌐 全部 ${CASES_DATA.length} 案</button>
      </div>
    </div>

    <div class="clean-three-grid" id="cleanLessonThreeGrid">
      ${cases.map((c) => {
        const animeObj = typeof hasAnimeForCase === "function" && hasAnimeForCase(c.id) ? getAnimeCaseById(c.id) : null;
        const thumb = animeObj ? animeObj.scenes[0].image : "";
        const hook = animeObj ? animeObj.subtitle : (typeof formatFactSnippet === "function" ? formatFactSnippet(c.fact) : c.fact.slice(0, 70));
        const tCnt = typeof getClassPosts === "function" ? getClassPosts(classCode, c.id, "threads").length : 0;
        const vCnt = typeof getClassVotes === "function" ? getClassVotes(classCode, c.id).length : 0;
        const tPaused = typeof isThreadsPaused === "function" && isThreadsPaused(c.id);
        const wPaused = typeof isWhiteboardPaused === "function" && isWhiteboardPaused(c.id);
        return `
          <button type="button" class="clean-three-card" data-case-id="${escapeHtml(c.id)}" onclick="goCleanCase('${escapeHtml(c.id)}', '${cleanState.lesson}')">
            <div>
              ${thumb ? `
                <div class="clean-three-thumb-wrap">
                  <img src="${thumb}" alt="${escapeHtml(c.title)}" class="clean-three-thumb" />
                  <div class="clean-three-thumb-badges">
                    <span class="clean-thumb-pill">#${c.seq}｜案號 ${escapeHtml(c.id)}</span>
                    <span class="clean-thumb-pill" style="background:rgba(236,72,153,0.88);">🎬 附日漫動畫</span>
                  </div>
                </div>
              ` : ""}
              <div class="clean-three-body">
                <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                  <span class="age-tag ${c.isAdult ? "age-adult" : "age-minor"}">${c.age}歲${c.isAdult ? " 成年" : " 少年"}</span>
                  <span style="font-size:0.78rem;font-weight:800;color:var(--ink-muted);">${escapeHtml(c.catName.split("：")[1] || c.catName)}</span>
                </div>
                <h3>${escapeHtml(c.title)}</h3>
                <p class="clean-three-hook">${escapeHtml(hook)}</p>
                <div class="clean-three-stats">
                  <span class="clean-stat-chip">${tPaused ? "⏸️ Threads 暫停" : `⚡ Threads ${tCnt} 則`}</span>
                  <span class="clean-stat-chip">${wPaused ? "⏸️ 白板暫停" : `🏛️ 白板 ${vCnt} 票`}</span>
                </div>
              </div>
            </div>
            <div style="padding:0 18px 18px;">
              <div class="clean-three-enter">點選進入本案全頁（動畫・Threads・白板）→</div>
            </div>
          </button>
        `;
      }).join("")}
    </div>
  `;
}

function getCleanAll21Filtered() {
  return CASES_DATA.filter((c) => {
    if (cleanState.allCatId && c.catId !== cleanState.allCatId) return false;
    if (cleanState.allAgeFilter === "minor" && c.isAdult) return false;
    if (cleanState.allAgeFilter === "adult" && !c.isAdult) return false;
    if (cleanState.allSearch) {
      const hay = `${c.seq} ${c.id} ${c.title} ${c.catName} ${c.fact} ${c.lawTag}`.toLowerCase();
      if (!hay.includes(cleanState.allSearch)) return false;
    }
    return true;
  });
}

function buildCleanAll21CardsHtml() {
  const list = getCleanAll21Filtered();
  const classCode = typeof getActiveClassCode === "function" ? getActiveClassCode() : "";
  if (!list.length) {
    return `<div class="empty-state" style="grid-column:1/-1;padding:30px;">找不到符合條件的案件，請清除搜尋或切換案類。</div>`;
  }
  return list.map((c) => {
    const hasAnim = typeof hasAnimeForCase === "function" && hasAnimeForCase(c.id);
    const tCnt = typeof getClassPosts === "function" ? getClassPosts(classCode, c.id, "threads").length : 0;
    const vCnt = typeof getClassVotes === "function" ? getClassVotes(classCode, c.id).length : 0;
    return `
      <div class="clean-mini-case-card" data-case-id="${escapeHtml(c.id)}" onclick="goCleanCase('${escapeHtml(c.id)}', 'all')">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span class="case-id"><span class="case-num-badge">#${c.seq}</span>案號 ${escapeHtml(c.id)}</span>
          <div style="display:flex;gap:5px;align-items:center;">
            ${hasAnim ? `<span class="badge" style="background:rgba(236,72,153,0.16);color:#db2777;font-size:0.7rem;">🎬 動畫</span>` : ""}
            <span class="age-tag ${c.isAdult ? "age-adult" : "age-minor"}">${c.age}歲</span>
          </div>
        </div>
        <div style="font-weight:900;font-size:0.98rem;color:var(--ink);line-height:1.42;">${escapeHtml(c.title)}</div>
        <div style="font-size:0.8rem;color:var(--ink-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
          ${escapeHtml(typeof formatFactSnippet === "function" ? formatFactSnippet(c.fact) : c.fact.slice(0, 75))}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:6px;border-top:1px dashed var(--border);font-size:0.76rem;font-weight:800;color:var(--ink-muted);">
          <span>⚡ Threads ${tCnt} ｜ 🏛️ 白板 ${vCnt}</span>
          <span style="color:var(--navy);">開啟全頁 →</span>
        </div>
      </div>
    `;
  }).join("");
}

function renderCleanAll21GridOnly() {
  const el = document.getElementById("cleanAll21Grid");
  if (el) el.innerHTML = buildCleanAll21CardsHtml();
  const cnt = document.getElementById("cleanAll21Count");
  if (cnt) cnt.textContent = `共 ${getCleanAll21Filtered().length} / ${CASES_DATA.length} 案`;
}

function renderCleanAll21View() {
  const cats = typeof CATEGORIES !== "undefined" ? CATEGORIES : [];
  return `
    <div class="clean-lesson-topbar">
      <div class="clean-nav-group">
        <button type="button" class="clean-back-btn" onclick="goCleanHome()">🏠 回首頁</button>
        <span class="badge badge-brass" style="font-size:0.86rem;padding:6px 12px;">🌐 全部 ${CASES_DATA.length} 案自由瀏覽</span>
        <span id="cleanAll21Count" style="font-size:0.82rem;font-weight:800;color:var(--ink-muted);">共 ${getCleanAll21Filtered().length} / ${CASES_DATA.length} 案</span>
      </div>
      <div class="clean-nav-group">
        <button type="button" class="btn btn-sm" onclick="goCleanLesson('2')">🟣 第2節 (3案)</button>
        <button type="button" class="btn btn-sm" onclick="goCleanLesson('3')">🔥 第3節 (3案)</button>
      </div>
    </div>

    <div class="clean-all21-controls">
      <input type="search" class="search-input" style="flex:1;min-width:220px;" placeholder="搜尋案件編號、關鍵字或罪名..." value="${escapeHtml(cleanState.allSearch)}" oninput="onCleanAllSearch(this.value)" />
      <div class="segmented">
        <button type="button" class="${cleanState.allAgeFilter === "all" ? "active" : ""}" onclick="setCleanAllAge('all')">全部年齡</button>
        <button type="button" class="${cleanState.allAgeFilter === "minor" ? "active" : ""}" onclick="setCleanAllAge('minor')">15–17歲 少事法</button>
        <button type="button" class="${cleanState.allAgeFilter === "adult" ? "active" : ""}" onclick="setCleanAllAge('adult')">18歲 成年</button>
      </div>
    </div>

    <div class="clean-cat-strip">
      <button type="button" class="clean-cat-chip ${cleanState.allCatId === 0 ? "active" : ""}" onclick="setCleanAllCat(0)">全部類型 (${CASES_DATA.length})</button>
      ${cats.map((cat) => `
        <button type="button" class="clean-cat-chip ${cleanState.allCatId === cat.id ? "active" : ""}" onclick="setCleanAllCat(${cat.id})">
          ${cat.isSpecial ? "🚨 " : `${cat.id}. `}${escapeHtml(cat.name)}
        </button>
      `).join("")}
    </div>

    <div class="clean-all21-grid" id="cleanAll21Grid">
      ${buildCleanAll21CardsHtml()}
    </div>
  `;
}

function renderCleanCaseView() {
  const c = CASES_DATA.find((x) => x.id === cleanState.caseId) || CASES_DATA[0];
  const lessonKey = cleanState.lesson || "2";
  const lessonLabel = getCleanLessonLabel(lessonKey);
  const siblings = (lessonKey === "2" || lessonKey === "3") ? getCleanLessonCases(lessonKey) : [];
  const classCode = typeof getActiveClassCode === "function" ? getActiveClassCode() : "";
  const tCnt = typeof getClassPosts === "function" ? getClassPosts(classCode, c.id, "threads").length : 0;
  const vCnt = typeof getClassVotes === "function" ? getClassVotes(classCode, c.id).length : 0;
  const tPaused = typeof isThreadsPaused === "function" && isThreadsPaused(c.id);
  const wPaused = typeof isWhiteboardPaused === "function" && isWhiteboardPaused(c.id);
  const animeObj = typeof hasAnimeForCase === "function" && hasAnimeForCase(c.id) ? getAnimeCaseById(c.id) : null;
  const law = typeof getCaseLawDetail === "function" ? getCaseLawDetail(c.id) : null;
  const activeAgeMode = cleanState.ageSim || (c.isAdult ? "adult" : "minor");
  const isHypothetical = (activeAgeMode === "adult") !== Boolean(c.isAdult);
  const teacherPauseHtml = typeof renderTeacherQuickPauseBarHtml === "function" ? renderTeacherQuickPauseBarHtml(c.id) : "";

  const threadsUrl = `social-full.html?topic=${encodeURIComponent(c.id)}&from=${encodeURIComponent(lessonKey)}&ui=clean`;
  const wbUrl = `whiteboard.html?case=${encodeURIComponent(c.id)}&from=${encodeURIComponent(lessonKey)}&ui=clean`;
  const animeUrl = animeObj
    ? `case-anime.html?case=${encodeURIComponent(c.id)}&from=${encodeURIComponent(lessonKey)}&ui=clean`
    : (c.dedicatedUrl ? `${c.dedicatedUrl}?from=${encodeURIComponent(lessonKey)}&ui=clean` : "");

  const animeBtnHtml = animeObj
    ? `<a href="${animeUrl}" class="clean-action-btn clean-action-anime">🎬 本案動畫劇場（真人配音）</a>`
    : (c.dedicatedUrl
        ? `<a href="${animeUrl}" class="clean-action-btn clean-action-anime">📖 楊承勳命案專題全頁</a>`
        : `<span class="clean-action-btn clean-action-disabled" aria-disabled="true">🎬 本案無動畫（請先讀案情）</span>`);

  const threadsBtnHtml = `
    <a href="${threadsUrl}" class="clean-action-btn clean-action-threads ${tPaused ? "clean-action-paused" : ""}">
      ${tPaused ? `⏸️ Threads 討論區（暫停中・${tCnt}則）` : `⚡ 本案 Threads 討論區（${tCnt} 則）`}
    </a>
  `;

  const wbBtnHtml = `
    <a href="${wbUrl}" class="clean-action-btn clean-action-wb ${wPaused ? "clean-action-paused" : ""}">
      ${wPaused ? `⏸️ 白板投票區（暫停中・${vCnt}票）` : `🏛️ 本案白板投票區（${vCnt} 票）`}
    </a>
  `;

  let tabBodyHtml = "";
  if (cleanState.caseTab === "story") {
    tabBodyHtml = `
      ${animeObj ? `
        <div class="anime-launch-banner" style="margin-bottom:16px;">
          <div class="anime-launch-left">
            <img src="${animeObj.scenes[0].image}" alt="${escapeHtml(animeObj.title)}" class="anime-launch-thumb" />
            <div>
              <div style="font-size:0.76rem;font-weight:900;color:#f472b6;">🎬 本案專屬日漫風格動畫劇場（8 幕真人配音 × BGM）</div>
              <div style="font-size:1rem;font-weight:900;color:#ffffff;margin:2px 0;">《${escapeHtml(animeObj.title)}》</div>
              <div style="font-size:0.82rem;color:#cbd5e1;">${escapeHtml(animeObj.subtitle)}</div>
            </div>
          </div>
          <a href="${animeUrl}" class="anime-launch-btn">▶ 播放本案動畫 →</a>
        </div>
      ` : ""}
      <div class="fact-dossier" style="margin-bottom:0;">
        <div class="section-label">客觀案情卷宗（中立事實報導）</div>
        ${typeof formatFactHtml === "function" ? formatFactHtml(c.fact) : `<p>${escapeHtml(c.fact)}</p>`}
      </div>
    `;
  } else if (cleanState.caseTab === "law" && law) {
    tabBodyHtml = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
        <strong style="color:var(--brass);font-size:0.96rem;">⚖️ 適用法制量尺（少事法 × 刑法 × 民法）</strong>
        <div class="segmented">
          <button type="button" class="${activeAgeMode === "minor" ? "active" : ""}" onclick="setCleanAgeSim('minor')">🔵 未成年（14–17歲 限制責任能力）</button>
          <button type="button" class="${activeAgeMode === "adult" ? "active" : ""}" onclick="setCleanAgeSim('adult')">🔴 已成年（滿18歲 完全責任能力）</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:14px;font-size:0.9rem;">
        <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px 14px;">
          <div style="font-weight:900;color:var(--navy);margin-bottom:4px;">📘 少事法依據</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(law.youthLaw)}</div>
        </div>
        <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px 14px;">
          <div style="font-weight:900;color:var(--crimson);margin-bottom:4px;">📕 刑法／特別刑法依據</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(law.criminalLaw)}</div>
        </div>
        <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px 14px;">
          <div style="font-weight:900;color:var(--sage);margin-bottom:4px;">📗 民法賠償依據</div>
          <div style="color:var(--ink-secondary);">${escapeHtml(law.civilLaw)}</div>
        </div>
      </div>
      <div class="age-outcome-box ${activeAgeMode === "minor" ? "outcome-17" : "outcome-18"}" style="padding:14px 16px;font-size:0.94rem;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
          <strong>${activeAgeMode === "minor" ? "🔵 未成年（14–17歲）量刑與賠償標準" : "🔴 已成年（滿18歲）量刑與賠償標準"}</strong>
          <span class="badge ${isHypothetical ? "badge-brass" : (c.isAdult ? "age-adult" : "age-minor")}">
            ${isHypothetical ? "假設切換情境對照" : "本案實際年齡標準"}
          </span>
        </div>
        <div>${escapeHtml(activeAgeMode === "minor" ? law.minorStandard : law.adultStandard)}</div>
      </div>
    `;
  } else {
    const roles = [
      { css: "role-youth", title: "少年與辯護輔佐人", pillar: "情｜處境與動機", text: c.youth },
      { css: "role-victim", title: "被害人與家屬", pillar: "理｜創傷與損害填補", text: c.victim },
      { css: "role-officer", title: "少年調查官", pillar: "矯｜再犯風險與資源", text: c.officer },
      { css: "role-prosecutor", title: "檢察官／社會公益", pillar: "法｜治安底線與預防", text: c.prosecutor }
    ];
    tabBodyHtml = `
      <div class="perspectives-grid">
        ${roles.map((r) => `
          <div class="role-card ${r.css}">
            <div class="role-card-head">
              <h4>${r.title}</h4>
              <span class="role-pillar">${r.pillar}</span>
            </div>
            <p>${escapeHtml(r.text)}</p>
          </div>
        `).join("")}
      </div>
    `;
  }

  return `
    <!-- 置頂固定操作列：回首頁 ／ 回本節課程 ＋ 三大功能按鈕（動畫・Threads・白板） -->
    <div class="clean-case-sticky-bar" id="cleanCaseStickyBar">
      <div class="clean-case-nav-row">
        <div class="clean-nav-group">
          <button type="button" class="clean-back-btn" onclick="goCleanHome()">🏠 回首頁</button>
          <button type="button" class="clean-back-btn" onclick="goCleanLesson('${escapeHtml(lessonKey)}')">← 回到${escapeHtml(lessonLabel)}</button>
        </div>
        ${siblings.length ? `
          <div class="clean-sibling-pills" aria-label="快速切換本節其他案件">
            <span style="font-size:0.76rem;font-weight:800;color:var(--ink-muted);">本節 3 案：</span>
            ${siblings.map((sc) => `
              <button type="button" class="clean-sibling-pill ${sc.id === c.id ? "active" : ""}" onclick="goCleanCase('${escapeHtml(sc.id)}', '${escapeHtml(lessonKey)}')">
                #${sc.seq} ${escapeHtml(sc.title.slice(0, 8))}…
              </button>
            `).join("")}
          </div>
        ` : ""}
      </div>

      <div class="clean-tri-actions" id="cleanCaseTriActions">
        ${animeBtnHtml}
        ${threadsBtnHtml}
        ${wbBtnHtml}
      </div>
    </div>

    ${teacherPauseHtml ? `<div style="margin-bottom:14px;">${teacherPauseHtml}</div>` : ""}

    <!-- 單一案件全版閱讀區 -->
    <article class="clean-case-article">
      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;">
        <span class="badge badge-brass">編號 #${c.seq}｜案號 ${escapeHtml(c.id)}｜${escapeHtml(c.catName)}</span>
        <span class="badge ${c.isAdult ? "age-adult" : "age-minor"}">行為人年齡：${c.age} 歲（${c.isAdult ? "已成年" : "未成年"}）</span>
        ${c.sourceTag ? `<span class="source-origin-badge">${escapeHtml(c.sourceTag)}</span>` : ""}
      </div>

      <h2 class="clean-case-title">${escapeHtml(c.title)}</h2>

      <div class="clean-read-tabs" role="tablist">
        <button type="button" class="clean-read-tab ${cleanState.caseTab === "story" ? "active" : ""}" onclick="setCleanCaseTab('story')">📖 案情經過</button>
        <button type="button" class="clean-read-tab ${cleanState.caseTab === "law" ? "active" : ""}" onclick="setCleanCaseTab('law')">⚖️ 適用法條與成年／未成年對照</button>
        <button type="button" class="clean-read-tab ${cleanState.caseTab === "roles" ? "active" : ""}" onclick="setCleanCaseTab('roles')">🎭 四方立場（情理矯法）</button>
      </div>

      <div>${tabBodyHtml}</div>

      <div class="clean-case-bottom-cta">
        <div style="font-size:0.86rem;font-weight:900;color:var(--ink-secondary);">📌 讀完案情了嗎？立刻進入本案互動：</div>
        <div class="clean-tri-actions">
          ${animeBtnHtml}
          ${threadsBtnHtml}
          ${wbBtnHtml}
        </div>
      </div>
    </article>
  `;
}

function renderCleanUi() {
  const root = document.getElementById("cleanUiRoot");
  if (!root || !isCleanUiActive()) return;

  let bodyHtml = "";
  if (cleanState.view === "lesson") {
    bodyHtml = cleanState.lesson === "all" ? renderCleanAll21View() : renderCleanLesson3View();
  } else if (cleanState.view === "case") {
    bodyHtml = renderCleanCaseView();
  } else {
    bodyHtml = renderCleanPortalView();
  }

  root.innerHTML = `
    ${renderCleanHeaderHtml()}
    <main class="clean-stage">
      ${bodyHtml}
    </main>
  `;
}

function syncCleanUiMode() {
  const active = isCleanUiActive();
  document.body.classList.toggle("clean-ui-active", active);
  const classicPreviewBtn = document.getElementById("classicPreviewCleanBtn");
  if (classicPreviewBtn) {
    const isTeacher = typeof isTeacherUser === "function" && isTeacherUser();
    classicPreviewBtn.style.display = (isTeacher && !active) ? "" : "none";
  }
  if (active) {
    renderCleanUi();
  }
}

// 掛載初始化（於 app.js 之後載入執行）
parseCleanUrlState();
syncCleanUiMode();
