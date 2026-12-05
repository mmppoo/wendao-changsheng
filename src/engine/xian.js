/**
 * v10 仙界篇（大罗之后的新游戏 · 本机版）。规则全在这里，纯函数，时间一律由调用方传入（now 毫秒），方便测试。
 *
 * - 第一次修成大罗，生成一个永久的「仙身」，存在跨世存档 meta.xian 里，跟账号走，不再轮回。
 * - 仙界跟现实时间走：现实 1 天 = 仙界 1 年 = 凡界 1000 年。仙界没有闭关，修为（道行）只能一天天攒。
 * - 十境四层；破大境除了道行，还要法则、神庭职位、破境试炼（都是「离开这一境」的条件）。
 * - 神庭八品职位，名额固定，挑战高一品的在任者，赢了换位；本机版由仙界 NPC 坐满（按种子生成，不存档）。
 * - 防改时间：往回拨什么都不给；天时最多攒 24 小时；每天的次数按日期记，日期往回拨按「已用完」算。
 */
// 不引 ads.js（服务器也要用这份规则，ads.js 会带进一堆游戏代码）
// 仙界的「一天」「一周」一律按北京时间算（和服务器、联网玩法同一个日子），不跟手机时区走：
// 手机切到东边时区再切回来，不能把明天的次数提前用掉、再回到今天重领。
const BJ_OFFSET = 8 * 3600 * 1000;
/** 北京时间的日期（YYYY-MM-DD）。 */
export function cnDateKey(now) {
  const t = Number(now);
  return Number.isFinite(t) ? new Date(t + BJ_OFFSET).toISOString().slice(0, 10) : '';
}
/** 北京时间的第几周（周一换周）。 */
export function cnWeekNo(now) {
  return Math.floor((Math.floor((Number(now) + BJ_OFFSET) / (24 * 3600 * 1000)) + 3) / 7);
}
import { LAWS, LAW_BY_ID, LAW_STAGES } from '../data/realms.js';
import { buildFighter, fight as runFight, ringCounter } from './xianFight.js';
import { NPC_ARCHES } from '../data/xianSkills.js';
import {
  RES_IDS, BONUS_CAP, BONUS_TOTAL_CAP, TYPICAL_BONUS, TYPICAL_RAMP_DAYS, tierOfRealm,
  RECIPE_BY_ID, GEAR_SLOTS, GEAR_GRADES, GEAR_QUALITIES, SLOT_CAP, REFINE_STEP, SPIRIT_STEP,
  LINGYIN, AFFIXES, SET_BONUS, SPIRIT_SKILLS, WANFA_BONUS, wonderBonus, GEAR_LIM, APEX_MULT, MENTOR,
} from '../data/xianCraft.js';

export const HOUR = 3600 * 1000;
export const DAY = 24 * HOUR;
/** 1 份道行 = 10 点 */
export const FEN = 10;

export const XIAN_LAYERS = ['初期', '中期', '后期', '圆满'];

/**
 * 十境。need：每一层要的道行（四层一样）。gate：离开这一境（破入下一境）还要的条件。
 * 数值按「每天上线、做满差事」约 355 天修满来定（tests/xian.test.mjs 里有三种玩家的模拟）。
 */
/**
 * 每一层要的道行 = 基础 need × NEED_SCALE（v10.3 放慢：全勤一年到鸿蒙、约 900 天修满）。
 * 第 0 位起对应准圣…无极；由 tests/xian-bots.mjs 校准。
 */
export const NEED_SCALE = [1.455, 1.602, 2.607, 3.226, 3.63, 3.419, 3.046, 2.703, 2.276, 1.8];
/**
 * 十境。gate：离开这一境还要的条件（v10.3 四道门槛：法则 / 神庭 / 镇魔塔层数，最后渡破境天劫）。
 * trial：这一境的破境天劫（要渡劫丹；输了调息一天、叠一层劫韵）。
 */
export const XIAN_REALMS = [
  { id: 'zhunsheng', name: '准圣', need: 1550, gate: { fullLaws: 6, tower: 15, trial: 'jie0' }, desc: '大罗之上，半步圣境。第六道法则圆满、镇魔塔十五层，再渡准圣心魔劫。' },
  { id: 'hunyuan', name: '混元', need: 2200, gate: { tower: 75, trial: 'jie1' }, desc: '混元一气，万法归一。镇魔塔七十五层，再渡混元雷劫。' },
  { id: 'shengren', name: '圣人', need: 2900, gate: { rank: 7, tower: 125, trial: 'jie2' }, desc: '圣人不死。当过天将、镇魔塔一百二十五层，再渡三灾圣劫。' },
  { id: 'tianzun', name: '天尊', need: 4150, gate: { fullLaws: 7, tower: 175, trial: 'jie3' }, desc: '天尊临世。七道圆满、镇魔塔一百七十五层，再渡五衰天尊劫。' },
  { id: 'daozu', name: '道祖', need: 5400, gate: { ruLaws: 1, tower: 225, trial: 'jie4' }, desc: '一道开宗。一道入道、镇魔塔二百二十五层，再渡六道劫。' },
  { id: 'hongmeng', name: '鸿蒙', need: 7500, gate: { rank: 4, tower: 275, trial: 'jie5' }, desc: '鸿蒙未判。当过二十八星宿、镇魔塔二百七十五层，再渡鸿蒙紫气劫。' },
  { id: 'taichu', name: '太初', need: 9800, gate: { fullLaws: 8, ruLaws: 2, tower: 325, trial: 'jie6' }, desc: '太初有道。八道圆满、两道入道、镇魔塔三百二十五层，再渡太初裂空劫。' },
  { id: 'taishi', name: '太始', need: 11600, gate: { heLaws: 1, tower: 375, trial: 'jie7' }, desc: '太始成形。一道合道、镇魔塔三百七十五层，再渡太始万象劫。' },
  { id: 'taiji', name: '太极', need: 15700, gate: { rank: 3, ruLaws: 3, tower: 425, trial: 'jie8' }, desc: '太极生两仪。当过五方帝君、三道入道、镇魔塔四百二十五层，再渡阴阳逆乱大劫。' },
  { id: 'wuji', name: '无极', need: 27950, gate: null, desc: '无极而太极。仙道顶点，可以去争神庭之主。' },
].map((r, i) => ({ ...r, need: Math.round(r.need * NEED_SCALE[i] / 10) * 10 }));

/** 破境天劫（每一境一道）。mult：比同境圆满的普通仙家强多少。旧版四道试炼的名字留着认老存档。 */
export const XIAN_TRIALS = {
  jie0: { name: '准圣心魔劫', foe: '心魔', mult: 1.0 },
  jie1: { name: '混元雷劫', foe: '混元劫雷', mult: 1.03 },
  jie2: { name: '三灾圣劫', foe: '三灾劫主', mult: 1.05 },
  jie3: { name: '五衰天尊劫', foe: '天人五衰', mult: 1.07 },
  jie4: { name: '六道劫', foe: '六道轮回影', mult: 1.09 },
  jie5: { name: '鸿蒙紫气劫', foe: '鸿蒙劫灵', mult: 1.11 },
  jie6: { name: '太初裂空劫', foe: '太初古神', mult: 1.13 },
  jie7: { name: '太始万象劫', foe: '万象劫主', mult: 1.15 },
  jie8: { name: '阴阳逆乱大劫', foe: '两仪道影', mult: 1.18 },
  hunyuan: { name: '混元试炼', foe: '混元劫主', mult: 1.12 },
  tianzun: { name: '天尊试炼', foe: '天尊心魔', mult: 1.15 },
  taichu: { name: '太初试炼', foe: '太初古神', mult: 1.18 },
  taiji: { name: '太极试炼', foe: '两仪道影', mult: 1.2 },
};
/** 旧版试炼过了，算这一境的天劫也渡过了。 */
const LEGACY_TRIAL = { hunyuan: 'jie1', tianzun: 'jie3', taichu: 'jie6', taiji: 'jie8' };
export const JIE_COOLDOWN_MS = 24 * 3600 * 1000;
export const JIEYUN_STEP = 0.08;

/** 仙界的法则多两段：圆满之上「入道」「合道」。 */
export const XIAN_LAW_STAGES = [...LAW_STAGES, '入道', '合道'];
export const LAW_FULL = LAW_STAGES.length - 1; // 5 圆满
export const LAW_RU = LAW_FULL + 1; // 6 入道
export const LAW_HE = LAW_FULL + 2; // 7 合道
export function lawNeed(level) {
  if (level < LAW_FULL) return 300 * (level + 1);
  if (level === LAW_FULL) return 8000;
  if (level === LAW_RU) return 20000;
  return Infinity;
}

/**
 * 神庭八品。rank 1 最高。minRealm：坐这个位置最低要的境界（下标）。
 * speed：天时道行倍率。salary：每天俸禄（份）。seats：全服名额（天兵不限）。
 */
export const COURT_RANKS = [
  null,
  { rank: 1, name: '神庭之主', seats: 1, minRealm: 9, speed: 3, salary: 20 },
  { rank: 2, name: '四御', seats: 4, minRealm: 8, speed: 2.5, salary: 16 },
  { rank: 3, name: '五方帝君', seats: 5, minRealm: 6, speed: 2.2, salary: 13 },
  { rank: 4, name: '二十八星宿', seats: 28, minRealm: 5, speed: 1.9, salary: 10 },
  { rank: 5, name: '三十六天罡', seats: 36, minRealm: 4, speed: 1.7, salary: 8 },
  { rank: 6, name: '七十二地煞', seats: 72, minRealm: 3, speed: 1.5, salary: 6 },
  { rank: 7, name: '天将', seats: 360, minRealm: 2, speed: 1.3, salary: 4 },
  { rank: 8, name: '天兵', seats: Infinity, minRealm: 0, speed: 1.1, salary: 2 },
];
export const RANK_NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八'];

/** 八个司：管什么就拿什么。 */
export const OFFICES = [
  { id: 'pantao', name: '蟠桃园', short: '仙果', desc: '差事道行多五成', chore: ['看守蟠桃树', '清点九千年仙桃', '驱赶偷桃的灵猴'] },
  { id: 'danfang', name: '太上丹房', short: '仙丹', desc: '每天领一枚九转仙丹（道行 +5 份）', chore: ['看守八卦炉', '分拣仙草', '试新炼的丹'] },
  { id: 'yaochi', name: '瑶池', short: '法则', desc: '法则领悟快五成', chore: ['在瑶池边参悟', '整理诸天法则图卷', '迎送赴宴的仙家'] },
  { id: 'tianhe', name: '天河', short: '仙晶', desc: '俸禄多六成', chore: ['巡视天河水军', '打捞落入天河的星砂', '操练天河水兵'] },
  { id: 'leibu', name: '雷部', short: '天劫', desc: '试炼与挑战战力 +8%，雷霆法则领悟加倍', chore: ['给下界渡劫者行雷', '校准五雷鼓', '巡查雷池'] },
  { id: 'doubu', name: '斗部', short: '斗法', desc: '每天多一次挑战，挑战战力 +5%', chore: ['点校周天星斗', '陪新晋天将演武', '巡守南天门'] },
  { id: 'siming', name: '司命府', short: '气运', desc: '试炼奖励多五成，每日机缘翻倍', chore: ['誊抄下界命簿', '核对因果账', '查访气运异动'] },
  { id: 'tianshu', name: '天枢院', short: '任免', desc: '挑战冷却减半，守位战力 +10%', chore: ['审核仙官考绩', '起草任免文书', '巡查各司'] },
];
export const OFFICE_BY_ID = Object.fromEntries(OFFICES.map((o) => [o.id, o]));
/** 司务：每个司自己的小差事（做别的玩法顺手完成），每完成一次记 1 点司绩，一天最多 3 点。 */
export const DUTIES = {
  pantao: { act: ['mijing', 'trial'], text: '走一趟秘境采办仙果，或打一场每日试炼' },
  danfang: { act: ['pill', 'mijing'], text: '收一炉成丹，或去秘境采药' },
  yaochi: { act: ['exam', 'trial'], text: '参加一次法则秘考，或打一场每日试炼' },
  tianhe: { act: ['tower', 'practice'], text: '镇魔塔胜一层、领镇魔所得，或演武一场' },
  leibu: { act: ['trial', 'challenge'], text: '打一场每日试炼，或挑战一次神庭仙位' },
  doubu: { act: ['challenge', 'practice'], text: '挑战一次神庭仙位，或去镇魔塔演武一场' },
  siming: { act: ['bounty', 'trial'], text: '交一张天庭悬赏，或打一场每日试炼' },
  tianshu: { act: ['forge', 'practice'], text: '收一件仙器、祭炼一次，或演武一场' },
};
export const SIJI_DAY_MAX = 3;
/** 三品以上：上周司绩不到 6 点、本周也不到 3 点，就是「虚职」——俸禄和天时加速打对折。 */
export const SIJI_KEEP_LAST = 6;
export const SIJI_KEEP_NOW = 3;
/** 上周司绩满 10 点，本周可以领一次司务赏。 */
export const SIJI_REWARD_NEED = 10;
export const DUTY_REWARD = {
  pantao: { 'cao@': 6, fu_lingquan: 1 }, danfang: { 'cao@': 3, fu_hanshui: 2, danfang: 1 }, yaochi: { daoyun: 12 }, tianhe: { xianjing: 600, xingsha: 6 },
  leibu: { daoyun: 6, xingsha: 6 }, doubu: { qihun: 3, xianjing: 200 }, siming: { danfang: 2, xingsha: 4 }, tianshu: { qihun: 2, qitu: 1, 'jin@': 3 },
};

