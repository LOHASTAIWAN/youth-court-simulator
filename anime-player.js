/* ==========================================================================
   日版風格動畫劇場播放器引擎 (anime-player.js v2.0)
   - 支援第二節課 3 案（#11・#09・#15）與第三節課 3 案（#12・#13・#10），共 6 齣完整日漫劇場
   - 48 段台灣國語神經網路真人配音 MP3 預載無縫連播
   - 雙層淡入淡出景深運鏡（零黑屏閃爍）+ 櫻花／雨滴／集中線／AI 數位矩陣／金色法槌光束特效
   - 多情緒日系動漫鋼琴弦樂 BGM（說話自動降音 Ducking + 轉場輕音效）
   - 16:9 大電視全螢幕模式（閒置自動隱藏控制列、支援字幕大小切換與快捷鍵）
   ========================================================================== */

class AnimeBgmEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.playing = false;
    this.mood = "warm";
    this.timer = null;
    this.step = 0;
    this.ducked = false;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.22, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      return true;
    } catch (_) {
      return false;
    }
  }

  setMood(mood) {
    const valid = ["warm", "tense", "drama", "court"];
    const next = valid.includes(mood) ? mood : "warm";
    if (this.mood !== next) {
      this.mood = next;
      this.step = 0;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ctx && this.masterGain) {
      const target = this.muted ? 0 : (this.ducked ? 0.10 : 0.24);
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.16);
    }
  }

  setDucked(ducked) {
    this.ducked = Boolean(ducked);
    if (this.ctx && this.masterGain && !this.muted) {
      const target = this.ducked ? 0.10 : 0.24;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.24);
    }
  }

  playTone(freq, dur, type = "triangle", gainPeak = 0.15, delay = 0) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0007, now + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.06);
  }

  playTransitionChime(mood) {
    if (this.muted || !this.ensureContext()) return;
    const map = {
      warm: [523.25, 659.25],
      tense: [329.63, 311.13],
      drama: [440.00, 349.23],
      court: [392.00, 587.33]
    };
    const pair = map[mood] || map.warm;
    this.playTone(pair[0], 0.38, "sine", 0.09, 0);
    this.playTone(pair[1], 0.55, "triangle", 0.08, 0.11);
  }

  tick() {
    if (!this.playing || this.muted) return;
    if (!this.ensureContext()) return;

    const progressions = {
      // 溫馨日系校園鋼琴（Cmaj7 - Am7 - Fmaj7 - G6）
      warm: [
        [261.63, 329.63, 392.00, 493.88, 523.25],
        [220.00, 261.63, 329.63, 392.00, 440.00],
        [174.61, 220.00, 261.63, 329.63, 349.23],
        [196.00, 246.94, 293.66, 329.63, 392.00]
      ],
      // 懸疑緊張科技感（Am - F - Dm - E7）
      tense: [
        [110.00, 220.00, 261.63, 329.63, 440.00],
        [87.31,  174.61, 220.00, 261.63, 349.23],
        [146.83, 220.00, 293.66, 349.23, 440.00],
        [164.81, 207.65, 246.94, 329.63, 392.00]
      ],
      // 悲傷衝突弦樂（Dm9 - Bbmaj7 - C - A7）
      drama: [
        [146.83, 220.00, 261.63, 329.63, 349.23],
        [116.54, 174.61, 220.00, 293.66, 349.23],
        [130.81, 196.00, 261.63, 329.63, 392.00],
        [110.00, 164.81, 220.00, 277.18, 329.63]
      ],
      // 莊嚴少年法庭（Eb - Cm - Ab - Bb）
      court: [
        [155.56, 233.08, 311.13, 392.00, 466.16],
        [130.81, 196.00, 261.63, 311.13, 392.00],
        [103.83, 155.56, 207.65, 261.63, 311.13],
        [116.54, 174.61, 233.08, 293.66, 349.23]
      ]
    };

    const chords = progressions[this.mood] || progressions.warm;
    const bar = Math.floor(this.step / 4) % chords.length;
    const beat = this.step % 4;
    const chord = chords[bar];

    if (beat === 0) {
      this.playTone(chord[0], 2.5, "sine", 0.14, 0);
      this.playTone(chord[1], 2.3, "sine", 0.08, 0.03);
      if (this.mood === "tense") {
        this.playTone(chord[0] * 0.5, 0.42, "triangle", 0.14, 0);
      }
    }

    const noteIdx = (beat + 1) % chord.length;
    const melodyFreq = chord[noteIdx] * (this.mood === "warm" ? 2 : 1);
    this.playTone(melodyFreq, this.mood === "tense" ? 0.52 : 1.08, "triangle", 0.09, 0);
    if (beat === 2 && (this.mood === "warm" || this.mood === "court")) {
      this.playTone(chord[chord.length - 1] * 1.5, 0.92, "sine", 0.052, 0.12);
    }

    this.step++;
  }

  start() {
    if (!this.ensureContext()) return;
    if (this.playing) return;
    this.playing = true;
    this.tick();
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 620);
  }

  stop() {
    this.playing = false;
    clearInterval(this.timer);
    this.timer = null;
  }
}

