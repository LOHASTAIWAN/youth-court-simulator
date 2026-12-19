/* ==========================================================================
   日版風格動畫劇場播放器引擎 (anime-player.js)
   - 真人台灣國語神經網路語音 MP3 同步播放 + 預載無縫連播
   - Web Audio API 多情緒日系動漫鋼琴弦樂 BGM（說話自動降音 Ducking）
   - 16:9 大電視全螢幕播放、鏡頭運鏡（Ken Burns）、櫻花／雨滴／集中線特效、打字機字幕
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
      const target = this.muted ? 0 : (this.ducked ? 0.11 : 0.24);
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
    }
  }

  setDucked(ducked) {
    this.ducked = Boolean(ducked);
    if (this.ctx && this.masterGain && !this.muted) {
      const target = this.ducked ? 0.11 : 0.24;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.22);
    }
  }

  playTone(freq, dur, type = "triangle", gainPeak = 0.16, delay = 0) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  tick() {
    if (!this.playing || this.muted) return;
    if (!this.ensureContext()) return;

    // 4 種日系動漫情境和弦進行（Hz）
    const progressions = {
      // 溫馨日系校園鋼琴（Cmaj7 - Am7 - Fmaj7 - G6）
      warm: [
        [261.63, 329.63, 392.00, 493.88, 523.25],
        [220.00, 261.63, 329.63, 392.00, 440.00],
        [174.61, 220.00, 261.63, 329.63, 349.23],
        [196.00, 246.94, 293.66, 329.63, 392.00]
      ],
      // 懸疑緊張感（Am - F - Dm - E7）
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
      // 溫潤底層弦樂和弦長音
      this.playTone(chord[0], 2.4, "sine", 0.14, 0);
      this.playTone(chord[1], 2.2, "sine", 0.08, 0.02);
      if (this.mood === "tense") {
        this.playTone(chord[0] * 0.5, 0.45, "triangle", 0.14, 0);
      }
    }

    // 日系動畫鋼琴琶音點綴
    const noteIdx = (beat + 1) % chord.length;
    const melodyFreq = chord[noteIdx] * (this.mood === "warm" ? 2 : 1);
    this.playTone(melodyFreq, this.mood === "tense" ? 0.55 : 1.05, "triangle", 0.09, 0);
    if (beat === 2 && (this.mood === "warm" || this.mood === "court")) {
      this.playTone(chord[chord.length - 1] * 1.5, 0.9, "sine", 0.055, 0.12);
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
    this.sceneIdx = 0;
    this.isPlaying = false;
    this.hasStarted = false;
    this.voiceMuted = false;
    this.playbackRate = 1.0;
    this.audio = new Audio();
    this.audio.preload = "auto";
    this.typeTimer = null;
    this.nextTimer = null;
    this.preloadedImgs = new Set();
    this.preloadedAudio = new Map();

    this.audio.addEventListener("ended", () => {
      this.bgm.setDucked(false);
      this.setWaveActive(false);
      if (this.isPlaying) {
        clearTimeout(this.nextTimer);
        this.nextTimer = setTimeout(() => this.nextScene(), 750);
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

  loadCase(caseId, autoStart = false) {
    this.stopPlayback();
    this.caseData = getAnimeCaseById(caseId);
    this.sceneIdx = 0;
    this.hasStarted = false;

    // 同步 URL 參數方便分享與重新整理保留案號
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("case", this.caseData.caseId);
      window.history.replaceState({}, "", url.toString());
    } catch (_) {}

    this.renderCaseTabs();
    this.renderTimeline();
    this.renderStageFrame(true);
    this.preloadAssets();
    this.updateEndOverlay(false);

    if (autoStart) {
      this.startFromIntro();
    } else {
      this.updateIntroOverlay(true);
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
    this.sceneIdx = clamped;
    this.hasStarted = true;
    this.updateIntroOverlay(false);
    this.updateEndOverlay(false);
    clearTimeout(this.nextTimer);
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
      // 播畢進入結局思辨畫面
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
    if (btn) btn.textContent = this.bgm.muted ? "🔇 BGM 靜音" : "🎵 BGM 開啟";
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
      el.innerHTML = `
        <div class="anime-intro-card">
          <div class="anime-intro-kicker">🎬 第二節課唯一指定案例｜虛擬日版風格動畫劇場</div>
          <div class="anime-intro-badge" style="background:${this.caseData.accent};">編號 #${this.caseData.seq}｜案號 ${this.caseData.caseId}｜${this.caseData.categoryTag}</div>
          <h2>《${this.caseData.title}》</h2>
          <p class="anime-intro-sub">${this.caseData.subtitle}</p>
          <div class="anime-intro-meta">
            <span>🎭 青少年虛擬人物演出</span>
            <span>🎙️ 台灣國語真人配音</span>
            <span>🎵 日系情境 BGM</span>
            <span>📺 支援大電視全螢幕</span>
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
      const idx = ANIME_CASES_LIST.findIndex((c) => c.caseId === this.caseData.caseId);
      const nextCase = ANIME_CASES_LIST[(idx + 1) % ANIME_CASES_LIST.length];
      el.innerHTML = `
        <div class="anime-end-card">
          <div class="anime-intro-kicker">⚖️ 動畫播畢｜換全班坐上法官席！</div>
          <h2>編號 #${this.caseData.seq}《${this.caseData.title}》</h2>
          <div class="anime-end-law">${this.caseData.lawSummary}</div>
          <p class="anime-end-dilemma">${this.caseData.dilemmaPrompt}</p>
          <div class="anime-end-actions">
            <a href="social-full.html?topic=${encodeURIComponent(this.caseData.caseId)}" class="anime-action-btn btn-neon-go">⚡ 進入 STEP 1：Threads 5 大角色討論 →</a>
            <a href="whiteboard.html?case=${encodeURIComponent(this.caseData.caseId)}" class="anime-action-btn btn-gold-go">🏛️ 進入 STEP 2：合議庭裁定 × 白板投票 →</a>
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
    const mount = document.getElementById("animeCaseSwitcher");
    if (!mount || !this.caseData) return;
    mount.innerHTML = ANIME_CASES_LIST.map((c) => `
      <button type="button" class="anime-case-tab ${c.caseId === this.caseData.caseId ? "active" : ""}" onclick="window.animePlayer.loadCase('${c.caseId}', false)">
        <span class="anime-tab-seq">#${c.seq}</span>
        <span>${c.title.slice(0, 14)}${c.title.length > 14 ? "…" : ""}</span>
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
  }

  buildCalloutHtml(callout) {
    if (!callout) return "";
    if (callout.type === "phone") {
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

  renderStageFrame(instantText = false) {
    const scene = this.getCurrentScene();
    if (!scene || !this.caseData) return;
    const ch = this.caseData.characters[scene.speaker] || Object.values(this.caseData.characters)[0];

    // 更新背景日漫場景與鏡頭動態
    const bgEl = document.getElementById("animeBgImg");
    if (bgEl) {
      if (bgEl.getAttribute("data-src") !== scene.image) {
        bgEl.setAttribute("data-src", scene.image);
        bgEl.src = scene.image;
      }
      bgEl.className = `anime-bg-img`;
      // 強制 reflow 讓鏡頭動畫重新平順啟動
      void bgEl.offsetWidth;
      bgEl.className = `anime-bg-img ${scene.camera || "ken-zoom-in"}`;
    }

    // 場景章節與時空標頭
    const chapEl = document.getElementById("animeChapterBadge");
    if (chapEl) chapEl.textContent = `${scene.chapter}`;
    const tpEl = document.getElementById("animeTimePlace");
    if (tpEl) tpEl.textContent = `📍 ${scene.timePlace}`;

    // 特效與劇中彈窗（手機群組／IG 靠北版／法條警示）
    this.renderFxLayer(scene.fx);
    const calloutEl = document.getElementById("animeCalloutSlot");
    if (calloutEl) calloutEl.innerHTML = this.buildCalloutHtml(scene.callout);

    // 角色名牌與頭像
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

    // 打字機字幕同步呈現
    const subEl = document.getElementById("animeSubtitleText");
    clearInterval(this.typeTimer);
    if (subEl) {
      if (instantText) {
        subEl.textContent = scene.text;
      } else {
        const chars = Array.from(scene.text);
        let pos = 0;
        subEl.textContent = "";
        const intervalMs = Math.max(24, Math.round(48 / this.playbackRate));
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
