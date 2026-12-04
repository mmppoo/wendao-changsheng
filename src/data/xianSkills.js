/**
 * v10.3 十道法则的斗法数据：属性偏向、30 门神通（每道两门主动 + 一门被动）、双环克制、基础常数。
 * 入道质变、合道领域的效果写在 engine/xianFight.js（按主修判断）。改数要重跑 tests/fight-sim.mjs。
 */

/** 基础常数：同境界标准面板，每升一个大境 ×grow。 */
export const FIGHT_K = { hp: 6000, atk: 1000, def: 800, spi: 600, mp: 1000, spd: 100, grow: 1.06, daoji: 0.006 };

/**
 * 每重法则给的属性（主修全额、辅修六成）。百分比项：hp / atk / def / spi / mp / spd（spd 的 0.01 = 1 点遁速）；
 * 其余直接加：crit / cdmg / res / pen / blk / reg / eva / ls。
 */
export const LAW_FX = {
  sword: { atk: 0.045, crit: 0.015, pen: 0.02, spd: 0.02, domain: '万剑归宗域' },
  pill: { hp: 0.04, res: 0.015, reg: 0.03, domain: '九转金丹域' },
  array: { def: 0.07, hp: 0.02, blk: 0.02, domain: '混元两仪阵' },
  thunder: { atk: 0.04, crit: 0.014, cdmg: 0.035, domain: '天罚雷池' },
  space: { spd: 0.04, eva: 0.015, atk: 0.015, domain: '太虚裂隙' },
  time: { spd: 0.025, spi: 0.05, hp: 0.02, domain: '时光长河' },
  star: { atk: 0.025, mp: 0.05, reg: 0.02, domain: '周天星斗大阵' },
  karma: { spi: 0.07, atk: 0.035, hp: 0.02, res: 0.01, domain: '红尘因果网' },
  blood: { hp: 0.035, atk: 0.025, ls: 0.012, domain: '幽冥血海' },
  chaos: { hp: 0.02, atk: 0.02, def: 0.02, spi: 0.02, domain: '鸿蒙归墟界' },
};

/** 各道主修的整体强弱微调（机器人自动校准出来的，1 = 不调）：乘在主修者的气血和道攻上。 */
/** 主修合道（7 重）时再乘一层，单独校准合道领域的强弱。 */
export const LAW_TUNE_HE = { sword: 1.074, pill: 1.084, array: 0.877, thunder: 1.017, space: 1.007, time: 0.91, star: 1.055, karma: 0.995, blood: 1.005, chaos: 0.975 };
export const LAW_TUNE = { sword: 0.983, pill: 1.031, array: 1.018, thunder: 1.023, space: 0.97, time: 1.005, star: 0.999, karma: 1.001, blood: 0.963, chaos: 1.007 };

/** 双环：有形五道 雷→血→丹→剑→阵→雷；无形四道 空间→光阴→星辰→因果→空间；混沌不入环。 */
export const RING_COUNTER = { thunder: 'blood', blood: 'pill', pill: 'sword', sword: 'array', array: 'thunder', space: 'time', time: 'star', star: 'karma', karma: 'space' };
/** 每一组克制的增伤（按克制方的主修），机器人校准：机制上本来就很占便宜的几组给得少，机制上不占便宜的给得多。 */
export const RING_BONUS = { thunder: 0.97, star: 0.95, blood: 1.0, karma: 1.03, array: 1.02, sword: 1.08, pill: 1.22, space: 1.18, time: 1.14 };
export const RING_OF = { thunder: '有形', blood: '有形', pill: '有形', sword: '有形', array: '有形', space: '无形', time: '无形', star: '无形', karma: '无形', chaos: '混沌' };

const S = (law, n, o) => ({ id: `${law}_${n}`, law, ...o });

