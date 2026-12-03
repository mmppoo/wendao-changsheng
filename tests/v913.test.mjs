import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine/game.js';
import { checkinStatus, claimCheckin, claimCheckinAdBonus, dailyLifeSpec, recordDailyLife, dailyLifeBest, prevDayKey } from '../src/engine/daily.js';
import { ROOTS } from '../src/data/roots.js';
import { ORIGINS } from '../src/data/origins.js';
import { GOLDEN_FINGERS } from '../src/data/golden_fingers.js';

const POOLS = { roots: ROOTS, origins: ORIGINS, goldenFingers: GOLDEN_FINGERS };

test('v9.13 签到：七天一轮 1/1/2/2/2/3/4，同一天只领一次，断签重来，日期回拨不能重领，看视频每天加领一次', () => {
  const meta = { karmaPoints: 0 };
  const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08'];
  const got = days.map((d) => claimCheckin(meta, d).amount);
  assert.deepEqual(got, [1, 1, 2, 2, 2, 3, 4, 1]);
  assert.equal(meta.karmaPoints, 16);
  assert.equal(claimCheckin(meta, '2026-12-08').ok, false, '同一天不能再领');
  assert.equal(checkinStatus(meta, '2026-12-05').claimed, true, '日期回拨算已领');
  assert.equal(claimCheckin(meta, '2026-12-05').ok, false);
  assert.equal(checkinStatus(meta, '2026-12-10').streak, 1, '断了一天从头算');
  assert.equal(claimCheckinAdBonus(meta, '2026-12-08').ok, true);
  assert.equal(claimCheckinAdBonus(meta, '2026-12-08').ok, false);
  assert.equal(claimCheckinAdBonus(meta, '2026-12-10').ok, false, '没签到不能加领');
  assert.equal(prevDayKey('2026-03-01'), '2026-02-28');
  assert.equal(prevDayKey('2027-01-01'), '2026-12-31');
});

test('v9.13 今日一世：同一天开局人人相同、换一天会变；成绩当天首次给轮回点，只记最高分，最多留十四天', () => {
  const a = dailyLifeSpec('2026-12-03', POOLS);
  assert.deepEqual(dailyLifeSpec('2026-12-03', POOLS), a);
  const specs = new Set(['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'].map((d) => JSON.stringify(dailyLifeSpec(d, POOLS))));
  assert.ok(specs.size >= 3);
  assert.ok(ROOTS.some((r) => r.id === a.rootId) && ORIGINS.some((o) => o.id === a.originId) && GOLDEN_FINGERS.some((g) => g.id === a.goldenFingerId));
  const meta = { karmaPoints: 0 };
  const r1 = recordDailyLife(meta, '2026-12-03', 64);
  assert.equal(r1.first, true);
  assert.equal(r1.reward, 3);
  const r2 = recordDailyLife(meta, '2026-12-03', 80);
  assert.equal(r2.reward, 0);
  assert.equal(dailyLifeBest(meta, '2026-12-03'), 80);
  recordDailyLife(meta, '2026-12-03', 10);
  assert.equal(dailyLifeBest(meta, '2026-12-03'), 80, '低分不覆盖');
  for (let i = 1; i <= 20; i++) recordDailyLife(meta, `2026-11-${String(i).padStart(2, '0')}`, i);
  assert.equal(meta.dailyLife.history.length, 14);
  assert.equal(meta.karmaPoints, 3 + 20 * 2);
});

test('v9.13 今日一世走到结局：记成绩、结局页写明', () => {
  const g = new Game();
  const spec = dailyLifeSpec('2026-12-03', POOLS);
  g.newRun({ ...spec, dailyDate: '2026-12-03' });
  assert.equal(g.state.flags.dailyLife, '2026-12-03');
  g.state.char.age = g.state.char.lifespan + 1;
  g.finishEnding('e_old_age', { kind: 'old_age' });
  const rep = g.state.endingReport;
  assert.ok(rep.daily && rep.daily.first);
  assert.ok(g.currentText().includes('今日一世'));
  assert.ok(dailyLifeBest(g.state.meta, '2026-12-03') != null);
});

