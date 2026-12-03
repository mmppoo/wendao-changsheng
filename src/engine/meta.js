/**
 * 轮回长线（v9）：面向完整肉鸽循环的跨世积分与解锁总账。
 *
 * 1. 轮回积分结算：一世终了按保底、境界、评等、年岁、改写、首见结局、凡骨挑战、劫数与轮回印记给出逐项明细。
 * 2. 双路径解锁：初始开放 4 出身 + 3 机缘；其余 7 出身与 6 机缘既可耗轮回点立即解锁，也可达成历世里程碑免费解锁。
 * 3. 轮回特权（META_UPGRADES）：先天自由加点池、八卦重测次数、灵脉祈福、轮回印记、轮回渡囊。
 * 4. 天赋分阶：十二轮回天赋各五重，价格逐重递增。
 * 5. 劫数与遗泽：活过第一个千年逐重解锁劫数（最高十二重）；遗泽名额由劫数与轮回渡囊叠加。
 */
import { TALENTS, TALENT_BY_ID } from '../data/talents.js';
import { ORIGINS, ORIGIN_BY_ID } from '../data/origins.js';
import { GOLDEN_FINGERS, GOLDEN_FINGER_BY_ID } from '../data/golden_fingers.js';
import { ENDINGS, ENDING_BY_ID } from '../data/endings.js';
import { ITEM_BY_ID } from '../data/items.js';
import { REALMS } from '../data/realms.js';

export const TALENT_MAX_LEVEL = 5;
export const JIESHU_MAX = 12;
export const META_VERSION = 10;
export const FREE_ATTR_SINGLE_CAP = 12;

/* ------------------------------ 轮回特权（商业化长线强化） ------------------------------ */

export const META_UPGRADES = [
  {
    id: 'u_free_points',
    name: '先天自由点',
    tag: '开局加点',
    maxLevel: 5,
    costs: [5, 15, 35, 70, 120],
    values: [0, 3, 6, 10, 15, 20],
    desc: '开局建角可自由分配至六维属性（悟性/根骨/神识/道心/气运/魅力），单项至多 +12。',
    effectText: (lv) => (lv <= 0 ? '未开启（0 点）' : `开局自由属性点 +${[0, 3, 6, 10, 15, 20][lv]} 点`),
  },
  {
    id: 'u_rerolls',
    name: '八卦重测',
    tag: '测灵特权',
    maxLevel: 3,
    costs: [6, 25, 60],
    values: [1, 2, 3, 4],
    desc: '提升测灵阵重测灵根的次数，便于挑选趁手灵根开局。',
    effectText: (lv) => `每世可重测 ${[1, 2, 3, 4][lv] || 1} 次`,
  },
  {
    id: 'u_root_luck',
    name: '灵脉祈福',
    tag: '测灵保底',
    maxLevel: 4,
    costs: [8, 30, 70, 140],
    values: [1, 1.25, 1.55, 1.95, 2.4],
    desc: '测灵阵运转时，玄品、地品、天品与仙品灵根的出现权重显著提高。',
    effectText: (lv) => (lv <= 0 ? '常世概率' : `玄品及以上灵根权重 +${Math.round(([1, 1.25, 1.55, 1.95, 2.4][lv] - 1) * 100)}%`),
  },
  {
    id: 'u_karma_rate',
    name: '轮回印记',
    tag: '积分增幅',
    maxLevel: 4,
    costs: [10, 40, 100, 200],
    values: [1, 1.15, 1.3, 1.5, 1.75],
    desc: '每世终局结算获得的轮回积分按比例提高，加速后续解锁与天赋修行。',
    effectText: (lv) => (lv <= 0 ? '无加成' : `轮回积分结算 +${Math.round(([1, 1.15, 1.3, 1.5, 1.75][lv] - 1) * 100)}%`),
  },
  {
    id: 'u_legacy_slot',
    name: '轮回渡囊',
    tag: '遗泽扩槽',
    maxLevel: 2,
    costs: [30, 120],
    values: [0, 1, 2],
    desc: '一世终了可额外多携一件功法、宝物、家财或道韵带入来世（与劫数名额叠加）。',
    effectText: (lv) => (lv <= 0 ? '无额外名额' : `轮回遗泽额外 +${lv} 槽位`),
  },
  // v9.13 灵根追求：先在玄灵谱里「铭道」，再在定根玉台花点指定开局灵根
  {
    id: 'u_root_altar',
    name: '定根玉台',
    tag: '指定灵根',
    maxLevel: 3,
    costs: [120, 240, 420],
    values: [0, 1, 2, 3],
    desc: '开局测灵前，可直接指定玄灵谱里已铭道的灵根（每次指定另花轮回点，这一世结算轮回点打折）。一阶：多灵根与五行单灵根；二阶：雷冰风暗血；三阶：空间、太阴、太阳、星辰、天灵根、混沌与传说灵根。',
    effectText: (lv) => (lv <= 0 ? '未开启' : `可指定${['', '多灵根与五行单灵根', '以上加雷冰风暗血', '全部已铭道灵根'][lv]}`),
    need: (meta, next) => {
      const want = ROOT_ALTAR_NEED[next - 1] || 0;
      const have = rootMasteryCount(meta);
      return have >= want ? null : `玄灵谱铭道 ${want} 种灵根（已 ${have} 种）`;
    },
  },
  {
    id: 'u_xisui',
    name: '洗髓灵台',
    tag: '灵根蜕变',
    maxLevel: 1,
    costs: [120],
    values: [0, 1],
    desc: '五灵根、伪灵根不再是死局：五灵根在结丹到化神之间可洗髓蜕变为「五行归藏灵根」，伪灵根活过六十岁、悟得一门法则后可破茧为「太素空灵根」。蜕变要过一道洗髓关，失败会折损寿元。',
    effectText: (lv) => (lv <= 0 ? '未开启' : '五灵根、伪灵根可在洞府里蜕变'),
    need: (meta) => (meta?.lowRootSurvived ? null : '曾以五灵根或伪灵根活过六十岁'),
  },
];

