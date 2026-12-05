/**
 * v10.2 仙界内容第一期的数据：资源、丹方、仙器、秘境、镇魔天塔。
 * 只放数，不放规则（规则在 engine/xian.js 和 engine/xianCraft.js）。
 * 数值由 tests/xian-bots.mjs 的八类机器人校准，改了数要重跑。
 */

/** 资源。tier：按境界分四阶（0 玄 / 1 地 / 2 天 / 3 混沌）。 */
export const RES = {
  xianjing: { name: '仙晶', desc: '仙界通用的灵晶，开炉、祭炼都要用' },
  xingsha: { name: '星砂', desc: '天河里捞出的星屑，定丹火、萃器胚' },
  daoyun: { name: '道韵精粹', desc: '试炼中凝出的一缕道韵，炼悟道丹用' },
  qihun: { name: '器魂精魄', desc: '镇魔塔里镇压的残魂，祭炼高重仙器用' },
  cao0: { name: '玄灵草', tier: 0, desc: '准圣到圣人境常见的仙草' },
  cao1: { name: '地脉芝', tier: 1, desc: '天尊境起才采得到的仙草' },
  cao2: { name: '天元果', tier: 2, desc: '太初境起才采得到的仙果' },
  cao3: { name: '混沌青莲子', tier: 3, desc: '无极境才见得到的先天灵根' },
  jin0: { name: '玄金', tier: 0, desc: '低阶炼器主材' },
  jin1: { name: '天罡铁', tier: 1, desc: '中阶炼器主材' },
  jin2: { name: '太乙精金', tier: 2, desc: '高阶炼器主材' },
  jin3: { name: '混沌母金', tier: 3, desc: '至宝的胚子' },
  // v10.4 炼丹辅药（秘境、悬赏里得）
  fu_hanshui: { name: '寒髓草', aux: true, desc: '辅药：这一炉的丹毒减四成' },
  fu_chiyan: { name: '赤炎果', aux: true, desc: '辅药：这一炉的药力 +15%' },
  fu_lingquan: { name: '灵泉露', aux: true, desc: '辅药：成色更容易往上走' },
  fu_jiuye: { name: '九叶芝', aux: true, desc: '辅药：成丹率 +10%' },
  fu_zisu: { name: '紫苏藤', aux: true, desc: '辅药：挂炉时间 -20%' },
  fu_longxue: { name: '龙血藤', aux: true, desc: '辅药：出丹纹的几率翻倍' },
  danfang: { name: '丹方残页', desc: '攒够了能参悟出一张新丹方' },
  qitu: { name: '器图残卷', desc: '攒够了能参悟出新的灵引' },
};
export const RES_IDS = Object.keys(RES);
export const TIER_NAMES = ['玄', '地', '天', '混沌'];
/** 境界下标 → 能采到的最高一阶材料。 */
export function tierOfRealm(realm) { return realm >= 9 ? 3 : realm >= 6 ? 2 : realm >= 3 ? 1 : 0; }

/**
 * 永久加成预算（仙器 + 永久仙丹），按境界封顶；服务器也按这张表卡上传的加成。
 * 下标是境界（准圣 … 无极）。
 */
export const BONUS_CAP = [0.16, 0.22, 0.29, 0.37, 0.45, 0.53, 0.62, 0.71, 0.8, 0.9];
/** 所有加成（官职、合道、仙器、仙丹、战斗丹）加在一起最多 +150%。 */
export const BONUS_TOTAL_CAP = 1.5;
/** 法宝各项的理论上限（服务器按它卡上传数据，顶端仙家按它配法宝）。 */
export const GEAR_LIM = { atk: 0.85, hp: 0.75, def: 0.6, spi: 0.95, mp: 650, spd: 50, eva: 0.16, crit: 0.2, res: 0.16, cdmg: 0.4, pen: 0.13, blk: 0.12 };
/**
 * 神庭顶端仙家比「理论满配仙身」再强多少（乘气血、道攻、护体），按顶端仙家的主修分开：[四御末席, 四御首席, 神庭之主]。
 * 理论满配 = 无极圆满、十道合道、法宝每项顶到服务器上限、三种永久丹吃满、万法圆满、雷部挑战加成、两门五阶器灵、两枚护命丹，
 * 再吃满极品战灵丹和引路人助战（比真实能练到的还略高：满勤机器人 1500 天法宝约为上限的七成）。
 * 众仙自己也吃满同样的药。校准（node scripts/apex-check.mjs cal）：理论满配吃满药、挑最克它的主修、辅修、器灵来打，
 * 末席约四成、首席约三成、神庭之主约两成。
 */
export const APEX_MULT = {
  sword: [1.37, 1.39, 1.43], pill: [1.46, 1.55, 1.64], array: [1.72, 1.8, 2.0], thunder: [1.37, 1.45, 1.52],
  space: [1.46, 1.5, 1.62], time: [1.43, 1.51, 1.62], star: [1.41, 1.46, 1.51], karma: [1.37, 1.4, 1.47],
};

/**
 * 同境界「普通玩家」大约有多少永久加成（机器人上班族中位数的八五折左右，让认真玩的人略占上风）。
 * 神庭众仙、破境试炼、秘境、镇魔塔都按它一起变强；新内容开放后 45 天内从 0 慢慢涨满，老玩家来得及补。
 */
export const TYPICAL_BONUS = [0.06, 0.12, 0.15, 0.24, 0.31, 0.36, 0.52, 0.58, 0.61, 0.7];
export const TYPICAL_RAMP_DAYS = 45;

