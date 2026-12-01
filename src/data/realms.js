/**
 * 境界体系（v9.5；第三境结丹，渡劫后为真仙，其上再开金仙、太乙、大罗三仙境，俱不离五域）：
 * 十三境分层，战力指数跃迁，突破瓶颈、仙道试炼与多法则共鸣体系。
 * exp 为「进入下一层」所需的修为，powerMult 为境界基础战力倍率。
 */
export const REALMS = [
  {
    id: 'lianqi', name: '炼气', layers: 9, exp: 260, growth: 1.24,
    lifespan: 100, monthly: 1, tribulation: false, powerMult: 1,
    layerNames: ['一层', '二层', '三层', '四层', '五层', '六层', '七层', '八层', '九层'],
    desc: '引气入体，打通经脉。凡人与修士的分野，就从这一口灵气开始。',
    bottleneck: {
      needItem: 'zhuji_dan',
      minDaoxin: 14,
      minLawLevel: 0,
      trialDesc: '灵气化液，引天地灵机铸就道基。道基分五等（凡品/人道/地道/上品/天道），将永久铭刻于此后每一境。',
      qualityNames: ['凡品筑基', '人道筑基', '地道筑基', '上品道基', '天道筑基'],
    },
  },
  {
    id: 'zhuji', name: '筑基', layers: 4, exp: 3600, growth: 1.55,
    lifespan: 220, monthly: 7, tribulation: false, powerMult: 2.8,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '筑就道基，寿元大增。道基的品质，会在此后每一次天劫里回响。',
    bottleneck: {
      needItem: 'jiejin_dan',
      minDaoxin: 24,
      minLawLevel: 0,
      trialDesc: '压缩气海灵液为丹胎，丹成五等（虚丹至九纹天道结丹），雷劫失稳会跌落品阶！',
      qualityNames: ['下品虚丹', '三纹凡丹', '六纹地丹', '八纹上品丹', '九纹天道结丹'],
    },
  },
  {
    id: 'jindan', name: '结丹', layers: 4, exp: 32000, growth: 1.62,
    lifespan: 460, monthly: 32, tribulation: true, powerMult: 7.5,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '周天元气固结成一枚无漏之丹，神识外放如亲眼所见。在各方势力中，结丹修士已是宗师。丹成之日，雷劫必至。',
    bottleneck: {
      needItem: 'huaying_dan',
      minDaoxin: 34,
      minLawLevel: 0,
      trialDesc: '碎丹成婴，神魂脱离凡胎初生灵智（凡品元婴→上品灵婴→紫府道婴→混沌元婴）。道心不固极易心魔反噬。',
      qualityNames: ['凡品元婴', '上品灵婴', '紫府道婴', '混沌元婴'],
    },
  },
  {
    id: 'yuanying', name: '元婴', layers: 4, exp: 240000, growth: 1.68,
    lifespan: 1000, monthly: 130, tribulation: true, powerMult: 20,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '丹壳破开，灵婴自生，即便肉身败亡也能寄神于他处。世人多奉为陆地神仙，常人一生难得一见。',
    bottleneck: {
      needItem: 'huashen_dan',
      minDaoxin: 45,
      minLawLevel: 1,
      trialDesc: '元婴通天，需初窥至少一道天地法则，方能化神（虚相初神→玄神凝实→法相化神→太虚真神）。',
      qualityNames: ['虚相初神', '玄神凝实', '法相化神', '太虚真神'],
    },
  },
  {
    id: 'huashen', name: '化神', layers: 4, exp: 1800000, growth: 1.72,
    lifespan: 2000, monthly: 520, tribulation: true, powerMult: 55,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '元婴之上，世人已不知其详，只在古籍残卷中偶有记载：化神者一念之间，山河变色。',
    bottleneck: {
      needItem: 'xukong_jing',
      minDaoxin: 62,
      minLawLevel: 2,
      trialDesc: '洞破虚实幻相，以虚空晶引元神合道，需主修法则达到「略有小成」（浅度返虚→洞虚灵身→太虚真身→混元虚身）。',
      qualityNames: ['浅度返虚', '洞虚灵身', '太虚真身', '混元虚身'],
    },
  },
  {
    id: 'lianxu', name: '炼虚', layers: 4, exp: 12000000, growth: 1.76,
    lifespan: 4000, monthly: 2000, tribulation: true, powerMult: 150,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '古籍残载：炼虚合道，虚实之间再无界限。这一境界在五域只存于传说。',
    bottleneck: {
      needItem: 'dao_fruit',
      minDaoxin: 78,
      minLawLevel: 3,
      trialDesc: '元神法相重归肉身，身法合一。需悟道果定神，且法则达「融会贯通」（灵身初合→道合真躯→混元合体→无瑕圣体）。',
      qualityNames: ['灵身初合', '道合真躯', '混元合体', '无瑕圣体'],
    },
  },
  {
    id: 'heti', name: '合体', layers: 4, exp: 76000000, growth: 1.8,
    lifespan: 8000, monthly: 7600, tribulation: true, powerMult: 420,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '传说中法与身合、身与道合的境界。到了这里，已经很难被杀死。',
    bottleneck: {
      needItem: 'tiandao_lotus',
      minDaoxin: 96,
      minLawLevel: 4,
      trialDesc: '万法归宗，立于五域之巅。需天道莲承压，且法则达「登峰造极」（小乘初境→大乘圆满→极道大乘→万法归宗）。',
      qualityNames: ['小乘初境', '大乘圆满', '极道大乘', '万法归宗'],
    },
  },
  {
    id: 'dacheng', name: '大乘', layers: 4, exp: 460000000, growth: 1.85,
    lifespan: 15000, monthly: 28000, tribulation: true, powerMult: 1200,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '大乘之巅，只差最后几重天劫。这一步，拦住过多少古修，天机阁的残卷里没有记全。',
    bottleneck: {
      needItem: 'tianjie_dan',
      minDaoxin: 114,
      minLawLevel: 4,
      trialDesc: '引动灭世雷劫，褪尽最后的凡骨（凡劫余生→紫霄淬体→紫极神劫→混沌无垢劫）。过不去便灰飞烟灭。',
      qualityNames: ['凡劫余生', '紫霄淬体', '紫极神劫', '混沌无垢劫'],
    },
  },
  {
    id: 'dujie', name: '渡劫', layers: 3, exp: 2800000000, growth: 1.95,
    lifespan: 30000, monthly: 95000, tribulation: true, powerMult: 3500,
    layerNames: ['一劫', '二劫', '三劫'],
    desc: '九重天劫，一重一重地数。数完了，便是仙。',
    bottleneck: {
      needItem: 'dujie_shengdan',
      minDaoxin: 132,
      minLawLevel: 5,
      trialDesc: '三劫圆满，法则圆满。服渡劫玄黄丹护体，渡过最后一重天劫证就真仙果位（初证散仙→五域地仙→玄黄真仙→无垢真仙）。',
      qualityNames: ['初证散仙', '五域地仙', '玄黄真仙', '无垢真仙'],
    },
  },
  {
    id: 'zhenxian', name: '真仙', layers: 4, exp: 24000000000, growth: 1.68,
    lifespan: 60000, monthly: 340000, tribulation: true, powerMult: 10000,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '劫后成仙，不离五域。真仙只是仙道起点，欲证不朽金性，尚须打磨四层仙躯、斩去三尸执念。',
    bottleneck: {
      needItem: 'jiuzhuan_jinxian_dan',
      requireNeedItem: true,
      minDaoxin: 160,
      minLawLevel: 5,
      minFullLaws: 2,
      minArtifactLevel: 7,
      requiredTrials: ['jinxian_zhishi', 'jinxian_shashi'],
      trialDesc: '斩三尸证不朽：须两道法则圆满、道心160、七阶仙宝，过洞府「仙道试炼」斩执念尸与杀伐尸，携九转金仙丹渡六重不朽金仙劫。',
      qualityNames: ['初凝金性', '不朽金身', '紫微金仙', '混元金仙'],
    },
  },
  {
    id: 'jinxian', name: '金仙', layers: 4, exp: 160000000000, growth: 1.70,
    lifespan: 120000, monthly: 1750000, tribulation: true, powerMult: 32000,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '一点真灵凝成不朽金性，纵逢灵潮起落亦可长存。然大末法绝灵与旧纪元遗老，方是金仙真正试金石。',
    bottleneck: {
      needItem: 'taiyi_hunyuan_guo',
      requireNeedItem: true,
      minDaoxin: 195,
      minLawLevel: 5,
      minFullLaws: 3,
      minArtifactLevel: 8,
      requiredTrials: ['taiyi_mofa', 'taiyi_elder'],
      trialDesc: '超脱末法收万道：须三道法则圆满、道心195、八阶先天至宝，历末法绝灵试炼并镇压上古金仙遗老，携太乙混元果渡七重天人五衰劫。',
      qualityNames: ['太乙初开', '混元太乙', '无极太乙', '太乙道尊'],
    },
  },
  {
    id: 'taiyi', name: '太乙', layers: 4, exp: 680000000000, growth: 1.72,
    lifespan: 250000, monthly: 7000000, tribulation: true, powerMult: 110000,
    layerNames: ['初期', '中期', '后期', '圆满'],
    desc: '收束万道、逆溯因果的太乙道尊，一念便能定一域千年兴衰。再往前一步，便是超脱万载纪元的大罗极境。',
    bottleneck: {
      needItem: 'hongmeng_ziqi',
      requireNeedItem: true,
      minDaoxin: 220,
      minLawLevel: 5,
      minFullLaws: 5,
      minArtifactLevel: 9,
      minRewrites: 3,
      noOweGrudges: true,
      requiredTrials: ['daluo_lord'],
      trialDesc: '一证永证超纪元：须五道法则圆满、道心220、九阶太古仙剑、本世改写至少三桩大史且了结一切旧怨，斩纪元劫主并携鸿蒙紫气渡九重大罗无量劫。',
      qualityNames: ['大罗初证', '纪元大罗', '太初大罗', '混沌无极大道'],
    },
  },
  {
    id: 'daluo', name: '大罗', layers: 1, exp: Infinity, growth: 1,
    lifespan: 500000, monthly: 1, tribulation: true, powerMult: 400000,
    layerNames: ['极境'],
    desc: '一证永证，超脱时光长河与纪元兴衰。五域山海、万载烟云尽在你一念掌中，再无天劫可加身。',
    bottleneck: null,
  },
];

