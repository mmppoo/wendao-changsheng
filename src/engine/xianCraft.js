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
  playerSpec, levelSpec, duel, duelChance,
} from './xian.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import { buildFighter } from './xianFight.js';
import {
  RES, RECIPES, RECIPE_BY_ID, PILL_GRADES, furnaceSlots, PITY_STEP, BASE_RECIPES, FIRES, toxCap, TOX_DECAY_PER_DAY, MASTERY_STEP, GEAR_SLOTS, GEAR_SLOT_BY_ID, GEAR_GRADES,
  GEAR_QUALITIES, FORGE_PITY, refineCap, refineCost, refineRate, tierOfRealm, TIER_NAMES,
  MIJING_PER_DAY, MIJING_FLOORS, MIJING_EVENTS, MIJING_EVENT_BY_ID, MIJING_BOSSES, MIJING_BOSS_MULT, MIJING_BOSS_GAIN,
  TOWER_SEAL_STEP, LAW_COUNTER, COUNTER_PCT, EXAM_PER_LAW, EXAM_LAW_STEP, EXAM_WIN, EXAM_LOSE, EXAM_MIN_REALM,
  SPIRIT_MIN_GRADE, SPIRIT_MAX, spiritCost, FURNACE_MAX, FURNACE_NAMES, furnaceCost, FURNACE_RATE_STEP, FURNACE_TIME_STEP,
  LINGYIN, AFFIXES, AFFIX_IDS, affixCount, affixValue, rerollCost, REFINE_SAFE_FROM, DAOPU_MAX, SPIRIT_SKILLS,
  TOWER_FLOORS, TOWER_LOSSES_PER_DAY, TOWER_CLIMB_PER_DAY, towerLevel, TOWER_BOSS_MULT, TOWER_DEMONS,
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
function weekKey(now) {
  const d = new Date(num(now));
  const day0 = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY;
  return String(Math.floor((day0 + 3) / 7));
}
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
  return { bought: num(d.starBuy), left: d.locked ? 0 : STAR_BUY_MAX - num(d.starBuy), price: STAR_PRICE };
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
export function pillRate(x, r) { return Math.min(0.98, r.rate + num(C(x).pity[r.id]) + lawBoostPill(x) + FURNACE_RATE_STEP * (furnaceLevel(x) - 1) + masteryBonus(x, r.id)); }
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
  if (j.kind === 'pill') return collectPill(x, j);
  return collectGear(x, j);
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
export function forgeRate(x, g) { return num(C(x).pity.forge) >= FORGE_PITY ? 1 : Math.min(0.98, GEAR_GRADES[g].rate + 0.06 * num(C(x).pity.forge)); }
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
  if (keepNew) c.gear[j.slot] = fresh;
  return { ok: true, success: true, kept: keepNew, name: `${GEAR_QUALITIES[j.q].name}·${gr.name}`, slot: GEAR_SLOT_BY_ID[j.slot].name, refund, refundName };
}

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
  x.daopu[idx] = { ...(x.dao || {}) };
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
export function mijingFloor(x) { return Math.min(MIJING_FLOORS.length - 1, x.realm); }
export function mijingStatus(x, now) {
  const d = dayState(x, now);
  const run = C(x).mijing.run || null;
  return { used: num(d.mj), max: MIJING_PER_DAY, left: d.locked ? 0 : MIJING_PER_DAY - num(d.mj), run, floor: mijingFloor(x), name: MIJING_FLOORS[mijingFloor(x)] };
}
function scaleGain(gain, realm) {
  const out = {};
  for (const [k, v] of Object.entries(gain)) out[k] = k === 'xianjing' ? Math.round(v * (1 + 0.12 * realm)) : v;
  return out;
}
/** 界面预览：这一步能拿到什么（材料换成具体那一阶、仙晶按境界放大）。 */
export function gainPreview(gain, realm) { return resolveCost(scaleGain(gain, realm), tierOfRealm(realm)); }
export function safeHalf(gain) { return Object.fromEntries(Object.entries(gain).map(([k, v]) => [k, Math.floor(v / 2)])); }