export const CHORES_PER_DAY = 3;
export const CHORE_FEN = 3;
export const TRIALS_PER_DAY = 3;
export const REALM_TRIALS_PER_DAY = 3;
export const CHALLENGES_PER_DAY = 3;
export const LIVES_PER_DAY = 2;
export const CHECKIN_FEN = 4;
export const TIANSHI_MAX_HOURS = 24;
export const TIANSHI_LAW_PER_HOUR = 15;
export const PROTECT_MS = 6 * HOUR;
export const COOLDOWN_MS = 30 * 60 * 1000;
export const DEFENSE_WINDOW_MS = 8 * HOUR;

// ---------- 小工具 ----------
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rand01(str) { return (hash(str) % 1000003) / 1000003; }
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
function dateOf(now) { return cnDateKey(now); }

export function realmName(xian) {
  const r = XIAN_REALMS[xian?.realm || 0];
  return `${r.name}${XIAN_LAYERS[xian?.layer || 0]}`;
}
export function layerNeed(xian) { return XIAN_REALMS[xian.realm || 0].need; }

/** 仙历：第几年几月；凡界已过多少年。 */
export function xianCalendar(xian, now) {
  const ms = Math.max(0, num(now) - num(xian?.bornAt, now));
  const days = ms / DAY;
  const year = Math.floor(days) + 1;
  const month = Math.min(12, Math.floor((days % 1) * 12) + 1);
  return { year, month, days, mortalYears: Math.floor(days * 1000) };
}
export function mortalYearsText(y) {
  if (y >= 10000) return `${(Math.floor(y / 1000) / 10).toLocaleString()} 万年`;
  return `${y.toLocaleString()} 年`;
}

// ---------- 生成仙身 ----------
const DEFAULT_LAW_ORDER = ['sword', 'thunder', 'time', 'space', 'chaos', 'star', 'array', 'karma', 'pill', 'blood'];

/** 证道时带进仙界的法则：至少五道圆满（修成大罗本来就要五道圆满；老存档没记录时按默认补齐）。 */
export function startLaws(src = {}) {
  const laws = {};
  for (const l of LAWS) laws[l.id] = Math.max(0, Math.min(LAW_FULL, Math.floor(num(src?.[l.id]))));
  const order = [...LAWS.map((l) => l.id)].sort((a, b) => (laws[b] - laws[a]) || (DEFAULT_LAW_ORDER.indexOf(a) - DEFAULT_LAW_ORDER.indexOf(b)));
  let full = order.filter((id) => laws[id] >= LAW_FULL).length;
  for (const id of order) {
    if (full >= 5) break;
    if (laws[id] < LAW_FULL) { laws[id] = LAW_FULL; full++; }
  }
  return laws;
}

export function createXian({ now, name = '无名', laws = {}, mainLaw = null, seed = null, from = 'ascend' } = {}) {
  const L = startLaws(laws);
  const main = mainLaw && LAW_BY_ID[mainLaw] && L[mainLaw] < LAW_HE ? mainLaw : firstUnfinishedLaw(L);
  return {
    v: 1,
    from,
    bornAt: num(now),
    seed: seed == null ? hash(`${name}|${now}`) : num(seed),
    name: String(name || '无名').slice(0, 12),
    realm: 0,
    layer: 0,
    dx: 0,
    dxTotal: 0,
    laws: L,
    lawExp: {},
    mainLaw: main,
    office: null,
    lastSeen: num(now),
    tianshiAt: num(now),
    day: { date: dateOf(now) },
    trials: {},
    court: { mine: null, seats: {}, best: 8, protectUntil: 0, cooldownUntil: 0, defendedAt: num(now), reports: [] },
    stats: { wins: 0, losses: 0, defends: 0, lost: 0, chores: 0, trials: 0 },
    pills: 0,
    craft: normalizeCraft(null, now),
  };
}

function firstUnfinishedLaw(laws) {
  const ids = LAWS.map((l) => l.id);
  const notFull = ids.filter((id) => (laws[id] || 0) < LAW_FULL).sort((a, b) => (laws[b] || 0) - (laws[a] || 0));
  if (notFull.length) return notFull[0];
  const notHe = ids.filter((id) => (laws[id] || 0) < LAW_HE);
  return notHe[0] || ids[0];
}

/** 老存档补一下字段（版本升级、合并后都调一次）。 */
export function normalizeXian(x) {
  if (!x || typeof x !== 'object') return null;
  x.v = 1;
  x.realm = Math.max(0, Math.min(XIAN_REALMS.length - 1, Math.floor(num(x.realm))));
  x.layer = Math.max(0, Math.min(3, Math.floor(num(x.layer))));
  x.dx = Math.max(0, num(x.dx));
  x.dxTotal = Math.max(x.dx, num(x.dxTotal));
  x.laws = x.laws && typeof x.laws === 'object' ? x.laws : startLaws();
  for (const l of LAWS) x.laws[l.id] = Math.max(0, Math.min(LAW_HE, Math.floor(num(x.laws[l.id]))));
  x.lawExp = x.lawExp && typeof x.lawExp === 'object' ? x.lawExp : {};
  if (!LAW_BY_ID[x.mainLaw]) x.mainLaw = firstUnfinishedLaw(x.laws);
  if (x.office && !OFFICE_BY_ID[x.office]) x.office = null;
  x.bornAt = num(x.bornAt, Date.now());
  x.lastSeen = Math.max(num(x.lastSeen), x.bornAt);
  x.tianshiAt = num(x.tianshiAt, x.bornAt);
  x.day = x.day && typeof x.day === 'object' ? x.day : { date: '' };
  x.trials = x.trials && typeof x.trials === 'object' ? x.trials : {};
  for (const [old, nu] of Object.entries(LEGACY_TRIAL)) if (x.trials[old] && !x.trials[nu]) x.trials[nu] = x.trials[old];
  if (x.daopu && !Array.isArray(x.daopu)) delete x.daopu;
  // 法则瓶颈：冲 5、6、7 重要先过秘考（文考 + 武考）。老存档已有的重数都算过了。
  const lg = x.lawGate && typeof x.lawGate === 'object' ? x.lawGate : {};
  x.lawGate = Object.fromEntries(LAWS.map((l) => [l.id, Math.max(4, Math.min(LAW_HE, Math.floor(num(lg[l.id]))), num(x.laws[l.id]))]));
  x.jie = x.jie && typeof x.jie === 'object' ? { cd: num(x.jie.cd), stacks: Math.max(0, Math.min(3, Math.floor(num(x.jie.stacks)))) } : { cd: 0, stacks: 0 };
  const c = x.court && typeof x.court === 'object' ? x.court : {};
  x.court = {
    mine: typeof c.mine === 'string' ? c.mine : null,
    seats: c.seats && typeof c.seats === 'object' ? c.seats : {},
    best: Math.max(1, Math.min(8, Math.floor(num(c.best, 8)))),
    protectUntil: num(c.protectUntil),
    cooldownUntil: num(c.cooldownUntil),
    defendedAt: num(c.defendedAt, x.bornAt),
    reports: Array.isArray(c.reports) ? c.reports.slice(-12) : [],
    // v10.1 联网后官位以服务器为准
    ...(c.online ? { online: true, playerNo: c.playerNo || null, serverToday: c.serverToday || null } : {}),
  };
  x.stats = x.stats && typeof x.stats === 'object' ? x.stats : {};
  x.pills = Math.max(0, Math.floor(num(x.pills)));
  x.craft = normalizeCraft(x.craft, x.lastSeen);
  return x;
}

/**
 * v10.2 仙界内容第一期的存档：资源、丹炉炉位、成丹、仙器、秘境、镇魔塔。
 * since：这份仙身第一次见到新内容的时间（众仙、试炼跟着它慢慢变强，老玩家有 45 天补装备）。
 */
export function normalizeCraft(c, now) {
  const src = c && typeof c === 'object' ? c : {};
  const res = {};
  for (const id of RES_IDS) res[id] = Math.max(0, Math.floor(num(src.res?.[id])));
  const gear = {};
  for (const sl of GEAR_SLOTS) {
    const g = src.gear?.[sl.id];
    if (g && typeof g === 'object' && GEAR_GRADES[g.g]) {
      gear[sl.id] = {
        g: Math.floor(num(g.g)), q: Math.max(0, Math.min(GEAR_QUALITIES.length - 1, Math.floor(num(g.q)))), r: Math.max(0, Math.min(15, Math.floor(num(g.r)))), bless: Math.max(0, num(g.bless)), s: Math.max(0, Math.min(5, Math.floor(num(g.s)))),
        ly: LINGYIN[g.ly] ? g.ly : 'none', af: Array.isArray(g.af) ? g.af.filter((a) => a && AFFIXES[a.k]).slice(0, 3).map((a) => ({ k: a.k, v: Math.max(0, num(a.v)) })) : [],
        ...(g.cand && AFFIXES[g.cand.k] ? { cand: { idx: Math.floor(num(g.cand.idx)), k: g.cand.k, v: num(g.cand.v) } } : {}),
      };
    }
  }
  const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  return {
    since: num(src.since, num(now)) || num(now),
    res,
    seq: Math.max(0, Math.floor(num(src.seq))),
    jobs: Array.isArray(src.jobs) ? src.jobs.filter((j) => j && typeof j === 'object' && j.id).slice(0, 8) : [],
    collected: Array.isArray(src.collected) ? src.collected.slice(-60) : [],
    pity: obj(src.pity),
    bag: obj(src.bag),
    used: obj(src.used),
    week: obj(src.week),
    buff: obj(src.buff),
    gear,
    tower: {
      best: Math.max(0, Math.min(500, Math.floor(num(src.tower?.best)))),
      br: Object.fromEntries(Object.entries(obj(src.tower?.br)).filter(([k]) => LAW_BY_ID[k]).map(([k, v]) => [k, Math.max(0, Math.min(50, Math.floor(num(v))))])),
      yamo: src.tower?.yamo && typeof src.tower.yamo === 'object' ? { f: Math.floor(num(src.tower.yamo.f)), id: String(src.tower.yamo.id || '') } : null,
      pow: obj(src.tower?.pow),
    },
    furnace: Math.max(1, Math.min(9, Math.floor(num(src.furnace, 1)))),
    known: obj(src.known),
    mastery: obj(src.mastery),
    tox: Math.max(0, num(src.tox)),
    toxAt: num(src.toxAt, num(now)),
    mijing: obj(src.mijing),
    exam: obj(src.exam),
    duty: obj(src.duty),
    bounty: obj(src.bounty),
  };
}

