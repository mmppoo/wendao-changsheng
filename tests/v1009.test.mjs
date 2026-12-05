// v10.0.9 第二位独立审查员查出的问题：每一条写成「正确行为」的测试，以后任何版本都不准再犯
import test from 'node:test';
import assert from 'node:assert/strict';

const { createServerSync } = await import('../src/engine/serverSave.js');
const { SaveStore, createMirroredStorage, TOMBSTONE } = await import('../src/engine/save.js');
const { createCloudSync } = await import('../src/engine/cloud.js');

const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
const metaOf = (karma) => JSON.stringify({ karmaEarned: karma, karmaPoints: karma, runs: 1, cycle: 1 });
const life = (name, savedAt = 1) => ({ version: 8, savedAt, state: { version: 8, char: { name, attrs: {}, inventory: [], realm: 1, layer: 0, hp: 10, age: 240, location: '青石镇', rootId: 'jin' }, scene: { id: 'hub' }, seed: name.length, flags: {} } });

/** 多账号假服务器：当前 TapTap 账号 codeNo；凭证 tokN；存档带 summary（含上传编号 pid）。hook 可以改任何一次请求的结果。 */
function srv({ hook = null } = {}) {
  const db = new Map();
  let id = 100;
  const seen = [];
  let codeNo = 7;
  const fetchFn = async (url, opt) => {
    const path = url.replace('https://srv', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    const err = (s, e) => ({ ok: false, status: s, json: async () => ({ error: e }) });
    if (path === '/v1/events') return ok({});
    seen.push(`${opt.method} ${path} ${opt.headers.Authorization || ''}`);
    if (hook) { const h = await hook(path, opt, body, db); if (h) return h; }
    const meta = (z) => (z ? { id: z.id, summary: z.summary } : null);
    if (path === '/v1/login') { const z = (db.get(codeNo) || []).at(-1); return ok({ token: `tok${codeNo}`, player: { no: codeNo }, save: meta(z) }); }
    const no = Number(String(opt.headers.Authorization || '').replace('Bearer tok', ''));
    if (!no) return err(401, '没有登录');
    const list = db.get(no) || [];
    const latest = list.at(-1);
    if (path === '/v1/me') return ok({ player: { no }, save: meta(latest) });
    if (path === '/v1/save' && opt.method === 'GET') return ok({ save: latest ? { id: latest.id, bundle: latest.bundle } : null });
    if (path === '/v1/save' && opt.method === 'PUT') {
      if (body.baseId != null && (!latest || Number(body.baseId) !== latest.id)) return err(409, '云端有更新的存档，请先合并');
      const nid = id++;
      list.push({ id: nid, bundle: body.bundle, summary: body.summary });
      db.set(no, list);
      return ok({ id: nid });
    }
    return err(404, 'x');
  };
  return { db, seen, fetchFn, setCode: (n) => { codeNo = n; } };
}
const tap = { login: ({ success }) => success({ code: 'c' }) };
const mk = (sv, st, more = {}) => createServerSync({ store: more.store || new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick, ...more });
const fastenTimers = () => { const real = globalThis.setTimeout; globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, ms >= 2000 ? 1 : ms, ...a); h.unref = () => h; return h; }; return () => { globalThis.setTimeout = real; }; };


async function seedA(sv, st, karma = 50) {
  st.setItem('wendao.v3.meta', metaOf(karma));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5)));
  const a = mk(sv, st);
  await a.connect();
  await a.whenIdle();
  return a;
}
const gate = () => { let r; const p = new Promise((x) => { r = x; }); return { p, open: r }; };
const settle = async (n = 60) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