/** use(ctx, me, foe)：ctx 里有 hit / heal / shieldUp / addSt / stOf / markOn / dispel / cleanse / tryControl / say / atkOf / defOf / rng / round。 */
export const SKILLS = [
  // ---------- 剑道 ----------
  S('sword', 1, { name: '青萍剑诀', kind: 'active', need: 1, mp: 160, cd: 1, use: (c, u, f) => { c.hit(u, f, 1.6, { pen: 0.2, skill: true, tag: '青萍剑诀' }); } }),
  S('sword', 2, { name: '破阵剑罡', kind: 'active', need: 3, mp: 260, cd: 3, use: (c, u, f) => {
    c.hit(u, f, 2.1, { vsShield: 1.8, skill: true, tag: '破阵剑罡', onBreak: () => c.addSt(f, 'break', 2) });
    if (f.shield <= 0 && !c.stOf(f, 'break')) c.addSt(f, 'break', 1);
  } }),
  S('sword', 'p', { name: '剑心通明', kind: 'passive', need: 5, desc: '会心 +12%；每次会心叠一层剑意（道攻 +4%、穿透 +3%，最多 5 层）' }),
  // ---------- 丹道 ----------
  S('pill', 1, { name: '玄元固本诀', kind: 'active', need: 1, mp: 180, cd: 2, heal: true, when: (c, u) => u.hp < u.maxHp * 0.8, use: (c, u) => { c.heal(u, u.maxHp * 0.18); c.addSt(u, 'guard', 2, { pct: 0.12 }); } }),
  S('pill', 2, { name: '百草蚀心散', kind: 'active', need: 3, mp: 240, cd: 3, use: (c, u, f) => {
    c.hit(u, f, 0.9, { skill: true, tag: '百草蚀心散' });
    const cap = c.has(u, 'pill_p') ? 5 : 3;
    const cur = c.stOf(f, 'poison');
    const turns = u.he && u.main === 'pill' ? 6 : 3;
    c.addSt(f, 'poison', turns, { stacks: Math.min(cap, (cur ? cur.stacks : 0) + 1) });
    c.addSt(f, 'weak', 3, { pct: 0.12 });
  } }),
  S('pill', 'p', { name: '丹火护体', kind: 'passive', need: 5, desc: '丹毒最多 5 层；每场一次受致命伤锁血并回 20% 气血' }),
  // ---------- 阵道 ----------
  S('array', 1, { name: '玄武灵阵', kind: 'active', need: 1, mp: 180, cd: 2, when: (c, u) => u.shield < c.defOf(u) * 1.2, use: (c, u) => { c.shieldUp(u, c.defOf(u) * 2.2); c.addSt(u, 'blkUp', 2, { pct: 0.12 }); } }),
  S('array', 2, { name: '反震绝阵', kind: 'active', need: 3, mp: 250, cd: 3, use: (c, u, f) => { c.hit(u, f, 1.0, { skill: true, tag: '反震绝阵' }); c.addSt(u, 'reflect', 2, { pct: 0.2 }); c.addSt(f, 'cdmgDown', 2, { pct: 0.3 }); } }),
  S('array', 'p', { name: '周天阵眼', kind: 'passive', need: 5, desc: '御守 +12%；有护盾时每手回 120 法力、受伤 -15%' }),
  // ---------- 雷霆 ----------
  S('thunder', 1, { name: '九霄引雷', kind: 'active', need: 1, mp: 180, cd: 1, use: (c, u, f) => { c.hit(u, f, 1.7, { skill: true, tag: '九霄引雷' }); if (c.tryControl(u, f, 0.35)) { c.addSt(f, 'paralyze', 2); c.say(f, `${f.name}被雷麻痹`); } } }),
  S('thunder', 2, { name: '紫霄灭煞雷', kind: 'active', need: 3, mp: 280, cd: 3, use: (c, u, f) => {
    const healer = f.ls > 0.1 || c.stOf(f, 'guard') || f.shield > 0;
    c.hit(u, f, healer ? 2.85 : 2.5, { skill: true, tag: '紫霄灭煞雷' });
    if (healer) { c.dispel(u, f, 1); c.addSt(f, 'wound', 2, { pct: 0.25 }); if (f.shield > 0) f.shield *= 0.6; }
  } }),
  S('thunder', 'p', { name: '天雷淬体', kind: 'passive', need: 5, desc: '对麻痹或重伤的对手会心 +20%、会伤 +25%；驱散成功回 150 法力' }),
  // ---------- 空间 ----------
  S('space', 1, { name: '缩地成寸', kind: 'active', need: 1, mp: 150, cd: 2, use: (c, u, f) => { c.hit(u, f, 1.3, { skill: true, tag: '缩地成寸' }); c.addSt(u, 'evaUp', 2, { pct: 0.15 }); c.addSt(u, 'spdUp', 2, { val: 20 }); } }),
  S('space', 2, { name: '虚空放逐', kind: 'active', need: 3, mp: 260, cd: 4, use: (c, u, f) => {
    c.hit(u, f, 1.7, { skill: true, tag: '虚空放逐' });
    if (c.tryControl(u, f, 0.7)) {
      f.bar -= 350;
      f.stacks.glow = Math.floor(f.stacks.glow / 2);
      f.stacks.sword = Math.max(0, f.stacks.sword - 2);
      c.say(f, `${f.name}被放逐，行动退后、蓄势打散`);
    }
  } }),
  S('space', 'p', { name: '咫尺天涯', kind: 'passive', need: 5, desc: '开场行动条前置 25%；闪避后反击 90% 并回 100 法力' }),
  // ---------- 光阴 ----------
  S('time', 1, { name: '岁影迟滞', kind: 'active', need: 1, mp: 180, cd: 2, use: (c, u, f) => {
    c.hit(u, f, 1.35, { skill: true, tag: '岁影迟滞' });
    const ks = Object.keys(f.cds).filter((k) => f.cds[k] > 0);
    if (ks.length) f.cds[ks[0]] += 1;
    c.addSt(f, 'slow', 2, { pct: 0.15 });
  } }),
  S('time', 2, { name: '光阴倒流', kind: 'active', need: 3, mp: 300, cd: 4, use: (c, u, f) => {
    if (u.hp < u.maxHp * 0.6) { c.heal(u, u.maxHp * 0.22); c.say(u, `${u.name}光阴倒流，伤势回溯`); }
    else if (c.tryControl(u, f, 0.5)) { c.addSt(f, 'freeze', 1); c.say(f, `${f.name}被定在时光里`); }
    c.hit(u, f, 1.0, { skill: true, tag: '光阴倒流' });
  } }),
  S('time', 'p', { name: '刹那芳华', kind: 'passive', need: 5, desc: '每两手随机一门神通冷却 -1；对手每丢一手，自己增伤 +8%（最多 4 层）' }),
  // ---------- 星辰 ----------
  S('star', 1, { name: '引星聚势', kind: 'active', need: 1, mp: 160, cd: 1, use: (c, u, f) => { c.hit(u, f, 1.45, { skill: true, tag: '引星聚势' }); u.stacks.glow = Math.min(u.flags.glowCap || 10, u.stacks.glow + 2); } }),
  S('star', 2, { name: '周天星陨', kind: 'active', need: 3, mp: 320, cd: 4, when: (c, u) => u.stacks.glow >= 6 || u.hp < u.maxHp * 0.35, use: (c, u, f) => {
    const g = u.stacks.glow;
    c.hit(u, f, 1.8 + 0.24 * g, { pen: 0.03 * g, skill: true, tag: '周天星陨' });
    u.stacks.glow = u.ru && u.main === 'star' ? Math.ceil(g / 2) : 0;
  } }),
  S('star', 'p', { name: '星宿护主', kind: 'passive', need: 5, desc: '每手自动一层星辉；星辉 ≥5 时每 3 回合免疫一次控制' }),
  // ---------- 因果 ----------
  S('karma', 1, { name: '业火种因', kind: 'active', need: 1, mp: 170, cd: 2, use: (c, u, f) => { c.hit(u, f, 1.45, { sure: true, karma: true, skill: true, tag: '业火种因' }); c.markOn(u, f, 2); } }),
  S('karma', 2, { name: '因果清算', kind: 'active', need: 3, mp: 280, cd: 3, when: (c, u, f) => (c.stOf(f, 'mark')?.stacks || 0) >= 2, use: (c, u, f) => {
    let n = c.stOf(f, 'mark')?.stacks || 0;
    for (const k of ['poison', 'weak', 'break', 'paralyze', 'slow', 'wound', 'cdmgDown']) if (c.stOf(f, k)) n += 1;
    c.hit(u, f, 0.7 + 0.55 * n, { sure: true, karma: true, ignoreDefPct: 0.5, pierceShield: true, skill: true, tag: '因果清算' });
    if (f.st.mark) delete f.st.mark;
  } }),
  S('karma', 'p', { name: '善恶有报', kind: 'passive', need: 5, desc: '因果神通必中；受到会心时反给对方一层业因；单次伤害超过一成五气血的部分减三成' }),
  // ---------- 血海 ----------
  S('blood', 1, { name: '血煞斩', kind: 'active', need: 1, mp: 160, cd: 1, use: (c, u, f) => { u.hp -= u.hp * 0.06; c.hit(u, f, 1.65, { ls: 0.2, skill: true, tag: '血煞斩' }); c.addSt(f, 'wound', 2, { pct: u.he && u.main === 'blood' ? 0.5 : 0.35 }); } }),
  S('blood', 2, { name: '冥河血涌', kind: 'active', need: 3, mp: 250, cd: 3, use: (c, u, f) => {
    const lost = 1 - u.hp / u.maxHp;
    c.hit(u, f, 1.9 + 0.9 * lost, { ls: 0.15, skill: true, tag: '冥河血涌' });
    c.addSt(f, 'drained', 2, { pct: 0.1 });
  } }),
  S('blood', 'p', { name: '血海不枯', kind: 'passive', need: 5, desc: '吸血 +15%；气血低于一半时道攻 +18%' }),
  // ---------- 混沌 ----------
  S('chaos', 1, { name: '混沌初开', kind: 'active', need: 1, mp: 190, cd: 2, use: (c, u, f) => { c.hit(u, f, 1.5, { skill: true, tag: '混沌初开' }); c.addSt(u, 'steal', 2, { stat: c.rng() < 0.5 ? 'atk' : 'dmg' }); } }),
  S('chaos', 2, { name: '归墟吞灵', kind: 'active', need: 3, mp: 280, cd: 3, use: (c, u, f) => { c.hit(u, f, 2.0, { skill: true, tag: '归墟吞灵' }); c.dispel(u, f, 1); if (f.shield > 0) f.shield *= 0.7; u.mp = Math.min(u.maxMp, u.mp + 180); c.heal(u, u.maxHp * 0.1); } }),
  S('chaos', 'p', { name: '万法归一', kind: 'passive', need: 5, desc: '辅修属性 ×1.25；被控制命中 -15%' }),
];
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const LAW_SKILLS = {};
for (const s of SKILLS) (LAW_SKILLS[s.law] ||= []).push(s);

