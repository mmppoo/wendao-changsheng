import test from 'node:test';
import assert from 'node:assert/strict';
import * as X from '../src/engine/xian.js';
import { simulate } from './xian-sim.mjs';
import { mergeMeta } from '../src/engine/save.js';
import { cloudAhead } from '../src/engine/cloud.js';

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

test('v10 仙界：破境条件是「离开这一境」的条件，圣人要先当过天将', () => {
  const x = X.createXian({ now: T0, laws: { sword: 5, thunder: 5, time: 5, space: 5, chaos: 5, star: 5 } });
  x.realm = 2; x.layer = 3; x.dx = X.layerNeed(x);
  let g = X.gateStatus(x);
  assert.equal(g.ok, false);
  assert.deepEqual(g.missing, ['当过天将以上']);
  assert.equal(X.breakthrough(x, T0).ok, false);
  // 天将最低要圣人境，所以圣人境就能去争天将，不会卡死
  assert.equal(X.COURT_RANKS[7].minRealm, 2);
  x.court.best = 7;
  const r = X.breakthrough(x, T0);
  assert.equal(r.ok, true);
  assert.equal(X.realmName(x), '天尊初期');
  // 三个职位门槛都满足「职位最低境界 ≤ 门槛所在境」
  X.XIAN_REALMS.forEach((realm, i) => {
    if (realm.gate?.rank) assert.ok(X.COURT_RANKS[realm.gate.rank].minRealm <= i, `${realm.name}的职位门槛会卡死`);
  });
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

test('v10 仙界：节奏——每天上线做满约一年修满，隔天约两倍，不会卡死', () => {
  const a = simulate({ every: 1 });
  assert.ok(a.days >= 365 && a.days <= 400, `每天上线 ${a.days} 天`);
  const b = simulate({ every: 2, maxDays: 1400 });
  assert.ok(b.days >= a.days * 1.7, `隔天上线 ${b.days} 天`);
  // 各司都能修满
  for (const o of X.OFFICES) {
    for (const seed of [1, 42, 31337]) {
      const r = simulate({ every: 1, office: o.id, seed, maxDays: 700 });
      assert.ok(r.days && r.days >= 360 && r.days <= 420, `${o.name} 种子 ${seed}：${r.days} 天（最快也要一年左右）`);
    }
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

test('v10.0.2 神庭众仙够强：末位要修到本品门槛之上才有把握，神庭之主修满一年也很难', () => {
  const x = X.createXian({ now: T0, name: '我', laws: {} });
  const lawsAt = (pts) => { const ids = Object.keys(x.laws); x.laws = Object.fromEntries(ids.map((k, i) => [k, Math.min(7, Math.floor(pts / ids.length) + (i < pts % ids.length ? 1 : 0))])); };
  // 刚到圣人初期去打天将末位：吃力
  x.realm = 2; x.layer = 0; lawsAt(36);
  const tj = X.npcOf(x, `7:${X.COURT_RANKS[7].seats - 1}`);
  assert.ok(X.winChance(X.playerPower(x, 'challenge'), tj.power) < 0.35, '刚入圣人就能稳赢天将');
  // 圣人圆满去打：五五开上下（破境门槛不至于卡死）
  x.layer = 3; lawsAt(40);
  assert.ok(X.winChance(X.playerPower(x, 'challenge'), tj.power) > 0.4, '圣人圆满还打不过天将末位');
  // 无极圆满、七道合道：挑神庭之主仍难
  x.realm = 9; x.layer = 3; lawsAt(55);
  const zhu = X.npcOf(x, '1:0');
  const p = X.winChance(X.playerPower(x, 'challenge'), zhu.power);
  assert.ok(p < 0.25 && p > 0.03, `神庭之主胜率 ${p}`);
});