export const REALM_KEYS = REALMS.map((r) => r.id);

export const LAW_STAGES = ['未入门', '初窥门径', '略有小成', '融会贯通', '登峰造极', '法则圆满'];

export const LAWS = [
  {
    id: 'sword', name: '剑道', element: '金',
    desc: '一剑破万法。剑意凝实之处，神通皆可斩裂。',
    bonus: { atk: 0.1, crit: 0.03 },
  },
  {
    id: 'pill', name: '丹道', element: '火',
    desc: '夺天地造化入炉，以凡火炼仙丹，药效倍增。',
    bonus: { alchemy: 0.12, lifespan: 15 },
  },
  {
    id: 'array', name: '阵道', element: '阵',
    desc: '借山川地脉为棋盘，一念成阵，攻守自如。',
    bonus: { def: 0.1, speed: 0.06 },
  },
  {
    id: 'thunder', name: '雷霆', element: '雷',
    desc: '执天雷之威，破邪诛魔，渡劫时雷威减免。',
    bonus: { atk: 0.09, tribulationResist: 0.08 },
  },
  {
    id: 'space', name: '空间', element: '空',
    desc: '咫尺天涯，裂空挪移，游历与遁走俱占先机。',
    bonus: { flee: 0.1, speed: 0.05 },
  },
  {
    id: 'time', name: '光阴', element: '时',
    desc: '一念春秋，洞悉岁月流速，闭关进境与寿元俱增。',
    bonus: { speed: 0.1, lifespan: 25 },
  },
  {
    id: 'star', name: '星辰', element: '星',
    desc: '引周天星力淬炼肉身神魂，气血灵力齐涨。',
    bonus: { hp: 0.08, mp: 0.08 },
  },
  {
    id: 'karma', name: '因果', element: '命',
    desc: '窥见众生红线与天机轮转，避凶趋吉，心魔难侵。',
    bonus: { breakBonus: 4, demonResist: 0.08 },
  },
  {
    id: 'blood', name: '血海', element: '血',
    desc: '以杀证道，气血化海，愈战愈狂。',
    bonus: { atk: 0.11, lifesteal: 0.04 },
  },
  {
    id: 'chaos', name: '混沌', element: '混',
    desc: '万法归源，阴阳未分。修成不易，却可压制诸般法则。',
    bonus: { atk: 0.08, def: 0.08, speed: 0.06 },
  },
];

