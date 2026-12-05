// v10.0.4 存档双备份：先传自家服务器，再传 TapTap 云存档
import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const { createServerSync, SERVER_MIN_GAP_MS } = await import('../src/engine/serverSave.js');

function fakeStore(summary = { runs: 2, karma: 100, cycle: 1, n: 1, s: { 0: 10 } }) {
  return {
    merged: null,
    exportBundle: (t) => ({ kind: 'wendao-cloud', v: 1, savedAt: t, meta: { runs: summary.runs }, slots: {} }),
    summary: () => summary,
    async mergeBundle(b) { this.merged = b; return { filled: ['1'], replaced: [], kept: [] }; },
  };
}
/** 假服务器：记下收到的请求。 */
function fakeServer({ remote = null, rejectTap = false } = {}) {
  const calls = [];
  const saves = [];
  const fetchFn = async (url, opt) => {
    const path = url.replace('https://srv', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    calls.push({ method: opt.method, path, body, auth: opt.headers.Authorization || '' });
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    const err = (status, error) => ({ ok: false, status, json: async () => ({ error }) });
    if (path === '/v1/login') {
      if (rejectTap && body.code.startsWith('tap')) return err(401, 'TapTap 登录校验失败');
      return ok({ token: `tok-${body.code}`, player: { no: body.code.startsWith('anon:') ? 100009 : 100001 } });
    }
    if (!opt.headers.Authorization) return err(401, '没有登录');
    if (path === '/v1/me') return ok({ player: { no: 100001 }, save: remote });
    if (path === '/v1/save' && opt.method === 'PUT') { saves.push(body); return ok({ id: saves.length, savedAt: 1 }); }
    if (path === '/v1/save' && opt.method === 'GET') return ok({ save: { id: 9, bundle: { kind: 'wendao-cloud', v: 1, meta: { runs: 9 }, slots: {} } } });
    return err(404, '没有这个接口');
  };
  return { calls, saves, fetchFn };
}
function clock() {
  let t = 1_800_000_000_000;
  const timers = [];
  return {
    now: () => t,
    setTimer: (fn, ms) => { const h = { fn, at: t + ms }; timers.push(h); return h; },
    clearTimer: (h) => { const i = timers.indexOf(h); if (i >= 0) timers.splice(i, 1); },
    async advance(ms) {
      t += ms;
      for (const h of timers.filter((q) => q.at <= t)) { timers.splice(timers.indexOf(h), 1); await h.fn(); }
    },
  };
}
const tapOk = { login: ({ success }) => success({ code: 'tapcode1' }) };

test('没配服务器地址：整个不启用，不发任何请求', async () => {
  mem.clear();
  const sv = fakeServer();
  const s = createServerSync({ store: fakeStore(), base: () => '', fetchFn: sv.fetchFn, getTap: () => tapOk });
  assert.equal((await s.init()).phase, 'off');
  s.markDirty(true);
  assert.equal(sv.calls.length, 0);
});

test('TapTap 登录换玩家号，存档带版本和进度摘要传上去；一分钟内不重复传', async () => {
  mem.clear();
  const sv = fakeServer();
  const c = clock();
  const s = createServerSync({ store: fakeStore(), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tapOk, ...c });
  const st = await s.init();
  assert.equal(st.phase, 'ready');
  assert.equal(st.via, 'taptap');
  assert.equal(sv.calls[0].body.code, 'tapcode1');
  const r = await s.upload();
  assert.equal(r.ok, true);
  assert.equal(sv.saves.length, 1);
  assert.equal(sv.saves[0].summary.runs, 2);
  assert.equal(sv.saves[0].bundle.kind, 'wendao-cloud');
  assert.ok('ver' in sv.saves[0].bundle);
  assert.equal((await s.upload()).ok, false, '刚传过不马上再传');
  s.markDirty(true);
  await c.advance(SERVER_MIN_GAP_MS + 10);
  assert.equal(sv.saves.length, 2, '过了间隔自动补传');
});

test('只认 TapTap 账号：拿不到 TapTap 登录就不往服务器传，也不拿设备号顶替', async () => {
  mem.clear();
  const sv = fakeServer();
  const s = createServerSync({ store: fakeStore(), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => null, ...clock() });
  const st = await s.init();
  assert.equal(st.phase, 'notap');
  assert.equal(sv.calls.length, 0, '一个请求都不发');
  assert.equal((await s.upload()).ok, false);
  assert.equal(sv.saves.length, 0);
  // TapTap 登录码没过校验：报错，不顶替
  const sv2 = fakeServer({ rejectTap: true });
  const s2 = createServerSync({ store: fakeStore(), base: () => 'https://srv', fetchFn: sv2.fetchFn, getTap: () => tapOk, ...clock() });
  assert.equal((await s2.init()).phase, 'error');
  assert.ok(!sv2.calls.some((c) => String(c.body?.code).startsWith('anon:')));
});

test('服务器上的进度比本机多：停住上传，可以找回（合并）', async () => {
  mem.clear();
  const sv = fakeServer({ remote: { id: 3, savedAt: 5, summary: { runs: 9, karma: 900, cycle: 2, n: 3 } } });
  const store = fakeStore({ runs: 0, karma: 0, cycle: 1, n: 0, s: {} });
  const s = createServerSync({ store, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tapOk, ...clock() });
  assert.equal((await s.init()).phase, 'ahead');
  assert.equal((await s.upload()).ok, false, '服务器进度多时不上传，免得空档盖上去（服务器其实只追加，这里再保险一层）');
  const res = await s.restore();
  assert.equal(store.merged.meta.runs, 9);
  assert.deepEqual(res.filled, ['1']);
  assert.equal(s.status().phase, 'ready');
});

test('连不上服务器：不报错打断，记下原因，稍后重试', async () => {
  mem.clear();
  const c = clock();
  let up = false;
  const fetchFn = async (...a) => { if (!up) throw new TypeError('network'); return fakeServer().fetchFn(...a); };
  const s = createServerSync({ store: fakeStore(), base: () => 'https://srv', fetchFn, getTap: () => tapOk, ...c });
  const st = await s.init();
  assert.equal(st.phase, 'error');
  assert.match(st.error, /连不上/);
  up = true;
  await c.advance(3 * 60 * 1000);
  s.markDirty(true);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(s.status().phase, 'ready');
});

test('老玩家第一次打开新版：服务器上没有存档，连上就补传一份（停在首页也备份）', async () => {
  mem.clear();
  const sv = fakeServer();
  const c = clock();
  const s = createServerSync({ store: fakeStore(), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tapOk, ...c });
  await s.init();
  await c.advance(10);
  assert.equal(sv.saves.length, 1);
});
