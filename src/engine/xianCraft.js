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
  craftRamp, winChance, fightLog, LAW_FULL, normalizeCraft, slotBonus,
} from './xian.js';
import {
  RES, RECIPES, RECIPE_BY_ID, PILL_GRADES, furnaceSlots, PITY_STEP, GEAR_SLOTS, GEAR_SLOT_BY_ID, GEAR_GRADES,
  GEAR_QUALITIES, FORGE_PITY, refineCap, refineCost, refineRate, tierOfRealm, TIER_NAMES,
  MIJING_PER_DAY, MIJING_FLOORS, MIJING_STEPS, MIJING_BOSS_MULT, MIJING_BOSS_GAIN,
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

// ---------- 炉子（丹炉、器炉共用一套挂炉） ----------
export function jobsOf(x, kind) { return C(x).jobs.filter((j) => j.kind === kind); }
function lawBoostPill(x) { return 0.01 * num(x.laws?.pill); }
function newJobId(x) { const c = C(x); c.seq = num(c.seq) + 1; return `${x.seed}-${c.seq}`; }

export function recipeCost(x, r) { return resolveCost(r.cost, tierOfRealm(x.realm)); }
export function pillRate(x, r) { return Math.min(0.98, r.rate + num(C(x).pity[r.id]) + lawBoostPill(x)); }
export function pillHours(x, r) { return r.hours * (x.office === 'danfang' ? 0.8 : 1); }

export function furnaceState(x, now) {
  const jobs = jobsOf(x, 'pill').map((j) => ({ ...j, left: Math.max(0, j.end - num(now)), ready: num(now) >= j.end }));
  return { slots: furnaceSlots(x.realm), jobs, free: furnaceSlots(x.realm) - jobs.length };
}

export function startPill(x, recipeId, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const r = RECIPE_BY_ID[recipeId];
  if (!r) return { ok: false, reason: '没有这张丹方' };
  if (x.realm < r.minRealm) return { ok: false, reason: `${XIAN_REALMS[r.minRealm].name}境才炼得了${r.name}` };
  if (furnaceState(x, now).free < 1) return { ok: false, reason: '丹炉都在烧，等出炉再开' };
  const cost = recipeCost(x, r);
  if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
  pay(x, cost);
  const id = newJobId(x);
  const ok = rand01(`${x.seed}|job|${id}|ok`) < pillRate(x, r);
  const q = ok ? pickWeighted(PILL_GRADES, rand01(`${x.seed}|job|${id}|q`)) : -1;
  const t = num(now);
  const job = { id, kind: 'pill', what: r.id, start: t, end: t + Math.round(pillHours(x, r) * HOUR), ok, q, cost };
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
  const g = PILL_GRADES[j.q] || PILL_GRADES[1];
  const n = g.twin ? 2 : 1;
  const key = `${r.id}:${j.q}`;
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
  if (c.bag[keys[0]] <= 0) delete c.bag[keys[0]];
  return PILL_GRADES[num(keys[0].split(':')[1])] || PILL_GRADES[1];
}

export function pillUseStatus(x, id, now) {
  const r = RECIPE_BY_ID[id];
  const c = C(x);
  const d = dayState(x, now);
  if (r.kind === 'dx') return { used: num(d.juling), max: r.dailyUse, left: d.locked ? 0 : r.dailyUse - num(d.juling), per: '今天' };
  if (r.kind === 'perm') return { used: num(c.used[id]), max: r.life, left: r.life - num(c.used[id]), per: '一生' };
  if (r.kind === 'law') {
    const wk = weekKey(now);
    const used = c.week.key === wk ? num(c.week[id]) : 0;
    return { used, max: r.weeklyUse, left: d.locked ? 0 : r.weeklyUse - used, per: '本周' };
  }
  return { used: 0, max: Infinity, left: Infinity, per: '' };
}

export function usePill(x, id, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const r = RECIPE_BY_ID[id];
  if (!r) return { ok: false, reason: '没有这种丹' };
  if (!bagList(x).some((b) => b.id === id)) return { ok: false, reason: `丹囊里没有${r.name}` };
  const st = pillUseStatus(x, id, now);
  if (st.left <= 0) return { ok: false, reason: `${r.name}${st.per}最多服 ${st.max} 颗` };
  const c = C(x);
  if (r.kind === 'law' && r.onlyRu && num(x.laws[x.mainLaw]) < LAW_FULL) return { ok: false, reason: `${r.name}要主修法则先圆满` };
  if (r.kind === 'rtrial' && num(c.buff.rtrial) > 0) return { ok: false, reason: '已经服过一颗，等打完这次破境试炼' };
  const g = takeFromBag(x, id);
  const out = { ok: true, name: r.name, grade: g.name };
  if (r.kind === 'dx') {
    const d = dayState(x, now);
    d.juling = num(d.juling) + 1;
    Object.assign(out, addDx(x, r.fen * FEN * g.mult));
    out.dx = out.gained;
  } else if (r.kind === 'perm') {
    c.used[id] = num(c.used[id]) + 1;
    out.bonus = r.bonus;
  } else if (r.kind === 'law') {
    const wk = weekKey(now);
    if (c.week.key !== wk) c.week = { key: wk };
    c.week[id] = num(c.week[id]) + 1;
    const law = addLawExp(x, r.law * g.mult);
    out.law = law.gained;
    out.lawUps = law.ups;
  } else if (r.kind === 'rtrial') {
    c.buff.rtrial = r.buff * g.mult;
    out.buff = c.buff.rtrial;
  } else if (r.kind === 'fight') {
    c.buff.fight = r.fights;
    c.buff.fightPct = r.buff * g.mult;
    out.buff = c.buff.fightPct;
  }
  return out;
}

/** 斗法时用掉一场紫霄战灵丹的药力。 */
function fightExtra(x) {
  const b = C(x).buff;
  if (num(b.fight) <= 0) return 0;
  b.fight -= 1;
  const pct = num(b.fightPct);
  if (b.fight <= 0) { b.fight = 0; b.fightPct = 0; }
  return pct;
}
export function fightBuffLeft(x) { return { fights: num(C(x).buff.fight), pct: num(C(x).buff.fightPct), rtrial: num(C(x).buff.rtrial) }; }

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

export function startForge(x, slotId, grade, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  if (!GEAR_SLOT_BY_ID[slotId]) return { ok: false, reason: '没有这个槽' };
  const g = Math.floor(num(grade));
  if (!GEAR_GRADES[g]) return { ok: false, reason: '没有这个品阶' };
  if (g > maxGrade(x)) return { ok: false, reason: `${XIAN_REALMS[GEAR_GRADES[g].minRealm].name}境才锻得了${GEAR_GRADES[g].name}` };
  if (jobsOf(x, 'gear').length) return { ok: false, reason: '器炉正在锻造，等出炉再开' };
  const cost = forgeCost(g);
  if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
  pay(x, cost);
  const id = newJobId(x);
  const ok = rand01(`${x.seed}|job|${id}|ok`) < forgeRate(x, g);
  const q = pickWeighted(GEAR_QUALITIES, rand01(`${x.seed}|job|${id}|q`));
  const t = num(now);
  const job = { id, kind: 'gear', slot: slotId, g, q, ok, start: t, end: t + GEAR_GRADES[g].hours * HOUR, cost };
  C(x).jobs.push(job);
  return { ok: true, job, name: GEAR_GRADES[g].name };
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
  const fresh = { g: j.g, q: j.q, r: old ? old.r : 0, bless: old ? num(old.bless) : 0 };
  const keepNew = !old || slotBonus(fresh) >= slotBonus(old);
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
export function refineGear(x, slotId, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const g = gearOf(x, slotId);
  if (!g) return { ok: false, reason: '这个槽还没有仙器' };
  if (g.r >= refineCap(x.realm)) return { ok: false, reason: `眼下最多祭炼到 ${refineCap(x.realm)} 重，境界高了还能再往上` };
  const cost = refineCost(g.r);
  if (!canPay(x, cost)) return { ok: false, reason: lackText(x, cost) };
  pay(x, cost);
  const id = newJobId(x);
  C(x).collected = [...(C(x).collected || []), id].slice(-60);
  const rate = Math.min(1, refineRate(g.r) + num(g.bless));
  const ok = rand01(`${x.seed}|job|${id}|ok`) < rate;
  if (ok) { g.r += 1; g.bless = 0; } else g.bless = Math.min(0.5, num(g.bless) + 0.1);
  return { ok: true, success: ok, level: g.r, rate };
}

/** 重铸成色：只会变好，不会变差。 */
export function recastCost(g) {
  const gr = GEAR_GRADES[g.g];
  return { [`jin${gr.jin}`]: Math.max(2, Math.ceil(gr.cost.jin / 3)), xingsha: 6 + 3 * g.g, xianjing: 60 + 40 * g.g };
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

// ---------- 九重秘境 ----------
export function mijingFloor(x) { return Math.min(MIJING_FLOORS.length - 1, x.realm); }
export function mijingStatus(x, now) {
  const d = dayState(x, now);
  const run = C(x).mijing.run || null;
  return { used: num(d.mj), max: MIJING_PER_DAY, left: d.locked ? 0 : MIJING_PER_DAY - num(d.mj), run, floor: mijingFloor(x), name: MIJING_FLOORS[mijingFloor(x)] };
}
function scaleGain(gain, realm) {
  const out = {};
  for (const [k, v] of Object.entries(gain)) out[k] = k === 'xianjing' ? Math.round(v * (1 + 0.25 * realm)) : v;
  return out;
}
/** 界面预览：这一步能拿到什么（材料换成具体那一阶、仙晶按境界放大）。 */
export function gainPreview(gain, realm) { return resolveCost(scaleGain(gain, realm), tierOfRealm(realm)); }
export function safeHalf(gain) { return Object.fromEntries(Object.entries(gain).map(([k, v]) => [k, Math.floor(v / 2)])); }

export function mijingStart(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const c = C(x);
  if (c.mijing.run) return { ok: false, reason: '上一趟秘境还没走完' };
  const d = dayState(x, now);
  if (d.locked || num(d.mj) >= MIJING_PER_DAY) return { ok: false, reason: '今天的秘境次数用完了' };
  d.mj = num(d.mj) + 1;
  const id = newJobId(x);
  const order = [0, 1, 2, 3].sort((a, b) => rand01(`${x.seed}|mj|${id}|${a}`) - rand01(`${x.seed}|mj|${id}|${b}`));
  c.mijing.run = { id, floor: mijingFloor(x), realm: x.realm, level: x.realm + 0.5, order, step: 0, gains: {}, log: [] };
  return { ok: true, run: c.mijing.run, name: MIJING_FLOORS[mijingFloor(x)] };
}

export function mijingStep(run) {
  if (!run) return null;
  if (run.step < 4) return { boss: false, ...MIJING_STEPS[run.order[run.step]] };
  return { boss: true, text: `${MIJING_FLOORS[run.floor]}深处，秘境之主现身` };
}
export function mijingFoe(x, run, mult) { return levelPower(run.level, craftRamp(x), mult); }

function merge(into, add) { for (const [k, v] of Object.entries(add)) into[k] = (into[k] || 0) + v; }

/** choice：'safe' / 'risk'（前四步），'fight' / 'leave'（秘境之主）。 */
export function mijingChoose(x, choice, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const c = C(x);
  const run = c.mijing.run;
  if (!run) return { ok: false, reason: '先进秘境' };
  const st = mijingStep(run);
  const seedStr = `${x.seed}|mj|${run.id}|${run.step}`;
  let fight = null;
  let got = {};
  if (!st.boss) {
    if (choice === 'risk') {
      const foe = mijingFoe(x, run, st.risk.mult);
      const extra = fightExtra(x);
      const p = playerPower(x, 'challenge', extra);
      const win = rand01(seedStr) < winChance(p, foe);
      fight = { foe: st.risk.foe, power: foe, me: p, win, chance: winChance(p, foe), log: fightLog(seedStr, x.name, st.risk.foe, p, foe, win) };
      got = addRes(x, win ? scaleGain(st.risk.gain, run.realm) : scaleGain(Object.fromEntries(Object.entries(st.safe.gain).map(([k, v]) => [k, Math.floor(v / 2)])), run.realm), run.realm);
    } else {
      got = addRes(x, scaleGain(st.safe.gain, run.realm), run.realm);
    }
    run.log.push({ step: run.step, choice, win: fight ? fight.win : null });
    run.step += 1;
    merge(run.gains, got);
    return { ok: true, got, fight, done: false };
  }
  let win = false;
  if (choice === 'fight') {
    const foe = mijingFoe(x, run, MIJING_BOSS_MULT);
    const extra = fightExtra(x);
    const p = playerPower(x, 'challenge', extra);
    win = rand01(seedStr) < winChance(p, foe);
    const name = `${MIJING_FLOORS[run.floor]}之主`;
    fight = { foe: name, power: foe, me: p, win, chance: winChance(p, foe), log: fightLog(seedStr, x.name, name, p, foe, win) };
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
  return { floor: f, boss, name, power: levelPower(towerLevel(f), craftRamp(x), boss ? TOWER_BOSS_MULT : 1), tier: tierOfRealm(Math.min(9, Math.floor(towerLevel(f)))) };
}
export function towerStatus(x, now) {
  const d = dayState(x, now);
  const best = C(x).tower.best;
  const next = best >= TOWER_FLOORS ? null : towerFoe(x, best + 1);
  return {
    best, next,
    chance: next ? winChance(playerPower(x, 'challenge', fightBuffLeft(x).fights ? fightBuffLeft(x).pct : 0), next.power) : 0,
    losses: num(d.twLoss), climbs: num(d.twClimb),
    canFight: !d.locked && next && num(d.twLoss) < TOWER_LOSSES_PER_DAY && num(d.twClimb) < TOWER_CLIMB_PER_DAY,
    swept: Boolean(d.twSweep) || d.locked,
    sweep: towerSweepGain(best),
  };
}
export function towerFirstGain(f) {
  const boss = f % 5 === 0;
  return { 'jin@': boss ? 3 : 1, xianjing: 20 + 3 * f, ...(boss ? { qihun: 1 + Math.floor(f / 60) } : {}) };
}
export function towerSweepGain(best) {
  if (best < 1) return {};
  return { 'jin@': Math.min(6, 1 + Math.floor(best / 15)), xianjing: 8 * best, ...(best >= 20 ? { qihun: Math.floor(best / 40) + 1 } : {}) };
}

export function towerFight(x, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const st = towerStatus(x, now);
  if (!st.next) return { ok: false, reason: '镇魔天塔已经登顶' };
  if (!st.canFight) return { ok: false, reason: st.losses >= TOWER_LOSSES_PER_DAY ? '今天输了三次，明天再来' : '今天爬得够多了，明天再来' };
  const d = dayState(x, now);
  const foe = st.next;
  const extra = fightExtra(x);
  const p = playerPower(x, 'challenge', extra);
  const seedStr = `${x.seed}|tw|${d.date}|${num(d.twClimb)}|${num(d.twLoss)}|${foe.floor}`;
  const chance = winChance(p, foe.power);
  const win = rand01(seedStr) < chance;
  let got = {};
  if (win) {
    C(x).tower.best = foe.floor;
    d.twClimb = num(d.twClimb) + 1;
    got = addRes(x, towerFirstGain(foe.floor), Math.min(9, Math.floor(towerLevel(foe.floor))));
  } else {
    d.twLoss = num(d.twLoss) + 1;
  }
  return { ok: true, win, floor: foe.floor, foe, chance, me: p, got, log: fightLog(seedStr, x.name, foe.name, p, foe.power, win) };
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

export { RECIPES, GEAR_SLOTS, GEAR_GRADES, GEAR_QUALITIES, PILL_GRADES, RES, TIER_NAMES };
