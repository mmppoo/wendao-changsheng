// v10.0.14 独立审查复现的登录问题（修好后必须一直通过）
import test from 'node:test';
import assert from 'node:assert/strict';

const R = new URL("../src/engine/", import.meta.url).href;
const { createServerSync, _resetMem } = await import(R + 'serverSave.js');
const { SaveStore } = await import(R + 'save.js');

const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
/** 7 号的存底（编号 = 玩家号.血统号）：有就返回第一份的内容，没有返回 null。 */
const orphan7 = (st) => { for (const [k, v] of st.m) if (k.startsWith('wendao.v3.orphan.7.')) return v; return null; };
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
  assert.ok(orphan7(st));
  putFail = false;
  const c = mk(sv, st);
  assert.equal((await c.connect()).phase, 'ready');
  await c.whenIdle();
  assert.ok(JSON.stringify(sv.db.get(7).at(-1).bundle).includes('未传的新进度'), '原主人服务器上要有这段进度');
  assert.equal(orphan7(st), null, '传完存底要清掉');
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
  assert.ok(orphan7(st));
  // 原主人换回来（服务器给他新凭证；旧的 tok7 已失效这件事不影响新登录）
  dead7 = false; sv.setCode(7);
  const c = mk(sv, st);
  assert.equal((await c.connect()).phase, 'ready');
  await c.whenIdle();
  assert.ok(String(st.getItem('wendao.v3.slot.0')).includes('未传的新进度'), '本机要换回原主人的新进度');
  assert.ok(JSON.stringify(sv.db.get(7).at(-1).bundle).includes('未传的新进度'), '并且传上服务器');
  assert.equal(orphan7(st), null);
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

// ───── 第二轮复审（e6995c0）复现的问题 ─────

/** 7 号在这台手机从没同步成功过（没有存档号），后来在另一台手机玩出新进度；这台手机换成 8 号打开。 */
async function neverSynced7(sv, st, { putFail7 = () => false } = {}) {
  st.setItem('wendao.v3.owner', '7');
  st.setItem('wendao.v3.dirty', '1');
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲·这台手机的旧档', 3)));
  st.setItem('wendao.v3.prevToken', JSON.stringify({ no: 7, token: 'tok7' }));
  sv.db.set(7, [{ id: 50, bundle: { kind: 'wendao-cloud', v: 2, meta: { runs: 9 }, slots: { 0: life('甲·另一台手机的新进度', 90) } }, summary: {} }]);
  sv.setCode(8);
}

test('复审①：替别人补传时，这台手机从没同步过他的存档、服务器上已经有他别处的新进度——不能盖掉，留着等他本人回来并', async () => {
  _resetMem();
  let fail7 = true;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => (fail7 && o.headers.Authorization === 'Bearer tok7' && o.method === 'PUT' ? { ok: false, status: 502, json: async () => ({ error: 'x' }) } : null) });
  const st = mem();
  await neverSynced7(sv, st);
  const b = mk(sv, st); await b.connect(); await b.whenIdle();
  fail7 = false;
  for (let i = 0; i < 3; i++) { const c = mk(sv, st); await c.connect(); await c.whenIdle(); }
  const latest7 = JSON.stringify(sv.db.get(7).at(-1).bundle);
  assert.ok(latest7.includes('另一台手机的新进度'), '7 号服务器上的新进度不能被旧档压下去');
  assert.ok(orphan7(st), '存底留着，等 7 号本人回来');
  // 7 号本人回来：只添不覆盖，服务器那份（新）留着，这台手机的那个人物也不丢
  sv.setCode(7);
  const d = mk(sv, st); await d.connect(); await d.whenIdle();
  const after = JSON.stringify(sv.db.get(7).at(-1).bundle);
  assert.ok(after.includes('另一台手机的新进度') && after.includes('这台手机的旧档'), after.slice(0, 200));
});

test('复审①b：修复登录留下的旧凭证补传（rescueOwner）同样不能盖掉别处的新进度', async () => {
  _resetMem();
  const sv = srv({ cfg: { fast: false } });
  const st = mem();
  await neverSynced7(sv, st);
  const b = mk(sv, st); await b.connect(); await b.whenIdle();
  assert.ok(JSON.stringify(sv.db.get(7).at(-1).bundle).includes('另一台手机的新进度'));
  assert.equal(sv.db.get(7).length, 1, '一次都不该替他传');
});

