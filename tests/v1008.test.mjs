// v10.0.8 打开游戏「任何情况都要进得去」：临时出错自动再试、TapTap 不回话不卡死、失败原因报给服务器
import test from 'node:test';
import assert from 'node:assert/strict';

const settle = (sync) => { const c = sync.connect; sync.connect = async () => { const r = await c(); await sync.whenIdle(); return sync.status(); }; return sync; };
const { createServerSync } = await import('../src/engine/serverSave.js');
const { SaveStore } = await import('../src/engine/save.js');
const cloudMod = await import('../src/engine/cloud.js');

/** 假服务器：fail(path) 返回要出的错（{status, error} 或 'net' 断网），不返回就正常。 */
function fakeServer(fail = () => null) {
  const db = new Map();
  let nextId = 1;
  const seen = [];
  const events = [];
  let codes = 0;
  const fetchFn = async (url, opt) => {
    const path = url.replace('https://srv', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    const err = (status, error) => ({ ok: false, status, json: async () => ({ error }) });
    seen.push(`${opt.method} ${path}`);
    if (path === '/v1/events') { events.push(...body.events.map((e) => ({ ...e, ver: body.ver }))); return ok({ ok: true }); }
    const f = fail(path, opt, seen);
    if (f === 'net') throw new TypeError('Failed to fetch');
    if (f) return err(f.status, f.error);
    if (path === '/v1/login') { codes++; const l = db.get(7) || []; const z = l[l.length - 1]; return ok({ token: 'tok7', player: { no: 7 }, save: z ? { id: z.id } : null }); }
    const no = Number(String(opt.headers.Authorization || '').replace('Bearer tok', ''));
    if (!no) return err(401, '没有登录');
    const list = db.get(no) || [];
    const latest = list[list.length - 1];
    if (path === '/v1/me') return ok({ player: { no }, save: latest ? { id: latest.id } : null });
    if (path === '/v1/save' && opt.method === 'GET') return ok({ save: latest ? { id: latest.id, bundle: latest.bundle } : null });
    if (path === '/v1/save' && opt.method === 'PUT') { const id = nextId++; list.push({ id, bundle: body.bundle }); db.set(no, list); return ok({ id }); }
    return err(404, 'x');
  };
  return { db, fetchFn, seen, events, codes: () => codes };
}
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
const tap = { login: ({ success }) => success({ code: 'c' }) };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
const boot = (sv, more = {}) => settle(createServerSync({ store: more.store || new SaveStore(mem()), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick, ...more }));

test('TapTap 一次性码校验没过（今天真出过 5 次）：自动换个码再登，玩家不用点重试', async () => {
  let n = 0;
  const sv = fakeServer((p) => (p === '/v1/login' && n++ === 0 ? { status: 401, error: 'TapTap 登录校验失败（1040029）' } : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'ready', s.error);
  assert.equal(sv.events.at(-1).n, 'ok');
  assert.equal(sv.events.at(-1).d.tries, 2);
});

test('断网两次后恢复：自动再试，第三次进得去', async () => {
  let n = 0;
  const sv = fakeServer((p) => (p === '/v1/me' && n++ < 2 ? 'net' : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'ready', s.error);
});

test('服务器忙（500 / 429）：自动再试', async () => {
  let n = 0;
  const sv = fakeServer((p) => (p === '/v1/login' ? [{ status: 502, error: 'Bad Gateway' }, { status: 429, error: '登录太频繁，稍后再试' }][n++] || null : null));
  assert.equal((await boot(sv).connect()).phase, 'ready');
});

test('一直连不上：试 3 次后停下显示重试，并把卡在哪一步、什么原因报给服务器', async () => {
  const sv = fakeServer((p) => (p === '/v1/login' ? 'net' : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'error');
  assert.equal(s.error, '网络连接失败');
  const f = sv.events.find((e) => e.k === 'login' && e.n === 'fail');
  assert.ok(f, '报了失败');
  assert.equal(f.d.step, 'login');
  assert.equal(f.d.tries, 3);
  assert.equal(sv.seen.filter((x) => x === 'POST /v1/login').length, 3);
});

test('不是临时性的错（比如 400）：不白试，马上停下并显示真实原因', async () => {
  const sv = fakeServer((p) => (p === '/v1/login' ? { status: 400, error: '缺少登录码' } : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'error');
  assert.equal(s.error, '缺少登录码');
  assert.equal(sv.seen.filter((x) => x === 'POST /v1/login').length, 1);
});

test('TapTap 登录一直不回话：v10.0.14 起每次只等 4 秒、不重复调用，报「没有回应」（不说成没登录），可重试、会自动再连', async () => {
  const sv = fakeServer();
  let calls = 0;
  const silent = { login: () => { calls++; } };
  const real = globalThis.setTimeout;
  // 把 4 秒以上的等待压成立刻
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, ms >= 4000 ? 0 : ms, ...a); h.unref = () => h; return h; };
  try {
    const s = await boot(sv, { getTap: () => silent }).connect();
    assert.equal(s.phase, 'error');
    assert.equal(s.error, 'TapTap 登录没有回应');
    assert.equal(sv.events.at(-1).d.noTap, false);
    assert.ok(sv.events.at(-1).d.tries >= 2, '容器在但不回话：也会再试');
    assert.equal(calls, 1, '上一次没回之前不重复调用 tap.login');
  } finally { globalThis.setTimeout = real; }
});

test('读 TapTap 老云存档一直没结果：新玩家照样进游戏（以前会永远卡在「正在同步云端存档」）', async () => {
  const sv = fakeServer();
  const real = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, ms >= 15000 ? 0 : ms, ...a); h.unref = () => h; return h; };
  try {
    const s = await boot(sv, { onMigrate: () => new Promise(() => {}) }).connect();
    assert.equal(s.phase, 'ready', s.error);
    assert.equal(s.launch, 'migrate');
    assert.equal(sv.db.get(7).length, 1, '空进度传上了服务器');
  } finally { globalThis.setTimeout = real; }
});

test('TapTap 云存档接口不回话：15 秒按失败算，不卡住', async () => {
  const real = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, ms >= 15000 ? 0 : ms, ...a); h.unref = () => h; return h; };
  try {
    const t = {
      env: { USER_DATA_PATH: '/u' },
      getCloudSaveManager: () => ({ getArchiveList: () => {}, createArchive() {}, updateArchive() {}, getArchiveData() {} }),
      getFileSystemManager: () => ({ writeFile() {}, readFile() {} }),
    };
    const c = cloudMod.createCloudSync({ store: new SaveStore(mem()), getTap: () => t });
    const s = await c.init();
    assert.equal(s.phase, 'error');
  } finally { globalThis.setTimeout = real; }
});

