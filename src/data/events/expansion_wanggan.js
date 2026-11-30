/**
 * 网文经典爽剧奇遇事件包（v8.5 · 12 个高密度网感事件）
 *
 * 严格约束：
 * - 100% 宁朝五域专名，零旧世界禁用词与旧境称谓。
 * - 每条均为 once: true 或严格 minRealm/maxRealm，奖励与当前境界同口径对齐，绝不破坏数值平衡。
 * - 深度响应你的境界、修为外露、灵根、出身与金手指，打出「装逼合理、反转够爽、围观有回响」的网感。
 */
export const WANGGAN_EVENTS = [
  // 1. 测灵碑炸碑（炼气 / 筑基初期新秀可遇）
  {
    id: 'wg_stele_crack',
    title: '测灵碑裂',
    pool: 'wild',
    tier: 3,
    weight: 9,
    once: true,
    minRealm: 0,
    maxRealm: 1,
    require: '!flag("测灵炸碑") && (char.sectRank || 0) <= 1',
    text: '集镇广场新立了一座三丈高的青玉测灵碑，几名锦衣管事正借机招揽新秀。人群哄笑着把排在队尾的你推上前：「穿得灰扑扑的，别把测灵碑蹭脏了，亮出两寸微光便算你走运！」\n\n你盯着碑面，掌心真元已在经脉里蓄满。',
    choices: [
      {
        label: '放开修为，一掌实打实按上碑面',
        hint: '根骨/道心或筑基修为检定 · 成功则当众震裂测灵碑',
        roll: {
          p: 0.45,
          expr: 'min(0.95, 0.42 + char.attrs.根骨 * 0.012 + char.attrs.道心 * 0.01 + min(1, realm) * 0.35)',
          attrs: { 根骨: 0.012, 道心: 0.01 },
          success: {
            text: '你手掌才贴上玉碑，原本半死不活的青石忽地发出一声嗡鸣，灵光顺着碑身一路蹿上三丈顶，把最顶格的刻度硬生生顶裂出一道细纹！\n\n方才笑得最大声的那名锦衣管事僵在原地，手里的茶盏「当啷」落地。人群沉默了两息，旋即哗然炸开，几位原本闭目养神的宗门长老齐齐起身朝你走来。',
            effects: { reputation: 75, stones: 320, attrs: { 道心: 2 }, expPct: 0.25, flag: { 测灵炸碑: true } },
          },
          fail: {
            text: '灵光顺着碑身蹿起一丈有余，虽未顶裂石碑，已远超排在前面的大半修士。那锦衣管事脸色微微一僵，连忙改口客气送上一袋灵石打圆场。',
            effects: { reputation: 35, stones: 140, expPct: 0.16, flag: { 测灵炸碑: true } },
          },
        },
      },
      {
        label: '刻意收住九成真元，只亮出一寸微光',
        hint: '藏锋守拙 · 避开风头',
        outcome: {
          text: '你只放出极细一缕灵气，玉碑勉强亮起一寸淡光。锦衣管事嗤笑一声挥手赶人，连你的名字都懒得问。你顺势退回人群外，省了无数麻烦，却把台下几名眼尖老修的动向全收进了眼底。',
          effects: { attrs: { 神识: 2, 道心: 2 }, expPct: 0.2, demon: -4 },
        },
      },
      {
        label: '【修仙面板 / 天机因果镜】先扫一眼玉碑底部的暗纹',
        hint: '机缘专属 · 发现碑座暗藏灵髓',
        require: 'flag("金手指_面板") || flag("金手指_天机镜")',
        requireHint: '需修仙面板或天机因果镜',
        outcome: {
          text: '你没有急着出风头，先顺着识海里的异动盯住碑座一角——这石碑竟是某处古阵的旧阵眼，底座缝里渗着一滴极纯的灵髓！你趁众人挤着看热闹时指尖一弹，不动声色将其纳入袖中，再轻轻按亮三寸刻度从容离开。',
          effects: { items: ['juling_dan'], stones: 260, attrs: { 气运: 2, 神识: 2 }, expPct: 0.3 },
        },
      },
    ],
  },

  // 2. 地摊捡漏古玉（经典网文捡漏 + 纨绔踩雷）
  {
    id: 'wg_stall_treasure',
    title: '地摊蒙尘玉',
    pool: 'world',
    tier: 3,
    weight: 9,
    once: true,
    minRealm: 0,
    maxRealm: 4,
    text: '坊市角落一个瘸腿老摊主摆着一地破铜烂铁。你走过摊前，神识忽地一跳——一堆生锈铁片下压着半块灰扑扑的残玉，内里却藏着极隐蔽的一道古修阵纹。\n\n正要开口问价，旁侧一名摇折扇的锦衣少爷嗤笑插嘴：「穷鬼还挑起垃圾来了？掌柜的，这块破石头我出五十灵石买去垫桌脚！」',
    choices: [
      {
        label: '冷冷加价一百灵石直接买断',
        hint: '耗 100 灵石 · 当场截回重宝',
        cost: { stones: 100 },
        outcome: {
          text: '锦衣少爷骂了声「冤大头」，挥扇扬长而去。你走入暗巷，指尖真元轻轻一震——外层石皮寸寸剥落，露出内里莹润如水的古修传承玉简与一枚上好丹药！消息传回坊市，那锦衣少爷听说后气得砸了一整套茶具。',
          effects: { items: ['pozhang_dan'], expPct: 0.32, attrs: { 神识: 2, 悟性: 1 }, reputation: 30, lawExp: 24 },
        },
      },
      {
        label: '顺手夸赞另一块假玉，把少爷引去接盘',
        hint: '需留 20 灵石压摊 · 悟性/神识检定，顺带把真宝低价收入囊中',
        require: 'stones >= 20',
        requireHint: '至少需留 20 灵石压摊',
        roll: {
          p: 0.52, attrs: { 悟性: 0.015, 神识: 0.01 },
          success: {
            text: '你故作紧张地盯住摊角一块镀金假玉，那少爷果然上钩，抢着甩出三百灵石买走假货，还得瑟地朝你冷笑。你顺手丢给老摊主二十灵石，把「顺带捎上的」灰扑扑残玉揣进怀里，转身笑看少爷走出十步就被识货人当众拆穿。',
            effects: { stones: -20, items: ['pozhang_dan'], expPct: 0.3, attrs: { 气运: 2, 悟性: 2 }, reputation: 45, lawExp: 20 },
          },
          fail: {
            text: '那少爷虽蠢，身旁老仆却眼神毒辣，拉住主子把两块石头一并收走。你暗道可惜，却也记下了古玉封皮的辨识门道。',
            effects: { attrs: { 神识: 2 }, expPct: 0.12 },
          },
        },
      },
      {
        label: '【戒中老祖 / 鉴宝出身】当场点破石皮玄机，震住全场',
        hint: '专属慧眼 · 免费从老摊主手里换走真品',
        require: 'flag("金手指_剑老") || flag("商道") || flag("器灵")',
        requireHint: '需戒中老祖、药商或剑灵出身',
        outcome: {
          text: '你一眼识破灰皮下暗藏的古修落款，当众把这枚残玉失传百年的来历娓娓道来，满街商贩瞬间围了三层。老摊主感念你没坑他这老骨头，硬把残玉连同半袋灵石送你结个善缘；那锦衣少爷挤在人群外，脸涨得像猪肝。',
          effects: { stones: 240, items: ['pozhang_dan'], attrs: { 悟性: 2, 道心: 2 }, reputation: 65, lawExp: 28 },
        },
      },
    ],
  },

  // 3. 夺舍老怪反杀局（网文最爽桥段之一！）
  {
    id: 'wg_soul_snatch_reverse',
    title: '古洞残魂夺舍',
    pool: 'wild',
    tier: 4,
    weight: 8,
    once: true,
    minRealm: 1,
    maxRealm: 6,
    text: '你在荒山古洞里发现一具盘坐数百年的枯骨，指骨间夹着一枚泛着幽光的储物戒。你刚伸手触碰，一道凄厉黑烟猛地从枯骨眉心钻出，化作枯槁老怪狂笑扑进你识海：\n\n「哈哈哈！苦等三百年，总算等来一副根基扎实的好皮囊！小辈，乖乖把身子让给老夫罢！」',
    choices: [
      {
        label: '催动道心死守灵台，反手炼化残魂',
        hint: '道心/神识检定 · 成功则把老怪炼成大补养料',
        roll: {
          p: 0.48, attrs: { 道心: 0.012, 神识: 0.012 },
          success: {
            text: '那老怪以为你只是个软柿子，一头撞上你凝实如铁的道心壁垒，惨叫着被反震散了半截魂体！你趁势运转周天功法反客为主，把这三百年的残魂记忆连同神识精华一并炼化！枯骨上的储物戒也乖乖归了你。',
            effects: { expPct: 0.42, attrs: { 神识: 4, 悟性: 2 }, stones: 680, lawExp: 36, reputation: 35, title: '反炼残魂' },
          },
          fail: {
            text: '老怪毕竟活过数百年，一番死斗震得你七窍渗血，好在最后关头他魂力耗尽自行溃散。你捡走他指间的储物戒，喘息半晌才缓过气。',
            effects: { hp: -70, demon: 8, stones: 380, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '【戒中老祖 / 魔尊转世 / 吞天魔功】冷笑一声：你也配进我识海？',
        hint: '霸道反杀 · 让老怪知道谁才是真祖宗',
        require: 'flag("金手指_剑老") || flag("魔裔") || flag("金手指_吞噬")',
        requireHint: '需戒中老祖、魔尊转世或吞天魔功',
        outcome: {
          text: '老怪刚冲进识海，便撞上一股比他古老凶戾十倍的恐怖气息！那枯槁残魂连惨叫都卡在半截，惊恐嘶吼：「你……你识海里藏着什么老怪物？！」\n\n话音未落，这道妄图夺舍的残魂已被碾作漫天精纯魂光，反哺得你神识暴涨一大截，连古洞里的珍藏也尽入囊中。',
          effects: { expPct: 0.48, attrs: { 神识: 5, 道心: 3 }, stones: 820, items: ['yangshen_dan'], lawExp: 45 },
        },
      },
      {
        label: '【修仙面板 / 万界道碑】引残魂撞上识海异物',
        hint: '系统镇杀 · 稳妥反噬残魂',
        require: 'flag("金手指_面板") || flag("金手指_道碑")',
        requireHint: '需修仙面板或万界道碑',
        outcome: {
          text: '残魂才扑近灵台，识海深处忽地亮起冰冷金光，一道无形镇压瞬间将那老怪钉死在虚空！残魂连挣扎的余地都没有，转眼化作精纯灵力与感悟落入你丹田。',
          effects: { expPct: 0.45, attrs: { 神识: 4, 悟性: 3 }, stones: 750, lawExp: 40 },
        },
      },
    ],
  },

  // 4. 酒楼听书听到自己（经典装逼爽点！）
  {
    id: 'wg_tavern_storyteller',
    title: '茶楼听己名',
    pool: 'world',
    tier: 3,
    weight: 9,
    once: true,
    minRealm: 1,
    maxRealm: 8,
    require: 'char.reputation >= 80',
    text: '你在城中茶楼二层临窗喝茶，台下说书人醒木一拍，唾沫横飞地正讲到你当年破境斩敌的旧事，满堂听客连声叫好。\n\n偏巧邻桌一名腰佩好剑的阔少撇嘴冷笑，把茶碗往桌上一墩：「吹什么牛？那个叫{name}的，前月在临河城见了我还得规规矩矩叫声哥！也就唬唬你们这些没见过世面的散修！」\n\n满堂安静下来，几双眼睛齐齐看向阔少。',
    choices: [
      {
        label: '慢悠悠搁下茶盏：「哦？我倒不记得多过这么个哥哥」',
        hint: '亮出真名与修为 · 当众拆穿吹牛阔少',
        outcome: {
          text: '你指尖在桌沿轻叩，一缕属于{realm}的沉凝灵压不轻不重地落到邻桌。\n\n那阔少刚要拍案大骂，看清你眉眼气度、又感应到那股压得他喘不过气的真元，脸色「唰」地惨白，嘴唇哆嗦了半晌，「扑通」滑下凳子连声告罪。满楼听客瞬间爆出震天大笑，茶楼掌柜当场免了你今日酒钱，还恭敬奉上一壶灵茶。',
          effects: { reputation: 85, stones: 260, attrs: { 道心: 2, 魅力: 2 }, expPct: 0.18 },
        },
      },
      {
        label: '顺着话头打听他还有什么「内幕」，笑看收场',
        hint: '不动声色 · 既听乐子又涨见闻',
        outcome: {
          text: '你忍着笑，竟像个寻常听客般给他续了杯茶，哄得那阔少越吹越离谱，直到他把自己靠山家底漏得七七八八。临走时你留下一枚刻着你道号的灵石压在杯底，下楼刚拐过街角，便听见二楼传来茶盏摔碎的惨叫。',
          effects: { attrs: { 悟性: 2, 道心: 3 }, reputation: 40, demon: -6 },
        },
      },
    ],
  },

  // 5. 丹师炸炉我顺手救丹（炼丹装逼爽剧）
  {
    id: 'wg_save_furnace',
    title: '随手救丹炉',
    pool: 'world',
    tier: 3,
    weight: 8,
    once: true,
    minRealm: 1,
    maxRealm: 5,
    text: '丹坊当街开炉演丹，一名眼高于顶的年轻丹师见你在门外驻足，嗤笑道：「炼丹讲的是灵火入微，哪是你这种门外汉站着看看就能懂的？别靠太近，熏坏了药气你赔不起！」\n\n话音未落，丹炉底下地火忽地一蹿，炉盖剧烈跳动，黑烟滚滚眼看就要当众炸炉，丹师吓得脸色煞白连退三步！',
    choices: [
      {
        label: '弹指三道灵力封住炉口火眼，强行把废丹救成上品',
        hint: '悟性/丹道检定 · 成功则全场跪服',
        roll: {
          p: 0.5, attrs: { 悟性: 0.014, 神识: 0.01 },
          success: {
            text: '你袖袍轻拂，三缕灵力精准切进地火逆脉，狂暴的火势顷刻温顺如绵羊！片刻后清香炸开半条长街，丹炉里竟滚出三枚圆润透亮的上品灵丹！\n\n那年轻丹师愣在原地，脸红到耳根，老坊主快步迎出拱手深揖，硬塞给你一瓶成丹与厚礼，全场围观修士一片赞叹。',
            effects: { items: ['dahuan_dan'], stones: 420, reputation: 70, lawExp: 32, lawId: 'pill', attrs: { 悟性: 2 } },
          },
          fail: {
            text: '你虽稳住了炉身没让它炸伤路人，炉内药液终究糊了半锅。老坊主仍感激你出手相救，奉上一袋灵石谢礼；那年轻丹师灰溜溜躲进了后堂。',
            effects: { stones: 180, reputation: 25, lawExp: 14, lawId: 'pill' },
          },
        },
      },
      {
        label: '【青崖宗 / 灵云丹阁 / 小绿瓶 / 火灵根】一言点破火候死结，亲自收丹',
        hint: '丹道行家 · 必成且惊艳四座',
        require: 'sect() == "danxia" || sect() == "lingyun_dan" || flag("金手指_绿瓶") || root() == "huo"',
        requireHint: '需丹道宗门、掌天小绿瓶或火灵根',
        outcome: {
          text: '「离火偏了半寸，药气未沉便急着收盖，不炸才怪。」你声音平静，抬手隔空一按，紊乱的地火瞬间乖乖归位。一炷香后炉开丹成，成色比坊主平日炼的还高两成！年轻丹师当场羞得无地自容，老坊主执晚辈礼求教半晌，奉上重礼相送。',
          effects: { items: ['dahuan_dan', 'qiannian_lingcao'], stones: 520, reputation: 95, lawExp: 45, lawId: 'pill', attrs: { 悟性: 3 } },
        },
      },
      {
        label: '退开三步抱臂看戏',
        hint: '免得引火烧身',
        outcome: {
          text: '「轰」的一声闷响，满街焦苦。那傲慢丹师被熏成了黑脸，灰头土脸地钻回后堂。你拍拍衣摆离开，心里倒记下了几分控火忌讳。',
          effects: { lawExp: 10, lawId: 'pill', demon: -3 },
        },
      },
    ],
  },

  // 6. 剑碑留名引动万剑齐鸣
  {
    id: 'wg_sword_cliff_resonance',
    title: '古崖剑碑鸣',
    pool: 'wild',
    tier: 4,
    weight: 8,
    once: true,
    minRealm: 1,
    maxRealm: 6,
    text: '山崖绝壁上立着一面百丈古剑碑，传闻唯有真正悟透剑意之人方能在碑面留痕。十余名宗门真传轮番拔剑劈砍，连碑面石屑都没削下半分，其中一名白袍剑子甩袖嘲弄：「连我都留不下痕，后面的散修就别上去丢人现眼了。」',
    choices: [
      {
        label: '以指代剑，将平生所悟一笔点向石碑',
        hint: '悟性/根骨检定 · 引动崖下古剑共鸣',
        roll: {
          p: 0.48, attrs: { 悟性: 0.012, 根骨: 0.012 },
          success: {
            text: '你甚至没有拔剑，并指朝石碑凌空一划——剑意透石三寸，一道深邃剑痕自碑底直贯碑顶！下一瞬，山崖下沉睡百年的无数残剑竟齐齐发出一声清越龙吟！\n\n那白袍剑子手中的宝剑「嗡」地脱手插地，整个人僵如木鸡，再说不出半句狂话。',
            effects: { lawExp: 50, lawId: 'sword', attrs: { 悟性: 3, 根骨: 2 }, reputation: 90, expPct: 0.3, title: '剑崖留名' },
          },
          fail: {
            text: '你的剑意在碑面留下一道浅痕，虽未引动全崖剑鸣，已压过了先前大半真传。旁人收起轻视，你也从中摸到了几分剑道门槛。',
            effects: { lawExp: 24, lawId: 'sword', reputation: 30, attrs: { 悟性: 1 } },
          },
        },
      },
      {
        label: '【剑修门户 / 戒中老祖 / 剑灵 / 剑客出身】引动本源剑意，一剑斩开古碑禁制',
        hint: '剑道专精 · 必成并得前人剑意灌顶',
        require: 'sect() == "taixuan" || sect() == "zixiao_jian" || flag("金手指_剑老") || flag("器灵") || flag("江湖")',
        requireHint: '需剑修门户、戒中老祖、剑灵或剑客出身',
        outcome: {
          text: '你一步踏前，剑意如潮水倾泄而出。古碑轰然震动，沉封百年的石壳碎裂一角，一缕凝练到极致的古修剑意化作青虹灌入你眉心！满崖数十名剑修的佩剑竟齐刷刷向你低垂致意，那白袍剑子面无血色，抱拳退下石台。',
          effects: { lawExp: 72, lawId: 'sword', attrs: { 悟性: 3, 根骨: 3, 道心: 2 }, reputation: 120, expPct: 0.35, title: '剑崖留名' },
        },
      },
    ],
  },

  // 7. 外门/坊间新秀大比黑马杀穿
  {
    id: 'wg_dark_horse_tourney',
    title: '新秀大比黑马',
    pool: 'sect',
    tier: 3,
    weight: 10,
    once: true,
    minRealm: 0,
    maxRealm: 3,
    require: '(sect() == "taixuan" || sect() == "danxia" || sect() == "zixiao_jian" || sect() == "fanyu_chan" || sect() == "leiyin_dian" || sect() == "lingyun_dan" || sect() == "xinghe_ge" || sect() == "yushou_gu" || sect() == "jiuyou_gui" || sect() == "wuxiang_mo" || sect() == "xuemo") && (char.sectRank || 0) <= 1',
    text: '三年一度的新秀大比开锣。管事看你平日不显山不露水，故意把你排在首轮对阵夺冠热门——内门执事的亲侄，摆明了拿你当垫脚石给对方热身。\n\n擂台上那骄子抱臂挑眉：「自己滚下台去，省得待会儿躺着让人抬下去难看。」',
    choices: [
      {
        label: '踏上擂台，一战定胜负',
        hint: '斗法 · 掀翻内定热门，夺大比头筹',
        combat: {
          enemy: 'cultivator',
          matchRealm: 'player',
          scaleMult: 1.05,
          nonLethal: true,
          isDemon: false,
          displayName: '执事亲侄·夺冠热门',
          win: {
            text: '三招拆解对方成名杀招，最后一掌干脆利落将人轰下青石擂台！\n\n高台上的管事脸色铁青，主座长老却抚须朗笑，当众把头名玉匣与丰厚贡献颁给你！台下弟子齐声喝彩，从此再没人敢把你当垫脚石。',
            effects: { contribution: 450, stones: 480, reputation: 110, expPct: 0.35, attrs: { 道心: 3, 根骨: 2 }, items: ['pozhang_dan'], counter: { arena_win: 1 } },
            log: '新秀大比以黑马之姿掀翻热门夺魁',
          },
          lose: {
            text: '你虽惜败半招，却把内定热门逼出了压箱底的保命符，满场无人再敢小看你。长老赛后私下送来一瓶疗伤丹与贡献以示嘉许。',
            effects: { contribution: 160, items: ['liaoshang_dan'], expPct: 0.18, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '先礼后兵，在台上把管事暗箱排签的事当众挑明',
        hint: '智取 · 逼高台重抽签位',
        outcome: {
          text: '你登台不急着动手，朗声把管事私改签筒的破绽一一指明。高台长老怒而彻查，当场撤了那管事的差事，重新排签后你稳稳杀进前三，得了赏赐又没结死仇。',
          effects: { contribution: 280, stones: 260, reputation: 65, attrs: { 悟性: 2, 道心: 2 } },
        },
      },
    ],
  },

  // 8. 长老争徒名场面
  {
    id: 'wg_elders_fight_for_you',
    title: '诸峰争徒',
    pool: 'sect',
    tier: 4,
    weight: 9,
    once: true,
    minRealm: 1,
    maxRealm: 4,
    require: '(sect() == "taixuan" || sect() == "danxia" || sect() == "zixiao_jian" || sect() == "fanyu_chan" || sect() == "leiyin_dian" || sect() == "lingyun_dan" || sect() == "xinghe_ge" || sect() == "yushou_gu" || sect() == "jiuyou_gui" || sect() == "wuxiang_mo" || sect() == "xuemo") && (char.sectRank || 0) <= 2',
    text: '大殿校艺结束，你方才展露的灵力纯度与悟性让高台三位长老齐齐变色！\n\n剑峰长老一拍扶手：「这苗子筋骨清奇，合该入我门下！」丹堂长老立刻吹胡子瞪眼：「胡说！此人神识沉稳，分明是百年难遇的炼丹胚子！」阵堂执事也不甘示弱，直接甩出一枚珍稀玉简抢人。\n\n满殿同门看得眼珠子都要掉下来——平时求见一面都难的大人物，今日竟为抢你吵成一团！',
    choices: [
      {
        label: '向剑峰/战堂长老行礼，求一件护身重宝与攻伐心得',
        hint: '主攻伐 · 根骨与剑道/雷道法则大涨',
        outcome: {
          text: '剑峰长老大喜过望，得意地斜了另外两位一眼，当场赐下一笔丰厚贡献与淬体丹药，还亲自为你指点了一夜杀伐要诀。',
          effects: { contribution: 520, stones: 380, attrs: { 根骨: 3, 道心: 2 }, lawExp: 42, lawId: 'sword', reputation: 80 },
        },
      },
      {
        label: '向丹堂/阵堂长老行礼，求丹方灵草与秘法指点',
        hint: '主底蕴 · 悟性与灵丹资源丰厚',
        outcome: {
          text: '丹堂长老笑得合不拢嘴，直接掏出私藏的千年灵草与破障丹塞进你怀里，又拉着你讲了整整三日火候与推演之道。',
          effects: { contribution: 480, items: ['pozhang_dan', 'qiannian_lingcao'], attrs: { 悟性: 3, 神识: 2 }, lawExp: 42, lawId: 'pill', reputation: 80 },
        },
      },
      {
        label: '拱手微笑：「晚辈愿博采众长，不知三位前辈可愿各自赐教一二？」',
        hint: '魅力/悟性检定 · 全都要！',
        roll: {
          p: 0.45, attrs: { 魅力: 0.015, 悟性: 0.012 },
          success: {
            text: '三位长老愣了一瞬，旋即齐声大笑：「好个贪心的小滑头，倒有几分大宗师气象！」三人各不相让，竟同时甩出见面礼，满殿弟子羡慕得眼睛发红。',
            effects: { contribution: 680, stones: 520, items: ['pozhang_dan'], attrs: { 悟性: 2, 根骨: 2, 魅力: 2 }, reputation: 120, expPct: 0.25 },
          },
          fail: {
            text: '三位长老相视一笑，各自记下你的胆色，统一由大殿按规矩赐下一份重赏，没让你白跑一趟。',
            effects: { contribution: 360, stones: 300, reputation: 50, attrs: { 道心: 2 } },
          },
        },
      },
    ],
  },

  // 9. 黑巷截胡反杀局（扮猪吃虎反打劫）
  {
    id: 'wg_alley_counter_rob',
    title: '暗巷反打劫',
    pool: 'world',
    tier: 3,
    weight: 9,
    once: true,
    minRealm: 1,
    maxRealm: 5,
    text: '刚出坊市后街，三名蒙面散修悄无声息堵住巷口，领头刀疤汉子舔了舔刀锋冷笑：「哥几个盯你半天了！乖乖把储物袋交出来，饶你留条全尸！」\n\n你打量了一圈他们虚浮的灵压，忍不住失笑——这帮人怕是挑软柿子挑瞎了眼。',
    choices: [
      {
        label: '「巧了，我正缺灵石，把你们的储物袋交出来罢」',
        hint: '斗法 · 反手打劫劫匪',
        combat: {
          enemy: 'rogue',
          matchRealm: 'player',
          scaleMult: 0.92,
          displayName: '暗巷刀疤劫修',
          win: {
            text: '刀疤汉子才交手两合便吓破了胆，哭爹喊娘丢下三个鼓囊囊的储物袋连滚带爬逃进了夜色。你掂了掂意外之财，感叹这帮劫修真是及时雨。',
            effects: { stones: 620, items: ['huiling_dan', 'huxin_fu'], reputation: 35, expPct: 0.22, counter: { faceslap_wins: 1 } },
          },
          lose: {
            text: '三人联手配合颇为老辣，你见讨不到便宜，甩出一道灵光逼退对方，翻墙脱身离去。',
            effects: { hp: -40, attrs: { 神识: 1 } },
          },
        },
      },
      {
        label: '直接放出全部修为威压，问他们还劫不劫',
        hint: '高阶震慑 · 不战而屈人之兵',
        require: 'realm >= 2 || char.attrs.道心 >= 26',
        requireHint: '需结丹以上或道心 ≥ 26',
        outcome: {
          text: '你一步向前，凝实灵压轰然砸落窄巷，青石板瞬间咔嚓裂开！三名劫修手里的钢刀「当啷」落地，齐刷刷跪倒磕头，主动把身上值钱的灵石和丹药全掏出来孝敬，连滚带爬逃得没了影。',
          effects: { stones: 520, items: ['liaoshang_dan'], reputation: 50, attrs: { 道心: 2 }, counter: { flex_wins: 1, faceslap_wins: 1 } },
        },
      },
    ],
  },

  // 10. 旧地重游·当年看门狗（衣锦还乡爽点）
  {
    id: 'wg_return_doorkeeper',
    title: '旧楼易主客',
    pool: 'world',
    tier: 4,
    weight: 8,
    once: true,
    minRealm: 2,
    maxRealm: 7,
    require: 'year() <= 80',
    revealsRealm: true,
    text: '路过城东那座雕梁画栋的大酒楼，你脚步微顿——早年你还是炼气小修时，只因衣衫寒酸，被这里的掌柜与少东家当众轰出门槛。\n\n今日你步入大堂，还没开口，新换的账房一眼瞥见你周身深不可测的{realm}气象，脸色骤变，连滚带爬奔进后堂通报。片刻后，当年那个趾高气昂的掌柜竟端着最贵的灵茶，颤巍巍弯腰迎了出来。',
    choices: [
      {
        label: '在当年被赶出的那张末桌坐下，慢慢喝完这盏茶',
        hint: '举重若轻 · 道心大涨，满楼敬畏',
        outcome: {
          text: '你没提半句旧账，只安安静静在门边末桌坐下，抿了口茶笑道：「如今这茶，倒比当年热乎些。」\n\n那掌柜额头冷汗直淌，当场把一匣珍藏灵材双手奉上赔罪，连后堂缩着不敢露面的少东家都托人递出厚礼求饶。满楼宾客交头接耳，无不感叹三十年河东河西。',
          effects: { stones: 720, reputation: 95, attrs: { 道心: 4 }, demon: -10, counter: { faceslap_wins: 1 } },
        },
      },
      {
        label: '让当年轰人的少东家亲自出来赔礼，再谈楼里的生意',
        hint: '有仇必报 · 赚一笔厚礼与名声',
        outcome: {
          text: '不过半盏茶工夫，那少东家便硬着头皮被家丁架了出来，在满堂宾客面前对你躬身行了大礼，又连赔三袋灵石与一枚上好丹药。你点头收下，拂袖离去——当年的那口闷气，今日彻底吐了个干干净净。',
          effects: { stones: 980, items: ['dahuan_dan'], reputation: 75, attrs: { 道心: 2 }, counter: { faceslap_wins: 1 } },
        },
      },
    ],
  },

  // 11. 天骄赌斗·一招定胜负
  {
    id: 'wg_one_move_bet',
    title: '三招之赌',
    pool: 'wild',
    tier: 4,
    weight: 8,
    once: true,
    minRealm: 2,
    maxRealm: 6,
    text: '古道凉亭前围满看客。一名自诩五域同阶无敌的世家天骄正横剑而立，见你气度不凡便抬剑一指：「听说阁下近来颇有薄名？敢不敢赌一局——同境之内，你若能接住我三招不退，这枚破境灵丹与千块灵石归你！」',
    choices: [
      {
        label: '「不必三招，你若能接我一招，算我输」',
        hint: '斗法 · 极尽狂傲，赢了名动五域',
        combat: {
          enemy: 'sword_rogue',
          matchRealm: 'player',
          scaleMult: 1.08,
          nonLethal: true,
          isDemon: false,
          displayName: '狂傲世家天骄',
          win: {
            text: '话音未落，你已欺身抢攻！凌厉剑气势如破竹，硬生生把这位天骄的成名绝学连人带剑轰出凉亭三丈外！\n\n全场死寂一瞬，旋即沸腾。那天骄半跪在青石地上，盯着震裂虎口的长剑久久说不出话，最后哑着嗓子把赌注双手奉上：「我输得心服口服。」',
            effects: { stones: 1000, items: ['pozhang_dan'], reputation: 140, expPct: 0.35, attrs: { 道心: 3, 根骨: 2 }, counter: { faceslap_wins: 1, flex_wins: 1 } },
            log: '凉亭赌斗力压世家天骄，名动坊间',
          },
          lose: {
            text: '对方不愧世家倾力培养的天骄，三招之内剑势绵密如潮。你退后半步抱拳认负，对方倒也守信，未加羞辱，反赠你半瓶伤药相约他日再战。',
            effects: { items: ['liaoshang_dan'], expPct: 0.2, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '稳扎稳打接下三招，不争虚名只拿彩头',
        hint: '根骨/防御稳接 · 拿丹走人',
        roll: {
          p: 0.58, attrs: { 根骨: 0.012, 道心: 0.01 },
          success: {
            text: '你不动声色稳守中宫，任对方剑光如雨，硬是纹丝未动接足三招。第三招落定，你脚下青砖未裂半分，抬手微笑：「承让。」那天骄神色复杂，爽快奉上赌注。',
            effects: { stones: 1000, items: ['pozhang_dan'], reputation: 80, attrs: { 根骨: 2, 道心: 2 } },
          },
          fail: {
            text: '第三招剑气太烈，你终究滑退了半步。虽失彩头，交手一场反让你摸清了不少高阶剑招的换气规律。',
            effects: { expPct: 0.22, lawExp: 20, lawId: 'sword' },
          },
        },
      },
    ],
  },

  // 12. 大能茶席·平起平坐（后期阶层跃迁爽感）
  {
    id: 'wg_grandmaster_seat',
    title: '高台留座',
    pool: 'world',
    tier: 5,
    weight: 9,
    once: true,
    minRealm: 3,
    maxRealm: 12,
    text: '五域大宗与州府联合设宴，昔日你连门槛都够不着的高台主位，如今竟有执事亲自捧着烫金请柬登门相邀。\n\n你步入会场时，席间原本喧闹的数十位筑基、结丹修士齐齐停声起身行礼，主座旁那张空置的紫檀太师椅，正明明白白为你留着。',
    choices: [
      {
        label: '从容落座主宾位，与诸方大修共议五域灵脉分配',
        hint: '大能气象 · 声望、灵石与法则感悟大丰收',
        outcome: {
          text: '你坦然坐上主宾席，几句点拨便定下三处灵脉的归属，连一向强硬的门阀族老都频频颔首附和。散席时，诸方势力各呈厚礼结交——从青石镇微末一步步走到今日，你终于成了定规矩的人。',
          effects: { stones: 2400, reputation: 180, expPct: 0.35, lawExp: 55, attrs: { 道心: 3, 魅力: 2 } },
        },
      },
      {
        label: '顺手提携席末一名被旁人冷落的寒门年轻散修',
        hint: '念旧提携 · 善缘业力与道心双收',
        outcome: {
          text: '你一眼瞥见角落里那个拘谨的年轻散修，像极了当年刚入道的自己。你当众唤他过来敬了半盏灵茶，又随手指点了两句吐纳关窍。席间原本冷眼待他的管事们瞬间换了笑脸，你也只觉心头通透无比。',
          effects: { karma: 40, reputation: 160, attrs: { 道心: 5 }, demon: -12, expPct: 0.28, lawExp: 35 },
        },
      },
    ],
  },

  // 13. 通远商会高价拍品出城遭截杀（替代旧世界 wn_ambush_1，100% 宁朝五域专名与同境匹配）
  {
    id: 'wg_auction_ambush',
    title: '财不露白·暗巷截杀',
    pool: 'branch',
    tier: 4,
    weight: 0,
    text: '你刚拍下奇珍走出通远商会侧门，长巷前后便无声落下三道蒙面人影，领头劫修冷笑拔刀：「刚才在拍场里一掷千金，好大的派头！乖乖把拍品连同储物袋留下来，饶你全尸！」',
    choices: [
      {
        label: '冷笑迎战，连这帮劫修的家当一并收下',
        hint: '同境实战 · 胜则反捞一笔横财与声望',
        combat: {
          enemy: 'blade_rogue',
          matchRealm: 'player',
          scaleMult: 0.98,
          displayName: '暗巷蒙面劫修',
          win: {
            text: '刀光散尽，领头劫修惨叫倒地，余党作鸟兽散。你顺手收走对方储物袋，拍拍衣袖从容出城——敢在通远商会门口截胡，活该赔了夫人又折兵。',
            effects: { stones: 460, reputation: 45, expPct: 0.16, counter: { faceslap_wins: 1 } },
            returnTo: 'cityHub',
          },
          lose: {
            text: '对方人多势众又早有埋伏，你拼着受了轻伤冲出重围，拍品虽保住，人却狼狈退回了闹市。',
            effects: { hp: -40, injury: 1 },
            returnTo: 'cityHub',
          },
        },
      },
      {
        label: '【龟息藏锋 / 天机因果镜】早已识破尾随，反手把州府巡卫引过来',
        hint: '机缘专属 · 不费吹灰之力看劫修落网',
        require: '(flag("金手指_苟道") && !flag("金手指_已落幕")) || (flag("金手指_天机镜") && (!flag("金手指_已落幕") || flag("金手指_因果融魂")))',
        requireHint: '需未落幕的龟息藏锋诀或天机因果镜（含因果融魂）',
        outcome: {
          text: '你早在出门前便察觉异动，故意绕进州府巡夜必经的暗街。那几名劫修才亮出兵刃，巷口火把齐明，巡城修士瞬间将他们堵个正着！你趁乱安然离去，拍品分毫无损，还白赚了一桩举报赏银。',
          effects: { stones: 320, reputation: 40, attrs: { 道心: 1 } },
          returnTo: 'cityHub',
        },
      },
      {
        label: '甩出百块灵石扰乱视线，催动身法脱身',
        hint: '破财免灾 · 稳妥保住高价拍品',
        cost: { stones: 100 },
        outcome: {
          text: '你挥手撒出一把灵石碎光晃住对方目光，借巷道拐角迅速遁入闹市人流。虽破费百石，高价拍下的珍宝丝毫未损。',
          effects: { demon: -2 },
          returnTo: 'cityHub',
        },
      },
    ],
  },
];
