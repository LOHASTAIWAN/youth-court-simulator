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
    // 使用 dpr=1 降低平板 GPU 像素填充率 75%，煙火光暈效果依然柔美！
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.w));
    this.canvas.height = Math.max(1, Math.floor(this.h));
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    if (this.ctx) this.ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  getTowerCenter() {
    return { x: this.w * 0.5, topY: this.h * 0.14 };
  }

  launchFromTower(mode = "auto") {
    if (this.rockets.length >= 4) return;
    const { x: cx } = this.getTowerCenter();
    const palette = this.palettes[Math.floor(Math.random() * this.palettes.length)];
    let sx, sy, tx, ty;

    if (mode === "spire" || Math.random() < 0.45) {
      sx = cx + (Math.random() - 0.5) * 18;
      sy = this.h * 0.34;
      tx = cx + (Math.random() - 0.5) * Math.min(180, this.w * 0.18);
      ty = this.h * (0.10 + Math.random() * 0.14);
    } else if (mode === "wings") {
      const dir = Math.random() < 0.5 ? -1 : 1;
      sx = cx + dir * (36 + Math.random() * 14);
      sy = this.h * (0.42 + Math.random() * 0.12);
      tx = cx + dir * (90 + Math.random() * Math.min(240, this.w * 0.24));
      ty = this.h * (0.16 + Math.random() * 0.22);
    } else {
      sx = this.w * (0.12 + Math.random() * 0.76);
      sy = this.h * 0.88;
      tx = this.w * (0.10 + Math.random() * 0.80);
      ty = this.h * (0.10 + Math.random() * 0.34);
    }

    // 30fps 下 18–26 格即完成流暢升空
    const frames = 18 + Math.floor(Math.random() * 8);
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
    // 嚴格粒子上限 150，確保平板連續狂點放煙火也絕不卡頓！
    if (this.particles.length > 150) {
      this.particles.splice(0, this.particles.length - 110);
    }
    const count = isGrand ? 40 : 24;
    const isWillow = Math.random() < 0.35;
    const isRing = !isWillow && Math.random() < 0.35;
    for (let i = 0; i < count; i++) {
      const angle = isRing
        ? (Math.PI * 2 * i) / count
        : Math.random() * Math.PI * 2;
      const speed = isRing
        ? (isGrand ? 5.6 : 4.2) + Math.random() * 0.6
        : (1.4 + Math.random() * (isGrand ? 6.6 : 4.6));
      const color = palette[i % palette.length];
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: isWillow ? (0.018 + Math.random() * 0.012) : (0.025 + Math.random() * 0.02),
        gravity: isWillow ? 0.11 : 0.075,
        drag: 0.965,
        size: (isGrand ? 2.8 : 2.3) + Math.random() * 1.4,
        color,
        twinkle: Math.random() < 0.35
      });
    }
  }

  triggerFinaleSalvo() {
    const { x: cx } = this.getTowerCenter();
    this.explode(cx, this.h * 0.15, this.palettes[0], true);
    [-1, 1].forEach((dir, idx) => {
      setTimeout(() => {
        this.explode(cx + dir * Math.min(220, this.w * 0.19), this.h * 0.23, this.palettes[1 + idx], true);
      }, 170);
    });
    setTimeout(() => {
      this.launchFromTower("wings");
    }, 420);
  }

  start() {
    if (!this.ctx || this.running) return;
    this.running = true;
    this.lastFrame = 0;
    this.triggerFinaleSalvo();
    const tick = (now) => {
      if (!this.running) return;
      requestAnimationFrame(tick);
      if (document.hidden) return;
      // 節流至流暢 30fps（每 33ms 繪製一次），大幅節省平板 GPU！
      if (now - this.lastFrame < 33) return;
      this.lastFrame = now;
      if (now - this.lastLaunch > 1750) {
        this.lastLaunch = now;
        this.launchFromTower();
      }
      this.updateAndDraw();
    };
    requestAnimationFrame(tick);
  }

  updateAndDraw() {
    const ctx = this.ctx;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0, 0, 0, 0.26)";
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = "lighter";

    // Rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 4) r.trail.shift();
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
        this.explode(r.x, r.y, r.palette, Math.random() < 0.22);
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

      if (pt.alpha <= 0.03) {
        this.particles.splice(i, 1);
        continue;
      }

      const twinkleMul = pt.twinkle && Math.random() < 0.3 ? 0.4 : 1;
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
   2. 農曆丁未羊年：6 隻日漫精品原畫角色羊（會眨眼・生動表情・6 種不同搞笑真羊叫聲）
   ========================================================================== */