export const LAW_BY_ID = Object.fromEntries(LAWS.map((l) => [l.id, l]));

export const DAO_BASE_QUALITIES = [
  { id: 'fan', name: '凡品筑基', mult: 0.95, minScore: 0, tier: 1, heritage: 0, desc: '强行成基，气海略显虚浮，同阶斗法略处下风。' },
  { id: 'ren', name: '人道筑基', mult: 1.04, minScore: 52, tier: 2, heritage: 5, desc: '经脉周天稳固，中规中矩的常规筑基。' },
  { id: 'di', name: '地道筑基', mult: 1.14, minScore: 76, tier: 3, heritage: 10, desc: '引山川地脉夯实气海，法力浑厚远超寻常筑基修士。' },
  { id: 'shang', name: '上品道基', mult: 1.25, minScore: 98, tier: 4, heritage: 16, desc: '灵脉澄澈无瑕，已具大宗真传之资，同阶斗法占尽先机。' },
  { id: 'tiandao', name: '天道筑基', mult: 1.42, minScore: 118, tier: 5, heritage: 24, desc: '引天道垂青铸就的无上道基！须极深道心根骨、筑基专丹与清净识海方成，战力与后续每境评定永久大幅跃升。' },
];

export const GOLDEN_CORE_QUALITIES = [
  { id: 'xia', name: '下品虚丹', mult: 0.95, minScore: 0, tier: 1, heritage: 0, desc: '丹纹残缺、药毒未尽，虽已凝丹却难窥大道极境。' },
  { id: 'sanwen', name: '三纹凡丹', mult: 1.05, minScore: 68, tier: 2, heritage: 5, desc: '丹成三纹，灵气凝实，足以立足五域结丹宗师之列。' },
  { id: 'liouwen', name: '六纹地丹', mult: 1.15, minScore: 94, tier: 3, heritage: 10, desc: '丹蕴六纹，丹火精纯，威压寻常同阶结丹。' },
  { id: 'shang', name: '八纹上品丹', mult: 1.26, minScore: 118, tier: 4, heritage: 16, desc: '丹成八纹几近圆满，法力雄浑如渊，各大宗门争相礼聘。' },
  { id: 'jiuwen', name: '九纹天道结丹', mult: 1.42, minScore: 146, tier: 5, heritage: 24, desc: '万中无一的九纹无瑕神丹！丹成之日百里灵气朝拜，渡劫圆满方能保住九纹不损。' },
];

