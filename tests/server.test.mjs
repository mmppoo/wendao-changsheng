import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDb, createApp, rankFromBundle } from '../server/wendao-api.mjs';

async function start() {
  const db = openDb(':memory:');
  let t = 1_800_000_000_000;
  const app = createApp(db, { adminKey: 'adm', exchange: async (code) => { if (!String(code).startsWith('ok:')) { const e = new Error('TapTap 登录校验失败'); e.status = 401; throw e; } return { openid: `oid_${code}` }; }, now: () => t });
  const srv = http.createServer(app);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/wendao-api`;
  const call = async (method, path, body, token) => {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, json: await res.json() };
  };
  return { srv, call, tick: (ms) => { t += ms; } };
}
const bundle = (realm, layer, score = 0) => ({ kind: 'wendao-cloud', v: 1, savedAt: 1, meta: { runs: 3, karmaEarned: 50, bestRealm: { realm, layer, at: 1000 + realm }, bestLifeScore: score }, slots: {} });

test('账号：同一个 TapTap 身份永远是同一个玩家号，从 100001 起', async () => {
  const { srv, call } = await start();
  const a = await call('POST', '/v1/login', { code: 'ok:A', name: '韩立' });
  assert.equal(a.status, 200);
  assert.equal(a.json.player.no, 100001);
  assert.equal(a.json.isNew, true);
  const b = await call('POST', '/v1/login', { code: 'ok:B' });
  assert.equal(b.json.player.no, 100002);
  const a2 = await call('POST', '/v1/login', { code: 'ok:A' });
  assert.equal(a2.json.player.no, 100001);
  assert.equal(a2.json.isNew, false);
  assert.equal(a2.json.player.name, '韩立');
  const bad = await call('POST', '/v1/login', { code: 'nope' });
  assert.equal(bad.status, 401);
  const me = await call('GET', '/v1/me', null, a.json.token);
  assert.equal(me.json.player.no, 100001);
  assert.equal((await call('GET', '/v1/me', null, 'xxx')).status, 401);
  srv.close();
});

test('存档：上传下载、只留最近 10 份、旧手机不能盖新档', async () => {
  const { srv, call, tick } = await start();
  const { token } = (await call('POST', '/v1/login', { code: 'ok:A' })).json;
  let last = null;
  for (let i = 0; i < 12; i++) {
    tick(10000);
    const r = await call('PUT', '/v1/save', { bundle: bundle(2, i % 4), baseId: last }, token);
    assert.equal(r.status, 200, JSON.stringify(r.json));
    last = r.json.id;
  }
  const list = await call('GET', '/v1/saves', null, token);
  assert.equal(list.json.saves.length, 10);
  const got = await call('GET', '/v1/save', null, token);
  assert.equal(got.json.save.id, last);
  assert.equal(got.json.save.bundle.kind, 'wendao-cloud');
  const stale = await call('PUT', '/v1/save', { bundle: bundle(0, 0), baseId: last - 3 }, token);
  assert.equal(stale.status, 409);
  assert.equal((await call('PUT', '/v1/save', { bundle: { kind: 'x' } }, token)).status, 400);
  srv.close();
});

test('排行：按最高境界排，只升不降；成绩榜；没登录也能看', async () => {
  const { srv, call, tick } = await start();
  const A = (await call('POST', '/v1/login', { code: 'ok:A', name: '甲' })).json.token;
  const B = (await call('POST', '/v1/login', { code: 'ok:B', name: '乙' })).json.token;
  const C = (await call('POST', '/v1/login', { code: 'ok:C', name: '丙' })).json.token;
  await call('PUT', '/v1/save', { bundle: bundle(9, 1, 300) }, A); tick(70000);
  await call('PUT', '/v1/save', { bundle: bundle(12, 0, 120) }, B); tick(70000);
  await call('PUT', '/v1/save', { bundle: bundle(9, 3, 500) }, C); tick(70000);
  await call('PUT', '/v1/save', { bundle: bundle(2, 0, 10) }, B); // 新开一世，境界低了
  const r = await call('GET', '/v1/rank?board=realm', null, A);
  assert.deepEqual(r.json.list.map((x) => x.name), ['乙', '丙', '甲']);
  assert.equal(r.json.list[0].realm, 12, '只升不降');
  assert.equal(r.json.mine.realmRank, 3);
  const s = await call('GET', '/v1/rank?board=score');
  assert.deepEqual(s.json.list.map((x) => x.name), ['丙', '甲', '乙']);
  assert.equal(s.json.mine, null);
  await call('POST', '/v1/name', { name: '<b>甲甲</b>' }, A);
  const r2 = await call('GET', '/v1/rank', null);
  assert.equal(r2.json.list[2].name, 'b甲甲/b');
  srv.close();
});

test('排行成绩从存档算，乱填的数被夹住', () => {
  const r = rankFromBundle({ meta: { bestRealm: { realm: 9999, layer: -3, at: 'x' }, bestLifeScore: 'abc' } });
  assert.equal(r.best_realm, 99);
  assert.equal(r.best_layer, 0);
  assert.equal(r.best_score, 0);
});

test('v10.0.4 存档双备份：拿不到 TapTap 登录码用设备号，存档带进度摘要，管理口能看到所有玩家进度', async () => {
  const { srv, call, tick } = await start();
  const a = await call('POST', '/v1/login', { code: 'anon:dabc12345678' });
  assert.equal(a.status, 200);
  const a2 = await call('POST', '/v1/login', { code: 'anon:dabc12345678' });
  assert.equal(a2.json.player.no, a.json.player.no, '同一台手机还是同一个号');
  assert.equal((await call('POST', '/v1/login', { code: 'anon:x' })).status, 401, '设备号太短不认');
  const life = { kind: 'wendao-cloud', v: 1, savedAt: 1, ver: '10.0.4', meta: { runs: 4, karmaEarned: 300, maxRealm: 6, cycle: 2, xian: { realm: 1, layer: 2, name: '韩立' } }, slots: { 0: { savedAt: 5, state: { turn: 88, char: { name: '韩立', realm: 3, layer: 1, age: 600, location: '天南' } } } } };
  tick(1000);
  const up = await call('PUT', '/v1/save', { bundle: life, summary: { runs: 4, karma: 300, cycle: 2, n: 1, s: { 0: 5 }, junk: 'x'.repeat(9999) } }, a.json.token);
  assert.equal(up.status, 200);
  assert.equal(up.json.rank, null, '设备号玩家不进排行');
  const me = await call('GET', '/v1/me', null, a.json.token);
  assert.equal(me.json.save.summary.runs, 4);
  assert.equal(me.json.save.summary.junk, undefined);
  assert.equal(me.json.save.summary.life.age, 50);
  // 管理口
  assert.equal((await call('GET', '/v1/admin/players?key=bad')).status, 403);
  const list = await call('GET', '/v1/admin/players?key=adm');
  const row = list.json.players.find((r) => r.no === a.json.player.no);
  assert.equal(row.kind, '设备号');
  assert.equal(row.summary.xian.realm, 1);
  assert.equal(row.summary.life.name, '韩立');
  assert.equal(row.summary.v, '10.0.4');
  const one = await call('GET', `/v1/admin/save?key=adm&no=${a.json.player.no}`);
  assert.equal(one.json.save.bundle.meta.runs, 4);
  const rank = await call('GET', '/v1/rank');
  assert.ok(!rank.json.list?.some?.((r) => r.no === a.json.player.no));
  srv.close();
});