// ---------- 丹炉 ----------
/** 丹方。hours：挂炉时长；rate：基础成丹率；cost：材料（cao 写成 cao@ 表示按丹的阶取）；minRealm：最低境界。 */
export const RECIPES = [
  { id: 'juling', name: '聚灵仙丹', kind: 'dx', hours: 0.5, rate: 0.9, minRealm: 0, tox: 10, cost: { 'cao@': 2, xingsha: 2, xianjing: 30 }, fen: 1.5, dailyUse: 2, desc: '服下得道行 1.5 份，每天最多服 2 颗' },
  { id: 'guyuan', name: '固元玄丹', kind: 'perm', hours: 1, rate: 0.85, minRealm: 0, tox: 25, cost: { 'cao@': 3, xingsha: 4, xianjing: 60 }, bonus: 0.0025, life: 20, weeklyUse: 3, desc: '永久战力 +0.25%，一生最多 20 颗，每周最多 3 颗' },
  { id: 'humin', name: '护命丹', kind: 'humin', hours: 2, rate: 0.8, minRealm: 0, tox: 0, cost: { 'cao@': 3, xingsha: 4, xianjing: 80 }, desc: '斗法中气血见底自动服一颗（回一成二气血、解一个负面）；身上最多带两颗；天劫和秘境里（岔口斗法、首领战都算，一趟连着打）服了就真扣，别的斗法不扣' },
  { id: 'dujie', name: '渡劫丹', kind: 'dujie', hours: 4, rate: 0.7, minRealm: 0, tox: 0, cost: { 'cao@': 5, xingsha: 8, daoyun: 6, xianjing: 200 }, desc: '渡破境天劫时用掉一颗；没有它渡不了劫' },
  { id: 'qingdu', name: '清毒散', kind: 'detox', hours: 1, rate: 0.9, minRealm: 0, tox: 0, pages: 3, cost: { 'cao@': 2, fu_hanshui: 1, xianjing: 40 }, detox: 60, desc: '丹毒 -60' },
  { id: 'qingxin', name: '清心悟道丹', kind: 'law', hours: 2, rate: 0.8, minRealm: 1, tox: 20, pages: 4, cost: { 'cao@': 3, daoyun: 6, xingsha: 3, xianjing: 50 }, law: 140, weeklyUse: 5, desc: '主修法则领悟 +140，每周最多服 5 颗' },
  { id: 'pozhang', name: '破障金丹', kind: 'rtrial', hours: 3, rate: 0.75, minRealm: 1, tox: 30, pages: 4, cost: { 'cao@': 4, xingsha: 6, xianjing: 90 }, buff: 0.12, desc: '下一次破境天劫战力 +12%，打完才消耗' },
  { id: 'zixiao', name: '紫霄战灵丹', kind: 'fight', hours: 2, rate: 0.75, minRealm: 2, tox: 25, pages: 5, cost: { 'cao@': 3, xingsha: 5, daoyun: 3, xianjing: 80 }, buff: 0.12, fights: 3, desc: '服下后 3 场斗法全属性 +12%' },
  { id: 'jingang', name: '金刚护体丹', kind: 'fx', hours: 2, rate: 0.78, minRealm: 2, tox: 20, pages: 5, cost: { 'cao@': 3, xingsha: 5, xianjing: 80 }, fx: { def: 0.3, hp: 0.1 }, fights: 3, desc: '服下后 3 场斗法护体 +30%、气血 +10%（对付攻伐流）' },
  { id: 'fengxing', name: '风行丹', kind: 'fx', hours: 2, rate: 0.78, minRealm: 2, tox: 20, pages: 5, cost: { 'cao@': 3, xingsha: 5, xianjing: 80 }, fx: { spd: 20, eva: 0.04 }, fights: 3, desc: '服下后 3 场斗法遁速 +20、闪避 +4%（抢先手）' },
  { id: 'ningshen', name: '凝神丹', kind: 'fx', hours: 2, rate: 0.78, minRealm: 3, tox: 20, pages: 6, cost: { 'cao@': 3, xingsha: 5, daoyun: 4, xianjing: 90 }, fx: { spi: 0.4, res: 0.08 }, fights: 3, desc: '服下后 3 场斗法神识 +40%、韧性 +8%（防控制、破控制）' },
  { id: 'baoyuan', name: '爆元丹', kind: 'fx', hours: 3, rate: 0.7, minRealm: 3, tox: 35, pages: 6, cost: { 'cao@': 4, xingsha: 6, xianjing: 110 }, fx: { crit: 0.1, cdmg: 0.25, atk: 0.08 }, fights: 2, desc: '服下后 2 场斗法会心 +10%、会伤 +25%、道攻 +8%' },
  { id: 'taiqing', name: '太清锻骨丹', kind: 'perm', hours: 5, rate: 0.68, minRealm: 3, tox: 35, pages: 7, cost: { 'cao@': 4, xingsha: 8, xianjing: 150 }, bonus: 0.004, life: 20, weeklyUse: 3, desc: '永久战力 +0.4%，一生最多 20 颗，每周最多 3 颗' },
  { id: 'tianyan', name: '天衍神悟丹', kind: 'law', hours: 6, rate: 0.65, minRealm: 4, tox: 40, pages: 8, cost: { 'cao@': 5, daoyun: 15, xingsha: 6, xianjing: 160 }, law: 420, weeklyUse: 3, onlyRu: true, desc: '已圆满的主修法则领悟 +420（冲入道、合道用），每周最多 3 颗' },
  { id: 'hunyuan', name: '混元造化丹', kind: 'perm', hours: 8, rate: 0.55, minRealm: 6, tox: 45, pages: 10, cost: { 'cao@': 5, xingsha: 12, xianjing: 260 }, bonus: 0.006, life: 20, weeklyUse: 3, desc: '永久战力 +0.6%，一生最多 20 颗，每周最多 3 颗' },
];
/** 十道秘丹：每道法则一张，只加这一道的领悟（天尊境起，每周 2 颗）。 */
const LAW_NAMES = { sword: '剑道', pill: '丹道', array: '阵道', thunder: '雷霆', space: '空间', time: '光阴', star: '星辰', karma: '因果', blood: '血海', chaos: '混沌' };
for (const [law, nm] of Object.entries(LAW_NAMES)) {
  RECIPES.push({ id: `mi_${law}`, name: `${nm}秘丹`, kind: 'law', lawId: law, hours: 4, rate: 0.7, minRealm: 3, tox: 30, pages: 6, cost: { 'cao@': 4, daoyun: 10, xingsha: 5, xianjing: 140 }, law: 260, weeklyUse: 2, desc: `${nm}领悟 +260（不管主修是哪道），每周最多 2 颗` });
}
/** 一开始就会的丹方，其余靠丹方残页参悟。 */
export const BASE_RECIPES = ['juling', 'guyuan', 'humin', 'dujie'];
/** 三档火候：文火稳、武火快（易炸）、真火险（更易炸、更易出丹纹）。 */
export const FIRES = {
  wen: { name: '文火', time: 1, risk: 0, upChance: 0, twin: 1, desc: '稳炼，不额外加炸炉几率（成丹率照丹方算）' },
  wu: { name: '武火', time: 0.65, risk: 0.12, upChance: 0.25, twin: 1.5, desc: '耗时 65%，炸炉 +12%，成色有机会高一档' },
  zhen: { name: '真火', time: 0.45, risk: 0.28, upChance: 0.4, twin: 3, desc: '耗时 45%，炸炉 +28%，出丹纹的几率 ×3' },
};
/** 丹毒：上限 100 + 每境 20 + 丹道每重 4；每天自然消退 100。 */
export function toxCap(realm, pillLaw) { return 100 + 20 * realm + 4 * pillLaw; }
export const TOX_DECAY_PER_DAY = 100;
/** 熟练：同一张丹方每成 10 炉成丹率 +1%（最多 +10%），成 50 炉后成色至少中品。 */
export const MASTERY_STEP = 10;
export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
/** 丹的成色：几率按权重；mult 乘到效果上；丹纹出两颗。 */
export const PILL_GRADES = [
  { name: '下品', w: 25, mult: 0.8 },
  { name: '中品', w: 45, mult: 1 },
  { name: '上品', w: 20, mult: 1.15 },
  { name: '极品', w: 8, mult: 1.3 },
  { name: '丹纹', w: 2, mult: 1.3, twin: true },
];
/** 丹炉几口：准圣一口，天尊两口，太初三口。 */
export function furnaceSlots(realm) { return realm >= 6 ? 3 : realm >= 3 ? 2 : 1; }
/** 失败一次，同一丹方下次成丹率 +10%。 */
export const PITY_STEP = 0.1;

