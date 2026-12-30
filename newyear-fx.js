/* ==========================================================================
   2027 丁未羊年：台北 101 燦爛煙火引擎 ＋ 6 隻卡通動漫造型羊互動漫步 ＋ 示範班級資料
   (newyear-fx.js)
   ========================================================================== */

const NY_DEMO_WISHES = [
  // 上半部：個人 2027 新年願望（8 張）
  { voterKey: "DEMO_01__self", studentId: "DEMO_01", seat: "1",  name: "林子軒", zone: "self",  color: "red",      shape: "lantern",    sticker: "firework", text: "2027 年希望數學段考突破 90 分，不再熬夜滑手機，每天都能精神飽滿進教室！", baseHearts: 12, updatedAt: 1798600800000 },
  { voterKey: "DEMO_02__self", studentId: "DEMO_02", seat: "5",  name: "陳宥希", zone: "self",  color: "pink",     shape: "heart-note", sticker: "cat",      text: "希望新的一年鼓起勇氣參加吉他社成發，也變得更自信、更喜歡自己！", baseHearts: 16, updatedAt: 1798600790000 },
  { voterKey: "DEMO_03__self", studentId: "DEMO_03", seat: "9",  name: "王柏翰", zone: "self",  color: "gold",     shape: "star",       sticker: "envelope", text: "籃球校隊比賽想拿下市賽前三名，英文單字背完不再忘記，寒假存到零用錢買新球鞋！", baseHearts: 9,  updatedAt: 1798600780000 },
  { voterKey: "DEMO_04__self", studentId: "DEMO_04", seat: "12", name: "張語桐", zone: "self",  color: "lavender", shape: "cloud",      sticker: "unicorn",  text: "2027 想要學會畫電繪日漫人物，每天保持好心情，不被小小煩惱困住～", baseHearts: 14, updatedAt: 1798600770000 },
  { voterKey: "DEMO_05__self", studentId: "DEMO_05", seat: "16", name: "李品睿", zone: "self",  color: "sky",      shape: "square",     sticker: "rocket",   text: "希望考上心中第一志願的高中，假日能跟家人一起去北海道看雪！", baseHearts: 11, updatedAt: 1798600760000 },
  { voterKey: "DEMO_06__self", studentId: "DEMO_06", seat: "19", name: "吳晨曦", zone: "self",  color: "mint",     shape: "cloud",      sticker: "clover",   text: "想要養成每天運動 20 分鐘的習慣，也希望能少喝一點手搖飲、健康長高！", baseHearts: 8,  updatedAt: 1798600750000 },
  { voterKey: "DEMO_07__self", studentId: "DEMO_07", seat: "23", name: "黃楷翔", zone: "self",  color: "gold",     shape: "lantern",    sticker: "dog",      text: "希望家裡的阿公阿嬤身體健康，也想跟班上好朋友一起拍更多畢業回憶影片！", baseHearts: 19, updatedAt: 1798600740000 },
  { voterKey: "DEMO_08__self", studentId: "DEMO_08", seat: "27", name: "蔡雨晴", zone: "self",  color: "pink",     shape: "star",       sticker: "rabbit",   text: "2027 希望自己說話更溫柔、多聽身邊人的想法，少一點衝動多一點理解！", baseHearts: 15, updatedAt: 1798600730000 },

  // 下半部：給同學・班級・世界的心願（8 張）
  { voterKey: "DEMO_01__world", studentId: "DEMO_01", seat: "1",  name: "林子軒", zone: "world", color: "sky",      shape: "cloud",      sticker: "star",     text: "祝全班 2027 段考通通歐趴、體育課不要再下雨，大家都能順順利利！", baseHearts: 17, updatedAt: 1798600690000 },
  { voterKey: "DEMO_02__world", studentId: "DEMO_02", seat: "5",  name: "陳宥希", zone: "world", color: "lavender", shape: "heart-note", sticker: "ribbon",   text: "希望班上少一點誤會與嘲笑、多一點傾聽跟擁抱，每個人都能安心做自己！", baseHearts: 21, updatedAt: 1798600680000 },
  { voterKey: "DEMO_03__world", studentId: "DEMO_03", seat: "9",  name: "王柏翰", zone: "world", color: "mint",     shape: "square",     sticker: "clover",   text: "謝謝老師每天這麼用心帶我們討論時事，祝全校老師新年快樂、平安順心！", baseHearts: 18, updatedAt: 1798600670000 },
  { voterKey: "DEMO_04__world", studentId: "DEMO_04", seat: "12", name: "張語桐", zone: "world", color: "pink",     shape: "lantern",    sticker: "panda",    text: "希望網路世界少一點惡意留言與霸凌，多一點像今天一樣溫暖的鼓勵卡片！", baseHearts: 23, updatedAt: 1798600660000 },
  { voterKey: "DEMO_05__world", studentId: "DEMO_05", seat: "16", name: "李品睿", zone: "world", color: "gold",     shape: "star",       sticker: "firework", text: "願 2027 年世界少一點戰爭與災害，每個小朋友都能平安上學、好好長大！", baseHearts: 20, updatedAt: 1798600650000 },
  { voterKey: "DEMO_06__world", studentId: "DEMO_06", seat: "19", name: "吳晨曦", zone: "world", color: "red",      shape: "lantern",    sticker: "envelope", text: "祝福我們班明年校慶大隊接力奪冠，也祝所有同學家庭幸福、紅包滿滿！", baseHearts: 13, updatedAt: 1798600640000 },
  { voterKey: "DEMO_07__world", studentId: "DEMO_07", seat: "23", name: "黃楷翔", zone: "world", color: "sky",      shape: "heart-note", sticker: "sparkle",  text: "希望不管未來有沒有同班，我們都要記得彼此一起笑過、努力過的這些日子！", baseHearts: 16, updatedAt: 1798600630000 },
  { voterKey: "DEMO_08__world", studentId: "DEMO_08", seat: "27", name: "蔡雨晴", zone: "world", color: "mint",     shape: "cloud",      sticker: "unicorn",  text: "願地球越來越乾淨、流浪貓狗都能找到溫暖的家，2027 大家一起變得更好！", baseHearts: 22, updatedAt: 1798600620000 }
];