/* ------------------------------ v9.13 玄灵谱：灵根分档与铭道 ------------------------------ */
// 一档：多灵根、五行单灵根（修到元婴铭道）；二档：雷冰风暗血（化神）；三档：极稀有（合体）；四档：天、混沌、传说（合体）
export const ROOT_TIERS = {
  wulinggen: 1, wuling: 1, siling: 1, sanling: 1, shuangling: 1, jin: 1, mu: 1, shui: 1, huo: 1, tu: 1,
  lei: 2, bing: 2, feng: 2, an: 2, xue: 2,
  kongjian: 3, taiyin: 3, taiyang: 3, xingchen: 3,
  tianling: 4, hundun: 4, wuxing_guizang: 4, taisu: 4,
};
export const ROOT_MASTERY_REALM = { 1: 3, 2: 4, 3: 6, 4: 6 };
export const ROOT_DESIGNATE_COST = { 1: 15, 2: 30, 3: 60, 4: 100 };
export const ROOT_DESIGNATE_PENALTY = { 1: 0.10, 2: 0.15, 3: 0.20, 4: 0.25 };
export const ROOT_ALTAR_NEED = [5, 10, 14];
/** 定根玉台几阶能指定哪一档：一阶→一档，二阶→二档，三阶→三、四档。 */
export const ROOT_ALTAR_TIER_LEVEL = { 1: 1, 2: 2, 3: 3, 4: 3 };
export const LOW_ROOTS = ['wuling', 'wulinggen'];

export function rootTier(rootId) { return ROOT_TIERS[rootId] || 1; }
export function rootMasteryList(meta) { return Array.isArray(meta?.rootMastery) ? meta.rootMastery : []; }
export function rootMasteryCount(meta) { return rootMasteryList(meta).filter((id) => ROOT_TIERS[id]).length; }
export function rootMastered(meta, rootId) { return rootMasteryList(meta).includes(rootId); }
/** 本世能否用定根玉台指定这个灵根。 */
export function canDesignateRoot(meta, rootId) {
  if (!ROOT_TIERS[rootId] || !rootMastered(meta, rootId)) return false;
  return metaUpgradeLevel(meta, 'u_root_altar') >= ROOT_ALTAR_TIER_LEVEL[rootTier(rootId)];
}
/** 指定灵根开局：扣轮回点并记进花费总账（存档合并守恒）。返回 { ok, cost, penalty, tier }。 */
export function payRootDesignation(meta, rootId) {
  if (!canDesignateRoot(meta, rootId)) return { ok: false, reason: '还不能指定这个灵根' };
  const tier = rootTier(rootId);
  const cost = ROOT_DESIGNATE_COST[tier];
  if ((meta.karmaPoints || 0) < cost) return { ok: false, reason: `需 ${cost} 轮回点` };
  ensureKarmaEarned(meta);
  meta.karmaPoints -= cost;
  meta.rootDesignSpent = (Number(meta.rootDesignSpent) || 0) + cost;
  return { ok: true, cost, tier, penalty: ROOT_DESIGNATE_PENALTY[tier] };
}
/** 特权还差什么条件（没有就 null）。 */
export function metaUpgradeNeed(meta, id) {
  const def = META_UPGRADE_BY_ID[id];
  if (!def?.need) return null;
  const next = metaUpgradeLevel(meta, id) + 1;
  if (next > def.maxLevel) return null;
  return def.need(meta, next);
}

export const META_UPGRADE_BY_ID = Object.fromEntries(META_UPGRADES.map((u) => [u.id, u]));

export function metaUpgradeLevel(meta, id) {
  const def = META_UPGRADE_BY_ID[id];
  if (!def) return 0;
  const lv = Number(meta?.metaUpgrades?.[id] || 0);
  return Math.max(0, Math.min(def.maxLevel, lv | 0));
}

export function metaUpgradeCost(id, nextLevel) {
  const def = META_UPGRADE_BY_ID[id];
  if (!def || nextLevel < 1 || nextLevel > def.maxLevel) return Infinity;
  return def.costs[nextLevel - 1];
}

export function freeAttrPointsOf(meta) {
  const def = META_UPGRADE_BY_ID.u_free_points;
  return def.values[metaUpgradeLevel(meta, 'u_free_points')] || 0;
}

export function rerollChargesOf(meta) {
  const def = META_UPGRADE_BY_ID.u_rerolls;
  return def.values[metaUpgradeLevel(meta, 'u_rerolls')] || 1;
}

export function rootLuckMultOf(meta) {
  const def = META_UPGRADE_BY_ID.u_root_luck;
  return def.values[metaUpgradeLevel(meta, 'u_root_luck')] || 1;
}

export function karmaBonusMultOf(meta) {
  const def = META_UPGRADE_BY_ID.u_karma_rate;
  return def.values[metaUpgradeLevel(meta, 'u_karma_rate')] || 1;
}

export function extraLegacySlotsOf(meta) {
  const def = META_UPGRADE_BY_ID.u_legacy_slot;
  return def.values[metaUpgradeLevel(meta, 'u_legacy_slot')] || 0;
}

export function totalLegacySlots(meta, jieshu = 0) {
  return jieshuMods(jieshu).legacySlots + extraLegacySlotsOf(meta);
}

/* ------------------------------ 天赋分阶 ------------------------------ */

export function talentLevel(meta, id) {
  const lv = meta?.talentLevels?.[id];
  if (lv != null) return lv;
  return (meta?.talents || []).includes(id) ? 1 : 0;
}

