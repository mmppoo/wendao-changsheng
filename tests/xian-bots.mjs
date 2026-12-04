/**
 * v10.2 机器人试玩：八类玩家按各自的作息玩仙界（含炼丹、炼器、秘境、镇魔塔），看节奏和平衡。
 * 用法：node tests/xian-bots.mjs        （打印报告）
 *       node tests/xian-bots.mjs --typical  （打印各境界上班族的永久加成，用来校准 TYPICAL_BONUS）
 */
import * as X from '../src/engine/xian.js';
import * as K from '../src/engine/xianCraft.js';
import * as D from '../src/engine/xianDuty.js';
import * as WL from '../src/engine/xianWorldLocal.js';
import { WONDERS, FORTS } from '../src/data/xianCraft.js';
import { RECIPES, GEAR_SLOTS, BONUS_CAP, AFFIXES } from '../src/data/xianCraft.js';
const num0 = (v) => (Number.isFinite(Number(v)) ? Math.abs(Math.floor(Number(v))) : 0);

const MAX_LAYER = X.XIAN_REALMS.length * 4 - 1;

export function pickMainLaw(x) {
  const g = X.XIAN_REALMS[x.realm].gate || {};
  const L = x.laws;
  const ids = Object.keys(L);
  const needFull = (g.fullLaws || 0) > X.fullLawCount(x);
  const needRu = (g.ruLaws || 0) > X.ruLawCount(x);
  const nextFull = X.XIAN_REALMS.slice(x.realm).find((r) => r.gate?.fullLaws > X.fullLawCount(x));
  const nextRu = X.XIAN_REALMS.slice(x.realm).find((r) => r.gate?.ruLaws > X.ruLawCount(x));
  if (needFull || (!needRu && nextFull && (!nextRu || X.XIAN_REALMS.indexOf(nextFull) <= X.XIAN_REALMS.indexOf(nextRu)))) {
    const c = ids.filter((id) => L[id] < X.LAW_FULL).sort((a, b) => L[b] - L[a])[0];
    if (c) return c;
  }
  const r = ids.filter((id) => L[id] >= X.LAW_FULL && L[id] < X.LAW_HE).sort((a, b) => L[b] - L[a])[0];
  return r || ids.find((id) => L[id] < X.LAW_HE) || ids[0];
}

