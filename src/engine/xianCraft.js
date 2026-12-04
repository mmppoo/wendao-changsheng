/**
 * v10.2 仙界内容第一期：丹炉、器炉、九重秘境、镇魔天塔。纯函数，时间由调用方传入。
 *
 * 规矩：
 * - 开炉那一刻就按「仙身种子 + 第几炉」定下成败和成色，收炉只是揭晓；读档重来结果一样，刷不出好成色。
 * - 所有动作先 touch()：手机时间往回拨什么都不给；日期往回拨时今天的次数按用完算。
 * - 秘境、镇魔塔的对手按绝对强度算（同境界普通仙家），装备、丹药真的有用。
 */
import {
  HOUR, DAY, FEN, XIAN_REALMS, touch, dayState, addDx, addLawExp, addRes, playerPower, levelPower,
  craftRamp, winChance, LAW_FULL, LAW_HE, normalizeCraft, slotBonus, useFightBuff,
  playerSpec, levelSpec, duel, duelChance, bagTake, lawBlocked, openLawGate, sijiAdd, bountyTick, catchupInfo, cnDateKey, cnWeekNo, daoOf, bagCount,
} from './xian.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import { buildFighter, fight as fightRaw } from './xianFight.js';
import { RING_COUNTER, SKILLS, LAW_FX } from '../data/xianSkills.js';
import {
  RES, RECIPES, RECIPE_BY_ID, PILL_GRADES, furnaceSlots, PITY_STEP, BASE_RECIPES, FIRES, toxCap, TOX_DECAY_PER_DAY, MASTERY_STEP, GEAR_SLOTS, GEAR_SLOT_BY_ID, GEAR_GRADES,
  GEAR_QUALITIES, FORGE_PITY, refineCap, refineCost, refineRate, tierOfRealm, TIER_NAMES,
  MIJING_PER_DAY, MIJING_FLOORS, MIJING_EVENTS, MIJING_EVENT_BY_ID, MIJING_BOSSES, MIJING_BOSS_MULT, MIJING_BOSS_GAIN,
  MIJING_NODES, MIJING_DIVE_NODES, MIJING_DIVE_MAX, MIJING_DIVE_GAIN, MIJING_DIVE_LEVEL, MIJING_DIVE_LOSE, MIJING_STEP_REGEN, MIJING_FLEE_HP, MIJING_SWEEP_NEED, MIJING_SWEEP_RATE, MIJING_AFFIXES, MIJING_BOSS_RARE, MIJING_GAIN_SCALE,
  TOWER_SEAL_STEP, LAW_COUNTER, COUNTER_PCT, EXAM_PER_LAW, EXAM_LAW_STEP, EXAM_WIN, EXAM_LOSE, EXAM_MIN_REALM,
  SPIRIT_MIN_GRADE, SPIRIT_MAX, spiritCost, FURNACE_MAX, FURNACE_NAMES, furnaceCost, FURNACE_RATE_STEP, FURNACE_TIME_STEP,
  LINGYIN, AFFIXES, AFFIX_IDS, affixCount, affixValue, rerollCost, REFINE_SAFE_FROM, DAOPU_MAX, SPIRIT_SKILLS,
  TOWER_FLOORS, TOWER_LOSSES_PER_DAY, TOWER_CLIMB_PER_DAY, towerLevel, TOWER_BOSS_MULT, TOWER_DEMONS,
  GATE_LEVELS, GATE_QUESTIONS, GATE_WEN_CD_H, GATE_WU_CD_H, GATE_WU, GATE_FOE_MULT,
  wonderBonus, TOWER_MECHS, TOWER_YAMO, BRANCH_FLOORS, BRANCH_MIN_REALM, branchLevel, BRANCH_LOSSES_PER_DAY, BRANCH_CLIMB_PER_DAY, TOWER_PRACTICE_PER_DAY,
} from '../data/xianCraft.js';

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
const rand01 = (s) => (hash(s) % 1000003) / 1000003;
function pickWeighted(list, r) {
  const total = list.reduce((a, b) => a + b.w, 0);
  let acc = 0;
  for (let i = 0; i < list.length; i++) { acc += list[i].w / total; if (r < acc) return i; }
  return list.length - 1;
}
/** 第几周（北京时间，周一换周）。 */
function weekKey(now) { return String(cnWeekNo(num(now))); }
function C(x) { if (!x.craft) x.craft = normalizeCraft(null, x.lastSeen); return x.craft; }

// ---------- 材料 ----------
/** 把 cao@ / jin@ 换成具体那一阶的材料名。 */
export function resolveCost(cost, tier) {
  const out = {};
  for (const [k, v] of Object.entries(cost || {})) {
    const key = k === 'cao@' ? `cao${tier}` : k === 'jin@' ? `jin${tier}` : k;
    out[key] = (out[key] || 0) + v;
  }
  return out;
}
export function canPay(x, cost) {
  const res = C(x).res;
  return Object.entries(cost).every(([k, v]) => num(res[k]) >= v);
}
export function lackText(x, cost) {
  const res = C(x).res;
  return Object.entries(cost).filter(([k, v]) => num(res[k]) < v).map(([k, v]) => `${RES[k].name}差 ${v - num(res[k])}`).join('、');
}
function pay(x, cost) { const res = C(x).res; for (const [k, v] of Object.entries(cost)) res[k] -= v; }
export function costText(cost) { return Object.entries(cost).map(([k, v]) => `${RES[k].name} ${v}`).join(' · '); }

/** 低阶材料四合一换高一阶（境界够了才换得到）。 */
export function convertRes(x, kind, fromTier, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  if (kind !== 'cao' && kind !== 'jin') return { ok: false, reason: '只有仙草和精金能合' };
  const t = Math.floor(num(fromTier));
  if (t < 0 || t >= 3) return { ok: false, reason: '这一阶不能再往上合' };
  if (t + 1 > tierOfRealm(x.realm)) return { ok: false, reason: `境界不够，还用不上${TIER_NAMES[t + 1]}阶材料` };
  const res = C(x).res;
  const n = Math.floor(num(res[`${kind}${t}`]) / 4);
  if (n < 1) return { ok: false, reason: `${RES[`${kind}${t}`].name}不足 4 份` };
  res[`${kind}${t}`] -= n * 4;
  res[`${kind}${t + 1}`] += n;
  return { ok: true, got: n, name: RES[`${kind}${t + 1}`].name };
}

/** 天市：仙晶换星砂（每天最多换 STAR_BUY_MAX 份），把用不完的仙晶收回去。 */
export const STAR_PRICE = 60;
export const STAR_BUY_MAX = 20;
export function starBuyStatus(x, now) {
  const d = dayState(x, now);
  return { bought: num(d.starBuy), left: d.locked ? 0 : STAR_BUY_MAX + WB(x).star - num(d.starBuy), price: STAR_PRICE };
}
export function buyStar(x, n, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const st = starBuyStatus(x, now);
  const k = Math.max(0, Math.min(st.left, Math.floor(num(n))));
  if (k < 1) return { ok: false, reason: '今天天市的星砂换完了' };
  const cost = { xianjing: k * STAR_PRICE };
  if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
  pay(x, cost);
  C(x).res.xingsha += k;
  dayState(x, now).starBuy = st.bought + k;
  return { ok: true, got: k, cost: cost.xianjing };
}

// ---------- 炉子（丹炉、器炉共用一套挂炉） ----------
export function jobsOf(x, kind) { return C(x).jobs.filter((j) => j.kind === kind); }
function lawBoostPill(x) { return 0.01 * num(x.laws?.pill); }
function newJobId(x) { const c = C(x); c.seq = num(c.seq) + 1; return `${x.seed}-${c.seq}`; }

export function recipeCost(x, r) { return resolveCost(r.cost, tierOfRealm(x.realm)); }
export function furnaceLevel(x) { return Math.max(1, Math.min(FURNACE_MAX, Math.floor(num(C(x).furnace, 1)))); }
export function masteryBonus(x, id) { return Math.min(0.1, 0.01 * Math.floor(num(C(x).mastery?.[id]) / MASTERY_STEP)); }
const WB = (x) => wonderBonus(x.wonders);
export function pillRate(x, r) { return Math.min(0.98, r.rate + num(C(x).pity[r.id]) + lawBoostPill(x) + FURNACE_RATE_STEP * (furnaceLevel(x) - 1) + masteryBonus(x, r.id) + WB(x).pill); }
/** 会不会这张丹方：基础四张天生就会，其余要丹方残页参悟。 */
export function knowsRecipe(x, id) { return BASE_RECIPES.includes(id) || Boolean(C(x).known?.[id]); }
export function learnRecipe(x, id, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const r = RECIPE_BY_ID[id];
  if (!r) return { ok: false, reason: '没有这张丹方' };
  if (knowsRecipe(x, id)) return { ok: false, reason: '已经会了' };
  if (x.realm < r.minRealm) return { ok: false, reason: `${XIAN_REALMS[r.minRealm].name}境才参悟得了${r.name}` };
  const cost = { danfang: num(r.pages, 5) };
  if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
  pay(x, cost);
  C(x).known = { ...(C(x).known || {}), [id]: true };
  return { ok: true, name: r.name };
}
/** 现在身上的丹毒（按时间自然消退）。 */
export function toxNow(x, now) {
  const c = C(x);
  const days = Math.max(0, (num(now) - num(c.toxAt, num(now))) / DAY);
  return Math.max(0, num(c.tox) - days * TOX_DECAY_PER_DAY);
}
export function toxInfo(x, now) { return { tox: Math.round(toxNow(x, now)), cap: toxCap(x.realm, num(x.laws?.pill)) }; }
function setTox(x, v, now) { const c = C(x); c.tox = Math.max(0, v); c.toxAt = num(now); }
export function pillHours(x, r) { return r.hours * (x.office === 'danfang' ? 0.8 : 1) * (1 - FURNACE_TIME_STEP * (furnaceLevel(x) - 1)); }
/** 丹炉升级：立刻生效。升到 L 级要境界下标 ≥ L-2。 */
export function furnaceUpgradeInfo(x) {
  const L = furnaceLevel(x);
  if (L >= FURNACE_MAX) return { top: true, level: L, name: FURNACE_NAMES[L] };
  const next = L + 1;
  return { top: false, level: L, name: FURNACE_NAMES[L], next, nextName: FURNACE_NAMES[next], needRealm: Math.max(0, next - 2), cost: resolveCost(furnaceCost(next), tierOfRealm(x.realm)) };
}
export function upgradeFurnace(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const info = furnaceUpgradeInfo(x);
  if (info.top) return { ok: false, reason: '已是混沌母气鼎' };
  if (x.realm < info.needRealm) return { ok: false, reason: `${XIAN_REALMS[info.needRealm].name}境才换得了${info.nextName}` };
  if (!canPay(x, info.cost)) return { ok: false, reason: lackText(x, info.cost) };
  pay(x, info.cost);
  C(x).furnace = info.next;
  return { ok: true, level: info.next, name: info.nextName };
}