/** 按这一重抽 4 个不重样的岔口：本重偏爱的事件多出，别重偏爱的少出。 */
function pickEvents(x, id, floor) {
  const pool = MIJING_EVENTS.map((e) => ({ id: e.id, w: !e.floors ? 1 : e.floors.includes(floor) ? 3 : 0.35 }));
  const out = [];
  for (let k = 0; k < 4; k++) {
    const total = pool.reduce((a2, b2) => a2 + b2.w, 0);
    let r = rand01(`${x.seed}|mj|${id}|ev|${k}`) * total;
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
  if (d.locked || num(d.mj) >= MIJING_PER_DAY) return { ok: false, reason: '今天的秘境次数用完了' };
  d.mj = num(d.mj) + 1;
  const id = newJobId(x);
  const floor = mijingFloor(x);
  c.mijing.run = { id, floor, realm: x.realm, level: x.realm + 0.5, events: pickEvents(x, id, floor), step: 0, buff: 0, gains: {}, log: [] };
  return { ok: true, run: c.mijing.run, name: MIJING_FLOORS[floor] };
}

export function mijingStep(run) {
  if (!run) return null;
  if (run.step < 4) {
    const e = MIJING_EVENT_BY_ID[run.events?.[run.step]] || MIJING_EVENTS[0];
    return { boss: false, ...e };
  }
  const boss = MIJING_BOSSES[run.floor] || MIJING_BOSSES[0];
  return { boss: true, text: `${MIJING_FLOORS[run.floor]}深处，${boss.name}现身`, name: boss.name, law: boss.law };
}
export function mijingFoeSpec(x, run, mult, name = '秘境妖物', law = null) {
  return levelSpec(run.level, { ramp: craftRamp(x), mult: Math.pow(Math.max(0.3, mult), 4 / 18), seed: `mj|${run.id}|${name}`, name, main: law });
}
export function mijingFoe(x, run, mult, name, law) { return buildFighterPower(mijingFoeSpec(x, run, mult, name, law)); }
function buildFighterPower(spec) { return buildFighter(spec).power; }

function merge(into, add) { for (const [k, v] of Object.entries(add)) into[k] = (into[k] || 0) + v; }

/** 一个选项现在能不能选、选了大概会怎样（给界面和机器人看）。 */
export function optionPreview(x, run, opt) {
  const out = { kind: opt.kind, label: opt.label, gain: opt.gain ? gainPreview(opt.gain, run.realm) : {}, can: true };
  if (opt.kind === 'fight') {
    const me = playerSpec(x, 'challenge', (fightBuffLeft(x).fights ? fightBuffLeft(x).pct : 0) + num(run.buff));
    const fs = mijingFoeSpec(x, run, opt.mult, opt.foe);
    const foe = buildFighterPower(fs);
    out.chance = duelChance(me, fs);
    out.foe = opt.foe;
    out.power = foe;
    out.lose = gainPreview(opt.lose || {}, run.realm);
  } else if (opt.kind === 'law') {
    const have = num(x.laws?.[opt.law]);
    out.pass = have >= opt.need;
    out.lawName = LAW_BY_ID[opt.law]?.name || opt.law;
    out.need = opt.need;
    out.have = have;
    out.fail = gainPreview(opt.fail || {}, run.realm);
  } else if (opt.kind === 'pay') {
    out.cost = gainPreview(opt.cost, run.realm);
    out.can = canPay(x, out.cost);
  } else if (opt.kind === 'bless') {
    out.buff = opt.buff;
  }
  return out;
}

/** choice：'a' / 'b'（四个岔口；旧的 'safe' / 'risk' 当 a / b），'fight' / 'leave'（秘境之主）。 */
export function mijingChoose(x, choice0, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const c = C(x);
  const run = c.mijing.run;
  if (!run) return { ok: false, reason: '先进秘境' };
  const st = mijingStep(run);
  const seedStr = `${x.seed}|mj|${run.id}|${run.step}`;
  let fight = null;
  let got = {};
  if (!st.boss) {
    const choice = choice0 === 'safe' ? 'a' : choice0 === 'risk' ? 'b' : choice0;
    const opt = st[choice];
    if (!opt) return { ok: false, reason: '没有这个选项' };
    let pass = null;
    if (opt.kind === 'take') got = addRes(x, scaleGain(opt.gain, run.realm), run.realm);
    else if (opt.kind === 'fight') {
      const fs = mijingFoeSpec(x, run, opt.mult, opt.foe);
      const me = playerSpec(x, 'challenge', plus(fightExtra(x), run.buff));
      const chance = duelChance(me, fs);
      const du = duel(me, fs, seedStr);
      const win = du.win;
      fight = { foe: opt.foe, power: du.foe.power, me: du.me.power, win, chance, log: du.log };
      got = addRes(x, scaleGain(win ? opt.gain : (opt.lose || {}), run.realm), run.realm);
    } else if (opt.kind === 'law') {
      pass = num(x.laws?.[opt.law]) >= opt.need;
      got = addRes(x, scaleGain(pass ? opt.gain : (opt.fail || {}), run.realm), run.realm);
    } else if (opt.kind === 'pay') {
      const cost = gainPreview(opt.cost, run.realm);
      if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
      pay(x, cost);
      got = addRes(x, scaleGain(opt.gain, run.realm), run.realm);
    } else if (opt.kind === 'bless') {
      run.buff = num(run.buff) + opt.buff;
    }
    run.log.push({ step: run.step, choice, kind: opt.kind, win: fight ? fight.win : pass });
    run.step += 1;
    merge(run.gains, got);
    return { ok: true, got, fight, pass, kind: opt.kind, done: false };
  }
  let win = false;
  if (choice0 === 'fight') {
    const fs = mijingFoeSpec(x, run, MIJING_BOSS_MULT, st.name, st.law);
    const me = playerSpec(x, 'challenge', plus(fightExtra(x), run.buff));
    const chance = duelChance(me, fs);
    const du = duel(me, fs, seedStr);
    win = du.win;
    fight = { foe: st.name, power: du.foe.power, me: du.me.power, win, chance, log: du.log };
    if (win) got = addRes(x, scaleGain(MIJING_BOSS_GAIN, run.realm), run.realm);
  }
  merge(run.gains, got);
  const total = run.gains;
  c.mijing.run = null;
  c.mijing.clears = num(c.mijing.clears) + (win ? 1 : 0);
  return { ok: true, got, fight, done: true, total };
}

// ---------- 镇魔天塔 ----------
export function towerFoe(x, f) {
  const boss = f % 5 === 0;
  const h = hash(`tower|${f}`);
  const name = `${boss ? '镇守' : ''}${TOWER_DEMONS[h % TOWER_DEMONS.length]}`;
  const law = LAWS[(h >>> 7) % LAWS.length].id;
  // 镇守魔将带法则压制：考的是法则广度，不是只修一道
  const seal = boss ? LAWS[(h >>> 13) % LAWS.length].id : null;
  const spec = levelSpec(towerLevel(f), { ramp: craftRamp(x), mult: Math.pow(boss ? TOWER_BOSS_MULT : 1, 4 / 18), seed: `tower|${f}`, name, main: law });
  return { floor: f, boss, name, law, seal, spec, power: buildFighterPower(spec), tier: tierOfRealm(Math.min(9, Math.floor(towerLevel(f)))) };
}
/** 压制和克制合在一起，打这一层时战力加减多少。 */
export function towerMod(x, foe) {
  // 克制由斗法引擎的双环处理；这里只算法则压制
  let m = 0;
  if (foe.seal) m += Math.max(-0.2, Math.min(0.08, TOWER_SEAL_STEP * (num(x.laws?.[foe.seal]) - LAW_FULL)));
  return m;
}
export function towerStatus(x, now) {
  const d = dayState(x, now);
  const best = C(x).tower.best;
  const next = best >= TOWER_FLOORS ? null : towerFoe(x, best + 1);
  return {
    best, next,
    chance: next ? duelChance(playerSpec(x, 'challenge', (fightBuffLeft(x).fights ? fightBuffLeft(x).pct : 0) + towerMod(x, next)), next.spec) : 0,
    mod: next ? towerMod(x, next) : 0,
    losses: num(d.twLoss), climbs: num(d.twClimb),
    canFight: !d.locked && next && num(d.twLoss) < TOWER_LOSSES_PER_DAY && num(d.twClimb) < TOWER_CLIMB_PER_DAY,
    swept: Boolean(d.twSweep) || d.locked,
    sweep: towerSweepGain(best),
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
  if (!st.canFight) return { ok: false, reason: st.losses >= TOWER_LOSSES_PER_DAY ? '今天输了三次，明天再来' : '今天爬得够多了，明天再来' };
  const d = dayState(x, now);
  const foe = st.next;
  const me = playerSpec(x, 'challenge', plus(fightExtra(x), towerMod(x, foe)));
  const seedStr = `${x.seed}|tw|${d.date}|${num(d.twClimb)}|${num(d.twLoss)}|${foe.floor}`;
  const chance = duelChance(me, foe.spec);
  const du = duel(me, foe.spec, seedStr);
  const win = du.win;
  const p = du.me.power;
  let got = {};
  if (win) {
    C(x).tower.best = foe.floor;
    d.twClimb = num(d.twClimb) + 1;
    got = addRes(x, towerFirstGain(foe.floor), Math.min(9, Math.floor(towerLevel(foe.floor))));
  } else {
    d.twLoss = num(d.twLoss) + 1;
  }
  return { ok: true, win, floor: foe.floor, foe, chance, me: p, got, log: du.log };
}

/** 每天一次：按最高层领镇魔所得。 */
export function towerSweep(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const d = dayState(x, now);
  if (d.locked || d.twSweep) return { ok: false, reason: '今天的镇魔所得已经领过了' };
  const best = C(x).tower.best;
  if (best < 1) return { ok: false, reason: '先爬过第一层' };
  d.twSweep = true;
  return { ok: true, got: addRes(x, towerSweepGain(best), Math.min(9, Math.floor(towerLevel(best)))) };
}

// ---------- 上古法则秘考 ----------
/** 今天开考的两道法则（按日期，人人一样）。 */
export function examLaws(now) {
  const d = new Date(num(now));
  const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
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
  const r = win ? EXAM_WIN : EXAM_LOSE;
  const law = addLawExp(x, r.law, lawId);
  const got = addRes(x, { daoyun: r.daoyun });
  const foeName = `${it.name}古碑灵`;
  return { ok: true, win, law: law.gained, lawUps: law.ups, got, name: it.name, foe: { name: foeName, power: it.foe }, log: du.log };
}

export const LAW_COUNTER_FOR_TEST = LAW_COUNTER;
export { RECIPES, GEAR_SLOTS, GEAR_GRADES, GEAR_QUALITIES, PILL_GRADES, RES, TIER_NAMES };