/** 一次上线里的「丹器」动作：收炉、服丹、开炉、锻器、祭炼。style：'normal' / 'pvp'（多炼战灵丹）。 */
export function craftSession(x, now, { style = 'normal' } = {}) {
  // 收炉
  for (const j of [...x.craft.jobs]) if (now >= j.end) K.collectJob(x, j.id, now);
  // 天市换星砂（仙晶宽裕时）
  if (x.craft.res.xingsha < 80 && x.craft.res.xianjing > 2500) K.buyStar(x, Math.floor((x.craft.res.xianjing - 2000) / K.STAR_PRICE), now);
  // 合材料：低阶攒着没用的往上合
  for (const kind of ['cao', 'jin']) for (let t = 0; t < 3; t++) K.convertRes(x, kind, t, now);
  // 服丹
  for (const b of K.bagList(x)) {
    const r = RECIPES.find((q) => q.id === b.id);
    if (r.kind === 'fight') continue; // 战灵丹打之前再服
    if (r.kind === 'dujie' || r.kind === 'humin') continue;
    if (r.kind === 'rtrial' && !X.realmTrialInfo(x)?.open) continue;
    for (let i = 0; i < b.count; i++) if (!K.usePill(x, b.id, now).ok) break;
  }
  // 参悟丹方：按用处先后
  for (const id of ['qingxin', 'pozhang', 'taiqing', 'tianyan', 'hunyuan', 'qingdu', `mi_${x.mainLaw}`, 'zixiao', 'jingang']) if (!K.knowsRecipe(x, id)) K.learnRecipe(x, id, now);
  // 开丹炉：先永久丹，再聚灵，再悟道，再破障/战灵
  const order = RECIPES.filter((r) => x.realm >= r.minRealm).sort((a, b) => prio(x, b, now, style) - prio(x, a, now, style));
  for (const r of order) {
    if (K.furnaceState(x, now).free < 1) break;
    if (prio(x, r, now, style) <= 0) continue;
    // 火候：成丹率高就上武火省时间；永久丹配寒髓草压丹毒；成丹率低配九叶芝
    const aux = [];
    if (r.kind === 'perm' && x.craft.res.fu_hanshui > 0) aux.push('fu_hanshui');
    if (K.pillRate(x, r) < 0.7 && x.craft.res.fu_jiuye > 0) aux.push('fu_jiuye');
    const fire = K.pillRate(x, r) > 0.9 ? 'wu' : 'wen';
    if (!K.startPill(x, r.id, now, { fire, aux }).ok) K.startPill(x, r.id, now);
  }
  // 器炉：最弱的槽锻到能锻的最高品
  if (!K.jobsOf(x, 'gear').length) {
    const g = K.maxGrade(x);
    const slots = GEAR_SLOTS.map((s) => ({ id: s.id, b: X.slotBonus(x.craft.gear[s.id]), g: x.craft.gear[s.id]?.g ?? -1 })).sort((a, b) => a.b - b.b);
    for (const s of slots) {
      if (s.g >= g) continue;
      // 灵引：每个机器人认准一种，凑套装
      const ly = ['gong', 'shou', 'su', 'shen'][num0(x.seed) % 4];
      if (x.craft.res.qitu > 0 && K.startForge(x, s.id, g, now, ly).ok) break;
      if (K.startForge(x, s.id, g, now).ok) break;
    }
  }
  // 祭炼：重数最低的先祭，留一点仙晶开炉
  for (let i = 0; i < 6; i++) {
    const s = GEAR_SLOTS.map((q) => ({ id: q.id, g: x.craft.gear[q.id] })).filter((q) => q.g).sort((a, b) => a.g.r - b.g.r)[0];
    if (!s || x.craft.res.xianjing < 400) break;
    if (!K.refineGear(x, s.id, now, style === 'pvp' ? 'risky' : 'steady').ok) break;
  }
  // 丹炉升级、器灵：材料宽裕时
  for (let i = 0; i < 2; i++) { const fu = K.furnaceUpgradeInfo(x); if (fu.top || x.craft.res.xianjing < fu.cost.xianjing + 600) break; if (!K.upgradeFurnace(x, now).ok) break; }
  for (const s of GEAR_SLOTS) { const si = K.spiritInfo(x, s.id); if (si.ok && x.craft.res.xianjing > si.cost.xianjing + 800) K.awakenSpirit(x, s.id, now); }
  // 洗练：器魂宽裕时，洗最低的一条，数值高了就留
  for (const s of GEAR_SLOTS) {
    const g = x.craft.gear[s.id];
    if (!g?.af?.length || x.craft.res.qihun < 40 || x.craft.res.xianjing < 3000) continue;
    const idx = g.af.reduce((m, a, i, arr) => (a.v / AFFIXES[a.k].hi < arr[m].v / AFFIXES[arr[m].k].hi ? i : m), 0);
    const r = K.rerollAffix(x, s.id, idx, now);
    if (r.ok) K.acceptAffix(x, s.id, r.cand.v / AFFIXES[r.cand.k].hi > r.old.v / AFFIXES[r.old.k].hi, now);
  }
  // 重铸：成色最差的、仙晶宽裕时
  const worst = GEAR_SLOTS.map((q) => ({ id: q.id, g: x.craft.gear[q.id] })).filter((q) => q.g && q.g.q < 2).sort((a, b) => a.g.q - b.g.q)[0];
  if (worst && x.craft.res.xianjing > 1500) K.recastGear(x, worst.id, now);
}
function prio(x, r, now, style) {
  if (!K.knowsRecipe(x, r.id)) return 0;
  if (r.kind === 'detox') return K.toxInfo(x, now).tox > K.toxInfo(x, now).cap * 0.6 && (K.bagList(x).find((b) => b.id === r.id)?.count || 0) < 1 ? 75 : 0;
  if (r.kind === 'fx') return 0;
  if (r.lawId && r.lawId !== x.mainLaw) return 0;
  const have = K.bagList(x).find((b) => b.id === r.id)?.count || 0;
  const inFurnace = x.craft.jobs.filter((j) => j.what === r.id).length;
  const st = K.pillUseStatus(x, r.id, now);
  if (r.kind === 'perm') return st.left - have - inFurnace > 0 ? 100 + r.minRealm : 0;
  if (r.kind === 'dx') return have + inFurnace < 2 ? 90 : 0;
  if (r.kind === 'law') return st.left - have - inFurnace > 0 && !(r.onlyRu && x.laws[x.mainLaw] < X.LAW_FULL) ? 80 : 0;
  if (r.kind === 'rtrial') return X.realmTrialInfo(x) && x.layer >= 2 && have + inFurnace < 1 ? 85 : 0;
  if (r.kind === 'fight') return style === 'pvp' && have + inFurnace < 2 ? 95 : 0;
  if (r.kind === 'dujie') return X.realmTrialInfo(x) && x.layer >= 2 && have + inFurnace < 1 ? 120 : 0;
  if (r.kind === 'humin') return have + inFurnace < 2 ? 70 : 0;
  return 0;
}