export function furnaceState(x, now) {
  const jobs = jobsOf(x, 'pill').map((j) => ({ ...j, left: Math.max(0, j.end - num(now)), ready: num(now) >= j.end }));
  return { slots: furnaceSlots(x.realm), jobs, free: furnaceSlots(x.realm) - jobs.length };
}

/**
 * 开炉。opts.fire：wen 文火 / wu 武火 / zhen 真火；opts.aux：最多两味辅药（寒髓草、赤炎果、灵泉露、九叶芝、紫苏藤、龙血藤）。
 * 成败、成色在开炉时按种子定下。
 */
export function pillPreview(x, recipeId, opts = {}) {
  const r = RECIPE_BY_ID[recipeId];
  const fire = FIRES[opts.fire] || FIRES.wen;
  const aux = [...new Set(opts.aux || [])].filter((k) => RES[k]?.aux).slice(0, 2);
  const rate = Math.max(0.05, Math.min(0.98, pillRate(x, r) + (aux.includes('fu_jiuye') ? 0.1 : 0) - fire.risk));
  const hours = pillHours(x, r) * fire.time * (aux.includes('fu_zisu') ? 0.8 : 1);
  const cost = recipeCost(x, r);
  for (const k of aux) cost[k] = (cost[k] || 0) + 1;
  return { rate, hours, cost, aux, fire };
}
export function startPill(x, recipeId, now, opts = {}) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const r = RECIPE_BY_ID[recipeId];
  if (!r) return { ok: false, reason: '没有这张丹方' };
  if (!knowsRecipe(x, recipeId)) return { ok: false, reason: `还没参悟${r.name}的丹方` };
  if (x.realm < r.minRealm) return { ok: false, reason: `${XIAN_REALMS[r.minRealm].name}境才炼得了${r.name}` };
  if (furnaceState(x, now).free < 1) return { ok: false, reason: '丹炉都在烧，等出炉再开' };
  // 永久丹一生有上限：服过的 + 丹囊里的 + 炉里正在炼的已经够数，再炼也服不了，白费材料
  if (r.kind === 'perm') {
    // 炉里的按「会成」算（不看暗定的成败，免得从提示里猜出这一炉成没成；真炸了收炉后就能再炼）
    const inFurnace = jobsOf(x, 'pill').filter((j) => j.what === r.id).length;
    if (num(C(x).used[r.id]) + bagCount(x, r.id) + inFurnace >= r.life) return { ok: false, reason: `${r.name}一生最多服 ${r.life} 颗，服过的、丹囊里和炉里的已经够数了` };
  }
  const pv = pillPreview(x, recipeId, opts);
  if (!canPay(x, pv.cost)) return { ok: false, reason: lackText(x, pv.cost) };
  pay(x, pv.cost);
  const id = newJobId(x);
  const ok = rand01(`${x.seed}|job|${id}|ok`) < pv.rate;
  let q = -1;
  if (ok) {
    const twinMul = pv.fire.twin * (pv.aux.includes('fu_longxue') ? 2 : 1);
    const grades = PILL_GRADES.map((g) => ({ ...g, w: g.twin ? g.w * twinMul : g.w }));
    q = pickWeighted(grades, rand01(`${x.seed}|job|${id}|q`));
    const up = pv.fire.upChance + (pv.aux.includes('fu_lingquan') ? 0.3 : 0);
    if (q < 3 && rand01(`${x.seed}|job|${id}|up`) < up) q += 1;
    if (num(C(x).mastery?.[r.id]) >= 5 * MASTERY_STEP) q = Math.max(1, q);
  }
  const flags = `${pv.aux.includes('fu_hanshui') ? 'c' : ''}${pv.aux.includes('fu_chiyan') ? 's' : ''}`;
  const t = num(now);
  const job = { id, kind: 'pill', what: r.id, start: t, end: t + Math.round(pv.hours * HOUR), ok, q, cost: pv.cost, fire: opts.fire || 'wen', flags };
  C(x).jobs.push(job);
  return { ok: true, job, name: r.name };
}

/** 收炉：成了进丹囊，败了退一半星砂、下次这张丹方更容易成。 */
export function collectJob(x, jobId, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const c = C(x);
  const i = c.jobs.findIndex((j) => j.id === jobId);
  if (i < 0) return { ok: false, reason: '没有这一炉' };
  const j = c.jobs[i];
  if (num(now) < j.end) return { ok: false, reason: `还要 ${Math.ceil((j.end - num(now)) / 60000)} 分钟` };
  c.jobs.splice(i, 1);
  c.collected = [...(c.collected || []), j.id].slice(-60);
  if (j.kind === 'pill') { const r = collectPill(x, j); if (r.ok && j.ok) { sijiAdd(x, 'pill', now); bountyTick(x, 'pill'); } return r; }
  const r = collectGear(x, j);
  if (r.ok) sijiAdd(x, 'forge', now);
  return r;
}

function collectPill(x, j) {
  const c = C(x);
  const r = RECIPE_BY_ID[j.what];
  if (!j.ok) {
    c.pity[r.id] = Math.min(0.5, num(c.pity[r.id]) + PITY_STEP);
    const back = Math.floor(num(j.cost?.xingsha) / 2);
    if (back) c.res.xingsha += back;
    return { ok: true, success: false, name: r.name, refund: back };
  }
  c.pity[r.id] = 0;
  c.mastery = { ...(c.mastery || {}), [r.id]: num(c.mastery?.[r.id]) + 1 };
  const g = PILL_GRADES[j.q] || PILL_GRADES[1];
  const n = g.twin ? 2 : 1;
  const key = `${r.id}:${j.q}${j.flags ? `:${j.flags}` : ''}`;
  c.bag[key] = num(c.bag[key]) + n;
  return { ok: true, success: true, name: r.name, grade: g.name, count: n };
}

/** 丹囊：按丹方合起来，成色高的先用。 */
export function bagList(x) {
  const out = {};
  for (const [key, n] of Object.entries(C(x).bag)) {
    if (num(n) <= 0) continue;
    const [id, q] = key.split(':');
    if (!RECIPE_BY_ID[id]) continue;
    (out[id] ||= { id, name: RECIPE_BY_ID[id].name, count: 0, best: -1 });
    out[id].count += num(n);
    out[id].best = Math.max(out[id].best, num(q));
  }
  return Object.values(out);
}
function takeFromBag(x, id) {
  const c = C(x);
  const keys = Object.keys(c.bag).filter((k) => k.startsWith(`${id}:`) && num(c.bag[k]) > 0).sort((a, b) => num(b.split(':')[1]) - num(a.split(':')[1]));
  if (!keys.length) return null;
  c.bag[keys[0]] -= 1;
  const flags = keys[0].split(':')[2] || '';
  if (c.bag[keys[0]] <= 0) delete c.bag[keys[0]];
  const g = PILL_GRADES[num(keys[0].split(':')[1])] || PILL_GRADES[1];
  return { ...g, cool: flags.includes('c'), mult: g.mult * (flags.includes('s') ? 1.15 : 1) };
}

export function pillUseStatus(x, id, now) {
  const r = RECIPE_BY_ID[id];
  const c = C(x);
  const d = dayState(x, now);
  if (r.kind === 'dx') return { used: num(d.juling), max: r.dailyUse, left: d.locked ? 0 : r.dailyUse - num(d.juling), per: '今天' };
  if (r.kind === 'perm') {
    // 一生上限 + 每周上限，取紧的那个
    const wk = weekKey(now);
    const wUsed = c.week.key === wk ? num(c.week[id]) : 0;
    const lifeLeft = r.life - num(c.used[id]);
    const weekLeft = d.locked ? 0 : r.weeklyUse - wUsed;
    return weekLeft < lifeLeft ? { used: wUsed, max: r.weeklyUse, left: weekLeft, per: '本周', life: num(c.used[id]) } : { used: num(c.used[id]), max: r.life, left: lifeLeft, per: '一生', life: num(c.used[id]) };
  }
  if (r.kind === 'law') {
    const wk = weekKey(now);
    const used = c.week.key === wk ? num(c.week[id]) : 0;
    return { used, max: r.weeklyUse, left: d.locked ? 0 : r.weeklyUse - used, per: '本周' };
  }
  if (r.kind === 'dujie' || r.kind === 'humin') return { used: 0, max: 0, left: 0, per: '' };
  return { used: 0, max: Infinity, left: Infinity, per: '' };
}

