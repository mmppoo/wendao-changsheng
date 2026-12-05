import test from 'node:test';
import assert from 'node:assert/strict';
import * as X from '../src/engine/xian.js';
import { simulate } from './xian-sim.mjs';
import { mergeMeta } from '../src/engine/save.js';
import { cloudAhead } from '../src/engine/cloud.js';
import * as C from '../src/engine/xianCraft.js';

const T0 = new Date(2026, 11, 5, 9, 0, 0).getTime();

test('v10 仙界：证道带五道圆满法则进仙界，老存档没记录也补齐五道', () => {
  const a = X.createXian({ now: T0, name: '许松年', laws: { sword: 5, thunder: 5, time: 5, space: 5, chaos: 5, star: 3 } });
  assert.equal(X.fullLawCount(a), 5);
  assert.equal(a.laws.star, 3);
  assert.equal(a.mainLaw, 'star', '主修默认挑没圆满里最高的那道');
  const b = X.createXian({ now: T0, name: '老玩家', laws: {} });
  assert.equal(X.fullLawCount(b), 5);
  assert.equal(X.realmName(b), '准圣初期');
});

test('v10 仙界：天时最多攒 24 小时，零头留着，往回拨时间什么都不给', () => {
  const x = X.createXian({ now: T0, laws: {} });
  assert.equal(X.claimTianshi(x, T0 + 30 * 60000).ok, false, '不满一小时不给');
  const r1 = X.claimTianshi(x, T0 + 2.5 * X.HOUR);
  assert.equal(r1.hours, 2);
  assert.equal(r1.dx, Math.round(2 * X.FEN * 1.1), '天兵加速 ×1.1');
  assert.equal(x.tianshiAt, T0 + 2 * X.HOUR, '半小时零头留着');
  const r2 = X.claimTianshi(x, T0 + 5 * X.DAY);
  assert.equal(r2.hours, 24, '离线五天也只算 24 小时');
  // 往回拨
  const before = x.dxTotal;
  const r3 = X.claimTianshi(x, T0 + 2 * X.DAY);
  assert.equal(r3.ok, false);
  assert.equal(x.dxTotal, before);
});

test('v10 仙界：差事每天三趟，日期往回拨按用完算', () => {
  const x = X.createXian({ now: T0, laws: {} });
  for (let i = 0; i < 3; i++) assert.equal(X.doChore(x, T0 + i * 1000).ok, true);
  assert.equal(X.doChore(x, T0 + 5000).ok, false);
  const nextDay = T0 + X.DAY;
  assert.equal(X.doChore(x, nextDay).ok, true, '第二天重置');
  // 把日期拨回前一天（时间也回去了一天以上）：touch 不通过
  assert.equal(X.doChore(x, T0 + 10000).ok, false);
  // 同一时刻 dayState 遇到更晚的日期记录也按锁住算
  const y = X.createXian({ now: T0, laws: {} });
  y.day = { date: '2099-01-01' };
  assert.equal(X.dayState(y, T0).locked, true);
});

test('v10.3 破境四道门槛：当过天将、镇魔塔层数，最后渡天劫（要渡劫丹，输了调息一天、叠劫韵）', () => {
  const x = X.createXian({ now: T0, laws: { sword: 5, thunder: 5, time: 5, space: 5, chaos: 5, star: 5 } });
  x.realm = 2; x.layer = 3; x.dx = X.layerNeed(x);
  let g = X.gateStatus(x);
  assert.equal(g.ok, false);
  assert.deepEqual(g.missing, ['镇魔塔 125 层', '当过天将以上', '三灾圣劫']);
  assert.equal(X.breakthrough(x, T0).ok, false);
  assert.equal(X.realmTrial(x, T0).ok, false, '别的门槛没满足不能渡劫');
  assert.equal(X.COURT_RANKS[7].minRealm, 2);
  x.court.best = 7;
  x.craft.tower.best = 125;
  assert.match(X.realmTrial(x, T0).reason, /渡劫丹/);
  // 渡劫：找一个会输的种子和一个会赢的种子
  x.craft.bag = { 'dujie:1': 30 };
  let t = T0;
  let lost = false;
  for (let i = 0; i < 30 && !x.trials.jie2; i++) {
    const r = X.realmTrial(x, t);
    assert.ok(r.ok, r.reason);
    if (!r.win) {
      lost = true;
      assert.ok(x.jie.stacks >= 1);
      assert.equal(X.realmTrial(x, t + 3600000).ok, false, '调息未满不能再渡');
      t += X.JIE_COOLDOWN_MS + 1000;
    }
  }
  assert.ok(x.trials.jie2, '三十颗渡劫丹也渡不过');
  assert.equal(x.jie.stacks, 0, '渡过后劫韵清零');
  const r = X.breakthrough(x, t);
  assert.equal(r.ok, true, r.reason);
  assert.equal(X.realmName(x), '天尊初期');
  X.XIAN_REALMS.forEach((realm, i) => {
    if (realm.gate?.rank) assert.ok(X.COURT_RANKS[realm.gate.rank].minRealm <= i, `${realm.name}的职位门槛会卡死`);
  });
  void lost;
});