/** 机器人怎么挑岔口：按「期望能拿多少」打分（仙晶按 1/40 折算，器魂按 3 份算）。 */
const W = (g) => Object.entries(g || {}).reduce((a, [k, v]) => a + v * (k === 'xianjing' ? 1 / 40 : k === 'qihun' ? 3 : 1), 0);
export function pickOption(x, run, st) {
  const score = (opt) => {
    const pv = K.optionPreview(x, run, opt);
    if (!pv.can) return -1;
    if (pv.kind === 'take') return W(pv.gain);
    if (pv.kind === 'fight') return pv.chance * W(pv.gain) + (1 - pv.chance) * W(pv.lose);
    if (pv.kind === 'law') return pv.pass ? W(pv.gain) : W(pv.fail);
    if (pv.kind === 'pay') return W(pv.gain) - W(pv.cost) + 1;
    if (pv.kind === 'bless') return 3 - run.step * 0.5;
    if (pv.kind === 'heal') return (1 - run.hp) * 12 + pv.mp * 2;
    if (pv.kind === 'altar') return run.hp - pv.hp > 0.55 ? W(pv.gain) - 2 : -1;
    return 0;
  };
  return score(st.a) >= score(st.b) ? 'a' : 'b';
}

/** 天庭悬赏：先挑能交的急征、寻踪，缉拿挑胜率高的，胜率很高就加码。 */
export function bountySession(x, now) {
  const st = D.bountyStatus(x, now);
  if (!st.open) return;
  if (st.takenN < st.takeMax) {
    const score = (q) => (q.type === 'deliver' ? (q.have >= q.n ? 3 : -1) : q.type === 'trail' ? 1.5 : q.chance > 0.45 ? 1 + q.chance : -1);
    const picks = st.list.filter((q) => !q.taken && score(q) > 0).sort((a, b) => score(b) - score(a)).slice(0, st.takeMax - st.takenN);
    for (const q of picks) D.bountyTake(x, q.i, now, q.type === 'hunt' && q.chance > 0.8 ? ['nopill'] : []);
  }
  for (const q of D.bountyStatus(x, now).list) {
    if (q.taken && !q.done && q.type === 'hunt' && q.tries < 2) D.bountyHunt(x, q.i, now);
  }
  D.bountySettle(x, now);
}