test('【复审1】快速进入、核对还在重试时，定时上传撞 409 正在下载上一个账号的存档；这时核对切到新账号：上一个账号的进度绝不进新账号', async () => {
  let hold7 = null;
  const sv = srv({ hook: async (p, o) => { if (p === '/v1/save' && o.method === 'GET' && o.headers.Authorization === 'Bearer tok7' && hold7) await hold7.p; return null; } });
  const st = mem();
  await seedA(sv, st, 500);
  sv.setCode(8);
  let calls = 0;
  const flaky = { login: ({ success, fail }) => { calls++; if (calls === 1) fail({}); else success({ code: 'c' }); } };
  const verifySleep = gate();
  let uploadTimer = null;
  const b = mk(sv, st, { getTap: () => flaky, setTimer: (fn, ms) => { if (ms === 20000 || ms === 45000) return 0; uploadTimer = fn; return 1; }, sleep: async (ms) => { if (ms === 3000) await verifySleep.p; } });
  await b.connect();
  await settle();
  sv.db.get(7).push({ id: 9000, bundle: { kind: 'wendao-cloud', v: 2, meta: { karmaEarned: 600 }, slots: { 0: life('甲', 9) } }, summary: {} });
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 7)));
  b.markDirty(true);
  hold7 = gate();
  const t = uploadTimer; uploadTimer = null; t();
  await settle();
  verifySleep.open();
  await settle(200);
  hold7.open();
  await settle(200);
  await b.whenIdle();
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('乙', 12)));
  b.markDirty(true);
  if (uploadTimer) { const u = uploadTimer; uploadTimer = null; await u(); }
  await settle(100);
  const up8 = sv.db.get(8)?.at(-1)?.bundle;
  assert.ok(!(up8?.meta?.karmaEarned >= 500), '7 号的跨世进度没有进 8 号');
  assert.ok(!Object.values(up8?.slots || {}).some((d) => d?.state?.char?.name === '甲'), '7 号的角色没有进 8 号');
});

test('【复审2】核对发现换号但新账号进度没取下来：算没核对完、不准开局，回登录页；修好网络重连就是新账号的', async () => {
  let failGet8 = true;
  const sv = srv({ hook: (p, o) => (failGet8 && p === '/v1/login' && sv.codeIs8 ? null : null) });
  const st = mem();
  await seedA(sv, st);
  sv.db.set(8, [{ id: 7000, bundle: { kind: 'wendao-cloud', v: 2, meta: { karmaEarned: 3 }, slots: { 0: life('乙', 3) } }, summary: {} }]);
  sv.setCode(8);
  const real = sv.fetchFn;
  const fetchFn = (u, o) => (failGet8 && u.endsWith('/v1/save') && o.method === 'GET' && o.headers.Authorization === 'Bearer tok8' ? Promise.reject(new TypeError('network')) : real(u, o));
  let failed = 0;
  const b = mk(sv, st, { fetchFn, onAccountSwitchFailed: () => { failed++; } });
  await b.connect();
  await b.whenIdle();
  assert.equal(failed, 1);
  assert.equal(b.status().verified, false);
  assert.equal(b.status().synced, false, '登录页会出「重新连接」');
  assert.equal(await b.whenVerified(10), true, '不准开局');
  failGet8 = false;
  const s = await b.connect();
  await b.whenIdle();
  assert.equal(s.phase, 'ready');
  assert.equal(JSON.parse(st.getItem('wendao.v3.slot.0')).state.char.name, '乙');
});

test('【复审3】本机有凭证但服务器还没有这个账号的存档（首传没成功就被杀），下次打开已换号：先把他自己的进度传给他自己', async () => {
  const sv = srv();
  const st = mem();
  st.setItem('wendao.v3.meta', metaOf(777));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5)));
  st.setItem('wendao.v3.token', 'tok7');
  st.setItem('wendao.v3.player', JSON.stringify({ no: 7 }));
  st.setItem('wendao.v3.owner', '7');
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8);
  const b = mk(sv, st);
  const s = await b.connect();
  await b.whenIdle();
  assert.equal(s.player.no, 8);
  assert.equal(sv.db.get(7)?.at(-1)?.bundle?.meta?.karmaEarned, 777, '甲的进度传给了甲');
  assert.ok(!sv.db.get(8)?.at(-1)?.bundle?.meta, '8 号没拿到');
});

for (const [name, prep] of [
  ['服务器开关关了快速进入', (st) => st.setItem('wendao.v3.cfg', JSON.stringify({ fast: false }))],
  ['短时间切换太多次、快速进入被停用', (st) => st.setItem('wendao.v3.switches', JSON.stringify({ n: 3, t: Date.now() }))],
]) {
  test(`【复审4】${name}时换了账号：上一个账号没传的进度先传给他自己`, async () => {
    const sv = srv();
    const st = mem();
    await seedA(sv, st, 50);
    st.setItem('wendao.v3.meta', metaOf(99));
    st.setItem('wendao.v3.dirty', '1');
    prep(st);
    sv.setCode(8);
    const b = mk(sv, st);
    await b.connect();
    await b.whenIdle();
    assert.equal(sv.db.get(7).at(-1).bundle.meta.karmaEarned, 99);
    assert.ok(!sv.db.get(8)?.at(-1)?.bundle?.meta);
  });
}