// ---------- 炼器 ----------
export const GEAR_SLOTS = [
  { id: 'bing', name: '仙兵' },
  { id: 'yi', name: '仙衣' },
  { id: 'pei', name: '仙佩' },
  { id: 'bao', name: '本命仙宝' },
  { id: 'yin', name: '道印' },
];
export const GEAR_SLOT_BY_ID = Object.fromEntries(GEAR_SLOTS.map((s) => [s.id, s]));
/** 八个品阶。base：中等成色、不祭炼时这一槽的加成；minRealm：最低境界；jin：要哪阶精金。 */
export const GEAR_GRADES = [
  { name: '下品后天仙器', base: 0.011, hours: 1, rate: 0.9, minRealm: 0, jin: 0, cost: { jin: 4, xingsha: 4, xianjing: 80 } },
  { name: '上品后天仙器', base: 0.018, hours: 2, rate: 0.85, minRealm: 1, jin: 0, cost: { jin: 8, xingsha: 6, xianjing: 140 } },
  { name: '先天灵宝', base: 0.026, hours: 3, rate: 0.78, minRealm: 2, jin: 1, cost: { jin: 6, xingsha: 9, xianjing: 220 } },
  { name: '上品先天灵宝', base: 0.035, hours: 5, rate: 0.7, minRealm: 3, jin: 1, cost: { jin: 14, xingsha: 18, xianjing: 520 } },
  { name: '后天至宝', base: 0.045, hours: 8, rate: 0.62, minRealm: 5, jin: 2, cost: { jin: 12, xingsha: 26, xianjing: 760 } },
  { name: '先天至宝', base: 0.056, hours: 12, rate: 0.55, minRealm: 6, jin: 2, cost: { jin: 18, xingsha: 36, xianjing: 1100 } },
  { name: '功德至宝', base: 0.068, hours: 16, rate: 0.46, minRealm: 8, jin: 3, cost: { jin: 10, xingsha: 46, xianjing: 1500 } },
  { name: '混沌至宝', base: 0.08, hours: 24, rate: 0.38, minRealm: 9, jin: 3, cost: { jin: 16, xingsha: 60, xianjing: 2200 } },
];
/** 六档成色（几率按权重，可重铸往上）。 */
export const GEAR_QUALITIES = [
  { name: '凡胎', w: 20, mult: 0.85 },
  { name: '灵韵', w: 34, mult: 0.95 },
  { name: '宝光', w: 26, mult: 1.0 },
  { name: '道纹', w: 13, mult: 1.08 },
  { name: '天成', w: 6, mult: 1.16 },
  { name: '造化', w: 1, mult: 1.25 },
];
/** 每槽封顶。 */
export const SLOT_CAP = 0.13;
/** 锻造失败最多连败三次，第四炉必成。 */
export const FORGE_PITY = 3;
/** 祭炼：每重 +0.2%，最高 15 重；境界越高能祭得越深。 */
export const REFINE_STEP = 0.002;
export const REFINE_MAX = 15;
export function refineCap(realm) { return Math.min(REFINE_MAX, 3 + Math.floor(realm * 1.35)); }
export function refineCost(lv) {
  return { xianjing: 120 * (lv + 1), xingsha: 3 + 2 * lv, ...(lv >= 6 ? { qihun: lv - 4 } : {}) };
}
export function refineRate(lv) { return Math.max(0.3, 1 - lv * 0.05); }

// ---------- 九重秘境 ----------
/** 每天 2 次；每次 5 步，每步二选一，最后一步是秘境之主。 */
export const MIJING_PER_DAY = 2;
export const MIJING_FLOORS = ['青冥药谷', '赤霞矿脉', '玄冰古洞', '星陨荒原', '幽冥血海', '太虚幻境', '混元剑冢', '鸿蒙道墟', '无极天渊'];
/**
 * 秘境事件池：每趟从里面抽 4 个岔口，每个岔口两个选项 a / b。选项五种：
 * - take：直接拿；
 * - fight：斗一场（mult 是对手相对同境普通仙家的强弱），赢了拿 gain，输了拿 lose；
 * - law：法则考校，这道法则到 need 重就过（不用打），过了拿 gain，没过拿 fail；
 * - pay：拿手里的材料换（cost → gain），材料不够选不了；
 * - bless：本趟后面的斗法战力 +buff。
 * floors：偏爱出现在哪几重（下标），没写就哪重都会出。
 */
