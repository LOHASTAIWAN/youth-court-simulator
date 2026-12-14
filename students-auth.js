/* ==========================================================================
   學生身分報到認證模組（匯入 301–312 學生基本資料，採 SHA-256 雜湊驗證保護個資）
   ========================================================================== */

const STUDENT_AUTH_SALT = "CYHS-YOUTH-COURT-1151013::";
const STUDENT_SESSION_KEY = "youth_court_verified_student_v1";

const CLASS_OPTIONS = [
  // 中一（七年級 11 個班級）
  { code: "101", alias: "701", grade: "中一（七年級）", label: "七年一班" },
  { code: "102", alias: "702", grade: "中一（七年級）", label: "七年二班" },
  { code: "103", alias: "703", grade: "中一（七年級）", label: "七年三班" },
  { code: "104", alias: "704", grade: "中一（七年級）", label: "七年四班" },
  { code: "105", alias: "705", grade: "中一（七年級）", label: "七年五班" },
  { code: "106", alias: "706", grade: "中一（七年級）", label: "七年六班" },
  { code: "107", alias: "707", grade: "中一（七年級）", label: "七年七班" },
  { code: "108", alias: "708", grade: "中一（七年級）", label: "七年八班" },
  { code: "109", alias: "709", grade: "中一（七年級）", label: "七年九班" },
  { code: "110", alias: "710", grade: "中一（七年級）", label: "七年十班" },
  { code: "111", alias: "711", grade: "中一（七年級）", label: "七年十一班" },
  // 中三（九年級 12 個班級）
  { code: "301", alias: "901", grade: "中三（九年級）", label: "九年一班" },
  { code: "302", alias: "902", grade: "中三（九年級）", label: "九年二班" },
  { code: "303", alias: "903", grade: "中三（九年級）", label: "九年三班" },
  { code: "304", alias: "904", grade: "中三（九年級）", label: "九年四班" },
  { code: "305", alias: "905", grade: "中三（九年級）", label: "九年五班" },
  { code: "306", alias: "906", grade: "中三（九年級）", label: "九年六班" },
  { code: "307", alias: "907", grade: "中三（九年級）", label: "九年七班" },
  { code: "308", alias: "908", grade: "中三（九年級）", label: "九年八班" },
  { code: "309", alias: "909", grade: "中三（九年級）", label: "九年九班" },
  { code: "310", alias: "910", grade: "中三（九年級）", label: "九年十班" },
  { code: "311", alias: "911", grade: "中三（九年級）", label: "九年十一班" },
  { code: "312", alias: "912", grade: "中三（九年級）", label: "九年十二班" }
];

const CLASS_CODE_TO_LABEL = Object.fromEntries([
  ...CLASS_OPTIONS.map((c) => [c.code, c.label]),
  ...CLASS_OPTIONS.filter((c) => c.alias).map((c) => [c.alias, c.label])
]);
const CLASS_LABEL_TO_CODE = Object.fromEntries(CLASS_OPTIONS.map((c) => [c.label, c.code]));

