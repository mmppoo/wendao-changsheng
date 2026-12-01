/**
 * 十大五域纪元大事件（v9.5 · 第 120 年至第 9995 年）：
 * 填补第一纪元万年长河中的五域史诗节点，闭关期间亦会以飞剑传书/天地异象惊动出关。
 * 每桩大事件均接入轮回手札（known / rewrite）与真仙之后「仙道试炼」体系；严守宁朝五域专名，零旧世界禁用词。
 */
export const EPOCH_EVENTS = [
  {
    id: 'ep_01_dongling_vein',
    title: '东岭灵矿之争',
    text: '一道急促的飞剑传书破空而至：铜谷深处崩开一条沉埋千年的主灵矿脉，地气直冲斗牛。东岭几家老宗门与州府矿监剑拔弩张，三方已约定在矿心古台定夺开采权，五域筑基、结丹散修闻风蜂拥而去。',
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '亲赴矿心争锋，强夺灵脉主份',
        hint: '斗法 · 胜则赢取重宝并改写东岭矿规',
        combat: {
          enemy: 'blade_rogue',
          displayName: '矿盟执刃长老',
          desc: '手持玄铁重刃的东岭矿盟主事，一身凌厉煞气。',
          win: {
            text: '你在矿心古台三合震退执刃长老，诸宗与矿监皆失声敛容。众人当场重新画押立契：东岭灵脉分三成予散修共采，矿主亲奉千年灵草与玄铁相谢。',
            effects: {
              stones: 2600,
              reputation: 90,
              karma: 18,
              items: ['qiannian_lingcao', 'xuantie', 'juling_dan'],
              rewrite: '你在东岭灵矿之争中镇压诸方，立下散修共采之约，铜谷百载少却无数血战。',
              flag: { '大事件_东岭灵矿': true },
            },
          },
          lose: {
            text: '矿盟护阵比预料中凶险，你负伤抽身退回外围，眼看主脉被几家大宗瓜分殆尽。',
            effects: { hpPct: -0.05, injury: 1, demon: 4, stones: 320 },
          },
        },
      },
      {
        label: '凭前世手札先机，暗寻塌方偏脉',
        hint: '轮回手札先知 · 避开血斗直取灵髓',
        require: 'known("EP01.dongling_vein")',
        outcome: {
          text: '你记得前世手札记下的那条塌方暗巷——趁三方在古台对峙，你悄然掘开西侧偏脉，取走整块未曾蒙尘的磁砂原晶与数株古草，不沾半分血气。',
          effects: {
            stones: 2200,
            attrs: { 气运: 2, 悟性: 1 },
            items: ['xingchen_sha', 'qiannian_lingcao'],
            rewrite: '你凭前世手札先一步掘开铜谷偏脉，化解了后来一场差点炸毁整座矿洞的灵火地爆。',
            flag: { '大事件_东岭灵矿': true },
          },
        },
      },
      {
        label: '按兵不动，继续闭关静修',
        hint: '独善其身 · 无险无伤，错失矿脉重利',
        outcome: {
          text: '你收起飞剑传书，未踏出洞府半步。数月后风闻传来：东岭诸宗血战七日方分胜负，矿脉大半被大宗封禁，散修只分得些许残渣。',
          effects: { attrs: { 道心: 1 }, expPct: 0.08 },
        },
      },
    ],
    history: {
      key: 'EP01.dongling_vein',
      domain: null,
      regions: [],
      window: [115, 145],
      baseline: '东岭铜谷掘出主灵矿脉，诸宗血战七日后瓜分矿脉，散修被逐出矿区。',
      major: true,
      minRealm: 1,
    },
  },

  {
    id: 'ep_02_chixia_outer',
    title: '赤霞外墟初开',
    text: '西陲大漠一夜狂风不止，流沙退去三十里，露出一座埋藏数千载的赤霞外墟残殿！古殿青铜阵门自行裂开一线，灵光冲霄百里，五域结丹真人与元婴老祖纷纷架遁光赶赴沙州。',
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '闯入外墟古殿，硬破守殿傀儡',
        hint: '斗法 · 赢取法则残片与化婴灵药',
        combat: {
          enemy: 'ancient_puppet',
          displayName: '赤霞外殿铜傀',
          desc: '以西陲磁砂铸成的古修守殿傀儡，挥戟带起漫天红雾。',
          win: {
            text: '铜傀轰然散作一地磁砂！你步入偏殿石室，从供案上收起一枚尚带余温的法则残片与古丹玉瓶，并将殿门残阵拓印留予后人。',
            effects: {
              stones: 6500,
              reputation: 140,
              lawExp: 70,
              items: ['faze_canpian', 'huaying_dan', 'xingchen_sha'],
              rewrite: '你首破赤霞外墟铜傀并拓印残阵，五域散修自此得以窥见赤霞旧法一角。',
              flag: { '大事件_赤霞外墟': true },
            },
          },
          lose: {
            text: '古殿残阵骤然合拢，你被一道赤光震出沙海，只来得及顺手捞起一把散落磁砂。',
            effects: { hpPct: -0.05, injury: 1, items: ['xingchen_sha'] },
          },
        },
      },
      {
        label: '在殿外参悟残碑阵纹，借机悟道',
        hint: '悟性/神识受益 · 稳中求进',
        outcome: {
          text: '你避开殿内惨烈厮杀，立在十里外静观赤霞残碑上的古阵流转，三昼夜后竟生出一股清朗道韵。',
          effects: {
            lawExp: 55,
            attrs: { 悟性: 2, 神识: 2 },
            reputation: 45,
            flag: { '大事件_赤霞外墟': 'observe' },
          },
        },
      },
      {
        label: '冷眼旁观，不涉西陲死局',
        hint: '独善其身 · 保全自身精气',
        outcome: {
          text: '你合目吐纳，任由沙州风波远去。后来坊间盛传外墟仅开七日便被黄沙吞没，折损了十余位结丹真人。',
          effects: { attrs: { 道心: 2 }, demon: -4 },
        },
      },
    ],
    history: {
      key: 'EP02.chixia_outer',
      domain: null,
      regions: [],
      window: [285, 325],
      baseline: '西陲赤霞外墟短暂现世七日，诸派死伤惨重后被流沙重新掩埋。',
      major: true,
      minRealm: 2,
    },
  },

  {
    id: 'ep_03_ning_fall',
    title: '鼎祚终歇·宁朝易代',
    text: (s) => `中州宁京传来惊天钟鸣——承祚近五百载的宁朝气数耗尽、宗室绝嗣，府库空虚之下皇城护阵崩裂，各地藩镇与门阀各自割据。旧朝内廷供奉趁乱私启镇国秘库，欲毁城抽脉而走，百姓与城中低阶修士危在旦夕！${s.char?.originId === 'royal' ? '\n\n你袖中那枚早年离京时带出的宫禁旧玉牌骤然发烫——萧氏宗室凋零殆尽，如今普天之下还流着宁朝天家血脉的人，唯余踏入仙途的你这一脉。' : ''}`,
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '入宁京截杀叛离供奉，保住城脉民命',
        hint: '斗法 · 大功德与皇室秘藏，改写中州易代史',
        combat: {
          enemy: 'crimson_sword',
          displayName: '镇库血衣供奉',
          desc: '宁朝末代内廷供奉，正催动阵盘欲抽干宁京护城灵脉。',
          win: {
            text: '你一剑斩断血衣供奉手中的抽脉阵盘！宁京灵脉免于崩毁，城中十万生民幸免屠戮。新立诸侯与坊间百姓为你立生祠，旧朝秘库中一卷古方亦落入你手。',
            effects: {
              stones: 14000,
              reputation: 260,
              karma: 90,
              attrs: { 道心: 4, 气运: 2 },
              items: ['huashen_dan', 'yanshou_dan'],
              rewrite: '宁朝鼎祚终歇之际，你斩断抽脉邪阵保全宁京灵脉与十万生民，史官大书特书。',
              flag: { '大事件_宁朝易代': true },
            },
          },
          lose: {
            text: '血衣供奉拼死引爆残阵脱身，你虽拼力护住外城一角，仍受了不轻内伤。',
            effects: { hpPct: -0.05, injury: 2, karma: 25, reputation: 60 },
          },
        },
      },
      {
        id: 'ep03_royal_decree',
        label: (s) => (s.char?.gender === '女'
          ? '亮出宫禁玉牌，以本宫之名执掌护城大阵、开库安民'
          : '亮出宫禁玉牌，以本王之名执掌护城大阵、开库安民'),
        hint: '皇嗣专属',
        require: 'char.originId == "royal"',
        requireHint: '需失宠皇嗣出身',
        outcome: {
          text: (s) => {
            const selfRef = s.char?.gender === '女' ? '本宫' : '本王';
            return `你踏空立于破碎的皇城丹墀之上，翻手亮出皇室宗亲玉牌！正欲私吞秘库的内廷供奉见血脉正统亲临、修为更是深不可测，骇得当场伏地叩首。\n\n「宁朝气数既尽，${selfRef}不争这人间龙椅；但城中十万百姓与百里地脉，谁敢动一分，杀无赦！」\n\n你以皇室秘印锁死护城灵脉，将内库积粮尽数散予京畿黎庶，只取走先祖留下的修行秘藏，令五百年王朝体面落幕、兵不血刃完成易代。`;
          },
          effects: {
            stones: 18000,
            reputation: 340,
            karma: 110,
            attrs: { 道心: 6, 魅力: 4 },
            items: ['huashen_dan', 'yanshou_dan'],
            rewrite: '你以宁室末裔仙修之身重定护城大阵、散库安民，令宁朝五百年鼎祚体面禅代、全城无血光之灾。',
            flag: { '皇嗣护祚': true, '大事件_宁朝易代': true },
          },
        },
      },
      {
        label: '召集观星台与旧廷清流，封护城阵枢并抢救百年图籍',
        hint: '儒臣官属专属',
        require: 'char.originId == "scholar" || sect() == "wanxiang" || sect() == "qingyun"',
        requireHint: '需落榜书生出身，或任职宁京客卿、观星台',
        outcome: {
          text: '你熟知宁京六部巷道与大观星台地底阵脉，当即联手留守的观星台司辰、旧廷客卿与太学清流，从外围九处副枢反锁镇国秘库！叛离供奉抽脉不成仓皇遁走，你则率众将史馆典籍、五域水文星图与秘库古丹完好封存移交新立公所，护住了中州百年文脉不断。',
          effects: {
            stones: 15000,
            reputation: 280,
            karma: 95,
            lawExp: 65,
            attrs: { 悟性: 4, 神识: 3 },
            items: ['huashen_dan', 'faze_canpian'],
            rewrite: '你串联观星台与旧廷清流反锁宁京阵枢，保全五百年史馆星图与全城灵脉，开中州公议治城之先。',
            flag: { '大事件_宁朝易代': true, '护存旧典': true },
          },
        },
      },
      {
        label: '借前世记忆直取旧朝秘库遗珍',
        hint: '轮回手札先知 · 先一步接管内库古籍',
        require: 'known("EP03.ning_fall")',
        outcome: {
          text: '你早知乱局起于何刻，提前一日封锁秘库暗道，不仅拦下抽脉之祸，更从容收走库中珍藏的延寿宝丹与古修玉简。',
          effects: {
            stones: 16000,
            karma: 45,
            reputation: 180,
            items: ['huashen_dan', 'faze_canpian'],
            rewrite: '你未战先封宁京暗道，令宁朝易代免于灵脉焚毁，中州百年早复元气。',
            flag: { '大事件_宁朝易代': true },
          },
        },
      },
      {
        label: '世俗王朝兴废与我何干，封门避世',
        hint: '独善其身 · 心魔微动但免于战祸',
        outcome: {
          text: '你关上山门静看中州烽烟起落。半载之后新朝定鼎，而宁京旧城地脉受损，中州灵气沉寂了整整一甲子。',
          effects: { expPct: 0.14, demon: 3 },
        },
      },
    ],
    history: {
      key: 'EP03.ning_fall',
      domain: null,
      regions: [],
      window: [465, 505],
      baseline: '宁朝气数终歇，末代供奉抽脉逃遁，宁京地脉受损、中州动荡数载。',
      major: true,
      minRealm: 2,
    },
  },

  {
    id: 'ep_04_lingchao_elders',
    title: '灵潮初兴·遗老出世',
    text: '第八百五十年前后，五域天地灵气轰然跃过充沛之槛！沉眠于群峰古墓与沙州地宫的数位旧纪元遗老同时破棺苏醒，联名向当代诸宗发下「古礼诏书」，要当代修士让出半数灵脉洞天！',
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '赴玄衡群峰论道立威，正面迎战古修遗老',
        hint: '斗法 · 胜则压服旧纪元遗老，赢海量法则感悟',
        combat: {
          enemy: 'sword_phantom',
          displayName: '旧纪元苏醒遗老',
          desc: '自古棺中苏醒的苍颜剑修，举手投足皆是数百年前失传的凌厉古法。',
          win: {
            text: '你在群峰绝壁之上压过旧纪元遗老三招！苍颜古修长叹收剑，当众焚毁古礼诏书：「既当代有此等英杰，旧规自当随尘土去。」满座诸宗无不折服！',
            effects: {
              stones: 28000,
              reputation: 420,
              lawExp: 140,
              attrs: { 道心: 4, 悟性: 3 },
              items: ['xukong_jing', 'faze_canpian'],
              rewrite: '灵潮初兴之年，你在玄衡群峰力压苏醒的旧纪元遗老，护住当代五域灵脉自主。',
              flag: { '大事件_遗老出世': true },
            },
          },
          lose: {
            text: '古修底蕴深不可测，你虽未丧命却被剑意震退十里，只得看着各大道统忍痛割让三成灵脉。',
            effects: { hpPct: -0.05, injury: 2, lawExp: 55, reputation: 80 },
          },
        },
      },
      {
        label: '与遗老坐而论道，以古换今求取真解',
        hint: '道心/悟性/法则校验 · 免动干戈换取古法传承',
        roll: {
          expr: 'max(0.20, min(0.95, 0.25 + (char.attrs.道心 + char.attrs.悟性 + maxLaw() * 15 - 95) * 0.012))',
          success: {
            text: '你与遗老对坐三昼夜，将当代数百年新法与旧纪元秘诀逐一印证。遗老大悦，不仅收回夺脉之念，更赠你一枚虚空晶作证道之礼。',
            effects: {
              lawExp: 130,
              reputation: 320,
              attrs: { 悟性: 3, 道心: 3 },
              items: ['xukong_jing'],
              rewrite: '你以三日论道化解古今修士之争，旧纪元遗老归隐授徒，五域迎来灵潮盛象。',
              flag: { '大事件_遗老出世': true },
            },
          },
          fail: {
            text: '遗老嫌你道行火候尚浅，拂袖离去。不过三日旁听仍让你窥见不少上古法则脉络。',
            effects: { lawExp: 65, attrs: { 悟性: 1 }, flag: { '大事件_遗老出世': 'talk_fail' } },
          },
        },
      },
      {
        label: '敛息藏锋，趁灵潮暴涨加紧闭关',
        hint: '独善其身 · 借首波灵潮猛涨修为',
        outcome: {
          text: '你未理会古今纷争，趁天地灵气骤涨闭门吞吐灵潮。数年后出关，诸宗已与遗老划界而治。',
          effects: { expPct: 0.25, attrs: { 道心: 1 } },
        },
      },
    ],
    history: {
      key: 'EP04.lingchao_elders',
      domain: null,
      regions: [],
      window: [840, 890],
      baseline: '灵潮初兴，旧纪元化神遗老苏醒夺脉，当代诸宗被迫割让三成灵山。',
      major: true,
      minRealm: 3,
    },
  },

  {
    id: 'ep_05_earth_rift',
    title: '地脉裂隙·千年魔劫',
    text: '玄衡群峰与东岭交界处大地轰然裂开百里深壑！积蓄千年的地底崩脉怨煞如黑潮喷涌，所过之处灵草枯死、护山大阵寸寸龟裂，五域发出最高等级的「万宗驰援令」！',
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '孤身杀入裂隙阵眼，斩灭魔潮首恶',
        hint: '斗法 · 极险，胜则获悟道果、大功德与历史改写',
        combat: {
          enemy: 'void_fiend',
          displayName: '裂隙蚀脉魔尊',
          desc: '自地脉深壑爬出的漆黑魔物，吞噬了整条东岭支脉的灵气。',
          win: {
            text: '你在裂隙最深处以大道法则碾碎蚀脉魔尊，亲手补全崩裂的护脉大阵！黑潮退散，天地功德垂落如雨，裂隙核心竟凝出一枚罕见悟道果！',
            effects: {
              stones: 55000,
              reputation: 650,
              karma: 160,
              lawExp: 180,
              items: ['dao_fruit', 'faze_canpian'],
              rewrite: '千年魔劫爆发之际，你孤身入隙斩灭魔尊、重续东岭地脉，救五域生灵百万。',
              flag: { '大事件_千年魔劫': true },
            },
          },
          lose: {
            text: '魔潮反扑之威骇人听闻，你拼死拖住魔尊三刻后撤出裂隙，虽受重创却替后方诸宗争得结阵之机。',
            effects: { hpPct: -0.05, injury: 2, karma: 60, reputation: 180, demon: 8 },
          },
        },
      },
      {
        label: '循《灵脉潮汐考》与罗盘偏角，直封地底虹吸残枢！',
        hint: '罗盘真解专属',
        require: 'flag("洞悉灵脉潮汐")',
        requireHint: '需先勘破「偏东半格的罗盘」洞悉灵脉潮汐',
        outcome: {
          text: '五域诸宗皆在百里裂隙表层苦战黑潮，唯独你展开早年合参三方底册绘出的《灵脉潮汐考》，循着盘针偏东半格锁定的死穴直潜东岭地底三千丈！\n\n果然，魔潮源头正是赤霞旧府残留的一座虹吸阵枢阀门崩脱！你连下九枚镇脉阵钉锁死阀门，漫天黑潮不过半日便断源溃散，被截留的先天灵机在阵眼凝成一枚晶莹悟道果与一块纯净虚空晶！',
          effects: {
            stones: 60000,
            reputation: 720,
            karma: 180,
            lawExp: 220,
            attrs: { 悟性: 4, 神识: 4 },
            items: ['dao_fruit', 'xukong_jing'],
            rewrite: '千年魔劫初起，你凭灵脉潮汐先机直封东岭地底虹吸残枢，半日平定魔潮，百里灵壤毫发无伤。',
            flag: { '大事件_千年魔劫': true },
          },
        },
      },
      {
        label: '在外围布阵镇压支脉，护住一方安宁',
        hint: '稳健抗劫 · 功德与阵道法则双收',
        outcome: {
          text: '你立于裂隙外围十里，连布七重锁灵大阵挡下漫溢煞气。半载血战过后魔潮终被诸宗合力封堵，你名列功勋碑前茅。',
          effects: {
            stones: 22000,
            reputation: 280,
            karma: 70,
            lawExp: 110,
            lawId: 'array',
            items: ['faze_canpian'],
            flag: { '大事件_千年魔劫': 'defend' },
          },
        },
      },
      {
        label: '固守自家洞府，不入死劫漩涡',
        hint: '独善其身 · 保命但地脉受损、心境微染煞气',
        outcome: {
          text: '你开启洞府全部禁制隔绝外界煞风。待魔劫平息，东岭与玄衡交界三百里沦为焦土，五域元气大伤。',
          effects: { demon: 6, expPct: 0.12 },
        },
      },
    ],
    history: {
      key: 'EP05.earth_rift',
      domain: null,
      regions: [],
      window: [1180, 1250],
      baseline: '玄衡与东岭交界地脉裂隙爆发千年魔劫，三百里灵壤沦为焦土。',
      major: true,
      minRealm: 4,
    },
  },

  {
    id: 'ep_06_chixia_grand',
    title: '第一盛世·赤霞争道',
    text: '第一千五百年，第一纪元天地灵气再临九十鼎盛极巅！埋藏西陲万载的赤霞旧府核心主殿轰然洞开，苍穹之上显出「道果碑」虚影——合体、大乘巨擘自五域四面八方汇聚沙州，共争这一盛世的至高机缘！',
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '踏入核心主殿，力压群雄争夺道果碑',
        hint: '斗法 · 胜则夺天道莲与域外星核，留名盛世之巅',
        combat: {
          enemy: 'old_monster',
          displayName: '赤霞守碑古尊',
          desc: '自旧纪元残留至今的合体巅峰守碑大修，周身流沙化作千重杀阵。',
          win: {
            text: '你于赤霞主殿万众瞩目之下震退守碑古尊，抬手在道果碑巅刻下自己的名讳！殿顶坠下一株九品天道莲与一枚漆黑灼热的域外星核，五域盛世自此以你为尊！',
            effects: {
              stones: 120000,
              reputation: 980,
              lawExp: 240,
              attrs: { 道心: 5, 悟性: 4, 神识: 4 },
              items: ['tiandao_lotus', 'yuwaixinghe'],
              title: '盛世道魁',
              rewrite: '第一千五百年灵气首登极巅，你在赤霞主殿力压群尊、题名道果碑巅，引领盛世百代风流。',
              flag: { '大事件_赤霞盛世': true },
            },
          },
          lose: {
            text: '守碑古尊的流沙绝阵极为霸道，你激战百余合后退回殿阶，只拾得几片崩落的法则残片。',
            effects: { hpPct: -0.05, injury: 2, lawExp: 120, items: ['faze_canpian'] },
          },
        },
      },
      {
        label: '循三千年剑灵共鸣，入道果碑底收回昔日古剑主躯！',
        hint: '剑灵出身专属',
        require: 'char.originId == "artifact_spirit"',
        requireHint: '需剑灵化人出身',
        outcome: {
          text: '甫一踏入赤霞核心主殿，满殿尘封万载的断刃残兵竟同时朝你俯首悲鸣！守碑古尊骇然变色，尚未出手便见道果碑基座寸寸裂开——一截铭刻太初锋芒的古剑主躯破沙飞出，欢鸣着与你的本命法宝彻底熔铸归一！\n\n三千年前折断的旧身重归完整，你随手一剑划破流沙杀阵，摘下殿心九品天道莲，在群尊敬畏目光中从容离殿！',
          effects: {
            stones: 100000,
            reputation: 920,
            artifactLevel: 2,
            lawId: 'sword',
            lawExp: 260,
            attrs: { 神识: 5, 道心: 5 },
            items: ['tiandao_lotus'],
            title: '古剑归真',
            rewrite: '赤霞主殿洞开之日，你唤醒碑底沉睡三千年的古剑主躯重铸真身，一剑压服沙州群尊。',
            flag: { '大事件_赤霞盛世': true },
          },
        },
      },
      {
        label: '持青石旧族祖传残印，开启赤霞护脉先祖秘殿！',
        hint: '世家出身专属',
        require: 'char.originId == "fallen_clan"',
        requireHint: '需没落世家少主出身',
        outcome: {
          text: '群雄浴血抢夺正殿道果碑之际，你怀中祖宅传下的残印忽与西偏殿古门严丝合缝——原来你那没落于青石镇的家族，竟是昔年因反对竭泽抽脉而被迫东迁的赤霞清流嫡脉！\n\n偏殿石门为你一人洞开，先祖留予后世子孙的九品天道莲与护脉道藏完好如初。当你携古印题名道果碑巅，当年曾轻慢退婚的河洛诸门阀长老尽皆失色俯首！',
          effects: {
            stones: 130000,
            reputation: 1050,
            lawExp: 240,
            attrs: { 道心: 6, 悟性: 4, 气运: 4 },
            items: ['tiandao_lotus', 'faze_canpian'],
            title: '重振旧族',
            rewrite: '你在赤霞主殿开启先祖清流秘藏、重刻旧族名讳于道果碑巅，昔日没落世家一朝冠绝五域。',
            flag: { '大事件_赤霞盛世': true, '世家重光': true },
          },
        },
      },
      {
        label: '借盛世灵潮在殿外采气悟道',
        hint: '稳步进境 · 修为与法则大幅跃升',
        outcome: {
          text: '你盘坐于赤霞主殿十里外的青石坡，任由九十盛世灵潮贯通四肢百骸，对天地大道的体悟一夜千里。',
          effects: {
            expPct: 0.32,
            lawExp: 160,
            attrs: { 悟性: 3, 道心: 2 },
            items: ['faze_canpian'],
            flag: { '大事件_赤霞盛世': 'meditate' },
          },
        },
      },
      {
        label: '远离是非漩涡，闭门潜修',
        hint: '独善其身 · 平稳度过盛世纷争',
        outcome: {
          text: '你未曾踏足西陲半步。数年后风闻传遍五域：赤霞主殿一役惊天动地，数位隐世大能为此陨落流沙之中。',
          effects: { expPct: 0.18, demon: -8 },
        },
      },
    ],
    history: {
      key: 'EP06.chixia_grand',
      domain: null,
      regions: [],
      window: [1480, 1560],
      baseline: '第一千五百年灵气首登极巅，赤霞主殿大开，群雄喋血争夺道果碑。',
      major: true,
      minRealm: 5,
    },
  },

  {
    id: 'ep_07_outer_demon',
    title: '域外天魔叩关',
    text: '第二千四百年，五域盛世灵气如日中天，却招来界外觊觎——北天苍穹轰然撕开千丈漆黑裂隙！一尊身披星铠的「域外天魔将」率漫天魔影压境，大乘与渡劫诸修联手仍节节败退，五域岌岌可危！',
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '腾空迎战域外天魔将，以身镇裂隙！',
        hint: '决死斗法（真仙级强敌）· 胜则点亮金仙试炼「斩杀伐尸」并获九转金仙丹与域外星核',
        combat: {
          enemy: 'outer_demon_general',
          preserveEnemyRealm: true,
          win: {
            text: '天崩地裂的一战持续了整整九昼夜！你一击贯破星铠，将域外天魔将彻底斩灭于北天裂隙之前，漆黑界壁随之弥合！天魔星核化作流光落入你掌心，漫天杀伐劫气反淬你身——金仙试炼「斩杀伐尸」已然功成！',
            effects: {
              stones: 320000,
              reputation: 1800,
              karma: 320,
              lawExp: 320,
              attrs: { 道心: 6, 根骨: 4, 悟性: 4 },
              items: ['yuwaixinghe', 'jiuzhuan_jinxian_dan'],
              title: '镇界斩魔尊',
              rewrite: '第二千四百年域外天魔叩关，你独战苍穹斩灭天魔将、弥合界壁，护五域两千载无外患。',
              flag: { '大事件_天魔叩关': true, '试炼_斩杀伐尸': true },
            },
          },
          lose: {
            text: '域外天魔将的星铠神通恐怖绝伦，你血战重创坠落云端。好在你的拼死阻击拖到了五域大阵合拢，终将魔潮逼退界外。',
            effects: { hpPct: -0.05, injury: 3, reputation: 450, karma: 120, items: ['yuwaixinghe'] },
          },
        },
      },
      {
        label: '主持五域护界大阵，以阵力协同诸修抗魔',
        hint: '稳健参战 · 赢域外星核碎片与大额功德',
        outcome: {
          text: '你坐镇玄衡阵枢，调动五域地脉灵气化作万里光幕，苦撑三月终于配合诸位大能封死北天裂隙，战后拾得一枚坠落的域外星核。',
          effects: {
            stones: 150000,
            reputation: 720,
            karma: 160,
            lawExp: 200,
            items: ['yuwaixinghe', 'dujie_shengdan'],
            rewrite: '你统筹五域护界大阵封死天魔裂隙，令北境免于沦为魔土。',
            flag: { '大事件_天魔叩关': 'array' },
          },
        },
      },
      {
        label: '深藏洞府闭关避劫',
        hint: '独善其身 · 保全自身但天下生灵涂炭',
        outcome: {
          text: '你以重重阵法遮蔽洞府气息。十年后出关，北境千里白骨累累，五域诸宗十去其三。',
          effects: { demon: 10, karma: -40 },
        },
      },
    ],
    history: {
      key: 'EP07.outer_demon',
      domain: null,
      regions: [],
      window: [2380, 2520],
      baseline: '域外天魔将撕裂北天苍穹叩关，五域惨胜封隙，北境千里化作焦土。',
      major: true,
      minRealm: 6,
    },
  },

  {
    id: 'ep_08_great_mofa',
    title: '大末法绝灵劫',
    text: '第四千七百年，第一纪元最残酷的转折降临——天地灵气如决堤之水断崖跌落，直至彻底枯竭归零！五域山川灵脉一夜沉寂，无数大修在枯洞中坐化，凡俗机巧之世随之开启。你立于枯竭的天地之间，清楚感觉到连仙躯都在被漫长绝灵岁月缓缓侵蚀！',
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '以己身大道镇守五域残存灵火，硬抗末法天威！',
        hint: '太乙前置试炼 · 需道心≥140 或已证真仙 · 成则点亮太乙试炼「逆抗末法」',
        require: 'char.attrs.道心 >= 140 || realm >= 9',
        outcome: {
          text: '你不避不退，盘坐于绝灵之巅以一己道心承接漫天枯寂！三十年风霜如刀，经脉几度干涸又自生不灭真意——你竟在无灵之世悟出「内景自生」之理，太乙试炼「逆抗末法」就此功成！',
          effects: {
            reputation: 1400,
            karma: 260,
            lawExp: 360,
            attrs: { 道心: 8, 悟性: 5 },
            lifespan: 400,
            items: ['yuwaixinghe', 'changsheng_guo'],
            rewrite: '大末法绝灵劫至，你以真仙大道护住五域最后三缕灵脉火种，使修道薪火三千年未绝。',
            flag: { '大事件_大末法': true, '试炼_逆抗末法': true },
          },
        },
      },
      {
        label: '凭潮汐先机与异世守恒之理，构筑内景周天引渡五域薪火！',
        hint: '天外或潮汐先机专属',
        require: 'char.originId == "outsider" || flag("洞悉灵脉潮汐")',
        requireHint: '需穿越者出身，或已洞悉灵脉潮汐',
        outcome: {
          text: '天地灵气断崖归零，举世大修皆陷入恐慌枯竭；唯独你早已参透能量守恒与第一纪元灵脉潮汐之理！你不与干涸外境硬争，反将自身丹田识海化作自给自足的「内景小周天」，同时传下引地热、水力与深层封脉的度劫方略，助五域宗门与凡俗新城平稳衔接三千载寒冬——太乙试炼「逆抗末法」水到渠成！',
          effects: {
            reputation: 1600,
            karma: 300,
            lifespan: 480,
            lawExp: 400,
            attrs: { 悟性: 6, 道心: 8 },
            items: ['yuwaixinghe', 'changsheng_guo'],
            rewrite: '大末法降临前夕，你凭潮汐真解与内景周天之法引渡修凡两界，令五域三千载绝灵寒冬化作格物兴盛之世。',
            flag: { '大事件_大末法': true, '试炼_逆抗末法': true },
          },
        },
      },
      {
        label: '封山结阵节流延寿，带弟子门人熬过绝灵寒冬',
        hint: '稳健避劫 · 延寿护脉并得法则感悟',
        outcome: {
          text: '你收拢残存灵石布下龟息封脉大阵，将洞府灵气锁死在方寸之间。窗外王朝更迭、机巧兴起，你于静室之中安然守住真元不失。',
          effects: {
            lifespan: 240,
            lawExp: 180,
            attrs: { 道心: 4 },
            items: ['yanshou_dan'],
            flag: { '大事件_大末法': 'seal' },
          },
        },
      },
      {
        label: '散去外物入凡尘观机巧之世',
        hint: '红尘历练 · 心魔大降，道心另辟蹊径',
        outcome: {
          text: '你收起仙家气象，提着一盏油灯走入蒸汽与机轮轰鸣的凡俗新城。看着凡人无灵气亦能翻山跨海，你忽然哈哈大笑，胸中积郁一扫而空。',
          effects: {
            demon: -40,
            attrs: { 道心: 6, 悟性: 4 },
            karma: 120,
            flag: { '大事件_大末法': 'mortal' },
          },
        },
      },
    ],
    history: {
      key: 'EP08.great_mofa',
      domain: null,
      regions: [],
      window: [4700, 4950],
      baseline: '第四千七百年大末法降临，天地灵气枯竭三千载，无数修士坐化，凡俗机巧兴起。',
      major: true,
      minRealm: 7,
    },
  },

  {
    id: 'ep_09_lingchao_reborn',
    title: '灵潮再兴·旧神重临',
    text: '第八千年，熬过三千载大末法的五域骤起春雷——枯寂地脉重新喷涌灵泉，灵潮再兴！然而伴随灵气复苏，一座深埋西陲地底的古棺轰然炸裂，一尊沉睡万古的「上古金仙遗老」踏云而出，视新世苍生为草芥，欲重立旧纪元铁律！',
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '拔剑拦路，正面镇压上古金仙遗老！',
        hint: '决死斗法（金仙级强敌）· 胜则点亮太乙试炼「镇压古仙遗老」并获太乙混元果',
        combat: {
          enemy: 'ancient_jinxian_elder',
          preserveEnemyRealm: true,
          win: {
            text: '金仙法则碰撞激起万里罡风！你破开上古遗老万载不朽金身，将其封印于沙州星碑之下！苍穹垂落一道混元清气，凝成一枚流光溢彩的太乙混元果——太乙试炼「镇压古仙遗老」已成！',
            effects: {
              stones: 680000,
              reputation: 2600,
              karma: 420,
              lawExp: 460,
              attrs: { 道心: 8, 悟性: 6, 神识: 6 },
              items: ['taiyi_hunyuan_guo', 'yuwaixinghe'],
              title: '镇古金仙',
              rewrite: '第八千年灵潮再兴，你独身镇压复生的上古金仙遗老，断绝旧纪元奴役新世之祸。',
              flag: { '大事件_旧神重临': true, '试炼_镇压遗老': true },
            },
          },
          lose: {
            text: '上古金仙遗老手段通天，你浴血激战后被迫遁走疗伤，只带回一枚崩裂的域外星核。遗老虽亦受你重创不敢大肆杀戮，终究占据了西陲大片灵地。',
            effects: { hpPct: -0.05, injury: 3, reputation: 680, items: ['yuwaixinghe'] },
          },
        },
      },
      {
        label: '联络五域新世诸修结盟对峙，逼其画界而治',
        hint: '稳健周旋 · 获重宝与历史改写',
        outcome: {
          text: '你传令五域仅存的大能与新城机巧营地联手布阵，令上古遗老投鼠忌器，最终退回沙州旧殿不再犯境。',
          effects: {
            stones: 260000,
            reputation: 1100,
            karma: 180,
            lawExp: 240,
            items: ['yuwaixinghe', 'hundun_lingye'],
            rewrite: '你联合新世修士与凡俗大阵逼退上古金仙遗老，换得五域千余年太平。',
            flag: { '大事件_旧神重临': 'treaty' },
          },
        },
      },
      {
        label: '置身事外，静观新旧两世更迭',
        hint: '独善其身 · 无险但错失太乙道果',
        outcome: {
          text: '你端坐云端冷眼俯瞰新旧碰撞。数十年后灵潮大定，上古遗老割据西陲，五域重归漫长拉锯。',
          effects: { expPct: 0.2, demon: -5 },
        },
      },
    ],
    history: {
      key: 'EP09.lingchao_reborn',
      domain: null,
      regions: [],
      window: [8000, 8250],
      baseline: '第八千年灵潮再兴，上古金仙遗老破封而出，割据西陲重构旧秩序。',
      major: true,
      minRealm: 8,
    },
  },

  {
    id: 'ep_10_epoch_finale',
    title: '万载玄极·纪元终战',
    text: '第九千九百二十余年，第一纪元万年之期已近尾声！天地法则全面收束，苍穹高处凝聚出一尊面目模糊的「纪元劫主」——它由万载生灭与无数未了因果铸成，低声向五域最强者发问：「一纪将终，你可敢接我万载一击，以证大罗不朽？」',
    pool: 'history',
    weight: 0,
    choices: [
      {
        label: '踏空直面纪元劫主，一战定万载因果！',
        hint: '终极斗法（太乙级绝巅强敌）· 胜则点亮大罗试炼「斩纪元劫主」并获鸿蒙紫气',
        combat: {
          enemy: 'epoch_tribulation_lord',
          preserveEnemyRealm: true,
          win: {
            text: '你与纪元劫主在苍穹尽头搏杀七七四十九日！最后一击落下，万载因果化作漫天金雨散入五域山海，一缕紫意盎然、重若山岳的「鸿蒙紫气」缓缓落入你眉心——大罗试炼「斩纪元劫主」已成！',
            effects: {
              stones: 1500000,
              reputation: 5000,
              karma: 600,
              lawExp: 600,
              attrs: { 道心: 10, 悟性: 8, 根骨: 8, 神识: 8 },
              items: ['hongmeng_ziqi'],
              title: '斩劫道主',
              rewrite: '第一纪元终末之前，你于苍穹尽头正面斩灭纪元劫主，为五域夺来一线超脱生机。',
              flag: { '大事件_纪元终战': true, '试炼_斩劫主': true },
            },
          },
          lose: {
            text: '纪元劫主裹挟万载天威，你血染长空退回地面，浑身法则震荡，却仍在生死一线间窥见了大罗道韵的一丝门径。',
            effects: { hpPct: -0.05, injury: 3, lawExp: 320, reputation: 1200 },
          },
        },
      },
      {
        label: '与纪元劫主印证万载道途，不战而收因果',
        hint: '需本世已改写≥3桩大史、道心≥200且至少三道法则圆满 · 直接获鸿蒙紫气',
        require: 'count("history_rewrites") >= 3 && ((law("sword") >= 5) + (law("pill") >= 5) + (law("array") >= 5) + (law("thunder") >= 5) + (law("space") >= 5) + (law("time") >= 5) + (law("star") >= 5) + (law("karma") >= 5) + (law("blood") >= 5) + (law("chaos") >= 5)) >= 3 && char.attrs.道心 >= 200',
        outcome: {
          text: '你摊开此生改写的一卷卷历史与圆满法则，与纪元劫主凌空对视。劫主沉默良久，竟向你微微颔首，散作一缕鸿蒙紫气落入你掌中：「既能逆改大史而不迷本心，你已有证大罗之资。」',
          effects: {
            reputation: 4200,
            karma: 500,
            lawExp: 450,
            items: ['hongmeng_ziqi'],
            title: '执史道尊',
            rewrite: '你以万载改史功业折服纪元劫主，不兴兵戈而定第一纪元因果。',
            flag: { '大事件_纪元终战': true, '试炼_斩劫主': true },
          },
        },
      },
      {
        label: '敛息退守青石旧地，静候万年终局',
        hint: '独善其身 · 平静走向第一纪元尾声',
        outcome: {
          text: '你未曾踏上苍穹战台，转身回到第一年启程的青石镇河湾渡。劫主虚影在云端盘旋三日后缓缓散去，静待第一万年终声敲响。',
          effects: { demon: -50, attrs: { 道心: 5 } },
        },
      },
    ],
    history: {
      key: 'EP10.epoch_finale',
      domain: null,
      regions: [],
      window: [9920, 9998],
      baseline: '第九千九百余年苍穹现纪元劫主虚影，无人登天迎战，天地静默滑向万年终局。',
      major: true,
      minRealm: 9,
    },
  },
];

export const EPOCH_EVENT_IDS = EPOCH_EVENTS.map((e) => e.id);