test('【复审4】点过「修复登录」之后换了账号：上一个账号没传的进度照样先传给他自己', async () => {
  const sv = srv();
  const st = mem();
  const a = await seedA(sv, st, 50);
  st.setItem('wendao.v3.meta', metaOf(88));
  st.setItem('wendao.v3.dirty', '1');
  a.repair();
  assert.equal(st.getItem('wendao.v3.token'), null);
  sv.setCode(8);
  const b = mk(sv, st);
  await b.connect();
  await b.whenIdle();
  assert.equal(sv.db.get(7).at(-1).bundle.meta.karmaEarned, 88);
  assert.equal(st.getItem('wendao.v3.prevToken'), null, '用完就清');
});

test('【复审5】老版本升上来（本机从没同步过），账号已在别的手机传过：下载后把本机老进度并进来，只添不覆盖', async () => {
  const sv = srv();
  sv.db.set(7, [{ id: 1, bundle: { kind: 'wendao-cloud', v: 2, meta: { karmaEarned: 10, karmaPoints: 10, runs: 1, cycle: 1 }, slots: { 0: life('新手机角色', 3) } }, summary: {} }]);
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 3000, karmaPoints: 3000, runs: 80, cycle: 9 }));
  st.setItem('wendao.v3.slot.1', JSON.stringify(life('老手机玉简', 2)));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('老手机角色', 4)));
  const b = mk(sv, st);
  const s = await b.connect();
  await b.whenIdle();
  assert.equal(s.launch, 'absorb');
  const names = ['0', 'r1', 'r2', 'r3'].map((k) => JSON.parse(st.getItem(`wendao.v3.slot.${k}`) || 'null')?.state?.char?.name).filter(Boolean);
  assert.deepEqual(names, ['新手机角色', '老手机角色', '老手机玉简']);
  assert.equal(JSON.parse(st.getItem('wendao.v3.meta')).karmaEarned, 3000, '跨世进度取大');
  const up = sv.db.get(7).at(-1).bundle;
  assert.equal(up.meta.karmaEarned, 3000, '并好的传上去了');
});

test('【复审6】网页存储不能用、TapTap 容器晚到：先存内存，容器一到就写进去', async () => {
  const kvMap = new Map();
  let ready = false;
  const kv = { setStorageSync: (k, v) => kvMap.set(k, v), getStorageSync: (k) => kvMap.get(k) || '', removeStorageSync: (k) => kvMap.delete(k) };
  const memP = { __ephemeral: true, m: new Map(), getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } };
  const s = createMirroredStorage(memP, () => (ready ? kv : null), { flushDelayMs: 0 });
  const store = new SaveStore(s);
  assert.equal(store.ephemeral, true);
  s.setItem('wendao.v3.meta', metaOf(1));
  ready = true;
  assert.equal(store.ephemeral, false, '容器到了就不再算只在内存');
  s.getItem('x');
  assert.equal(kvMap.get('wendao.v3.meta'), metaOf(1), '容器没到时写的也补进去了');
});

test('【复审12】容器晚到那几秒写的键，重开后（容器已在）也会补写进容器', () => {
  const web = mem();
  const kvMap = new Map([['wendao.v3.slot.0', 'OLD']]);
  const kv = { setStorageSync: (k, v) => kvMap.set(k, v), getStorageSync: (k) => kvMap.get(k) || '', removeStorageSync: (k) => kvMap.delete(k) };
  const s1 = createMirroredStorage(web, () => null, { flushDelayMs: 0 });
  s1.setItem('wendao.v3.slot.0', 'NEW');
  // 重开：这次容器一开始就在
  const s2 = createMirroredStorage(web, () => kv, { flushDelayMs: 0 });
  s2.getItem('wendao.v3.meta');
  assert.equal(kvMap.get('wendao.v3.slot.0'), 'NEW');
  assert.equal(web.getItem('__wendao_kv_missed'), null, '补完清掉记录');
});