export function usePill(x, id, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const r = RECIPE_BY_ID[id];
  if (!r) return { ok: false, reason: '没有这种丹' };
  if (r.kind === 'dujie' || r.kind === 'humin') return { ok: false, reason: `${r.name}不用服，${r.kind === 'dujie' ? '渡劫时自动用' : '斗法时气血见底自动服'}` };
  if (!bagList(x).some((b) => b.id === id)) return { ok: false, reason: `丹囊里没有${r.name}` };
  const st = pillUseStatus(x, id, now);
  if (st.left <= 0) return { ok: false, reason: `${r.name}${st.per}最多服 ${st.max} 颗` };
  const c = C(x);
  if (r.kind === 'law' && r.onlyRu && num(x.laws[x.mainLaw]) < LAW_FULL) return { ok: false, reason: `${r.name}要主修法则先圆满` };
  if (r.kind === 'rtrial' && num(c.buff.rtrial) > 0) return { ok: false, reason: '已经服过一颗，等打完这次破境天劫' };
  if (r.kind === 'fx' && c.buff.fx && num(c.buff.fx.n) > 0) return { ok: false, reason: '上一颗的药力还没散' };
  // 丹毒：这颗服下去会不会超过上限（寒髓草炼的毒轻四成）
  const peek = Object.keys(c.bag).filter((k) => k.startsWith(`${id}:`) && num(c.bag[k]) > 0).sort((a2, b2) => num(b2.split(':')[1]) - num(a2.split(':')[1]))[0] || '';
  const tox = num(r.tox) * ((peek.split(':')[2] || '').includes('c') ? 0.6 : 1);
  const ti = toxInfo(x, now);
  if (tox > 0 && ti.tox + tox > ti.cap) return { ok: false, reason: `丹毒太重（${ti.tox}/${ti.cap}），等它消退或服清毒散` };
  const g = takeFromBag(x, id);
  if (tox > 0) setTox(x, toxNow(x, now) + tox, now);
  const out = { ok: true, name: r.name, grade: g.name, tox };
  if (r.kind === 'dx') {
    const d = dayState(x, now);
    d.juling = num(d.juling) + 1;
    Object.assign(out, addDx(x, r.fen * FEN * g.mult));
    out.dx = out.gained;
  } else if (r.kind === 'perm') {
    c.used[id] = num(c.used[id]) + 1;
    const wk = weekKey(now);
    if (c.week.key !== wk) c.week = { key: wk };
    c.week[id] = num(c.week[id]) + 1;
    out.bonus = r.bonus;
  } else if (r.kind === 'law') {
    const wk = weekKey(now);
    if (c.week.key !== wk) c.week = { key: wk };
    c.week[id] = num(c.week[id]) + 1;
    const law = addLawExp(x, r.law * g.mult, r.lawId || null);
    out.law = law.gained;
    out.lawUps = law.ups;
  } else if (r.kind === 'rtrial') {
    c.buff.rtrial = r.buff * g.mult;
    out.buff = c.buff.rtrial;
  } else if (r.kind === 'fight') {
    c.buff.fight = r.fights;
    c.buff.fightPct = r.buff * g.mult;
    out.buff = c.buff.fightPct;
  } else if (r.kind === 'fx') {
    c.buff.fx = { id, n: r.fights, gear: Object.fromEntries(Object.entries(r.fx).map(([k, v]) => [k, v * g.mult])) };
    out.buff = 0;
    out.fx = c.buff.fx.gear;
  } else if (r.kind === 'detox') {
    setTox(x, toxNow(x, now) - r.detox * g.mult, now);
    out.detox = Math.round(r.detox * g.mult);
  }
  return out;
}

/** 斗法时用掉一场紫霄战灵丹的药力。 */
function fightExtra(x) { return useFightBuff(x); }
const plus = (m, add) => ({ pct: num(m.pct) + num(add), gear: m.gear });
export function fightBuffLeft(x) { return { fights: num(C(x).buff.fight), pct: num(C(x).buff.fightPct), rtrial: num(C(x).buff.rtrial), fx: C(x).buff.fx || null }; }

// ---------- 器炉 ----------
export function maxGrade(x) {
  let g = 0;
  for (let i = 0; i < GEAR_GRADES.length; i++) if (x.realm >= GEAR_GRADES[i].minRealm) g = i;
  return g;
}
export function forgeCost(g) {
  const gr = GEAR_GRADES[g];
  return resolveCost({ [`jin${gr.jin}`]: gr.cost.jin, xingsha: gr.cost.xingsha, xianjing: gr.cost.xianjing }, gr.jin);
}
export function forgeRate(x, g) { return num(C(x).pity.forge) >= FORGE_PITY ? 1 : Math.min(0.98, GEAR_GRADES[g].rate + 0.06 * num(C(x).pity.forge) + WB(x).forge); }
export function gearOf(x, slotId) { return C(x).gear[slotId] || null; }
export function gearName(x, slotId) {
  const g = gearOf(x, slotId);
  if (!g) return '';
  return `${GEAR_QUALITIES[g.q].name}·${GEAR_GRADES[g.g].name}`;
}

/** 开锻。lingyin：none / gong / shou / su / shen（放灵引要一张器图残卷）。 */
export function startForge(x, slotId, grade, now, lingyin = 'none') {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  if (!GEAR_SLOT_BY_ID[slotId]) return { ok: false, reason: '没有这个槽' };
  const g = Math.floor(num(grade));
  if (!GEAR_GRADES[g]) return { ok: false, reason: '没有这个品阶' };
  if (g > maxGrade(x)) return { ok: false, reason: `${XIAN_REALMS[GEAR_GRADES[g].minRealm].name}境才锻得了${GEAR_GRADES[g].name}` };
  if (jobsOf(x, 'gear').length) return { ok: false, reason: '器炉正在锻造，等出炉再开' };
  const ly = LINGYIN[lingyin] ? lingyin : 'none';
  const cost = forgeCost(g);
  if (ly !== 'none') cost.qitu = 1;
  if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
  pay(x, cost);
  const id = newJobId(x);
  const ok = rand01(`${x.seed}|job|${id}|ok`) < forgeRate(x, g);
  const q = pickWeighted(GEAR_QUALITIES, rand01(`${x.seed}|job|${id}|q`));
  const af = rollAffixes(x, id, g, ly);
  const t = num(now);
  const job = { id, kind: 'gear', slot: slotId, g, q, ok, ly, af, start: t, end: t + GEAR_GRADES[g].hours * HOUR, cost };
  C(x).jobs.push(job);
  return { ok: true, job, name: GEAR_GRADES[g].name };
}

/** 掷词条：放了灵引就从灵引的词条池里挑，不重样。 */
function rollAffixes(x, id, g, ly) {
  const pool = (LINGYIN[ly]?.pool || AFFIX_IDS).slice();
  const out = [];
  for (let i = 0; i < affixCount(g) && pool.length; i++) {
    const k = pool.splice(Math.floor(rand01(`${x.seed}|af|${id}|${i}`) * pool.length), 1)[0];
    out.push({ k, v: affixValue(k, g, rand01(`${x.seed}|afv|${id}|${i}`)) });
  }
  return out;
}
function collectGear(x, j) {
  const c = C(x);
  const gr = GEAR_GRADES[j.g];
  const jinKey = `jin${gr.jin}`;
  if (!j.ok) {
    c.pity.forge = num(c.pity.forge) + 1;
    const back = Math.floor(num(j.cost?.[jinKey]) * 0.4);
    c.res[jinKey] += back;
    return { ok: true, success: false, name: gr.name, slot: GEAR_SLOT_BY_ID[j.slot].name, refund: back, refundName: RES[jinKey].name };
  }
  c.pity.forge = 0;
  const old = c.gear[j.slot] || null;
  const fresh = { g: j.g, q: j.q, r: old ? old.r : 0, bless: old ? num(old.bless) : 0, s: old ? num(old.s) : 0, ly: j.ly || 'none', af: j.af || [] };
  // 品阶更高就换；同品阶比成色加词条
  const score = (it) => slotBonus(it) + 0.002 * (it.af || []).length;
  const keepNew = !old || j.g > old.g || (j.g === old.g && score(fresh) >= score(old));
  // 没换上的那件拆掉，退四成主材
  const scrap = keepNew ? old : { g: j.g, q: j.q };
  let refund = 0;
  let refundName = '';
  if (scrap) {
    const sg = GEAR_GRADES[scrap.g];
    refund = Math.floor(sg.cost.jin * 0.4);
    refundName = RES[`jin${sg.jin}`].name;
    c.res[`jin${sg.jin}`] += refund;
  }
  const setBefore = setCounts(c.gear);
  if (keepNew) c.gear[j.slot] = fresh;
  const setAfter = setCounts(c.gear);
  // 套装件数变化（界面据此提示「换上后某套共鸣从 3 件掉到 2 件」）；没换上的新器灵引白放
  const setLost = Object.keys(setBefore).filter((ly) => setTier(setAfter[ly]) < setTier(setBefore[ly]));
  return { ok: true, success: true, kept: keepNew, name: `${GEAR_QUALITIES[j.q].name}·${gr.name}`, slot: GEAR_SLOT_BY_ID[j.slot].name, refund, refundName, setBefore, setAfter, setLost, lingyinWasted: !keepNew && (j.ly || 'none') !== 'none' };
}

/** 各灵引套装现在凑了几件。 */
function setCounts(gear) {
  const out = {};
  for (const sl of GEAR_SLOTS) { const ly = gear?.[sl.id]?.ly; if (ly && ly !== 'none') out[ly] = (out[ly] || 0) + 1; }
  return out;
}
const setTier = (n) => (num(n) >= 5 ? 5 : num(n) >= 3 ? 3 : 0);
/** 祭炼：立刻出结果；失败不掉重数，攒「祝福」下次更容易。重数换更高品阶时全额继承。 */
/** 祭炼。mode：steady 稳炼（6 重起可选，贵 2.5 倍，失败不掉）/ risky 险炼（6 重起失败掉一重，祝福多攒）。6 重以下失败都不掉。 */
export function refineGear(x, slotId, now, mode = 'steady') {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const g = gearOf(x, slotId);
  if (!g) return { ok: false, reason: '这个槽还没有仙器' };
  if (g.r >= refineCap(x.realm)) return { ok: false, reason: `眼下最多祭炼到 ${refineCap(x.realm)} 重，境界高了还能再往上` };
  const high = g.r >= REFINE_SAFE_FROM;
  const steady = !high || mode !== 'risky';
  const cost = refineCost(g.r);
  if (high && steady) for (const k of Object.keys(cost)) cost[k] = Math.ceil(cost[k] * 2.5);
  if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
  pay(x, cost);
  const id = newJobId(x);
  C(x).collected = [...(C(x).collected || []), id].slice(-60);
  const rate = Math.min(1, refineRate(g.r) + num(g.bless));
  const ok = rand01(`${x.seed}|job|${id}|ok`) < rate;
  let dropped = false;
  sijiAdd(x, 'forge', now);
  if (ok) { g.r += 1; g.bless = 0; } else if (steady) g.bless = Math.min(0.5, num(g.bless) + 0.1);
  else { g.r = Math.max(0, g.r - 1); g.bless = Math.min(0.6, num(g.bless) + 0.15); dropped = true; }
  return { ok: true, success: ok, level: g.r, rate, dropped, mode: steady ? 'steady' : 'risky' };
}

/** 器灵：先天灵宝以上能唤醒，每阶 +0.4%；换新器时器灵跟着走。 */
export function spiritInfo(x, slotId) {
  const g = gearOf(x, slotId);
  if (!g) return { ok: false, reason: '这个槽还没有仙器' };
  if (g.g < SPIRIT_MIN_GRADE) return { ok: false, reason: `${GEAR_GRADES[SPIRIT_MIN_GRADE].name}以上才有器灵` };
  const s = num(g.s);
  if (s >= SPIRIT_MAX) return { ok: false, top: true, level: s, reason: '器灵已经五阶' };
  return { ok: true, level: s, cost: spiritCost(s) };
}
export function awakenSpirit(x, slotId, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const info = spiritInfo(x, slotId);
  if (!info.ok) return info;
  if (!canPay(x, info.cost)) return { ok: false, reason: lackText(x, info.cost) };
  pay(x, info.cost);
  const g = gearOf(x, slotId);
  g.s = num(g.s) + 1;
  return { ok: true, level: g.s };
}

