/**
 * 灵根：开局抽取，决定修炼速度、突破倾向、可触发的专属奇遇。
 * weight 为抽取权重；speed 为修炼倍率；breakBonus 为突破成功率加成（百分点）。
 */
export const ROOTS = [
  {
    id: 'wuling', name: '五灵根', grade: '凡', element: '杂', weight: 24, speed: 0.36,
    breakBonus: -6, lifespan: 25,
    desc: '五行俱全，却样样不精。世人称之为「杂灵根」，多被宗门拒之门外。',
    quirk: '吐纳不足单灵根五分之一，炼气期名门拒收、服丹药效折损；灵气难入体，凡躯损耗也慢，寿元多二十五年；但化神后或修混元功法可开「五行轮转」（回蓝翻倍、术防+18%、混元功法词条×1.45）。',
    tags: ['杂'],
  },
  {
    id: 'siling', name: '四灵根', grade: '凡', element: '杂', weight: 18, speed: 0.58,
    breakBonus: -3, lifespan: 10,
    desc: '四气混杂，比五灵根稍清。仍是散修里最常见的资质。',
    quirk: '吐纳迟缓、炼气期名门多不收录，寿元多十年，唯有勤能补拙或寻机洗髓提纯。',
    tags: ['杂'],
  },
  {
    id: 'sanling', name: '三灵根', grade: '黄', element: '杂', weight: 16, speed: 0.98,
    breakBonus: 0, lifespan: 5,
    desc: '三气并行而不冲，已算可造之材。中小宗门愿意收为外门弟子。',
    quirk: '可同时修习三种属性的法术。',
    tags: ['杂'],
  },
  {
    id: 'shuangling', name: '双灵根', grade: '玄', element: '双', weight: 12, speed: 1.42,
    breakBonus: 3, lifespan: 12,
    desc: '两气交泰，修行一日可抵旁人三日。宗门争抢的资质。',
    quirk: '两系法术相生，威力和合。',
    tags: ['双'],
  },
  {
    id: 'jin', name: '金灵根', grade: '地', element: '金', weight: 2.6, speed: 2.00,
    breakBonus: 5, lifespan: 20,
    desc: '庚金之气入体，锋芒自生。天生适合剑修与杀伐之道。',
    quirk: '剑道悟性极高，攻击类法术威力 +20%。',
    tags: ['单', '金'],
  },
  {
    id: 'mu', name: '木灵根', grade: '地', element: '木', weight: 2.6, speed: 1.95,
    breakBonus: 5, lifespan: 60,
    desc: '乙木长生，气血绵长。医道、丹道、御兽皆宜。',
    quirk: '寿元 +60 年，疗伤效果 +50%。',
    tags: ['单', '木'],
  },
  {
    id: 'shui', name: '水灵根', grade: '地', element: '水', weight: 2.6, speed: 2.00,
    breakBonus: 6, lifespan: 25,
    desc: '上善若水，神识澄澈。修习幻术与水法事半功倍。',
    quirk: '神识 +10，心境不易动摇。',
    tags: ['单', '水'],
  },
  {
    id: 'huo', name: '火灵根', grade: '地', element: '火', weight: 2.6, speed: 2.00,
    breakBonus: 5, lifespan: 10,
    desc: '离火焚身，性烈如焰。丹火、器火、战火，皆由此生。',
    quirk: '炼丹炼器成功率 +15%，性情易躁。',
    tags: ['单', '火'],
  },
  {
    id: 'tu', name: '土灵根', grade: '地', element: '土', weight: 2.6, speed: 1.95,
    breakBonus: 7, lifespan: 40,
    desc: '厚土载物，根基最稳。突破时比旁人更能扛住反噬。',
    quirk: '突破成功率 +7%，防御类法术威力 +20%。',
    tags: ['单', '土'],
  },
  {
    id: 'lei', name: '雷灵根', grade: '天', element: '雷', weight: 1.3, speed: 2.45,
    breakBonus: 10, lifespan: 0,
    desc: '天雷入体，万中无一。渡劫时雷劫认主，反而成了助力。',
    quirk: '雷劫伤害 -30%，突破 +10%；但易招天妒，奇遇中凶险更多。',
    tags: ['变异', '雷'],
  },
  {
    id: 'bing', name: '冰灵根', grade: '天', element: '冰', weight: 1.3, speed: 2.38,
    breakBonus: 7, lifespan: 30,
    desc: '玄冰封心，情动则伤。修无情道者，进境快得可怕。',
    quirk: '道心 +8，有几处冰寒险地只有你进得去。',
    tags: ['变异', '冰'],
  },
  {
    id: 'feng', name: '风灵根', grade: '天', element: '风', weight: 1.4, speed: 2.35,
    breakBonus: 6, lifespan: 10,
    desc: '御风而行，身法无双。逃命的本事，天下第一。',
    quirk: '战斗逃跑必定成功，云游耗时 -1 月。',
    tags: ['变异', '风'],
  },
  {
    id: 'an', name: '暗灵根', grade: '天', element: '暗', weight: 1.2, speed: 2.35,
    breakBonus: 6, lifespan: 0,
    desc: '幽暗缠身，见光则弱。魔道宗门视之为圣种。',
    quirk: '魔道功法威力 +25%，正道声望增长减半。',
    tags: ['变异', '暗', '魔'],
  },
  {
    id: 'xue', name: '血灵根', grade: '天', element: '血', weight: 0.9, speed: 2.48,
    breakBonus: 8, lifespan: -20,
    desc: '以血养道，进境极快，代价是寿元与人性。',
    quirk: '可用气血换取修为；寿元 -20 年。',
    tags: ['变异', '血', '魔'],
  },
  {
    id: 'kongjian', name: '空间灵根', grade: '仙', element: '空间', weight: 0.4, speed: 2.75,
    breakBonus: 9, lifespan: 50,
    desc: '天生能撕裂虚空。万里之外，一步可至。',
    quirk: '云游耗时减半，奇遇概率 +25%，可开辟洞天。',
    tags: ['变异', '空间'],
  },
  {
    id: 'taiyin', name: '太阴灵根', grade: '仙', element: '月', weight: 0.35, speed: 2.70,
    breakBonus: 8, lifespan: 80,
    desc: '月华入命，神魂天生近道。夜里修行，事半功倍。',
    quirk: '闭关修炼 +15%，神魂类奇遇专属。',
    tags: ['变异', '月'],
  },
  {
    id: 'taiyang', name: '太阳灵根', grade: '仙', element: '日', weight: 0.35, speed: 2.82,
    breakBonus: 8, lifespan: 40,
    desc: '大日真火自生，百邪不侵。正道魁首的胚子。',
    quirk: '对魔道伤害 +40%，声望获取 +50%。',
    tags: ['变异', '日'],
  },
  {
    id: 'xingchen', name: '星辰灵根', grade: '仙', element: '星', weight: 0.3, speed: 2.78,
    breakBonus: 9, lifespan: 100,
    desc: '周身窍穴如星斗排列，可借星辰之力修行。',
    quirk: '每突破一层额外 +2 属性点，观星事件专属。',
    tags: ['变异', '星'],
  },
  {
    id: 'tianling', name: '天灵根', grade: '仙', element: '天', weight: 0.18, speed: 3.15,
    breakBonus: 14, lifespan: 120,
    desc: '万古一遇。灵气自入丹田，无需搬运。史书上每个天灵根，都写满了一整页。',
    quirk: '全属性 +8，突破 +14%，结丹前小境界冲关保底九成五成算；宗门争抢，凶险亦随之。',
    tags: ['天'],
  },
  {
    id: 'hundun', name: '混沌灵根', grade: '仙', element: '混沌', weight: 0.06, speed: 3.50,
    breakBonus: 15, lifespan: 200,
    desc: '开天辟地之初的一缕混沌之气。此根不入五行，不容于天道。',
    quirk: '全属性 +15，突破 +15%；但天道视你为异数，天劫伤害 +30%。',
    tags: ['混沌'],
  },
  {
    id: 'wulinggen', name: '伪灵根（无灵根）', grade: '凡', element: '无', weight: 5, speed: 0.22,
    breakBonus: -12, lifespan: 55,
    desc: '灵根闭塞，几乎无法引气。世人断言你此生与仙途无缘。',
    quirk: '丹田闭塞极难引气，服药吸收减半；凡躯未受灵气冲刷，寿元多五十五年；但气血上限 +35%，体术功法词条 ×1.60，重击破罡附带气血真伤。',
    tags: ['无', '体修'],
  },
  // v9.13 传说灵根：不进测灵池（权重 0），只能靠洗髓灵台在局内蜕变得来，或铭道后用定根玉台指定
  {
    id: 'wuxing_guizang', name: '五行归藏灵根', grade: '仙', element: '五行', weight: 0, speed: 2.60,
    breakBonus: 8, lifespan: 60, legend: true, from: 'wuling',
    desc: '五气不再相争，而是首尾相衔、循环归藏。昔日的杂灵根，成了万法皆通的根骨。',
    quirk: '五灵根洗髓所化：修炼速度跻身稀有灵根之列；保留五灵根的「五行轮转」与混元功法加成，且结丹起即可开启（不必等到化神）。',
    tags: ['五行', '传说'],
  },
  {
    id: 'taisu', name: '太素空灵根', grade: '仙', element: '太素', weight: 0, speed: 0.60,
    breakBonus: 2, lifespan: 70, legend: true, from: 'wulinggen',
    desc: '太素者，质之始也。闭塞的丹田仍旧不纳灵气，却从此照见了法则本身。',
    quirk: '伪灵根破茧所化：打坐吐纳依旧迟缓，但法则感悟 +120%，每次法则进阶直接化作当前境界两成修为；炼丹成丹 +15%；保留伪灵根的气血 +35% 与体术功法加成。',
    tags: ['太素', '传说', '体修'],
  },
];

export const ROOT_BY_ID = Object.fromEntries(ROOTS.map((r) => [r.id, r]));
export const ROOT_WEIGHT_TOTAL = ROOTS.reduce((a, r) => a + r.weight, 0);
export const GRADE_ORDER = { 凡: 0, 黄: 1, 玄: 2, 地: 3, 天: 4, 仙: 5 };