export const MIJING_EVENTS = [
  { id: 'herb', text: '前方一片灵草，旁边盘着一条看守的妖蛟', floors: [0, 4],
    a: { kind: 'take', label: '只采外围的', gain: { 'cao@': 2 } },
    b: { kind: 'fight', label: '斩蛟采王草', foe: '看守妖蛟', mult: 0.85, gain: { 'cao@': 5, fu_jiuye: 1 }, lose: { 'cao@': 1 } } },
  { id: 'ore', text: '岩壁里透出精金的光，矿脉深处有地煞', floors: [1, 6],
    a: { kind: 'take', label: '敲些碎矿', gain: { 'jin@': 2 } },
    b: { kind: 'fight', label: '下矿脉深处', foe: '矿脉地煞', mult: 0.9, gain: { 'jin@': 5 }, lose: { 'jin@': 1 } } },
  { id: 'array', text: '一座残破古阵，阵眼里压着一袋星砂', floors: [2, 7],
    a: { kind: 'take', label: '绕阵捡零散星砂', gain: { xingsha: 4 } },
    b: { kind: 'law', label: '以阵破阵', law: 'array', need: 5, gain: { xingsha: 10, daoyun: 3 }, fail: { xingsha: 2 } } },
  { id: 'rescue', text: '有位落难的散仙，被一群阴兵围住',
    a: { kind: 'take', label: '远远绕开', gain: { xianjing: 60 } },
    b: { kind: 'fight', label: '出手相救', foe: '阴兵统领', mult: 0.95, gain: { xianjing: 160, daoyun: 4 }, lose: { xianjing: 30 } } },
  { id: 'thunder', text: '一方雷池翻涌，池底沉着几块雷击精金', floors: [1, 5],
    a: { kind: 'take', label: '在池边吸纳雷意', gain: { daoyun: 2 } },
    b: { kind: 'law', label: '引雷入体，下池捞金', law: 'thunder', need: 4, gain: { 'jin@': 3, daoyun: 4 }, fail: { daoyun: 1 } } },
  { id: 'rift', text: '空中一道光阴裂隙，里面的草木一瞬千年', floors: [5, 8],
    a: { kind: 'take', label: '摘裂隙边的', gain: { xianjing: 40, 'cao@': 1 } },
    b: { kind: 'law', label: '定住光阴，伸手进去', law: 'time', need: 5, gain: { 'cao@': 4, xingsha: 6 }, fail: { 'cao@': 1 } } },
  { id: 'spring', text: '石缝里涌出一眼灵泉，泉边长着几株仙草',
    a: { kind: 'heal', label: '饮泉调息', hp: 0.35, mp: 0.5 },
    b: { kind: 'take', label: '采泉边仙草', gain: { 'cao@': 2, fu_lingquan: 1 } } },
  { id: 'merchant', text: '雾里走出一位游方商人，背着两只匣子',
    a: { kind: 'pay', label: '仙晶换精金', cost: { xianjing: 150 }, gain: { 'jin@': 4 } },
    b: { kind: 'pay', label: '星砂换丹方残页', cost: { xingsha: 10 }, gain: { danfang: 1, fu_zisu: 1 } } },
  { id: 'stele', text: '荒原上立着半块星图残碑，碑上星辰还在缓缓移动', floors: [3],
    a: { kind: 'take', label: '拓下残碑', gain: { xingsha: 3 } },
    b: { kind: 'law', label: '推演星图', law: 'star', need: 4, gain: { xingsha: 12 }, fail: { xingsha: 1 } } },
  { id: 'swordtomb', text: '一座剑冢，冢里剑气冲霄，有剑灵守着', floors: [6],
    a: { kind: 'law', label: '以剑意相和', law: 'sword', need: 5, gain: { 'jin@': 4, qihun: 1 }, fail: { 'jin@': 1 } },
    b: { kind: 'fight', label: '斩剑灵取剑胚', foe: '冢中剑灵', mult: 1.0, gain: { 'jin@': 3, qihun: 1 }, lose: {} } },
  { id: 'elite', text: '巡山魔将带着一队魔兵挡在路上',
    a: { kind: 'take', label: '绕远路', gain: { xianjing: 30 } },
    b: { kind: 'fight', label: '正面破阵', foe: '巡山魔将', mult: 1.12, gain: { qihun: 2, xianjing: 120 }, lose: {} } },
  { id: 'karma', text: '一位老者拦路，说你和他有一段旧因果', floors: [7, 8],
    a: { kind: 'take', label: '随手结个善缘', gain: { daoyun: 2 } },
    b: { kind: 'law', label: '看破这段因果', law: 'karma', need: 4, gain: { daoyun: 8 }, fail: { daoyun: 1 } } },
  { id: 'blood', text: '血海翻起一头血煞，浪里裹着几块血玉', floors: [4],
    a: { kind: 'fight', label: '斩血煞', foe: '血海血煞', mult: 0.9, gain: { 'cao@': 2, daoyun: 3, fu_longxue: 1 }, lose: {} },
    b: { kind: 'law', label: '以血海法则镇住它', law: 'blood', need: 4, gain: { 'cao@': 3, daoyun: 3 }, fail: {} } },
  { id: 'chest', text: '路边一只上古宝匣，匣子好像在呼吸',
    a: { kind: 'take', label: '撬开一角', gain: { xianjing: 60, fu_chiyan: 1 } },
    b: { kind: 'fight', label: '整只拿下', foe: '宝匣妖', mult: 0.8, gain: { xingsha: 6, xianjing: 140 }, lose: { xianjing: 20 } } },
  { id: 'void', text: '虚空里漂着一截断裂的仙路，过去要穿过空间乱流', floors: [5, 8],
    a: { kind: 'take', label: '在这头捡些星砂', gain: { xingsha: 3 } },
    b: { kind: 'law', label: '踏空而过', law: 'space', need: 5, gain: { xingsha: 6, 'jin@': 2, daoyun: 2 }, fail: { xingsha: 1 } } },
  { id: 'furnace', text: '一尊废弃的古丹炉，炉底还有残丹余温', floors: [0, 2],
    a: { kind: 'law', label: '以丹道辨药', law: 'pill', need: 4, gain: { 'cao@': 3, danfang: 1, fu_hanshui: 1 }, fail: { 'cao@': 1 } },
    b: { kind: 'take', label: '刮些炉灰药渣', gain: { 'cao@': 1, xingsha: 2 } } },
];
MIJING_EVENTS.push(
  { id: 'altar', text: '一座血色祭坛，供着几样宝物，要拿气血去换',
    a: { kind: 'altar', label: '割一成五气血献祭', hp: 0.15, gain: { 'jin@': 3, qihun: 1 } },
    b: { kind: 'altar', label: '割三成气血献祭', hp: 0.3, gain: { 'cao@': 3, 'jin@': 3, qitu: 1 } } },
  { id: 'ambush', text: '林子里一阵腥风，妖兽从四面扑了上来',
    a: { kind: 'fight', label: '迎战', foe: '伏击妖兽', mult: 0.92, gain: { 'cao@': 2, xianjing: 80 }, lose: {} },
    b: { kind: 'altar', label: '硬冲出去（伤两成）', hp: 0.2, gain: {} } },
  { id: 'lawstele', text: '一块法则古碑，碑上刻着一道大道真意', 
    a: { kind: 'bless', label: '静坐参悟（本趟斗法 +10%）', buff: 0.1 },
    b: { kind: 'law', label: '以自身法则印证', law: '@main', need: 6, gain: { daoyun: 5 }, buff: 0.15, fail: { daoyun: 1 } } },
  { id: 'cave', text: '一处洞府，石床上有前人打坐留下的余温',
    a: { kind: 'heal', label: '打坐回气', hp: 0.25, mp: 0.8 },
    b: { kind: 'take', label: '搜刮洞府', gain: { xianjing: 90, xingsha: 3 } } },
);
export const MIJING_EVENT_BY_ID = Object.fromEntries(MIJING_EVENTS.map((e) => [e.id, e]));
/** 各重的秘境之主和它的法则属性（用来算克制）。 */
export const MIJING_BOSSES = [
  { name: '万年药王蛟', law: 'pill' }, { name: '赤霞地煞王', law: 'thunder' }, { name: '玄冰古魄', law: 'array' },
  { name: '陨星魔尊', law: 'star' }, { name: '血海魔主', law: 'blood' }, { name: '太虚幻主', law: 'space' },
  { name: '混元剑魔', law: 'sword' }, { name: '鸿蒙道魇', law: 'karma' }, { name: '无极天魔', law: 'time' },
];
/** 一趟：5 个岔口 + 秘境之主；打完首领可以带伤下潜（最多两次，每次 3 个岔口 + 更强的首领）。 */
export const MIJING_NODES = 5;
export const MIJING_DIVE_NODES = 3;
export const MIJING_DIVE_MAX = 2;
export const MIJING_DIVE_GAIN = 1.4; // 下潜一层收获 ×1.4
export const MIJING_DIVE_LEVEL = 0.35; // 下潜一层对手强多少（境界）
export const MIJING_DIVE_LOSE = 0.5; // 下潜后输给首领，这趟收获丢一半
/** 走一个岔口回一点气（气血 / 法力）。 */
export const MIJING_STEP_REGEN = { hp: 0.06, mp: 0.25 };
/** 斗输一个岔口：狼狈逃开，剩这点气血接着走（或者收手）。 */
export const MIJING_FLEE_HP = 0.15;
/** 同一重完美通关（不下潜也行，没输过、打赢首领）三次后可以扫荡，拿 85%。 */
export const MIJING_SWEEP_NEED = 3;
export const MIJING_SWEEP_RATE = 0.85;
/** 每周轮换两条秘境词缀（人人一样）。rules 进斗法；heal / gain / foe 是秘境自己的。 */
export const MIJING_AFFIXES = [
  { id: 'sha', name: '煞气冲霄', desc: '双方伤害 +30%', rules: { dmgMul: 1.3 } },
  { id: 'dun', name: '灵盾崩解', desc: '护盾减半', rules: { shieldMul: 0.5 } },
  { id: 'kuxue', name: '枯血之地', desc: '回复、吸血减半', rules: { healMul: 0.5, lsMul: 0.5 } },
  { id: 'xiling', name: '灵气稀薄', desc: '神通多耗三成法力', rules: { mpMul: 1.3 } },
  { id: 'quan', name: '灵泉丰沛', desc: '灵泉、打坐多回一半', heal: 1.5 },
  { id: 'bao', name: '宝光冲天', desc: '所有收获 +15%', gain: 1.15 },
  { id: 'chao', name: '妖潮', desc: '妖物强一成，收获 +25%', foe: 1.1, gain: 1.25 },
];
/** 秘境之主比同层的普通仙家强一截。 */
export const MIJING_BOSS_MULT = 1.0;
export const MIJING_BOSS_GAIN = { 'cao@': 3, 'jin@': 3, xingsha: 6, xianjing: 120, daoyun: 3 };
/** 首领稀有掉落：按几率掉（下潜一层几率 ×1.4）。 */
export const MIJING_BOSS_RARE = { danfang: 0.3, qitu: 0.22, fu_hanshui: 0.35, fu_longxue: 0.12 };
/** 秘境产出总系数（机器人校准）。 */
export const MIJING_GAIN_SCALE = 0.6;