const NY_SHEEP_CAST = [
  {
    id: "mege",
    name: "會考戰神・咩哥",
    img: "assets/sheep/mege.png",
    badgeBg: "linear-gradient(135deg,#dc2626,#f59e0b)",
    voice: "scream_goat",
    emote: "⚡必勝!",
    blinkType: "glint",
    blinkDur: 3.4,
    blinkDelay: 0.4,
    quotes: [
      "咩——啊！！這次會考 A++ 穩了啦！",
      "少滑半小時短影音，多背十個單字！",
      "必勝頭帶一綁，誰敢搶我第一志願？"
    ]
  },
  {
    id: "zhenmei",
    name: "珍奶狂熱・珍咩",
    img: "assets/sheep/zhenmei.png",
    badgeBg: "linear-gradient(135deg,#ec4899,#f472b6)",
    voice: "baby_lamb",
    emote: "🧋✨",
    blinkType: "eyes",
    skin: "#fff1e0",
    eyes: [
      { cx: 40, cy: 35, rx: 6.2, ry: 5.5 },
      { cx: 61, cy: 32, rx: 5.5, ry: 5.2 }
    ],
    blinkDur: 3.1,
    blinkDelay: 1.1,
    quotes: [
      "咩～咩呀♪ 微糖去冰才叫真的人生！",
      "新年願望：喝十杯珍奶都不會胖！",
      "這杯黑糖波霸好喝到咩咩叫～"
    ]
  },
  {
    id: "hanmei",
    name: "睡神學霸・鼾咩",
    img: "assets/sheep/hanmei.png",
    badgeBg: "linear-gradient(135deg,#0891b2,#38bdf8)",
    voice: "yawn_goat",
    emote: "💤Zzz",
    blinkType: "eyes",
    skin: "#fff1e0",
    eyes: [
      { cx: 50, cy: 36, rx: 6.0, ry: 3.2 },
      { cx: 75, cy: 36, rx: 5.2, ry: 3.2 }
    ],
    blinkDur: 4.5,
    blinkDelay: 0.8,
    quotes: [
      "呼～咩～～再睡五分鐘我就起床複習…",
      "我沒有打瞌睡，我是在夢裡算數學！",
      "早睡早起？嗯…明天一定開始！"
    ]
  },
  {
    id: "guanmei",
    name: "三分球王・灌咩",
    img: "assets/sheep/guanmei.png",
    badgeBg: "linear-gradient(135deg,#ea580c,#fbbf24)",
    voice: "hype_triple",
    emote: "🔥🏀",
    blinkType: "eyes",
    skin: "#fff0de",
    eyes: [
      { cx: 33, cy: 32.5, rx: 6.2, ry: 5.6 },
      { cx: 54.5, cy: 31.5, rx: 5.2, ry: 5.4 }
    ],
    blinkDur: 2.8,
    blinkDelay: 1.7,
    quotes: [
      "咩！咩！咩！！關鍵絕殺帥到沒朋友！",
      "操場跑三圈？對本羊小菜一碟！",
      "兄弟，下課球場 3 打 3 見！"
    ]
  },
  {
    id: "shanmei",
    name: "電競歐皇・閃咩",
    img: "assets/sheep/shanmei.png",
    badgeBg: "linear-gradient(135deg,#7c3aed,#06b6d4)",
    voice: "vibrato_gamer",
    emote: "✨SSR!",
    blinkType: "eyes",
    skin: "#fff0e2",
    eyes: [
      { cx: 49, cy: 37.5, rx: 6.2, ry: 5.0 }
    ],
    blinkDur: 3.3,
    blinkDelay: 2.2,
    quotes: [
      "咩哈哈哈哈～2027 十連抽必出金卡 SSR！",
      "隊友穩住別衝，這場本羊來 Carry！",
      "新年運氣 Buff 直接幫你疊滿 999%！"
    ]
  },
  {
    id: "mianmian",
    name: "社恐暖包・綿綿",
    img: "assets/sheep/mianmian.png",
    badgeBg: "linear-gradient(135deg,#a855f7,#f472b6)",
    voice: "shy_bleat",
    emote: "💕羞",
    blinkType: "eyes",
    skin: "#fff0e0",
    eyes: [
      { cx: 48, cy: 43, rx: 6.2, ry: 4.5 },
      { cx: 72.5, cy: 43, rx: 5.8, ry: 4.4 }
    ],
    blinkDur: 3.9,
    blinkDelay: 1.5,
    quotes: [
      "咩…♡ 祝你每天都遇見很溫柔的人",
      "偷偷幫你點顆愛心也是滿滿祝福喔",
      "其實你已經超級努力、超級棒了！"
    ]
  }
];