/** 加资源（cao@ / jin@ 按境界换成对应阶的材料）。返回实际加了什么。 */
export function addRes(x, gain, realmForTier = null) {
  const out = {};
  if (!x.craft) x.craft = normalizeCraft(null, x.lastSeen);
  const tier = tierOfRealm(realmForTier == null ? x.realm : realmForTier);
  for (const [k0, v] of Object.entries(gain || {})) {
    const k = k0 === 'cao@' ? `cao${tier}` : k0 === 'jin@' ? `jin${tier}` : k0;
    const n = Math.max(0, Math.round(num(v)));
    if (!n || !(k in x.craft.res)) continue;
    x.craft.res[k] += n;
    out[k] = (out[k] || 0) + n;
  }
  return out;
}

// ---------- v10.2 战力加成 ----------
/** 一个仙器槽的加成：品阶底子 × 成色 + 祭炼，每槽最多 13%。 */
export function slotBonus(g) {
  if (!g || !GEAR_GRADES[g.g]) return 0;
  return Math.min(SLOT_CAP, GEAR_GRADES[g.g].base * GEAR_QUALITIES[g.q || 0].mult + REFINE_STEP * num(g.r) + SPIRIT_STEP * num(g.s));
}
export function gearBonus(x) {
  let b = 0;
  for (const sl of GEAR_SLOTS) b += slotBonus(x.craft?.gear?.[sl.id]);
  return b;
}
export function pillBonus(x) {
  let b = 0;
  for (const [id, n] of Object.entries(x.craft?.used || {})) {
    const r = RECIPE_BY_ID[id];
    if (r?.kind === 'perm') b += r.bonus * Math.min(r.life, num(n));
  }
  return b;
}
/** 仙器 + 永久仙丹，按境界封顶（服务器只认这个数，也按同一张表卡）。没有 craft 的（服务器那边的行）用上传的数。 */
export function permBonus(x) {
  const cap = BONUS_CAP[Math.max(0, Math.min(BONUS_CAP.length - 1, num(x?.realm)))];
  const raw = x?.craft ? gearBonus(x) + pillBonus(x) : num(x?.permBonus);
  return Math.max(0, Math.min(cap, raw));
}
/**
 * 斗法道谱：主修一道 + 辅修（混元开第一槽、天尊开第二槽）+ 神通顺序。没配过就按法则重数自动挑。
 */
export function daoOf(x) {
  const ids = LAWS.map((l) => l.id);
  const d = x.dao && typeof x.dao === 'object' ? x.dao : {};
  const byLv = ids.slice().sort((a, b) => num(x.laws?.[b]) - num(x.laws?.[a]) || (a === x.mainLaw ? -1 : b === x.mainLaw ? 1 : 0));
  const main = LAW_BY_ID[d.main] ? d.main : byLv[0];
  const slots = x.realm >= 3 ? 2 : x.realm >= 1 ? 1 : 0;
  const subs = [];
  for (const id of [...(Array.isArray(d.subs) ? d.subs : []), ...byLv]) if (subs.length < slots && LAW_BY_ID[id] && id !== main && !subs.includes(id)) subs.push(id);
  return { main, subs, order: Array.isArray(d.order) ? d.order.slice(0, 3) : [], slots };
}
/** 五件仙器各管什么：仙兵管攻，仙衣管气血护体，仙佩管神识法力，本命仙宝全面，道印管遁速闪避。 */
export function gearStats(x) {
  const out = { atk: 0, hp: 0, def: 0, spi: 0, mp: 0, spd: 0, eva: 0, crit: 0, res: 0 };
  const raw = gearBonus(x);
  const cap = BONUS_CAP[Math.max(0, Math.min(BONUS_CAP.length - 1, num(x.realm)))];
  const scale = raw > 0 ? Math.min(1, Math.max(0, cap - Math.min(cap, pillBonus(x))) / raw) : 0;
  for (const sl of GEAR_SLOTS) {
    const g = x.craft?.gear?.[sl.id];
    if (!g) continue;
    const b = slotBonus(g) * scale;
    const sp = num(g.s);
    if (sl.id === 'bing') { out.atk += 3 * b; out.crit += 0.008 * sp; }
    if (sl.id === 'yi') { out.hp += 2.5 * b; out.def += 2.5 * b; out.res += 0.008 * sp; }
    if (sl.id === 'pei') { out.spi += 4 * b; out.mp += 1000 * b; }
    if (sl.id === 'bao') { out.atk += 1.5 * b; out.hp += 1.5 * b; }
    if (sl.id === 'yin') { out.spd += 150 * b; out.eva += 0.5 * b; }
    // 词条
    for (const a of g.af || []) out[a.k] = num(out[a.k]) + a.v * Math.min(1, scale);
  }
  // 套装共鸣
  const cnt = {};
  for (const sl of GEAR_SLOTS) { const ly = x.craft?.gear?.[sl.id]?.ly; if (ly && ly !== 'none') cnt[ly] = (cnt[ly] || 0) + 1; }
  for (const [ly, n] of Object.entries(cnt)) {
    const sb = SET_BONUS[ly];
    const tier = n >= 5 ? sb?.[5] : n >= 3 ? sb?.[3] : null;
    if (tier) for (const [k, v] of Object.entries(tier)) out[k] = num(out[k]) + v;
  }
  return out;
}
/** 这场带哪两个器灵技（道谱里选的；没选就挑器灵阶最高的两个）。 */
export function spiritsOf(x) {
  const has = (id) => num(x.craft?.gear?.[id]?.s) > 0;
  const chosen = (Array.isArray(x.dao?.spirits) ? x.dao.spirits : []).filter(has);
  const rest = GEAR_SLOTS.map((s) => s.id).filter((id) => has(id) && !chosen.includes(id)).sort((a, b) => num(x.craft.gear[b].s) - num(x.craft.gear[a].s));
  return [...chosen, ...rest].slice(0, 2).map((id) => ({ id: SPIRIT_SKILLS[id].id, lv: num(x.craft.gear[id].s) }));
}
/**
 * 斗法前服下的药力：紫霄（全属性 %）和各种专项丹（护体、遁速、神识、会心……）。
 * 打一场用掉一场；返回这一场的全属性加成（专项的由 playerSpec 自己读）。
 */
export function useFightBuff(x) {
  const b = x.craft?.buff;
  if (!b) return { pct: 0, gear: {} };
  let pct = 0;
  let gear = {};
  if (num(b.fight) > 0) { pct = num(b.fightPct); b.fight -= 1; if (b.fight <= 0) { b.fight = 0; b.fightPct = 0; } }
  if (b.fx && num(b.fx.n) > 0) { gear = { ...b.fx.gear }; b.fx.n -= 1; if (b.fx.n <= 0) delete b.fx; }
  // 引路人助战：和战灵丹叠加
  if (b.mentor && num(b.mentor.n) > 0) { pct += num(b.mentor.pct); b.mentor.n -= 1; if (b.mentor.n <= 0) delete b.mentor; }
  return { pct, gear };
}
/** 仙身的斗法面板说明。kind：base / challenge / trial / defend；extra：临时加成（战灵丹、破障丹、压制、克制）。 */
export function playerSpec(x, kind = 'base', extra = 0) {
  const d = daoOf(x);
  // extra：数字（临时全属性 %）或 { pct, gear }（打这一场真用掉的药力）
  const ex = typeof extra === 'object' && extra ? extra : { pct: num(extra), gear: null };
  let bonus = num(ex.pct);
  // 万法圆满：十道全圆满，全属性 +8%
  if (LAWS.every((l) => num(x.laws?.[l.id]) >= LAW_FULL)) bonus += WANFA_BONUS;
  if (x.office === 'leibu' && (kind === 'trial' || kind === 'challenge')) bonus += 0.08;
  if (x.office === 'doubu' && kind === 'challenge') bonus += 0.05;
  if (x.office === 'tianshu' && kind === 'defend') bonus += 0.1;
  const perm = Math.min(BONUS_CAP[Math.max(0, Math.min(9, num(x.realm)))], x.craft ? pillBonus(x) : num(x.permBonus)) + bonus;
  const gear = { ...(x.craft ? gearStats(x) : (x.gearStats || {})) };
  // 专项丹药力：打这一场用掉的（ex.gear），没开打时预览身上的（fx）
  const fx = ex.gear || x.craft?.buff?.fx?.gear;
  if (fx) for (const [k, v] of Object.entries(fx)) gear[k] = num(gear[k]) + num(v);
  const pills = x.craft ? Math.min(2, bagCount(x, 'humin')) : Math.min(2, num(x.pills2));
  return { name: x.name || '仙身', level: num(x.realm) + num(x.layer) / 4, laws: x.laws || {}, main: d.main, subs: d.subs, order: d.order, gear, perm, pills, spirits: x.craft ? spiritsOf(x) : (Array.isArray(x.dao?.sp) ? x.dao.sp : []) };
}

/** 同境界普通玩家的永久加成（level = 境界 + 层/4），乘上新内容开放以来的进度（0~1）。 */
export function typicalBonus(level, ramp = 1) {
  const L = Math.max(0, Math.min(9.99, num(level)));
  const i = Math.floor(L);
  const a = TYPICAL_BONUS[i];
  const b = TYPICAL_BONUS[Math.min(TYPICAL_BONUS.length - 1, i + 1)];
  return (a + (b - a) * (L - i)) * Math.max(0, Math.min(1, num(ramp)));
}
/** 新内容开放了多久（0~1，45 天涨满）。本机按这份仙身第一次见到新内容算，服务器按全服开放时间算。 */
export function craftRamp(x) {
  const since = num(x?.craft?.since, NaN);
  if (!Number.isFinite(since)) return 0;
  return Math.max(0, Math.min(1, (num(x.lastSeen) - since) / (TYPICAL_RAMP_DAYS * DAY)));
}
/**
 * 某个强度（境界 + 层/4）的普通仙家的斗法面板：法则按同境界普通玩家，主修、辅修按种子挑，
 * 法宝、永久丹按同境界普通玩家的加成（乘新内容开放进度）。mult 是相对强弱。
 */
export function levelSpec(level, { ramp = 1, mult = 1, seed = 'npc', name = '仙家', main = null, arch = null } = {}) {
  const L = Math.max(0, num(level));
  const ids = LAWS.map((l) => l.id);
  const h = hash(`${seed}|lv`);
  // 流派：按种子挑（指定了主修就挑一个常修这道的流派），主修也偏向流派常修的几道
  const archs = NPC_ARCHES.filter((a) => !main || !a.mains || a.mains.includes(main));
  const archObj = arch ? NPC_ARCHES.find((a) => a.id === arch) || NPC_ARCHES[4] : archs[(h >>> 17) % archs.length];
  const pool = archObj.mains || ids;
  const mainId = main && LAW_BY_ID[main] ? main : pool[h % pool.length];
  const others = ids.filter((id) => id !== mainId);
  const s1 = others[(h >>> 5) % others.length];
  const rest = others.filter((id) => id !== s1);
  const s2 = rest[(h >>> 11) % rest.length];
  // 法则：先五道圆满（主修、辅修在内），往上按境界多修几重；主修最先入道、合道
  const laws = Object.fromEntries(ids.map((id) => [id, 2]));
  const full = [mainId, s1, s2, ...others.filter((id) => id !== s1 && id !== s2)].slice(0, 5 + Math.min(5, Math.floor(L / 1.6)));
  for (const id of full) laws[id] = LAW_FULL;
  if (L >= 4) laws[mainId] = LAW_RU;
  if (L >= 6.5) laws[mainId] = LAW_HE;
  if (L >= 7.5) laws[s1] = LAW_RU;
  if (L >= 9) laws[s1] = LAW_HE;
  const b = typicalBonus(L, ramp);
  const subs = L >= 3 ? [s1, s2] : L >= 1 ? [s1] : [];
  return { name, level: Math.min(12, L), laws, main: mainId, subs, arch: archObj.id, archName: archObj.name, gear: { atk: b * 0.5, hp: b * 0.5, def: b * 0.3, spi: b * 0.3 }, perm: 0, mult, pills: L >= 2 ? 1 : 0 };
}
/**
 * 理论满配仙身：无极圆满、十道合道、法宝每项顶到上限、永久丹吃满、万法圆满、两门五阶器灵、两枚护命丹。
 * 玩家能练到的天花板（还略高于真实能练到的）；顶端仙家和校准测试都以它为准。
 */