// 637 名學生雜湊驗證表（中一 101–111 共 318 人 ＋ 中三 301–312 共 319 人；採 SHA-256 單向雜湊保護未成年個資）
const STUDENT_HASH_MAP = {"9677e65a31a9f9f563371e20":"男","97daa0e31b70d6ab91417108":"男","4e1ca1bab9a45a1d81ff0354":"男","68a131abb670e77e9e8fd486":"男","8efe46c1f04d9b8c0956cf09":"男","3617e063bf51c9942a5f61a8":"男","ca02f2835a3cc3a1d95778f7":"男","564512f62363407894cab8d7":"男","c6916f5df4e981983ebb4d56":"男","7c8c3ba5a43040704f3e55ab":"男","4b8b3662dacaf4af338119f4":"男","4633a593b9a057e9170b7ad6":"男","10062ab0c4ee9a6312ee1e10":"男","4a3bf0480c708e350a556e87":"男","1805484c33f42be8dae8e52b":"男","430539c5e8213ff4822b13c4":"男","9d4d8d43887a85973d607df7":"男","5e5ad2a4ce2ff17f7a66b41a":"男","1dd6f213f7d1fbbea903f8f1":"女","56ab42ce596af0d64e7dfeda":"女","3a82540f6c4f3a562c386172":"女","e22289e7ed73e34092ac2afd":"女","b8d28ff10602dc698c304104":"女","b94c0b7f4c49c4bbc7419beb":"女","a7a421f24824f823adf46ee6":"女","e11d491944ed2ba8514888bd":"女","45e257b6f1787f45cf40b193":"女","d3f1bc52a720597e4c2b12c2":"女","d675394b3994abd03f99445d":"女","c7009b95fe8d7169061fdd77":"女","839d1bc81d09d26988cca131":"女","4e2f8a89339abe104d5b727f":"女","c9cdc5e7fe712b9cb20becde":"男","31ffb9410140bfbb1b093af5":"男","b136fcc50807acc12c4ddc65":"男","69bb0f6ea1782a4f262fff7c":"男","49f41af61c83d10f8cb617fb":"男","c2c131f810ccb10272f8cbbe":"男","bca4dd0e8a594102392e7340":"男","51acf9dca091352cc5991feb":"男","f6d6dbc484d4b9d655177c52":"男","ad1531857cc6aa1a86d63743":"男","9f3bb109225b97f8e83125b8":"男","082b599b76acbb2beb0c46b9":"男","2e4961e108f1838175cd8b13":"男","a30de1734362c0eef7244528":"男","b17c6ecfab8f18cca50de517":"男","847213448aeb45337594230c":"男","3820f86da300732ae8e8cec2":"男","fa6be075f539e4826d71d92e":"男","1fc174cdd4c1081e8323efa5":"女","b35fa6819915f7a8565edf31":"女","fa3adbfe0d016c7c11599b85":"女","d8fd4c04ab49280cf7e3e9d5":"女","4b092e1928e5bff476ba39d6":"女","a651c02c4cb5df39bcfb4eb8":"女","3fa8b9046882bfababe8fa15":"女","ce0408e5fe990cab0613df21":"女","5f657ea35109eb90c4873768":"女","719fca57577fe59de7e87a8e":"女","c1b908b05d991ddb87f54582":"女","243a0916520f2dd1823ac907":"女","78daab98d6590b8afad05cbe":"女","6a5a0957839a4282efe81719":"女","eb33dc5e3db56e81a716b127":"男","0a13ebba215635001560cf3c":"男","cc3048647c60f947bc3be964":"男","880cb0f5dd5371cd89413748":"男","36220fb1f2b09754a979ff03":"男","aba6fa7d3e57f9f164152c6b":"男","483a221df3a35ec6ba9899e3":"男","8b594955d10f2d7134cdd517":"男","7d9c56cda3088481f996d536":"男","9f36e0f71d14caddd1e53e7c":"男","1f7d5feb50c0724e4a2eb6d6":"男","871636ce9f6c086994fc2d57":"男","8748da2675d3fa198927d84f":"男","d0b77e1ae4a7e7fe9f9a1af2":"男","3c098b68c1a99d61530a9ec6":"男","dd6e27a0f0df4240214584ee":"男","5b8c6224ab2c4bb88bc7c276":"男","19b602d08387c7ee6e0c43ce":"男","b876c956a60ad7cc828a0391":"女","f8c0c2d28e615c291b22237c":"女","df41bf21755d70d2b66a2944":"女","87481c767e44839c90264c68":"女","a637bea962db878b80873c3e":"女","d08d5946e28fb54d674af3f9":"女","d58dfba7a5d0210e8dba6eb7":"女","c9df55f9479e082c9dc161a0":"女","0b68ab9948275a4209847709":"女","697405b7241b10b64efd637e":"女","95c7fde80a85cdb6ab436350":"女","f2daeb0379c2f228f6001a94":"女","31e4269ca055b8f41b476055":"女","adecc65f48872306aa0fed91":"女","c8dbebf6fed716fedd5486ee":"男","8092e590a02c0f28598d3b63":"男","d60d6605f506af2cb9bdfa1a":"男","602185042a4fa3ca3cf769a9":"男","3c9162a3f0cf36461b602ce3":"男","24d7230c8ec0a93a9f27ed38":"男","eb245e13167fd4fde89f62c2":"男","7dcb283ab0ffaa0891f78b34":"男","10bccf5d79d905f7c07fcf49":"男","aad0cf14e2748a1fe92ebc18":"男","dde2e12dd9bbe328d641542d":"男","74d076d7021a528ab1cf3a6f":"男","f450ed1b6d376d247af18562":"男","ce86df1e46e158d888067b9b":"男","dc383232d3499409365f348c":"男","aec43172b1bf30f0ce6af8bd":"男","ee9b7d113037f5228bd8feb9":"男","d5317f7dd076aacf334444cc":"男","cf1140dfe50331d142a0140e":"女","bb8fb61214b0d38988a30d04":"女","801fa55ecc973b52f4c506a8":"女","f95b83a6c1d2ef9aca726bd2":"女","3696e9f0bc340bf6a56fdc62":"女","c59dc1813cc1ee9bfbe4330b":"女","238f69aa2a6c8144354f5665":"女","37666fe968bf60449b861221":"女","6b043164814dda9f4d3993a1":"女","08bba2d5d4e62be5ad2bd03b":"女","0027d3882a246033480d70c7":"女","c91424f2dddda6e8ae074fdd":"女","68e1881b01e1cb3056b9e70c":"女","c0784ea8d5dd714859d4de43":"男","45db964c5ff5a84c6608e6e2":"男","d9c628760093a7510de7a258":"男","3cd3a980667589c80ad5c9df":"男","3a7e345acbcdb8d8bc39448a":"男","e43e192de0eda932a547e6db":"男","901baa562a80d3e121fc7fa1":"男","be4c9b37e9328f6ce77017c5":"男","e90c21cb2b06b1257bbc4eed":"男","9bd073c50e68af8f2f49acc6":"男","5eaf0b2c69f7379a5360835a":"男","3ab5b405e1987cdeb2d20c0f":"男","4d1223889911f436bd8b540f":"男","a92e8bb78d21caf5c59b83dd":"男","4432bf162636cff0d5885fe0":"男","9d06fbc070d4d9017b8f017c":"女","03bbb9f017b0cd9192dcf970":"女","0509bc67b4bd10f69e87b275":"女","1214840875b495a63af2cb52":"女","cbba60aaa7f871b07e569000":"女","ce62e0efed7f36517b9be5c9":"女","95e38d7bdc70f5e88eb6323d":"女","e2b30c1a66ead7a8c4731028":"女","1851a5f119bfdbaecd92e47a":"女","d83f9e31487818e1dded70ab":"女","0ff2bed8a22bf72b49bb71db":"女","8c73b09285839f7b4d69b744":"女","7c681e0010f50a50892a9e1e":"女","a93e419133b2c2d8f53d6bc8":"女","d9f7a160e6ceb1f940149fb1":"男","28e8000a2f009cf2da39209c":"男","7c0ed3714fdee28af8ee696d":"男","2e661918f0146fdf18ede943":"男","82d6ae2bdbf13550aea35d17":"男","9bc41b7b8a7d79f74490a8d8":"男","b8e6f47aa509825c491a8cad":"男","ed281eb333a320eb51ef70be":"男","444d3dca65f24f56296993fc":"男","0cc5ce147365d6e9127f7387":"男","caad79c3127febafad4bd38b":"男","d45d4e219ee1579ec7a500d5":"男","72c07ee038e005fc4764335b":"男","41d52422d59a94e9826741d3":"男","446d63a562389f2fef477b1b":"男","655126b9a953f02e2793979a":"女","304106d2f4145bdec290305b":"女","d6496c53815b9304bc011a6b":"女","dbc6b8ca4ffec94d8bc2137d":"女","3412dce6df82c11347b844d5":"女","75e43c6cb48e75ce738b3675":"女","a3e7862845c3f21bc64f0584":"女","e5760430dd8f5239ed9771ba":"女","1a282141ecd3e5a6bf505a08":"女","a9226b53b4d6eb5bc83788a9":"女","68d7ebf18aabbcaf3661e6a9":"女","2711e4418ffdeb5b5952f55c":"女","159eae1ab08ff91df49e7926":"女","4b22d276b86921de903ecc15":"女","e89012a0773dc29c50a4a5a3":"男","ca7454c90a7f0fe015de84d3":"男","c866e6ce992889b021f1c2dc":"男","de11f08e99f5c8350964a6fe":"男","556f6915e2be0206d9eb4d53":"男","85d9b3debc27a0cfe91563d5":"男","b97566ad8b933bf8ec7e22c5":"男","187d8a79aebbe7ed61feb663":"男","2e15ac2163ecb7f7f216a10b":"男","6ea80366ee00cf2a365eb513":"男","9b11f10a8a3b73f6c2ca9d59":"男","0adcf41c76810b1ef156020e":"男","36ccfa5a1ec7c469edf7917c":"男","d02c5b5a467092ea6ee26f6f":"男","fe3420ae50d0b3d4d3e69045":"男","f3f927c9ddd93f702e38f2de":"男","b69341c3793dfad820ea4a4a":"女","a4a64ec00ac47f6fd4060735":"女","4a2bd0a8f272116d5e3f933a":"女","cb42444bda514e9802c57d33":"女","525f3f007dd764604d5a094c":"女","965abd69a70e35cd18caa2ad":"女","ecbf677e97b6b805a8c10505":"女","5a26e146084f0eb814dc53e0":"女","46f3cc9c762f494d48f4289b":"女","d9e0e2d96525d71e81bd2cc6":"女","b41465af62fbd61a124e07b1":"女","258c8339add7a1c69e1cbd75":"女","02e82e4b69d424c62f44fcad":"男","6d21a88075eebbcddccc6c46":"男","b77908aa8786996f73d05e5a":"男","5814809a4361ff06d33913f9":"男","5424d3d1e9d975049f91d805":"男","b1a8c19ddd033b24e7ba08f7":"男","a130f768c0fa3ed5444f5f9d":"男","b094caa625821cb88850093a":"男","40b36865974e907b7030885f":"男","3ca4254a7c3dc8eec29cfde2":"男","9811bb3f1d77300afe9f7df1":"男","57ac26db10c3326f1c78e9e9":"男","70d9469da9aecf661c9408aa":"男","34cf3af2487ca7f1a1990c66":"男","d69e9b8f2b71b067810ecf56":"男","5358712909a8543991ace083":"女","a1178dbe900e5145d949f5bc":"女","77d06bf9fab500b843b1f43b":"女","497b8dbd19592345ff16ccd7":"女","c0c009f820d62ebe440a2060":"女","ec459faf36531c27e6e2835d":"女","de8b1fbee44dedd6ba675750":"女","3b654f737db992aab064d3e8":"女","bb0f68bf05d3ba530d2f8d49":"女","a487ba01b81ed23f3d70ccd3":"女","19761e1a7eb92915ac86d805":"女","6deaaa918917972a023bf403":"女","28c79462aea0784d80a946e3":"女","81dc98040a74ac9018ad22e5":"女","3eb8cbf8dac770b69c163611":"男","b84670b133d3ecd18395b054":"男","25bd12ce2b9e1ff0631ab7ea":"男","a68ead439c96c50db0e0480b":"男","755c1aa3d36d77e2f988b5f4":"男","ee87f604f395586088dc924a":"男","4eac106c29c1d4d1d0f77e06":"男","11edb6002773c5bb914025be":"男","5f19d10554bf8f362b640249":"男","ada9e882dffc2197f2779f69":"男","b08ddff87596d218eaff2e7d":"男","d2d426e60703966d8599056e":"男","e1d956224d82fbe1a14ec67d":"男","f9d437c26bc06e97b04f3574":"男","e29a10e84932caaa2ee58b75":"男","e69f6b403ec085ca53c6679e":"男","ad06689651fa6301c76dba47":"男","43f2dfb57fb491bc9530fc0d":"女","c858272cf6e03b3f7560a262":"女","b56e2d7193fc145118af2e9c":"女","4f5993e42e38914418eed077":"女","92280c1c15b1e3fe37dfd686":"女","27ad4c54394af097e3b4374a":"女","b3af44b62ff3bed83e91395b":"女","d3628295772fb3b5ec007696":"女","7e4205abdc10e10453493a2b":"女","2266d105f010d410b68100b7":"女","5f23447124a917104348cc77":"女","66089ee3c99035c9c7846e1a":"女","5d254a500010b89fbdcba5e3":"男","1747511d2b061d989739ffa4":"男","6d9abc12ad9bfd4a8c254cba":"男","6b5ce9ef106891a98aec66d0":"男","d4d4a5265b89cebd17011325":"男","917403367cab82dc04bb9f4a":"男","d8fa2cc918f0950e34c0bd02":"男","5d994f4f983f2a66098131ee":"男","c6997402077ee24ba86b8e66":"男","796555c65b45eec60d90bc46":"男","6340c8d02555701eed3d18dd":"男","565ebc7055e3366092bf3a85":"男","0de4752fd0931a3e29352ed8":"男","a85e85e65941939163422011":"男","dace2f7c50f504602545198d":"男","1a496f5632d007c63f348269":"女","38748d185875a55567adbaa4":"女","3b27da270a186899c9e846f4":"女","13c7a1708df0f084a481b335":"女","790db1ebf5edceea9eff7742":"女","3e1efee41090c0d48283fcb6":"女","bc04e12114bdfbb6a4d06ea2":"男","d238e00cba0b1e6d52600272":"男","bc0d0a388cc3815fdd86bb24":"女","28959d7b6ebe8cc24ed131f3":"女","5864a53bbaed547f419f625f":"女","6f99bea70951bb0bbba230e2":"女","711d9baafe7909e92f2aa62b":"女","749795de204a0bc228129e2a":"女","4d34867b2e2ad2f9b03d6540":"女","e9689ed658958a21e92b8940":"女","83db1294f9ba3a18bbdf0f45":"女","91547356f29ae81093357046":"女","052ec3162db8bbfebbe2bd98":"女","93cb4a60227edb5197217eeb":"女","b589bd23466bd9df701a4916":"女","6c2ba0ac8ac9588aa6730c7e":"女","e054ad65aa61086d66bde54e":"女","552d858f8bc947628a1dab4f":"女","75995f8d020a5f1c0585508a":"女","07f058b796ea0cc24b139dfe":"女","e952a3d7bfb59f45722f7b52":"女","2b1dc1de4ad073733ea3d3ca":"女","6ba6167cfac9858cb5d0422c":"女","aacb91811859ba65e13157ef":"女","42960d58f8919be5382c30ee":"女","94febc10b963aacdbc017bb6":"女","1501c1862872d651ae201472":"男","ca24e22204f3e0683dd0df95":"男","c4e3529679460d9d32baab3e":"男","7a1d7bc88ee93b5818b94681":"男","9ac1bb24129b99a1b199e21e":"男","dd994f82255939fef3c89293":"男","2dcccbe00875ee20b649b573":"男","9483de45f3b107d64304f455":"男","a85b18a47e5362fcdca9e456":"男","24b7328f404c6b8d84211a0e":"男","b89f90756d236d4de9a65319":"男","c918a95357b38ef0a8c1e105":"男","35de8760c70b525d8b4356e4":"男","6b1a6111ee97c35c3f922d06":"女","d12ef04fc4256030ab474010":"女","aa06d44e91331ea9840802fb":"女","573ef7bf15917ef4303a0563":"女","6e7bd7485cc89fce7f284c03":"女","1a5a4916c9ad4227addfe5e0":"女","3b18f8cd40ddbf11dcda262e":"女","5382c8c33482cf3fac909fee":"女","4856d86ce9806bd874d9f267":"女","45cc32fad26567de6b25628c":"女","c07779b8443f73fac7a23566":"女","d6b0c156fa5e080222fd5a73":"女","19ed49e3f786e650cb3f9a27":"女","27a4d205b50a9e9b6ef8274b":"女","67b2299bf25b33c293396e19":"女","9c0824e4e302c20cc9a9bfba":"男","0bbc6e167e924c4103ae36bc":"男","463523489d81b6f23178be36":"男","597ded572fd3d0a0a7213838":"男","eb174b524433925c1378a0e8":"男","b74c5d0fdbcc405e4b075fba":"男","42e1857517a74a34fdeed4c6":"男","381c93bd671de71c533ba127":"男","e39c1d35f1876a8d96029a68":"男","9d1aea3dd016e80ed8857812":"男","72814e2b7d28b3be19785a16":"男","1e53b4374d6cf7883b22e8da":"男","cdd0aecf51f02b3f0c65a306":"男","5c66ee894078fb088bf3313c":"男","bd5872ad00669de5070f99ae":"男","50bdd6e934416e82699abe8b":"女","f6d3f9a73bea29a6fc184a2b":"女","5f82310afa3672ece2ea4ef7":"女","49fafd40c65a917fbcfbb5d4":"女","59a4567e28ac2ca5dd860ccd":"女","b54fa0374f2f6b44461c9ff6":"女","cbd685bac0a4032bb7691c68":"女","25a560eab53abd6e77e255e7":"女","46e61f45e88047f2ceeb2e5f":"女","d500ce8d397ee873c33add6c":"女","33e952a532f73b2703066c9c":"女","12c01138ae9a1b9bf5fdf95f":"女","e353bc2c8d17a46567b9a0d7":"女","c51769baddb5162c6fb4ee4c":"男","c523998bfef6d7c17c915111":"男","4fcce5dbaa2640113a6afe48":"男","8b98775c149d35c69267ea39":"男","78ff1c8c9173d9efeff3b6ef":"男","f6d3c646b646d29abcbd0079":"男","622b689f1acf6732105240d7":"男","06b42ce8289a3d1640dd3b8f":"男","7d3bf9be854568831238ee5e":"男","01d94340a17b3cecf93d7e5b":"男","c7fd00b1e6612302576344f4":"男","71538a40d0c2a86fbc916630":"男","5f6e1de2850e1bece3673363":"男","1ad7aaf3653fd47153bd3030":"男","fe71b55fb1d55b428a68a978":"男","542031f51bbbc72eba7bf373":"男","bc489192d27e4201216ef518":"女","96d31d4880a08736cf983f55":"女","8394531919c10cff8f48961f":"女","637eb33f5e1ae28f01c83d20":"女","c89859c4913bf0d1bd20766f":"女","3636a0d1d6634fae94db19bb":"女","c6386e822fb09fe234df0c7b":"女","81667533d37f2db6cae180dc":"女","6e8c4d1b62f46347a0762b51":"女","0781967d3f5e124f5aae6f84":"女","76a945f3bafaee139c0330d0":"男","75da934d8dc677aafb901ba4":"男","8cef80198558c85b05e825e6":"男","074ca5d4f30ac0c61188a4b6":"男","f78e4b63d1470fbfbc63947f":"男","b4b29128621e0cea5a444084":"男","fcede8950e2ac8cfea997c0d":"男","1edea7cc98a86d9e766e1912":"男","dc234744ac3f488b28be9ae5":"男","5ed870da0b7ef10ae56d229f":"男","ab77150459b86f988c827b55":"男","d76530856a10894d0a83128e":"男","ef4322aff40c13c362efd21d":"男","78a47ce84b242c1d8d6f2862":"男","027cbd443c7faf02f4a2b7a6":"男","e84672f580cb9170693b039d":"女","b8f14ccd87fde59993e34c1e":"女","0c5feb3e034ff1c6f92924b2":"女","fc44cc94daf061632c71a7ec":"女","db55ad2f7677086ebb50ed04":"女","54adce7adf5fad7471d2ff40":"女","fbe43d384497fdb6d6e33ac3":"女","24df464ebe057710533f5dbd":"女","36748f2c500946ea6cfc9c27":"女","3957091c52da702dd65ad8e5":"女","97d59e17ca4c80cf149479d8":"女","1a1a722f3b37a9f5685e3226":"女","7364b3df82d023b953e743ae":"女","c114f9342670d03f32a65bf4":"男","cd4bcdfd2ea13373514e8fde":"男","5bbdf59d6e58cb46d736ef4a":"男","3effad7714553ad04525f968":"男","04c7f02c4e631e1536100b9a":"男","cf45f5068a35e311af4d7f0a":"男","fd5e0d02faa767ea78392b01":"男","ebdf49f787b0eaed90ae4afe":"男","6f3d55370a8f6c0eb2bb858d":"男","d7571c3f688f66fc01da7561":"男","73283a50045b71d313262e06":"男","74fff02122f3123de5703d6c":"男","8f280410bfe7b6c9c8df1880":"男","366518b30bbc793ee161a87b":"男","870af67dec50832f0f8da6fe":"男","dd60f577d255bf1f2be5f79f":"男","0a43d3073a480670c6f3a4d0":"女","c90d1030a5a303ec7c2c16ae":"女","1063026e95e2a89d29b4fee0":"女","ce4b246707b2ce74a029e467":"女","fe5d416f27beb963e3867cb5":"女","eed71f91c33c67d6048d12f9":"女","3b5635dd773cdbce5cfe085b":"女","9a672f9c8b0ada942f78c1ef":"女","01d1613d530180113833e1a1":"女","11fe1cf87d5eb6ecf78e1eab":"女","fe618d6fce170fb3111d83de":"女","0125072ceee466db930faa4c":"女","fe66805f3a4f3ccba608006a":"男","dc70791c9718c51c6c4704e2":"男","e3d288870106b5a5b392bef6":"男","4d1cdd2cb98d0d76ea5ebc9b":"男","3f7aaf3901f3ddb780befe64":"男","40430649c24dd5b965dddeea":"男","23e7ffa9d8cd39046dd531e5":"男","67cc6a94115c9daa28fc6943":"男","3d69d3ee5669659397c4aadd":"男","882eef8e4f2e5c9d1bff3168":"男","7b021243fb899f0f9b1acc5a":"男","78dcecdba980ed6e01014c56":"男","c7dc064e499b7cd99ab03b1e":"男","f939917054d75b09a3633e04":"男","b7d12b701be454d48435ff89":"男","148839d828f1ee9070be8c6a":"女","d71d03a834b4dceda7b83241":"女","b72f0081d183a2b03692a966":"女","88dffbc626a370d0259de48d":"女","35cd730d7ea3de8650e9e9c4":"女","f431a0ac66e01a3b4c4cd860":"女","50dcc4b4009ee5ac5a6fe197":"女","477d062819c1c057011115f8":"女","8a34af8a69ef831f493593c2":"女","8cc703070fe4a6f606252339":"女","7d4018d68140db1382d05066":"女","64a33e95d0f46fd0460d38c7":"女","2700c3349935ea2f5e44793e":"女","8f9f95507bb10b9ce6a20523":"男","b42dbc8833c63e1b4a8717fa":"男","553640f7cb3a5b73c1c08230":"男","6cb2f325ea6b2ad1b2badbc7":"男","08d6f74390e3cf08910cde4c":"男","ab39ce73556f17e477623a62":"男","3944cc8e0065010c88bd10f4":"男","07c46a18e64d2c7f7db2e2cd":"男","277250ef7187e4eee2741ea7":"男","bddbc65aa5822210ac6ee90e":"男","903c5f45f8d5181edb49e445":"男","91da4e5b03ee0f4bc499b62f":"男","75176852bde1c96c4e420c3e":"男","73aa0fe6e33f8b8b0dabb6de":"男","c37965f246f80e282c30963e":"男","f92d31b9e95f267824b1874d":"男","370f9cbbaad960e598848114":"女","1f7fb47d6e5e10e7f8c737a6":"女","55f260ed5e5a0ee008783063":"女","6408493e3d48f5fda6a96dd2":"女","c5095afdd49ba50df403564e":"女","202d759b186e399930b7b516":"女","fbc9ccd96b62770c16f71500":"女","9be3ce6c11e7e7175a573295":"女","5985ee9456fa643462d9bc1e":"女","18e7ba54e8dded150a6fe731":"女","90de2d6f10e85cd874c0cd89":"女","bf161eafab792d60621d7eee":"女","ba6400fb93f506408eb92c30":"女","5fd5f5e0132b899ad9e76c11":"男","5f40c53a321a9bc0d7e55b40":"男","6d7fd45d200ceca4891a6ed5":"男","501f7e689383fd7c8ecb374c":"男","6a2f2ec63497f08f24252f22":"男","7797480c350cdb5cb1c3014a":"男","174a4397998bb1adf0e7b454":"男","96b1328128509e490466b047":"男","9aff7f21310823dbaeb75681":"男","89105c6ba3ad6a62396358cd":"男","2be7720ad8c747a3f96047e4":"男","a151c78e6740a098909909a3":"男","abd5fcb5779ce407cc1f7bc8":"男","80ddcb81d3f51f4f553e7875":"男","275756b66d96a8eac8f9ea3a":"男","70dea7b3f75fe18d46f7671f":"男","72ed193bf753d2fe193d0009":"男","d444451d908e47692f0375bb":"女","26eda4457f63717ea56b042d":"女","df0b5770a0ab542021e0eeeb":"女","affdf8b480e8b34f797c693b":"女","ceca4f41c4fa215d39a080b3":"女","6a4419d76bf1256282bd16b4":"女","39639b9a30f752ff58705b88":"女","8febccfdfe319e153321457a":"女","64ea2a3426ffc7132fa02bba":"女","45235630230d11533a9e3cb5":"女","450f45e70cbbfeaeb857cf92":"女","3fb68ec69f472514abd70d25":"男","4a77b6a41c2216e989376ffb":"男","de1b87c64ed6c2e9d9d880f0":"男","28242575a34b76eef3dc0e8c":"男","13b9c7f1f9f9af00e388b4b6":"男","66c423e616348447bb87f5db":"男","409b7f796c90c563d6df74fb":"男","8d45c6b3d6e50e776f4f1c73":"男","8cf4127a09ea75723eda191b":"男","6b6c8388c9fe6317ae6a0500":"男","cce339bca94582e4223a88c3":"男","dd29a7dbc1d7bfcb0222c60c":"男","22d1546a53c65e874e335757":"男","2027a0c40dda23a84fd746dd":"男","8be0a435f31daa7ec2c3d7b1":"男","7c87f54d87beff3817152b82":"男","d5a3d5aecc21cf4553f14da9":"男","a3aca78e586538a977de0991":"女","bd6e06073c19d496da85821d":"女","871330861a7b4d40833929c3":"女","ce9fb4a673af474b184e29bb":"女","a491cc34ab21ddc945df56a7":"女","0286773c49ee3e6c6cf065df":"女","fbbcb2b8894c7673546623d5":"女","e79349a5b177d6d740adf6fd":"女","62e768d88b4b6cb0cfe13279":"女","d360a2146a63ba80bbab42f7":"女","2466ee48a7b52da7f0fac628":"女","1084302b1bf1041ba465c3d5":"男","de883399d65203201bd5ccc6":"男","d09613715ef76ba772802ad2":"男","e1488c78e21660d85af961b2":"男","474310059f9c516dd633ac46":"男","24c5852b5cf0908b9e7b0ace":"男","12944e6421f146a02390c192":"男","9d12776a9c3379a699e0e224":"男","e62b3c19915700c1ab2d39eb":"男","5a63a6453bcfe484c5dae3f8":"男","7eee2c04c1258f9a1f0419d2":"男","b43f75104a212c111d0a355c":"男","2c26cad481808f5a273516db":"男","91b8fc051ca09b9ee75443d9":"男","3e62621b3cde8e64fbde23eb":"男","9b5ab0b96b330c7bf933cabf":"女","c484cdd78f65e53715a82ec3":"女","900ffefe15ed45b69952b31f":"女","bad1ba5d83fc8faff281deca":"女","7e6cfe1d97723020df45c669":"女","feaec228ea4aba2ab21899b3":"女","2c360a5d89c3ef0dbe9c66cb":"女","e327ce96d0b2595d94ad8e4c":"女","2a7e995b577a4f22d58a440b":"女","df16aa322418b32be956e7d5":"女","99fdfe4df6a0eb602adcd6c1":"女","8e884bc101699f9c4120f7b5":"女","5b943f084e2c2a54e269b695":"女","44625209322cfb845d976526":"男","4c480bb94cac261a87e4faca":"男","d1cc1a59ea7b0c1f10f8ca00":"男","3a599e3dcc261b133474e3d5":"男","ad527b7ae4c226e4cb8741c9":"男","ab52d2308eff35fb66d6f69e":"男","70ef428a4c8e0e4cc82b392a":"男","650ba6c42c9fd984aa1f5650":"女","103dd0e255d0a67739d0bb22":"女","d509b42dfd50787ce50a853f":"女","45598b92cc5091bea874b70d":"女","367daec7915ed994c1c5aae2":"女","b5b9ceb26110d18cac1a96fb":"女","cfdc67eff9a6ce1623ab883d":"女","9f95233acff2ca3ef904f1f8":"女","72e25a67c3107d03c5b2ba6c":"男","6fe7bc62f5e8de05ced9c453":"男","48db0cb2dbe76c4849510f60":"男","432825949cb6d65a1544b50e":"女","01d173f161ac270f81f6f821":"女","66e64d2b2c4a948f5127c445":"女","87a08d856534e608b8bc0000":"女","7d1882992a9231f1e2964843":"女","f111662f5eb34992a5d14833":"女","3deb468c5e7c49bad2275c2c":"女","13640bffd59aa7ea8d82c673":"女","531d853e3b0ad3e7288d98ad":"女","a3d235899ed2921c88dac65e":"女","b0d1f536beec5ca7175f254c":"女","30c9267573771b5ff128cff9":"女","d33875b064a0e991c1c1b0dd":"女","ca1007051ad53f046783dff0":"女","e297b0eba4ede594d45ba2c2":"女","e965b14aca02c59d625a4ce5":"女","c86af50e01f4db2a216d4ad0":"女","3140650ace88b2bb4a006fc5":"女","346e1b13f92eed5cc678aa4f":"女","7d71b9aac950c13561850068":"女","062d922d98e53e271e5284d2":"女","306beee2c040ef2377c101a2":"女"};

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
  if (typeof window !== "undefined" && typeof window.__YC_SYNC_WAKE__ === "function") {
    try { window.__YC_SYNC_WAKE__(); } catch (_) {}
  }
}

