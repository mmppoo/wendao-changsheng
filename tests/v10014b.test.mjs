// v10.0.14 第三轮复审复现（存底并回、放宽档位）：修好后必须一直通过
import test from 'node:test';
import assert from 'node:assert/strict';

const R = new URL("../src/engine/", import.meta.url).href;
const { createServerSync, _resetMem } = await import(R + 'serverSave.js');
const { SaveStore } = await import(R + 'save.js');

const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
// 同一个人物（名字、灵根、种子都相同），只是进度（savedAt、境界）不同
const life = (name, savedAt = 1, realm = 1) => ({ version: 8, savedAt, state: { version: 8, char: { name, attrs: {}, inventory: [], realm, layer: 0, hp: 10, age: 240, location: '青石镇', rootId: 'jin' }, scene: { id: 'hub' }, seed: name.length, flags: {} } });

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

test('复审3-A：存底主人回来、服务器在别处变过：同一人物两段进度都要留下，不能悄悄删掉存底那段', async () => {
  _resetMem();
  let dead7 = false;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => (dead7 && o.headers.Authorization === 'Bearer tok7' && o.method === 'PUT' ? { ok: false, status: 502, json: async () => ({ error: 'x' }) } : null) });
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 50, karmaPoints: 50, runs: 1, cycle: 1 }));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5, 1)));
  const a = mk(sv, st); await a.connect(); await a.whenIdle();
  // 这台手机上甲练到境界 9（未传），换 8 号打开，替 7 号补传失败 → 存底
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 9000, 9)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); dead7 = true;
  const b = mk(sv, st); await b.connect(); await b.whenIdle();
  assert.ok(([...st.m.keys()].some((k) => k.startsWith('wendao.v3.orphan.7.')) || null), '先存了底');
  // 7 号在另一台手机上把甲只练到境界 2（服务器变了）
  sv.db.get(7).push({ id: 998, bundle: { kind: 'wendao-cloud', v: 2, meta: {}, slots: { 0: life('甲', 6000, 2) } }, summary: {} });
  dead7 = false; sv.setCode(7);
  const c = mk(sv, st); await c.connect(); await c.whenIdle();
  const all = [...st.m.values()].join('\n') + JSON.stringify(sv.db.get(7));
  const kept9 = all.includes('"realm":9');
  console.log('  境界 9 那份还在吗（手机任何键 + 服务器）:', kept9, ' 存底还在吗:', Boolean(([...st.m.keys()].some((k) => k.startsWith('wendao.v3.orphan.7.')) || null)));
  assert.equal(kept9, true, '境界 9 的进度永久丢了');
});

test('复审3-B：账号核对完成前玩家已经玩出的新进度，不能被存底盖回去', async () => {
  _resetMem();
  let dead7 = false;
  const sv = srv({ hook: async (p, o) => (dead7 && o.headers.Authorization === 'Bearer tok7' && o.method === 'PUT' ? { ok: false, status: 502, json: async () => ({ error: 'x' }) } : null) });
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 50, karmaPoints: 50, runs: 1, cycle: 1 }));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5, 1)));
  st.setItem('wendao.v3.slot.r1', JSON.stringify(life('乙乙', 5, 1)));
  const a = mk(sv, st); await a.connect(); await a.whenIdle();
  // 7 号把乙练到境界 5 没传上；手机换成 8 号。服务器关快速进入走慢路径，替 7 号补传 502 → 存底
  st.setItem('wendao.v3.slot.r1', JSON.stringify(life('乙乙', 900, 5)));
  st.setItem('wendao.v3.dirty', '1');
  st.setItem('wendao.v3.cfg', JSON.stringify({ fast: false }));
  sv.setCode(8); dead7 = true;
  const b = mk(sv, st); await b.connect(); await b.whenIdle();
  assert.ok(([...st.m.keys()].some((k) => k.startsWith('wendao.v3.orphan.7.')) || null));
  // 7 号回来（第一次：慢路径换回，下载 7 号服务器那份；这次 settle 也跑了? 让 7 号核对拖住看第二次打开）
  // 直接模拟：本机凭证换成 7 号、owner=7、存档号=服务器那份（就是存底的 baseId），本机是服务器那份
  dead7 = false; sv.setCode(7);
  st.setItem('wendao.v3.cfg', JSON.stringify({ fast: true }));
  const z = sv.db.get(7).at(-1);
  // 走真实流程：先让 7 号慢路径登录一次但核对挂住
  let release = null;
  const slowTap = { login: ({ success }) => { release = () => success({ code: 'c' }); } };
  // 先用 8 号凭证快速进入 → 核对发现是 7 → 切到 7（切换路径不跑存底处理）
  const c = mk(sv, st); await c.connect(); await c.whenIdle();
  assert.equal(String(c.status().player.no), '7');
  console.log('  切换后存底还在:', [...st.m.keys()].some((k) => k.startsWith('wendao.v3.orphan.7.')));
  // 下次打开：7 号凭证快速进入，TapTap 核对晚到；玩家先开局把甲练到境界 8 并存档（还没到上传时间）
  const d = mk(sv, st, { getTap: () => slowTap });
  await d.connect();
  assert.equal(d.status().phase, 'ready');
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 99999, 8)));
  d.markDirty();
  await new Promise((r) => setTimeout(r, 20));
  release?.();
  await d.whenIdle();
  const all = [...st.m.values()].join('\n') + JSON.stringify(sv.db.get(7));
  const kept8 = all.includes('"realm":8');
  console.log('  核对前玩出的境界 8 还在吗:', kept8, ' 本机甲:', JSON.parse(st.getItem('wendao.v3.slot.0')).state.char.realm);
  assert.equal(kept8, true, '境界 8 被存底盖回去了');
});