export function ceilingSpec({ main = 'sword', subs = ['pill', 'array'], spirits = ['poyue', 'xuanjia'], name = '满配仙身', extra = 0 } = {}) {
  const laws = Object.fromEntries(LAWS.map((l) => [l.id, LAW_HE]));
  // 永久丹每种吃到上限 + 万法圆满 + 雷部挑战加成
  return { name, level: 9.75, laws, main, subs, order: [], gear: { ...GEAR_LIM }, perm: Math.min(BONUS_CAP[9], PERM_PILL_MAX) + WANFA_BONUS + 0.08 + num(extra), pills: 2, spirits: spirits.map((id) => ({ id, lv: 5 })) };
}
/** 一场斗法能吃到的临时药力上限：极品紫霄战灵丹 + 引路人助战。 */
export const FIGHT_EAT_MAX = (RECIPE_BY_ID.zixiao?.buff ?? 0.12) * 1.3 + MENTOR.pct;
/** 永久丹全部吃到上限的加成合计。 */
export const PERM_PILL_MAX = Object.values(RECIPE_BY_ID).filter((r) => r.kind === 'perm').reduce((a, r) => a + r.bonus * r.life, 0);
/**
 * 顶端仙家：理论满配的底子。主修按种子挑（满配下偏弱的血、混沌不当主修），流派跟着主修走，
 * 辅修和器灵用满配下最强的搭配（十道满配两轮对打挑出来的：血 + 混沌、共鸣 + 踏虚）。
 * pos：0 四御末席 → 1 四御首席；lord：神庭之主。强弱按主修各自校准（APEX_MULT），
 * 这样不管它修哪一道、你挑哪一道去克它，胜率都落在同一档。
 */
export const APEX_MAINS = ['sword', 'pill', 'array', 'thunder', 'space', 'time', 'star', 'karma'];
export function apexSpec({ seed = 'apex', name = '仙家', pos = 1, lord = false, main = null, mult = null } = {}) {
  const h = hash(`${seed}|apex`);
  const mn = main || APEX_MAINS[h % APEX_MAINS.length];
  const archObj = NPC_ARCHES.find((a) => a.mains && a.mains.includes(mn)) || NPC_ARCHES[4];
  const t = APEX_MULT[mn] || [1.4, 1.5, 1.6];
  const m = mult ?? (lord ? t[2] : t[0] + (t[1] - t[0]) * Math.max(0, Math.min(1, pos)));
  // 众仙也吃药：和玩家一样吃满极品战灵丹、带引路人助战
  return { ...ceilingSpec({ main: mn, subs: ['blood', 'chaos'], spirits: ['gongming', 'taxu'], name, extra: FIGHT_EAT_MAX }), arch: archObj.id, archName: archObj.name, mult: m };
}
/** 某个强度的普通仙家的面板战力（数字，显示和粗估用）。 */
export function levelPower(level, ramp = 1, mult = 1) {
  return buildFighter(levelSpec(level, { ramp, mult })).power;
}
/** 旧版战力（只给还没换斗法的老地方兜底）。 */
export function levelPowerOld(level, ramp = 1, mult = 1) {
  // 超过无极圆满的（镇魔塔顶层）：每多 1 境强 1.55 倍
  const over = Math.max(0, num(level) - 9.75);
  if (over > 0) return Math.round(levelPower(9.75, ramp, mult) * Math.pow(1.55, over));
  const L = Math.max(0, Math.min(9.75, num(level)));
  const realm = Math.floor(L);
  const layer = Math.min(3, Math.floor((L - realm) * 4 + 1e-9));
  const lawPts = Math.min(70, Math.round(31 + 3.6 * L));
  return Math.round(powerOf({ realm, layer, lawPts, bonus: typicalBonus(L, ramp) }) * mult);
}

// ---------- 时间与每日次数 ----------
/**
 * 每次操作前调用：记下见过的最晚时间。返回 false 表示手机时间被往回拨了（这次什么都不给）。
 */
export function touch(x, now) {
  if (num(now) + 60 * 1000 < num(x.lastSeen)) return false;
  x.lastSeen = Math.max(num(x.lastSeen), num(now));
  return true;
}

/** 今天的次数记录；日期往回拨时按「全部用完」算。 */
export function dayState(x, now) {
  const date = dateOf(now);
  const d = x.day || {};
  if (d.date && d.date > date) {
    return { date, locked: true, chores: CHORES_PER_DAY, trials: TRIALS_PER_DAY, rtrials: REALM_TRIALS_PER_DAY, challenges: 99, salary: true, pill: true, lives: LIVES_PER_DAY, checkin: true };
  }
  if (d.date !== date) x.day = { date };
  return x.day;
}

// ---------- 道行与境界 ----------
export function rankOf(x) {
  const mine = x?.court?.mine;
  if (!mine) return 8;
  return Math.max(1, Math.min(8, Number(String(mine).split(':')[0]) || 8));
}
export function rankInfo(x, now = x?.lastSeen) {
  const r = COURT_RANKS[rankOf(x)];
  if (!dutyIdle(x, now)) return r;
  return { ...r, speed: 1 + (r.speed - 1) * 0.5, salary: r.salary * 0.5, idle: true };
}
function weekOf(now) { return cnWeekNo(num(now)); }
function dutyState(x, now = null) {
  if (!x.craft) return null;
  const s = x.craft.duty && typeof x.craft.duty === 'object' ? x.craft.duty : (x.craft.duty = {});
  if (now != null) {
    const wk = weekOf(now);
    if (s.wk == null) { s.wk = wk; s.since = wk; s.pts = 0; s.prev = 0; }
    // 只往后换周：手机时间往回拨（哪怕只是打开面板看一眼）不能把本周、上周的司绩清零
    if (wk > s.wk) { s.prev = wk === s.wk + 1 ? num(s.pts) : 0; s.wk = wk; s.pts = 0; }
  }
  return s;
}
/**
 * 三品以上光坐着不干活：虚职。刚开始记司绩的第一周不算。
 * 先按 now（默认最后一次操作的时间）翻到本周再判断：离开几周回来，第一次领天时、俸禄就按虚职算，
 * 不会因为存档里还停在几周前、要等别的操作把周数翻过来才变虚职。
 */
export function dutyIdle(x, now = x?.lastSeen) {
  if (rankOf(x) > 3) return false;
  if (now != null && Number.isFinite(Number(now))) dutyState(x, now);
  const s = x.craft?.duty;
  if (!s || s.wk == null || s.wk === s.since) return false;
  return num(s.prev) < SIJI_KEEP_LAST && num(s.pts) < SIJI_KEEP_NOW;
}
/** 悬赏「寻踪」的进度计数（秘境赢一场、下潜、塔爬一层、打赢秘境之主……）。 */
export function bountyTick(x, k, n = 1) {
  if (!x.craft) return;
  const b = x.craft.bounty && typeof x.craft.bounty === 'object' ? x.craft.bounty : (x.craft.bounty = {});
  b.prog = b.prog && typeof b.prog === 'object' ? b.prog : {};
  b.prog[k] = num(b.prog[k]) + n;
}
/** 做了某件事：是本司的司务就记司绩。 */
export function sijiAdd(x, act, now) {
  const want = DUTIES[x.office]?.act;
  if (!want || !(Array.isArray(want) ? want.includes(act) : want === act)) return 0;
  const s = dutyState(x, now);
  if (!s) return 0;
  const d = dayState(x, now);
  if (d.locked || num(d.sj) >= SIJI_DAY_MAX) return 0;
  d.sj = num(d.sj) + 1;
  s.pts = num(s.pts) + 1;
  return 1;
}
/** 司务面板。注意：会按 now 把司绩翻到本周（只往后翻，往回拨时间不动），这是结算不是丢东西。 */
export function dutyStatus(x, now) {
  const s = dutyState(x, now) || {};
  const d = dayState(x, now);
  return {
    office: x.office, duty: DUTIES[x.office] || null, today: num(d.sj), todayMax: SIJI_DAY_MAX, week: num(s.pts), last: num(s.prev),
    idle: dutyIdle(x), keepNeed: rankOf(x) <= 3 ? { last: SIJI_KEEP_LAST, now: SIJI_KEEP_NOW } : null,
    canClaim: num(s.prev) >= SIJI_REWARD_NEED && s.claimed !== s.wk, reward: DUTY_REWARD[x.office] || null,
  };
}
export function claimDutyReward(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const st = dutyStatus(x, now);
  if (!st.canClaim) return { ok: false, reason: `上周司绩满 ${SIJI_REWARD_NEED} 点才能领，每周一次` };
  x.craft.duty.claimed = x.craft.duty.wk;
  const g = {};
  for (const [k, v] of Object.entries(st.reward)) g[k] = k === 'xianjing' ? Math.round(v * (1 + 0.15 * x.realm)) : v;
  return { ok: true, got: addRes(x, g) };
}

export function fullLawCount(x) { return Object.values(x.laws || {}).filter((v) => v >= LAW_FULL).length; }
export function ruLawCount(x) { return Object.values(x.laws || {}).filter((v) => v >= LAW_RU).length; }
export function heLawCount(x) { return Object.values(x.laws || {}).filter((v) => v >= LAW_HE).length; }
export function lawPoints(x) { return Object.values(x.laws || {}).reduce((a, b) => a + num(b), 0); }

/** 破入下一境还差什么（离开这一境的条件）。 */
export function gateStatus(x) {
  const r = XIAN_REALMS[x.realm];
  const missing = [];
  const items = [];
  if (!r.gate) return { top: true, ok: false, missing: ['已是仙道顶点'], items };
  const g = r.gate;
  if (g.fullLaws) {
    const have = fullLawCount(x);
    items.push({ text: `${g.fullLaws} 道法则圆满`, have: `${have}/${g.fullLaws}`, ok: have >= g.fullLaws });
  }
  if (g.ruLaws) {
    const have = ruLawCount(x);
    items.push({ text: `${g.ruLaws} 道法则入道`, have: `${have}/${g.ruLaws}`, ok: have >= g.ruLaws });
  }
  if (g.heLaws) {
    const have = heLawCount(x);
    items.push({ text: `${g.heLaws} 道法则合道`, have: `${have}/${g.heLaws}`, ok: have >= g.heLaws });
  }
  if (g.tower) {
    const have = num(x.craft?.tower?.best);
    items.push({ text: `镇魔塔 ${g.tower} 层`, have: `${have}/${g.tower}`, ok: have >= g.tower });
  }
  if (g.rank) {
    const ok = (x.court?.best || 8) <= g.rank;
    items.push({ text: `当过${COURT_RANKS[g.rank].name}以上`, have: ok ? '已任' : `最高${COURT_RANKS[x.court?.best || 8].name}`, ok });
  }
  if (g.trial) {
    const ok = Boolean(x.trials?.[g.trial]);
    items.push({ text: XIAN_TRIALS[g.trial].name, have: ok ? '已过' : '未过', ok });
  }
  for (const it of items) if (!it.ok) missing.push(it.text);
  return { top: false, ok: missing.length === 0, missing, items };
}

