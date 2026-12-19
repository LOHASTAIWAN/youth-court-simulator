/* ==========================================================================
   第二節課唯一指定討論 3 案 — 虛擬日版風格動畫劇場劇本與角色設定 (anime-data.js)
   - 編號 #11｜案號 6-1｜第6類：兒少性剝削（性剝削 1/5）
   - 編號 #09｜案號 5-1｜第5類：妨害名譽及信用
   - 編號 #15｜案號 7-2｜第7類：性暴力與妨害性自主（性暴力 5/5）
   - 每個角色均配對專屬台灣國語神經網路真人語音 MP3（assets/audio/）與場景 BGM
   ========================================================================== */

const ANIME_CASES_LIST = [
  {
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
  }
];

function getAnimeCaseById(caseId) {
  return ANIME_CASES_LIST.find((c) => c.caseId === String(caseId)) || ANIME_CASES_LIST[0];
}

function hasAnimeForCase(caseId) {
  return ANIME_CASES_LIST.some((c) => c.caseId === String(caseId));
}