// ---------- 镇魔天塔 ----------
export const TOWER_FLOORS = 500;
/** 每天输到第 3 次就收手；每天最多爬 12 层（防止一口气刷穿）。 */
export const TOWER_LOSSES_PER_DAY = 3;
export const TOWER_CLIMB_PER_DAY = 12;
/** 第 f 层的强度：大约相当于境界 (f-1)/50 + 0.1 的普通仙家（500 层横跨十境，每 50 层一境）；每 5 层是镇守魔将，强一成半。 */
export function towerLevel(f) { return (f - 1) / 50 + 0.1; }
export const TOWER_BOSS_MULT = 1.15;
export const TOWER_DEMONS = ['噬魂魔', '血煞魔将', '九幽鬼王', '天外魔胎', '骨魔', '心魔', '赤炎魔君', '冥河魔将'];

/** 镇守魔将（每 5 层）出一道机制谜题；hint 是给玩家的提示。 */
export const TOWER_MECHS = [
  { id: 'dun', name: '玄冥魔盾', desc: '开场一成五气血的护盾，每 4 回合补盾，你吸不了它的血', mech: { shield0: 0.15, shieldEvery: [4, 0.08], noLsFoe: true }, hint: '带破盾的神通（破阵剑罡之类）' },
  { id: 'lei', name: '灭世雷', desc: '每 4 回合降一道雷，打掉你一成二气血', mech: { nukeEvery: [4, 0.12] }, hint: '虚化、反震能化掉大半' },
  { id: 'huan', name: '幻身', desc: '闪避 +15%', adj: { eva: 0.15 }, hint: '因果必中，神识高命中也高' },
  { id: 'sheng', name: '不灭魔躯', desc: '每出一手回 2.5% 气血', mech: { regen: 0.025 }, hint: '重伤、禁疗，或者爆发打穿' },
  { id: 'fan', name: '反震魔甲', desc: '受的伤反弹一成', mech: { thorns: 0.1 }, hint: '吸血、护盾扛反震' },
  { id: 'su', name: '疾魔', desc: '遁速 +10%', adj: { spd: 0.1 }, hint: '控制、减速' },
];
/** 每 50 层的大首领前，从三张压魔令里挑一张：削它，你也吃一条副作用。 */
export const TOWER_YAMO = [
  { id: 'pojia', name: '破甲令', desc: '魔将护体 -25%，你气血 -10%', foe: { def: -0.25 }, me: { hp: -0.1 } },
  { id: 'duanmai', name: '断脉令', desc: '魔将遁速 -20%，你道攻 -8%', foe: { spd: -0.2 }, me: { atk: -0.08 } },
  { id: 'suoling', name: '锁灵令', desc: '魔将神识 -30%、韧性 -5%，你遁速 -8%', foe: { spi: -0.3, res: -0.05 }, me: { spd: -0.08 } },
  { id: 'zhenhun', name: '镇魂令', desc: '魔将道攻 -12%，你护体 -12%', foe: { atk: -0.12 }, me: { def: -0.12 } },
  { id: 'jinduan', name: '禁断令', desc: '魔将的机制失效，你会心 -5%', foe: {}, mechOff: true, me: { crit: -0.05 } },
  { id: 'xuemai', name: '血脉令', desc: '魔将气血 -15%，你闪避 -3%', foe: { hp: -0.15 }, me: { eva: -0.03 } },
];
/** 十道分塔：每道 50 层，只能用这道当主修；鸿蒙境开放。 */
export const BRANCH_FLOORS = 50;
export const BRANCH_MIN_REALM = 5;
export function branchLevel(f) { return 5 + (f - 1) * 0.13; }
export const BRANCH_LOSSES_PER_DAY = 3;
export const BRANCH_CLIMB_PER_DAY = 2;
/** 免费演武：不计输赢、不给东西，每天 20 次。 */
export const TOWER_PRACTICE_PER_DAY = 20;

