/* ==========================================================================
   學生身分報到認證模組（匯入 301–312 學生基本資料，採 SHA-256 雜湊驗證保護個資）
   ========================================================================== */

const STUDENT_AUTH_SALT = "CYHS-YOUTH-COURT-1151013::";
const STUDENT_SESSION_KEY = "youth_court_verified_student_v1";

const CLASS_OPTIONS = [
  { code: "301", label: "九年一班" },
  { code: "302", label: "九年二班" },
  { code: "303", label: "九年三班" },
  { code: "304", label: "九年四班" },
  { code: "305", label: "九年五班" },
  { code: "306", label: "九年六班" },
  { code: "307", label: "九年七班" },
  { code: "308", label: "九年八班" },
  { code: "309", label: "九年九班" },
  { code: "310", label: "九年十班" },
  { code: "311", label: "九年十一班" },
  { code: "312", label: "九年十二班" }
];

const CLASS_CODE_TO_LABEL = Object.fromEntries(CLASS_OPTIONS.map((c) => [c.code, c.label]));
const CLASS_LABEL_TO_CODE = Object.fromEntries(CLASS_OPTIONS.map((c) => [c.label, c.code]));

// 319 名 301–312 學生雜湊驗證表（不存放明文姓名與學號，保障未成年學生個資安全）
const STUDENT_HASH_MAP = {"1501c1862872d651ae201472":"男","ca24e22204f3e0683dd0df95":"男","c4e3529679460d9d32baab3e":"男","7a1d7bc88ee93b5818b94681":"男","9ac1bb24129b99a1b199e21e":"男","dd994f82255939fef3c89293":"男","2dcccbe00875ee20b649b573":"男","9483de45f3b107d64304f455":"男","a85b18a47e5362fcdca9e456":"男","24b7328f404c6b8d84211a0e":"男","b89f90756d236d4de9a65319":"男","c918a95357b38ef0a8c1e105":"男","35de8760c70b525d8b4356e4":"男","6b1a6111ee97c35c3f922d06":"女","d12ef04fc4256030ab474010":"女","aa06d44e91331ea9840802fb":"女","573ef7bf15917ef4303a0563":"女","6e7bd7485cc89fce7f284c03":"女","1a5a4916c9ad4227addfe5e0":"女","3b18f8cd40ddbf11dcda262e":"女","5382c8c33482cf3fac909fee":"女","4856d86ce9806bd874d9f267":"女","45cc32fad26567de6b25628c":"女","c07779b8443f73fac7a23566":"女","d6b0c156fa5e080222fd5a73":"女","19ed49e3f786e650cb3f9a27":"女","27a4d205b50a9e9b6ef8274b":"女","67b2299bf25b33c293396e19":"女","9c0824e4e302c20cc9a9bfba":"男","0bbc6e167e924c4103ae36bc":"男","463523489d81b6f23178be36":"男","597ded572fd3d0a0a7213838":"男","eb174b524433925c1378a0e8":"男","b74c5d0fdbcc405e4b075fba":"男","42e1857517a74a34fdeed4c6":"男","381c93bd671de71c533ba127":"男","e39c1d35f1876a8d96029a68":"男","9d1aea3dd016e80ed8857812":"男","72814e2b7d28b3be19785a16":"男","1e53b4374d6cf7883b22e8da":"男","cdd0aecf51f02b3f0c65a306":"男","5c66ee894078fb088bf3313c":"男","bd5872ad00669de5070f99ae":"男","50bdd6e934416e82699abe8b":"女","f6d3f9a73bea29a6fc184a2b":"女","5f82310afa3672ece2ea4ef7":"女","49fafd40c65a917fbcfbb5d4":"女","59a4567e28ac2ca5dd860ccd":"女","b54fa0374f2f6b44461c9ff6":"女","cbd685bac0a4032bb7691c68":"女","25a560eab53abd6e77e255e7":"女","46e61f45e88047f2ceeb2e5f":"女","d500ce8d397ee873c33add6c":"女","33e952a532f73b2703066c9c":"女","12c01138ae9a1b9bf5fdf95f":"女","e353bc2c8d17a46567b9a0d7":"女","c51769baddb5162c6fb4ee4c":"男","c523998bfef6d7c17c915111":"男","4fcce5dbaa2640113a6afe48":"男","8b98775c149d35c69267ea39":"男","78ff1c8c9173d9efeff3b6ef":"男","f6d3c646b646d29abcbd0079":"男","622b689f1acf6732105240d7":"男","06b42ce8289a3d1640dd3b8f":"男","7d3bf9be854568831238ee5e":"男","01d94340a17b3cecf93d7e5b":"男","c7fd00b1e6612302576344f4":"男","71538a40d0c2a86fbc916630":"男","5f6e1de2850e1bece3673363":"男","1ad7aaf3653fd47153bd3030":"男","fe71b55fb1d55b428a68a978":"男","542031f51bbbc72eba7bf373":"男","bc489192d27e4201216ef518":"女","96d31d4880a08736cf983f55":"女","8394531919c10cff8f48961f":"女","637eb33f5e1ae28f01c83d20":"女","c89859c4913bf0d1bd20766f":"女","3636a0d1d6634fae94db19bb":"女","c6386e822fb09fe234df0c7b":"女","81667533d37f2db6cae180dc":"女","6e8c4d1b62f46347a0762b51":"女","0781967d3f5e124f5aae6f84":"女","76a945f3bafaee139c0330d0":"男","75da934d8dc677aafb901ba4":"男","8cef80198558c85b05e825e6":"男","074ca5d4f30ac0c61188a4b6":"男","f78e4b63d1470fbfbc63947f":"男","b4b29128621e0cea5a444084":"男","fcede8950e2ac8cfea997c0d":"男","1edea7cc98a86d9e766e1912":"男","dc234744ac3f488b28be9ae5":"男","5ed870da0b7ef10ae56d229f":"男","ab77150459b86f988c827b55":"男","d76530856a10894d0a83128e":"男","ef4322aff40c13c362efd21d":"男","78a47ce84b242c1d8d6f2862":"男","027cbd443c7faf02f4a2b7a6":"男","e84672f580cb9170693b039d":"女","b8f14ccd87fde59993e34c1e":"女","0c5feb3e034ff1c6f92924b2":"女","fc44cc94daf061632c71a7ec":"女","db55ad2f7677086ebb50ed04":"女","54adce7adf5fad7471d2ff40":"女","fbe43d384497fdb6d6e33ac3":"女","24df464ebe057710533f5dbd":"女","36748f2c500946ea6cfc9c27":"女","3957091c52da702dd65ad8e5":"女","97d59e17ca4c80cf149479d8":"女","1a1a722f3b37a9f5685e3226":"女","7364b3df82d023b953e743ae":"女","c114f9342670d03f32a65bf4":"男","cd4bcdfd2ea13373514e8fde":"男","5bbdf59d6e58cb46d736ef4a":"男","3effad7714553ad04525f968":"男","04c7f02c4e631e1536100b9a":"男","cf45f5068a35e311af4d7f0a":"男","fd5e0d02faa767ea78392b01":"男","ebdf49f787b0eaed90ae4afe":"男","6f3d55370a8f6c0eb2bb858d":"男","d7571c3f688f66fc01da7561":"男","73283a50045b71d313262e06":"男","74fff02122f3123de5703d6c":"男","8f280410bfe7b6c9c8df1880":"男","366518b30bbc793ee161a87b":"男","870af67dec50832f0f8da6fe":"男","dd60f577d255bf1f2be5f79f":"男","0a43d3073a480670c6f3a4d0":"女","c90d1030a5a303ec7c2c16ae":"女","1063026e95e2a89d29b4fee0":"女","ce4b246707b2ce74a029e467":"女","fe5d416f27beb963e3867cb5":"女","eed71f91c33c67d6048d12f9":"女","3b5635dd773cdbce5cfe085b":"女","9a672f9c8b0ada942f78c1ef":"女","01d1613d530180113833e1a1":"女","11fe1cf87d5eb6ecf78e1eab":"女","fe618d6fce170fb3111d83de":"女","0125072ceee466db930faa4c":"女","fe66805f3a4f3ccba608006a":"男","dc70791c9718c51c6c4704e2":"男","e3d288870106b5a5b392bef6":"男","4d1cdd2cb98d0d76ea5ebc9b":"男","3f7aaf3901f3ddb780befe64":"男","40430649c24dd5b965dddeea":"男","23e7ffa9d8cd39046dd531e5":"男","67cc6a94115c9daa28fc6943":"男","3d69d3ee5669659397c4aadd":"男","882eef8e4f2e5c9d1bff3168":"男","7b021243fb899f0f9b1acc5a":"男","78dcecdba980ed6e01014c56":"男","c7dc064e499b7cd99ab03b1e":"男","f939917054d75b09a3633e04":"男","b7d12b701be454d48435ff89":"男","148839d828f1ee9070be8c6a":"女","d71d03a834b4dceda7b83241":"女","b72f0081d183a2b03692a966":"女","88dffbc626a370d0259de48d":"女","35cd730d7ea3de8650e9e9c4":"女","f431a0ac66e01a3b4c4cd860":"女","50dcc4b4009ee5ac5a6fe197":"女","477d062819c1c057011115f8":"女","8a34af8a69ef831f493593c2":"女","8cc703070fe4a6f606252339":"女","7d4018d68140db1382d05066":"女","64a33e95d0f46fd0460d38c7":"女","2700c3349935ea2f5e44793e":"女","8f9f95507bb10b9ce6a20523":"男","b42dbc8833c63e1b4a8717fa":"男","553640f7cb3a5b73c1c08230":"男","6cb2f325ea6b2ad1b2badbc7":"男","08d6f74390e3cf08910cde4c":"男","ab39ce73556f17e477623a62":"男","3944cc8e0065010c88bd10f4":"男","07c46a18e64d2c7f7db2e2cd":"男","277250ef7187e4eee2741ea7":"男","bddbc65aa5822210ac6ee90e":"男","903c5f45f8d5181edb49e445":"男","91da4e5b03ee0f4bc499b62f":"男","75176852bde1c96c4e420c3e":"男","73aa0fe6e33f8b8b0dabb6de":"男","c37965f246f80e282c30963e":"男","f92d31b9e95f267824b1874d":"男","370f9cbbaad960e598848114":"女","1f7fb47d6e5e10e7f8c737a6":"女","55f260ed5e5a0ee008783063":"女","6408493e3d48f5fda6a96dd2":"女","c5095afdd49ba50df403564e":"女","202d759b186e399930b7b516":"女","fbc9ccd96b62770c16f71500":"女","9be3ce6c11e7e7175a573295":"女","5985ee9456fa643462d9bc1e":"女","18e7ba54e8dded150a6fe731":"女","90de2d6f10e85cd874c0cd89":"女","bf161eafab792d60621d7eee":"女","ba6400fb93f506408eb92c30":"女","5fd5f5e0132b899ad9e76c11":"男","5f40c53a321a9bc0d7e55b40":"男","6d7fd45d200ceca4891a6ed5":"男","501f7e689383fd7c8ecb374c":"男","6a2f2ec63497f08f24252f22":"男","7797480c350cdb5cb1c3014a":"男","174a4397998bb1adf0e7b454":"男","96b1328128509e490466b047":"男","9aff7f21310823dbaeb75681":"男","89105c6ba3ad6a62396358cd":"男","2be7720ad8c747a3f96047e4":"男","a151c78e6740a098909909a3":"男","abd5fcb5779ce407cc1f7bc8":"男","80ddcb81d3f51f4f553e7875":"男","275756b66d96a8eac8f9ea3a":"男","70dea7b3f75fe18d46f7671f":"男","72ed193bf753d2fe193d0009":"男","d444451d908e47692f0375bb":"女","26eda4457f63717ea56b042d":"女","df0b5770a0ab542021e0eeeb":"女","affdf8b480e8b34f797c693b":"女","ceca4f41c4fa215d39a080b3":"女","6a4419d76bf1256282bd16b4":"女","39639b9a30f752ff58705b88":"女","8febccfdfe319e153321457a":"女","64ea2a3426ffc7132fa02bba":"女","45235630230d11533a9e3cb5":"女","450f45e70cbbfeaeb857cf92":"女","3fb68ec69f472514abd70d25":"男","4a77b6a41c2216e989376ffb":"男","de1b87c64ed6c2e9d9d880f0":"男","28242575a34b76eef3dc0e8c":"男","13b9c7f1f9f9af00e388b4b6":"男","66c423e616348447bb87f5db":"男","409b7f796c90c563d6df74fb":"男","8d45c6b3d6e50e776f4f1c73":"男","8cf4127a09ea75723eda191b":"男","6b6c8388c9fe6317ae6a0500":"男","cce339bca94582e4223a88c3":"男","dd29a7dbc1d7bfcb0222c60c":"男","22d1546a53c65e874e335757":"男","2027a0c40dda23a84fd746dd":"男","8be0a435f31daa7ec2c3d7b1":"男","7c87f54d87beff3817152b82":"男","d5a3d5aecc21cf4553f14da9":"男","a3aca78e586538a977de0991":"女","bd6e06073c19d496da85821d":"女","871330861a7b4d40833929c3":"女","ce9fb4a673af474b184e29bb":"女","a491cc34ab21ddc945df56a7":"女","0286773c49ee3e6c6cf065df":"女","fbbcb2b8894c7673546623d5":"女","e79349a5b177d6d740adf6fd":"女","62e768d88b4b6cb0cfe13279":"女","d360a2146a63ba80bbab42f7":"女","2466ee48a7b52da7f0fac628":"女","1084302b1bf1041ba465c3d5":"男","de883399d65203201bd5ccc6":"男","d09613715ef76ba772802ad2":"男","e1488c78e21660d85af961b2":"男","474310059f9c516dd633ac46":"男","24c5852b5cf0908b9e7b0ace":"男","12944e6421f146a02390c192":"男","9d12776a9c3379a699e0e224":"男","e62b3c19915700c1ab2d39eb":"男","5a63a6453bcfe484c5dae3f8":"男","7eee2c04c1258f9a1f0419d2":"男","b43f75104a212c111d0a355c":"男","2c26cad481808f5a273516db":"男","91b8fc051ca09b9ee75443d9":"男","3e62621b3cde8e64fbde23eb":"男","9b5ab0b96b330c7bf933cabf":"女","c484cdd78f65e53715a82ec3":"女","900ffefe15ed45b69952b31f":"女","bad1ba5d83fc8faff281deca":"女","7e6cfe1d97723020df45c669":"女","feaec228ea4aba2ab21899b3":"女","2c360a5d89c3ef0dbe9c66cb":"女","e327ce96d0b2595d94ad8e4c":"女","2a7e995b577a4f22d58a440b":"女","df16aa322418b32be956e7d5":"女","99fdfe4df6a0eb602adcd6c1":"女","8e884bc101699f9c4120f7b5":"女","5b943f084e2c2a54e269b695":"女","44625209322cfb845d976526":"男","4c480bb94cac261a87e4faca":"男","d1cc1a59ea7b0c1f10f8ca00":"男","3a599e3dcc261b133474e3d5":"男","ad527b7ae4c226e4cb8741c9":"男","ab52d2308eff35fb66d6f69e":"男","70ef428a4c8e0e4cc82b392a":"男","650ba6c42c9fd984aa1f5650":"女","103dd0e255d0a67739d0bb22":"女","d509b42dfd50787ce50a853f":"女","45598b92cc5091bea874b70d":"女","367daec7915ed994c1c5aae2":"女","b5b9ceb26110d18cac1a96fb":"女","cfdc67eff9a6ce1623ab883d":"女","9f95233acff2ca3ef904f1f8":"女","72e25a67c3107d03c5b2ba6c":"男","6fe7bc62f5e8de05ced9c453":"男","48db0cb2dbe76c4849510f60":"男","432825949cb6d65a1544b50e":"女","01d173f161ac270f81f6f821":"女","66e64d2b2c4a948f5127c445":"女","87a08d856534e608b8bc0000":"女","7d1882992a9231f1e2964843":"女","f111662f5eb34992a5d14833":"女","3deb468c5e7c49bad2275c2c":"女","13640bffd59aa7ea8d82c673":"女","531d853e3b0ad3e7288d98ad":"女","a3d235899ed2921c88dac65e":"女","b0d1f536beec5ca7175f254c":"女","30c9267573771b5ff128cff9":"女","d33875b064a0e991c1c1b0dd":"女","ca1007051ad53f046783dff0":"女","e297b0eba4ede594d45ba2c2":"女","e965b14aca02c59d625a4ce5":"女","c86af50e01f4db2a216d4ad0":"女","3140650ace88b2bb4a006fc5":"女","346e1b13f92eed5cc678aa4f":"女","7d71b9aac950c13561850068":"女","062d922d98e53e271e5284d2":"女","306beee2c040ef2377c101a2":"女"};