/** 加道行：自动长层；到圆满后存着，最多存一层的量，等破境。 */
/**
 * 新人追赶「天道灵气潮汐」：落后前两成玩家 2 境以上，道行 +35%；3 境 +65%；4 境及以上 +100%；每天多一趟秘境。
 * 只加速道行和圆满以下的法则；入道、合道、塔、天劫还得自己打。
 * 前两成玩家在哪一境：联网时服务器给（x.catchRef，两天内有效）；单机按全勤玩家的进度表算（从仙界篇上线那天起）。
 */
export const CATCHUP_CURVE = [0, 16, 40, 86, 160, 258, 377, 501, 630, 764];
export const CATCHUP_RELEASE = Date.UTC(2026, 11, 3, 16, 0, 0);
export const CATCHUP_MUL = { 2: 0.35, 3: 0.65, 4: 1.0 };
export function catchupInfo(x, now = x?.lastSeen) {
  let ref;
  const cr = x?.catchRef;
  if (cr && Number.isFinite(Number(cr.realm)) && num(now) - num(cr.at) < 2 * DAY) ref = Math.max(0, Math.min(9, Math.floor(num(cr.realm))));
  else {
    const days = Math.max(0, (num(now) - CATCHUP_RELEASE) / DAY);
    ref = 0;
    for (let i = 0; i < CATCHUP_CURVE.length; i++) if (days >= CATCHUP_CURVE[i]) ref = i;
  }
  const gap = Math.max(0, ref - num(x?.realm));
  const mul = gap >= 4 ? CATCHUP_MUL[4] : CATCHUP_MUL[gap] || 0;
  return { ref, gap, mul, extraMijing: gap >= 2 ? 1 : 0, on: mul > 0 };
}
export function addDx(x, amount, { raw = false } = {}) {
  // raw：已经算过加成的道行（破境后多出的那截），不再吃一遍追赶加速
  const n = Math.max(0, Math.round(num(amount) * (raw ? 1 : 1 + catchupInfo(x).mul)));
  if (!n) return { gained: 0, layers: 0 };
  x.dx += n;
  x.dxTotal += n;
  let layers = 0;
  while (x.layer < 3 && x.dx >= layerNeed(x)) {
    x.dx -= layerNeed(x);
    x.layer++;
    layers++;
  }
  if (x.layer === 3) x.dx = Math.min(x.dx, layerNeed(x) * 2);
  return { gained: n, layers };
}

export function canBreak(x) {
  if (x.layer < 3 || x.realm >= XIAN_REALMS.length - 1) return false;
  return x.dx >= layerNeed(x);
}

export function breakthrough(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对，先把时间调回来' };
  if (x.realm >= XIAN_REALMS.length - 1) return { ok: false, reason: '已是仙道顶点' };
  if (x.layer < 3) return { ok: false, reason: `修到${XIAN_REALMS[x.realm].name}圆满才能破境` };
  if (x.dx < layerNeed(x)) return { ok: false, reason: `道行还差 ${Math.ceil(layerNeed(x) - x.dx).toLocaleString()}` };
  const g = gateStatus(x);
  if (!g.ok) return { ok: false, reason: `还差：${g.missing.join('、')}` };
  const from = XIAN_REALMS[x.realm].name;
  x.dx -= layerNeed(x);
  x.realm++;
  x.layer = 0;
  // 破境后多出的道行顺着往上长
  const carry = x.dx;
  x.dx = 0;
  x.dxTotal -= carry;
  addDx(x, carry, { raw: true });
  return { ok: true, from, to: XIAN_REALMS[x.realm].name };
}

/** 法则领悟：加到主修那一道。 */
export function addLawExp(x, amount, lawId = null) {
  let lid = lawId && LAW_BY_ID[lawId] ? lawId : x.mainLaw;
  if (!LAW_BY_ID[lid]) lid = firstUnfinishedLaw(x.laws);
  // 参悟方向自动换道不写进 ups（界面比较前后的 mainLaw 自己提示，免得重复）
  const pre = [];
  // 参悟方向那道已经合道：领悟改进下一道没合道的（不白白浪费），参悟方向跟着换过去
  if (!lawId && (x.laws[lid] || 0) >= LAW_HE) {
    const nx = firstUnfinishedLaw(x.laws);
    if ((x.laws[nx] || 0) < LAW_HE) { lid = nx; x.mainLaw = nx; }
  }
  let n = Math.max(0, Math.round(num(amount)));
  if (x.office === 'yaochi') n = Math.round(n * 1.5);
  if (x.office === 'leibu' && lid === 'thunder') n *= 2;
  if (num(x.laws?.[lid]) < LAW_FULL) n = Math.round(n * (1 + catchupInfo(x).mul));
  if (!n) return { gained: 0, ups: pre };
  const ups = pre;
  if ((x.laws[lid] || 0) >= LAW_HE) return { gained: 0, ups, lid };
  x.lawExp[lid] = num(x.lawExp[lid]) + n;
  const gateOk = () => (x.laws[lid] || 0) + 1 <= 4 || num(x.lawGate?.[lid], 4) >= (x.laws[lid] || 0) + 1;
  while ((x.laws[lid] || 0) < LAW_HE && x.lawExp[lid] >= lawNeed(x.laws[lid] || 0) && gateOk()) {
    x.lawExp[lid] -= lawNeed(x.laws[lid] || 0);
    x.laws[lid] = (x.laws[lid] || 0) + 1;
    ups.push(`${LAW_BY_ID[lid].name}迈入「${XIAN_LAW_STAGES[x.laws[lid]]}」`);
  }
  if (x.laws[lid] >= LAW_HE) {
    x.lawExp[lid] = 0;
    // 这一道刚合道：参悟方向自动换到下一道没合道的
    if (!lawId && x.mainLaw === lid) {
      const nx = firstUnfinishedLaw(x.laws);
      if ((x.laws[nx] || 0) < LAW_HE) x.mainLaw = nx;
    }
  }
  // 卡在瓶颈：领悟攒满就不再涨（过了秘考立刻破）
  const blocked = (x.laws[lid] || 0) < LAW_HE && !gateOk() && x.lawExp[lid] >= lawNeed(x.laws[lid] || 0);
  if (blocked) x.lawExp[lid] = lawNeed(x.laws[lid] || 0);
  return { gained: n, ups, lid, blocked };
}
/**
 * 法则瓶颈：这道法则的「下一重」要先过秘考（文考 + 武考）才能破。
 * 注意：只看下一重有没有开关，不看领悟攒没攒满——想知道「领悟已经攒满、卡在这里」用 lawStuck。
 */
export function lawBlocked(x, lid) {
  const lv = num(x.laws?.[lid]);
  return lv < LAW_HE && lv + 1 > 4 && num(x.lawGate?.[lid], 4) < lv + 1;
}
/** 领悟已经攒满、但下一重要考还没过：真卡住了（再攒领悟也白攒）。 */
export function lawStuck(x, lid) {
  const lv = num(x.laws?.[lid]);
  return lawBlocked(x, lid) && num(x.lawExp?.[lid]) >= lawNeed(lv);
}
/** 过了某道法则某一重的秘考：解开瓶颈，领悟够了立刻破。 */
export function openLawGate(x, lid, target) {
  x.lawGate = x.lawGate || {};
  x.lawGate[lid] = Math.max(num(x.lawGate[lid], 4), target);
  const ups = [];
  while ((x.laws[lid] || 0) < Math.min(LAW_HE, x.lawGate[lid]) && num(x.lawExp[lid]) >= lawNeed(x.laws[lid] || 0)) {
    x.lawExp[lid] -= lawNeed(x.laws[lid] || 0);
    x.laws[lid] = (x.laws[lid] || 0) + 1;
    ups.push(`${LAW_BY_ID[lid].name}迈入「${XIAN_LAW_STAGES[x.laws[lid]]}」`);
  }
  if (x.laws[lid] >= LAW_HE) x.lawExp[lid] = 0;
  return { ups };
}

export function setMainLaw(x, lawId) {
  if (!LAW_BY_ID[lawId]) return { ok: false, reason: '没有这道法则' };
  if ((x.laws[lawId] || 0) >= LAW_HE) return { ok: false, reason: '这道法则已经合道' };
  x.mainLaw = lawId;
  return { ok: true };
}

export function setOffice(x, officeId, now) {
  if (!OFFICE_BY_ID[officeId]) return { ok: false, reason: '没有这个司' };
  if (x.office === officeId) return { ok: false, reason: '已经在这个司' };
  const d = dayState(x, now);
  if (x.office && d.officeChanged) return { ok: false, reason: '今天已经调过一次司了，明天再调' };
  if (d.locked) return { ok: false, reason: '手机日期不对' };
  if (x.office) d.officeChanged = true;
  x.office = officeId;
  return { ok: true };
}

// ---------- 天时（取代闭关） ----------
export function tianshiPending(x, now) {
  const hours = Math.max(0, (num(now) - num(x.tianshiAt)) / HOUR);
  return Math.min(TIANSHI_MAX_HOURS, hours);
}

export function claimTianshi(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间往回拨了，天时不给' };
  const raw = Math.max(0, (num(now) - num(x.tianshiAt)) / HOUR);
  const hours = Math.floor(Math.min(TIANSHI_MAX_HOURS, raw));
  if (hours < 1) return { ok: false, reason: '不满一个时辰（一小时），再等等' };
  // 攒满 24 小时后多出的不算；没满时零头留着下次
  x.tianshiAt = raw >= TIANSHI_MAX_HOURS ? num(now) : num(x.tianshiAt) + hours * HOUR;
  const speed = rankInfo(x, now).speed;
  const dx = Math.round(hours * FEN * speed);
  const r = addDx(x, dx);
  const law = addLawExp(x, hours * TIANSHI_LAW_PER_HOUR * (1 + wonderBonus(x.wonders).lawTianshi));
  const res = addRes(x, { xingsha: Math.floor(hours / 2) });
  return { ok: true, hours, dx: r.gained, layers: r.layers, law: law.gained, lawUps: law.ups, speed, res };
}

// ---------- 俸禄、仙丹、差事 ----------
export function salaryAmount(x) {
  let fen = rankInfo(x).salary;
  if (x.office === 'tianhe') fen *= 1.6;
  return Math.round(fen * FEN);
}

export function claimSalary(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const d = dayState(x, now);
  if (d.salary) return { ok: false, reason: '今天的俸禄已经领过了' };
  d.salary = true;
  const amount = salaryAmount(x);
  const r = addDx(x, amount);
  let pill = 0;
  if (x.office === 'danfang' && !d.pill) { d.pill = true; x.pills++; pill = 1; }
  const res = addRes(x, { xianjing: rankInfo(x).salary * 10 * (x.office === 'tianhe' ? 1.6 : 1) });
  return { ok: true, dx: r.gained, layers: r.layers, pill, rank: rankInfo(x).name, res };
}

export function takePill(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  if (x.pills < 1) return { ok: false, reason: '没有仙丹' };
  x.pills--;
  const r = addDx(x, 5 * FEN);
  return { ok: true, dx: r.gained, layers: r.layers };
}

export function choreText(x, n) {
  const o = OFFICE_BY_ID[x.office] || { name: '神庭', chore: ['在南天门值守', '替上官跑腿', '整理天庭卷宗'] };
  return `${o.name} · ${o.chore[n % o.chore.length]}`;
}

export function doChore(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const d = dayState(x, now);
  const done = num(d.chores);
  if (done >= CHORES_PER_DAY) return { ok: false, reason: '今天的差事做完了，明天再来' };
  d.chores = done + 1;
  let fen = CHORE_FEN;
  if (x.office === 'pantao') fen *= 1.5;
  const r = addDx(x, fen * FEN);
  const law = addLawExp(x, 30);
  x.stats.chores = num(x.stats.chores) + 1;
  // 各司差事顺手带回的材料
  const extra = { pantao: { 'cao@': 2 }, danfang: { 'cao@': 1, xingsha: 1 }, tianhe: { xingsha: 2 }, leibu: { 'jin@': 1 }, doubu: { 'jin@': 1 } }[x.office] || {};
  const res = addRes(x, { xianjing: 20 + 6 * x.realm, 'cao@': 1, ...extra });
  return { ok: true, text: choreText(x, done + num(x.stats.chores)), dx: r.gained, layers: r.layers, law: law.gained, lawUps: law.ups, left: CHORES_PER_DAY - d.chores, res };
}