/** 镇守魔将（每 5 层）带一道「法则压制」：你这道法则每低于圆满一重，战力 -4%（最多 -20%），高于圆满每重 +4%。 */
export const TOWER_SEAL_STEP = 0.04;

// ---------- 法则克制 ----------
/** 剑克阵、阵克星辰、星辰克空间、空间克光阴、光阴克因果、因果克血海、血海克丹、丹克雷霆、雷霆克剑；混沌不克不被克。 */
export const LAW_COUNTER = { sword: 'array', array: 'star', star: 'space', space: 'time', time: 'karma', karma: 'blood', blood: 'pill', pill: 'thunder', thunder: 'sword' };
export const COUNTER_PCT = 0.04;

// ---------- 上古法则秘考 ----------
/** 每天按日期开两道法则的考题，每道每天考一次；只看境界和这一道法则。 */
export const EXAM_PER_LAW = 1;
export const EXAM_LAW_STEP = 0.05; // 这道法则每高于登峰造极一重，战力 +5%
export const EXAM_WIN = { law: 180, daoyun: 6 };
export const EXAM_LOSE = { law: 40, daoyun: 2 };
export const EXAM_MIN_REALM = 2; // 圣人境开放
/**
 * 瓶颈秘考：法则冲 5（圆满）、6（入道）、7（合道）重要先过文考和武考。
 * 文考 3 题，错 2 题算没过，冷却 12 小时；武考是限定条件的斗法，没过冷却 4 小时。
 */
export const GATE_LEVELS = [5, 6, 7];
export const GATE_QUESTIONS = 3;
export const GATE_WEN_CD_H = 12;
export const GATE_WU_CD_H = 4;
/** 武考三种条件，玩家挑最合自己路数的一种；冲得越高条件越严、古碑灵越强。 */
export const GATE_WU = {
  fast: { id: 'fast', name: '速胜', text: (t) => `${{ 5: 12, 6: 11, 7: 10 }[t]} 回合内取胜`, maxRounds: { 5: 12, 6: 11, 7: 10 } },
  break: { id: 'break', name: '破盾', text: (t) => `古碑灵自带魔盾，打碎 ${{ 5: 1, 6: 2, 7: 2 }[t]} 次护盾并取胜`, breaks: { 5: 1, 6: 2, 7: 2 }, mech: { shield0: 0.1, shieldEvery: [3, 0.07] } },
  hp: { id: 'hp', name: '稳胜', text: (t) => `取胜，并且自己气血留 ${{ 5: 2, 6: 3, 7: 3 }[t]} 成以上`, hp: { 5: 0.2, 6: 0.3, 7: 0.3 } },
};
export const GATE_FOE_MULT = { 5: 0.85, 6: 0.92, 7: 1.0 };
/** 十道全圆满：全属性 +8%。 */
export const WANFA_BONUS = 0.08;

// ---------- 器灵 ----------
/** 先天灵宝以上的仙器能唤醒器灵，最高 5 阶，每阶 +0.4%（仍受每槽 13% 上限）。 */
export const SPIRIT_MIN_GRADE = 2;
export const SPIRIT_MAX = 5;
export const SPIRIT_STEP = 0.004;
export function spiritCost(s) { return { qihun: 6 * (s + 1), xianjing: 500 * (s + 1), xingsha: 10 * (s + 1) }; }

// ---------- 丹炉品级 ----------
/** 丹炉 1~9 级：每级成丹率 +1.5%、挂炉时间 -3%；升到 L 级要境界下标 ≥ L-2。 */
export const FURNACE_MAX = 9;
export const FURNACE_NAMES = ['', '凡火青铜鼎', '紫铜丹鼎', '离火丹炉', '玄冰寒鼎', '九窍玲珑炉', '太乙神火炉', '八卦紫金炉', '先天五行鼎', '混沌母气鼎'];
export function furnaceCost(L) { return { xianjing: 600 * L, 'jin@': 4 * L, xingsha: 15 * L }; }
export const FURNACE_RATE_STEP = 0.015;
export const FURNACE_TIME_STEP = 0.03;