/** 点亮第 next 重所需轮回点：基础价 × 重数。 */
/**
 * v9.13 天赋每重的价钱倍数：一重不变，越往上越贵（旧版是 1/2/3/4/5 倍，宝阁一周左右就能买齐）。
 * 十二天赋全满约 1600 点，加上特权，宝阁全齐要攒三千来点，大约一个月。
 */
export const TALENT_LEVEL_MULT = [1, 4, 10, 22, 40];
export function talentCost(t, next) {
  return t.cost * (TALENT_LEVEL_MULT[next - 1] ?? Infinity);
}
function talentLevelsCost(t, n) {
  let c = 0;
  for (let i = 0; i < n; i++) c += t.cost * (TALENT_LEVEL_MULT[i] ?? 0);
  return c;
}

/** 9.12 及以前的价钱（只用来给老存档换算，保证改价后剩余轮回点一点不少）。 */
const OLD_UPGRADE_COSTS = {
  u_free_points: [5, 10, 16, 24, 34], u_rerolls: [6, 13, 22], u_root_luck: [8, 15, 25, 38],
  u_karma_rate: [10, 18, 30, 45], u_legacy_slot: [16, 32],
};
export const PRICE_VERSION = 2;
/** 已买的天赋和特权，按新价比旧价多出来的部分。 */
export function priceUpliftV2(meta = {}) {
  let up = 0;
  const map = { ...(meta.talentLevels || {}) };
  for (const id of meta.talents || []) if (!map[id]) map[id] = 1;
  for (const [id, lv] of Object.entries(map)) {
    const t = TALENT_BY_ID[id];
    const n = Math.max(0, Math.min(TALENT_LEVEL_MULT.length, Number(lv) || 0));
    if (!t || !n) continue;
    up += talentLevelsCost(t, n) - (t.cost * n * (n + 1)) / 2;
  }
  for (const [id, lv] of Object.entries(meta.metaUpgrades || {})) {
    const def = META_UPGRADE_BY_ID[id];
    const old = OLD_UPGRADE_COSTS[id];
    const n = Math.max(0, Math.min(def?.maxLevel || 0, Number(lv) || 0));
    if (!def || !old || !n) continue;
    for (let i = 0; i < n; i++) up += (def.costs[i] || 0) - (old[i] || 0);
  }
  return up;
}

function ensureKarmaEarned(meta) {
  if (meta.karmaEarned == null) {
    meta.karmaEarned = (meta.karmaPoints || 0) + spentTotalKarma(meta);
  }
}

export function buyTalentLevel(meta, id) {
  const t = TALENT_BY_ID[id];
  if (!t) return { ok: false, reason: '无此天赋' };
  const cur = talentLevel(meta, id);
  if (cur >= TALENT_MAX_LEVEL) return { ok: false, reason: '已臻五重' };
  const cost = talentCost(t, cur + 1);
  if ((meta.karmaPoints || 0) < cost) return { ok: false, reason: `需 ${cost} 轮回点` };
  ensureKarmaEarned(meta);
  meta.karmaPoints -= cost;
  meta.talentLevels = { ...(meta.talentLevels || {}), [id]: cur + 1 };
  if (!(meta.talents || []).includes(id)) meta.talents = [...(meta.talents || []), id];
  return { ok: true, level: cur + 1, cost };
}

export function buyMetaUpgrade(meta, id) {
  const def = META_UPGRADE_BY_ID[id];
  if (!def) return { ok: false, reason: '无此特权' };
  const cur = metaUpgradeLevel(meta, id);
  if (cur >= def.maxLevel) return { ok: false, reason: '已臻圆满' };
  const need = def.need ? def.need(meta, cur + 1) : null;
  if (need) return { ok: false, reason: `需${need}` };
  const cost = metaUpgradeCost(id, cur + 1);
  if ((meta.karmaPoints || 0) < cost) return { ok: false, reason: `需 ${cost} 轮回点` };
  ensureKarmaEarned(meta);
  meta.karmaPoints -= cost;
  meta.metaUpgrades = { ...(meta.metaUpgrades || {}), [id]: cur + 1 };
  return { ok: true, level: cur + 1, cost };
}

/** 天赋效果随重数放大：一重 ×1，五重 ×3。功法、物品、印记只在一重给一次。 */
export function talentScale(level) {
  return level <= 0 ? 0 : 1 + (level - 1) * 0.5;
}

/** 轮回点全部花完所需总数（给界面显示「天赋总进度」）。 */
export function talentTotalCost() {
  return TALENTS.reduce((acc, t) => {
    let sum = 0;
    for (let l = 1; l <= TALENT_MAX_LEVEL; l++) sum += talentCost(t, l);
    return acc + sum;
  }, 0);
}

/* ------------------------------ 劫数 ------------------------------ */

export const JIESHU_DESC = [
  '常世：气数如常，按部就班修行。',
  '一重劫：世道生变，诸般敌手气血与攻势俱强。',
  '二重劫：敌手愈悍，天地灵气吐纳稍缓。',
  '三重劫：灵气渐涩，关隘破境阻力倍增。',
  '四重劫：天道催寿，余寿折损；可多携一件上一轮的遗物入世。',
  '五重劫：劫气渐浓，斗法、进境、破境与寿元皆受压制。',
  '六重劫：五域多难，强敌环伺，步步皆须筹算。',
  '七重劫：道途荆棘丛生，非根基深厚者难以渡过百年。',
  '八重劫：大劫压顶，凶险陡增；可再多携一件上一轮的遗物入世。',
  '九重劫：九劫临身，诸事唯艰，非历世大成者莫敢轻涉。',
  '十重劫：天机倾颓，强敌如林，破境如履薄冰。',
  '十一重劫：末法微茫，寿元紧迫，一步错便身死道消。',
  '十二重劫：终极重劫，诸般试炼皆至极境，轮回所得亦登峰造极。',
];

