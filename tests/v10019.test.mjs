// v10.0.19 两条线路：主地址（Cloudflare）在国内个别地区被掐断时（一秒内被拒、根本到不了服务器），
// 自动换到备用地址（美国服务器转发到同一个接口）。用真服务器代码跑（../../wendao-xian 或 ~/wendao-xian）。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const R = new URL('../src/engine/', import.meta.url).href;
const { createServerSync, diagnose } = await import(R + 'serverSave.js');
const route = await import(R + 'apiRoute.js');
const { SaveStore } = await import(R + 'save.js');

const rel = new URL('../../wendao-xian/server/wendao-api.mjs', import.meta.url);
const home = path.join(process.env.HOME || '', 'wendao-xian/server/wendao-api.mjs');
const liveFile = fs.existsSync(rel) ? rel.pathname : (fs.existsSync(home) ? home : '');

const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
const tap = { login: ({ success }) => success({ code: `phone${Math.random()}` }) };

/** 装好「网页」：两个地址写在页面里，手机存储用内存的。 */
function page({ backup = true } = {}) {
  const metas = { 'wendao-api-base': 'https://main.test/wendao-api', 'wendao-api-base-2': backup ? 'https://side.test/wendao-api' : '' };
  globalThis.document = { querySelector: (sel) => { const k = /name="([^"]+)"/.exec(sel)?.[1]; return k in metas ? { getAttribute: () => metas[k] } : null; } };
  globalThis.localStorage = mem();
  route._resetRoute({ now: () => Date.now() });
}

async function liveServer() {
  const { openDb, createApp } = await import(liveFile);
  const db = openDb(':memory:');
  const app = createApp(db, { adminKey: 'adm', exchange: async (code) => ({ openid: `oid_${code}` }) });
  const srv = http.createServer(app);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { srv, local: `http://127.0.0.1:${srv.address().port}/wendao-api` };
}

/** 网络：mainDown 时主地址一下就被拒；sideDown 时备用也被拒；tapDown 时 TapTap 网站也不通。其余转给本机真服务器。 */
function net(sv) {
  const n = { mainDown: false, sideDown: false, tapDown: false, calls: [] };
  n.fetchFn = async (url, opt = {}) => {
    const host = new URL(url).host;
    n.calls.push(`${host} ${opt.method || 'GET'} ${new URL(url).pathname.replace('/wendao-api', '')}`);
    if (host === 'www.taptap.cn' || host === 'img2-tc.tapimg.com') { if (n.tapDown) throw new TypeError('Failed to fetch'); return { ok: true, status: 0 }; }
    if (host === 'main.test' && n.mainDown) throw new TypeError('Failed to fetch');
    if (host === 'side.test' && n.sideDown) throw new TypeError('Failed to fetch');
    const local = url.replace(/^https:\/\/(main|side)\.test\/wendao-api/, sv.local);
    return fetch(local, opt);
  };
  return n;
}
const mk = (n, st) => createServerSync({ store: new SaveStore(st), fetchFn: n.fetchFn, getTap: () => tap, ...quick });

test('没配备用地址：只用主地址，换线路不生效', () => {
  page({ backup: false });
  assert.equal(route.activeBase(), 'https://main.test/wendao-api');
  assert.equal(route.switchRoute(), false);
  assert.equal(route.activeBase(), 'https://main.test/wendao-api');
});

test('手动指定了服务器地址（测试用）：不启用备用', () => {
  page();
  globalThis.localStorage.setItem('wendao.v3.apiBase', 'https://dev.test/wendao-api');
  assert.equal(route.backupBase(), '');
  assert.equal(route.activeBase(), 'https://dev.test/wendao-api');
});

test('主地址正常：一直走主地址，碰都不碰备用', { skip: !liveFile }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    const s = await mk(n, mem()).connect();
    assert.equal(s.phase, 'ready');
    assert.equal(s.via, 'a');
    assert.ok(n.calls.every((c) => !c.startsWith('side.test')), n.calls.join('\n'));
  } finally { sv.srv.close(); }
});

test('主地址一秒内被拒：自动换备用地址登录成功，并记住 30 分钟（重开游戏直接走备用）', { skip: !liveFile }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    n.mainDown = true;
    const st = mem();
    const s = await mk(n, st).connect();
    assert.equal(s.phase, 'ready', s.error);
    assert.equal(s.via, 'b');
    assert.ok(n.calls.some((c) => c === 'side.test POST /v1/login'), n.calls.join('\n'));
    assert.ok(Number(globalThis.localStorage.getItem('wendao.v3.routeB')) > Date.now());
    // 重开游戏：一上来就走备用，不再先撞主地址（只在后台探一下主地址通了没有）
    route._resetRoute();
    n.calls.length = 0;
    const s2 = await mk(n, st).connect();
    assert.equal(s2.phase, 'ready');
    assert.ok(n.calls.some((c) => c === 'side.test GET /v1/me' || c === 'side.test POST /v1/login'), n.calls.join('\n'));
    assert.ok(n.calls.every((c) => !c.startsWith('main.test') || c === 'main.test GET /v1/health'), n.calls.join('\n'));
  } finally { sv.srv.close(); }
});