// Pure-JS synchronous SHA-256 (works reliably on HTTPS, localhost, and file://)
function sha256Hex(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }
  const utf8 = unescape(encodeURIComponent(ascii));
  const maxWord = Math.pow(2, 32);
  let result = "";
  const words = [];
  const bitLength = utf8.length * 8;
  let hash = sha256Hex.h || [];
  let k = sha256Hex.k || [];
  let primeCounter = k.length;
  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  sha256Hex.h = hash;
  sha256Hex.k = k;
  hash = hash.slice(0, 8);

  let str = utf8 + "\x80";
  while ((str.length % 64) - 56) str += "\x00";
  for (let i = 0; i < str.length; i++) {
    const j = str.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (bitLength / maxWord) | 0;
  words[words.length] = bitLength;

  for (let j = 0; j < words.length;) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const a = hash[0], e = hash[4];
      const temp1 = hash[7]
        + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
        + ((e & hash[5]) ^ (~e & hash[6]))
        + k[i]
        + (w[i] = i < 16 ? w[i] : (
          w[i - 16]
          + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
          + w[i - 7]
          + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
        ) | 0);
      const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
        + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

function normalizeClassLabel(input) {
  const clean = String(input || "").trim();
  if (CLASS_CODE_TO_LABEL[clean]) return CLASS_CODE_TO_LABEL[clean];
  if (CLASS_LABEL_TO_CODE[clean]) return clean;
  return clean;
}

function verifyStudentCredentials(classInput, seatInput, studentIdInput, nameInput) {
  const clsLabel = normalizeClassLabel(classInput);
  const clsCode = CLASS_LABEL_TO_CODE[clsLabel] || clsLabel;
  const seatNum = String(parseInt(String(seatInput || "").trim(), 10));
  const sid = String(studentIdInput || "").trim();
  const name = String(nameInput || "").trim();

  if (!clsLabel || !seatNum || seatNum === "NaN" || !sid || !name) {
    return { ok: false, error: "請完整填寫班級、座號、學號與姓名四項資料。" };
  }

  const key = `${STUDENT_AUTH_SALT}${clsLabel}|${seatNum}|${sid}|${name}`;
  const digest = sha256Hex(key).slice(0, 24);
  const gender = STUDENT_HASH_MAP[digest];

  if (!gender) {
    return {
      ok: false,
      error: "查無符合的學生基本資料，請再次核對班級、座號、學號與姓名是否輸入正確（無多餘空白）。"
    };
  }

  const student = {
    classLabel: clsLabel,
    classCode: clsCode,
    seat: seatNum,
    studentId: sid,
    name: name,
    gender: gender,
    group: gender === "男" ? "男生組" : "女生組",
    isTeacher: false,
    loginAt: new Date().toISOString()
  };
  return { ok: true, student };
}

function getCurrentStudent() {
  try {
    const raw = localStorage.getItem(STUDENT_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function setCurrentStudent(student) {
  localStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify(student));
}

const TABLET_SESSION_KEY = "youth_court_tablet_session_v1";

function clearPreviousTabletData() {
  // 清空前一位平板使用者的登入資料、個人投票、合議庭草稿與社群發言紀錄
  // （保留老師的課程設定 youth_court_course_config_v1 與顯示主題設定）
  const keysToClear = [
    STUDENT_SESSION_KEY,
    "cyhs_teacher_sso_v1",
    "youth_court_jury_votes_2026",
    "youth_court_verdicts_v2",
    "age18_poll_votes_v1",
    "bu_poll_votes_v1",
    "bu_threads_posts_v1",
    "bu_line_msgs_v1",
    "social_full_payload_v1"
  ];
  keysToClear.forEach((k) => {
    try { localStorage.removeItem(k); } catch (_) {}
  });
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && (k.startsWith("youth_court_social_v1_") || k.startsWith("age18_social_v1_") || k.startsWith("bu_social_full_v1_"))) {
        localStorage.removeItem(k);
      }
    }
  } catch (_) {}
}