test('v10.3 老存档：旧版混元、天尊、太初、太极试炼过了，算对应天劫渡过', () => {
  const x = X.createXian({ now: T0 });
  x.trials = { hunyuan: 123, tianzun: 456 };
  X.normalizeXian(x);
  assert.equal(x.trials.jie1, 123);
  assert.equal(x.trials.jie3, 456);
});
test('v10 仙界：挑战赢了换位，座位表只记改动；守位输了也只是换位不掉境界', () => {
  const x = X.createXian({ now: T0, name: '我', laws: {} });
  x.realm = 2; x.layer = 3;
  const tg = X.challengeTargets(x, T0);
  assert.equal(tg.rank, 7);
  assert.ok(tg.list.length >= 3);
  // 强行让我很强，必赢
  x.laws = Object.fromEntries(Object.keys(x.laws).map((k) => [k, 7]));
  const key = tg.list[tg.list.length - 1].key;
  const r = X.challenge(x, key, T0 + 1000);
  assert.equal(r.ok, true);
  assert.equal(r.win, true);
  assert.equal(x.court.mine, key);
  assert.equal(x.court.best, 7);
  assert.equal(Object.keys(x.court.seats).length, 0, '我原来是天兵，被挤下去的 NPC 降为天兵，不占座位表');
  assert.equal(X.rankInfo(x).name, '天将');
  // 再往上挑一品
  x.realm = 3;
  const tg2 = X.challengeTargets(x, T0 + 2000);
  const r2 = X.challenge(x, tg2.list[0].key, T0 + 2000);
  assert.equal(r2.win, true);
  assert.equal(x.court.seats[key], tg2.list[0].key, '被我挤下来的地煞坐到我原来的天将座位');
  // 守位：把我变弱，过几天回来结算
  x.laws = Object.fromEntries(Object.keys(x.laws).map((k) => [k, 0]));
  x.realm = 3; x.layer = 0;
  let lost = false;
  for (let d = 1; d < 30 && !lost; d++) {
    const out = X.resolveDefenses(x, T0 + d * X.DAY);
    if (out.some((o) => !o.win)) lost = true;
  }
  assert.equal(lost, true, '很弱时守不住');
  assert.equal(x.realm, 3, '输了不掉境界');
  assert.ok(X.rankOf(x) >= 7);
});

test('v10 仙界：每天挑战三次，斗部多一次，输了冷却', () => {
  const x = X.createXian({ now: T0, laws: {} });
  x.realm = 2;
  assert.equal(X.challengeStatus(x, T0).max, 3);
  x.office = 'doubu';
  assert.equal(X.challengeStatus(x, T0).max, 4);
  x.office = null;
  x.laws = Object.fromEntries(Object.keys(x.laws).map((k) => [k, 0]));
  const tg = X.challengeTargets(x, T0);
  const r = X.challenge(x, tg.list[0].key, T0 + 1000);
  assert.equal(r.ok, true);
  if (!r.win) assert.equal(X.challenge(x, tg.list[0].key, T0 + 2000).ok, false, '刚输过要冷却');
});

