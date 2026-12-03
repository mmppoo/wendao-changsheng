import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine/game.js';
import { checkinStatus, claimCheckin, claimCheckinAdBonus, dailyLifeSpec, recordDailyLife, dailyLifeBest, prevDayKey, dailyUnit } from '../src/engine/daily.js';
import { todayKey } from '../src/engine/ads.js';
import { needExp, recomputeDerived } from '../src/engine/state.js';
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
  assert.equal(meta.karmaPoints, 3, '比已发过奖的日子更早的局，只记成绩不发奖');
});

test('v9.13 今日一世走到结局：记成绩、结局页写明', () => {
  const g = new Game();
  const today = todayKey();
  const spec = dailyLifeSpec(today, POOLS);
  g.newRun({ ...spec, dailyDate: today });
  assert.equal(g.state.flags.dailyLife, today);
  g.state.char.age = g.state.char.lifespan + 1;
  g.finishEnding('e_old_age', { kind: 'old_age' });
  const rep = g.state.endingReport;
  assert.ok(rep.daily && rep.daily.first);
  assert.ok(rep.daily.reward >= 2, '今天开的局当天走完给奖');
  assert.ok(g.currentText().includes('今日一世'));
  assert.ok(dailyLifeBest(g.state.meta, today) != null);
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
  assert.ok(Math.abs(g.accrueOffline(t0 + 20 * 60000 + 2 * 3600000) - 2) < 1e-9);
  assert.ok(g.choices().some((x) => /洞府积蓄 · 领取/.test(x.label)));
  const r = g.offlineReward();
  assert.ok(Math.abs(r.months - 2 * Math.max(1, s.char.lifespan * 0.0025)) < 1e-9, '每小时折寿元的千分之二点五');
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

test('v9.13 每日一份按一世最多拿到的轮回点折算（3.5%，至少 1，最多 30），只升不降', async () => {
  const { mergeMeta } = await import('../src/engine/save.js');
  assert.equal(dailyUnit({}), 1);
  assert.equal(dailyUnit({ bestLifeKarma: 40 }), 1);
  assert.equal(dailyUnit({ bestLifeKarma: 600 }), 21);
  assert.equal(dailyUnit({ bestLifeKarma: 99999 }), 30);
  assert.equal(dailyUnit({ runs: 10, karmaEarned: 3000 }), 11, '老存档没记过时按平均估');
  const m = { karmaPoints: 0, bestLifeKarma: 600 };
  assert.equal(claimCheckin(m, '2026-12-01').amount, 21);
  assert.equal(recordDailyLife(m, '2026-12-01', 100, '2026-12-01').reward, 105);
  assert.equal(mergeMeta({ bestLifeKarma: 100 }, { bestLifeKarma: 600 }).bestLifeKarma, 600);
  const g = new Game(); g.newRun({ seed: 9, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', meta: { bestLifeKarma: 5000 } });
  g.state.char.age = g.state.char.lifespan + 1;
  g.finishEnding('e_old_age', { kind: 'old_age' });
  assert.equal(g.state.meta.bestLifeKarma, 5000, '这一世拿得少也不往下压');
});

test('v9.13 洞府积蓄防刷：时间往回拨不改写记账起点，拨快再拨回刷不到第二份', () => {
  const g = new Game();
  g.newRun({ seed: 5, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  const s = g.state; s.scene = { id: 'hub', result: null };
  const t0 = 1_800_000_000_000, H = 3600000;
  g.markSeen(t0);
  g.accrueOffline(t0 + 12 * H); // 把手机拨快 12 小时
  g.act_claimOffline();
  g.accrueOffline(t0 + 0.1 * H); // 拨回真实时间
  g.markSeen(t0 + 0.1 * H);
  assert.equal(s.lastSeenAt, t0 + 12 * H, '记账起点不往回退');
  assert.equal(g.accrueOffline(t0 + 6 * H), 0, '真实过了 6 小时也不算（还没到拨快那一刻）');
  assert.equal(g.offlineReward(), null);
  assert.ok(Math.abs(g.accrueOffline(t0 + 14 * H) - 2) < 1e-9, '过了拨快那一刻以后照常累计');
});

test('v9.13 洞府积蓄：修为按实际小时算（半小时就是半个月）；修为满了照实显示', () => {
  const g = new Game();
  g.newRun({ seed: 6, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  const s = g.state; s.scene = { id: 'hub', result: null };
  const t0 = 1_800_000_000_000, H = 3600000;
  g.markSeen(t0); g.accrueOffline(t0 + 0.5 * H);
  const half = g.offlineReward();
  g.act_claimOffline();
  g.markSeen(t0 + 0.5 * H); g.accrueOffline(t0 + 1.5 * H);
  const one = g.offlineReward();
  assert.ok(Math.abs(one.exp - 2 * half.exp) <= 1, `一小时是半小时的两倍：${one.exp} / ${half.exp}`);
  s.offline = null;
  s.char.exp = needExp(s.char);
  g.markSeen(t0 + 2 * H); g.accrueOffline(t0 + 4 * H);
  const full = g.offlineReward();
  assert.equal(full.expFull, true);
  assert.equal(full.exp, 0);
  s.scene = { id: 'hub', result: null };
  assert.ok(g.choices().some((x) => /修为已满/.test(x.hint || '')));
  g.act_claimOffline();
  assert.ok((s.scene.result.lines || []).some((l) => /修为已满/.test(l)));
});

test('v9.13 今日一世防重复领：只给今天或昨天开的局发奖，已发过的日子之前的局不发，合并存档取较晚的发奖日', async () => {
  const { mergeMeta } = await import('../src/engine/save.js');
  const m = { karmaPoints: 0 };
  assert.equal(recordDailyLife(m, '2026-11-20', 80, '2026-12-03').reward, 0, '很久以前开的局不发');
  assert.equal(recordDailyLife(m, '2026-11-20', 80, '2026-12-03').late, false, '同一天第二次就是已领过');
  const y = recordDailyLife(m, '2026-12-02', 80, '2026-12-03');
  assert.equal(y.reward, 4, '昨天开、今天走完的照样发');
  assert.equal(m.dailyLifeLast, '2026-12-02');
  m.dailyLife.history = m.dailyLife.history.filter((x) => x.date !== '2026-12-02'); // 模拟读老档、历史被挤掉
  assert.equal(recordDailyLife(m, '2026-12-02', 90, '2026-12-03').reward, 0, '已发过的日子不再发');
  assert.equal(recordDailyLife(m, '2026-12-03', 40, '2026-12-03').reward, 2);
  const merged = mergeMeta({ dailyLifeLast: '2026-12-01' }, { dailyLifeLast: '2026-12-03' });
  assert.equal(merged.dailyLifeLast, '2026-12-03');
});

test('v9.13 今日一世人人同一个开局：不带天赋、遗泽、劫数、道果；遗泽原样留给下一世，结局不能选遗泽', () => {
  const legacy = [{ kind: 'stones', payload: { stones: 5000 } }];
  const meta = { talents: ['t_suhui'], talentLevels: { t_suhui: 5 }, pendingLegacy: legacy, daoGuo: 30, jieshuCleared: 8 };
  const spec = dailyLifeSpec('2026-12-03', POOLS);
  const plain = new Game(); plain.newRun({ ...spec });
  const vet = new Game(); vet.newRun({ ...spec, meta: JSON.parse(JSON.stringify(meta)), jieshu: 6, dailyDate: '2026-12-03' });
  const a = plain.state.char, b = vet.state.char;
  assert.deepEqual(b.attrs, a.attrs, '属性和新号一样');
  assert.equal(b.stones, a.stones, '没带遗泽的灵石');
  assert.equal(b.jieshu, 0);
  assert.equal(b.daoGuoEff, 0);
  assert.equal(b.maxHp, a.maxHp);
  assert.deepEqual(vet.state.meta.pendingLegacy, legacy, '遗泽原样留着');
  assert.deepEqual(vet.state.meta.talents, ['t_suhui'], '天赋本身不丢');
  b.age = b.lifespan + 1;
  vet.finishEnding('e_old_age', { kind: 'old_age' });
  assert.ok(vet.act_pickLegacy({ params: { kind: 'stones', id: 'stones' } })?.error);
  assert.deepEqual(vet.state.meta.pendingLegacy, legacy);
  assert.ok(vet.currentText().includes('今日一世不留遗泽'));
});

test('自动选功法：寿元靠延寿功法撑着时，留住它、换掉相冲的那部', () => {
  const g = new Game();
  g.newRun({ seed: 7, name: '测', gender: '女', originId: 'farmer', rootId: 'shuangling' });
  const c = g.state.char;
  c.techniques = [
    { id: 't_long', name: '长春诀', align: '正', grade: '黄', lifespan: 120 },
    { id: 't_evil', name: '血河经', align: '邪', grade: '玄', atk: 20 },
    { id: 't_mid', name: '云手', align: '中', grade: '黄', atk: 3 },
  ];
  c.equippedTechs = ['t_long', 't_evil'];
  recomputeDerived(c);
  for (let i = 0; i < 4; i++) { c.age = c.lifespan - 72; recomputeDerived(c); } // 寿元随年龄略有变化，迭代到稳定
  c.age = c.lifespan - 72;
  g.state.scene = { id: 'techEquip', page: 0, result: null };
  const r = g.act_autoEquipTech();
  assert.ok(!r?.error, r?.error);
  assert.ok(c.equippedTechs.includes('t_long'));
  assert.ok(!c.equippedTechs.includes('t_evil'));
  assert.ok(c.lifespan - c.age >= 12);
});

test('自动选功法：换哪部都会当场寿终时，按钮置灰并写明原因', () => {
  const g = new Game();
  g.newRun({ seed: 8, name: '测', gender: '女', originId: 'farmer', rootId: 'wuling' });
  const c = g.state.char;
  c.sectId = 'tianyin';
  c.techniques = [
    { id: 't_a', name: '守祠咒', align: '正', grade: '黄', lifespan: 10 },
    { id: 't_b', name: '铁牛劲', align: '邪', grade: '凡', lifespan: 6 },
  ];
  c.equippedTechs = ['t_a', 't_b'];
  recomputeDerived(c);
  for (let i = 0; i < 4; i++) { c.age = c.lifespan - 60; recomputeDerived(c); }
  c.age = c.lifespan - 60;
  g.state.scene = { id: 'techEquip', page: 0, result: null };
  const btn = g.choices().find((x) => x.label === '自动选择最合适的功法');
  assert.equal(btn.disabled, true);
  assert.match(btn.hint, /当场寿终/);
  assert.deepEqual(c.equippedTechs, ['t_a', 't_b'], '只是试算，不动本体');
});

test('v9.13 今日一世收好正在玩的那一世：收起后自动存档空出来，接回时原样回来、不把这段时间算成离线', async () => {
  const { SaveStore } = await import('../src/engine/save.js');
  const mem = new Map();
  const store = new SaveStore({ getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) });
  const g = new Game();
  g.newRun({ seed: 11, name: '原身', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  g.state.char.stones = 4321;
  g.markSeen(1_800_000_000_000);
  assert.ok(store.save(0, g));
  assert.equal(store.park(), true);
  assert.equal(store.load(0), null, '自动存档空出来给今日一世');
  assert.equal(store.parked().state.char.name, '原身');
  assert.ok(!store.list().some((x) => x.name === '原身'), '收着的那一世不占手动槽');
  const d = new Game();
  d.newRun({ ...dailyLifeSpec('2026-12-03', POOLS), dailyDate: '2026-12-03' });
  store.save(0, d);
  const now = 1_800_000_000_000 + 5 * 3600000;
  assert.equal(store.unpark(now), true);
  assert.equal(store.parked(), null);
  const back = store.load(0).state;
  assert.equal(back.char.name, '原身');
  assert.equal(back.char.stones, 4321);
  const g2 = new Game(); g2.setState(back);
  assert.equal(g2.accrueOffline(now + 60000), 0, '玩今日一世的时间不算离线');
});

test('v9.13 宝阁改价：老存档读进来剩余轮回点一点不少，已买的东西原样保留；合并存档也守恒；新号一重天赋价钱不变', async () => {
  const M = await import('../src/engine/meta.js');
  const { mergeMeta } = await import('../src/engine/save.js');
  const old = { runs: 20, karmaPoints: 77, talents: ['t_suhui', 't_jianxin'], talentLevels: { t_suhui: 5, t_jianxin: 3 }, metaUpgrades: { u_karma_rate: 4, u_free_points: 2 } };
  const oldSpent = 2 * 15 + 3 * 6 + (10 + 18 + 30 + 45) + (5 + 10);
  const m = M.migrateMeta(JSON.parse(JSON.stringify(old)));
  assert.equal(m.priceV, M.PRICE_VERSION);
  assert.equal(m.karmaPoints, 77);
  assert.equal(m.karmaEarned, 77 + M.spentTotalKarma(m));
  assert.ok(M.spentTotalKarma(m) > oldSpent);
  assert.deepEqual(m.talentLevels, old.talentLevels);
  const again = M.migrateMeta(m);
  assert.equal(again.karmaEarned, m.karmaEarned, '只换算一次');
  const merged = mergeMeta(JSON.parse(JSON.stringify(old)), { ...JSON.parse(JSON.stringify(old)), karmaEarned: 77 + oldSpent });
  assert.equal(merged.karmaPoints, 77, '老档和老档合并，点数不变');
  const merged2 = mergeMeta(m, JSON.parse(JSON.stringify(old)));
  assert.equal(merged2.karmaPoints, 77, '新档和老档合并，点数不变');
  assert.equal(M.talentCost({ cost: 2 }, 1), 2, '一重价钱不变');
  assert.equal(M.talentCost({ cost: 2 }, 5), 80);
  const fresh = M.migrateMeta({});
  assert.equal(fresh.priceV, M.PRICE_VERSION);
  assert.equal(fresh.karmaPoints, 0);
});

test('v9.13 玄灵谱：自然测出的灵根修到对应境界才铭道；定根指定的不算；定根玉台要铭道够数才能买', async () => {
  const M = await import('../src/engine/meta.js');
  const g = new Game(); g.newRun({ seed: 21, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  g.state.char.realm = 2; M.recordLifeStats(g.state.meta, g.state);
  assert.ok(!M.rootMastered(g.state.meta, 'shuangling'), '双灵根要修到元婴');
  g.state.char.realm = 3; M.recordLifeStats(g.state.meta, g.state);
  assert.ok(M.rootMastered(g.state.meta, 'shuangling'));
  const g2 = new Game(); g2.newRun({ seed: 22, name: '测', gender: '男', originId: 'farmer', rootId: 'lei' });
  g2.state.char.realm = 3; M.recordLifeStats(g2.state.meta, g2.state);
  assert.ok(!M.rootMastered(g2.state.meta, 'lei'), '雷灵根要修到化神');
  const g3 = new Game(); g3.newRun({ seed: 23, name: '测', gender: '男', originId: 'farmer', rootId: 'jin', rootDesignated: { tier: 1, penalty: 0.1 } });
  g3.state.char.realm = 5; M.recordLifeStats(g3.state.meta, g3.state);
  assert.ok(!M.rootMastered(g3.state.meta, 'jin'), '定根指定的那一世不算铭道');
  const meta = { karmaPoints: 5000, rootMastery: ['wuling', 'siling', 'sanling', 'shuangling'] };
  assert.equal(M.buyMetaUpgrade(meta, 'u_root_altar').ok, false, '铭道不够五种买不了');
  meta.rootMastery.push('jin');
  assert.equal(M.buyMetaUpgrade(meta, 'u_root_altar').ok, true);
  assert.equal(M.buyMetaUpgrade(meta, 'u_root_altar').ok, false, '二阶要十种');
  assert.ok(M.canDesignateRoot(meta, 'jin'));
  assert.ok(!M.canDesignateRoot(meta, 'lei'), '没铭道的不能指定');
});

test('v9.13 定根指定：扣点记进花费总账，合并存档守恒；这一世结算轮回点按档打折', async () => {
  const M = await import('../src/engine/meta.js');
  const { mergeMeta } = await import('../src/engine/save.js');
  const meta = M.migrateMeta({ karmaPoints: 300, rootMastery: ['jin', 'wuling', 'siling', 'sanling', 'shuangling'], metaUpgrades: { u_root_altar: 1 } });
  meta.karmaEarned = 300 + M.spentTotalKarma(meta);
  const r = M.payRootDesignation(meta, 'jin');
  assert.equal(r.ok, true); assert.equal(r.cost, 15); assert.equal(r.penalty, 0.1);
  assert.equal(meta.karmaPoints, 285);
  const merged = mergeMeta({ ...meta }, { ...meta, rootDesignSpent: 0, karmaPoints: 300 });
  assert.equal(merged.karmaPoints, 285, '旧档不能把定根花的点退回来');
  const base = M.endingKarma({ ending: { tier: '凡' }, firstTime: false, realm: 3, lifeScore: 60, years: 300 });
  const cut = M.endingKarma({ ending: { tier: '凡' }, firstTime: false, realm: 3, lifeScore: 60, years: 300, designatePenalty: 0.25 });
  assert.ok(cut.total < base.total && cut.total >= Math.floor(base.total * 0.75) - 1);
});

test('v9.13 洗髓灵台：五灵根结丹后可蜕变为五行归藏灵根；伪灵根六十岁悟法后可破茧为太素空灵根；每世一次', async () => {
  const M = await import('../src/engine/meta.js');
  const { hasWulingResonance, gainLawExp } = await import('../src/engine/state.js');
  const g = new Game(); g.newRun({ seed: 31, name: '测', gender: '男', originId: 'farmer', rootId: 'wuling', meta: { metaUpgrades: { u_xisui: 1 } } });
  const c = g.state.char;
  assert.equal(g.xisuiPlan('wuxing').ok, false, '炼气不行');
  c.realm = 2; c.stones = 1e9; recomputeDerived(c);
  const plan = g.xisuiPlan('wuxing');
  assert.equal(plan.ok, true);
  g.rng.next = () => 0; // 必成
  g.act_xisuiTransform({ params: { kind: 'wuxing' } });
  assert.equal(c.rootId, 'wuxing_guizang');
  assert.ok(hasWulingResonance(c), '结丹起就有五行轮转');
  assert.equal(g.xisuiPlan('wuxing').show, false, '已经不是五灵根');
  assert.equal(g.state.flags.startRootId, 'wuling');
  const g2 = new Game(); g2.newRun({ seed: 32, name: '测', gender: '女', originId: 'farmer', rootId: 'wulinggen', meta: { metaUpgrades: { u_xisui: 1 } } });
  const c2 = g2.state.char;
  c2.age = 61 * 12; c2.laws = { sword: 1 }; c2.lifespan = Math.max(c2.lifespan, 100 * 12);
  assert.equal(g2.xisuiPlan('taisu').ok, true);
  g2.rng.next = () => 0.999; // 必败
  g2.act_xisuiTransform({ params: { kind: 'taisu' } });
  assert.equal(c2.rootId, 'wulinggen');
  assert.equal(g2.xisuiPlan('taisu').ok, false, '每世只能试一次');
  const t = new Game(); t.newRun({ seed: 33, name: '测', gender: '女', originId: 'farmer', rootId: 'taisu' });
  const n = new Game(); n.newRun({ seed: 33, name: '测', gender: '女', originId: 'farmer', rootId: 'wulinggen' });
  const amt = (gm) => { const line = gainLawExp(gm.state, 10, 'sword')[0]; return Number(line.match(/\+(\d+)/)[1]); };
  assert.ok(amt(t) >= amt(n) * 2, '太素空灵根法则感悟多一倍以上');
  const meta = {}; const st = { char: { rootId: 'taisu', age: 61 * 12, realm: 0, jieshu: 0 }, flags: { startRootId: 'wulinggen' }, stats: {} };
  M.recordLifeStats(meta, st);
  assert.equal(meta.lowRootSurvived, true, '伪灵根开局活过六十岁就解锁洗髓灵台');
  assert.equal(M.buyMetaUpgrade({ karmaPoints: 500 }, 'u_xisui').ok, false, '没达成条件买不了');
});

test('v9.13 青史孤笔：没记过的【先知】选项可以朱批（每世两次，折寿一成、心魔 +12）；没这个机缘看不到；手札记过的大事提前二十年预警', () => {
  const pickSeer = (g) => g.choices().find((x) => /【(先知|朱批)】/.test(x.label));
  const plain = new Game(); plain.newRun({ seed: 41, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  plain.state.scene = { id: 'ep_01_dongling_vein', result: null };
  assert.equal(pickSeer(plain), undefined, '没有青史孤笔、手札也没记，先知选项不显示');
  const g = new Game(); g.newRun({ seed: 41, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', goldenFingerId: 'gf_qingshi' });
  const c = g.state.char;
  c.lifespan = Math.max(c.lifespan, 200 * 12); c.demon = 0;
  g.state.scene = { id: 'ep_01_dongling_vein', result: null };
  const zp = pickSeer(g);
  assert.ok(zp && zp.label.startsWith('【朱批】') && !zp.disabled, '有青史孤笔就能朱批');
  assert.match(zp.hint, /还能批 2 次/);
  const life0 = c.lifespan;
  g.choose(zp.index);
  assert.equal(g.state.flags.zhupiUsed, 1);
  assert.ok(c.lifespan < life0, '折寿');
  assert.equal(c.demon >= 12, true, '心魔 +12');
  assert.ok((g.state.scene.result?.lines || []).some((l) => /青史孤笔·朱批/.test(l)));
  g.state.flags.zhupiUsed = 2;
  g.state.scene = { id: 'ep_03_ning_fall', result: null };
  assert.equal(pickSeer(g), undefined, '两次用完就没了');
  // 预警
  const w = new Game(); w.newRun({ seed: 42, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', goldenFingerId: 'gf_qingshi', meta: { cycle: 3, handbook: { 'EP01.dongling_vein': { key: 'EP01.dongling_vein', title: '东岭灵脉', domain: 'dongling', window: [12, 20], lives: [1, 2], baseline: '灵脉崩了' } } } });
  w.state.rumors = [];
  w.afterAction();
  assert.ok(w.state.rumors.some((r) => /青史孤笔·朱批/.test(r) && /东岭灵脉/.test(r)), '二十年内要发生的事会预警');
  const n = w.state.rumors.length; w.afterAction();
  assert.equal(w.state.rumors.length, n, '同一件事只预警一次');
});

test('v9.13 劫雷敕箓：渡劫可纳雷得雷印；斗法敕雷断重击、看错虚实反噬；纳雷后渡成攻防 +2%', () => {
  const g = new Game(); g.newRun({ seed: 51, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', goldenFingerId: 'gf_leiji' });
  const s = g.state; const c = s.char;
  c.realm = 2; recomputeDerived(c); c.hp = c.maxHp * 50; c.maxHp = c.hp;
  g.startTribulation('', {});
  const absorb = g.choices().find((x) => /纳雷入箓/.test(x.label));
  assert.ok(absorb, '渡劫有纳雷入箓');
  g.rng.chance = () => true;
  for (let i = 0; i < 12 && s.tribulation; i++) g.choose(g.choices().find((x) => /纳雷入箓/.test(x.label))?.index ?? 0);
  assert.ok((s.flags.leiYin || 0) >= 1, '扛过得雷印');
  assert.ok((s.counters.leiCui || 0) >= 1, '纳过雷又渡成，雷淬道体');
  s.flags.leiYin = 3;
  s.scene = { id: 'hub', result: null };
  g.startCombat({ enemy: 'bandit', matchRealm: 2 });
  const cb = s.combat;
  cb.intent = { kind: 'heavy', label: '蓄力重击', mult: 1.75 };
  const hp0 = cb.hp; const myHp0 = c.hp;
  const t = g.choices().find((x) => /^敕雷/.test(x.label));
  assert.ok(t && t.effect === 'primary', '对方蓄力时敕雷是推荐');
  g.act_combatThunder();
  if (s.combat) {
    assert.ok(s.combat.hp < hp0, '敕雷伤到对方');
    assert.ok(s.combat.log.some((l) => /敕雷断势/.test(l)), '断了重击（被打断的敌人只剩七成力道）');
    s.combat.intent = { kind: 'heavy', label: '虚实难辨', mult: 1.75, hidden: true };
    const before = c.hp;
    g.act_combatThunder();
    assert.ok(c.hp < before, '看错虚实被反噬');
  }
  assert.equal(s.flags.leiYin <= 1, true);
  const plain = new Game(); plain.newRun({ seed: 51, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  plain.state.char.realm = 2; plain.startTribulation('', {});
  assert.ok(!plain.choices().some((x) => /纳雷入箓/.test(x.label)), '没这个机缘没有纳雷');
});

test('v9.13 长线机缘只能买：老玩家的全开放不含它们，里程碑没达成买不了，达成了也不会白送', async () => {
  const M = await import('../src/engine/meta.js');
  const old = M.migrateMeta({ runs: 30, metaVersion: 8, unlockedEndings: ['e1'], karmaPoints: 1000 });
  assert.equal(M.goldenFingerUnlocked(old, 'gf_qingshi'), false);
  assert.equal(M.goldenFingerUnlocked(old, 'gf_bottle'), true, '老玩家原有的照旧全开');
  assert.equal(M.buyGFUnlock(old, 'gf_qingshi').ok, false, '没改写过 5 桩大历史');
  const hb = {}; for (let i = 0; i < 5; i++) hb[`k${i}`] = { key: `k${i}`, rewrites: 1 };
  const m = M.migrateMeta({ karmaPoints: 1000, handbook: hb, jieshuCleared: 2 });
  M.refreshUnlocks(m);
  assert.equal(M.goldenFingerUnlocked(m, 'gf_qingshi'), false, '达成了也不白送');
  const r = M.buyGFUnlock(m, 'gf_qingshi');
  assert.equal(r.ok, true); assert.equal(m.karmaPoints, 720);
  assert.equal(M.goldenFingerUnlocked(m, 'gf_qingshi'), true);
  const m2 = M.migrateMeta({ karmaPoints: 1000, hardTribWins: 4, jieshuCleared: 4 });
  assert.equal(M.buyGFUnlock(m2, 'gf_leiji').ok, true);
});

test('v9.13 审查修补：朱批也能用在「手札未载就藏起来」的先知选项；没这个机缘照旧藏着', () => {
  const node = 'era1a_b004_dongling_xinkeng';
  const find = (g) => g.choices().find((x) => /封坑撤人/.test(x.label));
  const plain = new Game(); plain.newRun({ seed: 61, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  plain.state.scene = { id: node, result: null };
  assert.ok(plain.choices().length > 0, '节点存在');
  assert.equal(find(plain), undefined, '没记过又没青史孤笔：藏着');
  const g = new Game(); g.newRun({ seed: 61, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', goldenFingerId: 'gf_qingshi' });
  g.state.char.lifespan = Math.max(g.state.char.lifespan, 200 * 12);
  g.state.scene = { id: node, result: null };
  const zp = find(g);
  assert.ok(zp && zp.label.startsWith('【朱批】') && !zp.disabled, '有朱批次数就露出来');
  g.choose(zp.index);
  assert.equal(g.state.flags.zhupiUsed, 1, '选了扣一次朱批');
  g.state.flags.zhupiUsed = 2;
  g.state.scene = { id: node, result: null };
  assert.equal(find(g), undefined, '次数用完又藏回去');
});

test('v9.13 审查修补：今日一世走完不加世数；险渡次数等结局才入账，同一世读档再结算不重复记', () => {
  const g = new Game(); g.newRun({ seed: 71, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', meta: { cycle: 5 } });
  g.state.flags.dailyLife = '2026-12-03';
  g.state.flags.reincarnated = false;
  g.act_reincarnate();
  assert.equal(g.meta.cycle, 5, '今日一世不算一世');
  const n = new Game(); n.newRun({ seed: 72, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling', meta: { cycle: 5 } });
  n.act_reincarnate();
  assert.equal(n.meta.cycle, 6, '正常一世照加');
  // 险渡：本世计数，结局时并入
  const h = new Game(); h.newRun({ seed: 73, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  h.state.counters.hardTribRun = 2;
  assert.equal(Number(h.state.meta.hardTribWins) || 0, 0, '渡完还没结局，不先记进存档');
  const snap = JSON.parse(JSON.stringify(h.state));
  h.state.char.age = 80 * 12; h.state.char.lifespan = 80 * 12;
  h.finishEnding(h.pickNaturalEnding({ kind: 'old_age' }), { kind: 'old_age' });
  assert.equal(h.state.meta.hardTribWins, 2);
  // 读回结局前的档再结算一遍（存档已记过这一世）
  const again = new Game(); again.state = JSON.parse(JSON.stringify(snap)); again.state.meta = h.state.meta; again.meta = h.state.meta;
  again.finishEnding(again.pickNaturalEnding({ kind: 'old_age' }), { kind: 'old_age' });
  assert.equal(again.state.meta.hardTribWins, 2, '同一世不重复记');
});

test('v9.13 审查修补：老存档换价补的轮回点不算进「每日一份」的估算', async () => {
  const M = await import('../src/engine/meta.js');
  const old = M.migrateMeta({ runs: 10, karmaPoints: 100, karmaEarned: 1000, talents: [], metaUpgrades: { u_free_points: 5, u_rerolls: 3, u_root_luck: 4, u_karma_rate: 4, u_legacy_slot: 2 } });
  assert.ok(old.priceUplift > 0, '老档有补');
  assert.equal(dailyUnit(old), Math.max(1, Math.round(((old.karmaEarned - old.priceUplift) / 10) * 0.035)));
});