// ---------- 战力与斗法 ----------
export function powerOf({ realm = 0, layer = 0, lawPts = 25, bonus = 0 }) {
  return Math.round(1000 * Math.pow(1.55, realm + layer / 4) * (1 + 0.03 * lawPts) * (1 + bonus));
}
export function playerPower(x, kind = 'base', extra = 0) {
  return buildFighter(playerSpec(x, kind, extra)).power;
}
/** 旧版战力公式（服务器老数据兜底）。 */
export function playerPowerOld(x, kind = 'base', extra = 0) {
  let bonus = 0;
  if (x.office === 'leibu' && (kind === 'trial' || kind === 'challenge')) bonus += 0.08;
  if (x.office === 'doubu' && kind === 'challenge') bonus += 0.05;
  if (x.office === 'tianshu' && kind === 'defend') bonus += 0.1;
  bonus += 0.04 * heLawCount(x);
  bonus += permBonus(x) + num(extra);
  return powerOf({ realm: x.realm, layer: x.layer, lawPts: lawPoints(x), bonus: Math.min(BONUS_TOTAL_CAP, bonus) });
}

/**
 * 粗估胜率（只用来显示「稳胜 / 五五开 / 难敌」，真打一律走斗法引擎）：
 * 斗法引擎实测，同配置下战力差 6% 胜率约 25%、差 10% 约 10%，相当于战力比的 18 次方。
 */
export function winChance(p, q) {
  const r = Math.max(1e-6, q) / Math.max(1e-6, p);
  return 1 / (1 + Math.pow(r, 18));
}

/** 生成一场斗法的过程（几回合）。先定胜负，再写过程，读档重来也是同一个结果。 */
/**
 * v10.3 真打一场：两边都是斗法面板说明（spec），返回胜负和给界面用的战报（气血按百分比）。
 * 同一个种子结果永远一样，读档重来也一样。
 */
export function duel(meSpec, foeSpec, seedStr, opts = {}) {
  const fa = buildFighter(meSpec);
  const fb = buildFighter(foeSpec);
  const r = runFight(fa, fb, seedStr, opts);
  const pctA = (v) => Math.max(0, Math.round((v / fa.maxHp) * 100));
  const pctB = (v) => Math.max(0, Math.round((v / fb.maxHp) * 100));
  const log = r.log.filter((l) => l.who).map((l) => ({ text: l.text, a: pctA(l.a), b: pctB(l.b), r: l.r }));
  return { win: r.win, rounds: r.rounds, reason: r.reason, log, full: r.log, play: r.play, me: fa, foe: fb, stats: r.stats };
}
/** 估胜率：两边各先手打 6 场（共 12 场）数一数，结果按面板缓存。只用来显示和机器人做决定，真打另算。 */
const CHANCE_CACHE = new Map();
export function duelChance(meSpec, foeSpec, opts = {}) {
  const key = JSON.stringify([meSpec, foeSpec, opts]);
  if (CHANCE_CACHE.has(key)) return CHANCE_CACHE.get(key);
  const fa = buildFighter(meSpec);
  const fb = buildFighter(foeSpec);
  let w = 0;
  for (let i = 0; i < 6; i++) {
    if (runFight(fa, fb, `est|${i}`, { ...opts, keepLog: false }).win) w++;
    if (!runFight(fb, fa, `est2|${i}`, { ...opts, keepLog: false }).win) w++;
  }
  const p = (w + 0.5) / 13;
  if (CHANCE_CACHE.size > 4000) CHANCE_CACHE.clear();
  CHANCE_CACHE.set(key, p);
  return p;
}

/** 旧版战报（服务器老接口兜底用）。 */
export function fightLog(seedStr, myName, foeName, p, q, win) {
  const lines = [];
  let hpA = 100;
  let hpB = 100;
  const rounds = 3 + (hash(`${seedStr}|r`) % 3);
  for (let i = 0; i < rounds; i++) {
    const last = i === rounds - 1;
    const ra = rand01(`${seedStr}|a${i}`);
    const rb = rand01(`${seedStr}|b${i}`);
    let dmgB = Math.round((14 + ra * 18) * Math.min(2, Math.max(0.5, p / q)));
    let dmgA = Math.round((14 + rb * 18) * Math.min(2, Math.max(0.5, q / p)));
    if (last) { if (win) { dmgB = hpB; dmgA = Math.min(dmgA, hpA - 1); } else { dmgA = hpA; dmgB = Math.min(dmgB, hpB - 1); } }
    else { dmgB = Math.min(dmgB, hpB - 1 - (rounds - i - 1)); dmgA = Math.min(dmgA, hpA - 1 - (rounds - i - 1)); }
    hpB = Math.max(0, hpB - Math.max(1, dmgB));
    hpA = Math.max(0, hpA - Math.max(1, dmgA));
    lines.push({ a: hpA, b: hpB, text: FIGHT_LINES[hash(`${seedStr}|t${i}`) % FIGHT_LINES.length].replace('{a}', myName).replace('{b}', foeName) });
  }
  return lines;
}
const FIGHT_LINES = [
  '{a}祭出法则神光，{b}以道域硬接',
  '{b}一指点来，诸天星斗随之倾斜，{a}踏碎虚空避开',
  '{a}与{b}法相对撞，余波震散三十三重天云',
  '{b}引动大道雷音，{a}以法则长河相抵',
  '{a}一剑分开混沌，{b}道袍裂开一线',
  '{b}化身万千，{a}以本命法则照破真身',
];

// ---------- 神庭 NPC（按种子生成，不存档） ----------
const NPC_SURNAME = ['玄', '青', '紫', '太', '元', '昊', '清', '灵', '赤', '白', '金', '玉', '云', '星', '幽', '明', '苍', '离', '坤', '乾'];
const NPC_GIVEN = ['冥', '霄', '微', '华', '虚', '阳', '璇', '衡', '渊', '曜', '尘', '玑', '澜', '寂', '穹', '鸿', '昙', '烛', '阙', '岳', '溟', '珩', '昭', '桓', '徵', '羲', '蘅', '琅', '岚', '朔'];
// 一到七品座位按顺序编号，用一个和 600 互质的步长打散，保证各座位初始仙家不重名
const SEAT_OFFSET = (() => { const o = [0, 0]; for (let k = 1; k <= 7; k++) o.push(o[k] + [0, 1, 4, 5, 28, 36, 72, 360][k]); return o; })();
const NPC_TITLE = ['真君', '道君', '天君', '元君', '星君', '神君', '帝君', '天尊'];

/** 各品 NPC 的强弱区间（境界下标 + 层/4）：[末位, 头把交椅]。 */
const NPC_BANDS = [null, [9.75, 9.75], [8.85, 9.65], [7.3, 8.7], [5.85, 7.0], [4.85, 5.8], [3.85, 4.8], [2.85, 3.8], [0.3, 2.4]];

/** NPC 的样子：id 形如「品:座次」，按它最初坐的位置决定强弱。 */
export function npcOf(x, id) {
  const [rk, ix] = String(id).split(':').map(Number);
  const k = COURT_RANKS[rk] ? rk : 8;
  const info = COURT_RANKS[k];
  const seats = Number.isFinite(info.seats) ? info.seats : 400;
  const i = Math.max(0, Math.min(seats - 1, num(ix)));
  const s = seats <= 1 ? 1 : 1 - i / (seats - 1); // 1 最强（头把交椅）
  // v10.0.2 神庭众仙加强：末位已在本品最低境界之上半境，头几席比上一品的门槛还高；
  // 神庭之主是无极圆满、法则多道合道，要修满一年之后再慢慢追。
  const band = NPC_BANDS[k] || [info.minRealm, info.minRealm + 0.5];
  const jitter = (rand01(`${x.seed}|npc|${id}|j`) - 0.5) * 0.1;
  const level = Math.max(info.minRealm, Math.min(9.75, band[0] + (band[1] - band[0]) * Math.pow(s, 1.6) + jitter));
  const realm = Math.floor(level);
  const layer = Math.min(3, Math.floor((level - realm) * 4 + 1e-9));
  const lawPts = Math.min(70, Math.round(28 + 3.6 * level + rand01(`${x.seed}|npc|${id}|l`) * 6 + (k <= 2 ? 6 : 0)));
  // v10.2 众仙也炼器服丹：按同境界普通玩家的加成一起变强（新内容开放后 45 天慢慢涨满）
  const bonus = (k === 1 ? 0.75 : k === 2 ? 0.15 + 0.3 * s : k === 3 ? 0.08 * s : 0) + typicalBonus(level, craftRamp(x));
  const h = hash(`${x.seed}|npc|${id}|n`);
  const title = k === 1 ? '天尊' : k <= 3 ? '帝君' : NPC_TITLE[h % 6];
  const combos = NPC_SURNAME.length * NPC_GIVEN.length; // 600
  const ni = k <= 7 ? ((SEAT_OFFSET[k] + i) * 377 + (num(x.seed) % combos)) % combos : h % combos;
  const name = `${NPC_SURNAME[ni % NPC_SURNAME.length]}${NPC_GIVEN[Math.floor(ni / NPC_SURNAME.length)]}${title}`;
  // v10.3 斗法：席位加成换算到新斗法（旧版战力比四次方 ≈ 新版十八次方）
  const seatBonus = k === 1 ? 0.75 : k === 2 ? 0.15 + 0.3 * s : k === 3 ? 0.08 * s : 0;
  // 神庭之主、四御：比理论满配的仙身还强一截（玩家练到顶、挑最克它的道也只是偶尔能赢）
  if (k <= 2) {
    const spec = apexSpec({ seed: `${x.seed}|npc|${id}`, name, pos: s, lord: k === 1 });
    return { id, name, realm: 9, layer: 3, lawPts: 70, spec, power: buildFighter(spec).power, main: spec.main, arch: spec.arch, archName: spec.archName, mainName: LAW_BY_ID[spec.main]?.name, realmText: `${XIAN_REALMS[9].name}${XIAN_LAYERS[3]}`, apex: true };
  }
  const spec = levelSpec(level, { ramp: craftRamp(x), mult: k === 1 ? 1.4 : Math.pow(1 + seatBonus, 0.12), seed: `${x.seed}|npc|${id}`, name });
  return { id, name, realm, layer, lawPts, spec, power: buildFighter(spec).power, main: spec.main, arch: spec.arch, archName: spec.archName, mainName: LAW_BY_ID[spec.main]?.name, realmText: `${XIAN_REALMS[realm].name}${XIAN_LAYERS[layer]}` };
}

/** 某个座位现在坐着谁：'me' 或 NPC id。 */
export function occupantOf(x, key) {
  if (x.court.mine === key) return 'me';
  return x.court.seats[key] || key;
}

/** 可以挑战的座位：高一品（境界够才行），每天按日期换一批，偏向末位。 */
export function challengeTargets(x, now, count = 5) {
  const myRank = rankOf(x);
  const k = myRank - 1;
  if (k < 1) return { rank: null, list: [], reason: '你已是神庭之主' };
  const info = COURT_RANKS[k];
  if (x.realm < info.minRealm) return { rank: k, list: [], reason: `坐${info.name}要${XIAN_REALMS[info.minRealm].name}境` };
  const date = dateOf(now);
  const seats = info.seats;
  const picks = new Set();
  const n = Math.min(count, seats);
  // 末两位必在（最好打），其余在全品里随机
  for (let i = seats - 1; i >= Math.max(0, seats - 2) && picks.size < n; i--) picks.add(i);
  let t = 0;
  while (picks.size < n && t < 50) {
    const r = rand01(`${x.seed}|tg|${date}|${k}|${t++}`);
    picks.add(Math.floor(Math.pow(r, 0.7) * seats));
  }
  const list = [...picks].sort((a, b) => a - b).map((i) => {
    const key = `${k}:${i}`;
    const occ = occupantOf(x, key);
    const npc = npcOf(x, occ);
    return { key, seat: i + 1, npc, chance: duelChance(playerSpec(x, 'challenge'), npc.spec) };
  });
  return { rank: k, list, reason: '' };
}