/** 劫数对一世的全部影响，引擎各处统一读这里。 */
export function jieshuMods(j = 0) {
  const n = Math.max(0, Math.min(JIESHU_MAX, j | 0));
  return {
    level: n,
    enemyMult: 1 + 0.18 * n,
    speedMult: n >= 2 ? 1 - 0.04 * (n - 1) * 0.5 : 1,
    breakPenalty: n >= 3 ? 3 + (n - 3) * 1.2 : 0,
    lifespanMult: n >= 4 ? 1 - 0.06 - (n - 4) * 0.02 : 1,
    karmaMult: 1 + 0.25 * n,
    lootMult: 1 + 0.1 * n,
    legacySlots: 1 + (n >= 4 ? 1 : 0) + (n >= 8 ? 1 : 0),
  };
}

/* ------------------------------ 出身与机缘解锁（积分购买 + 里程碑双路径） ------------------------------ */

/** 此世无飞升。「过关」口径改为：某一世活过第一个千年（第 1000 年，五域会盟之世）。 */
const CLEAR_YEAR = 1000;

function endingCount(meta) { return (meta?.unlockedEndings || []).length; }

/**
 * 出身解锁规则（未列出的 4 项初始开放：山野农家、破落世家、孤儿乞童、寒门书生）。
 * 每一项均支持「轮回点直接解锁」或「历世里程碑免费解锁」。
 */
export const ORIGIN_UNLOCKS = {
  hunter: {
    cost: 4,
    test: (m) => (m.totalKills || 0) >= 5,
    hint: '历世累计斩敌达 5 次',
  },
  wanderer: {
    cost: 5,
    test: (m) => (m.maxRealm || 0) >= 1,
    hint: '任一世修至筑基期',
  },
  merchant: {
    cost: 6,
    test: (m) => (m.maxRealm || 0) >= 1 || endingCount(m) >= 2,
    hint: '修至筑基期，或收录 2 个结局',
  },
  royal: {
    cost: 8,
    test: (m) => endingCount(m) >= 2,
    hint: '历世收录 2 个不同结局',
  },
  demon_child: {
    cost: 10,
    test: (m) => (m.maxRealm || 0) >= 2 || (m.totalKills || 0) >= 20,
    hint: '修至结丹期，或累计斩敌 20 次',
  },
  artifact_spirit: {
    cost: 12,
    test: (m) => (m.maxRealm || 0) >= 3 || endingCount(m) >= 4,
    hint: '修至元婴期，或收录 4 个结局',
  },
  outsider: {
    cost: 15,
    test: (m) => (m.maxYear || 0) >= 300 || endingCount(m) >= 6,
    hint: '单世活过第 300 年，或收录 6 个结局',
  },
};

/**
 * 金手指解锁规则（v9.6 品阶梯队：初始开放 B 级戒中老祖、B 级龟息藏锋诀、M 级凡骨；
 * B 级御兽、A 级三宝与 S 级掌天小绿瓶/修仙面板均支持「轮回点买断」「里程碑免费解锁」或「建角看视频本世免费试用」）。
 */
export const GF_UNLOCKS = {
  // v9.13 长线机缘：里程碑达成后仍需花轮回点（不会白送）
  gf_qingshi: {
    cost: 280,
    paidOnly: true,
    test: (m) => handbookRewriteCount(m) >= 5 && (m.jieshuCleared ?? -1) >= 2,
    hint: '历世改写过 5 桩不同的大历史，且过了二重劫',
  },
  gf_leiji: {
    cost: 340,
    paidOnly: true,
    test: (m) => (Number(m.hardTribWins) || 0) >= 4 && (m.jieshuCleared ?? -1) >= 4,
    hint: '在成算不到六成五时渡劫成功 4 次，且过了四重劫',
  },
  gf_beast: {
    cost: 8,
    test: (m) => (m.maxRegions || 0) >= 3,
    hint: '单世踏足 3 处地域',
  },
  gf_karma_mirror: {
    cost: 14,
    test: (m) => (m.maxRealm || 0) >= 2 || endingCount(m) >= 3,
    hint: '修至结丹期，或收录 3 个结局',
  },
  gf_signin: {
    cost: 16,
    test: (m) => (m.maxRegions || 0) >= 5,
    hint: '单世踏足 5 处地域',
  },
  gf_devour: {
    cost: 18,
    test: (m) => (m.maxRealm || 0) >= 2 && (m.totalKills || 0) >= 15,
    hint: '修至结丹期且累计斩敌 15 次',
  },
  gf_panel: {
    cost: 22,
    test: (m) => (m.maxRealm || 0) >= 3 || (m.maxYear || 0) >= 300,
    hint: '修至元婴期，或单世活过第 300 年',
  },
  gf_bottle: {
    cost: 26,
    test: (m) => (m.maxRealm || 0) >= 3 || endingCount(m) >= 4,
    hint: '修至元婴期，或收录 4 个不同结局',
  },
};

/** 旧存档（v9 之前）已经玩过至少一世的老玩家，保留其此前已全部开放的出身与机缘，不收回。 */
function legacyOpen(meta) {
  const v = meta?.metaVersion || 0;
  return v < 9 && (meta?.runs || 0) >= 1;
}

export function originUnlocked(meta, id) {
  const rule = ORIGIN_UNLOCKS[id];
  if (!rule || legacyOpen(meta)) return true;
  return (meta?.unlockedOrigins || []).includes(id)
    || (meta?.purchasedOrigins || []).includes(id)
    || rule.test(meta || {});
}

export function goldenFingerUnlocked(meta, id) {
  const rule = GF_UNLOCKS[id];
  // v9.13 长线机缘只能买（老玩家的「全开放」也不含它们）
  if (rule?.paidOnly) return (meta?.purchasedGF || []).includes(id);
  if (!rule || legacyOpen(meta)) return true;
  return (meta?.unlockedGF || []).includes(id)
    || (meta?.purchasedGF || []).includes(id)
    || rule.test(meta || {});
}