class AnimeTheaterPlayer {
  constructor() {
    this.bgm = new AnimeBgmEngine();
    this.caseData = null;
    this.activeLessonGroup = 2;
    this.sceneIdx = 0;
    this.isPlaying = false;
    this.hasStarted = false;
    this.voiceMuted = false;
    this.playbackRate = 1.0;
    this.subtitleLarge = true;
    this.audio = new Audio();
    this.audio.preload = "auto";
    this.typeTimer = null;
    this.nextTimer = null;
    this.idleTimer = null;
    this.activeLayer = "A";
    this.currentImageSrc = "";
    this.preloadedImgs = new Set();
    this.preloadedAudio = new Map();

    this.audio.addEventListener("ended", () => {
      this.bgm.setDucked(false);
      this.setWaveActive(false);
      if (this.isPlaying) {
        clearTimeout(this.nextTimer);
        this.nextTimer = setTimeout(() => this.nextScene(), 720);
      }
    });

    this.audio.addEventListener("error", () => {
      this.bgm.setDucked(false);
      this.setWaveActive(false);
      if (this.isPlaying && !this.voiceMuted) {
        this.speakFallback(this.getCurrentScene());
      }
    });
  }

  getCurrentScene() {
    if (!this.caseData) return null;
    return this.caseData.scenes[this.sceneIdx] || null;
  }

  switchLessonGroup(lessonNum) {
    const list = typeof getAnimeCasesByLesson === "function" ? getAnimeCasesByLesson(lessonNum) : ANIME_CASES_LIST;
    if (!list.length) return;
    this.activeLessonGroup = Number(lessonNum);
    this.loadCase(list[0].caseId, false);
  }

  loadCase(caseId, autoStart = false) {
    this.stopPlayback();
    this.caseData = getAnimeCaseById(caseId);
    this.activeLessonGroup = this.caseData.lesson || 2;
    this.sceneIdx = 0;
    this.hasStarted = false;

    try {
      const url = new URL(window.location.href);
      url.searchParams.set("case", this.caseData.caseId);
      window.history.replaceState({}, "", url.toString());
    } catch (_) {}

    this.renderCaseTabs();
    this.renderTimeline();
    this.renderStageFrame(true);
    this.syncReturnLinks();
    this.preloadAssets();
    this.updateEndOverlay(false);

    if (autoStart) {
      this.startFromIntro();
    } else {
      this.updateIntroOverlay(true);
    }
  }

  syncReturnLinks() {
    if (!this.caseData) return;
    const p = new URLSearchParams(window.location.search);
    const uiParam = p.get("ui") || "";
    const fromParam = p.get("from") || "";
    const lessonKey = (fromParam === "2" || fromParam === "3" || fromParam === "all")
      ? fromParam
      : String(this.caseData.lesson || 2);
    const uiQs = uiParam ? `&ui=${encodeURIComponent(uiParam)}` : "";
    let isPilotStudent = false;
    try {
      const stuRaw = localStorage.getItem("youth_court_verified_student_v1");
      const cfgRaw = localStorage.getItem("youth_court_course_config_v2");
      const stu = stuRaw ? JSON.parse(stuRaw) : null;
      const cfg = cfgRaw ? JSON.parse(cfgRaw) : null;
      const pilots = (cfg && Array.isArray(cfg.pilotClasses)) ? cfg.pilotClasses.map(String) : ["301", "302", "303"];
      if (stu && !stu.isTeacher && ((cfg && cfg.pilotAllClasses) || pilots.includes(String(stu.classCode)))) {
        isPilotStudent = true;
      }
    } catch (_) {}

    const showCleanBack = uiParam === "clean" || Boolean(fromParam) || isPilotStudent;
    const backHome = document.getElementById("animeBackHomeBtn");
    const backLesson = document.getElementById("animeBackLessonBtn");
    const backCase = document.getElementById("animeBackCaseBtn");
    if (showCleanBack) {
      if (backHome) backHome.href = `index.html?view=home${uiQs}`;
      if (backLesson) {
        backLesson.style.display = "inline-flex";
        backLesson.href = `index.html?view=lesson&lesson=${encodeURIComponent(lessonKey)}${uiQs}`;
        backLesson.textContent = lessonKey === "2" ? "← 回第2節(3案)" : (lessonKey === "3" ? "← 回第3節(3案)" : "← 回21案");
      }
      if (backCase) {
        backCase.style.display = "inline-flex";
        backCase.href = `index.html?view=case&lesson=${encodeURIComponent(lessonKey)}&case=${encodeURIComponent(this.caseData.caseId)}${uiQs}`;
      }
    }
  }