const TABLET_SESSION_KEY = "youth_court_tablet_session_v1";

function clearPreviousTabletData() {
  // 僅清除前一位學生登入的個人班級、座號、學號、姓名資料
  // 絕對保留資料庫中的 Threads 串文模擬、白板投票與班級合議庭紀錄，供日後課堂持續討論！
  try { localStorage.removeItem(STUDENT_SESSION_KEY); } catch (_) {}
  try { localStorage.removeItem("cyhs_teacher_sso_v1"); } catch (_) {}
}

function logoutStudent() {
  logoutAndClearMyRecords(false);
}

function logoutAndClearMyRecords(askConfirm = true) {
  if (askConfirm && !confirm("確定要登出並清除這台平板上的個人登入資料（班級、座號、學號、姓名）嗎？\n\n※ 放心：您已發表的 Threads 留言與白板投票紀錄皆會完整保留在資料庫中！")) return;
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
  if (typeof showToast === "function") showToast("已登出並清除個人登入資料（您的串文與投票紀錄已安全留存）！");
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
      group: "班級合議庭",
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
    group: "班級合議庭",
    isTeacher: true,
    loginAt: new Date().toISOString(),
    lastActiveAt: Date.now()
  };
  setCurrentStudent(teacher);
  closeStudentGate();
  renderStudentPill();
  if (typeof onStudentAuthChanged === "function") onStudentAuthChanged(teacher);
  if (typeof showToast === "function") showToast("教師密碼驗證通過！已開啟全站教師管理與全班紀錄稽核權限");
}