export const REALM_QUALITIES = {
  1: DAO_BASE_QUALITIES,
  2: GOLDEN_CORE_QUALITIES,
  3: [
    { id: 'fanying', name: '凡品元婴', mult: 0.97, minScore: 0, tier: 1, heritage: 0, desc: '碎丹成婴勉强稳固，神魂根基略薄。' },
    { id: 'lingying', name: '上品灵婴', mult: 1.05, minScore: 92, tier: 2, heritage: 6, desc: '灵婴通明，神识外放可达百里，同境称雄。' },
    { id: 'zifu', name: '紫府道婴', mult: 1.13, minScore: 128, tier: 3, heritage: 14, desc: '元婴坐镇紫府道台，隐带先天法域之威。' },
    { id: 'hundun', name: '混沌元婴', mult: 1.22, minScore: 166, tier: 4, heritage: 22, desc: '以绝世根基融法则成婴，一缕神念便可镇压同阶老祖！' },
  ],
  4: [
    { id: 'xushen', name: '虚相初神', mult: 0.97, minScore: 0, tier: 1, heritage: 0, desc: '元神初成仍带虚浮之气，需日后慢慢打磨。' },
    { id: 'xuanshen', name: '玄神凝实', mult: 1.05, minScore: 112, tier: 2, heritage: 6, desc: '玄神凝练如玉，神念一动便引动一方天地灵机。' },
    { id: 'faxiang', name: '法相化神', mult: 1.13, minScore: 152, tier: 3, heritage: 14, desc: '身后可显化百丈法相，移山填海不在话下。' },
    { id: 'taixu_shen', name: '太虚真神', mult: 1.22, minScore: 192, tier: 4, heritage: 22, desc: '元神直契太虚本源，纵在旧纪元遗老之中亦属绝巅！' },
  ],
  5: [
    { id: 'fanxu', name: '浅度返虚', mult: 0.98, minScore: 0, tier: 1, heritage: 0, desc: '初窥虚实之门，尚难随心破空。' },
    { id: 'dongxu', name: '洞虚灵身', mult: 1.05, minScore: 155, tier: 2, heritage: 6, desc: '洞穿空间障壁，神通威能倍增。' },
    { id: 'taixu', name: '太虚真身', mult: 1.12, minScore: 210, tier: 3, heritage: 14, desc: '身与太虚相融，寻常术法难伤分毫。' },
    { id: 'hunyuan_xu', name: '混元虚身', mult: 1.20, minScore: 270, tier: 4, heritage: 22, desc: '虚实由心、混元如一，乃炼虚境罕见极境！' },
  ],
  6: [
    { id: 'linghe', name: '灵身初合', mult: 0.98, minScore: 0, tier: 1, heritage: 0, desc: '肉身与元神勉强合一，尚有滞涩。' },
    { id: 'daohe', name: '道合真躯', mult: 1.04, minScore: 188, tier: 2, heritage: 6, desc: '身法圆融，举手投足皆带天地威压。' },
    { id: 'hunyuan', name: '混元合体', mult: 1.11, minScore: 258, tier: 3, heritage: 14, desc: '道躯混元无漏，同阶几乎难寻敌手。' },
    { id: 'wuxia_he', name: '无瑕圣体', mult: 1.18, minScore: 330, tier: 4, heritage: 22, desc: '万劫不磨的无瑕合道圣躯，古今合体巨擘中寥寥无几！' },
  ],
  7: [
    { id: 'xiaocheng', name: '小乘初境', mult: 0.98, minScore: 0, tier: 1, heritage: 0, desc: '初入大乘门庭，法则尚待进一步统合。' },
    { id: 'dacheng', name: '大乘圆满', mult: 1.04, minScore: 222, tier: 2, heritage: 6, desc: '气血神魂浑然一体，威震五域山海。' },
    { id: 'jidao', name: '极道大乘', mult: 1.10, minScore: 305, tier: 3, heritage: 14, desc: '以极道统御万法，距渡劫仅一步之遥。' },
    { id: 'wanfa', name: '万法归宗', mult: 1.17, minScore: 390, tier: 4, heritage: 22, desc: '万法朝宗的绝世大乘，古籍亦罕见其名！' },
  ],
  8: [
    { id: 'fanjie', name: '凡劫余生', mult: 0.98, minScore: 0, tier: 1, heritage: 0, desc: '险之又险扛下劫雷，元气大伤仍存一线仙机。' },
    { id: 'zixiao', name: '紫霄淬体', mult: 1.04, minScore: 258, tier: 2, heritage: 6, desc: '借紫霄雷火洗尽凡尘杂质，仙骨初现。' },
    { id: 'jiuxiao', name: '紫极神劫', mult: 1.10, minScore: 352, tier: 3, heritage: 14, desc: '硬撼紫极神雷不退半步，威名刻入五域古碑。' },
    { id: 'hundun_jie', name: '混沌无垢劫', mult: 1.16, minScore: 450, tier: 4, heritage: 22, desc: '浴混沌劫火重塑真身，半步已踏入仙境！' },
  ],
  9: [
    { id: 'sanxian', name: '初证散仙', mult: 1.0, minScore: 0, tier: 1, heritage: 0, desc: '历尽万劫终成真仙，初踏仙道门槛。' },
    { id: 'dixian', name: '五域地仙', mult: 1.06, minScore: 295, tier: 2, heritage: 8, desc: '与五域山川地脉同寿，一念泽被千里。' },
    { id: 'jinxian', name: '玄黄真仙', mult: 1.13, minScore: 400, tier: 3, heritage: 16, desc: '玄黄道体初成，纵逢末法亦能稳守灵机。' },
    { id: 'taiyi', name: '无垢真仙', mult: 1.22, minScore: 505, tier: 4, heritage: 25, desc: '九境皆臻绝巅方成的无垢真仙，直指金仙大道！' },
  ],
  10: [
    { id: 'chuning', name: '初凝金性', mult: 1.0, minScore: 0, tier: 1, heritage: 0, desc: '真灵初染不朽金光，已跨出真仙樊笼。' },
    { id: 'buxiu', name: '不朽金身', mult: 1.07, minScore: 355, tier: 2, heritage: 10, desc: '肉身与神魂俱成不朽，百劫难磨。' },
    { id: 'ziwei', name: '紫微金仙', mult: 1.14, minScore: 455, tier: 3, heritage: 18, desc: '双法共鸣、三尸尽斩，威压一纪群仙。' },
    { id: 'hunyuan_jin', name: '混元金仙', mult: 1.24, minScore: 555, tier: 4, heritage: 28, desc: '混元无缺的金仙极境，万古难逢敌手！' },
  ],
  11: [
    { id: 'chukai', name: '太乙初开', mult: 1.0, minScore: 0, tier: 1, heritage: 0, desc: '初掌收束万道之能，已凌驾寻常金仙之上。' },
    { id: 'wanxiang_ty', name: '混元太乙', mult: 1.07, minScore: 410, tier: 2, heritage: 12, desc: '诸法归掌、五域兴衰一念可察。' },
    { id: 'wuji_ty', name: '无极太乙', mult: 1.15, minScore: 515, tier: 3, heritage: 20, desc: '历大末法而道心不枯，真灵已近不灭。' },
    { id: 'daozun_ty', name: '太乙道尊', mult: 1.25, minScore: 615, tier: 4, heritage: 30, desc: '三法圆满、斩尽遗老的太乙绝巅，距大罗仅一线！' },
  ],
  12: [
    { id: 'chuzheng_dl', name: '大罗初证', mult: 1.05, minScore: 0, tier: 1, heritage: 0, desc: '跳出万载纪元轮转，成一证永证之大罗。' },
    { id: 'jiyuan_dl', name: '纪元大罗', mult: 1.12, minScore: 470, tier: 2, heritage: 15, desc: '执掌一纪兴衰因果，山海易位亦不改本真。' },
    { id: 'wanxiang_dl', name: '太初大罗', mult: 1.20, minScore: 575, tier: 3, heritage: 24, desc: '万法万道收归己身，五域古今共尊。' },
    { id: 'hundun_dl', name: '混沌无极大道', mult: 1.32, minScore: 675, tier: 4, heritage: 36, desc: '自凡尘一缕微气修至混沌无极大道，万古唯一，照彻古今！' },
  ],
};