  preloadAssets() {
    if (!this.caseData) return;
    this.caseData.scenes.forEach((s) => {
      if (s.image && !this.preloadedImgs.has(s.image)) {
        const img = new Image();
        img.src = s.image;
        this.preloadedImgs.add(s.image);
      }
    });
  }

  preloadNextAudio() {
    if (!this.caseData) return;
    const next = this.caseData.scenes[this.sceneIdx + 1];
    if (!next) return;
    const src = `assets/audio/${next.id}.mp3`;
    if (!this.preloadedAudio.has(src)) {
      const a = new Audio();
      a.preload = "auto";
      a.src = src;
      this.preloadedAudio.set(src, a);
    }
  }

  startFromIntro() {
    this.hasStarted = true;
    this.updateIntroOverlay(false);
    this.updateEndOverlay(false);
    this.isPlaying = true;
    this.bgm.setMood(this.getCurrentScene()?.bgm || "warm");
    this.bgm.start();
    this.playCurrentScene();
    this.updatePlayButton();
  }

  stopPlayback() {
    this.isPlaying = false;
    clearTimeout(this.nextTimer);
    clearInterval(this.typeTimer);
    try {
      this.audio.pause();
      this.audio.currentTime = 0;
    } catch (_) {}
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    this.bgm.setDucked(false);
    this.bgm.stop();
    this.setWaveActive(false);
    this.updatePlayButton();
  }