/** 手札里历世改写过的大历史桩数。 */
export function handbookRewriteCount(meta) {
  return Object.values(meta?.handbook || {}).filter((e) => (Number(e?.rewrites) || 0) > 0).length;
}

export function availableOrigins(meta) { return ORIGINS.filter((o) => originUnlocked(meta, o.id)); }
export function availableGoldenFingers(meta) { return GOLDEN_FINGERS.filter((g) => goldenFingerUnlocked(meta, g.id)); }

/** 消耗轮回点立即解锁指定出身。 */
export function buyOriginUnlock(meta, id) {
  const o = ORIGIN_BY_ID[id];
  const rule = ORIGIN_UNLOCKS[id];
  if (!o) return { ok: false, reason: '无此出身' };
  if (!rule || originUnlocked(meta, id)) return { ok: false, reason: '该出身已解锁' };
  const cost = rule.cost;
  if ((meta.karmaPoints || 0) < cost) return { ok: false, reason: `需 ${cost} 轮回点` };
  ensureKarmaEarned(meta);
  meta.karmaPoints -= cost;
  meta.purchasedOrigins = Array.from(new Set([...(meta.purchasedOrigins || []), id]));
  meta.unlockedOrigins = Array.from(new Set([...(meta.unlockedOrigins || []), id]));
  return { ok: true, id, name: o.name, cost };
}

/** 消耗轮回点立即解锁指定随身机缘（金手指）。 */
export function buyGFUnlock(meta, id) {
  const g = GOLDEN_FINGER_BY_ID[id];
  const rule = GF_UNLOCKS[id];
  if (!g) return { ok: false, reason: '无机缘记录' };
  if (!rule || goldenFingerUnlocked(meta, id)) return { ok: false, reason: '该机缘已解锁' };
  if (rule.paidOnly && !rule.test(meta || {})) return { ok: false, reason: `需先达成：${rule.hint}` };
  const cost = rule.cost;
  if ((meta.karmaPoints || 0) < cost) return { ok: false, reason: `需 ${cost} 轮回点` };
  ensureKarmaEarned(meta);
  meta.karmaPoints -= cost;
  meta.purchasedGF = Array.from(new Set([...(meta.purchasedGF || []), id]));
  meta.unlockedGF = Array.from(new Set([...(meta.unlockedGF || []), id]));
  return { ok: true, id, name: g.name, cost };
}

/** 结算一世后调用：把新满足里程碑的解锁写进 meta（免费解锁，不计入花费），返回新解锁的名字列表。 */
export function refreshUnlocks(meta) {
  const fresh = [];
  meta.unlockedOrigins = meta.unlockedOrigins || [];
  meta.unlockedGF = meta.unlockedGF || [];
  for (const o of ORIGINS) {
    const rule = ORIGIN_UNLOCKS[o.id];
    if (!rule || meta.unlockedOrigins.includes(o.id) || (meta.purchasedOrigins || []).includes(o.id)) continue;
    if (rule.test(meta)) { meta.unlockedOrigins.push(o.id); fresh.push(`出身「${o.name}」`); }
  }
  for (const g of GOLDEN_FINGERS) {
    const rule = GF_UNLOCKS[g.id];
    if (!rule || rule.paidOnly || meta.unlockedGF.includes(g.id) || (meta.purchasedGF || []).includes(g.id)) continue;
    if (rule.test(meta)) { meta.unlockedGF.push(g.id); fresh.push(`机缘「${g.name}」`); }
  }
  return fresh;
}

/* ------------------------------ 轮回点消耗总账（供存档合并守恒） ------------------------------ */

export function spentTotalKarma(meta = {}) {
  let spent = 0;
  // 1. 十二轮回天赋
  const map = { ...(meta.talentLevels || {}) };
  for (const id of meta.talents || []) if (!map[id]) map[id] = 1;
  for (const [id, lv] of Object.entries(map)) {
    const t = TALENT_BY_ID[id];
    const n = Math.max(0, Number(lv) || 0);
    if (!t || !n) continue;
    spent += talentLevelsCost(t, Math.min(TALENT_LEVEL_MULT.length, n));
  }
  // 2. 轮回点购买的出身解锁
  for (const id of new Set(meta.purchasedOrigins || [])) {
    if (ORIGIN_UNLOCKS[id]) spent += ORIGIN_UNLOCKS[id].cost;
  }
  // 3. 轮回点购买的机缘解锁
  for (const id of new Set(meta.purchasedGF || [])) {
    if (GF_UNLOCKS[id]) spent += GF_UNLOCKS[id].cost;
  }
  // 4. 轮回特权升级
  for (const [id, lv] of Object.entries(meta.metaUpgrades || {})) {
    const def = META_UPGRADE_BY_ID[id];
    const n = Math.max(0, Math.min(def?.maxLevel || 0, Number(lv) || 0));
    if (!def || !n) continue;
    for (let i = 0; i < n; i++) spent += def.costs[i] || 0;
  }
  // 5. v9.13 道果
  spent += daoGuoTotalCost(daoGuoLevel(meta));
  // 6. v9.13 定根玉台每次指定灵根花的点
  spent += Math.max(0, Number(meta.rootDesignSpent) || 0);
  return spent;
}

/* ------------------------------ v9.13 道果：轮回点的长线去处 ------------------------------ */
/**
 * 宝阁买完以后轮回点还有地方用：道果一级一级往上种，最高六十级，越往后越贵（30、40、50……点）。
 * 每级让攻、防、气血 +2%，但只在劫中显化：一重劫最多显化 5 级，十二重劫才能把六十级全用上。
 * 常世（零重劫）不加——道果是用来往高劫数走的，不会让本来就不难的常世更容易。
 */