test('两台手机同时打开、上传撞车（409）：自动再试一次，以服务器为准进得去', async () => {
  let n = 0;
  const sv = fakeServer((p, opt) => (p === '/v1/save' && opt.method === 'PUT' && n++ === 0 ? { status: 409, error: '云端有更新的存档，请先合并' } : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'ready', s.error);
});

test('每个请求都带游戏版本号（服务器按版本查问题）', async () => {
  const heads = [];
  const sv = fakeServer();
  const fetchFn = (u, o) => { heads.push(o.headers['X-Wendao-Ver']); return sv.fetchFn(u, o); };
  await boot(sv, { fetchFn }).connect();
  assert.ok(heads.length >= 3 && heads.filter((h, i) => i < 3).every((h) => typeof h === 'string' && h.length > 0), JSON.stringify(heads));
});

test('TapTap 容器晚几秒才准备好：等它，照样进得去', async () => {
  const sv = fakeServer();
  let ready = false;
  setTimeout(() => { ready = true; }, 1200);
  const s = await boot(sv, { getTap: () => (ready ? tap : null) }).connect();
  assert.equal(s.phase, 'ready', s.error);
});

test('老玩家再次打开：不等 TapTap 换号，凭证直接问进度就进；后台再核对账号', async () => {
  const sv = fakeServer();
  const st = mem();
  const a = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick });
  assert.equal((await a.connect()).phase, 'ready');
  await a.whenIdle();
  let loginsBefore = sv.codes();
  // 第二次打开：TapTap 登录很慢（3 秒），也不该等它
  let slowCb = null;
  const slowTap = { login: ({ success }) => { slowCb = () => success({ code: 'c' }); } };
  const b = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => slowTap, ...quick });
  const s = await b.connect();
  assert.equal(s.phase, 'ready', s.error);
  assert.equal(sv.codes(), loginsBefore, '进游戏前没走 TapTap 换号');
  assert.equal(sv.events.at(-1).d.fast, true);
  slowCb();
  await b.whenIdle();
  assert.equal(sv.codes(), loginsBefore + 1, '进去以后后台核对了一次');
});