test('两条都不通、TapTap 网站通：进不去，自检结果给出「网络是好的、连不上游戏服务器」', { skip: !liveFile }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    n.mainDown = true; n.sideDown = true;
    const srv = mk(n, mem());
    const s = await srv.connect();
    assert.equal(s.phase, 'error');
    for (let i = 0; i < 20 && !srv.status().diag; i++) await new Promise((r) => setTimeout(r, 10));
    const d = srv.status().diag;
    assert.ok(d, '应有自检结果');
    assert.equal(d.a, -1);
    assert.equal(d.b, -1);
    assert.ok(d.t >= 0);
  } finally { sv.srv.close(); }
});

test('自检：手机完全没网时三项都不通', async () => {
  page();
  const d = await diagnose({ fetchFn: async () => { throw new TypeError('Failed to fetch'); } });
  assert.deepEqual([d.a, d.b, d.t], [-1, -1, -1]);
});

test('进游戏后主地址断了、备用通：存档上传马上改走备用，一次就传上', { skip: !liveFile }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    const st = mem();
    const srv = mk(n, st);
    assert.equal((await srv.connect()).phase, 'ready');
    await srv.whenIdle();
    n.mainDown = true;
    st.setItem('wendao.v3.slot.0', JSON.stringify({ version: 8, savedAt: 5, state: { version: 8, char: { name: '甲', attrs: {}, inventory: [], realm: 1, layer: 0, hp: 10, age: 240, location: '青石镇', rootId: 'jin' }, scene: { id: 'hub' }, seed: 1, flags: {} } }));
    st.setItem('wendao.v3.dirty', '1');
    const r = await srv.upload(0);
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.ok(n.calls.includes('side.test PUT /v1/save'));
    assert.equal(route.routeName(), 'b');
  } finally { sv.srv.close(); }
});

test('手机自己说没联网（地铁、电梯）：失败不换线路', { skip: !liveFile }, async () => {
  page();
  const sv = await liveServer();
  const had = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true });
  try {
    const n = net(sv);
    n.mainDown = true;
    const s = await mk(n, mem()).connect();
    assert.equal(s.phase, 'error');
    assert.equal(route.routeName(), 'a');
    assert.ok(n.calls.every((c) => !c.startsWith('side.test') || c.includes('/v1/health')), n.calls.join('\n'));
  } finally {
    if (had) Object.defineProperty(globalThis, 'navigator', had); else delete globalThis.navigator;
    sv.srv.close();
  }
});

test('网慢等满超时（不是秒败）：不换线路', { skip: !liveFile }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    const clock = { t: 1e12 };
    const slowFetch = async (url, opt) => { if (new URL(url).host === 'main.test') { clock.t += 5000; throw new TypeError('Failed to fetch'); } return n.fetchFn(url, opt); };
    const s = await createServerSync({ store: new SaveStore(mem()), fetchFn: slowFetch, getTap: () => tap, now: () => clock.t, ...quick }).connect();
    assert.equal(s.phase, 'error');
    assert.equal(route.routeName(), 'a');
    assert.ok(!n.calls.some((c) => c.startsWith('side.test') && !c.includes('/v1/health')), n.calls.join('\n'));
  } finally { sv.srv.close(); }
});

test('走备用时转发机回错误页（502 网页）：马上换回主地址并登录成功', { skip: !liveFile }, async () => {
  page();
  globalThis.localStorage.setItem('wendao.v3.routeB', String(Date.now() + 10 * 60 * 1000));
  route._resetRoute();
  const sv = await liveServer();
  try {
    const n = net(sv);
    const f = async (url, opt) => {
      if (new URL(url).host === 'side.test') { n.calls.push('side 502'); return new Response('<html>502 Bad Gateway</html>', { status: 502, headers: { 'Content-Type': 'text/html' } }); }
      return n.fetchFn(url, opt);
    };
    assert.equal(route.routeName(), 'b');
    const s = await createServerSync({ store: new SaveStore(mem()), fetchFn: f, getTap: () => tap, ...quick }).connect();
    assert.equal(s.phase, 'ready', s.error);
    assert.equal(route.routeName(), 'a');
    assert.equal(globalThis.localStorage.getItem('wendao.v3.routeB'), null);
  } finally { sv.srv.close(); }
});

test('走备用期间：后台探到主地址通了就换回主线路', async () => {
  page();
  route.switchRoute();
  assert.equal(route.routeName(), 'b');
  route._resetRoute(); // 重开游戏：从手机里读回「走备用」，上次探测时间清零
  assert.equal(route.routeName(), 'b');
  let probes = 0;
  route.maybeProbeMain(async (url) => { probes++; assert.equal(url, 'https://main.test/wendao-api/v1/health'); return { ok: true, json: async () => ({ ok: true }) }; });
  for (let i = 0; i < 40 && route.routeName() === 'b'; i++) await new Promise((r) => setTimeout(r, 50));
  assert.equal(route.routeName(), 'a');
  assert.equal(probes, 2, 'v10.0.20 要连续两次探通才换回');
});

test('走备用满 30 分钟：同一次打开里也自动回主线路', () => {
  page();
  let t = 1e12;
  route._resetRoute({ now: () => t });
  route.switchRoute();
  assert.equal(route.routeName(), 'b');
  t += 31 * 60 * 1000;
  assert.equal(route.routeName(), 'a');
  route._resetRoute({ now: () => Date.now() });
});
