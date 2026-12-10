/* ==========================================================================
   共用白板視覺化模組：即時登入學生留言牆 × 清晰美觀互動熱力圖
   - 支援 300+ 位學生同時投票與留言即時更新，不打斷搜尋／篩選操作
   - 提供：
     1. 班級 × 量刑階梯 2D 互動熱力圖（點擊格子即可篩選該班該立場同學留言）
     2. 司法光譜熱力分布帶 ＋ 有罪／無罪拔河 ＋ 男女組立場對比
     3. 即時所有登入學生留言牆（班級、立場、有留言、關鍵字、排序）
     4. 即時線上登入名單（顯示已投票／討論中狀態）
   ========================================================================== */

(function (global) {
  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatClock(ts, fallback) {
    if (!ts) return fallback || "";
    try {
      return new Date(ts).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch (_) {
      return fallback || "";
    }
  }

  function heatLevelFromPct(pct, count) {
    if (!count || count <= 0) return 0;
    if (pct < 15) return 1;
    if (pct < 30) return 2;
    if (pct < 48) return 3;
    if (pct < 68) return 4;
    return 5;
  }

  function getCaseBucket(v) {
    if (!v.guilty || v.sentenceIdx === 0) return "free";
    if (v.sentenceIdx === 1) return "light";
    if (v.sentenceIdx === 2 || v.sentenceIdx === 3) return "mid";
    return "heavy";
  }

  const SENTENCE_SHORT_META = [
    { code: "A", short: "無罪/不付審理", color: "#2d6a4f", bucket: "free" },
    { code: "B", short: "訓誡/假日輔導", color: "#1d4e89", bucket: "light" },
    { code: "C", short: "保護管束", color: "#b7791f", bucket: "mid" },
    { code: "D", short: "安置輔導", color: "#c05621", bucket: "mid" },
    { code: "E", short: "感化教育", color: "#c53030", bucket: "heavy" },
    { code: "F", short: "移送刑法", color: "#742a2a", bucket: "heavy" }
  ];

  const ALL_CLASS_CODES = ["301", "302", "303", "304", "305", "306", "307", "308", "309", "310", "311", "312"];

  function renderSyncBarHtml(syncHandlerExpr) {
    if (!global.YouthCourtSync) return "";
    const st = global.YouthCourtSync.getStatus();
    const isTeacher = typeof global.isTeacherUser === "function" && global.isTeacherUser();
    const timeStr = st.lastSyncAt ? formatClock(st.lastSyncAt, "--:--:--") : "--:--:--";
    const onlineStudents = (st.onlineUsers || []).filter((u) => !u.isTeacher).length;
    const modeTag = st.transport === "ws" ? "Cloudflare 白板即時推播中" : "Cloudflare 白板雲端同步中";

    if (st.isCloud && st.connected) {
      return `
        <span class="sync-pill sync-live"><span class="sync-dot"></span>${modeTag}｜線上登入學生 ${onlineStudents} 人</span>
        <span class="sync-time">最後同步 ${timeStr}</span>
        <button type="button" class="btn btn-sm" style="padding:3px 9px;font-size:0.74rem;" onclick="${syncHandlerExpr}">↻ 立即同步</button>
      `;
    }
    if (st.isCloud && !st.connected) {
      return `
        <span class="sync-pill sync-warn"><span class="sync-dot"></span>Cloudflare 連線重試中（${esc(st.lastError || "請稍候")}）</span>
        <button type="button" class="btn btn-sm" style="padding:3px 9px;font-size:0.74rem;" onclick="${syncHandlerExpr}">↻ 重試</button>
        ${isTeacher ? `<button type="button" class="btn btn-sm btn-primary" style="padding:3px 9px;font-size:0.74rem;" onclick="YouthCourtSync.openCloudSyncModal()">⚙️ 檢查設定</button>` : ""}
      `;
    }
    return `
      <span class="sync-pill sync-local"><span class="sync-dot"></span>本機模式（尚未設定 Cloudflare Worker 網址）</span>
      ${isTeacher ? `<button type="button" class="btn btn-sm btn-primary" style="padding:3px 9px;font-size:0.74rem;" onclick="YouthCourtSync.openCloudSyncModal()">☁️ 設定 Cloudflare 即時同步</button>` : ""}
    `;
  }

  // =========================================================================
  // 1. 案件審判白板控制器（供 index.html 與 whiteboard.html 共用）
  // =========================================================================
  const caseUiInstances = {};

  function getCaseUiState(containerId) {
    if (!caseUiInstances[containerId]) {
      caseUiInstances[containerId] = {
        filterClass: "all",
        filterBucket: "all",
        filterSentenceIdx: -1, // -1 = all, 0..5 = specific tier from heatmap click
        onlyComments: false,
        searchText: "",
        sortBy: "newest",
        showAllClasses: false,
        viewMode: "cards", // "cards" | "magnets"
        rosterOpen: false,
        lastVotes: [],
        shellMounted: false
      };
    }
    return caseUiInstances[containerId];
  }

  function ensureCaseShell(containerId) {
    const host = document.getElementById(containerId);
    if (!host) return null;
    const st = getCaseUiState(containerId);
    if (st.shellMounted && document.getElementById(`${containerId}_liveCards`)) {
      return st;
    }
    st.shellMounted = true;
    const safeId = containerId.replace(/'/g, "");
    host.innerHTML = `
      <div class="sync-status-bar" id="${containerId}_syncBar"></div>
      <div class="wb-kpi-grid" id="${containerId}_kpiGrid"></div>
      <div id="${containerId}_heatmapWrap"></div>
      <div class="wb-live-feed-panel">
        <div class="wb-feed-header">
          <div>
            <h3 style="font-family:var(--font-serif);font-size:1.06rem;margin:0;">💬 即時登入學生留言與投票資訊牆</h3>
            <div id="${containerId}_feedSummary" style="font-size:0.79rem;color:var(--ink-muted);margin-top:2px;">載入中...</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <span id="${containerId}_activeChip"></span>
            <div class="segmented" role="group" aria-label="白板顯示切換">
              <button type="button" id="${containerId}_modeCards" class="active" onclick="WhiteboardUI.setCaseViewMode('${safeId}','cards')">💬 留言卡片牆</button>
              <button type="button" id="${containerId}_modeMagnets" onclick="WhiteboardUI.setCaseViewMode('${safeId}','magnets')">🧲 四派磁鐵牆</button>
            </div>
          </div>
        </div>

        <div class="live-comments-controls">
          <select id="${containerId}_clsFilter" class="wb-filter-select" onchange="WhiteboardUI.updateCaseFilter('${safeId}','filterClass',this.value)" aria-label="篩選班級">
            <option value="all">全部班級</option>
          </select>
          <select id="${containerId}_bucketFilter" class="wb-filter-select" onchange="WhiteboardUI.updateCaseFilter('${safeId}','filterBucket',this.value)" aria-label="篩選立場">
            <option value="all">全部立場派別</option>
            <option value="free">🟢 無罪／不付審理</option>
            <option value="light">🔵 訓誡／假日輔導</option>
            <option value="mid">🟡 保護管束／安置</option>
            <option value="heavy">🔴 感化教育／刑法</option>
          </select>
          <select id="${containerId}_sortSel" class="wb-filter-select" onchange="WhiteboardUI.updateCaseFilter('${safeId}','sortBy',this.value)" aria-label="排序方式">
            <option value="newest">最新更新優先</option>
            <option value="classSeat">依班級座號排序</option>
            <option value="scoreAsc">量刑由輕到重</option>
            <option value="scoreDesc">量刑由重到輕</option>
          </select>
          <label class="wb-filter-check">
            <input type="checkbox" id="${containerId}_onlyCmt" onchange="WhiteboardUI.updateCaseFilter('${safeId}','onlyComments',this.checked)" />
            <span>僅看有留言</span>
          </label>
          <input type="search" id="${containerId}_searchInp" class="wb-filter-search" placeholder="搜尋姓名、座號或留言關鍵字..." oninput="WhiteboardUI.updateCaseFilter('${safeId}','searchText',this.value)" />
        </div>

        <div id="${containerId}_liveCards"></div>
      </div>

      <div id="${containerId}_onlineRoster"></div>
      <div class="wb-insight-box" id="${containerId}_insightBox"></div>
    `;
    return st;
  }

  function renderCaseWhiteboard(containerId, votesInput) {
    const st = ensureCaseShell(containerId);
    if (!st) return;
    const votes = Array.isArray(votesInput) ? votesInput : [];
    st.lastVotes = votes;

    const safeId = containerId.replace(/'/g, "");
    const syncBar = document.getElementById(`${containerId}_syncBar`);
    if (syncBar) {
      syncBar.innerHTML = renderSyncBarHtml("YouthCourtSync.refreshAllSubscriptions(true)");
    }

    const total = votes.length;
    const guiltyVotes = votes.filter((v) => v.guilty);
    const notGuiltyVotes = votes.filter((v) => !v.guilty);
    const guiltyPct = total ? Math.round((guiltyVotes.length / total) * 100) : 0;
    const notGuiltyPct = total ? 100 - guiltyPct : 0;
    const avgScore = total ? Math.round(votes.reduce((s, v) => s + (Number(v.score) || 0), 0) / total) : 0;
    const withReasonsCount = votes.filter((v) => v.reason && String(v.reason).trim()).length;
    const changedCount = votes.filter((v) => v.changedMind).length;

    const onlineAll = (global.YouthCourtSync && global.YouthCourtSync.getStatus().onlineUsers) || [];
    const onlineStudents = onlineAll.filter((u) => !u.isTeacher);
    const votedKeySet = new Set(votes.map((v) => v.voterKey));
    const onlineVotedCount = onlineStudents.filter((u) => votedKeySet.has(u.userKey)).length;

    const boyVotes = votes.filter((v) => v.gender === "男");
    const girlVotes = votes.filter((v) => v.gender === "女");
    const boyAvg = boyVotes.length ? Math.round(boyVotes.reduce((s, v) => s + (Number(v.score) || 0), 0) / boyVotes.length) : null;
    const girlAvg = girlVotes.length ? Math.round(girlVotes.reduce((s, v) => s + (Number(v.score) || 0), 0) / girlVotes.length) : null;
    const boyGPct = boyVotes.length ? Math.round((boyVotes.filter((v) => v.guilty).length / boyVotes.length) * 100) : null;
    const girlGPct = girlVotes.length ? Math.round((girlVotes.filter((v) => v.guilty).length / girlVotes.length) * 100) : null;

    // 1. KPI Summary Row
    const kpiEl = document.getElementById(`${containerId}_kpiGrid`);
    if (kpiEl) {
      const stanceLabel = !total ? "等待首票" : (avgScore <= 35 ? "修復保護傾向" : (avgScore <= 69 ? "折衷平衡傾向" : "嚴懲防衛傾向"));
      kpiEl.innerHTML = `
        <div class="wb-kpi-card">
          <div class="wb-kpi-label">總投票人數</div>
          <div class="wb-kpi-val">${total} <span class="wb-kpi-unit">人</span></div>
          <div class="wb-kpi-sub">線上登入學生 ${onlineStudents.length} 人（已投 ${onlineVotedCount}）</div>
        </div>
        <div class="wb-kpi-card">
          <div class="wb-kpi-label">無罪 vs 有罪 比例</div>
          <div class="wb-kpi-val" style="font-size:1.18rem;">
            <span style="color:var(--sage);">無罪 ${notGuiltyPct}%</span>
            <span style="color:var(--ink-muted);margin:0 4px;">/</span>
            <span style="color:var(--crimson);">有罪 ${guiltyPct}%</span>
          </div>
          <div class="tug-bar" style="height:8px;margin-top:6px;">
            <div class="tug-not-guilty" style="width:${total ? notGuiltyPct : 50}%"></div>
            <div class="tug-guilty" style="width:${total ? guiltyPct : 50}%"></div>
          </div>
        </div>
        <div class="wb-kpi-card">
          <div class="wb-kpi-label">平均量刑光譜</div>
          <div class="wb-kpi-val">${total ? avgScore : "--"} <span class="wb-kpi-unit">分</span></div>
          <div class="wb-kpi-sub">${stanceLabel}（0 修復 → 100 嚴懲）</div>
        </div>
        <div class="wb-kpi-card">
          <div class="wb-kpi-label">學生留言與改票</div>
          <div class="wb-kpi-val">${withReasonsCount} <span class="wb-kpi-unit">則留言</span></div>
          <div class="wb-kpi-sub">討論後改票：${changedCount} 人</div>
        </div>
      `;
    }

    // 2. Interactive 2D Class × 6-Tier Sentencing Heatmap + Spectrum Heat Strip
    const hmWrap = document.getElementById(`${containerId}_heatmapWrap`);
    if (hmWrap) {
      // 彙整班級矩陣資料
      const classMap = new Map();
      const ensureRow = (code) => {
        if (!classMap.has(code)) {
          classMap.set(code, { code, counts: [0, 0, 0, 0, 0, 0], total: 0, scoreSum: 0 });
        }
        return classMap.get(code);
      };
      if (st.showAllClasses) {
        ALL_CLASS_CODES.forEach((cc) => ensureRow(cc));
      }
      votes.forEach((v) => {
        const code = v.isTeacher ? "教師" : String(v.classCode || "其他");
        const row = ensureRow(code);
        const sIdx = Math.max(0, Math.min(5, Number(v.sentenceIdx) || 0));
        row.counts[sIdx]++;
        row.total++;
        row.scoreSum += Number(v.score) || 0;
      });

      const rows = Array.from(classMap.values()).sort((a, b) => {
        const ai = ALL_CLASS_CODES.indexOf(a.code);
        const bi = ALL_CLASS_CODES.indexOf(b.code);
        if (ai >= 0 && bi >= 0) return ai - bi;
        if (ai >= 0) return -1;
        if (bi >= 0) return 1;
        return a.code.localeCompare(b.code);
      });

      const totalsByTier = [0, 0, 0, 0, 0, 0];
      votes.forEach((v) => {
        const sIdx = Math.max(0, Math.min(5, Number(v.sentenceIdx) || 0));
        totalsByTier[sIdx]++;
      });

      const renderHeatCell = (rowCode, colIdx, count, rowTotal) => {
        const pct = rowTotal > 0 ? Math.round((count / rowTotal) * 100) : 0;
        const lvl = heatLevelFromPct(pct, count);
        const isActive = st.filterClass === rowCode && st.filterSentenceIdx === colIdx;
        const clickable = count > 0;
        const safeCode = esc(rowCode).replace(/'/g, "");
        return `
          <td class="hm-cell hm-lvl-${lvl} ${clickable ? "hm-clickable" : ""} ${isActive ? "hm-active" : ""}"
              ${clickable ? `onclick="WhiteboardUI.clickHeatmapCell('${safeId}','${safeCode}',${colIdx})"` : ""}
              title="${rowCode === "__ALL__" ? "全體" : rowCode + "班"}｜${SENTENCE_SHORT_META[colIdx].code}. ${SENTENCE_SHORT_META[colIdx].short}：${count} 人（${pct}%）${clickable ? "（點擊篩選留言）" : ""}">
            ${count > 0
              ? `<div class="hm-count">${count}</div><div class="hm-pct">${pct}%</div>`
              : `<span class="hm-zero">·</span>`
            }
          </td>
        `;
      };

      const spectrumStripHtml = SENTENCE_SHORT_META.map((m, idx) => {
        const cnt = totalsByTier[idx];
        const pct = total ? Math.round((cnt / total) * 100) : 0;
        const active = st.filterSentenceIdx === idx && st.filterClass === "all";
        return `
          <button type="button" class="spectrum-tier-tile ${active ? "active" : ""}" style="--tier-color:${m.color};" onclick="WhiteboardUI.clickHeatmapCell('${safeId}','__ALL__',${idx})" title="點擊篩選選擇「${m.code}. ${m.short}」的所有同學">
            <div class="tier-head">
              <span class="tier-dot" style="background:${m.color};"></span>
              <span class="tier-code">${m.code}. ${m.short}</span>
            </div>
            <div class="tier-metrics">
              <strong>${cnt}</strong>
              <span>${pct}%</span>
            </div>
            <div class="tier-bar-track"><div class="tier-bar-fill" style="width:${pct}%;background:${m.color};"></div></div>
          </button>
        `;
      }).join("");

      hmWrap.innerHTML = `
        <div class="heatmap-card">
          <div class="heatmap-header">
            <div>
              <h3 class="heatmap-title">🔥 立場分布互動熱力圖（班級 × 六階量刑矩陣）</h3>
              <p class="heatmap-sub">顏色越深代表該班在該量刑的集中度越高；<strong>點擊任意數字格</strong>可即時篩選該班同學留言</p>
            </div>
            <div class="heatmap-tools">
              <div class="hm-legend" aria-label="熱力圖濃度圖例">
                <span class="hm-legend-label">熱度</span>
                <span class="hm-swatch hm-lvl-0" title="0%"></span>
                <span class="hm-swatch hm-lvl-1" title="1-14%"></span>
                <span class="hm-swatch hm-lvl-2" title="15-29%"></span>
                <span class="hm-swatch hm-lvl-3" title="30-47%"></span>
                <span class="hm-swatch hm-lvl-4" title="48-67%"></span>
                <span class="hm-swatch hm-lvl-5" title="68%+"></span>
                <span class="hm-legend-label">高</span>
              </div>
              <button type="button" class="btn btn-sm" onclick="WhiteboardUI.toggleShowAllClasses('${safeId}')">
                ${st.showAllClasses ? "僅看已投票班級" : "展開全部 301–312 班"}
              </button>
            </div>
          </div>

          <div class="spectrum-tier-grid">${spectrumStripHtml}</div>

          <div class="heatmap-scroll">
            <table class="heatmap-table">
              <thead>
                <tr>
                  <th class="hm-th-class">班級</th>
                  ${SENTENCE_SHORT_META.map((m) => `
                    <th class="hm-th-tier">
                      <span class="hm-col-accent" style="background:${m.color};"></span>
                      <div>${m.code}</div>
                      <div class="hm-th-sub">${m.short}</div>
                    </th>
                  `).join("")}
                  <th class="hm-th-meta">投票數</th>
                  <th class="hm-th-meta">平均分</th>
                </tr>
              </thead>
              <tbody>
                ${rows.length === 0 ? `
                  <tr><td colspan="9" style="padding:20px;text-align:center;color:var(--ink-muted);">等待第一位登入同學投下選票，熱力矩陣將自動即時點亮！</td></tr>
                ` : rows.map((r) => {
                  const rowAvg = r.total ? Math.round(r.scoreSum / r.total) : null;
                  return `
                    <tr>
                      <td class="hm-td-class">${esc(r.code)}${ALL_CLASS_CODES.includes(r.code) ? " 班" : ""}</td>
                      ${r.counts.map((cnt, ci) => renderHeatCell(r.code, ci, cnt, r.total)).join("")}
                      <td class="hm-td-meta"><strong>${r.total}</strong></td>
                      <td class="hm-td-meta">${rowAvg !== null ? `${rowAvg}分` : "—"}</td>
                    </tr>
                  `;
                }).join("")}
                ${total > 0 ? `
                  <tr class="hm-summary-row">
                    <td class="hm-td-class">全體總計</td>
                    ${totalsByTier.map((cnt, ci) => renderHeatCell("__ALL__", ci, cnt, total)).join("")}
                    <td class="hm-td-meta"><strong>${total}</strong></td>
                    <td class="hm-td-meta"><strong>${avgScore}分</strong></td>
                  </tr>
                ` : ""}
              </tbody>
            </table>
          </div>

          <div class="wb-gender-strip">
            <div class="wb-gender-item">
              <span class="student-chip-tag tag-boy">男生組</span>
              <span><strong>${boyVotes.length}</strong> 人投票</span>
              <span class="wb-gender-metric">${boyVotes.length ? `有罪率 ${boyGPct}% ｜ 平均 ${boyAvg} 分` : "尚未投票"}</span>
            </div>
            <div class="wb-gender-item">
              <span class="student-chip-tag tag-girl">女生組</span>
              <span><strong>${girlVotes.length}</strong> 人投票</span>
              <span class="wb-gender-metric">${girlVotes.length ? `有罪率 ${girlGPct}% ｜ 平均 ${girlAvg} 分` : "尚未投票"}</span>
            </div>
          </div>
        </div>
      `;
    }

    // 3. Refresh Class Dropdown Options Without Losing Selection
    const clsSel = document.getElementById(`${containerId}_clsFilter`);
    if (clsSel) {
      const countByCls = {};
      votes.forEach((v) => {
        const cc = v.isTeacher ? "教師" : String(v.classCode || "其他");
        countByCls[cc] = (countByCls[cc] || 0) + 1;
      });
      const codes = Object.keys(countByCls).sort();
      const optsHtml = [
        `<option value="all">全部班級（${total} 人）</option>`,
        ...codes.map((cc) => `<option value="${esc(cc)}">${esc(cc)}${ALL_CLASS_CODES.includes(cc) ? " 班" : ""}（${countByCls[cc]} 人）</option>`)
      ].join("");
      if (clsSel.innerHTML !== optsHtml) {
        clsSel.innerHTML = optsHtml;
      }
      clsSel.value = st.filterClass === "all" || countByCls[st.filterClass] ? st.filterClass : "all";
    }

    // Active heatmap cell filter chip
    const chipEl = document.getElementById(`${containerId}_activeChip`);
    if (chipEl) {
      const parts = [];
      if (st.filterClass !== "all") parts.push(`${st.filterClass}${ALL_CLASS_CODES.includes(st.filterClass) ? "班" : ""}`);
      if (st.filterSentenceIdx >= 0) parts.push(`${SENTENCE_SHORT_META[st.filterSentenceIdx].code}. ${SENTENCE_SHORT_META[st.filterSentenceIdx].short}`);
      if (st.filterBucket !== "all") {
        const bNames = { free: "無罪派", light: "訓誡派", mid: "管束/安置派", heavy: "感化/刑法派" };
        parts.push(bNames[st.filterBucket] || st.filterBucket);
      }
      if (st.onlyComments) parts.push("僅有留言");
      if (st.searchText) parts.push(`關鍵字「${st.searchText}」`);
      chipEl.innerHTML = parts.length
        ? `<button type="button" class="wb-clear-chip" onclick="WhiteboardUI.clearCaseFilters('${safeId}')">篩選：${esc(parts.join(" · "))} ✕</button>`
        : "";
    }

    // Mode toggle button active class
    const btnCards = document.getElementById(`${containerId}_modeCards`);
    const btnMagnets = document.getElementById(`${containerId}_modeMagnets`);
    if (btnCards) btnCards.classList.toggle("active", st.viewMode === "cards");
    if (btnMagnets) btnMagnets.classList.toggle("active", st.viewMode === "magnets");

    // 4. Filter & Sort Student Votes/Comments
    const q = st.searchText.trim().toLowerCase();
    const filtered = votes.filter((v) => {
      const vClass = v.isTeacher ? "教師" : String(v.classCode || "其他");
      if (st.filterClass !== "all" && vClass !== st.filterClass) return false;
      if (st.filterSentenceIdx >= 0 && Number(v.sentenceIdx) !== st.filterSentenceIdx) return false;
      if (st.filterBucket !== "all" && getCaseBucket(v) !== st.filterBucket) return false;
      if (st.onlyComments && (!v.reason || !String(v.reason).trim())) return false;
      if (q) {
        const hay = `${v.classCode || ""} ${v.seat || ""} ${v.name || ""} ${v.reason || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (st.sortBy === "classSeat") {
        return String(a.classCode || "").localeCompare(String(b.classCode || "")) || (Number(a.seat || 0) - Number(b.seat || 0));
      }
      if (st.sortBy === "scoreAsc") return (Number(a.score) || 0) - (Number(b.score) || 0);
      if (st.sortBy === "scoreDesc") return (Number(b.score) || 0) - (Number(a.score) || 0);
      return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
    });

    const summaryEl = document.getElementById(`${containerId}_feedSummary`);
    if (summaryEl) {
      summaryEl.textContent = `顯示 ${filtered.length} / ${total} 位同學（其中 ${filtered.filter((v) => v.reason && v.reason.trim()).length} 則含理由留言）`;
    }

    const myUser = typeof global.getEffectiveUser === "function" ? global.getEffectiveUser() : null;
    const myKey = myUser && typeof global.getUserSyncKey === "function" ? global.getUserSyncKey(myUser) : "";

    const liveCardsEl = document.getElementById(`${containerId}_liveCards`);
    if (liveCardsEl) {
      if (st.viewMode === "magnets") {
        const buckets = { free: [], light: [], mid: [], heavy: [] };
        filtered.forEach((v) => buckets[getCaseBucket(v)].push(v));
        const mag = (v) => {
          const cls = v.isTeacher ? "magnet-teacher" : (v.gender === "男" ? "magnet-boy" : "magnet-girl");
          const tag = v.isTeacher ? "師" : `${v.classCode}-${v.seat}`;
          return `
            <div class="name-magnet ${cls}">
              <div class="magnet-top">
                <span class="magnet-class">${esc(tag)}</span>
                <span>${esc(v.name)}</span>
                ${v.changedMind ? `<span style="font-size:0.65rem;color:var(--brass);">↺改票</span>` : ""}
              </div>
              ${v.reason ? `<div class="magnet-reason">「${esc(v.reason)}」</div>` : ""}
            </div>
          `;
        };
        liveCardsEl.innerHTML = `
          <div class="wb-columns" style="margin-bottom:0;">
            <div class="wb-col wb-col-free"><div class="wb-col-head"><span style="color:var(--sage);">🟢 無罪／不付審理</span><span>${buckets.free.length} 人</span></div><div class="magnet-list">${buckets.free.length ? buckets.free.map(mag).join("") : `<span style="font-size:0.76rem;color:var(--ink-muted);">尚無人選此項</span>`}</div></div>
            <div class="wb-col wb-col-light"><div class="wb-col-head"><span style="color:var(--navy);">🔵 訓誡／假日輔導</span><span>${buckets.light.length} 人</span></div><div class="magnet-list">${buckets.light.length ? buckets.light.map(mag).join("") : `<span style="font-size:0.76rem;color:var(--ink-muted);">尚無人選此項</span>`}</div></div>
            <div class="wb-col wb-col-mid"><div class="wb-col-head"><span style="color:var(--amber);">🟡 保護管束／安置</span><span>${buckets.mid.length} 人</span></div><div class="magnet-list">${buckets.mid.length ? buckets.mid.map(mag).join("") : `<span style="font-size:0.76rem;color:var(--ink-muted);">尚無人選此項</span>`}</div></div>
            <div class="wb-col wb-col-heavy"><div class="wb-col-head"><span style="color:var(--crimson);">🔴 感化教育／刑法</span><span>${buckets.heavy.length} 人</span></div><div class="magnet-list">${buckets.heavy.length ? buckets.heavy.map(mag).join("") : `<span style="font-size:0.76rem;color:var(--ink-muted);">尚無人選此項</span>`}</div></div>
          </div>
        `;
      } else if (!filtered.length) {
        liveCardsEl.innerHTML = `<div class="empty-state" style="padding:26px 16px;">${total === 0 ? "等待全班登入同學投票與留言，送出後將即時顯示於此！" : "目前篩選條件下沒有符合的同學紀錄。"}</div>`;
      } else {
        liveCardsEl.innerHTML = `
          <div class="live-comments-grid">
            ${filtered.map((v) => {
              const sIdx = Math.max(0, Math.min(5, Number(v.sentenceIdx) || 0));
              const meta = SENTENCE_SHORT_META[sIdx];
              const isMine = myKey && v.voterKey === myKey;
              const idBadge = v.isTeacher ? "教師演示" : `${v.classCode} ${v.seat}號`;
              const genderCls = v.isTeacher ? "tag-teacher" : (v.gender === "男" ? "tag-boy" : "tag-girl");
              const timeStr = v.updatedAt ? formatClock(v.updatedAt, v.timestamp) : (v.timestamp || "");
              const hasReason = v.reason && String(v.reason).trim();
              return `
                <article class="student-comment-card ${isMine ? "is-mine" : ""}">
                  <div class="scc-head">
                    <div class="scc-who">
                      <span class="student-chip-tag ${genderCls}">${esc(idBadge)}</span>
                      <strong class="scc-name">${esc(v.name)}</strong>
                      ${isMine ? `<span class="scc-mine-pill">我</span>` : ""}
                      ${v.changedMind ? `<span class="scc-changed-pill">↺改票</span>` : ""}
                    </div>
                    <span class="scc-verdict-pill" style="--pill-c:${meta.color};">${meta.code}. ${meta.short}</span>
                  </div>
                  <div class="scc-body ${hasReason ? "" : "scc-empty"}">
                    ${hasReason ? `「${esc(v.reason)}」` : "（已投票，尚未填寫文字理由）"}
                  </div>
                  <div class="scc-foot">
                    <span>${v.guilty ? "🔴 有罪／成立觸法" : "🟢 無罪／不付審理"} · 光譜 ${v.score} 分</span>
                    <span>${esc(timeStr)}</span>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        `;
      }
    }

    // 5. Online Logged-in Students Roster Panel
    const rosterEl = document.getElementById(`${containerId}_onlineRoster`);
    if (rosterEl) {
      const unvotedCount = Math.max(0, onlineStudents.length - onlineVotedCount);
      rosterEl.innerHTML = `
        <div class="online-roster-panel">
          <button type="button" class="online-roster-toggle" onclick="WhiteboardUI.toggleRoster('${safeId}')">
            <span>👥 即時線上登入學生名單：<strong>${onlineStudents.length}</strong> 人（✅ 已投票 ${onlineVotedCount} 人 ｜ ⏳ 思考中 ${unvotedCount} 人）</span>
            <span style="font-size:0.78rem;color:var(--ink-muted);">${st.rosterOpen ? "收合 ▲" : "展開查看名單 ▼"}</span>
          </button>
          ${st.rosterOpen ? `
            <div class="online-roster-body">
              ${onlineStudents.length ? onlineStudents.map((u) => {
                const voted = votedKeySet.has(u.userKey);
                return `<span class="online-user-chip ${voted ? "voted" : "pending"}">${voted ? "✅" : "⏳"} ${esc(u.classCode)}-${esc(u.seat)} ${esc(u.name)}</span>`;
              }).join("") : `<span style="font-size:0.8rem;color:var(--ink-muted);">目前尚未偵測到其他連線學生（需完成報到登入並啟用雲端同步）。</span>`}
            </div>
          ` : ""}
        </div>
      `;
    }

    // 6. Classroom Insight Box
    const insightEl = document.getElementById(`${containerId}_insightBox`);
    if (insightEl) {
      let msg = "等待全班同學投下第一票！每位登入同學的立場與留言會即時點亮上方熱力圖與留言牆，方便全班一眼看懂意見分歧。";
      if (total > 0) {
        if (Math.abs(guiltyPct - 50) <= 15) {
          msg = `⚖️ 熱力圖呈現高度拉鋸（有罪 ${guiltyPct}% vs 無罪 ${notGuiltyPct}%）！同一個客觀事實，為什麼全班意見幾乎對半？這正是法院審判最困難的地方——在「同情處境」與「公平正義」之間沒有標準答案。`;
        } else if (guiltyPct >= 75) {
          msg = `🔥 全班明顯傾向有罪裁處（${guiltyPct}%）！請點擊熱力圖上的少數派格子，聆聽少數派同學的留言：當多數人與網路輿論都喊重罰時，法院該跟著民意走，還是獨立審判？`;
        } else {
          msg = `🌱 全班多數傾向修復與從輕保護（無罪／不付審理 ${notGuiltyPct}%）！試著換位思考：如果今天你是被害人或家屬，看到這份白板熱力圖心裡會有什麼感受？`;
        }
        if (changedCount > 0) {
          msg += `（目前已有 ${changedCount} 位同學在討論後「改票」，展現了傾聽不同立場帶來的思辨轉變！）`;
        }
      }
      insightEl.textContent = msg;
    }
  }

  function updateCaseFilter(containerId, key, value) {
    const st = getCaseUiState(containerId);
    st[key] = value;
    if (key === "filterBucket" && value !== "all") {
      st.filterSentenceIdx = -1;
    }
    renderCaseWhiteboard(containerId, st.lastVotes);
  }

  function clickHeatmapCell(containerId, rowCode, colIdx) {
    const st = getCaseUiState(containerId);
    const targetClass = rowCode === "__ALL__" ? "all" : rowCode;
    if (st.filterClass === targetClass && st.filterSentenceIdx === colIdx) {
      st.filterClass = "all";
      st.filterSentenceIdx = -1;
    } else {
      st.filterClass = targetClass;
      st.filterSentenceIdx = colIdx;
      st.filterBucket = "all";
    }
    const clsSel = document.getElementById(`${containerId}_clsFilter`);
    const bSel = document.getElementById(`${containerId}_bucketFilter`);
    if (clsSel) clsSel.value = st.filterClass;
    if (bSel) bSel.value = "all";
    renderCaseWhiteboard(containerId, st.lastVotes);
  }

  function clearCaseFilters(containerId) {
    const st = getCaseUiState(containerId);
    st.filterClass = "all";
    st.filterBucket = "all";
    st.filterSentenceIdx = -1;
    st.onlyComments = false;
    st.searchText = "";
    const clsSel = document.getElementById(`${containerId}_clsFilter`);
    const bSel = document.getElementById(`${containerId}_bucketFilter`);
    const cmt = document.getElementById(`${containerId}_onlyCmt`);
    const sInp = document.getElementById(`${containerId}_searchInp`);
    if (clsSel) clsSel.value = "all";
    if (bSel) bSel.value = "all";
    if (cmt) cmt.checked = false;
    if (sInp) sInp.value = "";
    renderCaseWhiteboard(containerId, st.lastVotes);
  }

  function toggleShowAllClasses(containerId) {
    const st = getCaseUiState(containerId);
    st.showAllClasses = !st.showAllClasses;
    renderCaseWhiteboard(containerId, st.lastVotes);
  }

  function setCaseViewMode(containerId, mode) {
    const st = getCaseUiState(containerId);
    st.viewMode = mode;
    renderCaseWhiteboard(containerId, st.lastVotes);
  }

  function toggleRoster(containerId) {
    const st = getCaseUiState(containerId);
    st.rosterOpen = !st.rosterOpen;
    renderCaseWhiteboard(containerId, st.lastVotes);
  }

  // =========================================================================
  // 2. 四選項立場白板渲染器（供 between-us.html 與 age18.html 共用）
  // =========================================================================
  const pollUiInstances = {};

  function getPollUiState(containerId) {
    if (!pollUiInstances[containerId]) {
      pollUiInstances[containerId] = {
        filterClass: "all",
        filterOptId: "all",
        searchText: "",
        lastOptions: [],
        lastVotes: [],
        shellMounted: false
      };
    }
    return pollUiInstances[containerId];
  }

  function renderPollWhiteboard(containerId, options, votesInput) {
    const host = document.getElementById(containerId);
    if (!host) return;
    const st = getPollUiState(containerId);
    const votes = Array.isArray(votesInput) ? votesInput : [];
    st.lastOptions = options;
    st.lastVotes = votes;
    const safeId = containerId.replace(/'/g, "");

    if (!st.shellMounted || !document.getElementById(`${containerId}_pollLive`)) {
      st.shellMounted = true;
      host.innerHTML = `
        <div class="sync-status-bar" id="${containerId}_syncBar"></div>
        <div id="${containerId}_pollHeatmap"></div>
        <div class="wb-live-feed-panel" style="margin-top:14px;">
          <div class="wb-feed-header">
            <div>
              <h3 style="font-family:var(--font-serif);font-size:1.02rem;margin:0;">💬 即時登入學生立場與留言牆</h3>
              <div id="${containerId}_pollSub" style="font-size:0.78rem;color:var(--ink-muted);margin-top:2px;">載入中...</div>
            </div>
            <span id="${containerId}_pollChip"></span>
          </div>
          <div class="live-comments-controls">
            <select id="${containerId}_pCls" class="wb-filter-select" onchange="WhiteboardUI.updatePollFilter('${safeId}','filterClass',this.value)">
              <option value="all">全部班級</option>
            </select>
            <select id="${containerId}_pOpt" class="wb-filter-select" onchange="WhiteboardUI.updatePollFilter('${safeId}','filterOptId',this.value)">
              <option value="all">全部立場</option>
              ${options.map((o) => `<option value="${esc(o.id)}">${esc(o.label.slice(0, 14))}</option>`).join("")}
            </select>
            <input type="search" id="${containerId}_pSearch" class="wb-filter-search" placeholder="搜尋班級、姓名或留言關鍵字..." oninput="WhiteboardUI.updatePollFilter('${safeId}','searchText',this.value)" />
          </div>
          <div id="${containerId}_pollLive"></div>
        </div>
      `;
    }

    const syncBar = document.getElementById(`${containerId}_syncBar`);
    if (syncBar) syncBar.innerHTML = renderSyncBarHtml("YouthCourtSync.refreshAllSubscriptions(true)");

    const total = votes.length;
    const optColors = ["#c53030", "#1d4e89", "#2d6a4f", "#b7791f"];

    // Build Class × Options Heatmap
    const classMap = new Map();
    votes.forEach((v) => {
      const cc = v.isTeacher ? "教師" : String(v.classCode || "其他");
      if (!classMap.has(cc)) {
        classMap.set(cc, { code: cc, counts: options.map(() => 0), total: 0 });
      }
      const row = classMap.get(cc);
      const oi = options.findIndex((o) => o.id === v.optId);
      if (oi >= 0) row.counts[oi]++;
      row.total++;
    });
    const rows = Array.from(classMap.values()).sort((a, b) => a.code.localeCompare(b.code));
    const totalsByOpt = options.map((o) => votes.filter((v) => v.optId === o.id).length);

    const hmEl = document.getElementById(`${containerId}_pollHeatmap`);
    if (hmEl) {
      const renderCell = (rowCode, oi, cnt, rowTotal) => {
        const pct = rowTotal ? Math.round((cnt / rowTotal) * 100) : 0;
        const lvl = heatLevelFromPct(pct, cnt);
        const optId = options[oi].id;
        const clickable = cnt > 0;
        const isActive = st.filterClass === (rowCode === "__ALL__" ? "all" : rowCode) && st.filterOptId === optId;
        return `
          <td class="hm-cell hm-lvl-${lvl} ${clickable ? "hm-clickable" : ""} ${isActive ? "hm-active" : ""}"
              ${clickable ? `onclick="WhiteboardUI.clickPollCell('${safeId}','${esc(rowCode)}','${esc(optId)}')"` : ""}>
            ${cnt > 0 ? `<div class="hm-count">${cnt}</div><div class="hm-pct">${pct}%</div>` : `<span class="hm-zero">·</span>`}
          </td>
        `;
      };

      hmEl.innerHTML = `
        <div class="heatmap-card">
          <div class="heatmap-header">
            <div>
              <h3 class="heatmap-title">🔥 立場分布互動熱力圖（共 ${total} 人投票）</h3>
              <p class="heatmap-sub">點擊任一數字格即可快速篩選該班選擇此立場的同學留言</p>
            </div>
            <div class="hm-legend">
              <span class="hm-legend-label">熱度</span>
              <span class="hm-swatch hm-lvl-0"></span>
              <span class="hm-swatch hm-lvl-1"></span>
              <span class="hm-swatch hm-lvl-2"></span>
              <span class="hm-swatch hm-lvl-3"></span>
              <span class="hm-swatch hm-lvl-4"></span>
              <span class="hm-swatch hm-lvl-5"></span>
              <span class="hm-legend-label">高</span>
            </div>
          </div>

          <div class="spectrum-tier-grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));">
            ${options.map((o, oi) => {
              const cnt = totalsByOpt[oi];
              const pct = total ? Math.round((cnt / total) * 100) : 0;
              const col = optColors[oi % optColors.length];
              return `
                <button type="button" class="spectrum-tier-tile ${st.filterOptId === o.id ? "active" : ""}" style="--tier-color:${col};" onclick="WhiteboardUI.clickPollCell('${safeId}','__ALL__','${esc(o.id)}')">
                  <div class="tier-head">
                    <span class="tier-dot" style="background:${col};"></span>
                    <span class="tier-code">${esc(o.label.slice(0, 14))}</span>
                  </div>
                  <div class="tier-metrics"><strong>${cnt}</strong><span>${pct}%</span></div>
                  <div class="tier-bar-track"><div class="tier-bar-fill" style="width:${pct}%;background:${col};"></div></div>
                </button>
              `;
            }).join("")}
          </div>

          <div class="heatmap-scroll">
            <table class="heatmap-table">
              <thead>
                <tr>
                  <th class="hm-th-class">班級</th>
                  ${options.map((o, oi) => `
                    <th class="hm-th-tier">
                      <span class="hm-col-accent" style="background:${optColors[oi % optColors.length]};"></span>
                      <div>${esc(o.label.slice(0, 2))}</div>
                      <div class="hm-th-sub">${esc(o.label.slice(2, 12))}</div>
                    </th>
                  `).join("")}
                  <th class="hm-th-meta">總計</th>
                </tr>
              </thead>
              <tbody>
                ${rows.length ? rows.map((r) => `
                  <tr>
                    <td class="hm-td-class">${esc(r.code)}${ALL_CLASS_CODES.includes(r.code) ? " 班" : ""}</td>
                    ${r.counts.map((c, oi) => renderCell(r.code, oi, c, r.total)).join("")}
                    <td class="hm-td-meta"><strong>${r.total}</strong></td>
                  </tr>
                `).join("") : `<tr><td colspan="${options.length + 2}" style="padding:18px;text-align:center;color:var(--ink-muted);">尚無同學投票，投票後熱力圖將即時呈現！</td></tr>`}
                ${total > 0 ? `
                  <tr class="hm-summary-row">
                    <td class="hm-td-class">全體總計</td>
                    ${totalsByOpt.map((c, oi) => renderCell("__ALL__", oi, c, total)).join("")}
                    <td class="hm-td-meta"><strong>${total}</strong></td>
                  </tr>
                ` : ""}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // Update class dropdown
    const clsSel = document.getElementById(`${containerId}_pCls`);
    if (clsSel) {
      const optsHtml = [
        `<option value="all">全部班級（${total} 人）</option>`,
        ...rows.map((r) => `<option value="${esc(r.code)}">${esc(r.code)}（${r.total} 人）</option>`)
      ].join("");
      if (clsSel.innerHTML !== optsHtml) clsSel.innerHTML = optsHtml;
      clsSel.value = st.filterClass;
    }

    const q = st.searchText.trim().toLowerCase();
    const filtered = votes.filter((v) => {
      const vc = v.isTeacher ? "教師" : String(v.classCode || "其他");
      if (st.filterClass !== "all" && vc !== st.filterClass) return false;
      if (st.filterOptId !== "all" && v.optId !== st.filterOptId) return false;
      if (q) {
        const hay = `${v.classCode || ""} ${v.seat || ""} ${v.name || ""} ${v.reason || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));

    const subEl = document.getElementById(`${containerId}_pollSub`);
    if (subEl) subEl.textContent = `顯示 ${filtered.length} / ${total} 位同學`;

    const chipEl = document.getElementById(`${containerId}_pollChip`);
    if (chipEl) {
      const hasF = st.filterClass !== "all" || st.filterOptId !== "all" || st.searchText;
      chipEl.innerHTML = hasF
        ? `<button type="button" class="wb-clear-chip" onclick="WhiteboardUI.clearPollFilters('${safeId}')">清除篩選 ✕</button>`
        : "";
    }

    const liveEl = document.getElementById(`${containerId}_pollLive`);
    if (liveEl) {
      if (!filtered.length) {
        liveEl.innerHTML = `<div class="empty-state" style="padding:22px;">尚無符合條件的投票或留言紀錄。</div>`;
      } else {
        const optMap = Object.fromEntries(options.map((o, idx) => [o.id, { label: o.label, color: optColors[idx % optColors.length] }]));
        liveEl.innerHTML = `
          <div class="live-comments-grid">
            ${filtered.map((v) => {
              const om = optMap[v.optId] || { label: v.optId, color: "#555" };
              const idBadge = v.isTeacher ? "教師" : `${v.classCode} ${v.seat}號`;
              const genderCls = v.isTeacher ? "tag-teacher" : (v.gender === "男" ? "tag-boy" : "tag-girl");
              const hasReason = v.reason && String(v.reason).trim();
              return `
                <article class="student-comment-card">
                  <div class="scc-head">
                    <div class="scc-who">
                      <span class="student-chip-tag ${genderCls}">${esc(idBadge)}</span>
                      <strong class="scc-name">${esc(v.name)}</strong>
                    </div>
                    <span class="scc-verdict-pill" style="--pill-c:${om.color};">${esc(om.label.slice(0, 12))}</span>
                  </div>
                  <div class="scc-body ${hasReason ? "" : "scc-empty"}">
                    ${hasReason ? `「${esc(v.reason)}」` : "（已表態，尚未填寫理由）"}
                  </div>
                  <div class="scc-foot">
                    <span>${esc(om.label)}</span>
                    <span>${esc(formatClock(v.updatedAt, v.timestamp || ""))}</span>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        `;
      }
    }
  }

  function updatePollFilter(containerId, key, val) {
    const st = getPollUiState(containerId);
    st[key] = val;
    renderPollWhiteboard(containerId, st.lastOptions, st.lastVotes);
  }

  function clickPollCell(containerId, rowCode, optId) {
    const st = getPollUiState(containerId);
    const targetCls = rowCode === "__ALL__" ? "all" : rowCode;
    if (st.filterClass === targetCls && st.filterOptId === optId) {
      st.filterClass = "all";
      st.filterOptId = "all";
    } else {
      st.filterClass = targetCls;
      st.filterOptId = optId;
    }
    const cSel = document.getElementById(`${containerId}_pCls`);
    const oSel = document.getElementById(`${containerId}_pOpt`);
    if (cSel) cSel.value = st.filterClass;
    if (oSel) oSel.value = st.filterOptId;
    renderPollWhiteboard(containerId, st.lastOptions, st.lastVotes);
  }

  function clearPollFilters(containerId) {
    const st = getPollUiState(containerId);
    st.filterClass = "all";
    st.filterOptId = "all";
    st.searchText = "";
    const cSel = document.getElementById(`${containerId}_pCls`);
    const oSel = document.getElementById(`${containerId}_pOpt`);
    const sInp = document.getElementById(`${containerId}_pSearch`);
    if (cSel) cSel.value = "all";
    if (oSel) oSel.value = "all";
    if (sInp) sInp.value = "";
    renderPollWhiteboard(containerId, st.lastOptions, st.lastVotes);
  }

  global.WhiteboardUI = {
    renderCaseWhiteboard,
    updateCaseFilter,
    clickHeatmapCell,
    clearCaseFilters,
    toggleShowAllClasses,
    setCaseViewMode,
    toggleRoster,
    renderPollWhiteboard,
    updatePollFilter,
    clickPollCell,
    clearPollFilters
  };
})(window);
