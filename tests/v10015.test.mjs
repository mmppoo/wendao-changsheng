// v10.0.15 回包丢了也存得上（线上 101172：存档到了服务器、回包一直回不来，之后每次上传都被判冲突，后面的进度传不上）。
// 用线上那套服务器代码（隔壁 ../wendao-xian/server）真跑：服务器照常处理、只是回包在半路丢掉。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';

const R = new URL('../src/engine/', import.meta.url).href;
const { createServerSync, _resetMem } = await import(R + 'serverSave.js');
const { SaveStore } = await import(R + 'save.js');
const liveUrl = new URL('../../wendao-xian/server/wendao-api.mjs', import.meta.url);
const hasLive = fs.existsSync(liveUrl);

const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
const life = (name, savedAt = 1) => ({ version: 8, savedAt, state: { version: 8, char: { name, attrs: {}, inventory: [], realm: 1, layer: 0, hp: 10, age: 240, location: '青石镇', rootId: 'jin' }, scene: { id: 'hub' }, seed: name.length, flags: {} } });
const tap = { login: ({ success }) => success({ code: 'phoneA' }) };

async function liveServer() {
  const { openDb, createApp } = await import(liveUrl.href);
  const db = openDb(':memory:');
  let t = Date.now();
  const app = createApp(db, { adminKey: 'adm', exchange: async (code) => ({ openid: `oid_${code}` }), now: () => t });
  const srv = http.createServer(app);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/wendao-api`;
  const reqs = [];
  return { srv, base, reqs, tick: (ms) => { t += ms; } };
}
/** 网络：drop 为真时请求照常送到服务器、服务器照常处理，但回包丢掉（手机只看到网络失败）。 */
function lossyNet(sv) {
  const net = { drop: false, failMe: false, calls: [] };
  net.fetchFn = async (url, opt) => {
    const path = url.replace(sv.base, '');
    net.calls.push(`${opt.method || 'GET'} ${path}`);
    if (net.failMe && path === '/v1/me') throw new TypeError('Failed to fetch');
    const res = await fetch(url, opt);
    if (net.drop && path !== '/v1/events') { await res.text().catch(() => {}); throw new TypeError('Failed to fetch'); }
    return res;
  };
  return net;
}
const play = (st, name, t) => { st.setItem('wendao.v3.slot.0', JSON.stringify(life(name, t))); st.setItem('wendao.v3.dirty', '1'); };
const serverLatest = async (sv, st) => {
  const res = await fetch(`${sv.base}/v1/save`, { headers: { Authorization: `Bearer ${st.getItem('wendao.v3.token')}` } });
  return JSON.stringify((await res.json()).save?.bundle || null);
};

test('【101172】回包连丢 12 次（约 6 分钟）：每次上传都真的存进服务器，网好了也不会下载旧档盖掉本机', { skip: !hasLive && '没有隔壁的线上服务器代码' }, async () => {
  _resetMem();
  const sv = await liveServer();
  const net = lossyNet(sv);
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 5, karmaPoints: 5, runs: 1, cycle: 1 }));
  play(st, '甲·开局', 5);
  const store = new SaveStore(st);
  const a = createServerSync({ store, base: () => sv.base, fetchFn: net.fetchFn, getTap: () => tap, ...quick });
  const s = await a.connect();
  await a.whenIdle();
  assert.equal(s.phase, 'ready');
  for (let i = 1; i <= 12; i++) {
    sv.tick(31000); // 线上是每 30 秒左右重传一次（服务器每人每分钟最多收 12 次上传）
    play(st, `甲·第${i}段`, 10 + i);
    net.drop = true;
    const r = await a.upload(0);
    assert.equal(r.ok, false, '手机这边看到的是网络失败');
    net.drop = false;
    assert.ok((await serverLatest(sv, st)).includes(`甲·第${i}段`), `第 ${i} 次：服务器上要有这段进度`);
  }
  // 网好了：接着玩、接着传
  sv.tick(31000);
  play(st, '甲·网好了', 40);
  const ok = await a.upload(0);
  assert.equal(ok.ok, true);
  assert.ok((await serverLatest(sv, st)).includes('甲·网好了'));
  assert.ok(st.getItem('wendao.v3.slot.0').includes('甲·网好了'), '本机进度没被下载盖掉');
  assert.equal(st.getItem('wendao.v3.dirty'), null);
  assert.equal(net.calls.filter((c) => c === 'GET /v1/save').length, 0, '全程没有下载过服务器那份');
  sv.srv.closeAllConnections?.(); sv.srv.close();
});

test('回包连丢 12 次后被杀进程重开（新的写入身份）：认得出服务器那份是自己传的，本机没传的那段也不丢', { skip: !hasLive && '没有隔壁的线上服务器代码' }, async () => {
  _resetMem();
  const sv = await liveServer();
  const net = lossyNet(sv);
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 5, karmaPoints: 5, runs: 1, cycle: 1 }));
  play(st, '乙·开局', 5);
  const a = createServerSync({ store: new SaveStore(st), base: () => sv.base, fetchFn: net.fetchFn, getTap: () => tap, ...quick });
  await a.connect();
  await a.whenIdle();
  for (let i = 1; i <= 12; i++) { sv.tick(31000); play(st, `乙·第${i}段`, 10 + i); net.drop = true; await a.upload(0); }
  net.drop = false;
  sv.tick(31000);
  play(st, '乙·没传的最后一段', 50); // 还没来得及传就被杀了
  _resetMem();
  const b = createServerSync({ store: new SaveStore(st), base: () => sv.base, fetchFn: net.fetchFn, getTap: () => tap, ...quick });
  const s = await b.connect();
  await b.whenIdle();
  assert.equal(s.phase, 'ready');
  assert.ok(st.getItem('wendao.v3.slot.0').includes('乙·没传的最后一段'), '本机那段还在');
  if (st.getItem('wendao.v3.dirty') === '1') await b.upload(0);
  assert.ok((await serverLatest(sv, st)).includes('乙·没传的最后一段'), '而且传上去了');
  sv.srv.closeAllConnections?.(); sv.srv.close();
});

test('上次打开游戏发出的存档迟到送达（另一个身份）、这时取进度又一直失败：直接看冲突回包认出是自己传的，不下载、不用再问一次', { skip: !hasLive && '没有隔壁的线上服务器代码' }, async () => {
  _resetMem();
  const sv = await liveServer();
  const net = lossyNet(sv);
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 5, karmaPoints: 5, runs: 1, cycle: 1 }));
  play(st, '丙·开局', 5);
  st.setItem('wendao.v3.pushId', JSON.stringify(['oldpushpid1'])); // 上次打开时发出的那份的上传编号（本机记着）
  const b = createServerSync({ store: new SaveStore(st), base: () => sv.base, fetchFn: net.fetchFn, getTap: () => tap, ...quick });
  assert.equal((await b.connect()).phase, 'ready');
  await b.whenIdle();
  // 上次打开游戏（被杀前）发出的一份存档，这时才送到服务器：身份是上次的，上传编号本机记着
  const token = st.getItem('wendao.v3.token');
  const me0 = await (await fetch(`${sv.base}/v1/me`, { headers: { Authorization: `Bearer ${token}` } })).json();
  const late = await fetch(`${sv.base}/v1/save`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ bundle: { kind: 'wendao-cloud', v: 2, meta: { karmaEarned: 5, runs: 1, cycle: 1 }, slots: { 0: life('丙·上次的', 4) } }, summary: { pid: 'oldpushpid1', w: 'lastsession1', q: 9 }, baseId: me0.save.id }) });
  assert.equal(late.status, 200);
  net.failMe = true;
  sv.tick(31000);
  play(st, '丙·这次又玩的', 30);
  const before = net.calls.length;
  const r1 = await b.upload(0);
  assert.equal(r1.ok, false, '先撞冲突');
  sv.tick(31000);
  const r2 = await b.upload(0); // 认下存档号后再传
  assert.equal(r2.ok, true, JSON.stringify(r2));
  assert.equal(net.calls.slice(before).filter((c) => c === 'GET /v1/me' || c === 'GET /v1/save').length, 0, '没有再问进度、没有下载');
  assert.ok((await serverLatest(sv, st)).includes('丙·这次又玩的'));
  assert.ok(st.getItem('wendao.v3.slot.0').includes('丙·这次又玩的'), '本机进度没被盖掉');
  sv.srv.closeAllConnections?.(); sv.srv.close();
});

test('真的是别的手机存过：照旧以服务器为准（不会因为新机制把别人的进度盖掉）', { skip: !hasLive && '没有隔壁的线上服务器代码' }, async () => {
  _resetMem();
  const sv = await liveServer();
  const net = lossyNet(sv);
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 5, karmaPoints: 5, runs: 1, cycle: 1 }));
  play(st, '丁·手机A', 5);
  const a = createServerSync({ store: new SaveStore(st), base: () => sv.base, fetchFn: net.fetchFn, getTap: () => tap, ...quick });
  await a.connect();
  await a.whenIdle();
  // 另一台手机（另一个身份）在同一个账号上存了更新的进度
  const token = st.getItem('wendao.v3.token');
  const latest = await (await fetch(`${sv.base}/v1/me`, { headers: { Authorization: `Bearer ${token}` } })).json();
  const other = await fetch(`${sv.base}/v1/save`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ bundle: { kind: 'wendao-cloud', v: 2, meta: { karmaEarned: 99, runs: 3, cycle: 1 }, slots: { 0: life('丁·手机B的进度', 90) } }, summary: { pid: 'phonebpid1', w: 'phonebbbbb', q: 1 }, baseId: latest.save.id }) });
  assert.equal(other.status, 200);
  play(st, '丁·手机A后来玩的', 30);
  await a.upload(0);
  assert.ok((await serverLatest(sv, st)).includes('丁·手机B的进度'), '服务器上的没被手机A盖掉');
  assert.ok(st.getItem('wendao.v3.slot.0').includes('丁·手机B的进度'), '手机A按服务器为准换成了手机B的进度');
  sv.srv.closeAllConnections?.(); sv.srv.close();
});