export const REALM_QUALITY_LABELS = {
  1: '道基品质',
  2: '结丹品阶',
  3: '元婴品阶',
  4: '化神品阶',
  5: '炼虚品阶',
  6: '合体品阶',
  7: '大乘品阶',
  8: '渡劫品阶',
  9: '真仙果位',
  10: '金仙道果',
  11: '太乙道果',
  12: '大罗果位',
};

export function getRealmQualityDef(realm, id) {
  const list = REALM_QUALITIES[realm];
  if (!list || !id) return null;
  return list.find((q) => q.id === id) || null;
}

export function realmLabel(char) {
  const realm = REALMS[char.realm] || REALMS[0];
  if (realm.id === 'daluo') return '大罗';
  return `${realm.name}${realm.layerNames[Math.min(char.layer, realm.layerNames.length - 1)]}`;
}

export function expToNext(char) {
  const realm = REALMS[char.realm];
  if (!realm || !Number.isFinite(realm.exp)) return Infinity;
  return Math.round(realm.exp * Math.pow(realm.growth, char.layer));
}

export function totalExpCurve() {
  let total = 0;
  for (const realm of REALMS) {
    if (!Number.isFinite(realm.exp)) continue;
    for (let l = 0; l < realm.layers; l++) total += realm.exp * Math.pow(realm.growth, l);
  }
  return total;
}