/** 洗练一条词条：先出一条候选，玩家再选留新的还是留旧的。 */
export function rerollAffix(x, slotId, idx, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const g = gearOf(x, slotId);
  if (!g || !g.af?.[idx]) return { ok: false, reason: '没有这条词条' };
  if (g.cand) return { ok: false, reason: '上一次洗练还没选，先选留新的还是留旧的' };
  const cost = rerollCost(g.g);
  if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
  pay(x, cost);
  const id = newJobId(x);
  C(x).collected = [...(C(x).collected || []), id].slice(-60);
  const pool = (LINGYIN[g.ly]?.pool || AFFIX_IDS).filter((k) => !g.af.some((a, i) => i !== idx && a.k === k));
  const k = pool[Math.floor(rand01(`${x.seed}|rr|${id}`) * pool.length)];
  g.cand = { idx, k, v: affixValue(k, g.g, rand01(`${x.seed}|rrv|${id}`)) };
  return { ok: true, cand: g.cand, old: g.af[idx] };
}
export function acceptAffix(x, slotId, takeNew, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const g = gearOf(x, slotId);
  if (!g?.cand) return { ok: false, reason: '没有待定的洗练' };
  if (takeNew) g.af[g.cand.idx] = { k: g.cand.k, v: g.cand.v };
  delete g.cand;
  return { ok: true };
}

/** 道谱：主修、辅修、神通顺序、带哪两个器灵技；最多存 5 套，切换不要钱。 */
export function setDao(x, dao) {
  const ids = LAWS.map((l) => l.id);
  if (!ids.includes(dao.main)) return { ok: false, reason: '没有这道法则' };
  const slots = x.realm >= 3 ? 2 : x.realm >= 1 ? 1 : 0;
  const subs = (dao.subs || []).filter((q, i, a) => ids.includes(q) && q !== dao.main && a.indexOf(q) === i).slice(0, slots);
  const spirits = (dao.spirits || []).filter((q, i, a) => SPIRIT_SKILLS[q] && num(gearOf(x, q)?.s) > 0 && a.indexOf(q) === i).slice(0, 2);
  x.dao = { main: dao.main, subs, order: (dao.order || []).slice(0, 3), spirits, name: String(dao.name || '').slice(0, 8) };
  return { ok: true, dao: x.dao };
}
export function saveDaopu(x, idx) {
  if (!(idx >= 0 && idx < DAOPU_MAX)) return { ok: false, reason: '只能存五套' };
  x.daopu = Array.isArray(x.daopu) ? x.daopu.slice(0, DAOPU_MAX) : [];
  // 存「眼下实际生效的整套」：没配过道谱时按法则重数自动挑的那套，器灵技也按实际带的两门
  const d = daoOf(x);
  const spirits = (Array.isArray(x.dao?.spirits) && x.dao.spirits.length ? x.dao.spirits : GEAR_SLOTS.map((s) => s.id).filter((id) => num(gearOf(x, id)?.s) > 0).sort((a, b) => num(gearOf(x, b).s) - num(gearOf(x, a).s))).slice(0, 2);
  x.daopu[idx] = { main: d.main, subs: d.subs.slice(), order: d.order.slice(), spirits, name: String(x.dao?.name || '') };
  return { ok: true };
}
export function loadDaopu(x, idx) {
  const d = x.daopu?.[idx];
  if (!d) return { ok: false, reason: '这一格是空的' };
  return setDao(x, d);
}

/** 重铸成色：只会变好，不会变差。 */
export function recastCost(g) {
  const gr = GEAR_GRADES[g.g];
  return { [`jin${gr.jin}`]: Math.max(3, Math.ceil(gr.cost.jin / 2)), xingsha: 10 + 5 * g.g, xianjing: 150 + 120 * g.g };
}
export function recastGear(x, slotId, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const g = gearOf(x, slotId);
  if (!g) return { ok: false, reason: '这个槽还没有仙器' };
  if (g.q >= GEAR_QUALITIES.length - 1) return { ok: false, reason: '已经是造化成色' };
  const cost = recastCost(g);
  if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
  pay(x, cost);
  const id = newJobId(x);
  C(x).collected = [...(C(x).collected || []), id].slice(-60);
  const q = pickWeighted(GEAR_QUALITIES, rand01(`${x.seed}|job|${id}|q`));
  const up = q > g.q;
  if (up) g.q = q;
  return { ok: true, success: up, quality: GEAR_QUALITIES[g.q].name };
}

// ---------- 法则克制 ----------
/** 我的主修克对手 +4%，被对手克 -4%。 */
/** 旧版克制（v10.2）。v10.3 起克制由斗法引擎的双环处理，这里只留给界面提示。 */
export function counterPct(x, foeLaw) {
  const me = x.mainLaw;
  if (!foeLaw || !me) return 0;
  if (LAW_COUNTER[me] === foeLaw) return COUNTER_PCT;
  if (LAW_COUNTER[foeLaw] === me) return -COUNTER_PCT;
  return 0;
}
export function counterText(x, foeLaw) {
  const c = counterPct(x, foeLaw);
  if (!c) return '';
  return c > 0 ? `你的${LAW_BY_ID[x.mainLaw].name}克它的${LAW_BY_ID[foeLaw].name}` : `它的${LAW_BY_ID[foeLaw].name}克你的${LAW_BY_ID[x.mainLaw].name}`;
}

// ---------- 九重秘境 ----------
// 一趟：5 个岔口 + 秘境之主。气血、法力一趟里连着算，护命丹真扣。
// 收获先记在这趟里，收手（或打完）才入账；下潜后输给首领丢一半。
export function mijingFloor(x) { return Math.min(MIJING_FLOORS.length - 1, x.realm); }
/** 本周两条词缀（按周，人人一样）。 */
export function mijingAffixes(now) {
  const wk = weekKey(now);
  const i = hash(`mjaf|${wk}`) % MIJING_AFFIXES.length;
  let j = hash(`mjaf2|${wk}`) % (MIJING_AFFIXES.length - 1);
  if (j >= i) j += 1;
  return [MIJING_AFFIXES[i], MIJING_AFFIXES[j]];
}
function affixOf(run) {
  const list = (run.aff || []).map((id) => MIJING_AFFIXES.find((a) => a.id === id)).filter(Boolean);
  const rules = {};
  let heal = 1, gain = 1, foe = 1;
  for (const a of list) {
    for (const [k, v] of Object.entries(a.rules || {})) rules[k] = num(rules[k], 1) * v;
    heal *= num(a.heal, 1); gain *= num(a.gain, 1); foe *= num(a.foe, 1);
  }
  return { list, rules, heal, gain, foe };
}
/** 本周秘境词缀合起来的斗法场地规则（只读，界面直接用，别自己再拼一份）：rules 进斗法，heal / gain / foe 是秘境自己的倍率。 */
export function mijingWeekRules(now) {
  const r = affixOf({ aff: mijingAffixes(now).map((a) => a.id) });
  return { list: r.list, rules: r.rules, heal: r.heal, gain: r.gain, foe: r.foe };
}
/** 某一趟秘境（开趟时定下的词缀）的场地规则。 */
export function mijingRunRules(run) {
  const r = affixOf(run || {});
  return { list: r.list, rules: r.rules, heal: r.heal, gain: r.gain, foe: r.foe };
}
/** 这一趟里一份收获实际入账多少：材料换成具体那一阶、仙晶按境界放大、百草园加仙草。预览和真拿用同一个算法。 */
function runGain(x, run, gain, mul) {
  const g = resolveCost(scaleGain(gain || {}, run.realm, mul), tierOfRealm(run.realm));
  const caoMul = 1 + WB(x).cao;
  if (caoMul > 1) for (const k of Object.keys(g)) if (k.startsWith('cao')) g[k] = Math.floor(g[k] * caoMul + 0.5);
  return g;
}
export function mijingStatus(x, now) {
  const d = dayState(x, now);
  const c = C(x);
  const run = c.mijing.run || null;
  const floor = mijingFloor(x);
  const perfect = num(c.mijing.perfect?.[floor]);
  return {
    used: num(d.mj), max: MIJING_PER_DAY + catchupInfo(x, now).extraMijing, left: d.locked ? 0 : MIJING_PER_DAY + catchupInfo(x, now).extraMijing - num(d.mj), run, floor, name: MIJING_FLOORS[floor],
    affixes: mijingAffixes(now), perfect, canSweep: perfect >= MIJING_SWEEP_NEED, sweepGain: gainPreview(mijingSweepGain(), x.realm),
  };
}
function scaleGain(gain, realm, mul = 1) {
  const out = {};
  for (const [k, v] of Object.entries(gain || {})) {
    const base = k === 'xianjing' ? v * (1 + 0.12 * realm) : v;
    out[k] = mul === 1 ? Math.round(base) : Math.floor(base * mul + 0.5);
  }
  return out;
}
/** 界面预览：这一步能拿到什么（材料换成具体那一阶、仙晶按境界放大）。 */
export function gainPreview(gain, realm, mul = 1) { return resolveCost(scaleGain(gain, realm, mul), tierOfRealm(realm)); }
export function safeHalf(gain) { return Object.fromEntries(Object.entries(gain).map(([k, v]) => [k, Math.floor(v / 2)])); }
function runMul(run) { return Math.pow(MIJING_DIVE_GAIN, num(run.depth)) * affixOf(run).gain * MIJING_GAIN_SCALE * (1 + num(run.wb)); }

/** 按这一重抽 n 个不重样的岔口：本重偏爱的事件多出，别重偏爱的少出。 */
function pickEvents(x, id, floor, n = MIJING_NODES, salt = '') {
  const pool = MIJING_EVENTS.map((e) => ({ id: e.id, w: !e.floors ? 1 : e.floors.includes(floor) ? 3 : 0.35 }));
  const out = [];
  for (let k = 0; k < n; k++) {
    const total = pool.reduce((a2, b2) => a2 + b2.w, 0);
    let r = rand01(`${x.seed}|mj|${id}|ev${salt}|${k}`) * total;
    let i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].w; if (r <= 0) break; }
    out.push(pool[i].id);
    pool.splice(i, 1);
  }
  return out;
}