test('复审：替别人补传遇到 409（他在别处存过）后不再每次整份重传', async () => {
  _resetMem();
  let puts = 0; let dead = false;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => {
    if (o.headers.Authorization === 'Bearer tok7' && o.method === 'PUT') { puts++; return dead ? { ok: false, status: 502, json: async () => ({ error: 'x' }) } : null; }
    return null;
  } });
  const st = mem();
  await seedA(sv, st);
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲·未传', 99)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); dead = true;
  const b = mk(sv, st); await b.connect(); await b.whenIdle();
  assert.ok(orphan7(st));
  // 7 号在别的手机又存了一份 → 存底的存档号过期，再传是 409
  sv.db.get(7).push({ id: 999, bundle: { kind: 'wendao-cloud', v: 2, meta: {}, slots: { 0: life('甲·别处', 100) } }, summary: {} });
  dead = false; puts = 0;
  for (let i = 0; i < 3; i++) { const c = mk(sv, st); await c.connect(); await c.whenIdle(); }
  assert.ok(puts <= 1, `整份重传了 ${puts} 次`);
  assert.ok(orphan7(st), '存底留着等 7 号本人回来');
});

test('复审③：存底主人回来、服务器在别处变过时，第 2～4 个角色也要并回来，放不下的存底不删', async () => {
  _resetMem();
  let dead7 = false;
  const sv = srv({ hook: async (p, o) => (dead7 && o.headers.Authorization === 'Bearer tok7' ? { ok: false, status: 401, json: async () => ({ error: '过期' }) } : null) });
  const st = mem();
  await seedA(sv, st);
  st.setItem('wendao.v3.slot.r1', JSON.stringify(life('角色二·新练的', 98)));
  st.setItem('wendao.v3.slot.r2', JSON.stringify(life('角色三·新建的', 97)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); dead7 = true;
  const b = mk(sv, st); await b.connect(); await b.whenIdle();
  assert.ok(orphan7(st));
  // 7 号在别处又存过（服务器变了）
  sv.db.get(7).push({ id: 998, bundle: { kind: 'wendao-cloud', v: 2, meta: { runs: 3 }, slots: { 0: life('甲', 80) } }, summary: {} });
  dead7 = false; sv.setCode(7);
  const c = mk(sv, st); await c.connect(); await c.whenIdle();
  const up = JSON.stringify(sv.db.get(7).at(-1).bundle);
  assert.ok(up.includes('角色二·新练的') && up.includes('角色三·新建的'), '四个角色位都要看');
  assert.equal(orphan7(st), null, '全放下了才删存底');
});

test('复审：存底之后本机没被换掉、还接着玩了：存底作废，绝不拿旧存底盖掉本机更新的进度', async () => {
  _resetMem();
  let dlFail = false;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => {
    if (o.headers.Authorization === 'Bearer tok7' && o.method === 'PUT') return { ok: false, status: 502, json: async () => ({ error: 'x' }) };
    if (dlFail && p === '/v1/save' && o.method === 'GET') return { ok: false, status: 502, json: async () => ({ error: 'x' }) };
    return null;
  } });
  const st = mem();
  await seedA(sv, st);
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 50)));
  st.setItem('wendao.v3.dirty', '1');
  sv.db.set(8, [{ id: 60, bundle: { kind: 'wendao-cloud', v: 2, meta: {}, slots: { 0: life('乙', 10) } }, summary: {} }]);
  sv.setCode(8); dlFail = true;
  await mk(sv, st).connect(); // 存了底，但 8 号的存档没下下来，本机还是 7 号的
  assert.equal(st.getItem('wendao.v3.owner'), '7');
  assert.ok(orphan7(st));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 70))); // 接着玩，进度更新
  dlFail = false; sv.setCode(7);
  const c = mk(sv, (st)); await c.connect(); await c.whenIdle();
  assert.equal(JSON.parse(st.getItem('wendao.v3.slot.0')).savedAt, 70, '本机更新的进度不能被存底盖回去');
  assert.equal(orphan7(st), null);
});