export const DAOGUO_MAX = 60;
export function daoGuoLevel(meta) {
  return Math.max(0, Math.min(DAOGUO_MAX, Number(meta?.daoGuo) || 0));
}
export function daoGuoCost(nextLevel) {
  return 30 + 10 * (Math.max(1, nextLevel) - 1);
}
export function daoGuoTotalCost(level) {
  const n = Math.max(0, Math.min(DAOGUO_MAX, level | 0));
  return 30 * n + 5 * n * (n - 1);
}
export function daoGuoEffective(level, jieshu) {
  return Math.max(0, Math.min(level | 0, 5 * Math.max(0, jieshu | 0)));
}
export function buyDaoGuo(meta) {
  const cur = daoGuoLevel(meta);
  if (cur >= DAOGUO_MAX) return { ok: false, reason: '道果已满六十级' };
  const cost = daoGuoCost(cur + 1);
  if ((meta.karmaPoints || 0) < cost) return { ok: false, reason: `需 ${cost} 轮回点` };
  ensureKarmaEarned(meta);
  meta.karmaPoints -= cost;
  meta.daoGuo = cur + 1;
  return { ok: true, level: cur + 1, cost };
}

/** v9.13 劫数过关：修到这一境才算过了这一重劫（零重劫另可活过第 200 年）。已经过的不收回。 */
export const JIESHU_CLEAR_REALM = [3, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10];
/** 第一次过某一重劫给的轮回点。 */
export function jieshuFirstClearKarma(j) {
  return j >= 1 ? 15 * j : 0;
}

/* ------------------------------ 结局收录与轮回积分结算 ------------------------------ */

/**
 * v9.8.1：终局「看视频再领」改为再领本世结算的一半（原为再领一整份）。
 * 只影响之后的结算，已有的轮回点、已买的特权和解锁不动。
 */
export const AD_KARMA_BONUS_RATE = 0.5;
export function adKarmaBonus(total) {
  const t = Math.max(0, Number(total) || 0);
  return t <= 0 ? 0 : Math.max(1, Math.round(t * AD_KARMA_BONUS_RATE));
}

export const ENDING_TIER_KARMA = { 凡: 2, 黄: 4, 玄: 6, 地: 9, 天: 14, 仙: 22 };

/**
 * 在所有满足条件的结局中挑一个：优先尚未收录的（其中按 priority 最高），
 * 全都收录过才落回 priority 最高的那一个。返回 { ending, candidates }。
 */
export function chooseEnding(meta, matches) {
  const sorted = [...matches].sort((a, b) => b.priority - a.priority);
  const seen = new Set(meta?.unlockedEndings || []);
  const fresh = sorted.find((e) => !seen.has(e.id));
  return { ending: fresh || sorted[0] || null, candidates: sorted };
}

function gradeBonusKarma(score = 0) {
  const s = Number(score) || 0;
  if (s >= 85) return { pts: 15, label: '甲等评定' };
  if (s >= 70) return { pts: 9, label: '乙等评定' };
  if (s >= 50) return { pts: 5, label: '丙等评定' };
  if (s >= 30) return { pts: 2, label: '丁等评定' };
  return { pts: 0, label: '' };
}

/**
 * 一世结算的轮回积分：
 * 历世保底 + 止步境界 + 一世评等 + 修道年岁 + 改写史册 + 首见结局 + 凡骨挑战，
 * 再乘「劫数倍率 × 轮回印记倍率」，返回逐项明细 items 供结局页展示。
 */
export function endingKarma({
  ending, firstTime, realm = 0, jieshu = 0, pureMortal = false, pureMortalAscended = false,
  lifeScore = 0, years = 0, rewrites = 0, meta = null,
  earlyBingjie = false, repeatRun = false, prevMaxBase = 0, marks = 0, transcend = false, designatePenalty = 0,
}) {
  const items = [];
  const first = firstTime ? (ENDING_TIER_KARMA[ending?.tier] || 3) : 0;

  let fullBase = 0;
  const normalItems = [];
  if (!earlyBingjie) {
    const baseKeep = 3;
    normalItems.push({ label: '历世保底', pts: baseKeep });

    const r = Math.max(0, realm | 0);
    const realmPts = r * 2; // v9.8.1：每个大境界 3 → 2 点，只影响之后的结算
    if (realmPts > 0) normalItems.push({ label: `止步${REALMS[r]?.name || '高境'}`, pts: realmPts });

    const gb = gradeBonusKarma(lifeScore);
    if (gb.pts > 0) normalItems.push({ label: gb.label, pts: gb.pts });

    const yearPts = Math.min(12, Math.floor(Math.max(0, Number(years) || 0) / 50));
    if (yearPts > 0) normalItems.push({ label: `修道 ${Math.floor(years)} 载`, pts: yearPts });

    const rewritePts = Math.min(10, Math.max(0, rewrites | 0) * 2);
    if (rewritePts > 0) normalItems.push({ label: `改写史册 ×${rewrites}`, pts: rewritePts });

    const markPts = Math.min(10, Math.max(0, marks | 0) * 2);
    if (markPts > 0) normalItems.push({ label: `大道印记 ×${marks}`, pts: markPts });
    if (transcend) normalItems.push({ label: '破界超脱', pts: 10 + 3 * Math.min(5, Math.max(0, marks | 0)) });

    const mortalPts = pureMortal ? (pureMortalAscended ? 10 : 4) : 0;
    if (mortalPts > 0) normalItems.push({ label: pureMortalAscended ? '无垢道骨·赤手金仙' : '赤手凡骨挑战', pts: mortalPts });

    fullBase = normalItems.reduce((a, x) => a + x.pts, 0);
  }

  let effectiveRepeat = Boolean(repeatRun);
  if (earlyBingjie) {
    // 入世不足 5 载且未筑基零斩敌即主动兵解：不发放轮回点，彻底杜绝 3 秒开局兵解刷分
  } else if (repeatRun) {
    const prev = Math.max(0, Number(prevMaxBase) || 0);
    const diffBase = Math.max(0, fullBase - prev);
    if (diffBase > 0) {
      effectiveRepeat = false;
      items.push({ label: `破境续写差额（已结 ${prev}）`, pts: diffBase });
      if (first > 0) items.push({ label: `首见${ending?.tier ? `${ending.tier}阶` : ''}结局`, pts: first });
    } else if (first > 0) {
      items.push({ label: `首见${ending?.tier ? `${ending.tier}阶` : ''}结局`, pts: first });
    }
  } else {
    items.push(...normalItems);
    if (first > 0) items.push({ label: `首见${ending?.tier ? `${ending.tier}阶` : ''}结局`, pts: first });
  }

  const subtotal = items.reduce((a, x) => a + x.pts, 0);
  const base = Math.max(0, subtotal - first);
  const jieshuMult = jieshuMods(jieshu).karmaMult;
  const rateMult = karmaBonusMultOf(meta);
  const designMult = 1 - Math.max(0, Math.min(0.5, Number(designatePenalty) || 0));
  const mult = +(jieshuMult * rateMult * designMult).toFixed(4);
  const total = subtotal <= 0 ? 0 : Math.max(1, Math.round(subtotal * mult));
  return { base, rawBase: fullBase, first, subtotal, jieshuMult, rateMult, designMult, mult, total, items, earlyBingjie, repeatRun: effectiveRepeat };
}