/** 把我放到 key 这个座位，原来坐这儿的 NPC 换到我原来的座位（我原来是天兵就降为天兵）。 */
function swapInto(x, key) {
  const prevMine = x.court.mine;
  const occ = occupantOf(x, key);
  if (prevMine) x.court.seats[prevMine] = occ;
  delete x.court.seats[key];
  x.court.mine = key;
  const rk = Number(key.split(':')[0]);
  x.court.best = Math.min(x.court.best || 8, rk);
  // 座位表只留和默认不同的格子
  for (const [k2, v] of Object.entries(x.court.seats)) if (k2 === v) delete x.court.seats[k2];
}

export function challengeStatus(x, now) {
  const d = dayState(x, now);
  const max = CHALLENGES_PER_DAY + (x.office === 'doubu' ? 1 : 0);
  const used = num(d.challenges);
  const cdLeft = Math.max(0, num(x.court.cooldownUntil) - num(now));
  return { used, max, left: Math.max(0, max - used), cooldown: cdLeft, locked: Boolean(d.locked) };
}

export function challenge(x, key, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const st = challengeStatus(x, now);
  if (st.locked) return { ok: false, reason: '手机日期不对' };
  if (st.left <= 0) return { ok: false, reason: '今天的挑战次数用完了' };
  if (st.cooldown > 0) return { ok: false, reason: `刚输过，${Math.ceil(st.cooldown / 60000)} 分钟后再来` };
  const tg = challengeTargets(x, now, 40);
  const [rk] = String(key).split(':').map(Number);
  if (rk !== tg.rank) return { ok: false, reason: tg.reason || '只能挑战高你一品的位置' };
  if (x.realm < COURT_RANKS[rk].minRealm) return { ok: false, reason: `坐${COURT_RANKS[rk].name}要${XIAN_REALMS[COURT_RANKS[rk].minRealm].name}境` };
  const idx = Number(String(key).split(':')[1]);
  if (!(Number.isInteger(idx) && idx >= 0 && idx < COURT_RANKS[rk].seats)) return { ok: false, reason: '没有这个座位' };
  const d = dayState(x, now);
  d.challenges = num(d.challenges) + 1;
  // 真打了才记司绩（报一个不存在的座位不能白拿）
  sijiAdd(x, 'challenge', now);
  const npc = npcOf(x, occupantOf(x, key));
  const mine = playerSpec(x, 'challenge', useFightBuff(x));
  const chance = duelChance(mine, npc.spec);
  const seedStr = `${x.seed}|ch|${d.date}|${d.challenges}|${key}`;
  const du = duel(mine, npc.spec, seedStr);
  const win = du.win;
  const log = du.log;
  if (win) {
    swapInto(x, key);
    x.court.protectUntil = num(now) + PROTECT_MS;
    x.court.defendedAt = num(now);
    x.stats.wins = num(x.stats.wins) + 1;
  } else {
    x.court.cooldownUntil = num(now) + (x.office === 'tianshu' ? COOLDOWN_MS / 2 : COOLDOWN_MS);
    x.stats.losses = num(x.stats.losses) + 1;
  }
  return { ok: true, win, npc, chance, log, play: du.play, rank: COURT_RANKS[rk].name, seat: idx + 1 };
}

/**
 * 守位：保护期过后，每 8 小时可能有一位低一品的仙家来挑战（一次最多结算两场）。
 * 输了就和他换位置，不掉境界。返回这次结算的战报。
 */
export function resolveDefenses(x, now) {
  const out = [];
  if (!touch(x, now)) return out;
  const mine = x.court.mine;
  if (!mine) { x.court.defendedAt = num(now); return out; }
  const start = Math.max(num(x.court.defendedAt), num(x.court.protectUntil));
  if (num(now) <= start) return out;
  const windows = Math.min(2, Math.floor((num(now) - start) / DEFENSE_WINDOW_MS));
  if (windows < 1) return out;
  for (let w = 0; w < windows; w++) {
    const at = start + (w + 1) * DEFENSE_WINDOW_MS;
    const rk = rankOf(x);
    const seedStr = `${x.seed}|def|${Math.floor(at / DEFENSE_WINDOW_MS)}|${x.court.mine}`;
    const comes = rand01(`${seedStr}|c`) < 0.3 + 0.04 * (8 - rk);
    if (!comes) continue;
    const below = rk + 1;
    const binfo = COURT_RANKS[below];
    const seats = Number.isFinite(binfo.seats) ? binfo.seats : 400;
    const j = Math.floor(Math.pow(rand01(`${seedStr}|j`), 2) * seats); // 多是下一品里靠前的
    const ckey = `${below}:${j}`;
    const occ = below === 8 ? ckey : occupantOf(x, ckey);
    if (occ === 'me') continue;
    const npc = npcOf(x, occ);
    const win = duel(playerSpec(x, 'defend'), npc.spec, `${seedStr}|w`).win;
    const rankName = COURT_RANKS[rk].name;
    if (win) {
      x.stats.defends = num(x.stats.defends) + 1;
      out.push({ at, win: true, text: `${npc.name}（${npc.realmText}）来挑战你的${rankName}之位，被你击退。` });
    } else {
      // 和挑战者换位置
      const myKey = x.court.mine;
      if (below === 8) { x.court.seats[myKey] = occ; x.court.mine = null; }
      else { x.court.seats[myKey] = occ; delete x.court.seats[ckey]; x.court.mine = ckey; }
      for (const [k2, v] of Object.entries(x.court.seats)) if (k2 === v) delete x.court.seats[k2];
      x.court.protectUntil = at + PROTECT_MS;
      x.stats.lost = num(x.stats.lost) + 1;
      out.push({ at, win: false, text: `${npc.name}（${npc.realmText}）夺走了你的${rankName}之位，你降为${rankInfo(x).name}。境界不受影响。` });
      break;
    }
  }
  // 一次最多结算两场，之前积下的不再补算（反复打开面板不会一场场追着打）
  x.court.defendedAt = Math.max(num(x.court.defendedAt), num(now));
  if (out.length) x.court.reports = [...(x.court.reports || []), ...out].slice(-12);
  return out;
}

// ---------- 仙道试炼 ----------
export function trialFoe(x, now, n) {
  const date = dateOf(now);
  const foes = ['九幽劫主', '域外天魔', '上古凶神', '心魔化身', '混沌古兽', '堕仙残念'];
  const h = hash(`${x.seed}|tf|${date}|${n}`);
  // 对手跟着你的境界走，强弱在 ±5% 上下（新斗法里 5% 已经是明显差距）
  const mult = 0.95 + rand01(`${x.seed}|tm|${date}|${n}`) * 0.1;
  const spec = levelSpec(x.realm + x.layer / 4, { ramp: craftRamp(x), mult, seed: `${x.seed}|tf|${date}|${n}`, name: foes[h % foes.length] });
  return { name: foes[h % foes.length], spec, power: buildFighter(spec).power };
}

export function dailyTrial(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const d = dayState(x, now);
  const used = num(d.trials);
  if (d.locked || used >= TRIALS_PER_DAY) return { ok: false, reason: '今天的试炼打完了' };
  d.trials = used + 1;
  const foe = trialFoe(x, now, used);
  const seedStr = `${x.seed}|tr|${d.date}|${used}`;
  const du = duel(playerSpec(x, 'trial', useFightBuff(x)), foe.spec, seedStr);
  const win = du.win;
  const mult = x.office === 'siming' ? 1.5 : 1;
  sijiAdd(x, 'trial', now);
  const r = addDx(x, Math.round((win ? 2 : 0.5) * FEN * mult));
  const law = addLawExp(x, Math.round((win ? 60 : 20) * mult));
  x.stats.trials = num(x.stats.trials) + 1;
  const res = addRes(x, { daoyun: Math.round((win ? 3 : 1) * mult) });
  return { ok: true, win, foe, res, log: du.log, play: du.play, dx: r.gained, layers: r.layers, law: law.gained, lawUps: law.ups, left: TRIALS_PER_DAY - d.trials };
}

/** 丹囊里某种丹有几颗（不分成色）。 */
export function bagCount(x, id) {
  return Object.entries(x.craft?.bag || {}).filter(([k, n]) => k.startsWith(`${id}:`) && num(n) > 0).reduce((a2, [, n]) => a2 + num(n), 0);
}
export function bagTake(x, id, n = 1) {
  let left = n;
  const keys = Object.keys(x.craft?.bag || {}).filter((k) => k.startsWith(`${id}:`) && num(x.craft.bag[k]) > 0).sort((a2, b2) => num(a2.split(':')[1]) - num(b2.split(':')[1]));
  for (const k of keys) {
    while (left > 0 && num(x.craft.bag[k]) > 0) { x.craft.bag[k] -= 1; left--; }
    if (num(x.craft.bag[k]) <= 0) delete x.craft.bag[k];
  }
  return n - left;
}

/**
 * 破境天劫：圆满、而且这一境别的门槛都满足了才开；每次渡劫耗一颗渡劫丹。
 * 输了不掉境界不扣道行，调息一天，叠一层劫韵（下次战力 +8%，最多三层）。
 */
export function realmTrialInfo(x) {
  const g = XIAN_REALMS[x.realm].gate;
  if (!g?.trial || x.trials?.[g.trial]) return null;
  const t = XIAN_TRIALS[g.trial];
  const spec = levelSpec(x.realm + 0.85, { ramp: craftRamp(x), mult: Math.pow(t.mult, 4 / 18), seed: `jie|${g.trial}`, name: t.foe });
  const others = gateStatus(x).items.filter((it) => it.text !== t.name);
  const ready = others.every((it) => it.ok);
  const stacks = num(x.jie?.stacks);
  return {
    id: g.trial, ...t, open: x.layer >= 3 && ready, ready, need: others.filter((it) => !it.ok).map((it) => it.text),
    spec, power: buildFighter(spec).power, pills: bagCount(x, 'dujie'), cooldown: Math.max(0, num(x.jie?.cd) - num(x.lastSeen)), stacks, bonus: JIEYUN_STEP * stacks,
  };
}
export function realmTrial(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const info = realmTrialInfo(x);
  if (!info) return { ok: false, reason: '眼下没有要渡的天劫' };
  if (x.layer < 3) return { ok: false, reason: `修到${XIAN_REALMS[x.realm].name}圆满才能渡${info.name}` };
  if (!info.ready) return { ok: false, reason: `先满足：${info.need.join('、')}` };
  if (num(x.jie?.cd) > num(now)) return { ok: false, reason: `上次渡劫失败，还要调息 ${Math.ceil((x.jie.cd - num(now)) / 3600000)} 小时` };
  if (info.pills < 1) return { ok: false, reason: '没有渡劫丹，先去丹房炼一颗' };
  const d = dayState(x, now);
  if (d.locked) return { ok: false, reason: '手机日期不对' };
  if (num(d.rtrials) >= REALM_TRIALS_PER_DAY) return { ok: false, reason: `今天已经渡了 ${REALM_TRIALS_PER_DAY} 次劫，明天再来` };
  bagTake(x, 'dujie', 1);
  d.rtrials = num(d.rtrials) + 1;
  // 破障金丹、劫韵：打这一场才算
  const pz = num(x.craft?.buff?.rtrial);
  const seedStr = `${x.seed}|jie|${info.id}|${num(x.stats?.jieTries)}`;
  x.stats.jieTries = num(x.stats.jieTries) + 1;
  const fb = useFightBuff(x);
  const mine = playerSpec(x, 'trial', { pct: fb.pct + pz + info.bonus, gear: fb.gear });
  const du = duel(mine, info.spec, seedStr);
  if (pz && x.craft) x.craft.buff.rtrial = 0;
  // 护命丹真扣
  const used = du.full.filter((l) => l.who === 'A' && /服下护命丹/.test(l.text)).length;
  if (used) bagTake(x, 'humin', used);
  const win = du.win;
  if (win) { x.trials[info.id] = num(now) || 1; x.jie = { cd: 0, stacks: 0 }; }
  else x.jie = { cd: num(now) + JIE_COOLDOWN_MS, stacks: Math.min(3, num(x.jie?.stacks) + 1) };
  return { ok: true, win, pill: pz > 0, foe: { name: info.foe, power: info.power }, name: info.name, log: du.log, play: du.play, stacks: x.jie.stacks, cooldown: win ? 0 : JIE_COOLDOWN_MS };
}