test('复审②：服务器每次都要 7.5 秒才回（慢网 / TapTap 换码慢）：第一次就能进；11 秒才回的，放宽后也能进', async () => {
  for (const [delay, maxTries] of [[7500, 1], [11000, 3]]) {
    _resetMem();
    const real = globalThis.setTimeout; const SCALE = 20;
    globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, (ms || 0) / SCALE, ...a); h.unref = () => h; return h; };
    try {
      let logins = 0;
      const sv = srv({ hook: (p, o) => (p === '/v1/login' ? (logins++, new Promise((res, rej) => {
        const t = real(() => res(null), delay / SCALE); o.signal?.addEventListener('abort', () => { clearTimeout(t); rej(new Error('abort')); });
      })) : null) });
      const timers = [];
      const T0 = Date.now(); const vnow = () => T0 + (Date.now() - T0) * SCALE;
      const b = mk(sv, mem(), { now: vnow, setTimer: (fn, ms) => { const h = real(fn, ms / SCALE); timers.push({ fn, ms, h }); return h; }, clearTimer: (h) => clearTimeout(h), sleep: async (ms) => new Promise((r) => real(r, ms / SCALE)) });
      await b.connect();
      for (let i = 0; i < 400 && b.status().phase !== 'ready'; i++) await new Promise((r) => real(r, 10));
      assert.equal(b.status().phase, 'ready', `服务器 ${delay} 毫秒才回时进不去`);
      assert.ok(logins <= maxTries, `服务器 ${delay} 毫秒：登录发了 ${logins} 次`);
    } finally { globalThis.setTimeout = real; }
  }
});

test('复审：一直连不上时自动重连有上限（不无限弹 TapTap、不一直耗电）；切回前台 3 秒内不重复连', async () => {
  _resetMem();
  const sv = srv({ hook: async () => Promise.reject(new TypeError('Failed to fetch')) });
  const timers = [];
  let t = 1e6;
  const b = mk(sv, mem(), { now: () => t, setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimer: () => {} });
  await b.connect();
  let autos = 0;
  for (let i = 0; i < 30; i++) {
    const a = timers.filter((x) => [5000, 10000, 20000, 30000].includes(x.ms) && !x.used).at(-1);
    if (!a) break;
    a.used = true; autos++; t += a.ms; a.fn();
    for (let j = 0; j < 20 && b.status().phase === 'connecting'; j++) await new Promise((r) => setTimeout(r, 2));
  }
  assert.ok(autos <= 10, `自动重连了 ${autos} 次`);
  const before = timers.length;
  b.resume(); // 刚试过（同一时刻）：不重复
  assert.equal(b.status().phase, 'error');
  t += 5000; b.resume();
  assert.equal(b.status().phase, 'connecting', '过了 3 秒切回前台要马上重连');
  assert.ok(timers.length >= before);
});

test('复审3：同一账号先后两份互不包含的存底都留着，主人回来时两份都并回，一段不丢', async () => {
  _resetMem();
  let dead7 = false;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => (dead7 && o.headers.Authorization === 'Bearer tok7' ? { ok: false, status: 401, json: async () => ({ error: '过期' }) } : null) });
  const st = mem();
  await seedA(sv, st);
  st.setItem('wendao.v3.slot.r1', JSON.stringify(life('第一份·乙乙', 60)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); dead7 = true;
  { const b = mk(sv, st); await b.connect(); await b.whenIdle(); }
  // 7 号回来下载了服务器那份、又玩出别的进度，还没来得及并存底就被杀（模拟：本机又成了 7 号的、血统号已清）
  st.setItem('wendao.v3.owner', '7');
  st.setItem('wendao.v3.localTag', '');
  st.removeItem('wendao.v3.localTag');
  st.setItem('wendao.v3.slot.r2', JSON.stringify(life('第二份·丙丙丙', 70)));
  st.setItem('wendao.v3.dirty', '1');
  { const b = mk(sv, st); await b.connect(); await b.whenIdle(); }
  const keys = [...st.m.keys()].filter((k) => k.startsWith('wendao.v3.orphan.7.'));
  assert.equal(keys.length, 2, '两份存底都要留着');
  dead7 = false; sv.setCode(7);
  const c = mk(sv, st); await c.connect(); await c.whenIdle();
  const up = JSON.stringify(sv.db.get(7).at(-1).bundle);
  assert.ok(up.includes('第一份·乙乙') && up.includes('第二份·丙丙丙'), '两份的进度都要传上去');
});

