/**
 * 老玩家存档：线上 10.0.2 的仙身（tests/fixtures/xian-old-10.0.2.json）读进新版后，
 * 境界、道行、法则、官职、仙丹一样不少；新玩法的状态函数都能正常算；云端合并不丢进度。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as X from '../src/engine/xian.js';
import * as K from '../src/engine/xianCraft.js';
import * as D from '../src/engine/xianDuty.js';
import * as WL from '../src/engine/xianWorldLocal.js';

const fx = JSON.parse(fs.readFileSync(new URL('./fixtures/xian-old-10.0.2.json', import.meta.url), 'utf8'));
const later = (x, days) => Number(x.lastSeen) + days * X.DAY;

test('老存档读进新版：核心进度一样不少', () => {
  const old = fx.xian;
  const x = JSON.parse(JSON.stringify(old));
  X.normalizeXian(x);
  for (const k of ['name', 'realm', 'layer', 'dx', 'dxTotal', 'mainLaw', 'office', 'pills', 'bornAt', 'seed']) {
    assert.deepEqual(x[k], old[k], `字段 ${k} 变了`);
  }
  for (const [id, lv] of Object.entries(old.laws)) assert.equal(x.laws[id], lv, `法则 ${id} 重数变了`);
  for (const [id, e] of Object.entries(old.lawExp || {})) assert.ok(x.lawExp[id] >= e, `法则 ${id} 领悟少了`);
  assert.equal(X.realmName(x), fx.realmName);
  assert.equal(x.court.mine, old.court.mine, '官位席次变了');
  assert.ok(Number.isFinite(X.playerPower(x)) && X.playerPower(x) > 0);
});

test('老存档：新玩法的状态都能算，第二天能正常玩一轮', () => {
  const x = JSON.parse(JSON.stringify(fx.xian));
  X.normalizeXian(x);
  const t = later(x, 1);
  X.tick(x, t);
  const calls = {
    gate: () => X.gateStatus(x),
    duty: () => X.dutyStatus(x, t),
    catchup: () => X.catchupInfo(x, t),
    furnace: () => K.furnaceState(x, t),
    mijing: () => K.mijingStatus(x, t),
    tower: () => K.towerStatus(x, t),
    branch: () => K.branchStatus(x, t),
    exam: () => K.examStatus(x, t),
    bounty: () => D.bountyStatus(x, t),
    board: () => D.bountyBoard(x, t),
    throne: () => WL.throneStatus(x, t),
    arena: () => WL.arenaStatus(x, t),
    jie: () => WL.jieStatus(x, t),
    proj: () => WL.projStatus(x, t),
    war: () => WL.warStatus(x, t),
    mentor: () => WL.mentorStatus(x, t),
  };
  for (const [name, fn] of Object.entries(calls)) {
    let r;
    assert.doesNotThrow(() => { r = fn(); }, `${name} 出错`);
    assert.ok(r && typeof r === 'object', `${name} 没返回对象`);
    assert.ok(!/NaN|undefined/.test(JSON.stringify(r)), `${name} 里有 NaN/undefined：${JSON.stringify(r).slice(0, 200)}`);
  }
  // 一轮日常
  assert.equal(X.claimTianshi(x, t).ok, true);
  assert.equal(X.claimSalary(x, t).ok, true);
  assert.equal(X.doChore(x, t).ok, true);
  assert.equal(X.dailyTrial(x, t).ok, true);
  assert.equal(K.mijingStart(x, t).ok, true);
  assert.equal(K.towerFight(x, t).ok, true);
});

test('老存档：和云端旧档合并不丢进度、不刷资源', () => {
  const old = fx.xian;
  const x = JSON.parse(JSON.stringify(old));
  X.normalizeXian(x);
  const t = later(x, 1);
  X.claimTianshi(x, t);
  X.claimSalary(x, t);
  x.lastSeen = t;
  const m1 = X.mergeXian(JSON.parse(JSON.stringify(old)), JSON.parse(JSON.stringify(x)));
  const m2 = X.mergeXian(JSON.parse(JSON.stringify(x)), JSON.parse(JSON.stringify(old)));
  for (const m of [m1, m2]) {
    X.normalizeXian(m);
    assert.ok(m.dxTotal >= x.dxTotal, '合并后累计道行少了');
    assert.ok(m.realm * 4 + m.layer >= x.realm * 4 + x.layer, '合并后境界掉了');
    assert.ok(m.dxTotal <= x.dxTotal + old.dxTotal, '合并后道行被叠加刷多了');
  }
});