/** 联网玩法（单机残影版）：讲道、擂台、天劫、工程捐余料、道统攻城、圣位、引路。 */
export function worldSession(x, now) {
  WL.throneLecture(x, now);
  if (X.catchupInfo(x, now).gap >= 2) WL.mentorAsk(x, now);
  // 擂台：每天打满
  for (let i = 0; i < 5; i++) { const f = WL.arenaFoes(x, now); if (!WL.arenaFight(x, f[0].id, now).ok) break; }
  const ar = WL.arenaStatus(x, now);
  if (ar.seasonEnd) WL.arenaSeasonClaim(x, now);
  for (const it of ['qihun', 'danfang']) WL.arenaBuy(x, it, now);
  // 天劫
  for (let i = 0; i < 3; i++) if (!WL.jieAttack(x, now).ok) break;
  WL.jieClaim(x, now);
  // 工程：投第一项，捐用不完的（仙晶留 3000，星砂留 60，各阶草和金留 30）
  const ps = WL.projStatus(x, now);
  if (ps.voting && !ps.voted && ps.options.length) WL.projVote(x, ps.options[0].id, now);
  if (!ps.voting && ps.chosen) {
    const r = x.craft.res, give = {};
    if (r.xianjing > 3000) give.xianjing = r.xianjing - 3000;
    if (r.xingsha > 60) give.xingsha = r.xingsha - 60;
    for (const k of Object.keys(r)) if (/^(cao|jin)\d$/.test(k) && r[k] > 30) give[k] = r[k] - 30;
    for (const k of Object.keys(r)) if (k.startsWith('fu_') && r[k] > 30) give[k] = r[k] - 30;
    for (const [k, keep] of [['daoyun', 400], ['danfang', 40], ['qitu', 20]]) if (r[k] > keep) give[k] = r[k] - keep;
    if (Object.keys(give).length) WL.projDonate(x, give, now);
  }
  // 道统
  const ws = WL.warStatus(x, now);
  if (!ws.faction) WL.warJoin(x, ['xuan', 'you', 'san'][x.seed % 3], now);
  else {
    WL.warDaily(x, now);
    const mine = ws.faction.id;
    const env = ws.forts.filter((f) => f.owner !== mine && !f.cap).sort((a, b) => (b.law === X.daoOf(x).main) - (a.law === X.daoOf(x).main) || a.hp - b.hp);
    for (let i = 0; i < 4 && env.length; i++) if (!WL.warAttack(x, env[0].id, now).ok) break;
  }
  // 圣位：主修够格就挑最末席往上
  WL.throneStatus(x, now);
  const main = X.daoOf(x).main;
  const tg = WL.throneTargets(x, main);
  if (tg.length) WL.throneChallenge(x, main, tg[tg.length - 1], now);
  WL.mentorClaim(x, now);
}

/** 秘境、镇魔塔、法则秘考。 */
export function adventureSession(x, now, { style = 'normal' } = {}) {
  bountySession(x, now);
  const fightPill = () => { if (style === 'pvp' && !K.fightBuffLeft(x).fights) K.usePill(x, 'zixiao', now); };
  while (K.mijingStatus(x, now).left > 0) {
    // 完美通关够了：第二趟扫荡
    if (K.mijingStatus(x, now).canSweep && K.mijingStatus(x, now).used >= 1 && K.mijingSweep(x, now).ok) continue;
    if (!K.mijingStart(x, now).ok) break;
    for (let s = 0; s < 20 && x.craft.mijing.run; s++) {
      const run = x.craft.mijing.run;
      const st = K.mijingStep(run);
      fightPill();
      if (st.after) {
        const deep = style === 'pvp' ? 2 : 1;
        K.mijingChoose(x, run.hp > 0.6 && run.depth < deep ? 'dive' : 'leave', now);
      } else if (!st.boss) {
        if (run.hp < 0.2 && run.step >= run.events.length - 1) { K.mijingChoose(x, 'leave', now); continue; }
        const r = K.mijingChoose(x, pickOption(x, run, st), now);
        if (!r.ok) K.mijingChoose(x, 'leave', now);
      } else {
        const ch = X.duelChance(K.mijingMeSpec(x, run), K.mijingFoeSpec(x, run, 1, st.name, st.law));
        K.mijingChoose(x, ch > (run.depth > 0 ? 0.5 : 0.3) ? 'fight' : 'leave', now);
      }
    }
  }
  // 瓶颈秘考：卡住的法则先文考（机器人会答）再武考
  for (const l of Object.keys(x.laws)) {
    if (!X.lawBlocked(x, l)) continue;
    const g = K.gateStatusOf(x, l, now);
    if (!g.wen && !g.wenCd) K.gateAnswer(x, l, K.gateKey(x, l), now);
    if (!g.wu && !g.wuCd) { const r = ['fast', 'break', 'hp'].map((id) => ({ id, ch: K.gateWuChance(x, l, id) })).sort((p, q) => q.ch - p.ch)[0]; K.gateWu(x, l, now, r.id); }
  }
  const ex = K.examStatus(x, now);
  if (ex.open) for (const it of ex.list) if (!it.done && (!it.maxed || x.office === 'yaochi')) K.examTake(x, it.id, now);
  for (let i = 0; i < 20; i++) {
    // 大首领前：挨个试压魔令，挑胜率最高的
    const f = x.craft.tower.best + 1;
    if (f % 50 === 0 && f <= 500 && x.craft.tower.yamo?.f !== f) {
      let bestId = null, bestCh = -1;
      for (const q of K.yamoChoices(f)) { K.towerPickYamo(x, q.id); const ch = K.towerStatus(x, now).chance; if (ch > bestCh) { bestCh = ch; bestId = q.id; } }
      K.towerPickYamo(x, bestId);
    }
    const st = K.towerStatus(x, now);
    if (!st.canFight) break;
    if (st.chance < 0.08) break;
    fightPill();
    if (!K.towerFight(x, now).ok) break;
  }
  K.towerSweep(x, now);
  // 演武一场（顺手做司务）
  K.towerPractice(x, now);
  D.bountySettle(x, now);
  X.claimDutyReward(x, now);
  // 十道分塔：挑胜率最高的那道爬
  for (let i = 0; i < 8; i++) {
    const bs = K.branchStatus(x, now);
    if (!bs.canFight) break;
    const pick = bs.list.filter((q) => q.next).map((q) => ({ id: q.id, ch: K.branchChance(x, q.id) })).sort((a, b) => b.ch - a.ch)[0];
    if (!pick || pick.ch < 0.15) break;
    if (!K.branchFight(x, pick.id, now).ok) break;
  }
}