test('老玩家凭证过期（401）：自动改走 TapTap 登录，照样进', async () => {
  let expired = true;
  const sv = fakeServer((p, opt) => (p === '/v1/me' && expired && opt.headers.Authorization === 'Bearer tokOLD' ? { status: 401, error: '登录已过期' } : null));
  const st = mem();
  st.setItem('wendao.v3.token', 'tokOLD');
  st.setItem('wendao.v3.player', JSON.stringify({ no: 7 }));
  st.setItem('wendao.v3.owner', '7');
  const s = await boot(sv, { store: new SaveStore(st) }).connect();
  assert.equal(s.phase, 'ready', s.error);
});

test('本机就是服务器那份：不重复下载；本机存档被系统清掉了：照样下载回来', async () => {
  const sv = fakeServer();
  const st = mem();
  const a = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick });
  await a.connect(); await a.whenIdle();
  st.setItem('wendao.v3.meta', JSON.stringify({ karma: 5 }));
  st.setItem('wendao.v3.dirty', '1');
  const a2 = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick });
  await a2.connect(); await a2.whenIdle();
  const before = sv.seen.filter((x) => x === 'GET /v1/save').length;
  const b = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick });
  const s = await b.connect();
  assert.equal(s.launch, 'same');
  assert.equal(sv.seen.filter((x) => x === 'GET /v1/save').length, before, '没再下载');
  st.removeItem('wendao.v3.meta');
  const c = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick });
  const s2 = await c.connect();
  assert.equal(s2.launch, 'download');
  assert.equal(JSON.parse(st.getItem('wendao.v3.meta')).karma, 5, '下载回来了');
});

test('服务器关掉快速进入：老玩家也改走 TapTap 登录；公告能带到登录页', async () => {
  const sv = fakeServer();
  const f0 = sv.fetchFn;
  const fetchFn = async (u, o) => { const r = await f0(u, o); if (!/\/v1\/(login|me)$/.test(u)) return r; const j = await r.json(); return { ok: r.ok, status: r.status, json: async () => ({ ...j, cfg: { fast: false, notice: '今晚 2 点维护 10 分钟' } }) }; };
  const st = mem();
  const a = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn, getTap: () => tap, ...quick });
  const s1 = await a.connect(); await a.whenIdle();
  assert.equal(s1.notice, '今晚 2 点维护 10 分钟');
  const n = sv.codes();
  const b = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn, getTap: () => tap, ...quick });
  assert.equal((await b.connect()).phase, 'ready');
  assert.equal(sv.codes(), n + 1, '关掉后老玩家也走了 TapTap 登录');
});

test('修复登录：只清登录信息，没传上去的进度还在、下次照样补传', async () => {
  const sv = fakeServer();
  const st = mem();
  const a = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick });
  await a.connect(); await a.whenIdle();
  st.setItem('wendao.v3.meta', JSON.stringify({ karma: 9 }));
  st.setItem('wendao.v3.dirty', '1');
  a.repair();
  assert.equal(st.getItem('wendao.v3.token'), null);
  assert.equal(st.getItem('wendao.v3.dirty'), '1', '没传的改动标记还在');
  const b = createServerSync({ store: new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick });
  const s = await b.connect(); await b.whenIdle();
  assert.equal(s.launch, 'upload');
  assert.equal(sv.db.get(7).at(-1).bundle.meta.karma, 9, '补传上去了');
});