test('v10 仙界：合并两份存档取进度多的，次数取大，读旧档不倒退也不能重复领', () => {
  const old = X.createXian({ now: T0, name: '我', laws: {} });
  const cur = JSON.parse(JSON.stringify(old));
  X.addDx(cur, 5000);
  X.doChore(cur, T0 + 1000); X.doChore(cur, T0 + 2000);
  X.claimSalary(cur, T0 + 3000);
  const m = X.mergeXian(old, cur);
  assert.equal(m.dxTotal, cur.dxTotal);
  assert.equal(m.layer, cur.layer);
  assert.equal(m.day.chores, 2);
  assert.equal(m.day.salary, true);
  // 走 mergeMeta：旧档在前也不会把新进度盖掉
  const metaOld = { runs: 3, xian: old };
  const metaNew = { runs: 3, xian: cur };
  const mm = mergeMeta(metaOld, metaNew);
  assert.equal(mm.xian.dxTotal, cur.dxTotal);
  assert.equal(mm.xian.day.chores, 2);
});

test('v10 仙界：只在仙界有进度时，云端也算「进度更多」', () => {
  assert.equal(cloudAhead({ runs: 3, karma: 10, n: 1, cycle: 2, xd: 900 }, { runs: 3, karma: 10, n: 1, cycle: 2, xd: 100 }), true);
  assert.equal(cloudAhead({ runs: 3, karma: 10, n: 1, cycle: 2, xd: 100 }, { runs: 3, karma: 10, n: 1, cycle: 2, xd: 900 }), false);
});

test('v10.3 仙界：节奏——全勤一年在鸿蒙、约九百五十天修满（四御、神庭之主比满配还强，抢不到高位加速），隔天约两倍，不会卡死', () => {
  const a = simulate({ every: 1, maxDays: 1100 });
  assert.ok(a.days >= 880 && a.days <= 1000, `每天上线 ${a.days} 天`);
  assert.ok(a.reach['鸿蒙'] <= 365 && a.reach['太初'] > 365, `满一年应在鸿蒙：鸿蒙 ${a.reach['鸿蒙']}、太初 ${a.reach['太初']}`);
  const b = simulate({ every: 2, maxDays: 2400 });
  assert.ok(b.days >= a.days * 1.7, `隔天上线 ${b.days} 天`);
  // 各司都能修满（不卡死）
  for (const o of X.OFFICES) {
    const r = simulate({ every: 1, office: o.id, seed: 42, maxDays: 1100 });
    assert.ok(r.days && r.days >= 880 && r.days <= 1040, `${o.name}：${r.days} 天`);
  }
});
test('v10 仙界：守位一次最多两场，反复打开面板不会追着补算', () => {
  const x = X.createXian({ now: T0, name: '我', laws: {} });
  x.realm = 3; x.court.mine = '7:300'; x.court.best = 7; x.court.protectUntil = 0; x.court.defendedAt = T0;
  const later = T0 + 10 * X.DAY;
  const first = X.resolveDefenses(x, later);
  assert.ok(first.length <= 2);
  assert.equal(X.resolveDefenses(x, later + 1000).length, 0, '同一时刻再打开不再结算');
  assert.equal(X.resolveDefenses(x, later + 2 * X.HOUR).length, 0, '不到 8 小时不来人');
});

test('v10 仙界：只赢了一场挑战（道行没变）时，合并也不会把官位退回去', () => {
  const pre = X.createXian({ now: T0, name: '我', laws: {} });
  pre.realm = 2; pre.layer = 3;
  pre.laws = Object.fromEntries(Object.keys(pre.laws).map((k) => [k, 7]));
  const post = JSON.parse(JSON.stringify(pre));
  const tg = X.challengeTargets(post, T0 + 5000);
  const r = X.challenge(post, tg.list[tg.list.length - 1].key, T0 + 5000);
  assert.equal(r.win, true);
  assert.equal(pre.dxTotal, post.dxTotal);
  for (const m of [X.mergeXian(pre, post), X.mergeXian(post, pre), mergeMeta({ xian: pre }, { xian: post }).xian]) {
    assert.equal(m.court.mine, post.court.mine);
    assert.equal(m.day.challenges, 1);
  }
});