test('v9.13 洞府积蓄：离开半小时以上才记，最多十二小时；领了涨修为灵石、不耗寿元；时间回拨不算；看视频走广告', () => {
  const g = new Game();
  g.newRun({ seed: 5, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  const s = g.state;
  s.scene = { id: 'hub', result: null };
  const t0 = 1_800_000_000_000;
  assert.equal(g.accrueOffline(t0), 0, '第一次只记时间');
  assert.equal(g.accrueOffline(t0 + 20 * 60000), 0, '不到半小时不算');
  assert.equal(g.accrueOffline(t0 - 3600000), 0, '时间往回拨不算');
  g.markSeen(t0);
  assert.ok(Math.abs(g.accrueOffline(t0 + 2 * 3600000) - 2) < 1e-9);
  assert.ok(g.choices().some((x) => /洞府积蓄 · 领取/.test(x.label)));
  const r = g.offlineReward();
  assert.equal(r.months, 2);
  const age0 = s.char.age, stones0 = s.char.stones, exp0 = s.char.exp;
  assert.deepEqual(g.act_claimOffline({ params: { ad: true } }), { needAd: 'offline_double' });
  g.choose(g.choices().find((x) => /洞府积蓄 · 领取/.test(x.label)).index);
  assert.equal(s.char.age, age0, '不耗寿元');
  assert.ok(s.char.stones > stones0);
  assert.ok(s.char.exp > exp0 || s.char.layer > 0);
  assert.equal(g.offlineReward(), null, '领完就没了');
  g.markSeen(t0);
  g.accrueOffline(t0 + 30 * 3600000);
  assert.equal(s.offline.hours, 12, '最多十二小时');
  g.act_claimOffline({ params: { rewarded: true } });
  assert.equal(g.offlineReward(), null);
});

test('v9.13 合并存档：签到取较新的那份，今日一世按日期取最高分', async () => {
  const { mergeMeta } = await import('../src/engine/save.js');
  const newer = { checkin: { last: '2026-12-03', streak: 3, total: 3, adDate: '2026-12-03' }, dailyLife: { history: [{ date: '2026-12-03', best: 50 }] } };
  const older = { checkin: { last: '2026-12-01', streak: 1, total: 1 }, dailyLife: { history: [{ date: '2026-12-03', best: 70 }, { date: '2026-12-02', best: 40 }] } };
  const m = mergeMeta(older, newer);
  assert.equal(m.checkin.last, '2026-12-03');
  assert.equal(m.checkin.adDate, '2026-12-03');
  assert.equal(claimCheckin(m, '2026-12-03').ok, false, '旧档不能让今天再领一次');
  assert.deepEqual(m.dailyLife.history.map((x) => [x.date, x.best]), [['2026-12-02', 40], ['2026-12-03', 70]]);
});

test('v9.13 道果：算进花费、合并取大、只在劫中显化（每重劫 5 级）、常世不加', async () => {
  const M = await import('../src/engine/meta.js');
  const { mergeMeta } = await import('../src/engine/save.js');
  const meta = { karmaPoints: 1000 };
  for (let i = 0; i < 5; i++) assert.ok(M.buyDaoGuo(meta).ok);
  assert.equal(meta.daoGuo, 5);
  assert.equal(M.spentTotalKarma(meta), 30 + 40 + 50 + 60 + 70);
  assert.equal(meta.karmaPoints, 1000 - 250);
  const merged = mergeMeta({ ...meta }, { karmaPoints: 1000, karmaEarned: 1000 });
  assert.equal(merged.daoGuo, 5);
  assert.equal(merged.karmaPoints, 750, '合并不退还道果花的点');
  assert.equal(M.daoGuoEffective(60, 0), 0);
  assert.equal(M.daoGuoEffective(60, 3), 15);
  assert.equal(M.daoGuoEffective(8, 12), 8);
  assert.equal(M.daoGuoTotalCost(60), 30 * 60 + 5 * 60 * 59);
  const g0 = new Game(); g0.newRun({ seed: 3, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', meta: { daoGuo: 20 }, jieshu: 0 });
  const g2 = new Game(); g2.newRun({ seed: 3, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', meta: { daoGuo: 20 }, jieshu: 2 });
  assert.equal(g0.state.char.daoGuoEff, 0);
  assert.equal(g2.state.char.daoGuoEff, 10);
  assert.ok(g2.state.char.maxHp > g0.state.char.maxHp);
});

test('v9.13 劫数过关要修到对应境界，第一次过关给轮回点；以前过的不收回', async () => {
  const M = await import('../src/engine/meta.js');
  const g = new Game(); g.newRun({ seed: 4, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', meta: { jieshuCleared: 2 }, jieshu: 3 });
  const s = g.state;
  s.char.age = 192 + 300 * 12; s.char.realm = 3;
  M.recordLifeStats(s.meta, s);
  assert.equal(s.meta.jieshuCleared, 2, '三重劫要修到炼虚，活过两百年、元婴都不算');
  const g2 = new Game(); g2.newRun({ seed: 4, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', meta: { jieshuCleared: 2, karmaPoints: 0 }, jieshu: 3 });
  g2.state.char.realm = 5; g2.state.char.age = g2.state.char.lifespan + 1;
  const k0 = g2.state.meta.karmaPoints || 0;
  g2.finishEnding('e_old_age', { kind: 'old_age' });
  assert.equal(g2.state.meta.jieshuCleared, 3);
  assert.equal(g2.state.endingReport.jieshuBonus.karma, 45);
  assert.ok(g2.currentText().includes('第一次过了第 3 重劫'));
  assert.ok((g2.state.meta.karmaPoints || 0) >= k0 + 45);
  const keep = { jieshuCleared: 9 }; const g3 = new Game(); g3.newRun({ seed: 5, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', meta: keep, jieshu: 0 });
  M.recordLifeStats(g3.state.meta, g3.state);
  assert.equal(g3.state.meta.jieshuCleared, 9, '老玩家已过的不收回');
});

test('v9.13 每日轮回点按已过劫数放大（每重多五成）', () => {
  const m = { karmaPoints: 0, jieshuCleared: 4 };
  assert.equal(claimCheckin(m, '2026-12-01').amount, 3);
  assert.equal(recordDailyLife(m, '2026-12-01', 100).reward, 15);
});