test('复审3-C：一次取进度卡住（两个并行请求都等满）只放宽一档，后面登录不会等到 22.5 秒', async () => {
  _resetMem();
  const real = globalThis.setTimeout; const SCALE = 50;
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, (ms || 0) / SCALE, ...a); h.unref = () => h; return h; };
  try {
    let hang = true; const limits = [];
    const sv = srv({ hook: (p, o) => (hang && p === '/v1/me' ? new Promise((res, rej) => { o.signal?.addEventListener('abort', () => rej(new Error('abort'))); }) : null) });
    const st = mem();
    st.setItem('wendao.v3.meta', JSON.stringify({ runs: 1 }));
    st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5)));
    hang = false;
    const a = mk(sv, st); await a.connect(); await a.whenIdle();
    hang = true;
    const T0 = Date.now(); const vnow = () => T0 + (Date.now() - T0) * SCALE;
    const b = mk(sv, st, { now: vnow, setTimer: (fn, ms) => { limits.push(ms); return real(fn, ms / SCALE); }, clearTimer: (h) => clearTimeout(h), sleep: async (ms) => new Promise((r) => real(r, ms / SCALE)) });
    const s = await b.connect();
    console.log('  第一次:', s.phase, ' 用时(虚拟)', Date.now() - T0 > 0 ? (Date.now() - T0) * SCALE : 0, 'ms');
    limits.length = 0;
    hang = false;
    // 网好了；之后发的取进度/登录用多长时限
    await b.api('POST', '/v1/login', { code: 'c' }).catch(() => {});
    console.log('  网恢复后登录请求时限:', limits.filter((x) => x > 5000));
    assert.ok(limits.includes(13500), `一次卡顿（两个并行请求都等满）只放宽一档：登录 9 秒 ×1.5 = 13.5 秒，实际 ${JSON.stringify(limits)}`);
    assert.ok(!limits.some((x) => x > 13500 && x < 45000), '不能连跳两档');
  } finally { globalThis.setTimeout = real; }
});

test('复审3-D：角色位满放不下的存底留着，但之后每次打开不再重复并入、踢回大厅、整份重传', async () => {
  _resetMem();
  let dead7 = false;
  let puts7 = 0; let replaced = 0;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => {
    if (o.headers.Authorization === 'Bearer tok7' && o.method === 'PUT') { if (dead7) return { ok: false, status: 502, json: async () => ({ error: 'x' }) }; puts7++; }
    return null;
  } });
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ runs: 1 }));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5)));
  const a = mk(sv, st); await a.connect(); await a.whenIdle();
  st.setItem('wendao.v3.slot.r1', JSON.stringify(life('乙乙', 50)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); dead7 = true;
  await (async () => { const b = mk(sv, st); await b.connect(); await b.whenIdle(); })();
  // 7 号在别处建满四个角色
  sv.db.get(7).push({ id: 997, bundle: { kind: 'wendao-cloud', v: 2, meta: {}, slots: { 0: life('子', 1), r1: life('丑丑', 1), r2: life('寅寅寅', 1), r3: life('卯卯卯卯', 1) } }, summary: {} });
  dead7 = false; sv.setCode(7);
  let first = null;
  for (let i = 0; i < 3; i++) { const c = mk(sv, st, { onReplaced: () => replaced++ }); await c.connect(); await c.whenIdle();  if (i === 0) { first = { replaced, puts7 }; } }
  console.log('  三次打开: 7 号整份上传', puts7, '次; onReplaced(踢回大厅)', replaced, '次; 存底还在', Boolean(([...st.m.keys()].some((k) => k.startsWith('wendao.v3.orphan.7.')) || null)));
  // 第一次打开：下载一次、并入跨世进度一次、上传一次（正常）；之后再打开不能再并、再踢回大厅、再重传
  assert.ok(first.replaced <= 2 && first.puts7 <= 2, JSON.stringify(first));
  assert.deepEqual({ replaced, puts7 }, first, '之后每次打开都重复并入、重传');
  assert.ok([...st.m.keys()].some((k) => k.startsWith('wendao.v3.orphan.7.')), '放不下的存底要留着');
});