// ---------- v10.4 炼器加深 ----------
/** 灵引：开锻时放一张器图残卷定词条走向。 */
export const LINGYIN = {
  none: { name: '不放灵引', pool: null },
  gong: { name: '攻伐灵引', pool: ['atk', 'pen', 'crit', 'cdmg'] },
  shou: { name: '坚守灵引', pool: ['hp', 'def', 'res', 'blk'] },
  su: { name: '迅捷灵引', pool: ['spd', 'eva', 'atk', 'crit'] },
  shen: { name: '神识灵引', pool: ['spi', 'mp', 'res', 'hp'] },
};
/** 词条：每一档品阶的数值（品阶 0 → 7 线性涨到上限）。 */
export const AFFIXES = {
  atk: { name: '道攻', lo: 0.01, hi: 0.035, pct: true }, hp: { name: '气血', lo: 0.01, hi: 0.035, pct: true }, def: { name: '护体', lo: 0.015, hi: 0.05, pct: true },
  spi: { name: '神识', lo: 0.02, hi: 0.08, pct: true }, mp: { name: '法力', lo: 30, hi: 120 }, spd: { name: '遁速', lo: 2, hi: 7 },
  eva: { name: '闪避', lo: 0.005, hi: 0.018, pct: true }, crit: { name: '会心', lo: 0.006, hi: 0.022, pct: true }, cdmg: { name: '会伤', lo: 0.02, hi: 0.08, pct: true },
  res: { name: '韧性', lo: 0.006, hi: 0.022, pct: true }, pen: { name: '穿透', lo: 0.006, hi: 0.025, pct: true }, blk: { name: '御守', lo: 0.006, hi: 0.022, pct: true },
};
export const AFFIX_IDS = Object.keys(AFFIXES);
/** 词条数：品阶 0~2 一条，3~5 两条，6~7 三条。 */
export function affixCount(g) { return g >= 6 ? 3 : g >= 3 ? 2 : 1; }
export function affixValue(k, g, roll) { const a = AFFIXES[k]; const base = a.lo + (a.hi - a.lo) * (g / 7); return +(base * (0.7 + 0.6 * roll)).toFixed(4); }
/** 洗练一条词条：器魂 + 仙晶。 */
export function rerollCost(g) { return { qihun: 2 + g, xianjing: 150 + 80 * g }; }
/** 祭炼 6 重起可选稳炼（贵 2.5 倍，失败不掉）或险炼（失败掉一重，祝福多攒）。 */
export const REFINE_SAFE_FROM = 6;
/** 套装共鸣：同一种灵引的仙器凑够 3 件 / 5 件。 */
export const SET_BONUS = {
  gong: { 3: { atk: 0.025 }, 5: { atk: 0.04, crit: 0.02 } },
  shou: { 3: { def: 0.04, hp: 0.02 }, 5: { def: 0.06, hp: 0.03, res: 0.015 } },
  su: { 3: { spd: 4 }, 5: { spd: 7, eva: 0.015 } },
  shen: { 3: { spi: 0.06 }, 5: { spi: 0.1, res: 0.02 } },
};
/** 器灵技：每个槽的器灵各有一门，一场斗法只能带两门。 */
export const SPIRIT_SKILLS = {
  bing: { id: 'poyue', name: '破岳', desc: '每场第一门主动神通伤害 +40%' },
  yi: { id: 'xuanjia', name: '玄甲', desc: '气血第一次掉到一半以下时，得两成气血的护盾' },
  pei: { id: 'jingxin', name: '净心', desc: '免疫第一次控制' },
  bao: { id: 'gongming', name: '共鸣', desc: '每 3 回合伤害 +6%，最多叠 3 层' },
  yin: { id: 'taxu', name: '踏虚', desc: '开场行动条前置 30%' },
};
/** 道谱：最多存 5 套。 */
export const DAOPU_MAX = 5;

// ---------- 天庭悬赏 ----------
/** 每天 6 张，挑 3 张接；混元境开放。 */
export const BOUNTY_PER_DAY = 6;
export const BOUNTY_TAKE = 3;
export const BOUNTY_MIN_REALM = 1;
/** 缉拿可以自己加码，赏金最多 ×1.65。 */
export const BOUNTY_RAISES = [
  { id: 'nospirit', name: '不带器灵技', mul: 0.2 },
  { id: 'fastfoe', name: '逃犯遁速 +25%', mul: 0.2 },
  { id: 'nopill', name: '不准服护命丹', mul: 0.15 },
  { id: 'strong', name: '逃犯强一成', mul: 0.25 },
];
export const BOUNTY_RAISE_CAP = 1.65;
/** 缉拿失败赏金降一档（×0.6），还能再追一次。 */
export const BOUNTY_FAIL_MUL = 0.6;
export const BOUNTY_TRIES = 2;
export const BOUNTY_TRAILS = [
  { k: 'mjWin', n: 3, text: '在秘境里打赢 3 场' },
  { k: 'boss', n: 1, text: '打赢一位秘境之主' },
  { k: 'dive', n: 1, text: '秘境带伤下潜一次' },
  { k: 'tower', n: 2, text: '镇魔塔再爬 2 层' },
  { k: 'pill', n: 2, text: '再收 2 炉成丹' },
];
/** 急征能征哪些丹（要本境能炼的）。 */
export const BOUNTY_PILLS = ['humin', 'juling', 'qingdu', 'zixiao', 'jingang', 'fengxing', 'ningshen'];
export const BOUNTY_BASE = {
  hunt: { xianjing: 160, daoyun: 4, xingsha: 4, fu_chiyan: 1 },
  deliver: { xianjing: 220, xingsha: 6, danfang: 1 },
  trail: { xianjing: 140, daoyun: 3, qihun: 1 },
};
/** 悬赏声望：每交一张 +10（加码一条再 +5）；3000 点得「巡天御史」（天天交大约三个月）。 */
export const BOUNTY_TITLE = { need: 3000, name: '巡天御史' };