test('v10.3 神庭众仙够强（真打斗法）：刚入圣人打天将末位吃力，圆满能打；无极圆满挑神庭之主仍难', () => {
  const x = X.createXian({ now: T0, name: '我', laws: {} });
  const setAt = (level) => { const sp = X.levelSpec(level, { seed: 'me', main: 'sword' }); x.laws = { ...sp.laws }; x.dao = { main: sp.main, subs: sp.subs }; };
  x.craft.bag = { 'humin:1': 2 }; // 带着护命丹（众仙也带）
  const wr = (spec, n = 40) => { let w = 0; for (let i = 0; i < n; i++) if (X.duel(X.playerSpec(x, 'challenge'), spec, `t${i}`).win) w++; return w / n; };
  // 天将末尾六席，各打 12 场取平均（不同仙家主修不同，有的克你有的被你克）
  const tail = Array.from({ length: 6 }, (_, i) => X.npcOf(x, `7:${X.COURT_RANKS[7].seats - 1 - i}`));
  const avg = () => tail.reduce((a2, n) => a2 + wr(n.spec, 12), 0) / tail.length;
  x.realm = 2; x.layer = 0; setAt(2);
  const p0 = avg();
  assert.ok(p0 < 0.5, `刚入圣人就能稳赢天将（${p0}）`);
  x.layer = 3; setAt(2.75);
  const p1 = avg();
  assert.ok(p1 > p0 + 0.15 && p1 > 0.45, `圣人圆满还打不过天将末位（${p0} → ${p1}）`);
  x.realm = 9; x.layer = 3; setAt(9.75);
  const p = wr(X.npcOf(x, '1:0').spec);
  assert.ok(p < 0.05, `普通无极圆满挑神庭之主胜率 ${p}`);
});

test('v10.2.2 神庭之主、四御比理论满配还强（众仙也吃满药）：满配吃满药、挑最克它的道来打，也只是偶尔能赢', async () => {
  const { bestVs, apexTable } = await import('../scripts/apex-check.mjs');
  // 八道主修的神庭之主各打一遍：最好打的那位也压在三成半以下，最难的也不是零
  const lord = await apexTable('lord', { n: 120 });
  for (const [mn, r] of Object.entries(lord)) assert.ok(r <= 0.3 && r >= 0.06, `理论满配（吃满药）打${mn}道神庭之主 ${r}`);
  const head = await apexTable('head', { n: 80 });
  for (const [mn, r] of Object.entries(head)) assert.ok(r <= 0.42, `理论满配打${mn}道四御首席 ${r}`);
  const tail = await apexTable('tail', { n: 80 });
  for (const [mn, r] of Object.entries(tail)) assert.ok(r <= 0.56, `理论满配打${mn}道四御末席 ${r}`);
  // 不吃药的满配更难
  const w = { seed: 20261204, craft: { since: 0 }, lastSeen: 45 * X.DAY };
  assert.ok(bestVs(X.npcOf(w, '1:0').spec, { n: 120 }).rate <= 0.2, '理论满配（不吃药）打神庭之主');
});

// ---------- v10.1 规则漏洞修补 ----------
test('修补：破境后多出的道行不再吃第二遍追赶加速', () => {
  const x = X.createXian({ now: T0, name: '追', laws: { sword: 5, thunder: 5, time: 5, space: 5, chaos: 5, star: 5 } });
  const now = X.CATCHUP_RELEASE + 300 * X.DAY; // 前两成已到鸿蒙，落后五境，追赶 +100%
  x.lastSeen = now;
  assert.equal(X.catchupInfo(x, now).mul, 1);
  x.layer = 3; x.trials.jie0 = 1; x.craft.tower.best = 25;
  x.dx = X.layerNeed(x) + 1000;
  x.dxTotal = 50000;
  assert.equal(X.breakthrough(x, now).ok, true);
  assert.equal(x.dx, 1000, '多出的 1000 原样带过去');
  assert.equal(x.dxTotal, 50000, '累计道行不凭空变多');
});

