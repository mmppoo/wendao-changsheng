// v10.0.14 独立审查复现的登录问题（修好后必须一直通过）
import test from 'node:test';
import assert from 'node:assert/strict';

const R = new URL("../src/engine/", import.meta.url).href;
const { createServerSync, _resetMem } = await import(R + 'serverSave.js');
const { SaveStore } = await import(R + 'save.js');

const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
const life = (name, savedAt = 1) => ({ version: 8, savedAt, state: { version: 8, char: { name, attrs: {}, inventory: [], realm: 1, layer: 0, hp: 10, age: 240, location: '青石镇', rootId: 'jin' }, scene: { id: 'hub' }, seed: name.length, flags: {} } });

function srv({ hook = null, cfg = undefined } = {}) {
  const db = new Map(); let id = 100; let codeNo = 7;
  const fetchFn = async (url, opt) => {
    const path = url.replace('https://srv', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    const err = (s, e) => ({ ok: false, status: s, json: async () => ({ error: e }) });
    if (path === '/v1/events') return ok({});
    if (hook) { const h = await hook(path, opt, body, db); if (h) return h; }
    const meta = (z) => (z ? { id: z.id, summary: z.summary } : null);
    if (path === '/v1/login') { const z = (db.get(codeNo) || []).at(-1); return ok({ token: `tok${codeNo}`, player: { no: codeNo }, save: meta(z), cfg }); }
    const no = Number(String(opt.headers.Authorization || '').replace('Bearer tok', ''));
    if (!no) return err(401, '没有登录');
    const list = db.get(no) || []; const latest = list.at(-1);
    if (path === '/v1/me') return ok({ player: { no }, save: meta(latest), cfg });
    if (path === '/v1/save' && opt.method === 'GET') return ok({ save: latest ? { id: latest.id, bundle: latest.bundle } : null });
    if (path === '/v1/save' && opt.method === 'PUT') {
      if (body.baseId != null && (!latest || Number(body.baseId) !== latest.id)) return err(409, 'conflict');
      const nid = id++; list.push({ id: nid, bundle: body.bundle, summary: body.summary }); db.set(no, list);
      return ok({ id: nid });
    }
    return err(404, 'x');
  };
  return { db, fetchFn, setCode: (n) => { codeNo = n; } };
}
const tap = { login: ({ success }) => success({ code: 'c' }) };
const mk = (sv, st, more = {}) => createServerSync({ store: more.store || new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick, ...more });

async function seedA(sv, st) {
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 50, karmaPoints: 50, runs: 1, cycle: 1 }));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5)));
  const a = mk(sv, st); await a.connect(); await a.whenIdle(); return a;
}

test('【复现1】慢路径（服务器关了快速进入 / 快速进入被停用 / 凭证过期）+ 手机换了 TapTap 账号 + 上一个账号的补传失败：上一个账号没传的进度被清掉，服务器上也没有', async () => {
  _resetMem();
  let putFail = false;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => (putFail && p === '/v1/save' && o.method === 'PUT' ? { ok: false, status: 502, json: async () => ({ error: 'bad gateway' }) } : null) });
  const st = mem();
  await seedA(sv, st);
  // 玩家在账号 7 上又玩了一世（本机有未传改动），然后被系统杀掉
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲·未传的新进度', 99)));
  st.setItem('wendao.v3.dirty', '1');
  // 下次打开：手机上 TapTap 已是账号 8；这一刻上传恰好失败（弱网 / 502）
  sv.setCode(8); putFail = true;
  const b = mk(sv, st);
  const s = await b.connect();
  assert.equal(s.phase, 'ready');
  const local = st.getItem('wendao.v3.slot.0') || '';
  const server7 = JSON.stringify(sv.db.get(7).at(-1).bundle);
  const lost = !local.includes('未传的新进度') && !server7.includes('未传的新进度') && !Object.values(Object.fromEntries(st.m)).some((v) => String(v).includes('未传的新进度'));
  console.log('  本机还有吗:', local.includes('未传的新进度'), ' 服务器7号有吗:', server7.includes('未传的新进度'), ' 手机任何键里还有吗:', !lost);
  assert.equal(lost, false, '账号 7 未传的进度被永久清掉了');
});