function ensureTopRightIdentityMount() {
  let pill = document.getElementById("studentStatusPill");
  const toolbar = document.querySelector(".site-header .header-inner .toolbar");
  if (!pill) {
    pill = document.createElement("div");
    pill.id = "studentStatusPill";
  }
  // 確保登入學生資訊一律鮮明出現在頁首最右上角（登出鍵左側）
  if (toolbar && pill.parentElement !== toolbar) {
    const logoutBtn = toolbar.querySelector(".btn-logout-prominent");
    if (logoutBtn) toolbar.insertBefore(pill, logoutBtn);
    else toolbar.appendChild(pill);
  }
  return pill;
}

function renderStudentPill() {
  const pill = ensureTopRightIdentityMount();
  if (!pill) return;
  const s = getEffectiveUser();
  if (!s) {
    pill.innerHTML = `<button class="btn btn-sm btn-primary" onclick="openStudentGate(true)">🎓 學生報到登入</button>`;
    return;
  }
  if (s.isTeacher) {
    const curCls = typeof getActiveClassCode === "function" ? getActiveClassCode() : "301";
    pill.innerHTML = `
      <div class="teacher-top-badge">
        <span class="teacher-top-label">🔐 教師管理者</span>
        <select class="teacher-class-select" aria-label="教師切換檢視班級" onchange="handleTeacherClassSwitch(this.value)">
          ${CLASS_OPTIONS.map((c) => `<option value="${c.code}" ${c.code === curCls ? "selected" : ""}>${c.label}（${c.code}）</option>`).join("")}
        </select>
        <a href="teacher-records.html?class=${encodeURIComponent(curCls)}" class="teacher-audit-link" title="檢視各班每位學生的留言與投票紀錄（含未修改原稿）">📋 學生紀錄稽核</a>
      </div>
    `;
    return;
  }
  const clsText = s.classLabel ? `${s.classLabel}(${s.classCode})` : `${s.classCode}班`;
  pill.innerHTML = `
    <div class="student-top-badge" title="目前已登入學生身分">
      <span class="student-top-avatar" aria-hidden="true">🎓</span>
      <div class="student-top-info">
        <div class="student-top-primary">${clsText} · ${s.seat}號 <strong>${s.name}</strong></div>
        <div class="student-top-sub">學號 ${s.studentId}｜已實名驗證</div>
      </div>
    </div>
  `;
}