/** 凡界那一套（官位、差事、试炼…），和旧模拟一样。 */
function dailyCore(x, now, { chores = true, challenges = true, trials = true } = {}) {
  x.mainLaw = pickMainLaw(x);
  X.claimTianshi(x, now);
  X.claimSalary(x, now);
  while (x.pills > 0) X.takePill(x, now);
  X.checkinBonus(x, now);
  if (chores) for (let i = 0; i < 3; i++) X.doChore(x, now);
  if (trials) for (let i = 0; i < 3; i++) { x.mainLaw = pickMainLaw(x); X.dailyTrial(x, now); }
  X.lifeBonus(x, 80, now); X.lifeBonus(x, 80, now);
  if (challenges) {
    for (let i = 0; i < 4; i++) {
      const tg = X.challengeTargets(x, now + i * 40 * 60000, 8);
      if (!tg.list.length) break;
      const best = tg.list.slice().sort((a, b) => b.chance - a.chance)[0];
      if (best.chance < 0.3) break;
      if (!X.challenge(x, best.key, now + i * 40 * 60000).ok) break;
    }
  }
  for (let i = 0; i < 3; i++) { if (X.realmTrialInfo(x)?.open) X.realmTrial(x, now); }
}

export const PERSONAS = [
  { id: 'max', name: '满勤', hours: [8, 12, 18, 22], days: () => true },
  { id: 'office', name: '上班族', hours: [8, 21], days: () => true },
  { id: 'alt', name: '隔天', hours: [20], days: (d) => d % 2 === 0 },
  { id: 'weekend', name: '周末', hours: [10, 20], days: (d) => [0, 6].includes(new Date(2026, 11, 6 + d).getDay()) },
  { id: 'casual', name: '一天一次', hours: [20], days: () => true },
  { id: 'pvp', name: 'PvP 卷王', hours: [8, 12, 18, 22], days: () => true, style: 'pvp' },
  { id: 'lives', name: '轮回狂魔', hours: [20], days: () => true, core: { chores: false, trials: false }, noAdventure: true },
  { id: 'late90', name: '后来新人（第 90 天）', hours: [8, 21], days: () => true, start: 90 },
];