/* 共用單一 AudioContext（避免平板連續點擊建立過多 AudioContext 導致無聲或卡頓） */
let nySharedAudioCtx = null;
function getSheepAudioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!nySharedAudioCtx) nySharedAudioCtx = new AC();
  if (nySharedAudioCtx.state === "suspended") nySharedAudioCtx.resume().catch(() => {});
  return nySharedAudioCtx;
}

/* 三共振峰真羊聲道合成器（F1/F2/F3 口腔鼻腔共振 ＋ 聲帶顫音 ＋ 氣音噪音） */
function synthGoatSyllable(ctx, startTime, cfg) {
  const dur = cfg.dur || 0.45;
  const fStart = cfg.fStart || 260;
  const fMid = cfg.fMid || fStart * 1.12;
  const fEnd = cfg.fEnd || fStart * 0.88;
  const vibHz = cfg.vibHz || 12;
  const vibDepth = cfg.vibDepth || 18;
  const tremDepth = cfg.tremDepth || 0.32;
  const vol = cfg.vol || 0.34;
  const formants = cfg.formants || [
    { f: 720, q: 4.2, g: 1.0 },
    { f: 1850, q: 5.5, g: 0.72 },
    { f: 2950, q: 6.0, g: 0.35 }
  ];

  // 1. 聲帶脈衝源（雙振盪器微失諧模擬真實喉音厚度）
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = "sawtooth";
  osc2.type = "triangle";

  osc1.frequency.setValueAtTime(fStart, startTime);
  osc1.frequency.linearRampToValueAtTime(fMid, startTime + dur * 0.32);
  osc1.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd), startTime + dur);

  osc2.frequency.setValueAtTime(fStart * 1.007, startTime);
  osc2.frequency.linearRampToValueAtTime(fMid * 1.007, startTime + dur * 0.32);
  osc2.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd * 1.007), startTime + dur);

  // 2. 山羊招牌喉部顫音（同時調變音高與音量，這就是「咩～」真羊味的靈魂！）
  const vib = ctx.createOscillator();
  const vibFreqGain = ctx.createGain();
  vib.type = "sine";
  vib.frequency.setValueAtTime(vibHz, startTime);
  vibFreqGain.gain.setValueAtTime(vibDepth, startTime);
  vib.connect(vibFreqGain);
  vibFreqGain.connect(osc1.frequency);
  vibFreqGain.connect(osc2.frequency);

  // 3. 氣音白噪音（模擬真羊噴氣鼻息）
  const noiseLen = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) nd[i] = (Math.random() * 2 - 1) * (cfg.breath || 0.12);
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;

  const sourceBus = ctx.createGain();
  sourceBus.gain.value = 0.85;
  osc1.connect(sourceBus);
  osc2.connect(sourceBus);
  noise.connect(sourceBus);

  // 4. 三組並聯聲道共振峰濾波器（口腔 + 鼻腔「咩」音色）
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, startTime);
  master.gain.linearRampToValueAtTime(vol, startTime + 0.035);
  master.gain.setValueAtTime(vol * 0.92, startTime + dur * 0.65);
  master.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);

  // 音量顫音（AM tremolo）強化真實山羊「咩-咩-咩」抖動感
  const trem = ctx.createOscillator();
  const tremGain = ctx.createGain();
  trem.type = "sine";
  trem.frequency.setValueAtTime(vibHz, startTime);
  tremGain.gain.setValueAtTime(vol * tremDepth, startTime);
  trem.connect(tremGain);
  tremGain.connect(master.gain);

  formants.forEach((fm) => {
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(fm.f, startTime);
    bp.Q.setValueAtTime(fm.q, startTime);
    const fg = ctx.createGain();
    fg.gain.value = fm.g;
    sourceBus.connect(bp);
    bp.connect(fg);
    fg.connect(master);
  });

  master.connect(ctx.destination);

  osc1.start(startTime);
  osc2.start(startTime);
  noise.start(startTime);
  vib.start(startTime);
  trem.start(startTime);

  const stopAt = startTime + dur + 0.04;
  osc1.stop(stopAt);
  osc2.stop(stopAt);
  noise.stop(stopAt);
  vib.stop(stopAt);
  trem.stop(stopAt);
}