function handleTeacherClassSwitch(code) {
  if (typeof setTeacherViewClass === "function") setTeacherViewClass(code);
  renderStudentPill();
  if (typeof onTeacherClassChanged === "function") onTeacherClassChanged(code);
  else if (typeof onStudentAuthChanged === "function") onStudentAuthChanged(getEffectiveUser());
  if (typeof showToast === "function") showToast(`已切換檢視：${CLASS_CODE_TO_LABEL[code] || code}（${code}）的專屬留言與投票紀錄`);
}

function ensureStudentGateDOM() {
  if (document.getElementById("studentAuthGate")) return;
  const div = document.createElement("div");
  div.id = "studentAuthGate";
  div.className = "auth-gate-backdrop";
  div.innerHTML = `
    <div class="auth-gate-card" role="dialog" aria-modal="true" aria-labelledby="authGateTitle">
      <div class="auth-gate-head">
        <div class="auth-gate-kicker">🌈🚨青少年法治教育與個人與法律界限｜學生報到系統</div>
        <h2 id="authGateTitle">請輸入個人學生基本資料驗證身分</h2>
        <p>已匯入中一 101–111（11班 318人）與中三 301–312（12班 319人），共 637 人。<strong>必須驗證通過才能看到案件、投票及加入 Threads 討論</strong>；系統將自動進入您所屬班級的專屬討論室（僅看得到同班同學紀錄）。</p>
      </div>
      <form id="studentAuthForm" class="auth-form" onsubmit="handleStudentAuthSubmit(event)">
        <div class="auth-grid">
          <div class="auth-field">
            <label for="authClass">班級</label>
            <select id="authClass" required>
              <option value="">請選擇班級</option>
              <optgroup label="中一（七年級 101–111）">
                ${CLASS_OPTIONS.filter((c) => c.code.startsWith("1")).map((c) => `<option value="${c.label}">${c.label}（${c.code}）</option>`).join("")}
              </optgroup>
              <optgroup label="中三（九年級 301–312）">
                ${CLASS_OPTIONS.filter((c) => c.code.startsWith("3")).map((c) => `<option value="${c.label}">${c.label}（${c.code}）</option>`).join("")}
              </optgroup>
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
  if (!s) {
    openStudentGate(true);
  } else {
    closeStudentGate();
  }
}