export function runPersona(p, { maxDays = 700, seed = 4242, craft = true } = {}) {
  const t0 = new Date(2026, 11, 6, 0, 0, 0).getTime();
  const start = p.start || 0;
  const x = X.createXian({ now: t0 + start * X.DAY + 8 * X.HOUR, name: p.name, laws: { sword: 5, thunder: 5, time: 5, space: 5, chaos: 5, star: 2, array: 1 }, seed });
  x.office = 'pantao';
  const reach = {};
  const snap = {};
  const stuck = [];
  let stuckStart = null;
  const typical = {};
  let day;
  for (day = start; day < maxDays + start; day++) {
    if (!p.days(day)) continue;
    for (const h of p.hours) {
      const now = t0 + day * X.DAY + h * X.HOUR;
      X.tick(x, now);
      dailyCore(x, now, p.core);
      if (craft) {
        craftSession(x, now, { style: p.style });
        if (!p.noAdventure) adventureSession(x, now, { style: p.style });
        if (!p.noAdventure && h === p.hours[p.hours.length - 1]) worldSession(x, now);
      }
      for (let i = 0; i < 3; i++) { if (X.realmTrialInfo(x)?.open) X.realmTrial(x, now); }
      while (X.canBreak(x)) { if (!X.breakthrough(x, now).ok) break; }
    }
    // 卡关：圆满且道行够，但条件没满足
    const blocked = x.layer === 3 && x.realm < 9 && x.dx >= X.layerNeed(x) && !X.gateStatus(x).ok;
    if (blocked && stuckStart == null) stuckStart = day;
    if (!blocked && stuckStart != null) { stuck.push(day - stuckStart); stuckStart = null; }
    const n = X.XIAN_REALMS[x.realm].name;
    if (reach[n] == null) reach[n] = day;
    const lv = x.realm + x.layer / 4;
    (typical[x.realm] ||= []).push(X.permBonus(x));
    if (day - start === 120 || day === 390 || day === 200) snap[day] = { realm: X.realmName(x), level: lv, bonus: X.permBonus(x), cap: BONUS_CAP[x.realm], res: { ...x.craft.res }, tower: x.craft.tower.best };
    if (x.realm * 4 + x.layer >= MAX_LAYER) { reach['无极圆满'] = day; break; }
  }
  const medians = Object.fromEntries(Object.entries(typical).map(([r, arr]) => { const s = arr.slice().sort((a, b) => a - b); return [r, s[Math.floor(s.length / 2)]]; }));
  return {
    persona: p.id, name: p.name, start, days: reach['无极圆满'] ?? null, reach, snap, final: X.realmName(x),
    level: x.realm + x.layer / 4, bonus: X.permBonus(x), stuckAvg: stuck.length ? stuck.reduce((a, b) => a + b, 0) / stuck.length : 0, stuckMax: Math.max(0, ...stuck),
    tower: x.craft.tower.best, gear: Object.fromEntries(GEAR_SLOTS.map((s) => [s.id, K.gearName(x, s.id)])), used: x.craft.used, medians, x,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = [];
  for (const p of PERSONAS) {
    const r = runPersona(p, { maxDays: 760 });
    rows.push(r);
    const s390 = r.snap[390];
    console.log(`${r.name.padEnd(10)} 无极圆满 ${r.days ?? '—'} 天 | 第390天 ${s390?.realm ?? r.final}（加成 ${s390 ? (s390.bonus * 100).toFixed(0) : '—'}% / 上限 ${s390 ? (s390.cap * 100).toFixed(0) : '—'}%）| 塔 ${r.tower} 层 | 卡关平均 ${r.stuckAvg.toFixed(1)} 天，最长 ${r.stuckMax} 天`);
  }
  if (process.argv.includes('--typical')) {
    const o = rows.find((r) => r.persona === 'office');
    console.log('上班族各境界永久加成中位数：', Object.entries(o.medians).map(([k, v]) => `${X.XIAN_REALMS[k].name} ${(v * 100).toFixed(1)}%`).join('，'));
  }
  const res = rows.find((r) => r.persona === 'office').snap[390]?.res;
  if (res) console.log('上班族第 390 天库存：', JSON.stringify(res));
}