function playSheepFunnyVoice(voiceType) {
  try {
    const ctx = getSheepAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;

    if (voiceType === "scream_goat") {
      // 會考戰神・咩哥：經典網路迷因「崩潰尖叫山羊」！先低沉起音再瞬間破音尖叫！
      synthGoatSyllable(ctx, t, {
        dur: 0.2, fStart: 210, fMid: 260, fEnd: 310, vibHz: 11, vibDepth: 12, breath: 0.14, vol: 0.32
      });
      synthGoatSyllable(ctx, t + 0.18, {
        dur: 0.68, fStart: 420, fMid: 540, fEnd: 465, vibHz: 16.5, vibDepth: 34, tremDepth: 0.42, breath: 0.22, vol: 0.38,
        formants: [{ f: 880, q: 3.8, g: 1.0 }, { f: 2150, q: 5.0, g: 0.85 }, { f: 3200, q: 5.5, g: 0.45 }]
      });
    } else if (voiceType === "baby_lamb") {
      // 珍奶狂熱・珍咩：超奶萌小羊雙連叫「咩～咩呀♪」
      synthGoatSyllable(ctx, t, {
        dur: 0.24, fStart: 470, fMid: 530, fEnd: 495, vibHz: 10, vibDepth: 16, breath: 0.08, vol: 0.32,
        formants: [{ f: 920, q: 4.5, g: 1.0 }, { f: 2300, q: 5.5, g: 0.75 }, { f: 3400, q: 6.0, g: 0.35 }]
      });
      synthGoatSyllable(ctx, t + 0.28, {
        dur: 0.36, fStart: 510, fMid: 600, fEnd: 560, vibHz: 11.5, vibDepth: 20, breath: 0.08, vol: 0.34,
        formants: [{ f: 960, q: 4.5, g: 1.0 }, { f: 2400, q: 5.5, g: 0.78 }, { f: 3450, q: 6.0, g: 0.35 }]
      });
    } else if (voiceType === "yawn_goat") {
      // 睡神學霸・鼾咩：打哈欠慢半拍老羊「呼～咩～～～呃...」
      synthGoatSyllable(ctx, t, {
        dur: 0.85, fStart: 245, fMid: 210, fEnd: 140, vibHz: 6.2, vibDepth: 14, tremDepth: 0.28, breath: 0.25, vol: 0.36,
        formants: [{ f: 560, q: 3.6, g: 1.0 }, { f: 1420, q: 4.8, g: 0.65 }, { f: 2500, q: 5.5, g: 0.25 }]
      });
    } else if (voiceType === "hype_triple") {
      // 三分球王・灌咩：熱血三連發快嘴羊「咩！咩！咩——！！」
      [0, 0.19, 0.38].forEach((offset, idx) => {
        synthGoatSyllable(ctx, t + offset, {
          dur: idx === 2 ? 0.36 : 0.15,
          fStart: 310 + idx * 55,
          fMid: 365 + idx * 65,
          fEnd: 330 + idx * 45,
          vibHz: 13 + idx * 2,
          vibDepth: 20 + idx * 4,
          breath: 0.15,
          vol: 0.34
        });
      });
    } else if (voiceType === "vibrato_gamer") {
      // 電競歐皇・閃咩：魔性超快抖音羊「咩哈哈哈哈～」
      synthGoatSyllable(ctx, t, {
        dur: 0.62, fStart: 340, fMid: 430, fEnd: 510, vibHz: 19.5, vibDepth: 36, tremDepth: 0.48, breath: 0.14, vol: 0.35,
        formants: [{ f: 820, q: 4.0, g: 1.0 }, { f: 2050, q: 5.2, g: 0.8 }, { f: 3100, q: 5.8, g: 0.4 }]
      });
    } else {
      // 社恐暖包・綿綿：害羞氣音軟萌小綿羊「咩...♡」
      synthGoatSyllable(ctx, t, {
        dur: 0.42, fStart: 520, fMid: 480, fEnd: 420, vibHz: 8.5, vibDepth: 12, tremDepth: 0.22, breath: 0.2, vol: 0.28,
        formants: [{ f: 900, q: 4.8, g: 0.95 }, { f: 2250, q: 5.5, g: 0.68 }, { f: 3300, q: 6.0, g: 0.3 }]
      });
    }
  } catch (_) {}
}