test('修补：挑战报一个不存在的座位不记司绩', () => {
  const x = X.createXian({ now: T0, name: '斗', laws: {} });
  x.office = 'doubu'; x.realm = 2;
  for (let i = 0; i < 3; i++) assert.equal(X.challenge(x, '7:99999', T0 + i * 1000).ok, false);
  assert.equal(X.challenge(x, '7:1.5', T0 + 5000).ok, false, '小数座位也不认');
  assert.equal(X.dutyStatus(x, T0).today, 0);
  assert.equal(X.challengeStatus(x, T0).used, 0);
});

test('修补：手机时间往回拨一周只看一眼司务，本周司绩不清零', () => {
  const x = X.createXian({ now: T0, name: '司', laws: {} });
  x.office = 'doubu';
  for (let i = 0; i < 3; i++) X.sijiAdd(x, 'challenge', T0);
  assert.equal(X.dutyStatus(x, T0).week, 3);
  X.dutyStatus(x, T0 - 8 * X.DAY);
  assert.equal(X.dutyStatus(x, T0).week, 3);
  assert.equal(X.dutyStatus(x, T0 + 7 * X.DAY).last, 3, '真到下一周照常结转');
});

test('修补：两台手机合并，另一台服掉的永久丹、悟道丹这边丹囊里要扣掉，每周次数也取大', () => {
  const a = X.createXian({ now: T0, name: '合', laws: {}, seed: 42 });
  a.realm = 1;
  a.craft.bag = { 'guyuan:1': 3, 'qingxin:2': 2 };
  a.dx = 1000; a.dxTotal = 1000; // a 进度多，做底
  const b = JSON.parse(JSON.stringify(a));
  b.dx = 10; b.dxTotal = 10;
  for (let i = 0; i < 3; i++) assert.equal(C.usePill(b, 'guyuan', T0 + 1000 + i).ok, true);
  assert.equal(C.usePill(b, 'qingxin', T0 + 2000).ok, true);
  for (const m of [X.mergeXian(a, b), X.mergeXian(b, a)]) {
    assert.equal(m.craft.used.guyuan, 3, '服过的颗数不丢');
    assert.equal(X.bagCount(m, 'guyuan'), 0, '那三颗已经服掉了，不能再服一遍');
    assert.equal(X.bagCount(m, 'qingxin'), 1, '悟道丹这周服掉的一颗也扣掉');
    assert.equal(m.craft.week.guyuan, 3, '本周已服 3 颗');
    m.craft.bag['guyuan:1'] = 5;
    assert.equal(C.usePill(m, 'guyuan', T0 + 9000).ok, false, '本周上限照样卡住');
  }
});

test('修补：仙界的一天按北京时间算，手机切时区不能把明天的次数提前用掉再回来重领', () => {
  const old = process.env.TZ;
  try {
    const t = Date.UTC(2026, 11, 5, 12, 0, 0); // 北京 12-05 20:00
    const keys = ['Asia/Shanghai', 'Pacific/Kiritimati', 'America/Los_Angeles'].map((tz) => {
      process.env.TZ = tz;
      return X.dayState(X.createXian({ now: t, laws: {} }), t).date;
    });
    assert.deepEqual(keys, ['2026-12-05', '2026-12-05', '2026-12-05']);
    assert.equal(X.cnDateKey(Date.UTC(2026, 11, 5, 16, 0, 0)), '2026-12-06', '北京零点换日');
  } finally {
    if (old === undefined) delete process.env.TZ; else process.env.TZ = old;
  }
});
test('参悟方向那道合道后，领悟自动改进下一道，不白白浪费', () => {
  const x = X.createXian({ now: Date.UTC(2026, 11, 6), name: '测', laws: { sword: 5, thunder: 5, time: 5, space: 5, chaos: 5 }, mainLaw: 'sword' });
  x.laws.sword = X.LAW_HE;
  x.mainLaw = 'sword';
  const r = X.addLawExp(x, 500);
  assert.ok(r.gained > 0, '领悟白白浪费了');
  assert.notEqual(x.mainLaw, 'sword');
  // 明确指定某道时不改参悟方向
  const y = X.createXian({ now: Date.UTC(2026, 11, 6), name: '测', laws: { sword: 5, thunder: 5 }, mainLaw: 'thunder' });
  y.mainLaw = 'thunder';
  X.addLawExp(y, 100, 'sword');
  assert.equal(y.mainLaw, 'thunder');
});