function getUserSyncKey(user) {
  if (!user) return "";
  if (user.isTeacher) return "TEACHER";
  const raw = `S_${user.classCode || "000"}_${user.seat || "0"}_${user.studentId || user.name || "anon"}`;
  return raw.replace(/[.#$\[\]\/\s]+/g, "_").replace(/[^a-zA-Z0-9_\u4e00-\u9fff-]/g, "_").slice(0, 100);
}

function logoutStudent() {
  logoutAndClearMyRecords(false);
}

function logoutAndClearMyRecords(askConfirm = true) {
  if (askConfirm && !confirm("確定要登出並清除這台平板上您的登入與互動紀錄嗎？")) return;
  const prevUser = getEffectiveUser();
  if (prevUser && window.YouthCourtSync && typeof window.YouthCourtSync.clearPresence === "function") {
    window.YouthCourtSync.clearPresence(prevUser);
  }
  clearPreviousTabletData();
  if (window.CYHS_TEACHER_AUTH) window.CYHS_TEACHER_AUTH.logout();
  try { sessionStorage.removeItem(TABLET_SESSION_KEY); } catch (_) {}
  // 重置登入表單欄位避免殘留前人文字
  ["authClass", "authSeat", "authStudentId", "authName", "teacherPassInput"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  renderStudentPill();
  openStudentGate(true);
  if (typeof onStudentAuthChanged === "function") onStudentAuthChanged(null);
  if (typeof showToast === "function") showToast("已登出並清除本機所有個人紀錄，可交由下一位同學使用！");
}

const TEACHER_PASS_HASH = "4cfd9d60e534cc2e69b0c245"; // Fallback hash if offline

function isTeacherUser() {
  if (window.CYHS_TEACHER_AUTH && window.CYHS_TEACHER_AUTH.isLoggedIn()) return true;
  const s = getCurrentStudent();
  return Boolean(s && s.isTeacher);
}

function getEffectiveUser() {
  const s = getCurrentStudent();
  if (s) return s;
  if (window.CYHS_TEACHER_AUTH && window.CYHS_TEACHER_AUTH.isLoggedIn()) {
    return {
      classLabel: "教師演示",
      classCode: "師",
      seat: "0",
      studentId: "TEACHER",
      name: "指導老師",
      gender: "師",
      group: "男生組",
      isTeacher: true
    };
  }
  return null;
}

function requireVerifiedUser(actionName = "參與投票或討論") {
  const s = getEffectiveUser();
  if (!s) {
    openStudentGate(true);
    if (typeof showToast === "function") {
      showToast(`請先完成學生實名報到驗證，才能${actionName}！`);
    }
    return null;
  }
  return s;
}

function toggleTeacherPassBox() {
  const box = document.getElementById("teacherPassBox");
  if (!box) return;
  const show = box.style.display !== "block";
  box.style.display = show ? "block" : "none";
  if (show) {
    const inp = document.getElementById("teacherPassInput");
    if (inp) inp.focus();
  }
}

function verifyTeacherPasscode() {
  const inp = document.getElementById("teacherPassInput");
  const errEl = document.getElementById("authErrorMsg");
  const raw = String(inp ? inp.value : "").trim();
  if (!raw) {
    errEl.textContent = "請輸入教師模式密碼。";
    errEl.style.display = "block";
    return;
  }
  const ok = window.CYHS_TEACHER_AUTH
    ? window.CYHS_TEACHER_AUTH.login(raw)
    : (sha256Hex(`CYHS-TEACHER-PASS::${raw}`).slice(0, 24) === TEACHER_PASS_HASH);

  if (!ok) {
    errEl.textContent = "教師密碼錯誤！學生請由上方輸入個人班級、座號、學號與姓名報到。";
    errEl.style.display = "block";
    return;
  }
  errEl.style.display = "none";
  const teacher = {
    classLabel: "教師演示",
    classCode: "師",
    seat: "0",
    studentId: "TEACHER",
    name: "指導老師",
    gender: "師",
    group: "男生組",
    isTeacher: true,
    loginAt: new Date().toISOString(),
    lastActiveAt: Date.now()
  };
  setCurrentStudent(teacher);
  closeStudentGate();
  renderStudentPill();
  if (window.YouthCourtSync && typeof window.YouthCourtSync.startPresenceHeartbeat === "function") {
    window.YouthCourtSync.startPresenceHeartbeat();
  }
  if (typeof onStudentAuthChanged === "function") onStudentAuthChanged(teacher);
  if (typeof showToast === "function") showToast("教師密碼驗證通過！已開啟全站教師管理與投影模式（SSO）");
}

function renderStudentPill() {
  const pill = document.getElementById("studentStatusPill");
  if (!pill) return;
  const s = getCurrentStudent();
  if (!s) {
    pill.innerHTML = `<button class="btn btn-sm btn-primary" onclick="openStudentGate(true)">學生報到登入</button>`;
    return;
  }
  const badge = s.isTeacher
    ? `<span class="student-chip-tag tag-teacher">🔐 教師模式</span>`
    : `<span class="student-chip-tag ${s.gender === "男" ? "tag-boy" : "tag-girl"}">${s.group}</span>`;
  const info = s.isTeacher ? "指導老師" : `${s.classCode} ${s.seat}號 ${s.name}`;
  pill.innerHTML = `
    <div class="student-status-chip">
      ${badge}
      <span class="student-chip-name">${info}</span>
      <button class="btn-link-sm" onclick="logoutStudent()" title="切換其他學生或登出">切換</button>
    </div>
  `;
}

function ensureStudentGateDOM() {
  if (document.getElementById("studentAuthGate")) return;
  const div = document.createElement("div");
  div.id = "studentAuthGate";
  div.className = "auth-gate-backdrop";
  div.innerHTML = `
    <div class="auth-gate-card" role="dialog" aria-modal="true" aria-labelledby="authGateTitle">
      <div class="auth-gate-head">
        <div class="auth-gate-kicker">長億高中國中部｜法庭模擬審判報到系統</div>
        <h2 id="authGateTitle">請輸入個人學生基本資料驗證身分</h2>
        <p>已匯入 301–312 班學生名單（319人）。<strong>必須驗證通過才能投票及加入 Threads 討論</strong>；系統將自動配對「男生組／女生組」。</p>
      </div>
      <form id="studentAuthForm" class="auth-form" onsubmit="handleStudentAuthSubmit(event)">
        <div class="auth-grid">
          <div class="auth-field">
            <label for="authClass">班級</label>
            <select id="authClass" required>
              <option value="">請選擇班級</option>
              ${CLASS_OPTIONS.map((c) => `<option value="${c.label}">${c.label}（${c.code}）</option>`).join("")}
            </select>
          </div>
          <div class="auth-field">
            <label for="authSeat">座號</label>
            <input type="number" id="authSeat" min="1" max="50" placeholder="例如：1" required />
          </div>
          <div class="auth-field">
            <label for="authStudentId">學號</label>
            <input type="text" id="authStudentId" placeholder="例如：1130001" autocomplete="off" required />
          </div>
          <div class="auth-field">
            <label for="authName">姓名</label>
            <input type="text" id="authName" placeholder="請輸入真實姓名" autocomplete="off" required />
          </div>
        </div>
        <div id="authErrorMsg" class="auth-error" role="alert"></div>
        <div class="auth-actions">
          <button type="submit" class="btn btn-primary auth-submit-btn">確認報到，進入法庭</button>
          <button type="button" class="btn" onclick="toggleTeacherPassBox()">🔐 教師模式</button>
        </div>
        <div id="teacherPassBox" style="display:none;background:var(--bg-subtle);border:1px solid var(--border-strong);border-radius:10px;padding:12px;margin-bottom:12px;">
          <label for="teacherPassInput" style="display:block;font-size:0.8rem;font-weight:700;margin-bottom:6px;color:var(--brass);">教師投影與管理入口（需輸入教師密碼）：</label>
          <div style="display:flex;gap:8px;">
            <input type="password" id="teacherPassInput" class="composer-input" placeholder="請輸入教師密碼" onkeydown="if(event.key==='Enter'){event.preventDefault();verifyTeacherPasscode();}" />
            <button type="button" class="btn btn-primary" onclick="verifyTeacherPasscode()">解鎖進入</button>
          </div>
        </div>
        <div class="auth-privacy-note">
          隱私與防冒用機制：學生名單與教師密碼皆採 SHA-256 單向雜湊驗證，原始碼不含明文個資；未通過驗證者無法投票或發言。
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(div);
}

function openStudentGate(force = false) {
  ensureStudentGateDOM();
  const gate = document.getElementById("studentAuthGate");
  if (force || !getCurrentStudent()) {
    gate.classList.add("open");
    document.body.classList.add("gate-locked");
  }
}

function closeStudentGate() {
  const gate = document.getElementById("studentAuthGate");
  if (gate) gate.classList.remove("open");
  document.body.classList.remove("gate-locked");
}

function handleStudentAuthSubmit(e) {
  e.preventDefault();
  const cls = document.getElementById("authClass").value;
  const seat = document.getElementById("authSeat").value;
  const sid = document.getElementById("authStudentId").value;
  const name = document.getElementById("authName").value;
  const errEl = document.getElementById("authErrorMsg");

  const res = verifyStudentCredentials(cls, seat, sid, name);
  if (!res.ok) {
    errEl.textContent = res.error;
    errEl.style.display = "block";
    return;
  }
  errEl.style.display = "none";
  res.student.lastActiveAt = Date.now();
  try { sessionStorage.setItem(TABLET_SESSION_KEY, "1"); } catch (_) {}
  setCurrentStudent(res.student);
  closeStudentGate();
  renderStudentPill();
  if (window.YouthCourtSync && typeof window.YouthCourtSync.startPresenceHeartbeat === "function") {
    window.YouthCourtSync.startPresenceHeartbeat();
  }
  if (typeof onStudentAuthChanged === "function") onStudentAuthChanged(res.student);
  if (typeof showToast === "function") {
    showToast(`報到成功！歡迎 ${res.student.classLabel} ${res.student.seat}號 ${res.student.name}（${res.student.group}）`);
  }
}

const ACTIVE_SESSION_TTL_MS = 50 * 60 * 1000; // 50 分鐘（一節課內開新分頁／切換網頁免重複登入）

function initStudentAuthGate() {
  const existing = getCurrentStudent();
  const lastTs = existing ? (existing.lastActiveAt || Date.parse(existing.loginAt || 0) || 0) : 0;
  const isFreshActiveLogin = Boolean(existing && (Date.now() - lastTs) < ACTIVE_SESSION_TTL_MS);
  const isTeacherSSO = Boolean(window.CYHS_TEACHER_AUTH && window.CYHS_TEACHER_AUTH.isLoggedIn());

  if (isFreshActiveLogin) {
    // 已登入學生於本節課內開啟新分頁（如白板投票、全版討論區、分頁切換）→ 延續登入狀態免再登入！
    existing.lastActiveAt = Date.now();
    setCurrentStudent(existing);
    try { sessionStorage.setItem(TABLET_SESSION_KEY, "1"); } catch (_) {}
  } else if (isTeacherSSO) {
    // 教師跨站 SSO 已登入 → 直接延續教師身分
    setCurrentStudent({
      classLabel: "教師演示",
      classCode: "師",
      seat: "0",
      studentId: "TEACHER",
      name: "指導老師",
      gender: "師",
      group: "男生組",
      isTeacher: true,
      loginAt: new Date().toISOString(),
      lastActiveAt: Date.now()
    });
    try { sessionStorage.setItem(TABLET_SESSION_KEY, "1"); } catch (_) {}
  } else {
    // 無有效登入或已超過一節課（50分鐘）→ 視為公用平板新使用者，自動清空前人留存資料
    clearPreviousTabletData();
    try { sessionStorage.setItem(TABLET_SESSION_KEY, "1"); } catch (_) {}
  }

  ensureStudentGateDOM();
  const s = getCurrentStudent();
  renderStudentPill();
  syncNavCourseVisibility();
  if (!s) {
    openStudentGate(true);
  } else {
    closeStudentGate();
    if (window.YouthCourtSync && typeof window.YouthCourtSync.startPresenceHeartbeat === "function") {
      window.YouthCourtSync.startPresenceHeartbeat();
    }
  }
}

/* ==========================================================================
   預設學生只看到「三節課」內容：未開放自由瀏覽時，隱藏其他延伸主題分頁
   ========================================================================== */
function isCourseFreeBrowseUnlocked() {
  if (isTeacherUser()) return true;
  try {
    const raw = localStorage.getItem("youth_court_course_config_v1");
    if (raw) {
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.freeBrowseAllowed);
    }
  } catch (_) {}
  return false;
}

function syncNavCourseVisibility() {
  const unlocked = isCourseFreeBrowseUnlocked();
  document.querySelectorAll(".nav-tabs .nav-tab").forEach((tab) => {
    const href = tab.getAttribute("href") || "";
    if (href === "index.html") {
      tab.style.display = "";
    } else {
      tab.style.display = unlocked ? "" : "none";
    }
  });
  document.querySelectorAll('.toolbar a[href="age-law-guide.html"]').forEach((el) => {
    el.style.display = unlocked ? "" : "none";
  });
}

const _origRenderStudentPill = renderStudentPill;
renderStudentPill = function () {
  _origRenderStudentPill();
  syncNavCourseVisibility();
};

/* ==========================================================================
   教師專用匯出工具：Google Docs (.doc) & Google Sheets (.csv / TSV)
   ========================================================================== */
function cyhsDownloadBlob(filename, content, mimeType) {
  const blob = new Blob(["\ufeff", content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function cyhsExportGoogleDocs(filename, title, bodyHtml) {
  const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8" /><title>${title}</title>
<style>
  body { font-family: "Microsoft JhengHei", "Noto Sans TC", sans-serif; line-height: 1.6; color: #111; }
  h1 { font-size: 16pt; border-bottom: 2px solid #9a6b2f; padding-bottom: 6px; }
  h2 { font-size: 13pt; color: #9a6b2f; margin-top: 16px; }
  h3 { font-size: 11.5pt; color: #1d466d; margin-top: 12px; }
  .meta { background: #f7f5f0; padding: 10px 14px; border: 1px solid #ccc; margin-bottom: 14px; font-size: 10.5pt; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 10pt; }
  th { background: #1d466d; color: #fff; padding: 6px 8px; text-align: left; border: 1px solid #999; }
  td { padding: 6px 8px; border: 1px solid #bbb; vertical-align: top; }
</style></head>
<body>${bodyHtml}</body></html>`;
  cyhsDownloadBlob(filename, docHtml, "application/msword;charset=utf-8");
}

function cyhsCsvCell(val) {
  const s = String(val == null ? "" : val).replace(/\r?\n/g, " ");
  return `"${s.replace(/"/g, '""')}"`;
}

function cyhsExportGoogleSheetsCsv(filename, headers, rows) {
  const lines = [headers.map(cyhsCsvCell).join(",")];
  rows.forEach((r) => lines.push(r.map(cyhsCsvCell).join(",")));
  cyhsDownloadBlob(filename, lines.join("\r\n"), "text/csv;charset=utf-8");
}

function cyhsCopyGoogleSheetsTsv(headers, rows) {
  const clean = (v) => String(v == null ? "" : v).replace(/[\t\r\n]+/g, " ");
  const lines = [headers.map(clean).join("\t")];
  rows.forEach((r) => lines.push(r.map(clean).join("\t")));
  return navigator.clipboard.writeText(lines.join("\n"));
}