test('【复审8】正在切换账号时开局：不放行', async () => {
  const sv = srv();
  const st = mem();
  await seedA(sv, st);
  sv.setCode(8);
  const hold = gate();
  const real = sv.fetchFn;
  const fetchFn = async (u, o) => { if (u.endsWith('/v1/save') && o.method === 'PUT' && o.headers.Authorization === 'Bearer tok7') await hold.p; return real(u, o); };
  st.setItem('wendao.v3.dirty', '1');
  const b = mk(sv, st, { fetchFn });
  await b.connect();
  await settle(100);
  assert.equal(await b.whenVerified(20), true, '切换没完成：不准开局');
  hold.open();
  await b.whenIdle();
  assert.equal(b.status().player.no, 8);
});

test('【复审10】服务器关掉快速进入：这次打开就生效（不用等下一次）', async () => {
  const sv = srv();
  const st = mem();
  await seedA(sv, st);
  const real = sv.fetchFn;
  // 服务器开关在取进度的回包里
  const fetchFn = async (u, o) => { const r = await real(u, o); if (!u.endsWith('/v1/me')) return r; const j = await r.json(); return { ok: r.ok, status: r.status, json: async () => ({ ...j, cfg: { fast: false, notice: '' } }) }; };
  const b = mk(sv, st, { fetchFn });
  const s = await b.connect();
  assert.equal(s.verified, true, '直接走了 TapTap 登录确认身份');
});

test('【复审11】手机浏览器没有 AbortController、请求一直不回：也会超时，不会永远卡在登录中', async () => {
  const AC = globalThis.AbortController;
  globalThis.AbortController = undefined;
  const real = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, ms >= 20000 ? 1 : ms, ...a); h.unref = () => h; return h; };
  try {
    const never = () => new Promise(() => {});
    const b = createServerSync({ store: new SaveStore(mem()), base: () => 'https://srv', fetchFn: never, getTap: () => tap, setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} });
    const s = await b.connect();
    assert.equal(s.phase, 'error');
  } finally { globalThis.AbortController = AC; globalThis.setTimeout = real; }
});

test('【10.0.8 线上】上传撞 409 时问服务器也失败（网不好）：不下载覆盖本机，过一会儿再试；网好了认出是自己传的就接着传', async () => {
  let down = false;
  let lose = false;
  let replaced = 0;
  const sv = srv({ hook: async (p, o, body, db) => {
    if (p === '/v1/me' && down) throw new TypeError('network');
    if (lose && p === '/v1/save' && o.method === 'PUT') { lose = false; db.get(7).push({ id: 4242, bundle: body.bundle, summary: body.summary }); throw new TypeError('network'); }
    return null;
  } });
  const st = mem();
  const timers = [];
  const a = mk(sv, st, { setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, onReplaced: () => { replaced++; } });
  await a.connect();
  await a.whenIdle();
  st.setItem('wendao.v3.meta', metaOf(5));
  lose = true; // 服务器存进去了，回包丢了
  a.markDirty(true);
  await a.upload(0);
  st.setItem('wendao.v3.meta', metaOf(6));
  a.markDirty(true);
  down = true; // 再传撞 409，问服务器也问不到
  const r = await a.upload(0);
  assert.equal(r.ok, false);
  assert.equal(replaced, 0, '没有下载覆盖本机');
  down = false;
  const retry = timers.filter((t) => t.ms === 30000).at(-1);
  assert.ok(retry, '过一会儿再试');
  retry.fn();
  await settle(100);
  const again = timers.filter((t) => t.ms === 1000).at(-1);
  assert.ok(again, '认出是自己传的，1 秒后接着传');
  again.fn();
  await settle(100);
  assert.equal(replaced, 0);
  assert.equal(sv.db.get(7).at(-1).bundle.meta.karmaEarned, 6, '最新进度传上去了');
});


test('【三审1】存储快满 + 容器晚到：补写时网页存储里没有的键，不去删容器里那份好进度', () => {
  const web = mem();
  const realSet = web.setItem;
  let full = true;
  web.setItem = (k, v) => { if (full && String(k).startsWith('wendao.v3.slot')) throw new DOMException('QuotaExceededError', 'QuotaExceededError'); realSet(k, v); };
  const kvMap = new Map([['wendao.v3.slot.0', 'GOOD']]);
  let ready = false;
  const kv = { setStorageSync: (k, v) => kvMap.set(k, v), getStorageSync: (k) => kvMap.get(k) || '', removeStorageSync: (k) => kvMap.delete(k) };
  const s = createMirroredStorage(web, () => (ready ? kv : null), { flushDelayMs: 0 });
  try { s.setItem('wendao.v3.slot.0', 'NEW'); } catch { /* 网页存储写不进、容器没到：这次写失败 */ }
  ready = true;
  s.getItem('x');
  assert.equal(kvMap.get('wendao.v3.slot.0'), 'GOOD', '容器那份还在');
});