  togglePlay() {
    if (!this.hasStarted) {
      this.startFromIntro();
      return;
    }
    if (this.isPlaying) {
      this.isPlaying = false;
      clearTimeout(this.nextTimer);
      try { this.audio.pause(); } catch (_) {}
      if (window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (_) {}
      this.bgm.setDucked(false);
      this.bgm.stop();
      this.setWaveActive(false);
    } else {
      this.updateEndOverlay(false);
      this.isPlaying = true;
      this.bgm.setMood(this.getCurrentScene()?.bgm || "warm");
      this.bgm.start();
      if (this.audio.paused && this.audio.src && this.audio.currentTime > 0 && !this.audio.ended && !this.voiceMuted) {
        this.audio.playbackRate = this.playbackRate;
        this.audio.play().then(() => {
          this.bgm.setDucked(true);
          this.setWaveActive(true);
        }).catch(() => this.playCurrentScene());
      } else {
        this.playCurrentScene();
      }
    }
    this.updatePlayButton();
  }

  goToScene(idx) {
    if (!this.caseData) return;
    const clamped = Math.max(0, Math.min(this.caseData.scenes.length - 1, idx));
    const prevImg = this.getCurrentScene()?.image;
    this.sceneIdx = clamped;
    this.hasStarted = true;
    this.updateIntroOverlay(false);
    this.updateEndOverlay(false);
    clearTimeout(this.nextTimer);
    const nextScene = this.getCurrentScene();
    if (nextScene && prevImg && nextScene.image !== prevImg) {
      this.bgm.playTransitionChime(nextScene.bgm);
    }
    this.renderStageFrame(false);
    this.renderTimeline();
    if (this.isPlaying) {
      this.playCurrentScene();
    } else {
      this.isPlaying = true;
      this.bgm.start();
      this.playCurrentScene();
      this.updatePlayButton();
    }
  }

  prevScene() {
    if (this.sceneIdx > 0) this.goToScene(this.sceneIdx - 1);
    else this.goToScene(0);
  }

  nextScene() {
    if (!this.caseData) return;
    if (this.sceneIdx < this.caseData.scenes.length - 1) {
      this.goToScene(this.sceneIdx + 1);
    } else {
      this.isPlaying = false;
      clearTimeout(this.nextTimer);
      this.bgm.setDucked(false);
      this.setWaveActive(false);
      this.updatePlayButton();
      this.updateEndOverlay(true);
    }
  }

  playCurrentScene() {
    const scene = this.getCurrentScene();
    if (!scene) return;
    clearTimeout(this.nextTimer);
    this.renderStageFrame(false);
    this.renderTimeline();
    this.bgm.setMood(scene.bgm || "warm");
    this.preloadNextAudio();

    if (this.voiceMuted) {
      this.setWaveActive(false);
      this.bgm.setDucked(false);
      const readMs = Math.max(3600, Math.round((scene.text.length * 145) / this.playbackRate));
      this.nextTimer = setTimeout(() => {
        if (this.isPlaying) this.nextScene();
      }, readMs);
      return;
    }

    const src = `assets/audio/${scene.id}.mp3`;
    try {
      this.audio.pause();
      this.audio.src = src;
      this.audio.playbackRate = this.playbackRate;
      this.audio.currentTime = 0;
      const p = this.audio.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          this.bgm.setDucked(true);
          this.setWaveActive(true);
        }).catch(() => {
          this.speakFallback(scene);
        });
      }
    } catch (_) {
      this.speakFallback(scene);
    }
  }

  speakFallback(scene) {
    if (!scene) return;
    if (window.speechSynthesis && !this.voiceMuted) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(scene.text);
        u.lang = "zh-TW";
        u.rate = this.playbackRate;
        u.onstart = () => { this.bgm.setDucked(true); this.setWaveActive(true); };
        u.onend = () => {
          this.bgm.setDucked(false);
          this.setWaveActive(false);
          if (this.isPlaying) {
            this.nextTimer = setTimeout(() => this.nextScene(), 700);
          }
        };
        window.speechSynthesis.speak(u);
        return;
      } catch (_) {}
    }
    const readMs = Math.max(3800, Math.round((scene.text.length * 150) / this.playbackRate));
    this.nextTimer = setTimeout(() => {
      if (this.isPlaying) this.nextScene();
    }, readMs);
  }

  toggleBgm() {
    this.bgm.setMuted(!this.bgm.muted);
    const btn = document.getElementById("animeBgmBtn");
    if (btn) btn.textContent = this.bgm.muted ? "🔇 BGM靜音" : "🎵 BGM開啟";
  }

  toggleVoice() {
    this.voiceMuted = !this.voiceMuted;
    const btn = document.getElementById("animeVoiceBtn");
    if (btn) btn.textContent = this.voiceMuted ? "🔇 配音靜音" : "🎙️ 真人配音";
    if (this.voiceMuted) {
      try { this.audio.pause(); } catch (_) {}
      this.bgm.setDucked(false);
      this.setWaveActive(false);
    } else if (this.isPlaying) {
      this.playCurrentScene();
    }
  }

  toggleSubtitleSize() {
    this.subtitleLarge = !this.subtitleLarge;
    const root = document.getElementById("animeTheaterRoot");
    if (root) root.classList.toggle("sub-compact", !this.subtitleLarge);
    const btn = document.getElementById("animeSubSizeBtn");
    if (btn) btn.textContent = this.subtitleLarge ? "🔤 大字幕" : "🔤 中字幕";
  }

  cycleSpeed() {
    const speeds = [0.9, 1.0, 1.15];
    const nextIdx = (speeds.indexOf(this.playbackRate) + 1) % speeds.length;
    this.playbackRate = speeds[nextIdx];
    this.audio.playbackRate = this.playbackRate;
    const btn = document.getElementById("animeSpeedBtn");
    if (btn) btn.textContent = `⏩ ${this.playbackRate}x`;
  }

  toggleFullscreen() {
    const stage = document.getElementById("animeTheaterRoot");
    if (!stage) return;
    if (!document.fullscreenElement) {
      if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
      else if (stage.webkitRequestFullscreen) stage.webkitRequestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }
  }

  bumpFullscreenControls() {
    const root = document.getElementById("animeTheaterRoot");
    if (!root) return;
    root.classList.remove("fs-controls-idle");
    clearTimeout(this.idleTimer);
    if (document.fullscreenElement && this.isPlaying) {
      this.idleTimer = setTimeout(() => {
        if (document.fullscreenElement && this.isPlaying) {
          root.classList.add("fs-controls-idle");
        }
      }, 3200);
    }
  }

  setWaveActive(active) {
    const el = document.getElementById("voiceWaveIndicator");
    if (el) el.classList.toggle("active", Boolean(active));
  }

  updatePlayButton() {
    const btn = document.getElementById("animePlayBtn");
    if (btn) btn.textContent = this.isPlaying ? "⏸ 暫停" : "▶ 播放動畫";
  }

  updateIntroOverlay(show) {
    const el = document.getElementById("animeIntroOverlay");
    if (!el || !this.caseData) return;
    el.classList.toggle("visible", Boolean(show));
    if (show) {
      const lessonLabel = this.caseData.lesson === 3 ? "第三節課唯一指定案例" : "第二節課唯一指定案例";
      el.innerHTML = `
        <div class="anime-intro-card">
          <div class="anime-intro-kicker">🎬 ${lessonLabel}｜虛擬日本動漫風格動畫劇場</div>
          <div class="anime-intro-badge" style="background:${this.caseData.accent};">編號 #${this.caseData.seq}｜案號 ${this.caseData.caseId}｜${this.caseData.categoryTag}</div>
          <h2>《${this.caseData.title}》</h2>
          <p class="anime-intro-sub">${this.caseData.subtitle}</p>
          <div class="anime-intro-meta">
            <span>🎭 青少年虛擬人物演出</span>
            <span>🎙️ 台灣國語真人配音</span>
            <span>🎵 多情緒日系 BGM</span>
            <span>📺 16:9 大電視全螢幕</span>
          </div>
          <div class="anime-intro-actions">
            <button type="button" class="anime-big-play-btn" onclick="window.animePlayer.startFromIntro()">
              ▶ 開始播放動畫劇場（含真人配音與 BGM）
            </button>
            <button type="button" class="anime-fs-intro-btn" onclick="window.animePlayer.toggleFullscreen(); window.animePlayer.startFromIntro();">
              ⛶ 大電視全螢幕立即播放
            </button>
          </div>
        </div>
      `;
    }
  }

  updateEndOverlay(show) {
    const el = document.getElementById("animeEndOverlay");
    if (!el || !this.caseData) return;
    el.classList.toggle("visible", Boolean(show));
    if (show) {
      const sameLesson = typeof getAnimeCasesByLesson === "function"
        ? getAnimeCasesByLesson(this.caseData.lesson || 2)
        : ANIME_CASES_LIST;
      const idx = sameLesson.findIndex((c) => c.caseId === this.caseData.caseId);
      const nextCase = sameLesson[(idx + 1) % sameLesson.length] || ANIME_CASES_LIST[0];
      const p = new URLSearchParams(window.location.search);
      const fromParam = p.get("from") || String(this.caseData.lesson || 2);
      const uiParam = p.get("ui") || "";
      const qs = `&from=${encodeURIComponent(fromParam)}${uiParam ? `&ui=${encodeURIComponent(uiParam)}` : ""}`;
      el.innerHTML = `
        <div class="anime-end-card">
          <div class="anime-intro-kicker">⚖️ 動畫播畢｜換全班坐上法官席！</div>
          <h2>編號 #${this.caseData.seq}《${this.caseData.title}》</h2>
          <div class="anime-end-law">${this.caseData.lawSummary}</div>
          <p class="anime-end-dilemma">${this.caseData.dilemmaPrompt}</p>
          <div class="anime-end-actions">
            <a href="social-full.html?topic=${encodeURIComponent(this.caseData.caseId)}${qs}" class="anime-action-btn btn-neon-go">⚡ 進入 STEP 1：Threads 5 大角色討論 →</a>
            <a href="whiteboard.html?case=${encodeURIComponent(this.caseData.caseId)}${qs}" class="anime-action-btn btn-gold-go">🏛️ 進入 STEP 2：合議庭裁定 × 白板投票 →</a>
          </div>
          <div class="anime-end-subactions">
            <button type="button" class="anime-ctrl-btn" onclick="window.animePlayer.loadCase('${this.caseData.caseId}', true)">🔁 重播本案動畫</button>
            <button type="button" class="anime-ctrl-btn" onclick="window.animePlayer.loadCase('${nextCase.caseId}', true)">⏭ 播放下一案：#${nextCase.seq} ${nextCase.title.slice(0, 12)}…</button>
          </div>
        </div>
      `;
    }
  }

  renderCaseTabs() {
    const lessonMount = document.getElementById("animeLessonGroupTabs");
    if (lessonMount) {
      lessonMount.innerHTML = [2, 3].map((ln) => `
        <button type="button" class="anime-lesson-pill ${this.activeLessonGroup === ln ? "active" : ""}" onclick="window.animePlayer.switchLessonGroup(${ln})">
          ${ln === 2 ? "📚 第二節課 3 案" : "🔥 第三節課 3 案"}
        </button>
      `).join("");
    }
    const mount = document.getElementById("animeCaseSwitcher");
    if (!mount || !this.caseData) return;
    const list = typeof getAnimeCasesByLesson === "function"
      ? getAnimeCasesByLesson(this.activeLessonGroup)
      : ANIME_CASES_LIST;
    mount.innerHTML = list.map((c) => `
      <button type="button" class="anime-case-tab ${c.caseId === this.caseData.caseId ? "active" : ""}" onclick="window.animePlayer.loadCase('${c.caseId}', false)" title="編號 #${c.seq}｜${c.title}">
        <span class="anime-tab-seq">#${c.seq}</span>
        <span>${c.title.slice(0, 9)}${c.title.length > 9 ? "…" : ""}</span>
      </button>
    `).join("");
  }

  renderTimeline() {
    const mount = document.getElementById("animeTimelineDots");
    if (!mount || !this.caseData) return;
    mount.innerHTML = this.caseData.scenes.map((s, i) => `
      <button type="button" class="anime-dot ${i === this.sceneIdx ? "active" : (i < this.sceneIdx ? "done" : "")}"
        title="${s.chapter}（點擊跳轉）" onclick="window.animePlayer.goToScene(${i})">
        <span>${i + 1}</span>
      </button>
    `).join("");
    const counter = document.getElementById("animeSceneCounter");
    if (counter) counter.textContent = `${this.sceneIdx + 1} / ${this.caseData.scenes.length}`;
    const prog = document.getElementById("animeProgressFill");
    if (prog && this.caseData.scenes.length) {
      prog.style.width = `${Math.round(((this.sceneIdx + 1) / this.caseData.scenes.length) * 100)}%`;
    }
  }

  buildCalloutHtml(callout) {
    if (!callout) return "";
    if (callout.type === "phone") {
      const attachHtml = callout.mosaicAttachment ? `
        <div class="callout-mosaic-attach">
          <div class="callout-mosaic-mini">馬賽克</div>
          <div style="font-size:0.7rem;color:#fda4af;line-height:1.3;">
            <strong>${callout.mosaicAttachment.label || "🔞 敏感影像已馬賽克遮蔽"}</strong><br/>
            <span style="color:#cbd5e1;">${callout.mosaicAttachment.sub || ""}</span>
          </div>
        </div>
      ` : "";
      return `
        <div class="anime-callout anime-callout-phone">
          <div class="callout-phone-head">📱 ${callout.app}</div>
          <div class="callout-phone-msgs">
            ${callout.messages.map((m) => `
              <div class="callout-phone-msg ${m.danger ? "danger" : ""}">
                <strong>${m.who}：</strong>${m.text}
              </div>
            `).join("")}
          </div>
          ${attachHtml}
        </div>
      `;
    }
    if (callout.type === "ig") {
      return `
        <div class="anime-callout anime-callout-ig">
          <div class="callout-ig-head">📸 ${callout.handle}</div>
          <div class="callout-ig-body">「${callout.post}」</div>
          <div class="callout-ig-stats">${callout.stats}</div>
        </div>
      `;
    }
    if (callout.type === "evidence") {
      const toneCls = callout.tone ? `ev-${callout.tone}` : "";
      let visualHtml = "";
      if (callout.visual === "deepfake-flow") {
        visualHtml = `
          <div class="ev-flow-row">
            <div class="ev-node"><span class="ev-node-icon">📸</span>IG 公開生活照</div>
            <span class="ev-arrow">➔</span>
            <div class="ev-node"><span class="ev-node-icon">🤖</span>AI 深偽換臉</div>
            <span class="ev-arrow">➔</span>
            <div class="ev-node" style="padding:3px;">
              <div class="mosaic-tile-box" style="height:40px;"><span class="mosaic-censor-tag">🔞 馬賽克</span></div>
              <div style="font-size:0.62rem;color:#fda4af;margin-top:2px;">不實不雅圖</div>
            </div>
          </div>
        `;
      } else if (callout.visual === "mosaic-gallery") {
        const items = callout.thumbs || ["101_小美.jpg", "102_小琪.jpg", "共12名女生"];
        visualHtml = `
          <div class="mosaic-gallery-row">
            ${items.map((lbl) => `
              <div class="mosaic-thumb-item">
                <div class="mosaic-tile-box"><span class="mosaic-censor-tag">馬賽克保護</span></div>
                <span class="mosaic-thumb-lbl">${lbl}</span>
              </div>
            `).join("")}
          </div>
          ${callout.pointCard ? `<div class="ev-point-card"><span>💳 ${callout.pointCard.label}</span><span>${callout.pointCard.amount}</span></div>` : ""}
        `;
      } else if (callout.visual === "sextortion-lock") {
        visualHtml = `
          <div class="ev-flow-row">
            <div class="ev-node" style="padding:3px;">
              <div class="mosaic-tile-box" style="height:44px;"><span class="mosaic-censor-tag">🔒 馬賽克</span></div>
              <div style="font-size:0.62rem;color:#fda4af;margin-top:2px;">被勒索照片</div>
            </div>
            <span class="ev-arrow">⚡威脅</span>
            <div class="ev-node"><span class="ev-node-icon">🏫👨‍👩‍👧</span>寄給導師<br/>與父母</div>
          </div>
        `;
      } else if (callout.visual === "game-card-bait") {
        visualHtml = `
          <div class="ev-point-card"><span>🎮 免費限定造型點數卡</span><span>NT$500</span></div>
          <div class="ev-flow-row">
            <div class="ev-node"><span class="ev-node-icon">👧</span>13歲學妹<br/>信以為真</div>
            <span class="ev-arrow">⇄</span>
            <div class="ev-node" style="padding:3px;">
              <div class="mosaic-tile-box" style="height:42px;"><span class="mosaic-censor-tag">🔞 馬賽克</span></div>
              <div style="font-size:0.62rem;color:#fda4af;margin-top:2px;">誘拍私密照</div>
            </div>
          </div>
        `;
      } else if (callout.visual === "victim-chain") {
        visualHtml = `
          <div class="ev-flow-row">
            <div class="ev-node" style="border-color:#fb7185;"><span class="ev-node-icon">🕶️</span>成年主嫌<br/>幕後脅迫</div>
            <span class="ev-arrow">➔</span>
            <div class="ev-node" style="border-color:#fbbf24;"><span class="ev-node-icon">😢</span>17歲小柔<br/>被害轉共犯</div>
            <span class="ev-arrow">➔</span>
            <div class="ev-node" style="border-color:#c084fc;"><span class="ev-node-icon">💔</span>6名國中小<br/>學妹受害</div>
          </div>
        `;
      } else if (callout.visual === "forensic-drive") {
        visualHtml = `
          <div class="ev-flow-row">
            <div class="ev-node" style="border-color:#38bdf8;"><span class="ev-node-icon">💾</span>查扣硬碟<br/>數位鑑識</div>
            <span class="ev-arrow">➔</span>
            <div class="ev-node" style="padding:3px;">
              <div class="mosaic-tile-box" style="height:42px;"><span class="mosaic-censor-tag">封存證物</span></div>
              <div style="font-size:0.62rem;color:#fda4af;margin-top:2px;">12份真名檔</div>
            </div>
            <span class="ev-arrow">➔</span>
            <div class="ev-node" style="border-color:#fbbf24;"><span class="ev-node-icon">⚖️</span>不實性影像<br/>最重7年</div>
          </div>
        `;
      }
      return `
        <div class="anime-callout anime-callout-evidence ${toneCls}">
          <div class="ev-head">
            <span class="ev-title">${callout.title || "🔍 劇情視覺圖證"}</span>
            ${callout.stamp ? `<span class="ev-stamp">${callout.stamp}</span>` : ""}
          </div>
          ${visualHtml}
          ${callout.caption ? `<div class="ev-caption">${callout.caption}</div>` : ""}
        </div>
      `;
    }
    return `
      <div class="anime-callout anime-callout-${callout.type || "warning"}">
        <div class="callout-title">${callout.title}</div>
        <div class="callout-body">${callout.body}</div>
      </div>
    `;
  }

  renderFxLayer(fxType) {
    const fxEl = document.getElementById("animeFxLayer");
    if (!fxEl) return;
    if (fxType === "sakura") {
      fxEl.className = "anime-fx-layer fx-sakura";
      fxEl.innerHTML = Array.from({ length: 12 }, (_, i) =>
        `<span class="petal" style="left:${(i * 8.5) % 96}%;animation-delay:${(i * 0.65).toFixed(2)}s;animation-duration:${(5.5 + (i % 4) * 1.1).toFixed(1)}s;"></span>`
      ).join("");
    } else if (fxType === "rain") {
      fxEl.className = "anime-fx-layer fx-rain";
      fxEl.innerHTML = Array.from({ length: 24 }, (_, i) =>
        `<span class="raindrop" style="left:${(i * 4.2) % 100}%;animation-delay:${((i * 0.19) % 1.4).toFixed(2)}s;"></span>`
      ).join("");
    } else if (fxType === "cyber") {
      fxEl.className = "anime-fx-layer fx-cyber";
      fxEl.innerHTML = `<div class="cyber-scanline"></div>` + Array.from({ length: 10 }, (_, i) =>
        `<span class="cyber-node" style="left:${(i * 10 + 4) % 95}%;top:${(i * 17 + 10) % 75}%;animation-delay:${(i * 0.35).toFixed(2)}s;"></span>`
      ).join("");
    } else if (fxType === "speedlines") {
      fxEl.className = "anime-fx-layer fx-speedlines";
      fxEl.innerHTML = `<div class="speedlines-ring"></div>`;
    } else if (fxType === "law-scale" || fxType === "law-warn") {
      fxEl.className = "anime-fx-layer fx-glow";
      fxEl.innerHTML = `<div class="law-beam"></div>`;
    } else {
      fxEl.className = "anime-fx-layer";
      fxEl.innerHTML = "";
    }
  }

  swapBackgroundCrossfade(imgSrc, cameraCls) {
    const layerA = document.getElementById("animeBgImgA");
    const layerB = document.getElementById("animeBgImgB");
    if (!layerA || !layerB) return;

    const isSame = this.currentImageSrc === imgSrc;
    if (isSame) {
      const curEl = this.activeLayer === "A" ? layerA : layerB;
      curEl.className = `anime-bg-img is-active`;
      void curEl.offsetWidth;
      curEl.className = `anime-bg-img is-active ${cameraCls || "ken-zoom-in"}`;
      return;
    }

    const nextKey = this.activeLayer === "A" ? "B" : "A";
    const nextEl = nextKey === "A" ? layerA : layerB;
    const prevEl = nextKey === "A" ? layerB : layerA;

    nextEl.src = imgSrc;
    nextEl.className = `anime-bg-img`;
    void nextEl.offsetWidth;
    nextEl.className = `anime-bg-img is-active ${cameraCls || "ken-zoom-in"}`;
    prevEl.classList.remove("is-active");

    this.activeLayer = nextKey;
    this.currentImageSrc = imgSrc;
  }

  renderStageFrame(instantText = false) {
    const scene = this.getCurrentScene();
    if (!scene || !this.caseData) return;
    const ch = this.caseData.characters[scene.speaker] || Object.values(this.caseData.characters)[0];

    this.swapBackgroundCrossfade(scene.image, scene.camera || "ken-zoom-in");

    const chapEl = document.getElementById("animeChapterBadge");
    if (chapEl) chapEl.textContent = `${scene.chapter}`;
    const tpEl = document.getElementById("animeTimePlace");
    if (tpEl) tpEl.textContent = `📍 ${scene.timePlace}`;

    this.renderFxLayer(scene.fx);
    const calloutEl = document.getElementById("animeCalloutSlot");
    if (calloutEl) calloutEl.innerHTML = this.buildCalloutHtml(scene.callout);

    const spBadge = document.getElementById("animeSpeakerBadge");
    if (spBadge) {
      spBadge.style.setProperty("--speaker-color", ch.color);
      spBadge.innerHTML = `
        <span class="speaker-avatar">${ch.avatar}</span>
        <span class="speaker-name">${ch.name}</span>
        <span class="speaker-role">${ch.badge}</span>
        ${scene.emotion ? `<span class="speaker-emo">${scene.emotion}</span>` : ""}
      `;
    }

    const dBox = document.getElementById("animeDialogueBox");
    if (dBox) dBox.style.borderTopColor = ch.color || "#f472b6";

    const subEl = document.getElementById("animeSubtitleText");
    clearInterval(this.typeTimer);
    if (subEl) {
      if (instantText) {
        subEl.textContent = scene.text;
      } else {
        const chars = Array.from(scene.text);
        let pos = 0;
        subEl.textContent = "";
        const intervalMs = Math.max(22, Math.round(46 / this.playbackRate));
        this.typeTimer = setInterval(() => {
          pos += 2;
          subEl.textContent = chars.slice(0, pos).join("");
          if (pos >= chars.length) {
            clearInterval(this.typeTimer);
            this.typeTimer = null;
          }
        }, intervalMs);
      }
    }
  }
}

window.animePlayer = new AnimeTheaterPlayer();

document.addEventListener("mousemove", () => window.animePlayer.bumpFullscreenControls(), { passive: true });
document.addEventListener("fullscreenchange", () => {
  const root = document.getElementById("animeTheaterRoot");
  if (root && !document.fullscreenElement) root.classList.remove("fs-controls-idle");
  else window.animePlayer.bumpFullscreenControls();
});

document.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  if (e.code === "Space") {
    e.preventDefault();
    window.animePlayer.togglePlay();
  } else if (e.code === "ArrowRight") {
    e.preventDefault();
    window.animePlayer.nextScene();
  } else if (e.code === "ArrowLeft") {
    e.preventDefault();
    window.animePlayer.prevScene();
  } else if (e.key === "f" || e.key === "F") {
    e.preventDefault();
    window.animePlayer.toggleFullscreen();
  } else if (e.key === "m" || e.key === "M") {
    e.preventDefault();
    window.animePlayer.toggleBgm();
  }
});