/** 一世终了时更新跨世统计（解锁条件读这些）。 */
export function recordLifeStats(meta, state) {
  const c = state.char;
  const attainedRealm = (state.tribulation || state.flags?.['渡劫失败']) ? Math.max(0, (c.realm || 0) - 1) : (c.realm || 0);
  meta.maxRealm = Math.max(meta.maxRealm || 0, attainedRealm);
  meta.maxAge = Math.max(meta.maxAge || 0, Math.floor((c.age || 0) / 12));
  meta.totalKills = (meta.totalKills || 0) + (state.stats?.kills || 0);
  const regions = Object.keys(c.regionProgress || {}).length;
  meta.maxRegions = Math.max(meta.maxRegions || 0, regions);
  const year = Math.max(1, Math.floor(((c.age || 192) - 192) / 12) + 1);
  meta.maxYear = Math.max(meta.maxYear || 0, year);
  const j = c.jieshu || 0;
  // v9.13：过关要修到这一重劫要求的境界（零重劫活过第 200 年也算）；越高的劫要修得越深
  const needRealm = JIESHU_CLEAR_REALM[Math.min(JIESHU_MAX, j)] ?? 9;
  if ((j === 0 && year >= 200) || attainedRealm >= needRealm) meta.jieshuCleared = Math.max(meta.jieshuCleared ?? -1, j);
  // v9.13 玄灵谱：自然测出（或蜕变得来）的灵根修到对应境界即铭道；定根指定的不算第一次铭道
  const rid = c.rootId;
  if (ROOT_TIERS[rid] && !state.flags?.rootDesignated && attainedRealm >= ROOT_MASTERY_REALM[rootTier(rid)]) {
    meta.rootMastery = Array.from(new Set([...rootMasteryList(meta), rid]));
  }
  // 洗髓灵台的解锁条件：以五灵根或伪灵根活过六十岁（按开局灵根算，蜕变后也算）
  const startRoot = state.flags?.startRootId || rid;
  if (LOW_ROOTS.includes(startRoot) && (c.age || 0) >= 60 * 12) meta.lowRootSurvived = true;
  if (meta.metaVersion === 9) {
    meta.unlockedGF = Array.from(new Set([...(meta.unlockedGF || []), 'gf_bottle', 'gf_sword_elder', 'gf_none']));
  }
  meta.metaVersion = META_VERSION;
}

/** 当前可选的最高劫数：过了第 j 重劫（v9.13 起要修到 JIESHU_CLEAR_REALM[j] 那一境）即可开第 j+1 重。 */
export function maxSelectableJieshu(meta) {
  const unlocked = (meta?.maxRealm || 0) >= 2
    || (meta?.maxYear || 0) >= 200
    || (meta?.jieshuCleared ?? -1) >= 0;
  if (!unlocked) return 0;
  const done = Math.max(0, meta?.jieshuCleared ?? 0);
  return Math.min(JIESHU_MAX, done + 1);
}

/* ------------------------------ 轮回遗泽 ------------------------------ */

const NON_LEGACY_ITEMS = new Set(['tianjie_dan']);