export function mijingStart(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const c = C(x);
  if (c.mijing.run) return { ok: false, reason: '上一趟秘境还没走完' };
  const d = dayState(x, now);
  if (d.locked || num(d.mj) >= MIJING_PER_DAY + catchupInfo(x, now).extraMijing) return { ok: false, reason: '今天的秘境次数用完了' };
  d.mj = num(d.mj) + 1;
  const id = newJobId(x);
  const floor = mijingFloor(x);
  c.mijing.run = {
    id, floor, realm: x.realm, level: x.realm + 0.5, events: pickEvents(x, id, floor), step: 0, buff: 0, gains: {}, log: [],
    hp: 1, mp: 1, depth: 0, phase: 'walk', lost: false, aff: mijingAffixes(now).map((a) => a.id), wb: WB(x).mijing,
  };
  return { ok: true, run: c.mijing.run, name: MIJING_FLOORS[floor] };
}

export function mijingStep(run) {
  if (!run) return null;
  if (run.phase === 'after') return { after: true, boss: false, depth: num(run.depth), canDive: num(run.depth) < MIJING_DIVE_MAX };
  if (run.step < run.events.length) {
    const e = MIJING_EVENT_BY_ID[run.events?.[run.step]] || MIJING_EVENTS[0];
    return { boss: false, ...e };
  }
  const boss = MIJING_BOSSES[run.floor] || MIJING_BOSSES[0];
  const deep = num(run.depth) > 0 ? `（下潜第 ${run.depth} 层）` : '';
  return { boss: true, text: `${MIJING_FLOORS[run.floor]}深处${deep}，${boss.name}现身`, name: boss.name, law: boss.law };
}
export function mijingFoeSpec(x, run, mult, name = '秘境妖物', law = null) {
  const m = Math.max(0.3, mult) * affixOf(run).foe * (num(run.depth) > 0 ? 1.04 : 1);
  return levelSpec(run.level, { ramp: craftRamp(x), mult: Math.pow(m, 4 / 18), seed: `mj|${run.id}|${num(run.depth)}|${name}`, name, main: law });
}
export function mijingFoe(x, run, mult, name, law) { return buildFighterPower(mijingFoeSpec(x, run, mult, name, law)); }
function buildFighterPower(spec) { return buildFighter(spec).power; }
/** 秘境里我的面板：带着这趟的气血、法力和赐福。 */
export function mijingMeSpec(x, run, use = false) {
  const m = use ? fightExtra(x) : { pct: fightBuffPreview(x), gear: null };
  return { ...playerSpec(x, 'challenge', plus(m, run.buff)), hpPct: Math.max(0.01, num(run.hp, 1)), mpPct: num(run.mp, 1) };
}
function fightBuffPreview(x) { const b = fightBuffLeft(x); return b.fights ? b.pct : 0; }

function merge(into, add) { for (const [k, v] of Object.entries(add)) into[k] = (into[k] || 0) + v; }
function lawOf(x, opt) { return opt.law === '@main' ? (x.dao?.main || x.mainLaw || 'sword') : opt.law; }

/** 一个选项现在能不能选、选了大概会怎样（给界面和机器人看）。 */
export function optionPreview(x, run, opt) {
  const mul = runMul(run);
  const out = { kind: opt.kind, label: opt.label, gain: opt.gain ? runGain(x, run, opt.gain, mul) : {}, can: true };
  if (opt.kind === 'fight') {
    const fs = mijingFoeSpec(x, run, opt.mult, opt.foe);
    out.chance = duelChance(mijingMeSpec(x, run), fs, { rules: affixOf(run).rules });
    out.foe = opt.foe;
    out.power = buildFighterPower(fs);
    out.lose = runGain(x, run, opt.lose, mul);
  } else if (opt.kind === 'law') {
    const lid = lawOf(x, opt);
    const have = num(x.laws?.[lid]);
    out.pass = have >= opt.need;
    out.lawName = LAW_BY_ID[lid]?.name || lid;
    out.need = opt.need;
    out.have = have;
    out.buff = opt.buff || 0;
    out.fail = runGain(x, run, opt.fail, mul);
  } else if (opt.kind === 'pay') {
    out.cost = gainPreview(opt.cost, run.realm);
    out.can = canPay(x, out.cost);
  } else if (opt.kind === 'bless') {
    out.buff = opt.buff;
  } else if (opt.kind === 'heal') {
    const h = affixOf(run).heal;
    out.hp = Math.min(1 - num(run.hp, 1), opt.hp * h);
    out.mp = Math.min(1 - num(run.mp, 1), opt.mp * h);
  } else if (opt.kind === 'altar') {
    out.hp = opt.hp;
    out.can = num(run.hp, 1) > opt.hp + 0.05;
  }
  return out;
}

function runFightIn(x, run, fs, seedStr) {
  const opts = { rules: affixOf(run).rules };
  const chance = duelChance(mijingMeSpec(x, run), fs, opts);
  const me = mijingMeSpec(x, run, true);
  const du = duel(me, fs, seedStr, opts);
  const used = num(du.stats?.A?.pillsUsed);
  if (used) bagTake(x, 'humin', used);
  if (du.win) { run.hp = Math.max(0.01, du.stats.A.hp); run.mp = du.stats.A.mp; }
  return { du, chance, used };
}
/** 收手 / 打完：这趟的收获入账。 */
function finishRun(x, run, rate = 1, now = null) {
  const c = C(x);
  if (now != null) sijiAdd(x, 'mijing', now);
  const give = rate === 1 ? run.gains : Object.fromEntries(Object.entries(run.gains).map(([k, v]) => [k, Math.floor(v * rate)]));
  const got = addRes(x, give);
  c.mijing.run = null;
  return got;
}

/**
 * choice：
 * - 岔口：'a' / 'b'（旧的 'safe' / 'risk' 当 a / b），或 'leave' 见好就收；
 * - 秘境之主：'fight' / 'leave'；
 * - 打完首领：'dive' 带伤下潜 / 'leave' 收手。
 */
export function mijingChoose(x, choice0, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const c = C(x);
  const run = c.mijing.run;
  if (!run) return { ok: false, reason: '先进秘境' };
  if (run.hp == null) { run.hp = 1; run.mp = 1; run.depth = 0; run.phase = 'walk'; }
  const st = mijingStep(run);
  const seedStr = `${x.seed}|mj|${run.id}|${num(run.depth)}|${run.step}`;
  const mul = runMul(run);
  const pend = (gain) => {
    const g = runGain(x, run, gain, mul);
    merge(run.gains, g);
    return g;
  };
  // 收手
  if (choice0 === 'leave') {
    const total = { ...run.gains };
    const got = finishRun(x, run, 1, now);
    return { ok: true, done: true, left: true, got, total };
  }
  // 打完首领：下潜
  if (st.after) {
    if (choice0 !== 'dive') return { ok: false, reason: '选下潜或收手' };
    if (!st.canDive) return { ok: false, reason: '已经潜到最深了' };
    run.depth = num(run.depth) + 1;
    bountyTick(x, 'dive');
    run.level += MIJING_DIVE_LEVEL;
    run.events = pickEvents(x, run.id, run.floor, MIJING_DIVE_NODES, `d${run.depth}`);
    run.step = 0;
    run.phase = 'walk';
    return { ok: true, dive: run.depth, done: false };
  }
  let fight = null;
  let got = {};
  if (!st.boss) {
    const choice = choice0 === 'safe' ? 'a' : choice0 === 'risk' ? 'b' : choice0;
    const opt = st[choice];
    if (!opt) return { ok: false, reason: '没有这个选项' };
    let pass = null;
    if (opt.kind === 'take') got = pend(opt.gain);
    else if (opt.kind === 'fight') {
      const fs = mijingFoeSpec(x, run, opt.mult, opt.foe);
      const { du, chance, used } = runFightIn(x, run, fs, seedStr);
      fight = { foe: opt.foe, power: du.foe.power, me: du.me.power, win: du.win, chance, log: du.log, play: du.play, pills: used };
      got = pend(du.win ? opt.gain : (opt.lose || {}));
      if (du.win) bountyTick(x, 'mjWin');
      if (!du.win) { run.hp = MIJING_FLEE_HP; run.mp = Math.min(num(run.mp), 0.3); run.lost = true; }
    } else if (opt.kind === 'law') {
      pass = num(x.laws?.[lawOf(x, opt)]) >= opt.need;
      got = pend(pass ? opt.gain : (opt.fail || {}));
      if (pass && opt.buff) run.buff = num(run.buff) + opt.buff;
    } else if (opt.kind === 'pay') {
      const cost = gainPreview(opt.cost, run.realm);
      if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
      pay(x, cost);
      got = pend(opt.gain);
    } else if (opt.kind === 'bless') {
      run.buff = num(run.buff) + opt.buff;
    } else if (opt.kind === 'heal') {
      const h = affixOf(run).heal;
      run.hp = Math.min(1, num(run.hp) + opt.hp * h);
      run.mp = Math.min(1, num(run.mp) + opt.mp * h);
    } else if (opt.kind === 'altar') {
      if (num(run.hp) <= opt.hp + 0.05) return { ok: false, reason: '气血不够献祭' };
      run.hp -= opt.hp;
      got = pend(opt.gain || {});
    }
    run.log.push({ step: run.step, depth: num(run.depth), choice, kind: opt.kind, win: fight ? fight.win : pass });
    run.step += 1;
    // 走一步回一点气
    run.hp = Math.min(1, num(run.hp) + MIJING_STEP_REGEN.hp);
    run.mp = Math.min(1, num(run.mp) + MIJING_STEP_REGEN.mp);
    return { ok: true, got, fight, pass, kind: opt.kind, done: false, hp: run.hp, mp: run.mp };
  }
  // 秘境之主
  if (choice0 !== 'fight') return { ok: false, reason: '选斗法或收手' };
  const fs = mijingFoeSpec(x, run, MIJING_BOSS_MULT, st.name, st.law);
  const { du, chance, used } = runFightIn(x, run, fs, seedStr);
  const win = du.win;
  fight = { foe: st.name, power: du.foe.power, me: du.me.power, win, chance, log: du.log, play: du.play, pills: used };
  if (win) {
    got = pend(MIJING_BOSS_GAIN);
    bountyTick(x, 'mjWin'); bountyTick(x, 'boss');
    const rare = {};
    for (const [k, p] of Object.entries(MIJING_BOSS_RARE)) if (rand01(`${seedStr}|rare|${k}`) < p * Math.pow(MIJING_DIVE_GAIN, num(run.depth))) rare[k] = 1;
    merge(run.gains, rare); merge(got, rare);
    c.mijing.clears = num(c.mijing.clears) + 1;
    if (num(run.depth) === 0 && !run.lost) {
      c.mijing.perfect = c.mijing.perfect && typeof c.mijing.perfect === 'object' ? c.mijing.perfect : {};
      c.mijing.perfect[run.floor] = num(c.mijing.perfect[run.floor]) + 1;
    }
    c.mijing.deepest = Math.max(num(c.mijing.deepest), num(run.depth));
    if (num(run.depth) < MIJING_DIVE_MAX) { run.phase = 'after'; return { ok: true, got, fight, done: false, after: true, hp: run.hp }; }
    const total = { ...run.gains };
    return { ok: true, got: finishRun(x, run, 1, now), fight, done: true, total };
  }
  // 输给首领：没下潜就带走路上的收获；下潜了丢一半
  const rate = num(run.depth) > 0 ? MIJING_DIVE_LOSE : 1;
  const total = Object.fromEntries(Object.entries(run.gains).map(([k, v]) => [k, Math.floor(v * rate)]));
  return { ok: true, got: finishRun(x, run, rate, now), fight, done: true, total, lostHalf: rate < 1 };
}