test('复审3：自动重连次数用完后提示改成请点重试；玩家手动点重试失败后重新开始自动重连', async () => {
  _resetMem();
  const sv = srv({ hook: async () => Promise.reject(new TypeError('Failed to fetch')) });
  const timers = [];
  let t = 1e6;
  const b = mk(sv, mem(), { now: () => t, setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimer: () => {} });
  await b.connect();
  assert.equal(b.status().autoRetry, true);
  for (let i = 0; i < 30; i++) {
    const a = timers.filter((x) => [5000, 10000, 20000, 30000].includes(x.ms) && !x.used).at(-1);
    if (!a) break;
    a.used = true; t += a.ms; a.fn();
    for (let j = 0; j < 20 && b.status().phase === 'connecting'; j++) await new Promise((r) => setTimeout(r, 2));
  }
  assert.equal(b.status().autoRetry, false, '次数用完不再说正在自动重连');
  t += 10000;
  await b.connect(); // 玩家点重试
  assert.equal(b.status().autoRetry, true, '手动重试后重新开始自动重连');
});

test('v10.0.14 装备打分：暴击按百分点算，仙阶武器要压过地阶残剑、凡阶猎弓（玩家反馈「为啥它一直认为残剑更好」）', async () => {
  const { equippedGearBonuses } = await import(R + 'state.js');
  const { ITEM_BY_ID } = await import(new URL('../src/data/items.js', import.meta.url).href);
  const xianjian = Object.values(ITEM_BY_ID).find((d) => d.name === '太初问道仙剑');
  assert.ok(xianjian, '找不到太初问道仙剑');
  const char = { inventory: [{ id: 'canjian', qty: 1 }, { id: xianjian.id, qty: 1 }] };
  const g = equippedGearBonuses(char);
  const worn = Object.values(g.slots).filter(Boolean).map((x) => x.name);
  assert.ok(worn.includes('太初问道仙剑'), `实际佩戴：${worn.join('、')}`);
});

test('复审4：存底并进一部分后只留没放下的；玩家删掉刚并进来的角色，下次登录不会又被并回来、不再踢回大厅', async () => {
  _resetMem();
  let dead7 = false; let replaced = 0;
  const sv = srv({ hook: async (p, o) => (dead7 && o.headers.Authorization === 'Bearer tok7' ? { ok: false, status: 401, json: async () => ({ error: '过期' }) } : null) });
  const st = mem();
  await seedA(sv, st);
  st.setItem('wendao.v3.slot.r1', JSON.stringify(life('存底乙乙', 60)));
  st.setItem('wendao.v3.slot.r2', JSON.stringify(life('存底丙丙丙', 61)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); dead7 = true;
  { const b = mk(sv, st); await b.connect(); await b.whenIdle(); }
  // 7 号在别处已有三个角色（0、r1、r2 都被占），只空 r3：存底的乙、丙只能放下一个
  sv.db.get(7).push({ id: 990, bundle: { kind: 'wendao-cloud', v: 2, meta: { runs: 1 }, slots: { 0: life('子', 1), r1: life('丑丑', 1), r2: life('寅寅寅', 1) } }, summary: {} });
  dead7 = false; sv.setCode(7);
  { const c = mk(sv, st, { onReplaced: () => replaced++ }); await c.connect(); await c.whenIdle(); }
  const r3 = JSON.parse(st.getItem('wendao.v3.slot.r3')).state.char.name;
  const names = ['甲', '存底乙乙', '存底丙丙丙']; // 存底里三个人物（0 号位的甲也和别处的「子」不同），只空一个位
  assert.ok(names.includes(r3), r3);
  // 玩家删掉刚并进来的这个角色
  st.removeItem('wendao.v3.slot.r3'); st.setItem('wendao.v3.dirty', '1');
  replaced = 0;
  { const c = mk(sv, st, { onReplaced: () => replaced++ }); await c.connect(); await c.whenIdle(); }
  const now3 = st.getItem('wendao.v3.slot.r3') ? JSON.parse(st.getItem('wendao.v3.slot.r3')).state.char.name : null;
  assert.notEqual(now3, r3, '删掉的角色又被并回来了');
  assert.ok(now3 === null || names.includes(now3));
});

test('复审4：存底整份换回时以存底的跨世进度为主（遗泽等不取大的字段不被本机旧值盖掉）', async () => {
  const { SaveStore } = await import(R + 'save.js');
  const s = new SaveStore(mem());
  s.replaceWithBundle({ kind: 'wendao-cloud', v: 2, meta: { runs: 1, pendingLegacy: [] }, slots: { 0: life('甲', 1) } });
  s.adoptOrphan({ kind: 'wendao-cloud', v: 2, meta: { runs: 2, pendingLegacy: [{ kind: 'item', id: 'sword', payload: {} }] }, slots: { 0: life('甲', 9) } });
  assert.equal(s.meta().pendingLegacy?.length, 1);
});
