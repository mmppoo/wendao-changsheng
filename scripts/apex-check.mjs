// 理论满配仙身 vs 顶端仙家：真打胜率（两边轮流先手，玩家挑最克对手的主修、辅修、器灵）。
// 用法：node scripts/apex-check.mjs [场数]            —— 报现在各顶端对手的胜率
//       node scripts/apex-check.mjs cal               —— 按目标胜率反推 APEX_MULT
//       BOT=存档.json node scripts/apex-check.mjs     —— 换成某个机器人存档的面板来打
import fs from 'node:fs';
import { npcOf, levelSpec, playerSpec, ceilingSpec, apexSpec, LAW_HE } from '../src/engine/xian.js';
import { winRate } from '../src/engine/xianFight.js';
import { towerFoe } from '../src/engine/xianCraft.js';
import { LAWS } from '../src/data/realms.js';

const ids = LAWS.map((l) => l.id);
const SPIRITS = ['poyue', 'xuanjia', 'jingxin', 'gongming', 'taxu'];
const pairs = (a) => a.flatMap((p, i) => a.slice(i + 1).map((q) => [p, q]));
/** 吃满临时药力：极品紫霄战灵丹 + 引路人助战。 */
export { FIGHT_EAT_MAX as EAT } from '../src/engine/xian.js';
import { FIGHT_EAT_MAX as EAT } from '../src/engine/xian.js';

let base = null; // null = 理论满配；否则是机器人面板（主修、辅修、器灵照样让它挑）
function me(main, subs, sp, eat) {
  if (!base) return ceilingSpec({ main, subs, spirits: sp, extra: eat ? EAT : 0 });
  const laws = base.laws;
  return { ...base, main, subs: subs.filter((q) => (laws[q] || 0) > 0), order: [], perm: base.perm + (eat ? EAT : 0), spirits: sp.map((id) => ({ id, lv: 5 })) };
}
/** 对一个对手挑最优的主修 / 辅修 / 器灵（先粗筛再细打），返回胜率。 */
export function bestVs(foe, { eat = false, n = 200 } = {}) {
  const sp0 = ['poyue', 'xuanjia'];
  const cands = [];
  for (const m of ids) for (const s of pairs(ids.filter((q) => q !== m))) cands.push({ m, s });
  const top = cands.map((c) => ({ ...c, r: winRate(me(c.m, c.s, sp0, eat), foe, 24, 'scr').rate })).sort((a, b) => b.r - a.r).slice(0, 10);
  let best = null;
  for (const c of top) for (const sp of pairs(SPIRITS)) {
    const r = winRate(me(c.m, c.s, sp, eat), foe, 40, 'sp').rate;
    if (!best || r > best.r) best = { ...c, sp, r };
  }
  return { ...best, rate: winRate(me(best.m, best.s, best.sp, eat), foe, n, 'final').rate };
}

const ramp = Number(process.env.RAMP ?? 1);
const X = (seed) => ({ seed, craft: { since: 0 }, lastSeen: ramp * 45 * 86400000 });
/** 每道主修的顶端仙家各打一遍：返回 { 主修: 胜率 }。who：lord 神庭之主 / head 四御首席 / tail 四御末席。 */
export async function apexTable(who = 'lord', { eat = true, n = 120 } = {}) {
  const { APEX_MAINS } = await import('../src/engine/xian.js');
  const o = {};
  for (const mn of APEX_MAINS) o[mn] = bestVs(apexSpec({ main: mn, lord: who === 'lord', pos: who === 'head' ? 1 : 0 }), { eat, n }).rate;
  return o;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.env.BOT) { const bx = JSON.parse(fs.readFileSync(process.env.BOT, 'utf8')); base = { ...playerSpec(bx, 'challenge'), name: '机器人' }; console.log(`用机器人面板：境界 ${base.level}，永久加成 ${base.perm.toFixed(2)}`); }
  if (process.argv[2] === 'cal') {
    // 每道主修各自反推：理论满配（吃满药）挑最克它的打法，胜率落到目标
    const { APEX_MAINS } = await import('../src/engine/xian.js');
    const out = {};
    for (const mn of APEX_MAINS) {
      out[mn] = [0.4, 0.3, 0.2].map((target) => {
        let lo = 0.6; let hi = 2.2;
        for (let i = 0; i < 11; i++) { const mid = (lo + hi) / 2; if (bestVs(apexSpec({ main: mn, mult: mid }), { eat: true, n: 160 }).rate > target) lo = mid; else hi = mid; }
        return +((lo + hi) / 2).toFixed(3);
      });
      console.log(mn, JSON.stringify(out[mn]));
    }
    console.log(JSON.stringify(out));
  } else {
    const N = Number(process.argv[2] || 200);
    const x = X(20261204);
    const foes = [
      ['神庭之主', npcOf(x, '1:0').spec], ['四御·首席', npcOf(x, '2:0').spec], ['四御·次席', npcOf(x, '2:1').spec],
      ['四御·末席', npcOf(x, '2:3').spec], ['五方帝君·首席', npcOf(x, '3:0').spec], ['五方帝君·末席', npcOf(x, '3:4').spec],
      ['镇魔塔 500 层', towerFoe(x, 500).spec], ['无极圆满普通仙家', levelSpec(9.75, { ramp, seed: 'plain' })],
    ];
    console.log(`场数 ${N}，仙家装备进度 ${ramp}`);
    for (const [name, f] of foes) {
      const a = bestVs(f, { n: N }); const b = bestVs(f, { eat: true, n: N });
      console.log(`${name.padEnd(9, '　')} 常态 ${(a.rate * 100).toFixed(0).padStart(3)}%  吃满药 ${(b.rate * 100).toFixed(0).padStart(3)}%   （${a.m}+${a.s.join('/')}，${a.sp.join('/')}）`);
    }
  }
}