/** 扫荡：同一重完美通关三次后，花一次秘境次数直接拿 85%。 */
export function mijingSweepGain() {
  const g = { ...MIJING_BOSS_GAIN };
  merge(g, { 'cao@': 4, 'jin@': 3, xingsha: 6, xianjing: 200, daoyun: 2 });
  return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, Math.max(1, Math.floor(v * MIJING_SWEEP_RATE * MIJING_GAIN_SCALE))]));
}
export function mijingSweep(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const st = mijingStatus(x, now);
  if (st.run) return { ok: false, reason: '先把这一趟走完' };
  if (!st.canSweep) return { ok: false, reason: `这一重完美通关 ${MIJING_SWEEP_NEED} 次才能扫荡` };
  if (st.left <= 0) return { ok: false, reason: '今天的秘境次数用完了' };
  const d = dayState(x, now);
  d.mj = num(d.mj) + 1;
  // 扫荡也是走一趟秘境：记本司司绩；秘境天门、百草园的长期加成照吃。
  // 周词缀不吃（妖潮的多收是拿更强的妖物换的，扫荡不打）；悬赏「寻踪」要打赢、打首领、下潜，扫荡不算。
  sijiAdd(x, 'mijing', now);
  const g = resolveCost(scaleGain(mijingSweepGain(), x.realm, 1 + WB(x).mijing), tierOfRealm(x.realm));
  const caoMul = 1 + WB(x).cao;
  if (caoMul > 1) for (const k of Object.keys(g)) if (k.startsWith('cao')) g[k] = Math.floor(g[k] * caoMul + 0.5);
  return { ok: true, got: addRes(x, g, x.realm) };
}

// ---------- 镇魔天塔 ----------
// 主塔 500 层：每 5 层镇守魔将出一道机制谜题、带法则压制；每 50 层大首领前挑一张压魔令。
// 十道分塔各 50 层，只能用那道当主修。输了不耗东西；每天 20 次免费演武试打。
function mechOf(key) { return TOWER_MECHS[hash(`mech|${key}`) % TOWER_MECHS.length]; }
/** 这一层的大首领能挑哪三张压魔令。 */
export function yamoChoices(f) {
  const pool = TOWER_YAMO.slice();
  const out = [];
  for (let k = 0; k < 3; k++) out.push(pool.splice(hash(`yamo|${f}|${k}`) % pool.length, 1)[0]);
  return out;
}
export function towerFoe(x, f, yamoId = null) {
  const boss = f % 5 === 0;
  const big = f % 50 === 0;
  const h = hash(`tower|${f}`);
  const name = `${big ? '镇狱' : boss ? '镇守' : ''}${TOWER_DEMONS[h % TOWER_DEMONS.length]}`;
  const law = LAWS[(h >>> 7) % LAWS.length].id;
  // 镇守魔将带法则压制：考的是法则广度，不是只修一道
  const seal = boss ? LAWS[(h >>> 13) % LAWS.length].id : null;
  const mech = boss ? mechOf(`t${f}`) : null;
  const ym = big && yamoId ? TOWER_YAMO.find((q) => q.id === yamoId) : null;
  // 有机制的镇守魔将不再额外加强（机制本身就是难度）；大首领强一成半
  const base = levelSpec(towerLevel(f), { ramp: craftRamp(x), mult: Math.pow(big ? TOWER_BOSS_MULT : 1, 4 / 18), seed: `tower|${f}`, name, main: law });
  const spec = { ...base, ...(mech && !ym?.mechOff ? { mech: mech.mech || null, adj: { ...(mech.adj || {}) } } : {}) };
  if (ym) { spec.adj = { ...(spec.adj || {}) }; for (const [k, v] of Object.entries(ym.foe)) spec.adj[k] = num(spec.adj[k]) + v; }
  return {
    floor: f, boss, big, name, law, seal, spec, power: buildFighterPower(spec), tier: tierOfRealm(Math.min(9, Math.floor(towerLevel(f)))),
    mech: mech ? { id: mech.id, name: mech.name, desc: mech.desc, hint: mech.hint, off: Boolean(ym?.mechOff) } : null,
    yamo: big ? { choices: yamoChoices(f), picked: ym ? ym.id : null } : null,
  };
}
/** 压制和克制合在一起，打这一层时战力加减多少。 */
export function towerMod(x, foe) {
  // 克制由斗法引擎的双环处理；这里只算法则压制
  let m = 0;
  if (foe.seal) m += Math.max(-0.2, Math.min(0.08, TOWER_SEAL_STEP * (num(x.laws?.[foe.seal]) - LAW_FULL)));
  return m;
}
function towerMeSpec(x, foe, use = false) {
  const extra = use ? fightExtra(x) : { pct: fightBuffPreview(x), gear: null };
  const s = playerSpec(x, 'challenge', plus(extra, towerMod(x, foe) + WB(x).tower));
  const ym = foe.yamo?.picked ? TOWER_YAMO.find((q) => q.id === foe.yamo.picked) : null;
  return ym ? { ...s, adj: { ...ym.me } } : s;
}
function pickedYamo(x, f) { const y = C(x).tower.yamo; return y && y.f === f ? y.id : null; }
/** 大首领前挑压魔令（挑了就记着，换一张也行）。 */
export function towerPickYamo(x, id) {
  const f = C(x).tower.best + 1;
  if (f % 50 !== 0) return { ok: false, reason: '只有每五十层的大首领前能挑压魔令' };
  if (id && !yamoChoices(f).some((q) => q.id === id)) return { ok: false, reason: '这一层没有这张令' };
  C(x).tower.yamo = id ? { f, id } : null;
  return { ok: true };
}
export function towerStatus(x, now) {
  const d = dayState(x, now);
  const best = C(x).tower.best;
  const next = best >= TOWER_FLOORS ? null : towerFoe(x, best + 1, pickedYamo(x, best + 1));
  return {
    best, next,
    chance: next ? duelChance(towerMeSpec(x, next), next.spec) : 0,
    mod: next ? towerMod(x, next) : 0,
    losses: num(d.twLoss), climbs: num(d.twClimb),
    canFight: !d.locked && next && num(d.twLoss) < TOWER_LOSSES_PER_DAY && num(d.twClimb) < TOWER_CLIMB_PER_DAY,
    swept: Boolean(d.twSweep) || d.locked,
    sweep: towerSweepGain(best),
    practiceLeft: d.locked ? 0 : TOWER_PRACTICE_PER_DAY - num(d.twPrac),
  };
}
export function towerFirstGain(f) {
  const boss = f % 5 === 0;
  return { 'jin@': boss ? 2 : 1, xianjing: 10 + f, ...(boss ? { qihun: 1 + Math.floor(f / 90) } : {}), ...(f % 10 === 0 ? { qitu: 1 } : {}), ...(f % 25 === 0 ? { danfang: 2 } : {}) };
}
export function towerSweepGain(best) {
  if (best < 1) return {};
  return { 'jin@': Math.min(3, 1 + Math.floor(best / 40)), xianjing: 2 * best, xingsha: 2 + Math.floor(best / 30), ...(best >= 30 ? { qihun: 1 } : {}) };
}

export function towerFight(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const st = towerStatus(x, now);
  if (!st.next) return { ok: false, reason: '镇魔天塔已经登顶' };
  if (!st.canFight) return { ok: false, reason: dayState(x, now).locked ? '手机日期不对' : st.losses >= TOWER_LOSSES_PER_DAY ? '今天输了三次，明天再来' : '今天爬得够多了，明天再来' };
  const d = dayState(x, now);
  const foe = st.next;
  const me = towerMeSpec(x, foe, true);
  const seedStr = `${x.seed}|tw|${d.date}|${num(d.twClimb)}|${num(d.twLoss)}|${foe.floor}`;
  const chance = st.chance;
  const du = duel(me, foe.spec, seedStr);
  const win = du.win;
  const p = du.me.power;
  let got = {};
  if (win) {
    const c = C(x);
    c.tower.best = foe.floor;
    if (foe.big) { c.tower.pow[foe.floor] = p; c.tower.yamo = null; }
    d.twClimb = num(d.twClimb) + 1;
    sijiAdd(x, 'tower', now); bountyTick(x, 'tower');
    got = addRes(x, towerFirstGain(foe.floor), Math.min(9, Math.floor(towerLevel(foe.floor))));
  } else {
    d.twLoss = num(d.twLoss) + 1;
  }
  return { ok: true, win, floor: foe.floor, foe, chance, me: p, got, log: du.log, play: du.play };
}

/** 免费演武：打下一层（或某道分塔下一层）试试，不计输赢、不给东西。 */
export function towerPractice(x, now, lawId = null) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const d = dayState(x, now);
  if (d.locked || num(d.twPrac) >= TOWER_PRACTICE_PER_DAY) return { ok: false, reason: '今天的演武次数用完了' };
  let me, foe;
  if (lawId) {
    if (!LAW_BY_ID[lawId]) return { ok: false, reason: '没有这道法则' };
    if (x.realm < BRANCH_MIN_REALM) return { ok: false, reason: `${XIAN_REALMS[BRANCH_MIN_REALM].name}境才开十道分塔` };
    const f = num(C(x).tower.br[lawId]) + 1;
    if (f > BRANCH_FLOORS) return { ok: false, reason: '这道分塔已经登顶' };
    foe = branchFoe(x, lawId, f); me = branchMeSpec(x, lawId);
  } else {
    const st = towerStatus(x, now);
    foe = st.next || towerFoe(x, TOWER_FLOORS); // 登顶了就重打塔顶
    me = towerMeSpec(x, foe);
  }
  d.twPrac = num(d.twPrac) + 1;
  sijiAdd(x, 'practice', now);
  const du = duel(me, foe.spec, `${x.seed}|prac|${d.date}|${d.twPrac}`);
  return { ok: true, win: du.win, foe, log: du.log, play: du.play, stats: du.stats, left: TOWER_PRACTICE_PER_DAY - d.twPrac };
}