test('【复现2】tap.login 一直不回调（容器卡住）：新玩家/慢路径要在登录页干等多久', async () => {
  _resetMem();
  const real = globalThis.setTimeout; const SCALE = 20; // 时间加速倍数（太大的话机器一忙计时就偏）
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, (ms || 0) / SCALE, ...a); h.unref = () => h; return h; };
  try {
    const sv = srv();
    const hang = { login: () => {} };
    const waits = [];
    const T0 = Date.now(); const vnow = () => T0 + (Date.now() - T0) * SCALE + waits.reduce((a, x) => a + x, 0);
    const b = mk(sv, mem(), { getTap: () => hang, now: vnow, sleep: async (ms) => { waits.push(ms); } });
    const t0 = Date.now();
    const s = await b.connect();
    const virt = (Date.now() - t0) * SCALE + waits.reduce((a, x) => a + x, 0);
    console.log(`  结果 ${s.phase}，约 ${Math.round(virt / 1000)} 秒后才显示「重试」`);
    assert.ok(virt < 15000, `tap.login 不回调时要等约 ${Math.round(virt / 1000)} 秒才报错`);
  } finally { globalThis.setTimeout = real; }
});

test('【复现3】请求卡住不回（隧道连接被重置、弱网丢包）：老玩家快速进入要等多久才报错', async () => {
  _resetMem();
  const real = globalThis.setTimeout; const SCALE = 20; // 时间加速倍数（太大的话机器一忙计时就偏）
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, (ms || 0) / SCALE, ...a); h.unref = () => h; return h; };
  try {
    const sv = srv({ hook: (p, o) => (p === '/v1/me' ? new Promise((_, rej) => o.signal?.addEventListener('abort', () => rej(new Error('abort')))) : null) });
    const st = mem();
    st.setItem('wendao.v3.token', 'tok7'); st.setItem('wendao.v3.player', JSON.stringify({ no: 7 }));
    const waits = [];
    const T0 = Date.now(); const vnow = () => T0 + (Date.now() - T0) * SCALE + waits.reduce((a, x) => a + x, 0);
    const b = mk(sv, st, { now: vnow, setTimer: (fn, ms) => real(fn, ms / SCALE), clearTimer: (h) => clearTimeout(h), sleep: async (ms) => { waits.push(ms); } });
    const t0 = Date.now();
    const s = await b.connect();
    const virt = (Date.now() - t0) * SCALE + waits.reduce((a, x) => a + x, 0);
    console.log(`  结果 ${s.phase}，约 ${Math.round(virt / 1000)} 秒后才显示「重试」`);
    assert.ok(virt < 15000, `请求卡住时要等约 ${Math.round(virt / 1000)} 秒才报错`);
  } finally { globalThis.setTimeout = real; }
});

test('【复现4】第一次 /v1/login 卡住、第二次正常（线上 26～39 秒那批）：一次卡顿就吃掉 20 秒', async () => {
  _resetMem();
  const real = globalThis.setTimeout; const SCALE = 20; // 时间加速倍数（太大的话机器一忙计时就偏）
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, (ms || 0) / SCALE, ...a); h.unref = () => h; return h; };
  try {
    let n = 0;
    const sv = srv({ hook: (p, o) => (p === '/v1/login' && ++n === 1 ? new Promise((_, rej) => o.signal?.addEventListener('abort', () => rej(new Error('abort')))) : null) });
    const waits = [];
    const T0 = Date.now(); const vnow = () => T0 + (Date.now() - T0) * SCALE + waits.reduce((a, x) => a + x, 0);
    const b = mk(sv, mem(), { now: vnow, setTimer: (fn, ms) => real(fn, ms / SCALE), clearTimer: (h) => clearTimeout(h), sleep: async (ms) => { waits.push(ms); } });
    const t0 = Date.now();
    const s = await b.connect();
    const virt = (Date.now() - t0) * SCALE + waits.reduce((a, x) => a + x, 0);
    console.log(`  结果 ${s.phase}，第二次才成功，纯等待约 ${Math.round(virt / 1000)} 秒（不含真实网络时间）`);
    assert.ok(virt < 10000, `一次卡顿多等约 ${Math.round(virt / 1000)} 秒`);
  } finally { globalThis.setTimeout = real; }
});