test('【三审2】同步过以后凭证过期、重连又失败：大厅照样能开局，一分钟后自动再连', async () => {
  let expire = false;
  let loginFail = false;
  const sv = srv({ hook: (p, o) => {
    if (expire && p === '/v1/save' && o.method === 'PUT') return { ok: false, status: 401, json: async () => ({ error: '登录已过期' }) };
    if (loginFail && p === '/v1/login') return Promise.reject(new TypeError('network'));
    return null;
  } });
  const st = mem();
  const timers = [];
  const a = mk(sv, st, { setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });
  await a.connect();
  await a.whenIdle();
  expire = true; loginFail = true;
  st.setItem('wendao.v3.meta', metaOf(9));
  a.markDirty(true);
  await a.upload(0);
  await settle(200);
  assert.equal(await a.whenVerified(10), false, '照样能开局');
  const retry = timers.find((t) => t.ms === 60000);
  assert.ok(retry, '一分钟后自动再连');
});

test('【三审3】老版本升上来、正在玩今日一世（主角色收起来了）：收起的主角色并进来，今日一世不变成角色', async () => {
  const sv = srv();
  sv.db.set(7, [{ id: 1, bundle: { kind: 'wendao-cloud', v: 2, meta: { karmaEarned: 10 }, slots: { 0: life('新手机角色', 3) } }, summary: {} }]);
  const st = mem();
  st.setItem('wendao.v3.meta', metaOf(50));
  const daily = life('今日一世', 9); daily.state.flags.dailyLife = true;
  st.setItem('wendao.v3.slot.0', JSON.stringify(daily));
  st.setItem('wendao.v3.slot.park', JSON.stringify(life('收起的主角', 8)));
  const b = mk(sv, st);
  await b.connect();
  await b.whenIdle();
  const names = ['0', 'r1', 'r2', 'r3'].map((k) => JSON.parse(st.getItem(`wendao.v3.slot.${k}`) || 'null')?.state?.char?.name).filter(Boolean);
  assert.deepEqual(names, ['新手机角色', '收起的主角']);
});

test('【三审5】切换账号时断网（上一个账号没传上、新账号也没取下）：网好后先替上一个账号传完，再换新账号', async () => {
  let down = false;
  const sv = srv();
  const real = sv.fetchFn;
  const fetchFn = (u, o) => (down && u.endsWith('/v1/save') ? Promise.reject(new TypeError('network')) : real(u, o));
  const st = mem();
  await seedA(sv, st, 50);
  st.setItem('wendao.v3.meta', metaOf(66));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8);
  down = true;
  let failed = 0;
  const b = mk(sv, st, { fetchFn, onAccountSwitchFailed: () => { failed++; } });
  await b.connect();
  await b.whenIdle();
  assert.equal(failed, 1, '上一个账号的进度没保存上：先不切换，回登录页');
  assert.equal(b.status().synced, false);
  assert.equal(JSON.parse(st.getItem('wendao.v3.meta')).karmaEarned, 66, '本机还是上一个账号的进度，没被清');
  down = false;
  const s = await b.connect();
  await b.whenIdle();
  assert.equal(s.phase, 'ready');
  assert.equal(sv.db.get(7).at(-1).bundle.meta.karmaEarned, 66, '上一个账号没传的进度传给了他自己');
  assert.ok(!sv.db.get(8)?.at(-1)?.bundle?.meta, '新账号没拿到');
});

test('【三审7】服务器上这个账号的存档没了（换备用库），本机记着旧存档号：当首份存档重新传上去', async () => {
  const sv = srv();
  const st = mem();
  const timers = [];
  const a = mk(sv, st, { setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });
  await a.connect();
  await a.whenIdle();
  sv.db.delete(7); // 服务器存档没了
  st.setItem('wendao.v3.meta', metaOf(12));
  a.markDirty(true);
  await a.upload(0);
  const again = timers.filter((t) => t.ms === 1000).at(-1);
  assert.ok(again);
  again.fn();
  await settle(100);
  assert.equal(sv.db.get(7)?.at(-1)?.bundle?.meta?.karmaEarned, 12);
});