/** 每天一次：按最高层领镇魔所得。 */
export function towerSweep(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const d = dayState(x, now);
  if (d.locked || d.twSweep) return { ok: false, reason: '今天的镇魔所得已经领过了' };
  const best = C(x).tower.best;
  if (best < 1) return { ok: false, reason: '先爬过第一层' };
  d.twSweep = true;
  sijiAdd(x, 'tower', now);
  return { ok: true, got: addRes(x, towerSweepGain(best), Math.min(9, Math.floor(towerLevel(best)))) };
}

// ---------- 十道分塔 ----------
export function branchMeSpec(x, lawId) {
  const s = playerSpec(x, 'challenge');
  return { ...s, main: lawId, subs: s.subs.filter((q) => q !== lawId), order: [] };
}
export function branchFoe(x, lawId, f) {
  const boss = f % 10 === 0;
  const h = hash(`br|${lawId}|${f}`);
  const name = `${LAW_BY_ID[lawId].name}${boss ? '道魔' : '心魔'}`;
  const main = LAWS[(h >>> 5) % LAWS.length].id;
  const mech = boss ? mechOf(`b${lawId}${f}`) : null;
  const base = levelSpec(branchLevel(f), { ramp: craftRamp(x), seed: `br|${lawId}|${f}`, name, main });
  const spec = mech ? { ...base, mech: mech.mech || null, adj: { ...(mech.adj || {}) } } : base;
  return { floor: f, boss, name, law: main, spec, power: buildFighterPower(spec), mech: mech ? { id: mech.id, name: mech.name, desc: mech.desc, hint: mech.hint } : null };
}
export function branchFirstGain(f) {
  return { daoyun: 3 + Math.floor(f / 5), ...(f % 10 === 0 ? { qihun: 2 } : {}) };
}
export function branchStatus(x, now) {
  const d = dayState(x, now);
  const open = x.realm >= BRANCH_MIN_REALM;
  return {
    open, losses: num(d.brLoss), climbs: num(d.brClimb),
    canFight: open && !d.locked && num(d.brLoss) < BRANCH_LOSSES_PER_DAY && num(d.brClimb) < BRANCH_CLIMB_PER_DAY,
    list: LAWS.map((l) => {
      const best = num(C(x).tower.br[l.id]);
      const next = open && best < BRANCH_FLOORS ? branchFoe(x, l.id, best + 1) : null;
      return { id: l.id, name: l.name, best, next, level: num(x.laws?.[l.id]) };
    }),
  };
}
export function branchChance(x, lawId) {
  const f = num(C(x).tower.br[lawId]) + 1;
  if (f > BRANCH_FLOORS) return 0;
  return duelChance(branchMeSpec(x, lawId), branchFoe(x, lawId, f).spec);
}
export function branchFight(x, lawId, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  if (!LAW_BY_ID[lawId]) return { ok: false, reason: '没有这道法则' };
  const st = branchStatus(x, now);
  if (!st.open) return { ok: false, reason: `${XIAN_REALMS[BRANCH_MIN_REALM].name}境才开十道分塔` };
  if (!st.canFight) return { ok: false, reason: '今天的分塔次数用完了' };
  const c = C(x);
  const f = num(c.tower.br[lawId]) + 1;
  if (f > BRANCH_FLOORS) return { ok: false, reason: '这道分塔已经登顶' };
  const d = dayState(x, now);
  const foe = branchFoe(x, lawId, f);
  const du = duel(branchMeSpec(x, lawId), foe.spec, `${x.seed}|br|${d.date}|${lawId}|${f}|${num(d.brLoss)}`);
  let got = {};
  let law = null;
  if (du.win) {
    c.tower.br[lawId] = f;
    d.brClimb = num(d.brClimb) + 1;
    got = addRes(x, branchFirstGain(f));
    law = addLawExp(x, 120 + 4 * f, lawId);
  } else d.brLoss = num(d.brLoss) + 1;
  return { ok: true, win: du.win, floor: f, foe, got, law: law?.gained || 0, lawUps: law?.ups || [], log: du.log, play: du.play };
}

// ---------- 上古法则秘考 ----------
/** 今天开考的两道法则（按日期，人人一样）。 */
export function examLaws(now) {
  // 按北京时间的日期（键沿用旧格式：月份从 0 起，老存档、旧测试里同一天考的还是同两道）
  const [yy, mm, dd] = cnDateKey(num(now)).split('-').map(Number);
  const key = `${yy}-${mm - 1}-${dd}`;
  const ids = LAWS.map((l) => l.id);
  const i = hash(`exam|${key}`) % ids.length;
  let j = hash(`exam2|${key}`) % (ids.length - 1);
  if (j >= i) j += 1;
  return [ids[i], ids[j]];
}
/** 秘考：以这一道法则为主修应考，对手是同境界、同一道主修的古碑灵（同道内战，比的是这道法则的重数和辅修）。 */
export function examSpec(x, lawId) {
  const s = playerSpec(x, 'trial');
  return { ...s, main: lawId, subs: s.subs.filter((q) => q !== lawId), order: [] };
}
export function examFoeSpec(x, lawId) {
  return levelSpec(x.realm + x.layer / 4 + 0.25, { ramp: craftRamp(x), seed: `exam|${lawId}|${x.realm}`, name: `${LAW_BY_ID[lawId].name}古碑灵`, main: lawId });
}
export function examPower(x, lawId) { return buildFighterPower(examSpec(x, lawId)); }
export function examFoe(x, lawId = 'sword') { return buildFighterPower(examFoeSpec(x, lawId)); }
export function examStatus(x, now) {
  const d = dayState(x, now);
  const laws = examLaws(now);
  return {
    open: x.realm >= EXAM_MIN_REALM,
    list: laws.map((id) => ({
      id, name: LAW_BY_ID[id].name, level: num(x.laws?.[id]), done: d.locked || num(d[`ex_${id}`]) >= EXAM_PER_LAW,
      power: examPower(x, id), foe: examFoe(x, id), chance: duelChance(examSpec(x, id), examFoeSpec(x, id)), maxed: num(x.laws?.[id]) >= LAW_HE,
    })),
  };
}
export function examTake(x, lawId, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  if (x.realm < EXAM_MIN_REALM) return { ok: false, reason: `${XIAN_REALMS[EXAM_MIN_REALM].name}境才开法则秘考` };
  const st = examStatus(x, now);
  const it = st.list.find((q) => q.id === lawId);
  if (!it) return { ok: false, reason: '今天不考这道法则' };
  if (it.done) return { ok: false, reason: `今天的${it.name}秘考考过了` };
  const d = dayState(x, now);
  d[`ex_${lawId}`] = num(d[`ex_${lawId}`]) + 1;
  const seedStr = `${x.seed}|ex|${d.date}|${lawId}`;
  const du = duel(examSpec(x, lawId), examFoeSpec(x, lawId), seedStr);
  const win = du.win;
  sijiAdd(x, 'exam', now);
  const r = win ? EXAM_WIN : EXAM_LOSE;
  const law = addLawExp(x, r.law, lawId);
  const got = addRes(x, { daoyun: r.daoyun });
  const foeName = `${it.name}古碑灵`;
  return { ok: true, win, law: law.gained, lawUps: law.ups, got, name: it.name, foe: { name: foeName, power: it.foe }, log: du.log, play: du.play };
}