/** 一世终了时可带走的东西。 */
export function legacyOptions(state) {
  const c = state.char;
  const opts = [];
  const gradeRank = { 凡: 0, 黄: 1, 玄: 2, 地: 3, 天: 4, 仙: 5 };
  const techs = [...(c.techniques || [])]
    .filter((t) => !String(t.id).startsWith('gf_'))
    .sort((a, b) => (gradeRank[b.grade] || 0) - (gradeRank[a.grade] || 0));
  for (const t of techs.slice(0, 6)) {
    const { sectId: _dropSect, ...cleanTech } = t;
    opts.push({ kind: 'tech', id: t.id, label: `功法 ${t.name}`, payload: cleanTech });
  }
  const items = (c.inventory || [])
    .map((it) => ({ it, def: ITEM_BY_ID[it.id] }))
    .filter(({ it, def }) => def && it.qty > 0 && !NON_LEGACY_ITEMS.has(it.id) && def.type !== '丹药'
      && (def.equip || ['地', '天', '仙'].includes(def.tier) || (def.price || 0) >= 3000))
    .sort((a, b) => (b.def.price || 0) - (a.def.price || 0));
  for (const { it, def } of items.slice(0, 4)) {
    opts.push({ kind: 'item', id: it.id, label: `宝物 ${def.name}`, payload: { id: it.id } });
  }
  const stones = Math.min(200000, Math.floor((c.stones || 0) * 0.1));
  if (stones >= 100) opts.push({ kind: 'stones', id: 'stones', label: `一成家财 ${stones.toLocaleString()} 灵石`, payload: { stones } });
  const laws = Object.entries(c.laws || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (laws.length) opts.push({ kind: 'law', id: laws[0][0], label: '一缕道韵（主修法则开局即一重）', payload: { lawId: laws[0][0] } });
  return opts;
}

/** 把选中的遗泽写进 meta.pendingLegacy，供下一世 createRun 读取。 */
export function setLegacy(meta, picks) {
  meta.pendingLegacy = picks.map((p) => ({ kind: p.kind, id: p.id, payload: p.payload }));
}

/* ------------------------------ 旧存档迁移 ------------------------------ */

export function migrateMeta(meta) {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return meta;
  const ensureArr = (v) => (Array.isArray(v) ? v : []);
  const ensureObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  meta.talents = ensureArr(meta.talents);
  meta.unlockedOrigins = ensureArr(meta.unlockedOrigins);
  meta.purchasedOrigins = ensureArr(meta.purchasedOrigins);
  meta.unlockedGF = ensureArr(meta.unlockedGF);
  meta.purchasedGF = ensureArr(meta.purchasedGF);
  meta.unlockedEndings = ensureArr(meta.unlockedEndings);
  meta.settledRuns = ensureArr(meta.settledRuns);
  meta.doubledRuns = ensureArr(meta.doubledRuns);
  meta.pendingLegacy = ensureArr(meta.pendingLegacy);
  meta.rootsSeen = ensureArr(meta.rootsSeen);
  meta.sectsJoined = ensureArr(meta.sectsJoined);
  meta.techniquesSeen = ensureArr(meta.techniquesSeen);
  if (meta.pastLives != null) meta.pastLives = ensureArr(meta.pastLives);
  meta.achievements = ensureObj(meta.achievements);
  meta.handbook = ensureObj(meta.handbook);
  meta.endingCounts = ensureObj(meta.endingCounts);
  meta.settledRunKarma = ensureObj(meta.settledRunKarma);
  if (!Number.isFinite(Number(meta.karmaPoints))) meta.karmaPoints = 0;
  if (!Number.isFinite(Number(meta.runs))) meta.runs = 0;
  if (!Number.isFinite(Number(meta.cycle))) meta.cycle = 1;

  const v = meta.metaVersion || 0;
  // 旧存档迁移（严格不计入 purchased*，保障 spentTotalKarma 绝对守恒）：
  // 1. v8 及之前已玩过至少一世的老玩家：保留全部 11 出身与 9 机缘，不收回
  if (legacyOpen(meta)) {
    meta.unlockedOrigins = Array.from(new Set([...meta.unlockedOrigins, ...ORIGINS.map((o) => o.id)]));
    meta.unlockedGF = Array.from(new Set([...meta.unlockedGF, ...GOLDEN_FINGERS.map((g) => g.id)]));
    meta.metaVersion = META_VERSION;
  } else if (v === 9 && (meta.runs || 0) >= 1) {
    // 2. v9 已开过局的老玩家：永久保留原 v9 初始免费开放的「掌天小绿瓶」等机缘，绝不收回
    meta.unlockedGF = Array.from(new Set([...meta.unlockedGF, 'gf_bottle', 'gf_sword_elder', 'gf_none']));
    meta.metaVersion = META_VERSION;
  }
  if (!meta.talentLevels || typeof meta.talentLevels !== 'object' || Array.isArray(meta.talentLevels)) {
    meta.talentLevels = {};
    for (const id of meta.talents) meta.talentLevels[id] = 1;
  } else {
    for (const id of meta.talents) if (!meta.talentLevels[id]) meta.talentLevels[id] = 1;
  }
  meta.metaUpgrades = ensureObj(meta.metaUpgrades);
  meta.rootMastery = ensureArr(meta.rootMastery);
  // v9.13 宝阁改价：老存档第一次读到时，把已买东西按新价多出来的部分补进「累计获得」，剩余轮回点保持不变
  if ((Number(meta.priceV) || 1) < PRICE_VERSION) {
    const up = priceUpliftV2(meta);
    if (up > 0) {
      const oldSpent = spentTotalKarma(meta) - up;
      const earned = Math.max(Number(meta.karmaEarned) || 0, (Number(meta.karmaPoints) || 0) + oldSpent);
      meta.karmaEarned = earned + up;
      meta.priceUplift = up; // 记下补了多少（每日机缘估「一世挣多少」时要扣掉）
    }
    meta.priceV = PRICE_VERSION;
  }
  if (!Number.isFinite(Number(meta.maxRealm))) {
    const tiers = meta.unlockedEndings.map((id) => ENDING_BY_ID[id]?.tier);
    meta.maxRealm = tiers.includes('仙') ? 9 : 0;
  }
  return meta;
}

/* ------------------------------ 模拟器用：自动加点 ------------------------------ */

export function autoSpend(meta) {
  migrateMeta(meta);
  for (;;) {
    let best = null;
    for (const t of TALENTS) {
      const lv = talentLevel(meta, t.id);
      if (lv >= TALENT_MAX_LEVEL) continue;
      const cost = talentCost(t, lv + 1);
      if (cost <= (meta.karmaPoints || 0) && (!best || cost < best.cost)) best = { id: t.id, cost };
    }
    if (!best) break;
    buyTalentLevel(meta, best.id);
  }
}

export { ENDINGS };