// ---------- 凡界那边送来的 ----------
/** 每日机缘签到时，仙身也领一份。 */
export function checkinBonus(x, now) {
  if (!x || !touch(x, now)) return 0;
  const d = dayState(x, now);
  if (d.checkin || d.locked) return 0;
  d.checkin = true;
  const fen = CHECKIN_FEN * (x.office === 'siming' ? 2 : 1);
  addRes(x, { xianjing: 50, xingsha: 4 });
  return addDx(x, fen * FEN).gained;
}

/** 轮回余泽：凡界走完一世，按千年一年折算一点点道行（每天最多算两世）。 */
export function lifeBonus(x, score, now) {
  if (!x || !touch(x, now)) return 0;
  const d = dayState(x, now);
  const used = num(d.lives);
  if (d.locked || used >= LIVES_PER_DAY) return 0;
  d.lives = used + 1;
  const fen = Math.max(1, Math.min(3, Math.round(num(score) / 40)));
  return addDx(x, fen * FEN).gained;
}

// ---------- 一进仙界先结算 ----------
/** 打开仙界时调一次：处理守位战报。 */
export function tick(x, now) {
  normalizeXian(x);
  // 联网后守位由服务器结算
  const reports = x.court.online ? [] : resolveDefenses(x, now);
  return { reports };
}

// ---------- 合并两份存档 ----------
function progressKey(x) { return (num(x?.realm) * 4 + num(x?.layer)) * 1e9 + num(x?.dxTotal); }
/** 进度一样时（比如只赢了一场挑战），最后操作更晚的那份为准。 */
function newerFirst(a, b) {
  const pa = progressKey(a);
  const pb = progressKey(b);
  if (pa !== pb) return pa > pb;
  return num(a?.lastSeen) >= num(b?.lastSeen);
}

/** 两份仙身取进度多的那份做底，次数、时间、法则都取「更多 / 更晚」，读旧档不会倒退也不能重复领。 */
export function mergeXian(a, b) {
  if (!a || typeof a !== 'object') return b && typeof b === 'object' ? b : undefined;
  if (!b || typeof b !== 'object') return a;
  const [hi, lo] = newerFirst(a, b) ? [a, b] : [b, a];
  const out = JSON.parse(JSON.stringify(hi));
  out.bornAt = Math.min(num(a.bornAt, Infinity), num(b.bornAt, Infinity));
  out.lastSeen = Math.max(num(a.lastSeen), num(b.lastSeen));
  out.tianshiAt = Math.max(num(a.tianshiAt), num(b.tianshiAt));
  out.dxTotal = Math.max(num(a.dxTotal), num(b.dxTotal));
  out.laws = { ...(lo.laws || {}), ...(hi.laws || {}) };
  out.lawExp = { ...(hi.lawExp || {}) };
  for (const l of LAWS) {
    const la = num(a.laws?.[l.id]);
    const lb = num(b.laws?.[l.id]);
    if (la !== lb) {
      const src = la > lb ? a : b;
      out.laws[l.id] = Math.max(la, lb);
      out.lawExp[l.id] = num(src.lawExp?.[l.id]);
    } else {
      out.laws[l.id] = la;
      out.lawExp[l.id] = Math.max(num(a.lawExp?.[l.id]), num(b.lawExp?.[l.id]));
    }
  }
  out.trials = { ...(lo.trials || {}), ...(hi.trials || {}) };
  out.lawGate = Object.fromEntries(LAWS.map((l) => [l.id, Math.max(num(a.lawGate?.[l.id], 4), num(b.lawGate?.[l.id], 4), num(out.laws[l.id]))]));
  out.jie = { cd: Math.max(num(a.jie?.cd), num(b.jie?.cd)), stacks: Math.max(num(a.jie?.stacks), num(b.jie?.stacks)) };
  const da = a.day || {};
  const db = b.day || {};
  if ((da.date || '') !== (db.date || '')) out.day = { ...((da.date || '') > (db.date || '') ? da : db) };
  else {
    const day = { date: da.date };
    for (const k of new Set([...Object.keys(da), ...Object.keys(db)])) {
      if (k === 'date') continue;
      const va = da[k];
      const vb = db[k];
      day[k] = (typeof va === 'boolean' || typeof vb === 'boolean') ? Boolean(va || vb) : Math.max(num(va), num(vb));
    }
    out.day = day;
  }
  out.court = { ...(out.court || {}) };
  out.court.best = Math.min(num(a.court?.best, 8) || 8, num(b.court?.best, 8) || 8);
  out.court.protectUntil = Math.max(num(a.court?.protectUntil), num(b.court?.protectUntil));
  out.court.cooldownUntil = Math.max(num(a.court?.cooldownUntil), num(b.court?.cooldownUntil));
  out.court.defendedAt = Math.max(num(a.court?.defendedAt), num(b.court?.defendedAt));
  const st = {};
  for (const k of new Set([...Object.keys(a.stats || {}), ...Object.keys(b.stats || {})])) st[k] = Math.max(num(a.stats?.[k]), num(b.stats?.[k]));
  out.stats = st;
  out.craft = mergeCraft(a.craft, b.craft, hi === a ? 'a' : 'b');
  return normalizeXian(out);
}

/**
 * 两台手机的仙界内容存档：资源、炉位、仙器都以进度高的那份为准（不能两边相加刷材料）；
 * 永久仙丹服过几颗、塔爬到几层取大的；任何一边已经收过的炉子，另一边不能再收一次。
 */
function mergeCraft(ca, cb, hiKey) {
  if (!ca) return cb;
  if (!cb) return ca;
  const hi = hiKey === 'a' ? ca : cb;
  const out = JSON.parse(JSON.stringify(hi));
  const collected = [...new Set([...(ca.collected || []), ...(cb.collected || [])])].slice(-60);
  out.collected = collected;
  out.jobs = (out.jobs || []).filter((j) => !collected.includes(j.id));
  out.seq = Math.max(num(ca.seq), num(cb.seq));
  out.since = Math.min(num(ca.since, Infinity), num(cb.since, Infinity));
  out.used = { ...(out.used || {}) };
  for (const k of new Set([...Object.keys(ca.used || {}), ...Object.keys(cb.used || {})])) out.used[k] = Math.max(num(ca.used?.[k]), num(cb.used?.[k]));
  // 每周服丹次数：同一周取大的，不同周取更晚那周的（不能靠合并把本周的次数清零）
  const wa = ca.week && typeof ca.week === 'object' ? ca.week : {};
  const wb = cb.week && typeof cb.week === 'object' ? cb.week : {};
  if (wa.key != null && wa.key === wb.key) {
    out.week = { key: wa.key };
    for (const k of new Set([...Object.keys(wa), ...Object.keys(wb)])) if (k !== 'key') out.week[k] = Math.max(num(wa[k]), num(wb[k]));
  } else out.week = { ...(num(wa.key, -1) >= num(wb.key, -1) ? wa : wb) };
  // 另一台手机服掉的永久丹、悟道丹（效果已经按「取大」合进来了），这边丹囊里同样那几颗要扣掉，不然一颗丹吃两次
  const lo = hi === ca ? cb : ca;
  const lw = lo === ca ? wa : wb;
  const hw = hi === ca ? wa : wb;
  out.bag = { ...(out.bag || {}) };
  for (const r of Object.values(RECIPE_BY_ID)) {
    let extra = 0;
    if (r.kind === 'perm') extra = num(lo.used?.[r.id]) - num(hi.used?.[r.id]);
    else if (r.kind === 'law' && lw.key != null) extra = lw.key === hw.key ? num(lw[r.id]) - num(hw[r.id]) : num(lw.key, -1) > num(hw.key, -1) ? num(lw[r.id]) : 0;
    if (extra <= 0) continue;
    const keys = Object.keys(out.bag).filter((k) => k.startsWith(`${r.id}:`) && num(out.bag[k]) > 0).sort((p, q) => num(q.split(':')[1]) - num(p.split(':')[1])); // 服丹先用成色高的，这里也先扣高的
    for (const k of keys) {
      const t = Math.min(extra, num(out.bag[k]));
      out.bag[k] = num(out.bag[k]) - t;
      extra -= t;
      if (out.bag[k] <= 0) delete out.bag[k];
      if (extra <= 0) break;
    }
  }
  const brKeys = new Set([...Object.keys(ca.tower?.br || {}), ...Object.keys(cb.tower?.br || {})]);
  out.tower = {
    best: Math.max(num(ca.tower?.best), num(cb.tower?.best)),
    br: Object.fromEntries([...brKeys].map((k) => [k, Math.max(num(ca.tower?.br?.[k]), num(cb.tower?.br?.[k]))])),
    yamo: (hi.tower?.yamo) || null,
    pow: { ...(ca.tower?.pow || {}), ...(cb.tower?.pow || {}) },
  };
  out.furnace = Math.max(num(ca.furnace, 1), num(cb.furnace, 1));
  return out;
}

// ---------- 排行（本机：自己 + NPC） ----------
export function realmBoard(x, limit = 10) {
  const rows = [];
  for (let k = 1; k <= 4; k++) {
    const info = COURT_RANKS[k];
    for (let i = 0; i < info.seats; i++) {
      const key = `${k}:${i}`;
      const occ = occupantOf(x, key);
      if (occ === 'me') continue;
      rows.push(npcOf(x, occ));
    }
  }
  rows.push({ id: 'me', name: x.name, realm: x.realm, layer: x.layer, power: playerPower(x), realmText: realmName(x), me: true });
  rows.sort((p, q) => (q.realm * 4 + q.layer) - (p.realm * 4 + p.layer) || q.power - p.power);
  const myPos = rows.findIndex((r) => r.me) + 1;
  return { rows: rows.slice(0, limit), myPos };
}

export function courtBoard(x) {
  const out = [];
  for (let k = 1; k <= 7; k++) {
    const info = COURT_RANKS[k];
    const show = Math.min(info.seats, k <= 3 ? info.seats : 4);
    const list = [];
    for (let i = 0; i < show; i++) {
      const key = `${k}:${i}`;
      const occ = occupantOf(x, key);
      list.push(occ === 'me' ? { me: true, name: x.name, realmText: realmName(x), seat: i + 1 } : { ...npcOf(x, occ), seat: i + 1 });
    }
    const mine = x.court.mine && Number(x.court.mine.split(':')[0]) === k ? Number(x.court.mine.split(':')[1]) + 1 : null;
    out.push({ rank: k, name: info.name, seats: info.seats, list, mine: mine && mine > show ? mine : null });
  }
  return out;
}

// ---------- v10.1 仙史纪年：全服共用的「天历」 ----------
/** 仙界篇上线那一刻（北京时间 2026-12-04 0 点）：天历元年。 */
export const XIAN_EPOCH = Date.UTC(2026, 11, 3, 16, 0, 0);
/** 天历第几年（现实一天一年，北京时间零点换年）。 */
export function tianliYear(t) {
  return Math.max(1, Math.floor((num(t) - XIAN_EPOCH) / DAY) + 1);
}
export function tianliText(t) {
  const y = tianliYear(t);
  return `天历第 ${y.toLocaleString()} 年`;
}


export { APEX_MULT, GEAR_LIM };