function buildSheepBlinkOverlay(s) {
  if (s.blinkType === "glint") {
    // 咩哥墨鏡酷炫反光眨眼閃芒
    return `
      <svg class="ny-sheep-blink-svg ny-sheep-glint" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
           style="animation-duration:${s.blinkDur}s;animation-delay:${s.blinkDelay}s;">
        <polygon points="44,27 50,27 46,37 40,37" fill="#ffffff" opacity="0.88"/>
        <polygon points="64,27 69,27 65,36 60,36" fill="#ffffff" opacity="0.88"/>
      </svg>
    `;
  }
  const eyes = Array.isArray(s.eyes) ? s.eyes : [];
  const skin = s.skin || "#fff0de";
  const marks = eyes.map((e) => `
    <ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" fill="${skin}"/>
    <path d="M${(e.cx - e.rx * 0.85).toFixed(1)} ${(e.cy + 0.5).toFixed(1)} Q${e.cx} ${(e.cy + e.ry * 0.72).toFixed(1)} ${(e.cx + e.rx * 0.85).toFixed(1)} ${(e.cy + 0.5).toFixed(1)}"
          fill="none" stroke="#4a2c1d" stroke-width="2.1" stroke-linecap="round"/>
  `).join("");
  return `
    <svg class="ny-sheep-blink-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
         style="animation-duration:${s.blinkDur}s;animation-delay:${s.blinkDelay}s;">
      ${marks}
    </svg>
  `;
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
      <button type="button" class="ny-sheep-actor" id="sheep_${s.id}" data-sheep-idx="${idx}" title="點我聽「${s.name}」搞笑真羊叫＋奔跑跳躍！">
        <span class="ny-sheep-bubble" id="sheepBubble_${s.id}">${s.quotes[0]}</span>
        <span class="ny-sheep-emote" id="sheepEmote_${s.id}">${s.emote}</span>
        <div class="ny-sheep-sprite-wrap">
          <div class="ny-sheep-body">
            <img src="${s.img}?v=20261230-v20" alt="${s.name}" class="ny-sheep-img" draggable="false" />
            ${buildSheepBlinkOverlay(s)}
          </div>
        </div>
        <span class="ny-sheep-name" style="background:${s.badgeBg};">${s.name}</span>
      </button>
    `).join("");

    this.actors = NY_SHEEP_CAST.map((s, idx) => {
      const el = document.getElementById(`sheep_${s.id}`);
      const bubble = document.getElementById(`sheepBubble_${s.id}`);
      const emoteEl = document.getElementById(`sheepEmote_${s.id}`);
      const dir = idx % 2 === 0 ? 1 : -1;
      const startX = (w / NY_SHEEP_CAST.length) * idx + 18;
      const actor = {
        meta: s,
        el,
        body: el ? el.querySelector(".ny-sheep-body") : null,
        bubble,
        emoteEl,
        quoteIdx: 0,
        x: Math.min(Math.max(12, startX), Math.max(40, w - 130)),
        dir,
        speed: 0.9 + (idx % 3) * 0.3,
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
    this.lastStep = 0;
    const step = (now) => {
      if (!this.running) return;
      requestAnimationFrame(step);
      if (document.hidden) return;
      if (now - this.lastStep < 33) return;
      this.lastStep = now;
      const maxX = Math.max(100, window.innerWidth - 122);
      for (const a of this.actors) {
        const boostMul = a.boostTimer > 0 ? 3.8 : 1;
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
        a.phase += 0.16 * boostMul;
        const bobY = a.boostTimer > 0 ? 0 : Math.abs(Math.sin(a.phase)) * -5.2;
        const tilt = a.boostTimer > 0 ? 0 : Math.sin(a.phase) * 3.4;
        // 輕微呼吸伸縮感讓角色更生動活潑！
        const sqY = a.boostTimer > 0 ? 1 : (1 + Math.sin(a.phase * 2) * 0.032);
        const flip = a.dir === -1 ? -1 : 1;
        a.el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${bobY.toFixed(1)}px, 0)`;
        if (a.body) a.body.style.transform = `scaleX(${flip}) scaleY(${sqY.toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`;
      }
    };
    requestAnimationFrame(step);
  }

  onSheepClick(actor) {
    playSheepFunnyVoice(actor.meta.voice);
    actor.boostTimer = 48;
    actor.el.classList.remove("is-running-jump");
    void actor.el.offsetWidth;
    actor.el.classList.add("is-running-jump");

    if (Math.random() < 0.42) actor.dir *= -1;

    const qs = actor.meta.quotes || [];
    if (qs.length) {
      actor.bubble.textContent = qs[actor.quoteIdx % qs.length];
      actor.quoteIdx++;
    }

    clearTimeout(actor.bubbleTimer);
    actor.bubble.classList.add("show");
    if (actor.emoteEl) actor.emoteEl.classList.add("show");
    actor.bubbleTimer = setTimeout(() => {
      actor.bubble.classList.remove("show");
      if (actor.emoteEl) actor.emoteEl.classList.remove("show");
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
window.playSheepFunnyVoice = playSheepFunnyVoice;