/**
 * 众仙流派：同样强弱的仙家，属性偏向不同。atk/hp/def/spi 是乘数，spd/eva/res/crit/blk/pen 是加数。
 * mains：这一流派常修的主修（挑主修时优先从里面挑）。各流派总体强弱由 tests/fight-sim.mjs 校准到相近。
 */
export const NPC_ARCHES = [
  { id: 'gong', name: '攻伐', mains: ['sword', 'thunder', 'blood', 'star'], mod: { atk: 1.22, hp: 0.9, def: 0.85, crit: 0.06, pen: 0.06 } },
  { id: 'shou', name: '坚守', mains: ['array', 'pill', 'chaos', 'blood'], mod: { atk: 0.86, hp: 1.12, def: 1.22, blk: 0.06, res: 0.05 } },
  { id: 'ji', name: '迅捷', mains: ['space', 'time', 'sword', 'thunder'], mod: { atk: 1.0, hp: 0.92, def: 0.92, spd: 16, eva: 0.045 } },
  { id: 'shu', name: '术法', mains: ['karma', 'time', 'chaos', 'star'], mod: { atk: 1.02, hp: 1.04, spi: 1.5, res: 0.08 } },
  { id: 'jun', name: '均衡', mains: null, mod: { atk: 1.04, hp: 1.05, def: 1.02 } },
];
export const NPC_ARCH_BY_ID = Object.fromEntries(NPC_ARCHES.map((a) => [a.id, a]));