// ---------- 联网玩法（服务器判；单机用残影兜底） ----------
/** 十道圣位：每道 1 位道尊 + 9 位护道圣使。 */
export const THRONE_SEATS = 10;
export const THRONE_DAILY = 3;
export const THRONE_DEF_MS = 8 * 3600000;
export const THRONE_DECAY = { after: 3, step: 0.03, max: 0.09 };
export const THRONE_TITLES = [{ weeks: 4, name: '守道者' }, { weeks: 12, name: '护道真君' }, { weeks: 24, name: '万古道主' }];
export const THRONE_LECTURE = { real: 60, npc: 30 };
/** 论道擂台：七个段位，凌霄起 3v3 田忌赛马；28 天一季，每周一条环境规则。 */
export const ARENA_TIERS = [
  { name: '凡尘', min: 0 }, { name: '筑台', min: 200 }, { name: '登云', min: 400 }, { name: '凌霄', min: 650 },
  { name: '九天', min: 900 }, { name: '太虚', min: 1200 }, { name: '大罗', min: 1500 },
];
export const ARENA_TEAM_TIER = 3;
export const ARENA_DAILY = 5;
export const ARENA_DEF_LOSS_MAX = 3;
export const ARENA_RULES = [
  { id: 'dun', name: '护盾式微', desc: '护盾 -30%', rules: { shieldMul: 0.7 } },
  { id: 'ling', name: '灵力充盈', desc: '神通耗法力 -25%', rules: { mpMul: 0.75 } },
  { id: 'xue', name: '血战', desc: '回复 -40%', rules: { healMul: 0.6 } },
  { id: 'feng', name: '锋芒毕露', desc: '伤害 +20%', rules: { dmgMul: 1.2 } },
  { id: 'jin', name: '吸血禁绝', desc: '没有吸血', rules: { lsMul: 0 } },
];
export const ARENA_SHOP = [
  { id: 'qihun', name: '器魂', cost: 8, give: { qihun: 1 } },
  { id: 'danfang', name: '丹方残页', cost: 10, give: { danfang: 1 } },
  { id: 'qitu', name: '器图残卷', cost: 12, give: { qitu: 1 } },
  { id: 'longxue', name: '龙血藤', cost: 6, give: { fu_longxue: 1 } },
];
/** 纪元天劫：每 28 天一届、开 7 天；三个阶段；每天换一个弱点。 */
export const ERA_DAYS = 28;
export const JIE_OPEN_DAYS = 7;
export const JIE_DAILY = 3;
export const JIE_HP_PER_PLAYER = 3600;
export const JIE_BOSSES = [
  { name: '九幽劫主', law: 'blood' }, { name: '灭世雷劫主', law: 'thunder' }, { name: '虚空劫主', law: 'space' },
  { name: '星陨劫主', law: 'star' }, { name: '万剑劫主', law: 'sword' }, { name: '因果劫主', law: 'karma' },
];
export const JIE_PHASES = [
  { id: 'po', name: '破壳', desc: '劫主一身劫壳，要破盾', mech: { shield0: 0.25, shieldEvery: [2, 0.12] } },
  { id: 'zhen', name: '镇煞', desc: '劫主吸煞回血，要禁疗、驱散', mech: { regen: 0.03 } },
  { id: 'zhan', name: '斩劫', desc: '劫主降灭世劫雷，要撑满回合', mech: { nukeEvery: [3, 0.14] }, surviveMul: 1.3 },
];
/** 八司工程：14 天一轮，前 3 天投票，之后捐材料；八座奇观各 10 级。 */
export const PROJ_DAYS = 14;
export const PROJ_VOTE_DAYS = 3;
export const PROJ_NEED_PER_PLAYER = 400;
export const WONDERS = [
  { id: 'danlu', name: '万丹炉', desc: '成丹率 +2%/级' },
  { id: 'qige', name: '百器阁', desc: '炼器成功率 +2%/级' },
  { id: 'mijing', name: '秘境天门', desc: '秘境收获 +3%/级' },
  { id: 'yujie', name: '御劫大阵', desc: '纪元天劫伤害 +5%/级' },
  { id: 'tiance', name: '天策府', desc: '镇魔塔斗法战力 +1%/级' },
  { id: 'lingquan', name: '聚灵泉', desc: '天时领悟 +3%/级' },
  { id: 'tianshi', name: '天市', desc: '每天多换 2 次星砂/级' },
  { id: 'baicao', name: '百草园', desc: '秘境仙草 +4%/级' },
];
export const DONATE_WEIGHT = { xianjing: 0.01, xingsha: 0.5, daoyun: 0.5, qihun: 5, danfang: 3, qitu: 4 };
/** 道统争锋：三大道统、十二座要塞（三座大本营打不破）；每天 4 点战意。 */
export const FACTIONS = [{ id: 'xuan', name: '玄门' }, { id: 'you', name: '幽冥' }, { id: 'san', name: '散修' }];
export const FORTS = [
  { id: 'xuanjing', name: '玄门大本营', cap: 'xuan', law: 'array' }, { id: 'jianbi', name: '剑意绝壁', law: 'sword' }, { id: 'leichi', name: '九霄雷池', law: 'thunder' }, { id: 'danxia', name: '丹霞谷', law: 'pill' },
  { id: 'youdu', name: '幽冥大本营', cap: 'you', law: 'blood' }, { id: 'xuehai', name: '血海渡', law: 'blood' }, { id: 'yinguo', name: '因果台', law: 'karma' }, { id: 'xukong', name: '虚空裂谷', law: 'space' },
  { id: 'sanxiu', name: '散修大本营', cap: 'san', law: 'chaos' }, { id: 'xinghe', name: '星河渡口', law: 'star' }, { id: 'guangyin', name: '光阴古道', law: 'time' }, { id: 'hundun', name: '混沌海眼', law: 'chaos' },
];
export const WAR_AP = 4;
export const FORT_ENV = 0.15;
export const FORT_HIT = 25;
export const FATIGUE_STEP = 0.2;
/** 奇观给的加成（按级数换算好），游戏各处读。levels 来自服务器或单机世界。 */
export function wonderBonus(levels) {
  const L = (id) => (Number.isFinite(Number(levels?.[id])) ? Number(levels[id]) : 0);
  return { pill: 0.02 * L('danlu'), forge: 0.02 * L('qige'), mijing: 0.03 * L('mijing'), jie: 0.05 * L('yujie'), tower: 0.01 * L('tiance'), lawTianshi: 0.03 * L('lingquan'), star: Math.floor(2 * L('tianshi')), cao: 0.04 * L('baicao') };
}
/** 联网玩法开放境界（设计稿「本境开放」表）：混元 1v1 擂台；圣人 3v3 擂台、八司工程、道统争锋；天尊十道圣位、纪元天劫。 */
export const WORLD_MIN_REALM = { arena: 1, team: 2, proj: 2, war: 2, throne: 3, jie: 3 };
/** 引路：落后两境以上的新人每天可以请一位引路人助战（接下来 3 场斗法 +12%）；引路人记一点功德，每点换 3 道韵精粹，满 50 点得「引路真人」。 */
export const MENTOR = { fights: 3, pct: 0.12, meritDaoyun: 3, title: { need: 50, name: '引路真人' }, minGap: 2 };
