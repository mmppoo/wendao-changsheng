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

/**
 * 同境界「普通玩家」大约有多少永久加成（机器人上班族中位数的八五折左右，让认真玩的人略占上风）。
 * 神庭众仙、破境试炼、秘境、镇魔塔都按它一起变强；新内容开放后 45 天内从 0 慢慢涨满，老玩家来得及补。
 */
export const TYPICAL_BONUS = [0.08, 0.14, 0.18, 0.27, 0.32, 0.36, 0.5, 0.56, 0.6, 0.68];
export const TYPICAL_RAMP_DAYS = 45;

// ---------- 丹炉 ----------
/** 丹方。hours：挂炉时长；rate：基础成丹率；cost：材料（cao 写成 cao@ 表示按丹的阶取）；minRealm：最低境界。 */
export const RECIPES = [
  { id: 'juling', name: '聚灵仙丹', kind: 'dx', hours: 0.5, rate: 0.9, minRealm: 0, cost: { 'cao@': 2, xingsha: 2, xianjing: 30 }, fen: 1.5, dailyUse: 2, desc: '服下得道行 1.5 份，每天最多服 2 颗' },
  { id: 'guyuan', name: '固元玄丹', kind: 'perm', hours: 1, rate: 0.85, minRealm: 0, cost: { 'cao@': 3, xingsha: 4, xianjing: 60 }, bonus: 0.0025, life: 20, desc: '永久战力 +0.25%，一生最多服 20 颗' },
  { id: 'qingxin', name: '清心悟道丹', kind: 'law', hours: 2, rate: 0.8, minRealm: 1, cost: { 'cao@': 3, daoyun: 6, xingsha: 3, xianjing: 50 }, law: 140, weeklyUse: 5, desc: '主修法则领悟 +140，每周最多服 5 颗' },
  { id: 'pozhang', name: '破障金丹', kind: 'rtrial', hours: 3, rate: 0.75, minRealm: 1, cost: { 'cao@': 4, xingsha: 6, xianjing: 90 }, buff: 0.12, desc: '下一次破境试炼战力 +12%，打完才消耗' },
  { id: 'zixiao', name: '紫霄战灵丹', kind: 'fight', hours: 2, rate: 0.75, minRealm: 2, cost: { 'cao@': 3, xingsha: 5, daoyun: 3, xianjing: 80 }, buff: 0.12, fights: 3, desc: '服下后 3 场斗法战力 +12%（挑战、秘境、镇魔塔）' },
  { id: 'taiqing', name: '太清锻骨丹', kind: 'perm', hours: 5, rate: 0.68, minRealm: 3, cost: { 'cao@': 4, xingsha: 8, xianjing: 150 }, bonus: 0.004, life: 20, desc: '永久战力 +0.4%，一生最多服 20 颗' },
  { id: 'tianyan', name: '天衍神悟丹', kind: 'law', hours: 6, rate: 0.65, minRealm: 4, cost: { 'cao@': 5, daoyun: 15, xingsha: 6, xianjing: 160 }, law: 420, weeklyUse: 3, onlyRu: true, desc: '已圆满的主修法则领悟 +420（冲入道、合道用），每周最多 3 颗' },
  { id: 'hunyuan', name: '混元造化丹', kind: 'perm', hours: 8, rate: 0.55, minRealm: 6, cost: { 'cao@': 5, xingsha: 12, xianjing: 260 }, bonus: 0.006, life: 20, desc: '永久战力 +0.6%，一生最多服 20 颗' },
];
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
  { name: '上品先天灵宝', base: 0.035, hours: 5, rate: 0.7, minRealm: 3, jin: 1, cost: { jin: 10, xingsha: 12, xianjing: 320 } },
  { name: '后天至宝', base: 0.045, hours: 8, rate: 0.62, minRealm: 5, jin: 2, cost: { jin: 8, xingsha: 16, xianjing: 460 } },
  { name: '先天至宝', base: 0.056, hours: 12, rate: 0.55, minRealm: 6, jin: 2, cost: { jin: 12, xingsha: 22, xianjing: 640 } },
  { name: '功德至宝', base: 0.068, hours: 16, rate: 0.46, minRealm: 8, jin: 3, cost: { jin: 6, xingsha: 28, xianjing: 860 } },
  { name: '混沌至宝', base: 0.08, hours: 24, rate: 0.38, minRealm: 9, jin: 3, cost: { jin: 10, xingsha: 36, xianjing: 1200 } },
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
  return { xianjing: 40 + lv * 30, xingsha: 2 + lv, ...(lv >= 9 ? { qihun: lv - 7 } : {}) };
}
export function refineRate(lv) { return Math.max(0.3, 1 - lv * 0.05); }

// ---------- 九重秘境 ----------
/** 每天 2 次；每次 5 步，每步二选一，最后一步是秘境之主。 */
export const MIJING_PER_DAY = 2;
export const MIJING_FLOORS = ['青冥药谷', '赤霞矿脉', '玄冰古洞', '星陨荒原', '幽冥血海', '太虚幻境', '混元剑冢', '鸿蒙道墟', '无极天渊'];
/** 每一步的两个选项：safe 稳拿少量，risk 要斗一场（赢了多拿，输了少拿）。 */
export const MIJING_STEPS = [
  { text: '谷口一片灵草，旁边盘着一条看守的妖蛟', safe: { label: '只采外围的', gain: { 'cao@': 2 } }, risk: { label: '斩蛟采王草', gain: { 'cao@': 5 }, foe: '看守妖蛟', mult: 0.85 } },
  { text: '岩壁里透出精金的光，矿脉深处有地煞', safe: { label: '敲些碎矿', gain: { 'jin@': 2 } }, risk: { label: '下矿脉深处', gain: { 'jin@': 5 }, foe: '矿脉地煞', mult: 0.9 } },
  { text: '一座残破古阵，阵眼里压着一袋星砂', safe: { label: '绕阵捡零散星砂', gain: { xingsha: 4 } }, risk: { label: '强破古阵', gain: { xingsha: 10, daoyun: 3 }, foe: '古阵残灵', mult: 0.92 } },
  { text: '前面有位落难的散仙，被一群阴兵围住', safe: { label: '远远绕开', gain: { xianjing: 60 } }, risk: { label: '出手相救', gain: { xianjing: 160, daoyun: 4 }, foe: '阴兵统领', mult: 0.95 } },
];
/** 秘境之主比同层的普通仙家强一截。 */
export const MIJING_BOSS_MULT = 1.0;
export const MIJING_BOSS_GAIN = { 'cao@': 4, 'jin@': 4, xingsha: 8, xianjing: 200, daoyun: 4 };

// ---------- 镇魔天塔 ----------
export const TOWER_FLOORS = 300;
/** 每天输到第 3 次就收手；每天最多爬 12 层（防止一口气刷穿）。 */
export const TOWER_LOSSES_PER_DAY = 3;
export const TOWER_CLIMB_PER_DAY = 12;
/** 第 f 层的强度：大约相当于境界 (f-1)/26 + 0.1 的普通仙家（顶上二十几层比无极圆满还强）；每 5 层是镇守魔将，强一成半。 */
export function towerLevel(f) { return (f - 1) / 26 + 0.1; }
export const TOWER_BOSS_MULT = 1.15;
export const TOWER_DEMONS = ['噬魂魔', '血煞魔将', '九幽鬼王', '天外魔胎', '骨魔', '心魔', '赤炎魔君', '冥河魔将'];