test('【复现1b】旧账号凭证已失效（401）+ 手机换了 TapTap 账号：不用断网也必丢', async () => {
  _resetMem();
  let dead7 = false;
  const sv = srv({ hook: async (p, o) => (dead7 && o.headers.Authorization === 'Bearer tok7' ? { ok: false, status: 401, json: async () => ({ error: '登录已过期' }) } : null) });
  const st = mem();
  await seedA(sv, st);
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲·未传的新进度', 99)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); dead7 = true;
  const b = mk(sv, st);
  const s = await b.connect();
  const anywhere = [...st.m.values()].some((v) => String(v).includes('未传的新进度')) || JSON.stringify(sv.db.get(7)).includes('未传的新进度');
  console.log('  结果', s.phase, s.player?.no, ' 进度还在吗:', anywhere);
  assert.ok(anywhere, '账号 7 未传的进度被永久清掉了');
});

// ---------- v10.0.14 修复后的完整闭环：存底不只是「没丢」，还要能回到原主人手里 ----------
test('v10.0.14 存底闭环①：换号时补传失败存了底，网络恢复后下次打开替原主人补传上去', async () => {
  _resetMem();
  let putFail = false;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => (putFail && p === '/v1/save' && o.method === 'PUT' ? { ok: false, status: 502, json: async () => ({ error: 'bad gateway' }) } : null) });
  const st = mem();
  await seedA(sv, st);
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲·未传的新进度', 99)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); putFail = true;
  await mk(sv, st).connect();
  assert.ok(st.getItem('wendao.v3.orphan.7'));
  putFail = false;
  const c = mk(sv, st);
  assert.equal((await c.connect()).phase, 'ready');
  await c.whenIdle();
  assert.ok(JSON.stringify(sv.db.get(7).at(-1).bundle).includes('未传的新进度'), '原主人服务器上要有这段进度');
  assert.equal(st.getItem('wendao.v3.orphan.7'), null, '传完存底要清掉');
  assert.ok(!JSON.stringify(sv.db.get(8) || []).includes('未传的新进度'), '绝不能传到新账号');
});

test('v10.0.14 存底闭环②：旧凭证已失效没法替他传，原主人换回来登录时并回本机并传上去', async () => {
  _resetMem();
  let dead7 = false;
  const sv = srv({ hook: async (p, o) => (dead7 && o.headers.Authorization === 'Bearer tok7' ? { ok: false, status: 401, json: async () => ({ error: '登录已过期' }) } : null) });
  const st = mem();
  await seedA(sv, st);
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲·未传的新进度', 99)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); dead7 = true;
  const b = mk(sv, st); await b.connect(); await b.whenIdle();
  assert.ok(st.getItem('wendao.v3.orphan.7'));
  // 原主人换回来（服务器给他新凭证；旧的 tok7 已失效这件事不影响新登录）
  dead7 = false; sv.setCode(7);
  const c = mk(sv, st);
  assert.equal((await c.connect()).phase, 'ready');
  await c.whenIdle();
  assert.ok(String(st.getItem('wendao.v3.slot.0')).includes('未传的新进度'), '本机要换回原主人的新进度');
  assert.ok(JSON.stringify(sv.db.get(7).at(-1).bundle).includes('未传的新进度'), '并且传上服务器');
  assert.equal(st.getItem('wendao.v3.orphan.7'), null);
});

