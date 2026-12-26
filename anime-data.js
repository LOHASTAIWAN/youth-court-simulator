/* ==========================================================================
   第二節課唯一指定討論 3 案 — 虛擬日版風格動畫劇場劇本與角色設定 (anime-data.js)
   - 編號 #11｜案號 6-1｜第6類：兒少性剝削（性剝削 1/5）
   - 編號 #09｜案號 5-1｜第5類：妨害名譽及信用
   - 編號 #15｜案號 7-2｜第7類：性暴力與妨害性自主（性暴力 5/5）
   - 每個角色均配對專屬台灣國語神經網路真人語音 MP3（assets/audio/）與場景 BGM
   ========================================================================== */

const ANIME_CASES_LIST = [
  {
    lesson: 2,
    caseId: "6-1",
    seq: "11",
    shortLabel: "編號 #11｜案號 6-1｜兒少性剝削",
    categoryTag: "第6類：兒少性剝削（性剝削 1/5）",
    title: "情侶「愛的見證」自拍與分手外流風暴",
    subtitle: "半年前的甜蜜約定，為何成了觸犯公訴重罪的起點？",
    accent: "#f43f5e",
    lawSummary: "《兒童及少年性剝削防制條例》第36、38條（公訴罪不可撤告）｜《少事法》保護事件",
    dilemmaPrompt: "拍的時候雙方都同意，分手後也只傳給兩個死黨……小傑真的算「性剝削」重罪嗎？換你坐上法官席，怎麼判？",
    characters: {
      narrator: { name: "法治說書人", role: "旁白", badge: "🎙️ 旁白", color: "#38bdf8", avatar: "🎙️", voice: "zh-TW-HsiaoChenNeural", rate: "-2%", pitch: "-2Hz" },
      xiaojie:  { name: "小傑（16歲・高一）", role: "加害少年", badge: "👦 行為人", color: "#fb923c", avatar: "🧑‍🎓", voice: "zh-TW-YunJheNeural", rate: "+4%", pitch: "+4Hz" },
      xiaoqing: { name: "小晴（15歲・高一）", role: "被害少女", badge: "👧 被害人", color: "#f472b6", avatar: "👩‍🎓", voice: "zh-TW-HsiaoYuNeural", rate: "+2%", pitch: "+6Hz" },
      friend:   { name: "死黨阿凱（16歲）", role: "群組同儕", badge: "📱 同儕", color: "#a78bfa", avatar: "😎", voice: "zh-TW-YunJheNeural", rate: "+6%", pitch: "+8Hz" },
      judge:    { name: "少年法庭書記／法官", role: "法律視角", badge: "⚖️ 法治界線", color: "#fbbf24", avatar: "⚖️", voice: "zh-TW-YunJheNeural", rate: "-4%", pitch: "-6Hz" }
    },
    scenes: [
      {
        id: "c61_01",
        chapter: "第一幕｜半年前的甜蜜約定",
        timePlace: "半年前・週末午後・溫馨咖啡廳與房間",
        image: "assets/anime/anime_c61_s1.jpg",
        bgm: "warm",
        camera: "ken-zoom-in",
        fx: "sakura",
        speaker: "narrator",
        emotion: "溫馨青春",
        text: "半年前的週末下午，十六歲的高一男生小傑，與十五歲的女友小晴正處於熱戀期。兩人總以為這段青春戀愛會走一輩子。"
      },
      {
        id: "c61_02",
        chapter: "第一幕｜「愛的見證」陷阱",
        timePlace: "半年前・週末午後",
        image: "assets/anime/anime_c61_s1.jpg",
        bgm: "warm",
        camera: "ken-pan-right",
        fx: "sakura",
        speaker: "xiaojie",
        emotion: "甜蜜天真",
        text: "小晴，我們用我的手機拍一段一分鐘的親密影片，當作我們『愛的見證』好不好？我發誓只會自己珍藏，絕對不會給別人看！"
      },
      {
        id: "c61_03",
        chapter: "第一幕｜不知道的法律紅線",
        timePlace: "半年前・關鍵法律轉折",
        image: "assets/anime/anime_c61_s1.jpg",
        bgm: "tense",
        camera: "ken-zoom-out",
        fx: "law-warn",
        callout: {
          type: "warning",
          title: "⚠️ 國中生最常誤踩的法律紅線",
          body: "只要未滿 18 歲，即使「雙方完全同意」拍攝私密性影像，依法仍觸犯《兒少性剝削防制條例》第 36 條！"
        },
        speaker: "narrator",
        emotion: "沉重提醒",
        text: "小晴點頭答應了。但兩人都完全不知道，在台灣只要拍攝未滿十八歲的性影像，就算情侶雙方都同意，依法已經觸犯兒少性剝削重罪！"
      },
      {
        id: "c61_04",
        chapter: "第二幕｜雨夜分手的衝動",
        timePlace: "半年後・上週二晚間・小傑臥室",
        image: "assets/anime/anime_c61_s2.jpg",
        bgm: "tense",
        camera: "ken-zoom-in",
        fx: "rain",
        speaker: "xiaojie",
        emotion: "氣憤衝動",
        text: "可惡，明明是她誤會我還跟我提分手！不行，我要傳到三人死黨群組吐吐苦水……喂，這影片你們看完就立刻刪掉喔，千萬別外傳！"
      },
      {
        id: "c61_05",
        chapter: "第二幕｜失控的轉傳鏈",
        timePlace: "上週二深夜・三人通訊群組",
        image: "assets/anime/anime_c61_s2.jpg",
        bgm: "tense",
        camera: "ken-pan-left",
        fx: "phone-chat",
        callout: {
          type: "phone",
          app: "三人死黨群組",
          messages: [
            { who: "小傑", text: "[傳送了一段 01:02 影片] 看完就刪喔！" },
            { who: "死黨阿凱", text: "哇靠真的假的！？我先存起來給隔壁班看一下…" },
            { who: "系統警示", text: "🔴 3 天內已被轉傳至鄰近多所學校！", danger: true }
          ]
        },
        speaker: "friend",
        emotion: "起哄看熱鬧",
        text: "哇靠，小傑你真的拍了喔？口頭說看完就刪啦，但我先偷偷存檔，轉給隔壁校的哥們看看應該沒差吧！"
      },
      {
        id: "c61_06",
        chapter: "第三幕｜三天後的校園風暴",
        timePlace: "三天後・高中校園走廊",
        image: "assets/anime/anime_c61_s3.jpg",
        bgm: "drama",
        camera: "ken-shake",
        fx: "speedlines",
        speaker: "xiaoqing",
        emotion: "震驚崩潰",
        text: "為什麼走廊上大家都在看我偷笑？這些陌生人傳來的騷擾私訊是什麼……天啊，影片怎麼會在網路上瘋傳？刪不掉了，我根本不敢踏出家門！"
      },
      {
        id: "c61_07",
        chapter: "第四幕｜少年法庭的悔恨",
        timePlace: "少年法庭・合議庭開庭現場",
        image: "assets/anime/anime_c61_s4.jpg",
        bgm: "court",
        camera: "ken-zoom-in",
        fx: "law-scale",
        speaker: "xiaojie",
        emotion: "發抖懊悔",
        text: "法官對不起！拍的時候她真的有同意，分手後我也只傳給最信任的兩個朋友，我真的不知道這樣算性剝削重罪，也沒想過會外流啊……"
      },
      {
        id: "c61_08",
        chapter: "第四幕｜換你坐上法官席",
        timePlace: "法治思辨・本案核心兩難",
        image: "assets/anime/anime_c61_s4.jpg",
        bgm: "court",
        camera: "ken-pan-right",
        fx: "law-scale",
        callout: {
          type: "verdict",
          title: "⚖️ 少年法庭思辨焦點",
          body: "《兒少性剝削防制條例》屬「公訴罪」不可撤告！一邊是缺乏法律常識、初犯悔悟的 16 歲少年；一邊是承受終生數位創傷的 15 歲少女——你會怎麼判？"
        },
        speaker: "judge",
        emotion: "莊嚴提問",
        text: "兒少性剝削條例屬於公訴罪，無法撤告。一邊是懊悔的十六歲少年，一邊是承受終生數位創傷的被害少女。各位小法官，現在換你們展開思辨！"
      }
    ]
  },

  {
    lesson: 2,
    caseId: "5-1",
    seq: "09",
    shortLabel: "編號 #09｜案號 5-1｜妨害名譽",
    categoryTag: "第5類：妨害名譽及信用",
    title: "IG匿名靠北版「影射女同學援交」",
    subtitle: "打開 VPN 創小帳投稿，真的就能完美隱身不用負責嗎？",
    accent: "#38bdf8",
    lawSummary: "《刑法》第310條第2項 加重誹謗罪｜《民法》第184、187條 父母連帶賠償｜《少事法》",
    dilemmaPrompt: "小琪哭喊「只是嫉妒開個玩笑、以為 VPN 抓不到」，但被害女生卻因此重度憂鬱休學……網路匿名言論的界線在哪裡？",
    characters: {
      narrator: { name: "法治說書人", role: "旁白", badge: "🎙️ 旁白", color: "#38bdf8", avatar: "🎙️", voice: "zh-TW-HsiaoChenNeural", rate: "-2%", pitch: "-2Hz" },
      xiaoqi:   { name: "小琪（16歲・高一）", role: "加害少女", badge: "👧 行為人", color: "#fb923c", avatar: "👩‍🎓", voice: "zh-TW-HsiaoYuNeural", rate: "+4%", pitch: "+3Hz" },
      victim:   { name: "被害女同學（16歲）", role: "被害少女", badge: "💔 被害人", color: "#f472b6", avatar: "😢", voice: "zh-TW-HsiaoChenNeural", rate: "+1%", pitch: "+6Hz" },
      police:   { name: "科技偵查警官", role: "數位鑑識", badge: "👮 警方偵辦", color: "#34d399", avatar: "👮", voice: "zh-TW-YunJheNeural", rate: "-2%", pitch: "-4Hz" },
      judge:    { name: "少年法庭法官", role: "法律視角", badge: "⚖️ 法治界線", color: "#fbbf24", avatar: "⚖️", voice: "zh-TW-YunJheNeural", rate: "-4%", pitch: "-6Hz" }
    },
    scenes: [
      {
        id: "c51_01",
        chapter: "第一幕｜櫻花走廊下的嫉妒",
        timePlace: "上個月・高中校園中庭",
        image: "assets/anime/anime_c51_s1.jpg",
        bgm: "warm",
        camera: "ken-pan-right",
        fx: "sakura",
        speaker: "narrator",
        emotion: "校園日常",
        text: "陽光灑落的高中校園裡，同班的模範生女同學不只成績優異、人緣極好，還背著最新款的名牌後背包。躲在走廊柱子後的十六歲女生小琪，心裡卻充滿了嫉妒。"
      },
      {
        id: "c51_02",
        chapter: "第一幕｜萌生惡作劇念頭",
        timePlace: "高中校園走廊",
        image: "assets/anime/anime_c51_s1.jpg",
        bgm: "tense",
        camera: "ken-zoom-in",
        fx: "sakura",
        speaker: "xiaoqi",
        emotion: "嫉妒不甘",
        text: "哼，每天裝得那麼清純、老師同學都圍著她轉，憑什麼她什麼都有？今晚我一定要想個辦法，讓她在全校面前出大糗！"
      },
      {
        id: "c51_03",
        chapter: "第二幕｜深夜十一點的 VPN 匿名投稿",
        timePlace: "週日深夜 23:00・小琪臥室書桌",
        image: "assets/anime/anime_c51_s2.jpg",
        bgm: "tense",
        camera: "ken-zoom-in",
        fx: "phone-ig",
        callout: {
          type: "ig",
          handle: "@xxhigh_anonymous（匿名靠北版）",
          post: "某班模範生表面清純，其實週末都在西門町陪酒賺名牌包😏 附上制服背影照（學號故意只打一半馬賽克）",
          stats: "一夜之間 🔁 轉發 200+ 次 ｜ 💬 留言瘋猜當事人"
        },
        speaker: "xiaoqi",
        emotion: "自以為安全",
        text: "開啟 VPN 隱藏 IP、再辦一個全新匿名小帳投稿靠北版！把她制服背影照的學號故意只打一半馬賽克，大家一定猜得到，而且絕對抓不到我！"
      },
      {
        id: "c51_04",
        chapter: "第三幕｜一夜之間的社會性死亡",
        timePlace: "隔日清晨・被害女同學房間",
        image: "assets/anime/anime_c51_s3.jpg",
        bgm: "drama",
        camera: "ken-shake",
        fx: "speedlines",
        speaker: "victim",
        emotion: "崩潰無助",
        text: "手機從昨晚就響個不停……全校都在轉發說我陪酒，陌生帳號還一直傳不堪入目的騷擾私訊！我明明什麼都沒做，我根本不敢去學校了……"
      },
      {
        id: "c51_05",
        chapter: "第三幕｜無法抹滅的數位傷害",
        timePlace: "校園與家庭的劇烈衝擊",
        image: "assets/anime/anime_c51_s3.jpg",
        bgm: "drama",
        camera: "ken-zoom-out",
        fx: "rain",
        speaker: "narrator",
        emotion: "客觀敘事",
        text: "這篇不實貼文一夜之間被轉發超過兩百次。被害女生因此罹患重度憂鬱症被迫請長假，憤怒的家長決定立刻報警提告，絕不姑息網路霸凌。"
      },
      {
        id: "c51_06",
        chapter: "第四幕｜VPN 真的查不到嗎？",
        timePlace: "警察局科技偵查隊・數位鑑識室",
        image: "assets/anime/anime_c51_s4.jpg",
        bgm: "court",
        camera: "ken-pan-left",
        fx: "law-scale",
        speaker: "police",
        emotion: "嚴肅專業",
        text: "同學，網路不是法外之地。警方透過跨平台協查、裝置數位足跡與時間軸比對，已經完整追查出這篇匿名投稿的源頭，就是妳手上的這支手機。"
      },
      {
        id: "c51_07",
        chapter: "第四幕｜崩潰悔悟與法治思辨",
        timePlace: "警局訊問室・少年法庭前夕",
        image: "assets/anime/anime_c51_s4.jpg",
        bgm: "court",
        camera: "ken-zoom-in",
        fx: "law-scale",
        callout: {
          type: "verdict",
          title: "⚖️ 少年法庭思辨焦點",
          body: "《刑法》第310條第2項加重誹謗罪（最重 2 年）＋《民法》第187條父母連帶賠償！該給 16 歲初犯輔導改過，還是嚴厲處分以儆效尤？"
        },
        speaker: "xiaoqi",
        emotion: "痛哭悔恨",
        text: "對不起！我真的以為開 VPN 匿名就抓不到，我只是嫉妒想開個玩笑發洩情緒，沒想到傳這麼快、還害她不敢上學……我真的知道錯了！"
      },
      {
        id: "c51_08",
        chapter: "第四幕｜換你坐上法官席",
        timePlace: "法治思辨・本案核心兩難",
        image: "assets/anime/anime_c51_s4.jpg",
        bgm: "court",
        camera: "ken-zoom-out",
        fx: "law-scale",
        speaker: "judge",
        emotion: "莊嚴提問",
        text: "以文字圖畫在公開網路散布不實性污名，已構成加重誹謗罪。究竟該命她公開道歉與輔導矯正，還是施以嚴厲處分？請全班小法官展開討論！"
      }
    ]
  },

  {
    lesson: 2,
    caseId: "7-2",
    seq: "15",
    shortLabel: "編號 #15｜案號 7-2｜性暴力與積極同意",
    categoryTag: "第7類：性暴力與妨害性自主（性暴力 5/5）",
    title: "慶生派對灌酒後的「積極同意」界線",
    subtitle: "「她沒推開我也沒喊不要」就能算默許嗎？台日共同聚焦的性自主底線！",
    accent: "#a855f7",
    lawSummary: "《刑法》第225條 乘機性交罪（3–10年重罪）｜《少事法》第27條移送評估｜積極同意原則",
    dilemmaPrompt: "沒說「不要」絕不等於「同意」！除了刑事重責，校園裡還面臨「被害人轉學 vs 加害人受少事法隱私保護」的兩難，你怎麼判？",
    characters: {
      narrator: { name: "法治說書人", role: "旁白", badge: "🎙️ 旁白", color: "#38bdf8", avatar: "🎙️", voice: "zh-TW-HsiaoChenNeural", rate: "-2%", pitch: "-2Hz" },
      awei:     { name: "阿瑋（17歲・社團學長）", role: "加害少年", badge: "👦 行為人", color: "#fb923c", avatar: "🧑‍🎓", voice: "zh-TW-YunJheNeural", rate: "+3%", pitch: "+2Hz" },
      xiaoxuan: { name: "小萱（15歲・高一學妹）", role: "被害少女", badge: "👧 被害人", color: "#f472b6", avatar: "👩‍🎓", voice: "zh-TW-HsiaoYuNeural", rate: "+1%", pitch: "+6Hz" },
      bestie:   { name: "閨蜜小涵（15歲）", role: "支持夥伴", badge: "🤝 親友", color: "#34d399", avatar: "👧", voice: "zh-TW-HsiaoChenNeural", rate: "+3%", pitch: "+7Hz" },
      prosecutor: { name: "檢察官／性平專家", role: "法治視角", badge: "⚖️ 積極同意", color: "#fbbf24", avatar: "⚖️", voice: "zh-TW-HsiaoChenNeural", rate: "-3%", pitch: "-4Hz" }
    },
    scenes: [
      {
        id: "c72_01",
        chapter: "第一幕｜熱鬧的社團慶生派對",
        timePlace: "去年暑假・週六晚間 23:00・市區日租套房",
        image: "assets/anime/anime_c72_s1.jpg",
        bgm: "warm",
        camera: "ken-zoom-in",
        fx: "sakura",
        speaker: "narrator",
        emotion: "派對開場",
        text: "去年暑假的週六晚間十一點，市區一間租來舉辦社團慶生派對的套房裡燈火通明。十七歲的高二社團幹部阿瑋，端著特調的水果酒走向剛入社的十五歲學妹小萱。"
      },
      {
        id: "c72_02",
        chapter: "第一幕｜不斷勸酒的高濃度調酒",
        timePlace: "慶生派對客廳",
        image: "assets/anime/anime_c72_s1.jpg",
        bgm: "warm",
        camera: "ken-pan-right",
        fx: "none",
        speaker: "awei",
        emotion: "熱情勸酒",
        text: "學妹，今天慶生大家都很開心，這杯我特調的水果飲料超好喝的啦！才一點點酒精而已，乾杯啦，別掃大家興嘛！"
      },
      {
        id: "c72_03",
        chapter: "第二幕｜頭暈無力與危險的獨處",
        timePlace: "深夜派對散場・客廳沙發",
        image: "assets/anime/anime_c72_s2.jpg",
        bgm: "tense",
        camera: "ken-zoom-in",
        fx: "rain",
        callout: {
          type: "warning",
          title: "🚨 危險訊號：灌酒致意識模糊",
          body: "平時從未喝過酒的 15 歲學妹已頭暈癱軟、失去抗拒能力，眾人下樓買宵夜時，學長卻主動關門留下「照顧」…"
        },
        speaker: "xiaoxuan",
        emotion: "頭暈虛弱",
        text: "學長……我平常沒喝過酒，頭好暈、全身完全使不上力氣……大家怎麼都下樓買宵夜了……"
      },
      {
        id: "c72_04",
        chapter: "第二幕｜乘機侵犯的悲劇",
        timePlace: "深夜日租套房",
        image: "assets/anime/anime_c72_s2.jpg",
        bgm: "drama",
        camera: "ken-pan-left",
        fx: "speedlines",
        speaker: "narrator",
        emotion: "嚴肅客觀",
        text: "阿瑋藉口留下來照顧小萱，卻趁她酒醉意識模糊、完全無力反抗之際，越過了身體界線侵犯得逞。"
      },
      {
        id: "c72_05",
        chapter: "第三幕｜勇敢求助與撕心的質問",
        timePlace: "隔日清晨・校園輔導與支持空間",
        image: "assets/anime/anime_c72_s3.jpg",
        bgm: "drama",
        camera: "ken-zoom-in",
        fx: "none",
        speaker: "bestie",
        emotion: "溫柔堅定",
        text: "小萱別怕，這絕對不是妳的錯！我們馬上跟老師和爸媽說，一起去醫院驗傷報警，我會一直陪在妳身邊！"
      },
      {
        id: "c72_06",
        chapter: "第三幕｜校園隱私與安全知情權兩難",
        timePlace: "被害家庭的心痛控訴",
        image: "assets/anime/anime_c72_s3.jpg",
        bgm: "drama",
        camera: "ken-zoom-out",
        fx: "none",
        speaker: "xiaoxuan",
        emotion: "悲傷無助",
        text: "我每天都在恐慌、最後只能自己躲起來辦理轉學……為什麼受害的人要離開，加害人卻因為未滿十八歲受少事法保密，還能留在原本的學校？"
      },
      {
        id: "c72_07",
        chapter: "第四幕｜法庭上的荒謬抗辯",
        timePlace: "少年法庭・移送評估開庭",
        image: "assets/anime/anime_c72_s4.jpg",
        bgm: "court",
        camera: "ken-pan-right",
        fx: "law-scale",
        speaker: "awei",
        emotion: "辯解慌張",
        text: "法官，那天我們兩個人都有喝酒……當時我有問她可不可以，她沒有推開我，也沒有大喊不要，我真的以為她是默許了啊！"
      },
      {
        id: "c72_08",
        chapter: "第四幕｜積極同意原則：Only Yes Means Yes",
        timePlace: "台日共同法治變革・核心思辨",
        image: "assets/anime/anime_c72_s4.jpg",
        bgm: "court",
        camera: "ken-zoom-in",
        fx: "law-scale",
        callout: {
          type: "verdict",
          title: "⚖️ 積極同意原則（Only Yes Means Yes）",
          body: "「沒有明確說 Yes，就是 No！」灌酒致人意識不清無力抗拒，屬 3–10 年重罪《刑法》第225條乘機性交罪，日本更已修法為「不同意性交罪」！"
        },
        speaker: "prosecutor",
        emotion: "鏗鏘有力",
        text: "沒有明確說願意，就是不同意！趁人酒醉無法抗拒而侵犯，觸犯最輕三年以上乘機性交重罪。請各位小法官思考：本案該移送刑事追訴，還是裁定安置治療？"
      }
    ]
  },

  /* ========================================================================
     第三節課唯一指定討論 3 案（#12 案號 6-2、#13 案號 6-3、#10 案號 5-2）
     ======================================================================== */
  {
    lesson: 3,
    caseId: "6-2",
    seq: "12",
    shortLabel: "編號 #12｜案號 6-2｜校園 AI 深偽換臉",
    categoryTag: "第6類：兒少性剝削（性剝削 2/5）",
    title: "「只是用AI合成好玩？」校園 Deepfake 深偽換臉同學不雅照風暴",
    subtitle: "沒偷拍也沒碰身體，只是拿公開 IG 照用 AI 合成，就不會犯法嗎？",
    accent: "#06b6d4",
    lawSummary: "《刑法》第319條之4（不實性影像罪）× 《兒少性剝削防制條例》第36、38條（意圖營利最重7年）",
    dilemmaPrompt: "阿哲辯稱「照片都是公開的、圖都是 AI 假的」，但 12 名女同學卻承受一輩子洗不掉的羞辱……AI 時代的數位性暴力該怎麼判？",
    characters: {
      narrator:   { name: "法治說書人", role: "旁白", badge: "🎙️ 旁白", color: "#38bdf8", avatar: "🎙️", voice: "zh-TW-HsiaoChenNeural", rate: "-2%", pitch: "-2Hz" },
      azhe:       { name: "阿哲（16歲・高一）", role: "加害少年", badge: "👦 行為人", color: "#fb923c", avatar: "🧑‍💻", voice: "zh-TW-YunJheNeural", rate: "+4%", pitch: "+3Hz" },
      sister:     { name: "被害女同學（16歲）", role: "被害少女", badge: "💔 被害人", color: "#f472b6", avatar: "👩‍🎓", voice: "zh-TW-HsiaoYuNeural", rate: "+2%", pitch: "+6Hz" },
      brother:    { name: "被害人哥哥（18歲）", role: "被害家屬", badge: "🛡️ 家屬", color: "#34d399", avatar: "🧑", voice: "zh-TW-YunJheNeural", rate: "+3%", pitch: "-2Hz" },
      prosecutor: { name: "檢察官／數位鑑識官", role: "法律視角", badge: "⚖️ 不實性影像罪", color: "#fbbf24", avatar: "⚖️", voice: "zh-TW-HsiaoChenNeural", rate: "-3%", pitch: "-4Hz" }
    },
    scenes: [
      {
        id: "c62_01",
        chapter: "第一幕｜深夜電腦前的 AI 好奇心",
        timePlace: "過去三個月・週末深夜・阿哲房間電腦前",
        image: "assets/anime/anime_c62_s1.jpg",
        bgm: "tense",
        camera: "ken-zoom-in",
        fx: "cyber",
        callout: {
          type: "evidence",
          tone: "cyan",
          title: "💻 案情還原｜免費開源 AI 換臉工具",
          stamp: "數位鑑識",
          visual: "deepfake-flow",
          caption: "從國外論壇下載 Deepfake 模型，將同校女生的 IG 公開照匯入合成——即使不是偷拍，合成不實性影像已踩法律紅線！"
        },
        speaker: "narrator",
        emotion: "科技懸疑",
        text: "十六歲、對電腦程式很有興趣的高一生阿哲，在國外論壇下載了一套免費開源的 AI 深偽換臉軟體。週末深夜，房間裡只剩雙螢幕發出冷冽藍光。"
      },
      {
        id: "c62_02",
        chapter: "第一幕｜拿女同學公開照測試換臉",
        timePlace: "週末深夜・阿哲書桌",
        image: "assets/anime/anime_c62_s1.jpg",
        bgm: "tense",
        camera: "ken-pan-right",
        fx: "cyber",
        callout: {
          type: "evidence",
          tone: "crimson",
          title: "🔞 合成圖包資料夾（馬賽克保護）",
          stamp: "馬賽克遮蔽",
          visual: "mosaic-gallery",
          thumbs: ["1年甲班_01.jpg", "1年乙班_02.jpg", "共12位同學"],
          caption: "阿哲擷取 12 位同校女同學的 IG 生活照與畢冊照，批次生成上百張逼真不雅合成圖並標註班級真名。"
        },
        speaker: "azhe",
        emotion: "好奇得意",
        text: "哇，這套 AI 換臉演算法也太逼真了吧！反正班上女同學的 IG 生活照跟畢冊照片都是公開的，我只是拿來合成測試一下，又沒真的偷拍她們！"
      },
      {
        id: "c62_03",
        chapter: "第二幕｜匿名群組與 300 元點數卡",
        timePlace: "上週一深夜・加密通訊群組 Discord",
        image: "assets/anime/anime_c62_s2.jpg",
        bgm: "tense",
        camera: "ken-zoom-in",
        fx: "cyber",
        callout: {
          type: "phone",
          app: "匿名 Discord 檔案交換群組",
          messages: [
            { who: "匿名網友", text: "你有高中女生自製圖包嗎？貼點數卡 300 元收！" },
            { who: "阿哲", text: "[上傳 12 名女同學 AI 換臉圖包（含班級真名）] 已傳！" },
            { who: "系統警示", text: "🔴 上百張合成檔已被群組瘋狂下載轉傳！", danger: true }
          ],
          mosaicAttachment: {
            label: "🔞 合成圖包已馬賽克遮蔽（NT$300 點數卡交換）",
            sub: "意圖營利散布未成年不實性影像，刑責大幅加重！"
          }
        },
        speaker: "azhe",
        emotion: "貪念衝動",
        text: "群組裡居然有人願意拿稀缺檔案，還有三百元遊戲點數卡當『代工費』跟我換圖包？好吧，我把這十二位女同學的合成圖貼上班級名字上傳，應該沒人會發現！"
      },
      {
        id: "c62_04",
        chapter: "第二幕｜失控的數位性暴力",
        timePlace: "加密群組與校園網路",
        image: "assets/anime/anime_c62_s2.jpg",
        bgm: "drama",
        camera: "ken-pan-left",
        fx: "speedlines",
        callout: {
          type: "evidence",
          tone: "crimson",
          title: "⚠️ 300 元點數卡換來的 7 年重罪風險",
          stamp: "馬賽克遮蔽",
          visual: "mosaic-gallery",
          thumbs: ["群組瘋傳_01", "真名標籤_02", "148次下載"],
          pointCard: { label: "違法代工費・遊戲點數卡", amount: "NT$300" },
          caption: "《刑法》第319-4條「不實性影像罪」×《兒少性剝削條例》第36、38條：意圖營利散布未成年不實性影像最重 7 年！"
        },
        speaker: "narrator",
        emotion: "嚴肅警示",
        text: "按下 Enter 鍵的那一秒，上百張貼著真名與班級代號的合成不雅照在網路上失控流傳。直到其中一名女同學的哥哥在網路上赫然看見妹妹的臉……"
      },
      {
        id: "c62_05",
        chapter: "第三幕｜全校女生的集體恐慌",
        timePlace: "隔日放學・高中校園走廊",
        image: "assets/anime/anime_c62_s3.jpg?v=20261226-v9",
        bgm: "drama",
        camera: "ken-shake",
        fx: "speedlines",
        callout: {
          type: "warning",
          title: "🚨 哥哥發現手機外流照（已馬賽克遮蔽）",
          body: "貼上妹妹真名與班級的 AI 不雅圖已在校園瘋傳！哥哥當場截圖存證並護送妹妹報警，要求警方查扣主嫌硬碟！"
        },
        speaker: "brother",
        emotion: "憤怒保護",
        text: "妹妹別哭，這傢伙居然拿妳的 IG 照片做 AI 換臉還標上真名賣錢！我們現在立刻去報警，一定要讓警方把硬碟全部查扣、還妳跟同學一個公道！"
      },
      {
        id: "c62_06",
        chapter: "第三幕｜洗不掉的標籤與羞辱",
        timePlace: "高中校園走廊",
        image: "assets/anime/anime_c62_s3.jpg?v=20261226-v9",
        bgm: "drama",
        camera: "ken-zoom-out",
        fx: "rain",
        speaker: "sister",
        emotion: "崩潰痛哭",
        text: "不管是不是 AI 合成的，網路上所有人看到的都是我的臉跟名字啊！現在全校女生都被異樣眼光盯著看，再也沒有人敢在社群放任何自拍照了……"
      },
      {
        id: "c62_07",
        chapter: "第四幕｜法庭上的悔恨與抗辯",
        timePlace: "少年法庭・查扣硬碟開庭審理",
        image: "assets/anime/anime_c62_s4.jpg",
        bgm: "court",
        camera: "ken-zoom-in",
        fx: "law-scale",
        callout: {
          type: "evidence",
          tone: "gold",
          title: "💾 警方查扣硬碟鑑識證物",
          stamp: "證物封存",
          visual: "forensic-drive",
          caption: "硬碟內完整留存 AI 模型、原始 IG 截圖、12 位同校女生合成資料夾（已馬賽克封存）與 300 元點數卡收受紀錄。"
        },
        speaker: "azhe",
        emotion: "發抖懊悔",
        text: "法官對不起……那些照片本來就是她們公開在 IG 上的，我也沒有真的偷拍或碰她們身體，全都是 AI 電腦合成的假圖，這樣真的也算兒少性剝削嗎？"
      },
      {
        id: "c62_08",
        chapter: "第四幕｜AI 時代的法治界線",
        timePlace: "少年法庭・本案核心兩難",
        image: "assets/anime/anime_c62_s4.jpg",
        bgm: "court",
        camera: "ken-pan-right",
        fx: "law-scale",
        callout: {
          type: "verdict",
          title: "⚖️ 少年法庭思辨焦點",
          body: "AI 合成不實性影像＋收 300 元點數卡散布，造成 12 名同校少女集體創傷！換你坐上法官席：該採保護管束與性平矯正，還是送感化教育或嚴懲？"
        },
        speaker: "prosecutor",
        emotion: "鏗鏘有力",
        text: "合成他人臉部製作不實性影像，依法就是重罪，對象未滿十八歲更構成兒少性剝削！請全班小法官一起思考：面對 AI 數位性暴力，我們該如何裁定？"
      }
    ]
  },

  {
    lesson: 3,
    caseId: "6-3",
    seq: "13",
    shortLabel: "編號 #13｜案號 6-3｜遊戲點數誘拍共犯",
    categoryTag: "第6類：兒少性剝削（性剝削 3/5）",
    title: "遊戲點數換自拍：從被害者變成誘騙學妹的「兒少性剝削共犯」",
    subtitle: "自己也遭性勒索威脅，卻為了贖回照片把 6 名更年幼學妹推入火坑…",
    accent: "#a855f7",
    lawSummary: "《兒少性剝削防制條例》第36條（引誘製造兒少性影像 3–10年重罪）｜《少事法》第27條移送評估",
    dilemmaPrompt: "小柔既是先前的性勒索被害人，同時又親手誘騙 6 名國中小學妹！面對「受害者轉為加害者」的悲劇，法律該同情還是嚴辦？",
    characters: {
      narrator:  { name: "法治說書人", role: "旁白", badge: "🎙️ 旁白", color: "#38bdf8", avatar: "🎙️", voice: "zh-TW-HsiaoChenNeural", rate: "-2%", pitch: "-2Hz" },
      xiaorou:   { name: "小柔（17歲・高二）", role: "被害兼共犯", badge: "👧 行為人／前被害人", color: "#fb923c", avatar: "👩‍🎓", voice: "zh-TW-HsiaoYuNeural", rate: "+2%", pitch: "+3Hz" },
      junior:    { name: "國一小妹妹（13歲）", role: "年幼被害人", badge: "💔 被害學妹", color: "#f472b6", avatar: "🎮", voice: "zh-TW-HsiaoChenNeural", rate: "+5%", pitch: "+8Hz" },
      mom:       { name: "被害學妹媽媽", role: "被害家屬", badge: "🛡️ 家屬", color: "#34d399", avatar: "👩", voice: "zh-TW-HsiaoChenNeural", rate: "-1%", pitch: "-3Hz" },
      judge:     { name: "少年法庭法官", role: "法律視角", badge: "⚖️ 悲劇兩難", color: "#fbbf24", avatar: "⚖️", voice: "zh-TW-YunJheNeural", rate: "-4%", pitch: "-6Hz" }
    },
    scenes: [
      {
        id: "c63_01",
        chapter: "第一幕｜雨夜裡的性勒索惡夢",
        timePlace: "一年前起・小柔臥室・網路勒索陰影",
        image: "assets/anime/anime_c63_s1.jpg",
        bgm: "tense",
        camera: "ken-zoom-in",
        fx: "rain",
        callout: {
          type: "evidence",
          tone: "purple",
          title: "🔒 案情起點｜假網拍經紀人的性勒索",
          stamp: "馬賽克遮蔽",
          visual: "sextortion-lock",
          caption: "一年前小柔為了賺零用錢誤傳私密照（已馬賽克保護），反遭幕後成年男嫌緊握把柄、揚言外流給導師與父母！"
        },
        speaker: "narrator",
        emotion: "沉重開場",
        text: "十七歲的高二女生小柔，一年前誤信網路上自稱網拍經紀人的陌生男子，為了賺零用錢傳了清涼照，從此落入無止境的性勒索陷阱。"
      },
      {
        id: "c63_02",
        chapter: "第一幕｜被迫成為下線的威脅",
        timePlace: "深夜手機訊息威脅",
        image: "assets/anime/anime_c63_s1.jpg",
        bgm: "tense",
        camera: "ken-pan-right",
        fx: "rain",
        callout: {
          type: "phone",
          app: "幕後成年男嫌・深夜勒索私訊",
          messages: [
            { who: "假經紀人", text: "不聽話我就把妳的照片寄給學校導師跟爸媽！" },
            { who: "假經紀人", text: "去手遊裝親切大姊姊騙學妹拍認證照，我就刪檔還給抽成！", danger: true }
          ],
          mosaicAttachment: {
            label: "🔒 威脅外流檔案（已馬賽克保護）",
            sub: "遇到性勒索請立刻求助師長或撥打 113／110，千萬別妥協成為共犯！"
          }
        },
        speaker: "xiaorou",
        emotion: "恐懼掙扎",
        text: "他握著我的照片，每天威脅要寄給學校導師跟我爸媽……他說只要我假裝大姊姊，去手遊社群幫他騙學妹拍照，就會把我的照片刪掉。我該怎麼辦？"
      },
      {
        id: "c63_03",
        chapter: "第二幕｜手遊語音裡的「大姊姊陷阱」",
        timePlace: "過去半年・手機射擊遊戲語音頻道與 IG 私訊",
        image: "assets/anime/anime_c63_s2.jpg",
        bgm: "tense",
        camera: "ken-pan-left",
        fx: "none",
        callout: {
          type: "phone",
          app: "熱門手遊私訊聊天室",
          messages: [
            { who: "親切大姊姊（小柔）", text: "妹妹妳玩得超好！姊姊免費送妳 500 元點數卡抽限定造型喔✨" },
            { who: "國一小妹妹", text: "真的嗎姊姊！？太謝謝妳了！" },
            { who: "親切大姊姊（小柔）", text: "只要拍幾張可愛的私密照給姊姊確認本人就可以領喔…", danger: true }
          ],
          mosaicAttachment: {
            label: "💳 NT$500 點數卡誘拍陷阱（敏感照馬賽克遮蔽）",
            sub: "利用「都是女生」降低 13 歲學妹戒心！"
          }
        },
        speaker: "xiaorou",
        emotion: "矛盾誘導",
        text: "妹妹，姊姊看妳超想要那個限定造型，我送妳五百元遊戲點數卡跟幫妳升級帳號好不好？只要私訊拍幾張照片給姊姊當作認證就行了，我們都是女生別害羞……"
      },
      {
        id: "c63_04",
        chapter: "第二幕｜單純相信的六名國中小學妹",
        timePlace: "手遊社群・半年內六名學妹受害",
        image: "assets/anime/anime_c63_s2.jpg",
        bgm: "drama",
        camera: "ken-zoom-in",
        fx: "none",
        callout: {
          type: "evidence",
          tone: "crimson",
          title: "🎮 點數卡換自拍｜半年誘騙 6 名學妹",
          stamp: "馬賽克保護",
          visual: "game-card-bait",
          caption: "短短半年內，共有 6 名國小高年級與國中學妹落入 500 元點數卡圈套，拍下私密照後全數遭轉交給幕後主嫌！"
        },
        speaker: "junior",
        emotion: "天真受騙",
        text: "哇，大姊姊人好好喔！都是女生應該沒關係吧？如果拿到五百元點數卡，我就能換到夢寐以求的造型了……"
      },
      {
        id: "c63_05",
        chapter: "第三幕｜媽媽發現手機真相報警",
        timePlace: "某個晚間・被害國一女生家中客廳",
        image: "assets/anime/anime_c63_s3.jpg",
        bgm: "drama",
        camera: "ken-zoom-in",
        fx: "none",
        speaker: "mom",
        emotion: "震驚痛心",
        text: "寶貝別怕，媽媽看過手機紀錄了，這絕對不是妳的錯！那個假裝大姊姊的人居然騙了六個像妳一樣年紀的孩子，媽媽現在立刻帶妳去報警！"
      },
      {
        id: "c63_06",
        chapter: "第三幕｜六個家庭的憤怒控訴",
        timePlace: "警方循線查獲幕後主嫌與下線小柔",
        image: "assets/anime/anime_c63_s3.jpg",
        bgm: "drama",
        camera: "ken-zoom-out",
        fx: "speedlines",
        callout: {
          type: "evidence",
          tone: "crimson",
          title: "🔗 兒少性剝削共犯結構還原",
          stamp: "警方破獲",
          visual: "victim-chain",
          caption: "警方循線逮捕幕後成年主嫌與下線小柔。六名被害學妹的家長怒問：害怕自己曝光，就能把痛苦轉嫁給更年幼的孩子嗎？"
        },
        speaker: "narrator",
        emotion: "沉重轉折",
        text: "警方迅速循線逮捕幕後成年主嫌，也查獲擔任下線的小柔。六名被害女童的家長心碎怒吼：因為自己害怕照片曝光，就能把痛苦轉嫁給更弱小的孩子嗎？"
      },
      {
        id: "c63_07",
        chapter: "第四幕｜法庭上的淚水：我也是受害者",
        timePlace: "少年法庭・移送評估與創傷審理",
        image: "assets/anime/anime_c63_s4.jpg",
        bgm: "court",
        camera: "ken-zoom-in",
        fx: "law-scale",
        speaker: "xiaorou",
        emotion: "痛哭失聲",
        text: "法官，我的照片被那個大人握在手裡，我每天都怕到睡不著覺、怕被全校看到……我本來也是受害者，真的是走投無路才照他的話去騙別人的！"
      },
      {
        id: "c63_08",
        chapter: "第四幕｜受害者轉為加害者的世紀兩難",
        timePlace: "少年法庭・本案核心思辨",
        image: "assets/anime/anime_c63_s4.jpg",
        bgm: "court",
        camera: "ken-pan-right",
        fx: "law-scale",
        callout: {
          type: "verdict",
          title: "⚖️ 少年法庭最沉重的兩難",
          body: "引誘兒少拍性影像屬 3–10 年重罪！小柔自己也曾是性勒索被害人，卻害了 6 名國中小妹妹——應重懲移送刑法，還是安置心理治療？"
        },
        speaker: "judge",
        emotion: "莊嚴提問",
        text: "引誘未滿十八歲兒少拍攝性影像，法定刑度高達三年以上十年以下。一邊是曾遭脅迫的創傷少年，一邊是六個破碎的孩子。各位小法官，你的裁定是？"
      }
    ]
  },

  {
    lesson: 3,
    caseId: "5-2",
    seq: "10",
    shortLabel: "編號 #10｜案號 5-2｜迴轉壽司舔醬油瓶",
    categoryTag: "第5類：妨害名譽及信用",
    title: "迴轉壽司「舔醬油瓶」拍片衝流量：48秒惡作劇換來千萬商譽求償",
    subtitle: "只拍 48 秒想逗朋友笑，為何讓公司蒸發 35 億元、普通家庭面臨破產？",
    accent: "#f59e0b",
    lawSummary: "《刑法》第313、354條 妨害信用／毀損罪 × 《民法》第184、187條 父母連帶千萬商譽賠償",
    dilemmaPrompt: "48 秒的愚蠢惡作劇讓公司市值蒸發 35 億、求償新台幣 1,400 萬元！裕太已退學淚崩道歉，這筆天價求償合理嗎？",
    characters: {
      narrator: { name: "法治說書人", role: "旁白", badge: "🎙️ 旁白", color: "#38bdf8", avatar: "🎙️", voice: "zh-TW-HsiaoChenNeural", rate: "-2%", pitch: "-2Hz" },
      yuta:     { name: "裕太（17歲・高二）", role: "惡作劇少年", badge: "👦 行為人", color: "#fb923c", avatar: "🧑‍🎓", voice: "zh-TW-YunJheNeural", rate: "+5%", pitch: "+5Hz" },
      pal:      { name: "掌鏡同學（17歲）", role: "拍攝同儕", badge: "📱 拍片起哄", color: "#a78bfa", avatar: "🤣", voice: "zh-TW-YunJheNeural", rate: "+7%", pitch: "+9Hz" },
      manager:  { name: "連鎖壽司企業代表", role: "被害業者", badge: "🍣 被害企業", color: "#f43f5e", avatar: "👔", voice: "zh-TW-YunJheNeural", rate: "-2%", pitch: "-5Hz" },
      father:   { name: "裕太父親", role: "法定代理人", badge: "👨‍👦 連帶賠償家長", color: "#94a3b8", avatar: "🙇", voice: "zh-TW-YunJheNeural", rate: "-4%", pitch: "-8Hz" },
      judge:    { name: "法庭法官", role: "法律視角", badge: "⚖️ 民刑責任", color: "#fbbf24", avatar: "⚖️", voice: "zh-TW-HsiaoChenNeural", rate: "-3%", pitch: "-3Hz" }
    },
    scenes: [
      {
        id: "c52_01",
        chapter: "第一幕｜迴轉壽司店裡的 48 秒惡作劇",
        timePlace: "週末晚間・日本岐阜知名連鎖迴轉壽司店",
        image: "assets/anime/anime_c52_s1.jpg",
        bgm: "warm",
        camera: "ken-zoom-in",
        fx: "none",
        speaker: "narrator",
        emotion: "輕快開場",
        text: "週末晚間，十七歲的高二男學生裕太和朋友走進熱鬧的迴轉壽司店。看著轉盤上美味的壽司，為了拍一支搞笑整人短片發到群組炫耀，兩人竟然動了歪腦筋。"
      },
      {
        id: "c52_02",
        chapter: "第一幕｜拿醬油瓶與茶杯拍片起哄",
        timePlace: "迴轉壽司座位區",
        image: "assets/anime/anime_c52_s1.jpg",
        bgm: "warm",
        camera: "ken-pan-right",
        fx: "none",
        speaker: "yuta",
        emotion: "嬉鬧炫耀",
        text: "嘿嘿快幫我錄影！趁店員沒看這邊，我直接舔一口公用醬油瓶、再舔一下乾淨茶杯放回去，還抹一下迴轉帶上的壽司！發限時動態大家一定笑翻！"
      },
      {
        id: "c52_03",
        chapter: "第一幕｜笑著按下的上傳鍵",
        timePlace: "48 秒短影音上傳社群",
        image: "assets/anime/anime_c52_s1.jpg",
        bgm: "tense",
        camera: "ken-zoom-out",
        fx: "speedlines",
        speaker: "pal",
        emotion: "起哄大笑",
        text: "哈哈哈太狂了吧裕太！這段四十八秒影片超有梗，我馬上傳上社群限時動態給大家看！"
      },
      {
        id: "c52_04",
        chapter: "第二幕｜一夜千萬觀看與 35 億市值蒸發",
        timePlace: "隔日全國新聞炸鍋・空無一人的門市",
        image: "assets/anime/anime_c52_s2.jpg",
        bgm: "drama",
        camera: "ken-shake",
        fx: "speedlines",
        callout: {
          type: "ig",
          handle: "🔥 全網炎上速報｜TikTok & X 突破 1,000 萬觀看",
          post: "噁爆！高中生狂舔迴轉壽司公用醬油瓶與茶杯！全國消費者恐慌抵制，門市來客數雪崩式暴跌！",
          stats: "📉 單日股市市值蒸發 160 億日圓（約新台幣 35 億元）"
        },
        speaker: "narrator",
        emotion: "震撼播報",
        text: "沒想到短片遭轉貼到公開社群後，一夜突破千萬次觀看！全國門市瞬間空無一人，母公司單日市值蒸發約新台幣三十五億元，被迫全面更換全日本餐具！"
      },
      {
        id: "c52_05",
        chapter: "第三幕｜一紙千萬求償與破碎的家庭",
        timePlace: "雨夜家中客廳・法院民事起訴狀",
        image: "assets/anime/anime_c52_s3.jpg",
        bgm: "drama",
        camera: "ken-zoom-in",
        fx: "rain",
        callout: {
          type: "warning",
          title: "💸 民事天價求償降臨",
          body: "業者拒絕私下道歉，正式提告求償 6,700 萬日圓（約新台幣 1,400 萬元）！裕太被迫退學、全家遭肉搜不敢出門。"
        },
        speaker: "father",
        emotion: "悲痛無助",
        text: "孩子只是一時愚蠢想逗朋友發笑，現在他已經被迫退學、我們全家每天被肉搜到不敢出門……新台幣一千四百萬，真的不是我們普通家庭一輩子賠得起的啊……"
      },
      {
        id: "c52_06",
        chapter: "第三幕｜遲來的悔恨",
        timePlace: "雨夜家中客廳",
        image: "assets/anime/anime_c52_s3.jpg",
        bgm: "drama",
        camera: "ken-pan-left",
        fx: "rain",
        speaker: "yuta",
        emotion: "崩潰痛哭",
        text: "爸對不起……我真的只是想拍四十八秒搞笑影片而已，根本沒想過會讓公司賠那麼多錢、還害全家背上千萬債務……我好後悔！"
      },
      {
        id: "c52_07",
        chapter: "第四幕｜法庭上的立場交鋒",
        timePlace: "民事與少年法庭・商譽求償交鋒",
        image: "assets/anime/anime_c52_s4.jpg",
        bgm: "court",
        camera: "ken-pan-right",
        fx: "law-scale",
        speaker: "manager",
        emotion: "堅定嚴正",
        text: "法官，這不只是少賣幾盤壽司！他摧毀了數萬名員工多年建立的食安信任，造成數億元實際損失！如果不依法求償，今後網路流量惡作劇模仿犯就會層出不窮！"
      },
      {
        id: "c52_08",
        chapter: "第四幕｜48 秒流量玩笑的真實代價",
        timePlace: "法治思辨・本案核心兩難",
        image: "assets/anime/anime_c52_s4.jpg",
        bgm: "court",
        camera: "ken-zoom-in",
        fx: "law-scale",
        callout: {
          type: "verdict",
          title: "⚖️ 少年法庭思辨焦點",
          body: "依台灣《民法》第187條，未成年侵權父母須「連帶賠償」！一邊是企業數億食安商譽損失，一邊是普通家庭破產危機——你認為該怎麼判與賠？"
        },
        speaker: "judge",
        emotion: "莊嚴提問",
        text: "四十八秒的網路流量惡作劇，背後竟是足以毀掉整個家庭的民刑事重責。企業求償千萬合理嗎？還是應該給少年分期和解的機會？換各位小法官表態！"
      }
    ]
  }
];

function getAnimeCaseById(caseId) {
  return ANIME_CASES_LIST.find((c) => c.caseId === String(caseId)) || ANIME_CASES_LIST[0];
}

function hasAnimeForCase(caseId) {
  return ANIME_CASES_LIST.some((c) => c.caseId === String(caseId));
}

function getAnimeCasesByLesson(lessonNum) {
  return ANIME_CASES_LIST.filter((c) => c.lesson === Number(lessonNum));
}
