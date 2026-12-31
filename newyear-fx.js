/* ==========================================================================
   2027 丁未羊年：台北 101 燦爛煙火引擎 ＋ 6 隻卡通動漫造型羊互動漫步 ＋ 示範班級資料
   (newyear-fx.js)
   ========================================================================== */

const NY_DEMO_WISHES = [
  // 上半部：個人 2027 新年願望（15 張，模擬全班每人 1 張）
  { voterKey: "DEMO_01__self", studentId: "DEMO_01", seat: "1",  name: "林子軒", zone: "self", color: "red",      shape: "omamori",    sticker: "daruma",      backColor: "royal-red",     backPattern: "seigaiha",      text: "2027 年希望數學段考突破 90 分，不再熬夜滑手機，每天精神飽滿進教室！", baseHearts: 12, updatedAt: 1798600900000 },
  { voterKey: "DEMO_02__self", studentId: "DEMO_02", seat: "2",  name: "陳宥希", zone: "self", color: "pink",     shape: "polaroid",   sticker: "star_bunny",  backColor: "sakura-velvet", backPattern: "sakura",        text: "希望新的一年鼓起勇氣參加吉他社成發，也變得更自信、更喜歡自己！", baseHearts: 16, updatedAt: 1798600890000 },
  { voterKey: "DEMO_03__self", studentId: "DEMO_03", seat: "3",  name: "王柏翰", zone: "self", color: "gold",     shape: "ema",        sticker: "rocket_bear", backColor: "champagne",     backPattern: "firework",      text: "籃球校隊想拿下市賽前三名，英文單字背完不再忘記，存錢買新球鞋！", baseHearts: 9,  updatedAt: 1798600880000 },
  { voterKey: "DEMO_04__self", studentId: "DEMO_04", seat: "4",  name: "張語桐", zone: "self", color: "lavender", shape: "cloud-card", sticker: "sleepy_cat",  backColor: "amethyst",      backPattern: "constellation", text: "2027 想要學會畫電繪日漫人物，每天保持好心情，不被小小煩惱困住～", baseHearts: 14, updatedAt: 1798600870000 },
  { voterKey: "DEMO_05__self", studentId: "DEMO_05", seat: "5",  name: "李品睿", zone: "self", color: "sky",      shape: "ticket",     sticker: "capybara",    backColor: "midnight-gold", backPattern: "diamond",       text: "希望考上心中第一志願的高中，寒假能跟家人一起去北海道看雪！", baseHearts: 11, updatedAt: 1798600860000 },
  { voterKey: "DEMO_06__self", studentId: "DEMO_06", seat: "6",  name: "吳晨曦", zone: "self", color: "mint",     shape: "polaroid",   sticker: "clover_frog", backColor: "emerald-jade",  backPattern: "seigaiha",      text: "想要養成每天運動 20 分鐘的習慣，也希望能少喝手搖飲、健康長高！", baseHearts: 8,  updatedAt: 1798600850000 },
  { voterKey: "DEMO_07__self", studentId: "DEMO_07", seat: "7",  name: "黃楷翔", zone: "self", color: "gold",     shape: "omamori",    sticker: "shiba_boba",  backColor: "royal-red",     backPattern: "lantern",       text: "希望阿公阿嬤身體健康，也想跟班上好朋友一起拍更多畢業回憶影片！", baseHearts: 19, updatedAt: 1798600840000 },
  { voterKey: "DEMO_08__self", studentId: "DEMO_08", seat: "8",  name: "蔡雨晴", zone: "self", color: "pink",     shape: "cloud-card", sticker: "lucky_cat",   backColor: "sakura-velvet", backPattern: "sakura",        text: "2027 希望自己說話更溫柔、多聽身邊人的想法，少一點衝動多一點理解！", baseHearts: 15, updatedAt: 1798600830000 },
  { voterKey: "DEMO_09__self", studentId: "DEMO_09", seat: "9",  name: "劉冠廷", zone: "self", color: "sky",      shape: "ticket",     sticker: "rocket_bear", backColor: "midnight-gold", backPattern: "firework",      text: "今年要把程式設計社的作品完成參加比賽，順便戒掉考前才抱佛腳！", baseHearts: 13, updatedAt: 1798600820000 },
  { voterKey: "DEMO_10__self", studentId: "DEMO_10", seat: "10", name: "許芷妍", zone: "self", color: "lavender", shape: "ema",        sticker: "capybara",    backColor: "amethyst",      backPattern: "constellation", text: "希望像水豚一樣情緒穩定，面對會考壓力也能每天開開心心吃飽睡好！", baseHearts: 21, updatedAt: 1798600810000 },
  { voterKey: "DEMO_11__self", studentId: "DEMO_11", seat: "11", name: "鄭宇辰", zone: "self", color: "red",      shape: "omamori",    sticker: "daruma",      backColor: "royal-red",     backPattern: "diamond",       text: "段考自然科想第一次站上 95 分，還要學會自己煎出完美的歐姆蛋！", baseHearts: 10, updatedAt: 1798600800000 },
  { voterKey: "DEMO_12__self", studentId: "DEMO_12", seat: "12", name: "謝沛恩", zone: "self", color: "mint",     shape: "polaroid",   sticker: "shiba_boba",  backColor: "emerald-jade",  backPattern: "lantern",       text: "希望今年紅包破萬、順利買到想看很久的演唱會門票，天天好運爆棚！", baseHearts: 18, updatedAt: 1798600790000 },
  { voterKey: "DEMO_13__self", studentId: "DEMO_13", seat: "13", name: "周品妤", zone: "self", color: "pink",     shape: "cloud-card", sticker: "star_bunny",  backColor: "sakura-velvet", backPattern: "firework",      text: "想把英文口說練得更流利，將來可以不用靠翻譯就跟外國朋友聊天！", baseHearts: 12, updatedAt: 1798600780000 },
  { voterKey: "DEMO_14__self", studentId: "DEMO_14", seat: "14", name: "郭承翰", zone: "self", color: "gold",     shape: "ticket",     sticker: "lucky_cat",   backColor: "champagne",     backPattern: "seigaiha",      text: "希望能長高到 175 公分，也希望家裡養的橘貓不要再半夜踩我肚子！", baseHearts: 24, updatedAt: 1798600770000 },
  { voterKey: "DEMO_15__self", studentId: "DEMO_15", seat: "15", name: "洪語潔", zone: "self", color: "sky",      shape: "ema",        sticker: "sleepy_cat",  backColor: "midnight-gold", backPattern: "constellation", text: "2027 希望自己更勇敢表達想法，不再害怕上台報告，每天進步一點點！", baseHearts: 17, updatedAt: 1798600760000 },

  // 下半部：給同學・班級・世界的心願（15 張，每人最多可貼 3 張，支援指定 To: 對象）
  { voterKey: "DEMO_01__world_1", studentId: "DEMO_01", seat: "1",  name: "林子軒", zone: "world", slot: 1, toTarget: "301 全班同學", color: "sky",      shape: "ticket",     sticker: "rocket_bear", backColor: "midnight-gold", backPattern: "firework",      text: "祝全班 2027 段考通通歐趴、體育課不要再下雨，大家都能順順利利！", baseHearts: 17, updatedAt: 1798600690000 },
  { voterKey: "DEMO_02__world_1", studentId: "DEMO_02", seat: "2",  name: "陳宥希", zone: "world", slot: 1, toTarget: "張語桐、蔡雨晴", color: "lavender", shape: "cloud-card", sticker: "star_bunny",  backColor: "amethyst",      backPattern: "sakura",        text: "謝謝你們總是陪我聊天打氣，希望我們 2027 年依然是最懂彼此的好閨蜜！", baseHearts: 21, updatedAt: 1798600680000 },
  { voterKey: "DEMO_03__world_1", studentId: "DEMO_03", seat: "3",  name: "王柏翰", zone: "world", slot: 1, toTarget: "最用心的班導", color: "mint",     shape: "ema",        sticker: "clover_frog", backColor: "emerald-jade",  backPattern: "seigaiha",      text: "謝謝老師每天這麼用心帶我們討論時事，祝全校老師新年快樂、平安順心！", baseHearts: 18, updatedAt: 1798600670000 },
  { voterKey: "DEMO_04__world_1", studentId: "DEMO_04", seat: "4",  name: "張語桐", zone: "world", slot: 1, toTarget: "陳宥希", color: "pink",     shape: "polaroid",   sticker: "capybara",    backColor: "sakura-velvet", backPattern: "constellation", text: "成發吉他表演一定會超帥！不管緊張不緊張我都會在台下幫你喊最大聲！", baseHearts: 23, updatedAt: 1798600660000 },
  { voterKey: "DEMO_05__world_1", studentId: "DEMO_05", seat: "5",  name: "李品睿", zone: "world", slot: 1, toTarget: "全世界", color: "gold",     shape: "omamori",    sticker: "daruma",      backColor: "champagne",     backPattern: "diamond",       text: "願 2027 年世界少一點戰爭與災害，每個小朋友都能平安上學、好好長大！", baseHearts: 20, updatedAt: 1798600650000 },
  { voterKey: "DEMO_06__world_1", studentId: "DEMO_06", seat: "6",  name: "吳晨曦", zone: "world", slot: 1, toTarget: "黃楷翔、劉冠廷", color: "red",      shape: "omamori",    sticker: "lucky_cat",   backColor: "royal-red",     backPattern: "lantern",       text: "明年校慶大隊接力靠我們奪冠啦！祝兄弟們新年紅包滿滿、球技大進步！", baseHearts: 13, updatedAt: 1798600640000 },
  { voterKey: "DEMO_07__world_1", studentId: "DEMO_07", seat: "7",  name: "黃楷翔", zone: "world", slot: 1, toTarget: "林子軒、王柏翰", color: "sky",      shape: "polaroid",   sticker: "sleepy_cat",  backColor: "midnight-gold", backPattern: "constellation", text: "希望不管未來有沒有同班，我們都要記得彼此一起笑過、努力過的這些日子！", baseHearts: 16, updatedAt: 1798600630000 },
  { voterKey: "DEMO_08__world_1", studentId: "DEMO_08", seat: "8",  name: "蔡雨晴", zone: "world", slot: 1, toTarget: "地球與毛小孩", color: "mint",     shape: "cloud-card", sticker: "clover_frog", backColor: "emerald-jade",  backPattern: "sakura",        text: "願地球越來越乾淨、流浪貓狗都能找到溫暖的家，2027 大家一起變得更好！", baseHearts: 22, updatedAt: 1798600620000 },
  { voterKey: "DEMO_09__world_1", studentId: "DEMO_09", seat: "9",  name: "劉冠廷", zone: "world", slot: 1, toTarget: "謝沛恩、郭承翰", color: "gold",     shape: "ticket",     sticker: "shiba_boba",  backColor: "champagne",     backPattern: "firework",      text: "祝珍奶小隊夥伴新的一年抽獎都中大獎、福利社永遠有熱吐司！", baseHearts: 19, updatedAt: 1798600610000 },
  { voterKey: "DEMO_10__world_1", studentId: "DEMO_10", seat: "10", name: "許芷妍", zone: "world", slot: 1, toTarget: "周品妤、洪語潔", color: "pink",     shape: "ema",        sticker: "star_bunny",  backColor: "sakura-velvet", backPattern: "seigaiha",      text: "謝謝總是借我筆記和陪我吃午餐的好朋友，遇見你們是國中最幸運的事！", baseHearts: 25, updatedAt: 1798600600000 },
  { voterKey: "DEMO_11__world_1", studentId: "DEMO_11", seat: "11", name: "鄭宇辰", zone: "world", slot: 1, toTarget: "301 會考戰友", color: "lavender", shape: "omamori",    sticker: "daruma",      backColor: "amethyst",      backPattern: "diamond",       text: "祝 301 全班會考都能發揮實力、沒有遺憾，一起帥氣迎向高中新生活！", baseHearts: 15, updatedAt: 1798600590000 },
  { voterKey: "DEMO_12__world_1", studentId: "DEMO_12", seat: "12", name: "謝沛恩", zone: "world", slot: 1, toTarget: "", color: "red",      shape: "ticket",     sticker: "rocket_bear", backColor: "royal-red",     backPattern: "firework",      text: "希望世界上不再有地震和颱風災情，每個角落的人都能平安過好年！", baseHearts: 18, updatedAt: 1798600580000 },
  { voterKey: "DEMO_13__world_1", studentId: "DEMO_13", seat: "13", name: "周品妤", zone: "world", slot: 1, toTarget: "許芷妍", color: "sky",      shape: "cloud-card", sticker: "capybara",    backColor: "midnight-gold", backPattern: "lantern",       text: "給偶爾感到累的你：沒關係的，休息一下再出發，你已經超級棒了！", baseHearts: 27, updatedAt: 1798600570000 },
  { voterKey: "DEMO_14__world_1", studentId: "DEMO_14", seat: "14", name: "郭承翰", zone: "world", slot: 1, toTarget: "鄭宇辰、吳晨曦", color: "mint",     shape: "polaroid",   sticker: "lucky_cat",   backColor: "emerald-jade",  backPattern: "diamond",       text: "祝你們每天準時下課、作業寫得順手，快樂指數直接飆破 100%！", baseHearts: 14, updatedAt: 1798600560000 },
  { voterKey: "DEMO_15__world_1", studentId: "DEMO_15", seat: "15", name: "洪語潔", zone: "world", slot: 1, toTarget: "每位正在努力的同學", color: "lavender", shape: "ema",        sticker: "sleepy_cat",  backColor: "amethyst",      backPattern: "constellation", text: "願 2027 年每個人身邊都有懂你的人，把焦慮留給過去、把勇氣帶向未來！", baseHearts: 22, updatedAt: 1798600550000 }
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
   2. 農曆丁未羊年：6 隻日漫精品原畫角色羊（真實去背 PNG・個性台詞・咩叫＋跳躍）
   ========================================================================== */
const NY_SHEEP_CAST = [
  {
    id: "mege",
    name: "會考戰神・咩哥",
    shortName: "咩哥",
    img: "assets/sheep/mege.png",
    badgeBg: "linear-gradient(135deg,#dc2626,#f59e0b)",
    glow: "rgba(239,68,68,0.65)",
    pitch: 420,
    quotes: [
      "咩～這次會考 A++ 穩了啦！",
      "少滑半小時短影音，多背十個單字！",
      "必勝頭帶一綁，誰敢搶我第一志願？"
    ]
  },
  {
    id: "zhenmei",
    name: "珍奶狂熱・珍咩",
    shortName: "珍咩",
    img: "assets/sheep/zhenmei.png",
    badgeBg: "linear-gradient(135deg,#ec4899,#f472b6)",
    glow: "rgba(236,72,153,0.65)",
    pitch: 660,
    quotes: [
      "咩～微糖去冰才叫真的人生！",
      "新年願望：喝十杯珍奶都不會胖！",
      "這杯黑糖波霸好喝到咩咩叫～"
    ]
  },
  {
    id: "hanmei",
    name: "睡神學霸・鼾咩",
    shortName: "鼾咩",
    img: "assets/sheep/hanmei.png",
    badgeBg: "linear-gradient(135deg,#0891b2,#38bdf8)",
    glow: "rgba(56,189,248,0.65)",
    pitch: 485,
    quotes: [
      "咩…再睡五分鐘我就起床複習…",
      "我沒有打瞌睡，我是在夢裡算數學！",
      "早睡早起？嗯…明天一定開始！"
    ]
  },
  {
    id: "guanmei",
    name: "三分球王・灌咩",
    shortName: "灌咩",
    img: "assets/sheep/guanmei.png",
    badgeBg: "linear-gradient(135deg,#ea580c,#fbbf24)",
    glow: "rgba(249,115,22,0.7)",
    pitch: 510,
    quotes: [
      "咩！關鍵絕殺，帥到沒朋友！",
      "操場跑三圈？對本羊小菜一碟！",
      "兄弟，下課球場 3 打 3 見！"
    ]
  },
  {
    id: "shanmei",
    name: "電競歐皇・閃咩",
    shortName: "閃咩",
    img: "assets/sheep/shanmei.png",
    badgeBg: "linear-gradient(135deg,#7c3aed,#06b6d4)",
    glow: "rgba(139,92,246,0.72)",
    pitch: 575,
    quotes: [
      "咩～2027 十連抽必出金卡 SSR！",
      "隊友穩住別衝，這場本羊來 Carry！",
      "新年運氣 Buff 直接幫你疊滿 999%！"
    ]
  },
  {
    id: "mianmian",
    name: "社恐暖包・綿綿",
    shortName: "綿綿",
    img: "assets/sheep/mianmian.png",
    badgeBg: "linear-gradient(135deg,#a855f7,#f472b6)",
    glow: "rgba(192,132,252,0.65)",
    pitch: 695,
    quotes: [
      "咩…祝你每天都遇見很溫柔的人",
      "偷偷幫你點顆愛心也是滿滿祝福喔",
      "其實你已經超級努力、超級棒了！"
    ]
  }
];

function playSheepBaaSound(baseFreq = 540) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const now = ctx.currentTime;

    // 主音源 + 羊叫顫音 LFO（可愛卡通羊「咩～～」）
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(baseFreq * 1.18, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, now + 0.14);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.87, now + 0.45);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(10.2, now);
    lfoGain.gain.setValueAtTime(26, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(baseFreq * 2.05, now);
    filter.Q.setValueAtTime(2.5, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.035);
    gain.gain.setValueAtTime(0.18, now + 0.25);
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
      <button type="button" class="ny-sheep-actor" id="sheep_${s.id}" data-sheep-idx="${idx}" title="點我聽「${s.name}」咩咩叫＋奔跑跳躍！" style="--sheep-glow:${s.glow};">
        <span class="ny-sheep-bubble" id="sheepBubble_${s.id}">${s.quotes[0]}</span>
        <div class="ny-sheep-sprite-wrap">
          <img src="${s.img}?v=20261230-v14" alt="${s.name}" class="ny-sheep-img" draggable="false" />
        </div>
        <span class="ny-sheep-name" style="background:${s.badgeBg};">${s.name}</span>
      </button>
    `).join("");

    this.actors = NY_SHEEP_CAST.map((s, idx) => {
      const el = document.getElementById(`sheep_${s.id}`);
      const bubble = document.getElementById(`sheepBubble_${s.id}`);
      const dir = idx % 2 === 0 ? 1 : -1;
      const startX = (w / NY_SHEEP_CAST.length) * idx + 18;
      const actor = {
        meta: s,
        el,
        bubble,
        quoteIdx: 0,
        x: Math.min(Math.max(12, startX), Math.max(40, w - 130)),
        dir,
        speed: 0.45 + (idx % 3) * 0.16,
        boostTimer: 0,
        bubbleTimer: null,
        phase: idx * 1.1,
        baseBottom: idx % 2 === 0 ? 4 : 12
      };
      el.style.bottom = `${actor.baseBottom}px`;
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.onSheepClick(actor);
      });
      return actor;
    });

    this.running = true;
    const step = () => {
      if (!this.running) return;
      const maxX = Math.max(100, window.innerWidth - 122);
      for (const a of this.actors) {
        const boostMul = a.boostTimer > 0 ? 4.2 : 1;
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
        a.phase += 0.08 * boostMul;
        // 輕微可愛左右搖擺走路感
        const bobY = a.boostTimer > 0 ? 0 : Math.abs(Math.sin(a.phase)) * -5.5;
        const tilt = a.boostTimer > 0 ? 0 : Math.sin(a.phase) * 3.8;
        // 6 張去背原畫 PNG 預設皆面向右邊，dir=-1 往左走時水平翻轉 (-1)
        const flip = a.dir === -1 ? -1 : 1;
        a.el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${bobY.toFixed(1)}px, 0)`;
        const img = a.el.querySelector(".ny-sheep-img");
        if (img) img.style.transform = `scaleX(${flip}) rotate(${tilt.toFixed(1)}deg)`;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  onSheepClick(actor) {
    playSheepBaaSound(actor.meta.pitch);
    actor.boostTimer = 95;
    actor.el.classList.remove("is-running-jump");
    void actor.el.offsetWidth;
    actor.el.classList.add("is-running-jump");

    if (Math.random() < 0.42) actor.dir *= -1;

    // 輪播個性台詞，每次點擊都像不同彩蛋！
    const qs = actor.meta.quotes || [];
    if (qs.length) {
      actor.bubble.textContent = qs[actor.quoteIdx % qs.length];
      actor.quoteIdx++;
    }

    clearTimeout(actor.bubbleTimer);
    actor.bubble.classList.add("show");
    actor.bubbleTimer = setTimeout(() => {
      actor.bubble.classList.remove("show");
    }, 2400);

    if (typeof spawnHeartSurprise === "function") {
      const r = actor.el.getBoundingClientRect();
      spawnHeartSurprise(r.left + r.width / 2, r.top + 18, false);
    }
  }
}

window.Taipei101Fireworks = Taipei101Fireworks;
window.AnimeSheepParade = AnimeSheepParade;
window.NY_DEMO_WISHES = NY_DEMO_WISHES;
window.NY_SHEEP_CAST = NY_SHEEP_CAST;