test('v10.0.14 TapTap 登录晚到（超过 4 秒才回）：不重复调用，晚到的码自动用上、直接进去', async () => {
  _resetMem();
  const sv = srv();
  let calls = 0; let later = null;
  const slow = { login: ({ success }) => { calls++; later = () => success({ code: 'late' }); } };
  const timers = [];
  const b = mk(sv, mem(), { getTap: () => slow, setTimer: (fn) => { timers.push(fn); return timers.length; }, clearTimer: () => {} });
  const real = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, Math.min(ms || 0, 5), ...a); h.unref = () => h; return h; };
  try {
    const s = await b.connect();
    assert.notEqual(s.phase, 'ready');
    assert.equal(calls, 1, '一次没回之前不再重复调用 tap.login');
    later(); // TapTap 终于回了
    for (let i = 0; i < 50 && b.status().phase !== 'ready'; i++) await new Promise((r) => real(r, 5));
    assert.equal(b.status().phase, 'ready', '晚到的码要自动用上');
    assert.equal(calls, 1);
  } finally { globalThis.setTimeout = real; }
});

test('v10.0.14 断网打开：先报错亮出重试，网络恢复后不用点也会自动连上', async () => {
  _resetMem();
  let down = true;
  const sv = srv({ hook: async () => (down ? Promise.reject(new TypeError('Failed to fetch')) : null) });
  const timers = [];
  const b = mk(sv, mem(), { setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimer: () => {} });
  const s = await b.connect();
  assert.equal(s.phase, 'error');
  const auto = timers.find((t) => t.ms === 5000); // 自动重连第一次 5 秒（请求自己的超时计时是 6 秒、15 秒，别认错）
  assert.ok(auto, '要排一次自动重连');
  down = false;
  auto.fn();
  for (let i = 0; i < 50 && b.status().phase !== 'ready'; i++) await new Promise((r) => setTimeout(r, 5));
  assert.equal(b.status().phase, 'ready');
});

test('v10.0.14 上传途中玩家又存了档（经过游戏正常记一笔）：旧上传传完不清「有未传改动」，新进度会再传上去，一步不丢', async () => {
  _resetMem();
  let gate = null;
  const sv = srv({ hook: async (p, o) => { if (p === '/v1/save' && o.method === 'PUT' && gate) { const g = gate; gate = null; await g; } return null; } });
  const st = mem();
  const timers = [];
  const a = mk(sv, st, { setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimer: () => {} });
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 1, karmaPoints: 1, runs: 1, cycle: 1 }));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('旧', 1)));
  await a.connect(); await a.whenIdle();
  // 第二次上传卡在路上
  let release = null;
  gate = new Promise((r) => { release = r; });
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('第二版', 2)));
  a.markDirty(true);
  const up = a.upload(0);
  await new Promise((r) => setTimeout(r, 5));
  // 上传还没回来，玩家又存了一次（游戏正常存档会走 markDirty）
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('第三版·最新', 3)));
  a.markDirty();
  release();
  await up;
  assert.equal(st.getItem('wendao.v3.dirty'), '1', '旧上传传完不能把新改动的标记清掉');
  await a.upload(0);
  assert.ok(JSON.stringify(sv.db.get(7).at(-1).bundle).includes('第三版·最新'), '最新进度要传上服务器');
  assert.equal(st.getItem('wendao.v3.dirty'), null);
});

test('v10.0.14 连不上服务器时，登录失败的记录不丢：交给手机里的队列，连上后补发（以前当场发不出去就没了，看不见谁进不去）', async () => {
  _resetMem();
  const queued = [];
  const fetchFn = async () => { throw new TypeError('Failed to fetch'); };
  const b = createServerSync({ store: new SaveStore(mem()), base: () => 'https://srv', fetchFn, getTap: () => tap, ...quick, onReportQueue: (k, n, d, t) => queued.push({ k, n, d, t }) });
  const s = await b.connect();
  assert.equal(s.phase, 'error');
  await new Promise((r) => setTimeout(r, 5));
  const f = queued.find((e) => e.k === 'login' && e.n === 'fail');
  assert.ok(f, '失败记录进了队列');
  assert.equal(f.d.late, 1);
  assert.ok(f.t > 0);
});