/* ==========================================================================
   1. 台北 101 燦爛煙火秀引擎（Canvas 粒子 + 多層次 101 塔身發射點）
   ========================================================================== */
class Taipei101Fireworks {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
    this.rockets = [];
    this.particles = [];
    this.running = false;
    this.lastLaunch = 0;
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.palettes = [
      ["#fef08a", "#fbbf24", "#f59e0b", "#fffbeb"],
      ["#fda4af", "#fb7185", "#f43f5e", "#fef08a"],
      ["#67e8f9", "#38bdf8", "#818cf8", "#e0f2fe"],
      ["#f0abfc", "#e879f9", "#a855f7", "#fef08a"],
      ["#6ee7b7", "#34d399", "#fef08a", "#ffffff"],
      ["#fdba74", "#fb923c", "#ef4444", "#fef08a"]
    ];
    if (this.canvas) {
      this.resize();
      window.addEventListener("resize", () => this.resize());
    }
  }

  resize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  getTowerCenter() {
    return { x: this.w * 0.5, topY: this.h * 0.14 };
  }

  launchFromTower(mode = "auto") {
    const { x: cx } = this.getTowerCenter();
    const palette = this.palettes[Math.floor(Math.random() * this.palettes.length)];
    let sx, sy, tx, ty;

    if (mode === "spire" || Math.random() < 0.45) {
      // Taipei 101 塔尖高空金色主花朵
      sx = cx + (Math.random() - 0.5) * 18;
      sy = this.h * 0.34;
      tx = cx + (Math.random() - 0.5) * Math.min(180, this.w * 0.18);
      ty = this.h * (0.10 + Math.random() * 0.14);
    } else if (mode === "wings") {
      // 101 雙翼竹節對稱齊放
      const dir = Math.random() < 0.5 ? -1 : 1;
      sx = cx + dir * (36 + Math.random() * 14);
      sy = this.h * (0.42 + Math.random() * 0.12);
      tx = cx + dir * (90 + Math.random() * Math.min(260, this.w * 0.25));
      ty = this.h * (0.16 + Math.random() * 0.22);
    } else {
      // 夜空環繞璀璨煙火
      sx = this.w * (0.12 + Math.random() * 0.76);
      sy = this.h * 0.88;
      tx = this.w * (0.10 + Math.random() * 0.80);
      ty = this.h * (0.10 + Math.random() * 0.34);
    }

    const frames = 28 + Math.floor(Math.random() * 14);
    this.rockets.push({
      x: sx, y: sy,
      vx: (tx - sx) / frames,
      vy: (ty - sy) / frames,
      life: frames,
      palette,
      trail: []
    });
  }

  explode(x, y, palette, isGrand = false) {
    const count = isGrand ? 78 : 48;
    const isWillow = Math.random() < 0.38;
    const isRing = !isWillow && Math.random() < 0.35;
    for (let i = 0; i < count; i++) {
      const angle = isRing
        ? (Math.PI * 2 * i) / count
        : Math.random() * Math.PI * 2;
      const speed = isRing
        ? (isGrand ? 4.4 : 3.2) + Math.random() * 0.5
        : (1.0 + Math.random() * (isGrand ? 5.2 : 3.6));
      const color = palette[i % palette.length];
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: isWillow ? (0.008 + Math.random() * 0.006) : (0.012 + Math.random() * 0.012),
        gravity: isWillow ? 0.055 : 0.038,
        drag: 0.984,
        size: (isGrand ? 2.6 : 2.1) + Math.random() * 1.4,
        color,
        twinkle: Math.random() < 0.45
      });
    }
    // 中心閃亮光暈核心
    this.particles.push({
      x, y, vx: 0, vy: 0, alpha: 0.95, decay: 0.06,
      gravity: 0, drag: 1, size: isGrand ? 28 : 18, color: "#fef9c3", isFlash: true
    });
  }

  triggerFinaleSalvo() {
    const { x: cx } = this.getTowerCenter();
    // 101 塔尖黃金瀑布 + 左右雙翼齊射
    this.explode(cx, this.h * 0.14, this.palettes[0], true);
    [-1, 1].forEach((dir, idx) => {
      setTimeout(() => {
        this.explode(cx + dir * Math.min(220, this.w * 0.19), this.h * 0.22, this.palettes[1 + idx], true);
      }, 150);
      setTimeout(() => {
        this.explode(cx + dir * Math.min(340, this.w * 0.31), this.h * 0.28, this.palettes[3 + idx], true);
      }, 320);
    });
    setTimeout(() => {
      this.launchFromTower("wings");
      this.launchFromTower("spire");
    }, 480);
  }

  start() {
    if (!this.ctx || this.running) return;
    this.running = true;
    this.triggerFinaleSalvo();
    const tick = (now) => {
      if (!this.running) return;
      if (now - this.lastLaunch > 1150) {
        this.lastLaunch = now;
        this.launchFromTower();
        if (Math.random() < 0.45) this.launchFromTower("wings");
      }
      this.updateAndDraw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  updateAndDraw() {
    const ctx = this.ctx;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = "lighter";

    // Rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 6) r.trail.shift();
      r.x += r.vx;
      r.y += r.vy;
      r.life--;

      if (r.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let k = 1; k < r.trail.length; k++) ctx.lineTo(r.trail[k].x, r.trail[k].y);
        ctx.strokeStyle = "rgba(254, 240, 138, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (r.life <= 0) {
        this.explode(r.x, r.y, r.palette, Math.random() < 0.25);
        this.rockets.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vx *= pt.drag;
      pt.vy = pt.vy * pt.drag + pt.gravity;
      pt.alpha -= pt.decay;

      if (pt.alpha <= 0.02) {
        this.particles.splice(i, 1);
        continue;
      }

      if (pt.isFlash) {
        const g = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, pt.size);
        g.addColorStop(0, `rgba(255,251,235,${pt.alpha * 0.65})`);
        g.addColorStop(1, "rgba(255,251,235,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      const twinkleMul = pt.twinkle && Math.random() < 0.35 ? 0.35 : 1;
      ctx.globalAlpha = Math.max(0, pt.alpha * twinkleMul);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/* ==========================================================================
   2. 農曆丁未羊年：6 隻超萌卡通動漫造型羊（漫步畫面・點擊叫聲・奔跑跳躍）
   ========================================================================== */
const NY_SHEEP_CAST = [
  {
    id: "fubao", name: "福寶", wool: "#fffdf7", face: "#ffe4c4", ear: "#fecaca",
    accent: "#ef4444", horn: "#f59e0b", hat: "bell",
    pitch: 560, quote: "咩～2027 新年快樂！"
  },
  {
    id: "taotao", name: "桃桃", wool: "#fce7f3", face: "#ffe4e6", ear: "#f9a8d4",
    accent: "#ec4899", horn: "#fbbf24", hat: "ribbon",
    pitch: 690, quote: "咩呀～祝你天天開心！"
  },
  {
    id: "ashuai", name: "阿帥", wool: "#e0f2fe", face: "#fde68a", ear: "#93c5fd",
    accent: "#0284c7", horn: "#fbbf24", hat: "sunglasses",
    pitch: 440, quote: "咩酷～段考一定歐趴！"
  },
  {
    id: "jinwang", name: "金旺", wool: "#fef9c3", face: "#ffedd5", ear: "#fde047",
    accent: "#d97706", horn: "#f59e0b", hat: "ingot",
    pitch: 510, quote: "咩發～紅包拿來好運旺！"
  },
  {
    id: "xingchen", name: "星辰", wool: "#ede9fe", face: "#fae8ff", ear: "#c4b5fd",
    accent: "#7c3aed", horn: "#facc15", hat: "crown",
    pitch: 640, quote: "咩閃～願望一定成真！"
  },
  {
    id: "xiaohong", name: "小紅", wool: "#fff1f2", face: "#ffe4c4", ear: "#fda4af",
    accent: "#dc2626", horn: "#fbbf24", hat: "lion",
    pitch: 590, quote: "咩哈哈～我們班最棒！"
  }
];

function buildAnimeSheepSvg(s) {
  let accessory = "";
  if (s.hat === "bell") {
    accessory = `<path d="M26 42 Q40 49 54 42" stroke="#dc2626" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="40" cy="48" r="5" fill="#fbbf24" stroke="#92400e" stroke-width="1.4"/>`;
  } else if (s.hat === "ribbon") {
    accessory = `<g transform="translate(24,10)">
      <path d="M0 6 L-7 1 L-7 11 Z M0 6 L7 1 L7 11 Z" fill="#ec4899" stroke="#9d174d" stroke-width="1"/>
      <circle cx="0" cy="6" r="2.8" fill="#fef08a"/>
    </g>`;
  } else if (s.hat === "sunglasses") {
    accessory = `<rect x="27" y="26" width="11" height="7" rx="2.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
      <rect x="42" y="26" width="11" height="7" rx="2.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="38" y1="29" x2="42" y2="29" stroke="#38bdf8" stroke-width="1.6"/>
      <path d="M29 28 L33 28" stroke="#bae6fd" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M44 28 L48 28" stroke="#bae6fd" stroke-width="1.2" stroke-linecap="round"/>`;
  } else if (s.hat === "ingot") {
    accessory = `<path d="M28 16 Q40 8 52 16 L49 21 Q40 16 31 21 Z" fill="#fbbf24" stroke="#92400e" stroke-width="1.4"/>
      <ellipse cx="40" cy="14" rx="5.5" ry="3.5" fill="#fef08a" stroke="#d97706" stroke-width="1"/>`;
  } else if (s.hat === "crown") {
    accessory = `<path d="M31 19 L33 10 L38 15 L40 8 L42 15 L47 10 L49 19 Z" fill="#fde047" stroke="#b45309" stroke-width="1.3" stroke-linejoin="round"/>`;
  } else if (s.hat === "lion") {
    accessory = `<path d="M18 35 Q40 22 62 35 L60 44 Q40 36 20 44 Z" fill="#dc2626" opacity="0.92"/>
      <path d="M20 42 Q40 34 60 42" stroke="#fde047" stroke-width="2" fill="none" stroke-dasharray="3 2"/>`;
  }

  const eyes = s.hat === "sunglasses"
    ? ""
    : `<circle cx="33" cy="29" r="3.4" fill="#1e293b"/><circle cx="34.2" cy="27.8" r="1.2" fill="#fff"/>
       <circle cx="47" cy="29" r="3.4" fill="#1e293b"/><circle cx="48.2" cy="27.8" r="1.2" fill="#fff"/>`;

  return `
    <svg viewBox="0 0 80 68" class="ny-sheep-svg" aria-hidden="true">
      <!-- 可愛小腿（跑步會擺動） -->
      <rect class="sheep-leg leg-1" x="23" y="48" width="6" height="14" rx="3" fill="#475569"/>
      <rect class="sheep-leg leg-2" x="34" y="49" width="6" height="13" rx="3" fill="#334155"/>
      <rect class="sheep-leg leg-3" x="45" y="49" width="6" height="13" rx="3" fill="#475569"/>
      <rect class="sheep-leg leg-4" x="55" y="48" width="6" height="14" rx="3" fill="#334155"/>
      <!-- 蓬鬆雲朵身體 -->
      <g fill="${s.wool}" stroke="${s.accent}" stroke-width="1.8">
        <circle cx="24" cy="38" r="12"/>
        <circle cx="38" cy="34" r="14"/>
        <circle cx="52" cy="36" r="13"/>
        <circle cx="62" cy="41" r="9"/>
        <circle cx="44" cy="44" r="12"/>
        <circle cx="30" cy="45" r="11"/>
      </g>
      <!-- 小尾巴 -->
      <circle cx="69" cy="40" r="5" fill="${s.wool}" stroke="${s.accent}" stroke-width="1.4"/>
      <!-- 金色彎角 -->
      <path d="M27 21 Q20 13 24 9 Q29 9 31 17" fill="none" stroke="${s.horn}" stroke-width="4" stroke-linecap="round"/>
      <path d="M53 21 Q60 13 56 9 Q51 9 49 17" fill="none" stroke="${s.horn}" stroke-width="4" stroke-linecap="round"/>
      <!-- 耳朵 -->
      <ellipse cx="22" cy="27" rx="7" ry="4" transform="rotate(-22 22 27)" fill="${s.ear}" stroke="${s.accent}" stroke-width="1.4"/>
      <ellipse cx="58" cy="27" rx="7" ry="4" transform="rotate(22 58 27)" fill="${s.ear}" stroke="${s.accent}" stroke-width="1.4"/>
      <!-- 臉蛋 -->
      <ellipse cx="40" cy="30" rx="15" ry="13" fill="${s.face}" stroke="${s.accent}" stroke-width="1.6"/>
      <!-- 頭頂小毛球 -->
      <circle cx="34" cy="18" r="5.5" fill="${s.wool}" stroke="${s.accent}" stroke-width="1.4"/>
      <circle cx="41" cy="16" r="6" fill="${s.wool}" stroke="${s.accent}" stroke-width="1.4"/>
      <circle cx="47" cy="19" r="5" fill="${s.wool}" stroke="${s.accent}" stroke-width="1.4"/>
      <!-- 動漫腮紅 -->
      <ellipse cx="29" cy="33.5" rx="3.4" ry="2" fill="#fb7185" opacity="0.52"/>
      <ellipse cx="51" cy="33.5" rx="3.4" ry="2" fill="#fb7185" opacity="0.52"/>
      ${eyes}
      <!-- 微笑嘴巴 -->
      <path d="M36 35 Q40 39 44 35" fill="none" stroke="#475569" stroke-width="1.8" stroke-linecap="round"/>
      ${accessory}
    </svg>
  `;
}

function playSheepBaaSound(baseFreq = 540) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const now = ctx.currentTime;

    // 主音源 + 羊叫顫音 LFO（超級像可愛卡通羊「咩～～」）
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(baseFreq * 1.16, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, now + 0.14);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.88, now + 0.44);

    // 7.5Hz 可愛顫音
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(9.5, now);
    lfoGain.gain.setValueAtTime(24, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(baseFreq * 2.1, now);
    filter.Q.setValueAtTime(2.6, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    gain.gain.setValueAtTime(0.18, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.5);
    lfo.stop(now + 0.5);
  } catch (_) {}
}

class AnimeSheepParade {
  constructor(mountId) {
    this.mount = document.getElementById(mountId);
    this.actors = [];
    this.running = false;
  }

  init() {
    if (!this.mount) return;
    const w = window.innerWidth;
    this.mount.innerHTML = NY_SHEEP_CAST.map((s, idx) => `
      <button type="button" class="ny-sheep-actor" id="sheep_${s.id}" data-sheep-idx="${idx}" title="點我聽 ${s.name} 咩咩叫＋奔跑跳躍！">
        <span class="ny-sheep-bubble" id="sheepBubble_${s.id}">${s.quote}</span>
        ${buildAnimeSheepSvg(s)}
        <span class="ny-sheep-name">${s.name}</span>
      </button>
    `).join("");

    this.actors = NY_SHEEP_CAST.map((s, idx) => {
      const el = document.getElementById(`sheep_${s.id}`);
      const bubble = document.getElementById(`sheepBubble_${s.id}`);
      const dir = idx % 2 === 0 ? 1 : -1;
      const startX = (w / NY_SHEEP_CAST.length) * idx + 20;
      const actor = {
        meta: s,
        el,
        bubble,
        x: Math.min(Math.max(12, startX), Math.max(40, w - 95)),
        dir,
        speed: 0.42 + (idx % 3) * 0.14,
        boostTimer: 0,
        bubbleTimer: null,
        baseBottom: idx % 2 === 0 ? 6 : 16
      };
      el.style.bottom = `${actor.baseBottom}px`;
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.onSheepClick(actor, ev);
      });
      return actor;
    });

    this.running = true;
    const step = () => {
      if (!this.running) return;
      const maxX = Math.max(80, window.innerWidth - 92);
      for (const a of this.actors) {
        const boostMul = a.boostTimer > 0 ? 4.4 : 1;
        if (a.boostTimer > 0) {
          a.boostTimer--;
          if (a.boostTimer === 0) a.el.classList.remove("is-running-jump");
        }
        a.x += a.dir * a.speed * boostMul;
        if (a.x > maxX) {
          a.x = maxX;
          a.dir = -1;
        } else if (a.x < 6) {
          a.x = 6;
          a.dir = 1;
        }
        // 注意：SVG 預設面向左邊，dir=1 往右走時需水平翻轉 (-1)
        const flip = a.dir === 1 ? -1 : 1;
        a.el.style.transform = `translate3d(${a.x.toFixed(1)}px, 0, 0)`;
        const svg = a.el.querySelector(".ny-sheep-svg");
        if (svg) svg.style.transform = `scaleX(${flip})`;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  onSheepClick(actor, ev) {
    playSheepBaaSound(actor.meta.pitch);
    actor.boostTimer = 95; // 約 1.6 秒奔跑跳躍爆發！
    actor.el.classList.remove("is-running-jump");
    void actor.el.offsetWidth;
    actor.el.classList.add("is-running-jump");

    // 每次點擊切換不同方向或加速向前跳
    if (Math.random() < 0.4) actor.dir *= -1;

    // 可愛對話泡泡
    clearTimeout(actor.bubbleTimer);
    actor.bubble.classList.add("show");
    actor.bubbleTimer = setTimeout(() => {
      actor.bubble.classList.remove("show");
    }, 1800);

    // 觸發小星星愛心驚喜粒子
    if (typeof spawnHeartSurprise === "function") {
      const r = actor.el.getBoundingClientRect();
      spawnHeartSurprise(r.left + r.width / 2, r.top + 14, false);
    }
  }
}

window.Taipei101Fireworks = Taipei101Fireworks;
window.AnimeSheepParade = AnimeSheepParade;
window.NY_DEMO_WISHES = NY_DEMO_WISHES;
