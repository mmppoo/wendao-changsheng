/**
 * v10.3 仙界斗法引擎：最多 20 回合的确定性自动斗法（同一对快照 + 同一个种子，结果永远一样，服务器可复算）。
 *
 * - 12 项属性：气血、法力、道攻、护体、神识、遁速；会心、会伤、韧性、穿透、御守、灵息（另有闪避、吸血）。
 * - 遁速攒行动条，先满 1000 的出手；每次出手先结算持续伤害、回法力。
 * - 神通按道谱顺序放第一个能放的；都放不了就普攻并回法力。
 * - 十道法则双环克制：有形五道 雷→血→丹→剑→阵→雷，无形四道 空间→光阴→星辰→因果→空间，混沌不入环。
 * - 第 11 回合起双方伤害逐回合加重、回复减弱；20 回合打满按剩余气血比例判。
 * 所有数值在 data/xianSkills.js。
 */
import { LAW_FX, SKILLS, SKILL_BY_ID, LAW_SKILLS, RING_COUNTER, RING_BONUS, FIGHT_K, LAW_TUNE, LAW_TUNE_HE, NPC_ARCH_BY_ID, NPC_ARCHES } from '../data/xianSkills.js';

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function rngOf(seedStr) {
  let a = hash(String(seedStr)) || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- 克制 ----------
/** 1：a 的主修克 b 的主修；-1：被克；0：不相干。 */
export function ringCounter(a, b) {
  if (!a || !b || a === 'chaos' || b === 'chaos') return 0;
  if (RING_COUNTER[a] === b) return 1;
  if (RING_COUNTER[b] === a) return -1;
  return 0;
}

// ---------- 面板 ----------
/**
 * 斗法面板。spec：
 * { name, level（境界下标 + 层/4）, laws{id: 0~7}, main, subs[2], order[3 个主动神通 id]（可省）,
 *   gear{ atk, hp, def, spi, spd, crit, pen, eva }（法宝给的百分比/固定值，可省）, perm（永久丹等全属性%）, pills（护命丹颗数）, mult（整体强弱倍率，测试用） }
 */
export function buildFighter(spec) {
  const L = clamp(num(spec.level), 0, 12);
  const realm = Math.floor(Math.min(9.99, L));
  const g = Math.pow(FIGHT_K.grow, L);
  const laws = spec.laws || {};
  const lawPts = Object.values(laws).reduce((a, b) => a + num(b), 0);
  const base = {
    hp: FIGHT_K.hp * g, atk: FIGHT_K.atk * g, def: FIGHT_K.def * g, spi: FIGHT_K.spi * g,
    mp: FIGHT_K.mp + 40 * L, spd: FIGHT_K.spd + 3 * L,
    crit: 0.1, cdmg: 1.5, res: 0, pen: 0, blk: 0, reg: 0, eva: 0.03, ls: 0,
  };
  // 道基：所有法则重数都给一点气血和道攻
  const daoji = 1 + FIGHT_K.daoji * lawPts;
  base.hp *= daoji; base.atk *= daoji;
  // 主修全额、辅修六成（混沌主修时辅修 ×1.25）
  const pct = { hp: 0, atk: 0, def: 0, spi: 0, mp: 0, spd: 0 };
  const add = (lawId, share) => {
    const fx = LAW_FX[lawId];
    const lv = num(laws[lawId]);
    if (!fx || !lv) return;
    for (const [k, v] of Object.entries(fx)) {
      if (k in pct) pct[k] += v * lv * share;
      else base[k] += v * lv * share;
    }
  };
  const main = spec.main;
  const subs = (spec.subs || []).filter((s) => s && s !== main).slice(0, 2);
  add(main, 1);
  for (const s of subs) add(s, main === 'chaos' ? 0.75 : 0.6);
  const gear = spec.gear || {};
  const perm = num(spec.perm);
  const m = num(spec.mult, 1) * num(LAW_TUNE[main], 1) * (num(laws[main]) >= 7 ? num(LAW_TUNE_HE[main], 1) : 1);
  const f = {
    name: spec.name || '无名', level: L, realm, laws, main, subs, lawPts,
    maxHp: base.hp * (1 + pct.hp + num(gear.hp) + perm) * m,
    atk: base.atk * (1 + pct.atk + num(gear.atk) + perm) * m,
    def: base.def * (1 + pct.def + num(gear.def) + perm) * m,
    spi: base.spi * (1 + pct.spi + num(gear.spi) + perm),
    maxMp: base.mp * (1 + pct.mp) + num(gear.mp),
    spd: base.spd + pct.spd * 100 + num(gear.spd),
    crit: base.crit + num(gear.crit), cdmg: base.cdmg + num(gear.cdmg), res: base.res + num(gear.res),
    pen: base.pen + num(gear.pen), blk: base.blk + num(gear.blk), reg: base.reg, eva: base.eva + num(gear.eva), ls: base.ls,
    pills: Math.max(0, Math.min(2, Math.floor(num(spec.pills, 0)))),
    // 器灵技：最多两门，lv 1~5（效果每阶 +15%）
    spirits: Object.fromEntries((spec.spirits || []).slice(0, 2).map((q) => [q.id, 1 + 0.15 * (Math.max(1, num(q.lv, 1)) - 1)])),
  };
  // 众仙流派（攻伐 / 坚守 / 迅捷 / 术法 / 均衡）
  const arch = spec.arch ? NPC_ARCH_BY_ID[spec.arch] : null;
  if (arch) {
    const am = arch.mod;
    for (const [k, v] of Object.entries(am)) {
      if (k === 'hp') f.maxHp *= v; else if (['atk', 'def', 'spi'].includes(k)) f[k] *= v; else f[k] = num(f[k]) + v;
    }
    f.arch = arch.id;
    f.archName = arch.name;
  }
  // 临时增减（压魔令、秘境词缀等）：atk/def/spi/hp/spd 按百分比，其他按加减
  for (const [k, v] of Object.entries(spec.adj || {})) {
    if (k === 'hp') f.maxHp *= 1 + num(v); else if (['atk', 'def', 'spi', 'spd'].includes(k)) f[k] *= 1 + num(v); else if (k in f) f[k] = num(f[k]) + num(v);
  }
  // 首领机制（镇魔塔谜题）：shield0 开场盾 / shieldEvery [n, pct] / nukeEvery [n, pct] / regen / thorns / noLsFoe
  f.mech = spec.mech || null;
  // 带伤上阵（秘境连着算）
  f.hpPct = Math.max(0.01, Math.min(1, num(spec.hpPct, 1)));
  f.mpPct = Math.max(0, Math.min(1, num(spec.mpPct, 1)));
  // 能用的神通：1 重开第一门、3 重开第二门、5 重开被动
  const known = [];
  for (const lawId of [main, ...subs]) {
    const lv = num(laws[lawId]);
    for (const sk of LAW_SKILLS[lawId] || []) if (lv >= sk.need) known.push(sk.id);
  }
  const actives = known.filter((id) => SKILL_BY_ID[id].kind === 'active');
  const order = (spec.order || []).filter((id) => actives.includes(id));
  for (const id of defaultOrder(main, actives)) if (order.length < 3 && !order.includes(id)) order.push(id);
  f.order = order.slice(0, 3);
  // 被动：主修的被动 + 一道辅修的被动
  const passives = known.filter((id) => SKILL_BY_ID[id].kind === 'passive');
  f.passives = [passives.find((id) => SKILL_BY_ID[id].law === main), passives.find((id) => SKILL_BY_ID[id].law !== main)].filter(Boolean);
  f.ru = num(laws[main]) >= 6; // 入道质变
  f.he = num(laws[main]) >= 7; // 合道领域
  f.power = Math.round(Math.sqrt(f.maxHp * f.atk) * (1 + f.crit) * (1 + f.def / (f.def + FIGHT_K.def * 1.15 * g)) / 10);
  return f;
}
function defaultOrder(main, actives) {
  const score = (id) => { const s = SKILL_BY_ID[id]; return (s.law === main ? 10 : 0) + (s.need >= 3 ? 5 : 0) + (s.heal ? -2 : 0); };
  return actives.slice().sort((a, b) => score(b) - score(a));
}

// ---------- 斗法 ----------
const DEBUFFS = ['poison', 'weak', 'break', 'paralyze', 'slow', 'wound', 'mark', 'cdmgDown', 'freeze', 'mpTax'];
const BUFFS = ['guard', 'blkUp', 'reflect', 'evaUp', 'spdUp', 'void', 'steal', 'cdmgUp'];

function unit(f, side) {
  return {
    ...f, side, hp: f.maxHp * num(f.hpPct, 1), mp: f.maxMp * num(f.mpPct, 1), shield: 0, breaks: 0, shieldMax: 0, bar: 0, st: {}, cds: {}, stacks: { sword: 0, glow: 0, time: 0, echo: 0 },
    flags: {}, acts: 0, pillsLeft: f.pills, dealt: 0, healed: 0, shielded: 0, skillCasts: 0, lostTurns: 0,
  };
}
function stOf(u, k) { return u.st[k] && u.st[k].turns > 0 ? u.st[k] : null; }
function addSt(u, k, turns, extra = {}) {
  const cur = stOf(u, k);
  u.st[k] = { ...(cur || {}), ...extra, turns: Math.max(turns, cur ? cur.turns : 0) };
  return u.st[k];
}

export function fight(specA, specB, seedStr = 'fight', { maxRounds = 20, keepLog = true, rules = null } = {}) {
  // 场地规则（秘境词缀、擂台周规则）：dmgMul / shieldMul / healMul / lsMul / mpMul，双方都吃
  const RULE = { dmgMul: 1, shieldMul: 1, healMul: 1, lsMul: 1, mpMul: 1, ...(rules || {}) };
  const rng = rngOf(seedStr);
  const A = unit(specA.maxHp ? specA : buildFighter(specA), 'A');
  const B = unit(specB.maxHp ? specB : buildFighter(specB), 'B');
  const log = [];
  let actions = 0;
  // 双方各出一手算一回合：第 1、2 手是第 1 回合……第 39、40 手是第 20 回合（以前第 1 回合只有一手，打满 20 回合会报「第 21 回合」）
  const round = () => Math.max(1, Math.ceil(actions / 2));
  const say = (u, text) => { if (keepLog) log.push({ r: round(), who: u ? u.side : '', text, a: Math.max(0, Math.round(A.hp)), b: Math.max(0, Math.round(B.hp)), as: Math.round(A.shield), bs: Math.round(B.shield) }); };
  // 回放：每一手一帧（谁出手、用了什么、跳出来的数字、出手后双方气血 / 护盾 / 法力的百分比）。只记录，不动随机数。
  const frames = keepLog ? [] : null;
  let cur = null;
  let lastL0 = 0;
  const pop = (u, k, v = 0, crit = false) => { if (cur) cur.pops.push(crit ? { to: u.side, k, v: Math.round(v), crit: 1 } : { to: u.side, k, v: Math.round(v) }); };
  const pct = (v, m) => Math.max(0, Math.round((v / m) * 1000) / 10);
  const snap = (who, act, pops, l0) => ({
    r: round(), who, act, pops,
    a: pct(A.hp, A.maxHp), b: pct(B.hp, B.maxHp), as: pct(A.shield, A.maxHp), bs: pct(B.shield, B.maxHp),
    am: pct(A.mp, A.maxMp), bm: pct(B.mp, B.maxMp), t: log.slice(l0).map((e) => e.text),
  });
  const foeOf = (u) => (u === A ? B : A);
  const ctr = (att, def) => {
    let m = 1;
    const c = ringCounter(att.main, def.main);
    if (c === 1) m *= RING_BONUS[att.main] || 1.1; else if (c === -1) m *= 0.95;
    if (att.subs.some((s) => ringCounter(s, def.main) === 1)) m *= 1.05;
    // 混沌合道对双环全系 +6%
    if (att.main === 'chaos' && att.he && def.main !== 'chaos') m *= 1.06;
    return m;
  };
  const late = () => (round() >= 11 ? 1 + 0.12 * (round() - 10) : 1);
  const healLate = () => (round() >= 11 ? Math.max(0.2, 1 - 0.1 * (round() - 10)) : 1);
  const has = (u, id) => u.passives.includes(id);
  const hitChance = (att, def, base) => {
    let p = base * (1 + 0.6 * (att.spi - def.spi) / (att.spi + def.spi));
    if (ringCounter(att.main, def.main) === 1) p += 0.15;
    if (def.main === 'chaos' && has(def, 'chaos_p')) p -= 0.15;
    return clamp(p, 0.05, 0.95);
  };
  const tryControl = (att, def, base) => {
    if (def.spirits?.jingxin && !def.flags.jingxin) { def.flags.jingxin = true; say(def, `${def.name}的净心器灵化去控制`); return false; }
    // 星宿护主：星辉 ≥5 时每 3 回合免疫一次控制
    if (has(def, 'star_p') && def.stacks.glow >= 5 && (def.flags.immuneAt || -9) <= round() - 3) { def.flags.immuneAt = round(); say(def, `${def.name}星辉护体，化去控制`); return false; }
    return rng() < hitChance(att, def, base);
  };
  const atkOf = (u) => {
    let a = u.atk;
    if (stOf(u, 'weak')) a *= 1 - u.st.weak.pct;
    if (has(u, 'sword_p')) a *= 1 + 0.05 * u.stacks.sword;
    if (has(u, 'blood_p') && u.hp < u.maxHp * 0.5) a *= 1.18;
    if (stOf(u, 'steal') && u.st.steal.stat === 'atk') a *= 1.1;
    return a;
  };
  const defOf = (u) => {
    let d = u.def;
    if (stOf(u, 'break')) d *= 0.75;
    if (stOf(u, 'drained')) d *= 1 - u.st.drained.pct;
    return d;
  };
  const evaOf = (u) => {
    let e = u.eva + (stOf(u, 'evaUp') ? u.st.evaUp.pct : 0);
    const cap = u.he && u.main === 'space' ? 0.55 : 0.45;
    return clamp(e, 0, cap);
  };
  const dmgTakenMod = (u) => {
    let r = 0;
    if (stOf(u, 'guard')) r += u.st.guard.pct;
    if (has(u, 'array_p') && u.shield > 0) r += 0.15;
    if (u.ru && u.main === 'pill') { const foe = foeOf(u); r += 0.04 * (stOf(foe, 'poison') ? foe.st.poison.stacks : 0); }
    return r;
  };
  const dmgDealtMod = (u, def) => {
    let r = 0;
    if (has(u, 'time_p')) r += 0.08 * Math.min(4, u.stacks.time);
    if (has(u, 'star_p') || u.main === 'star') r += 0.05 * Math.min(14, u.stacks.glow) * (u.main === 'star' ? 1 : 0.5);
    if (stOf(u, 'steal') && u.st.steal.stat === 'dmg') r += 0.1;
    if (u.spirits?.gongming) r += 0.06 * u.spirits.gongming * Math.min(3, Math.floor((round() - 1) / 3));
    return r;
  };
  const heal = (u, amt, why = '') => {
    if (u.hp <= 0) return 0;
    let a = amt * healLate() * (1 + u.reg) * RULE.healMul;
    // 血海主修受重伤只吃一半（越残越猛的底子）
    if (stOf(u, 'wound')) a *= 1 - u.st.wound.pct * (u.main === 'blood' ? 0.5 : 1);
    const foe = foeOf(u);
    if (foe.he && foe.main === 'thunder') a *= 0.65;
    const room = u.maxHp - u.hp;
    const real = Math.min(room, a);
    u.hp += real;
    u.healed += real;
    if (real >= 1) pop(u, 'heal', real);
    // 丹道入道：回复溢出变护盾；血海入道：吸血溢出变血盾
    if (a > real && ((u.ru && u.main === 'pill') || (u.ru && u.main === 'blood' && why === 'ls'))) { u.shield += (a - real) * 0.6; }
    // 因果入道：对方回血叠业因
    if (foe.ru && foe.main === 'karma' && real > 0) markOn(foe, u, 1);
    return real;
  };
  const markOn = (att, def, n) => {
    const roundKey = round();
    if (att.ru && att.main === 'karma') { if (att.flags.markRound !== roundKey) { att.flags.markRound = roundKey; att.flags.markN = 0; } if (att.flags.markN >= 2 && n === 1) return; att.flags.markN += 1; }
    const cur = stOf(def, 'mark');
    addSt(def, 'mark', 3, { stacks: Math.min(6, (cur ? cur.stacks : 0) + n) });
  };
  const shieldUp = (u, amt) => {
    const a = amt * healLate() * RULE.shieldMul;
    u.shield += a; u.shieldMax = Math.max(u.shieldMax, u.shield); u.shielded += a;
    pop(u, 'shield', a);
    const foe = foeOf(u);
    if (foe.ru && foe.main === 'karma') markOn(foe, u, 1);
  };

  /** 打一下。opts：{ pen, vsShield, sure, trueDmg, noBlock, ignoreDefPct, tag } 返回实际伤害（含护盾）。 */
  function hit(att, def, mult, opts = {}) {
    if (att.hp <= 0 || def.hp <= 0) return 0;
    const sure = opts.sure || (att.main === 'karma' && has(att, 'karma_p') && opts.karma);
    if (!sure && rng() < evaOf(def)) {
      say(def, `${def.name}身形一晃，避开了${opts.tag || '这一击'}`);
      pop(def, 'miss');
      if (has(def, 'space_p') && !opts.chain) { def.mp = Math.min(def.maxMp, def.mp + 100); hit(def, att, 0.6, { chain: true, tag: '闪避反击' }); }
      if (att.ru && att.main === 'karma') markOn(att, def, 1);
      return 0;
    }
    const K = FIGHT_K.def * 1.15 * Math.pow(FIGHT_K.grow, att.level);
    let pen = clamp(att.pen + num(opts.pen) + (has(att, 'sword_p') ? 0.03 * att.stacks.sword : 0), 0, 0.65);
    if (opts.trueDmg) pen = 1;
    const dEff = Math.max(0, defOf(def) * (1 - pen) * (1 - num(opts.ignoreDefPct)));
    const R = dEff / (dEff + K);
    // 每一击 ±20% 浮动：斗法有起伏，弱一点的也有机会
    let d = atkOf(att) * mult * (1 - R) * ctr(att, def) * (0.8 + 0.4 * rng());
    d *= clamp(1 + dmgDealtMod(att, def) - dmgTakenMod(def), 0.3, 2.5);
    // 会心
    let crit = false;
    let cr = att.crit - def.res;
    if (has(att, 'thunder_p') && (stOf(def, 'paralyze') || stOf(def, 'wound'))) cr += 0.2;
    if (has(att, 'sword_p')) cr += 0.12;
    if (rng() < clamp(cr, 0.05, 0.85)) {
      crit = true;
      let cd = att.cdmg + (has(att, 'thunder_p') && (stOf(def, 'paralyze') || stOf(def, 'wound')) ? 0.25 : 0) - (stOf(att, 'cdmgDown') ? att.st.cdmgDown.pct : 0);
      d *= Math.max(1.25, cd - 0.8 * def.res);
    }
    // 格挡
    if (!opts.noBlock) {
      const blk = def.blk + (stOf(def, 'blkUp') ? def.st.blkUp.pct : 0) + (has(def, 'array_p') ? 0.12 : 0);
      if (rng() < clamp(blk - 0.5 * pen, 0, 0.6)) d *= 0.7;
    }
    // 境界压制：每高一大境 +8% 伤 / 对方 -6%
    const gap = clamp(att.realm - def.realm, -3, 3);
    d *= gap >= 0 ? 1 + 0.05 * gap : 1 - 0.04 * -gap;
    d *= late() * RULE.dmgMul;
    // 虚化：下一次主动神通伤害 -60%
    if (opts.skill && att.spirits?.poyue && !att.flags.poyue) { att.flags.poyue = true; d *= 1 + 0.4 * att.spirits.poyue; }
    if (opts.skill && stOf(def, 'void')) { d *= 0.4; delete def.st.void; say(def, `${def.name}虚化，卸去六成`); }
    // 护盾
    // 善恶有报：单次重击超过 15% 气血的部分减三成
    if (has(def, 'karma_p') && d > def.maxHp * 0.15) d = def.maxHp * 0.15 + (d - def.maxHp * 0.15) * 0.7;
    let toHp = d;
    if (def.shield > 0 && !opts.pierceShield) {
      const vs = num(opts.vsShield, 1);
      const sDmg = d * vs;
      if (sDmg >= def.shield) {
        const broke = def.shield;
        toHp = (sDmg - def.shield) / vs;
        def.shield = 0;
        att.breaks += 1;
        say(def, `${def.name}的护盾碎了`);
        pop(def, 'break');
        if (def.ru && def.main === 'array') hit(def, att, (broke * 0.45) / Math.max(1, atkOf(def)), { trueDmg: true, noBlock: true, tag: '碎盾震荡' });
        if (opts.onBreak) opts.onBreak();
      } else { def.shield -= sDmg; toHp = 0; }
    }
    def.hp -= toHp;
    att.dealt += d;
    pop(def, 'dmg', d, crit);
    if (def.spirits?.xuanjia && !def.flags.xuanjia && def.hp > 0 && def.hp < def.maxHp * 0.5) { def.flags.xuanjia = true; shieldUp(def, def.maxHp * 0.2 * def.spirits.xuanjia); say(def, `${def.name}的玄甲器灵护体`); }
    // 吸血
    const ls = def.mech?.noLsFoe ? 0 : (att.ls + num(opts.ls) + (has(att, 'blood_p') ? 0.1 : 0)) * RULE.lsMul;
    // 反震：魔头受伤反弹一部分（真伤，不再触发别的）
    if (def.mech?.thorns && toHp > 0 && !opts.thorn) { const t = toHp * def.mech.thorns; att.hp -= t; def.dealt += t; }
    if (ls > 0 && toHp > 0) {
      heal(att, toHp * ls, 'ls');
      if (att.he && att.main === 'blood') def.mp = Math.max(0, def.mp - 80);
    }
    // 反震
    if (stOf(def, 'reflect') && !opts.reflected) { att.hp -= d * def.st.reflect.pct * (att.main === 'sword' ? 0.6 : 1); }
    // 业因反噬：带业因的人每次出手伤害，自己吃 15%
    if (stOf(att, 'mark') && !opts.reflected) att.hp -= d * 0.2;
    // 因果合道：受到伤害的 15% 转回去
    if (def.he && def.main === 'karma' && !opts.reflected) att.hp -= d * 0.15;
    if (crit) {
      if (has(att, 'sword_p')) att.stacks.sword = Math.min(5, att.stacks.sword + 1);
      if (has(def, 'karma_p')) markOn(def, att, 1);
      if (att.ru && att.main === 'thunder' && !opts.chain) { hit(att, def, 0.75, { chain: true, tag: '连环天劫' }); dispel(att, def, 1); }
    }
    // 剑道入道：剑意满五层追加绝杀
    if (att.ru && att.main === 'sword' && att.stacks.sword >= 5 && !opts.chain) {
      att.stacks.sword = 0;
      say(att, `${att.name}剑意圆满，一剑绝杀`);
      hit(att, def, 1.6, { chain: true, noBlock: true, tag: '绝杀斩' });
    }
    lethalCheck(def);
    lethalCheck(att);
    return d;
  }
  function lethalCheck(u) {
    if (u.hp > 0) return;
    if (has(u, 'pill_p') && !u.flags.lock) { u.flags.lock = true; u.hp = 1; heal(u, u.maxHp * 0.2); say(u, `${u.name}丹火护体，锁住一口气`); return; }
    if (u.ru && u.main === 'blood' && !u.flags.bloodBurst) { u.flags.bloodBurst = true; u.hp = 1; say(u, `${u.name}血海翻涌，硬撑不倒`); hit(u, foeOf(u), 2.0, { chain: true, tag: '血爆' }); }
  }
  function dispel(att, def, n) {
    let k = 0;
    for (const b of BUFFS) if (k < n && stOf(def, b)) { delete def.st[b]; k++; }
    if (k && has(att, 'thunder_p')) att.mp = Math.min(att.maxMp, att.mp + 150);
    return k;
  }
  function cleanse(u, n) {
    let k = 0;
    for (const b of DEBUFFS) if (k < n && stOf(u, b)) { delete u.st[b]; k++; }
    return k;
  }

  const ctx = { rng, hit, heal, shieldUp, addSt, stOf, markOn, dispel, cleanse, tryControl, say, atkOf, defOf, round: () => round(), foeOf, has };

  // ---------- 开场 ----------
  for (const u of [A, B]) {
    if (has(u, 'space_p')) u.bar += 250;
    if (u.spirits?.taxu) u.bar += 300 * u.spirits.taxu;
    if (u.mech?.shield0) { u.shield += u.maxHp * u.mech.shield0 * RULE.shieldMul; u.shieldMax = u.shield; }
    if (u.he) say(u, `${u.name}展开${LAW_FX[u.main].domain}`);
    if (u.he && u.main === 'array') shieldUp(u, defOf(u) * 2.8);
    if (u.he && u.main === 'star') u.flags.glowCap = 14;
    if (u.ru && u.main === 'chaos') {
      // 摹拟对方主修的属性偏向（六成）
      const fx = LAW_FX[foeOf(u).main] || {};
      const lv = num(foeOf(u).laws[foeOf(u).main]);
      for (const [k, v] of Object.entries(fx)) if (k === 'atk' || k === 'hp' || k === 'def') { const key = k === 'hp' ? 'maxHp' : k; u[key] *= 1 + v * lv * 0.6; if (k === 'hp') u.hp = u.maxHp; }
    }
  }
  // 临场状态：每场各自道攻 ±12% 浮动（斗法有输有赢，配置和克制占的便宜才看得出来）
  for (const u of [A, B]) { u.form = 0.88 + 0.24 * rng(); u.atk *= u.form; }
  // 混沌合道压对方领域一半
  for (const u of [A, B]) if (u.he && u.main === 'chaos' && foeOf(u).he) foeOf(u).flags.domainHalf = true;
  say(null, `${A.name} 对 ${B.name}`);
  if (frames) frames.push(snap('', '', [], 0));

  // ---------- 主循环 ----------
  let winner = null;
  let guard = 0;
  while (!winner && actions < maxRounds * 2 && guard++ < 5000) {
    // 攒行动条
    const speed = (u) => Math.max(30, u.spd * (stOf(u, 'paralyze') ? 0.7 : 1) * (1 - (stOf(u, 'slow') ? u.st.slow.pct : 0)) + (stOf(u, 'spdUp') ? u.st.spdUp.val : 0));
    const need = (u) => (1000 - u.bar) / speed(u);
    const tA = need(A); const tB = need(B);
    const dt = Math.max(0, Math.min(tA, tB));
    A.bar += speed(A) * dt; B.bar += speed(B) * dt;
    const actor = A.bar >= 1000 && (A.bar >= B.bar || B.bar < 1000) ? A : B;
    const foe = foeOf(actor);
    actor.bar -= 1000;
    actions++;
    if (frames) cur = { who: actor.side, act: '', pops: [], l0: log.length };
    turn(actor, foe);
    if (frames) { frames.push(snap(cur.who, cur.act, cur.pops, cur.l0)); lastL0 = cur.l0; cur = null; }
    if (A.hp <= 0 || B.hp <= 0) winner = A.hp > 0 ? A : B.hp > 0 ? B : (A.hp >= B.hp ? A : B);
  }
  let reason = 'ko';
  if (!winner) {
    reason = 'time';
    const ra = A.hp / A.maxHp; const rb = B.hp / B.maxHp;
    winner = Math.abs(ra - rb) > 1e-9 ? (ra > rb ? A : B) : (A.dealt >= B.dealt ? A : B);
    say(winner, `${maxRounds} 回合未分胜负，按剩余气血判${winner.name}胜`);
  }
  const loser = foeOf(winner);
  say(winner, `${winner.name}胜`);
  if (frames) frames[frames.length - 1].t = log.slice(lastL0).map((e) => e.text);
  const side = (u) => ({ name: u.name, main: u.main, ru: !!u.ru, he: !!u.he, pills: u.pills });
  const stats = {
    A: { dealt: Math.round(A.dealt), healed: Math.round(A.healed), shield: Math.round(A.shielded), hp: Math.max(0, A.hp / A.maxHp), mp: Math.max(0, A.mp / A.maxMp), casts: A.skillCasts, breaks: A.breaks, pillsUsed: A.pills - A.pillsLeft },
    B: { dealt: Math.round(B.dealt), healed: Math.round(B.healed), shield: Math.round(B.shielded), hp: Math.max(0, B.hp / B.maxHp), mp: Math.max(0, B.mp / B.maxMp), casts: B.skillCasts, breaks: B.breaks, pillsUsed: B.pills - B.pillsLeft },
  };
  return {
    win: winner === A, winner: winner.side, reason, rounds: round(), actions,
    log,
    stats,
    loser: loser.side,
    ...(frames ? { play: { frames, sides: { A: side(A), B: side(B) }, reason, maxRounds, stats } } : {}),
  };

  // ---------- 一次出手 ----------
  function turn(u, foe) {
    u.acts++;
    // 持续伤害
    if (stOf(u, 'poison')) {
      const p = u.st.poison;
      const dmg = u.hp * 0.04 * p.stacks * late();
      u.hp -= dmg; foe.dealt += dmg;
      pop(u, 'dot', dmg);
      lethalCheck(u);
      if (u.hp <= 0) return;
    }
    // 雷霆合道：天罚雷池
    if (foe.he && foe.main === 'thunder' && u.acts % 2 === 0) { const d = u.maxHp * 0.05 * (foe.flags.domainHalf ? 0.5 : 1); u.hp -= d; foe.dealt += d; pop(u, 'dot', d); lethalCheck(u); if (u.hp <= 0) return; }
    // 首领机制
    if (u.mech) {
      const m = u.mech;
      if (m.regen) heal(u, u.maxHp * m.regen);
      if (m.shieldEvery && round() % m.shieldEvery[0] === 0 && u.flags.mShield !== round()) { u.flags.mShield = round(); shieldUp(u, u.maxHp * m.shieldEvery[1]); say(u, `${u.name}魔气凝盾`); }
      if (m.nukeEvery && round() % m.nukeEvery[0] === 0 && u.flags.mNuke !== round()) {
        u.flags.mNuke = round();
        let d = foe.maxHp * m.nukeEvery[1] * late();
        if (stOf(foe, 'void')) { d *= 0.4; delete foe.st.void; say(foe, `${foe.name}虚化，躲过大半`); }
        if (stOf(foe, 'reflect')) { const back = d * 0.5; u.hp -= back; foe.dealt += back; d *= 0.7; }
        if (foe.shield > 0) { const s2 = Math.min(foe.shield, d); foe.shield -= s2; d -= s2; }
        foe.hp -= d; u.dealt += d;
        pop(foe, 'dmg', d);
        say(u, `${u.name}降下灭世雷`);
        lethalCheck(foe); if (foe.hp <= 0) return;
        lethalCheck(u); if (u.hp <= 0) return;
      }
    }
    // 回法力
    let regen = u.maxMp * 0.15 * (1 + u.reg) * (stOf(u, 'paralyze') ? 0.5 : 1);
    if (has(u, 'array_p') && u.shield > 0) regen += 120;
    u.mp = Math.min(u.maxMp, u.mp + regen);
    // 状态倒计时（自己身上的）
    for (const k of Object.keys(u.st)) { if (k === 'freeze') continue; u.st[k].turns -= 1; if (u.st[k].turns <= 0) delete u.st[k]; }
    for (const k of Object.keys(u.cds)) if (u.cds[k] > 0) u.cds[k] -= 1;
    // 冻结：这一手白白丢掉
    if (stOf(u, 'freeze')) { delete u.st.freeze; u.lostTurns++; foe.stacks.time += has(foe, 'time_p') ? 1 : 0; say(u, `${u.name}被定住，这一手落空`); if (cur) cur.act = '定住'; return; }
    // 星宿护主：每回合自动一层星辉
    if (has(u, 'star_p')) u.stacks.glow = Math.min(u.flags.glowCap || 10, u.stacks.glow + 1);
    // 光阴被动：每两手随机一门神通冷却 -1
    if (has(u, 'time_p') && u.acts % 3 === 0) { const ks = Object.keys(u.cds).filter((k) => u.cds[k] > 0); if (ks.length) u.cds[ks[Math.floor(rng() * ks.length)]] -= 1; }
    // 空间入道：每三手一层虚化
    if (u.ru && u.main === 'space' && u.acts % 3 === 0) addSt(u, 'void', 3);
    // 阵道合道：每 3 回合补盾
    if (u.he && u.main === 'array' && round() % 3 === 0 && u.flags.lastDomainRound !== round()) { u.flags.lastDomainRound = round(); shieldUp(u, defOf(u) * 2.8 * (u.flags.domainHalf ? 0.5 : 1)); }
    // 丹道合道：每两手净化一个负面
    if (u.he && u.main === 'pill' && u.acts % 2 === 0) cleanse(u, 1);
    // 选神通
    const tax = foe.he && foe.main === 'karma' ? 1.2 : 1;
    let cast = null;
    for (const id of u.order) {
      const sk = SKILL_BY_ID[id];
      if ((u.cds[id] || 0) > 0 || u.mp < sk.mp * tax * RULE.mpMul) continue;
      if (sk.when && !sk.when(ctx, u, foe)) continue;
      cast = sk; break;
    }
    if (cast) {
      u.mp -= cast.mp * tax * RULE.mpMul;
      u.cds[cast.id] = cast.cd;
      u.skillCasts++;
      say(u, `${u.name}施展「${cast.name}」`);
      if (cur && !cur.act) cur.act = cast.name;
      cast.use(ctx, u, foe);
      // 光阴入道：25% 重影
      if (u.ru && u.main === 'time' && rng() < 0.25 && foe.hp > 0) { say(u, '光阴重影，再来一次'); u.flags.echo = true; cast.use(ctx, u, foe); u.flags.echo = false; }
    } else {
      if (cur && !cur.act) cur.act = '普攻';
      hit(u, foe, 1, { tag: '普攻' });
      u.mp = Math.min(u.maxMp, u.mp + 120);
    }
    // 剑道合道：前 5 回合每手飞剑追击
    if (u.he && u.main === 'sword' && round() <= 5 && foe.hp > 0) hit(u, foe, 0.35 * (u.flags.domainHalf ? 0.5 : 1), { chain: true, tag: '飞剑' });
    // 星辰合道：第 5 回合起每手星辰齐射
    if (u.he && u.main === 'star' && round() >= 5 && foe.hp > 0) hit(u, foe, 0.8 * (u.flags.domainHalf ? 0.5 : 1), { chain: true, tag: '星辰齐射' });
    // 混沌合道：每 3 回合归墟震荡
    if (u.he && u.main === 'chaos' && round() % 3 === 0 && foe.hp > 0 && u.flags.hunRound !== round()) { u.flags.hunRound = round(); hit(u, foe, 1.2, { chain: true, tag: '归墟震荡' }); }
    // 光阴合道：每 4 回合连动一次
    if (u.he && u.main === 'time' && round() % 4 === 0 && u.flags.timeRound !== round() && foe.hp > 0) { u.flags.timeRound = round(); u.bar += 1000 * (u.flags.domainHalf ? 0.5 : 1); say(u, '时光长河倒卷，再动一手'); }
    // 护命丹
    for (const v of [u, foe]) {
      if (v.hp > 0 && v.pillsLeft > 0 && v.hp < v.maxHp * 0.35) { v.pillsLeft--; heal(v, v.maxHp * 0.12); cleanse(v, 1); say(v, `${v.name}服下护命丹`); }
    }
  }
}

/** 批量打：返回 a 的胜率和平均回合（不留战报，给机器人用）。 */
export function winRate(specA, specB, n = 200, seed = 'wr') {
  const fa = buildFighter(specA); const fb = buildFighter(specB);
  let w = 0; let rounds = 0; let time = 0;
  for (let i = 0; i < n; i++) {
    // 一半场次 B 先手（换边打）以抵消先后手
    const r = i % 2 ? fight(fb, fa, `${seed}|${i}`, { keepLog: false }) : fight(fa, fb, `${seed}|${i}`, { keepLog: false });
    const aWon = i % 2 ? !r.win : r.win;
    if (aWon) w++;
    rounds += r.rounds;
    if (r.reason === 'time') time++;
  }
  return { rate: w / n, rounds: rounds / n, timeRate: time / n };
}