// ---------- 瓶颈秘考（文考 + 武考） ----------
function EX(x) { const c = C(x); if (!c.exam || typeof c.exam !== 'object') c.exam = {}; for (const k of ['wen', 'wu', 'cdWen', 'cdWu', 'tries', 'wuTries']) if (!c.exam[k] || typeof c.exam[k] !== 'object') c.exam[k] = {}; return c.exam; }
const RING_IDS = Object.keys(RING_COUNTER);
const nm = (id) => LAW_BY_ID[id]?.name || id;
function shuffleOpts(seed, right, wrong) {
  const opts = [right, ...wrong.slice(0, 3)];
  for (let i = opts.length - 1; i > 0; i--) { const j = hash(`${seed}|sh|${i}`) % (i + 1); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return { opts, ans: opts.indexOf(right) };
}
function pickN(seed, list, n, not = []) {
  const pool = list.filter((q) => !not.includes(q));
  const out = [];
  for (let k = 0; k < n && pool.length; k++) out.push(pool.splice(hash(`${seed}|pk|${k}`) % pool.length, 1)[0]);
  return out;
}
/** 出一道题：题型按种子挑，答案都从游戏数据里算，保证对。 */
function makeQuestion(seed, lawId) {
  const kind = hash(`${seed}|kind`) % 6;
  const ringLaw = RING_IDS.includes(lawId) ? lawId : RING_IDS[hash(`${seed}|rl`) % RING_IDS.length];
  if (kind === 0) {
    const foe = ringLaw;
    const right = RING_IDS.find((k) => RING_COUNTER[k] === foe);
    return { q: `对手主修${nm(foe)}，你主修哪一道能克它？`, ...shuffleOpts(seed, nm(right), pickN(seed, RING_IDS, 3, [right, foe]).map(nm)) };
  }
  if (kind === 1) {
    const right = RING_COUNTER[ringLaw];
    return { q: `主修${nm(ringLaw)}，克的是哪一道？`, ...shuffleOpts(seed, nm(right), pickN(seed, RING_IDS, 3, [right, ringLaw]).map(nm)) };
  }
  if (kind === 2) {
    const breakers = SKILLS.filter((s) => s.kind === 'active' && /vsShield|pierceShield/.test(String(s.use)));
    const others = SKILLS.filter((s) => s.kind === 'active' && !/vsShield|pierceShield|shieldUp|heal\(/.test(String(s.use)));
    const right = breakers[hash(`${seed}|br`) % breakers.length];
    return { q: '对手开场就有一面厚盾，下面哪门神通破盾最狠？', ...shuffleOpts(seed, right.name, pickN(seed, others, 3).map((s) => s.name)) };
  }
  if (kind === 3) {
    const lid = LAW_FX[lawId]?.domain ? lawId : 'sword';
    const right = LAW_FX[lid].domain;
    const wrong = pickN(seed, Object.keys(LAW_FX).filter((k) => LAW_FX[k].domain), 3, [lid]).map((k) => LAW_FX[k].domain);
    return { q: `${nm(lid)}合道之后的领域叫什么？`, ...shuffleOpts(seed, right, wrong) };
  }
  if (kind === 4) {
    const asks = [['taxu', '想开场抢先出手'], ['jingxin', '怕一上来就被定住'], ['poyue', '想第一门神通打得最狠'], ['xuanjia', '怕被打到半血以下扛不住'], ['gongming', '打持久战越打越疼']];
    const [id, text] = asks[hash(`${seed}|sp`) % asks.length];
    const all = Object.values(SPIRIT_SKILLS);
    const right = all.find((s) => s.id === id).name;
    return { q: `${text}，该带哪门器灵技？`, ...shuffleOpts(seed, right, all.filter((s) => s.id !== id).map((s) => s.name)) };
  }
  const m = TOWER_MECHS[hash(`${seed}|mc`) % TOWER_MECHS.length];
  return { q: `镇守魔将「${m.name}」（${m.desc}），怎么对付最好？`, ...shuffleOpts(seed, m.hint, pickN(seed, TOWER_MECHS, 3, [m]).map((q) => q.hint)) };
}
/** 一套文考题：同一套里题目不重样（题干一样的换个种子重出）；出题、判卷、给答案都用这一个。 */
function quizSet(x, lawId, t, n) {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < GATE_QUESTIONS; i++) {
    let q = null;
    for (let k = 0; k < 30; k++) {
      q = makeQuestion(`${x.seed}|gq|${lawId}|${t}|${n}|${i}${k ? `|r${k}` : ''}`, lawId);
      if (!seen.has(q.q)) break;
    }
    seen.add(q.q);
    out.push(q);
  }
  return out;
}
/** 这道法则现在卡在哪一重的瓶颈（没卡返回 0）。 */
export function gateTarget(x, lawId) {
  const lv = num(x.laws?.[lawId]);
  const t = lv + 1;
  if (!GATE_LEVELS.includes(t)) return 0;
  return num(x.lawGate?.[lawId], 4) >= t ? 0 : t;
}
export function gateStatusOf(x, lawId, now) {
  const e = EX(x);
  const t = gateTarget(x, lawId);
  return {
    law: lawId, name: nm(lawId), target: t, stage: t ? XIAN_LAW_STAGES_SAFE(t) : '',
    wen: t ? num(e.wen[lawId]) >= t : true, wu: t ? num(e.wu[lawId]) >= t : true,
    wenCd: Math.max(0, num(e.cdWen[lawId]) - num(now)), wuCd: Math.max(0, num(e.cdWu[lawId]) - num(now)),
    wuRules: t ? gateWuRules(x, lawId) : [],
    blocked: lawBlocked(x, lawId),
  };
}
function XIAN_LAW_STAGES_SAFE(t) { return ['', '', '', '', '', '圆满', '入道', '合道'][t] || ''; }
/** 文考题目（同一次尝试题目不变；答案不随题目给出）。 */
export function gateQuiz(x, lawId, now) {
  const t = gateTarget(x, lawId);
  if (!t) return { ok: false, reason: '这道法则眼下没有瓶颈' };
  const e = EX(x);
  if (num(e.wen[lawId]) >= t) return { ok: false, reason: '文考已经过了' };
  if (num(e.cdWen[lawId]) > num(now)) return { ok: false, reason: '文考还在冷却' };
  const n = num(e.tries[lawId]);
  const qs = quizSet(x, lawId, t, n).map((q) => ({ q: q.q, opts: q.opts }));
  return { ok: true, target: t, questions: qs };
}
export function gateAnswer(x, lawId, answers, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const quiz = gateQuiz(x, lawId, now);
  if (!quiz.ok) return quiz;
  const e = EX(x);
  const t = quiz.target;
  const n = num(e.tries[lawId]);
  let right = 0;
  const keys = [];
  quizSet(x, lawId, t, n).forEach((q, i) => {
    keys.push(q.ans);
    if (Number(answers?.[i]) === q.ans) right++;
  });
  e.tries[lawId] = n + 1;
  // 瑶池司务是「参加一次法则秘考」：答错也算参加（答错有 12 小时冷却，刷不了）
  sijiAdd(x, 'exam', now);
  const pass = GATE_QUESTIONS - right < 2;
  if (pass) e.wen[lawId] = t; else e.cdWen[lawId] = num(now) + GATE_WEN_CD_H * HOUR;
  const done = finishGate(x, lawId, t);
  return { ok: true, pass, right, total: GATE_QUESTIONS, keys, ...done };
}
/** 给机器人和测试用：这套题的标准答案。 */
export function gateKey(x, lawId) {
  const t = gateTarget(x, lawId);
  const n = num(EX(x).tries[lawId]);
  return quizSet(x, lawId, t, n).map((q) => q.ans);
}
function gateWuSpecs(x, lawId, t, ruleId) {
  const R = GATE_WU[ruleId] || GATE_WU.hp;
  const rule = { id: R.id, name: R.name, text: R.text(t), maxRounds: R.maxRounds?.[t], breaks: R.breaks?.[t], hp: R.hp?.[t], mech: R.mech };
  const me = examSpec(x, lawId);
  const foe0 = levelSpec(x.realm + x.layer / 4, { ramp: craftRamp(x), mult: Math.pow(GATE_FOE_MULT[t] || 1, 4 / 18), seed: `gate|${lawId}|${t}`, name: `${nm(lawId)}守关古碑灵`, main: lawId });
  // 守关古碑灵是你的镜像：同样的法则重数和辅修，法宝丹药按同境界普通仙家
  const mirror = { ...foe0, laws: { ...(x.laws || {}) }, main: lawId, subs: me.subs.slice(), order: [] };
  const foe = rule.mech ? { ...mirror, mech: rule.mech } : mirror;
  return { me, foe, rule };
}
function wuPassed(du, rule) {
  if (!du.win) return false;
  if (rule.maxRounds && du.reason === 'time') return false;
  if (rule.breaks && num(du.stats?.A?.breaks) < rule.breaks) return false;
  if (rule.hp && num(du.stats?.A?.hp) < rule.hp) return false;
  return true;
}
/** 三种武考条件（给界面挑）。 */
export function gateWuRules(x, lawId) {
  const t = gateTarget(x, lawId) || 5;
  return Object.keys(GATE_WU).map((id) => { const { rule } = gateWuSpecs(x, lawId, t, id); return { id, name: rule.name, text: rule.text }; });
}
/** 估武考过关率（显示、机器人用）。 */
export function gateWuChance(x, lawId, ruleId = 'hp') {
  const t = gateTarget(x, lawId);
  if (!t) return 1;
  const { me, foe, rule } = gateWuSpecs(x, lawId, t, ruleId);
  let ok = 0;
  for (let i = 0; i < 8; i++) if (wuPassed(runGateFight(me, foe, rule, `est|${i}`), rule)) ok++;
  return (ok + 0.5) / 9;
}
function runGateFight(me, foe, rule, seed) {
  const fa = buildFighter(me); const fb = buildFighter(foe);
  return fightRaw(fa, fb, seed, { maxRounds: rule.maxRounds || 20, keepLog: true });
}
export function gateWu(x, lawId, now, ruleId = 'hp') {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  if (!GATE_WU[ruleId]) return { ok: false, reason: '没有这种考法' };
  const t = gateTarget(x, lawId);
  if (!t) return { ok: false, reason: '这道法则眼下没有瓶颈' };
  const e = EX(x);
  if (num(e.wu[lawId]) >= t) return { ok: false, reason: '武考已经过了' };
  if (num(e.cdWu[lawId]) > num(now)) return { ok: false, reason: '武考还在冷却' };
  const { me, foe, rule } = gateWuSpecs(x, lawId, t, ruleId);
  // 种子按「第几次武考」定，不按时间：读档重来结果一样，不能靠反复读档刷过关
  const n = num(e.wuTries[lawId]);
  e.wuTries[lawId] = n + 1;
  const du = runGateFight(me, foe, rule, `${x.seed}|gw|${lawId}|${t}|${ruleId}|${n}`);
  const pass = wuPassed(du, rule);
  if (pass) e.wu[lawId] = t; else e.cdWu[lawId] = num(now) + GATE_WU_CD_H * HOUR;
  const done = finishGate(x, lawId, t);
  const fa = buildFighter(me);
  const fb = buildFighter(foe);
  const log = du.log.filter((l) => l.who).map((l) => ({ text: l.text, a: Math.max(0, Math.round((l.a / fa.maxHp) * 100)), b: Math.max(0, Math.round((l.b / fb.maxHp) * 100)), r: l.r }));
  return { ok: true, pass, win: du.win, rule: rule.text, rounds: du.rounds, stats: du.stats.A, foeStats: du.stats.B, log, play: du.play, ...done };
}
function finishGate(x, lawId, t) {
  const e = EX(x);
  if (num(e.wen[lawId]) >= t && num(e.wu[lawId]) >= t) {
    const r = openLawGate(x, lawId, t);
    return { opened: true, ups: r.ups };
  }
  return { opened: false, ups: [] };
}

export const LAW_COUNTER_FOR_TEST = LAW_COUNTER;
export { RECIPES, GEAR_SLOTS, GEAR_GRADES, GEAR_QUALITIES, PILL_GRADES, RES, TIER_NAMES };

/**
 * 界面用（只读，不改存档）：武考这一场的逐手回放。
 * gateWu 只返回文字战报、不带 play，界面弹回放要用这个。必须在 gateWu 之前、用同一个 now 和考法调用
 * （过关后瓶颈会变，之后再算就不是同一场了），算出来和 gateWu 那一场一模一样。没有瓶颈返回 null。
 */
export function gateWuReplay(x, lawId, now, ruleId = 'hp') {
  const t = gateTarget(x, lawId);
  if (!t || !GATE_WU[ruleId]) return null;
  const { me, foe, rule } = gateWuSpecs(x, lawId, t, ruleId);
  return runGateFight(me, foe, rule, `${x.seed}|gw|${lawId}|${t}|${num(now)}`).play || null;
}
