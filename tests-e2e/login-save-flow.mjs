// 登录底层回归（三）：正常手机的账号存档关键路径（老玩家升级、重开、补传、换手机、两机抢存、换账号、断网）。连本机测试服务器。用法：node login-save-flow.mjs <包目录>
const { chromium } = await import(process.env.PLAYWRIGHT_CORE || '/Users/zhaohaoran/xianxia-oil-paint/node_modules/playwright-core/index.mjs');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2];
const PORT = 4300 + Math.floor(Math.random() * 90);
const KEY = 'local';
const API = process.env.E2E_API || 'http://localhost:8199/wendao-api';
const TAG = process.env.TAG || `rt1205${Date.now().toString(36).slice(-4)}`;
const code = (dev) => ['dev', KEY, `${TAG}${dev}`].join(':');
const results = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass, detail }); console.log(`${pass ? '通过' : '失败'} | ${name} | ${detail}`); };

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);

const toks = {};
async function apiAs(dev, method, p, body) {
  const l = toks[dev] || (toks[dev] = await (await fetch(`${API}/v1/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code(dev) }) })).json());
  const res = await fetch(API + p, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${l.token}` }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, j: await res.json().catch(() => ({})) };
}

const old = JSON.parse(fs.readFileSync(new URL('./fixtures/old-player-v1.json', import.meta.url), 'utf8')).save.bundle; // 老格式 v1：slot 0 + 老玉简 1（同一人）
// 再造一个不同的人放进老玉简 2：应变成第二个角色；玉简 1 和自动存档是同一个人，不该重复
const other = JSON.parse(JSON.stringify(old.slots['1'])); other.state.char.name = '林清漪'; other.state.seed = 77777; if (other.state.char.seed != null) other.state.char.seed = 77777;
old.slots['2'] = other;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const errs = [];
async function newPhone(label, { seedOld = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(({ c, seed, seedOld }) => {
    if (seedOld && !localStorage.getItem('__seeded')) {
      localStorage.setItem('__seeded', '1');
      localStorage.setItem('wendao.v3.meta', JSON.stringify(seed.meta));
      for (const [k, v] of Object.entries(seed.slots)) localStorage.setItem(`wendao.v3.slot.${k}`, JSON.stringify(v));
    }
    window.tap = {
      login: ({ success }) => setTimeout(() => success({ code: localStorage.getItem('__code') || c }), 200),
      getSetting: ({ success }) => success({ authSetting: {} }),
      getUserInfo: ({ fail }) => fail && fail({ errMsg: 'scope unauthorized' }),
      createUserInfoButton: () => ({ onTap() {}, destroy() {} }),
    };
  }, { c: code('A'), seed: old, seedOld });
  await ctx.route('https://sydnb.shop/wendao-api/**', async (route) => { const u = route.request().url().replace('https://sydnb.shop/wendao-api', API); try { const resp = await route.fetch({ url: u }); await route.fulfill({ response: resp }); } catch { await route.abort(); } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(`${label}: ${e.message}`));
  return { ctx, page };
}
async function waitSwitch(page) {
  // v10.0.8：老凭证先进，后台核对 TapTap 账号，换了人会自动重开页面
  await page.waitForTimeout(2500);
  try { await page.waitForLoadState('load'); } catch { /* */ }
  return waitPhase(page);
}
async function waitPhase(page, ms = 25000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await page.evaluate(() => document.getElementById('login-status')?.textContent || '');
    if (s === '已同步' || s === '未连接') return { s, ms: Date.now() - t0 };
    await page.waitForTimeout(250);
  }
  return { s: 'timeout', ms };
}
const roleNames = (page) => page.evaluate(() => {
  const out = [];
  for (const k of ['0', 'r1', 'r2', 'r3']) { try { const d = JSON.parse(localStorage.getItem(`wendao.v3.slot.${k}`) || 'null'); if (d) out.push(`${k}:${d.state?.char?.name}`); } catch { /* */ } }
  return out;
});
// 和游戏一样读：删除记号（容器没准备好时删掉的东西）算没有
const ls = (page, k) => page.evaluate((k) => { const v = localStorage.getItem(k); return v === '\u0000wendao-deleted' ? null : v; }, k);

try {
  // 1 老玩家升级：本机有老存档 + 老玉简，服务器没有 → 合并成角色并上传
  const A = await newPhone('手机A', { seedOld: true });
  await A.page.goto(`http://localhost:${PORT}/`);
  let w = await waitPhase(A.page);
  const rolesA = await roleNames(A.page);
  const srvA = await apiAs('A', 'GET', '/v1/save');
  const srvSlots = Object.keys(srvA.j.save?.bundle?.slots || {});
  ok('老玩家升级：登录同步完成', w.s === '已同步', `用时 ${w.ms}ms`);
  ok('老玩家升级：老玉简变成角色', rolesA.length >= 2, rolesA.join('，'));
  ok('老玩家升级：服务器收到全部角色', ['0', 'r1'].every((k) => srvSlots.includes(k)) && srvA.j.save?.bundle?.v === 2, `服务器存档位 ${srvSlots.join(',')}，格式 v${srvA.j.save?.bundle?.v}`);
  const metaRuns = old.meta?.runs; const srvRuns = srvA.j.save?.bundle?.meta?.runs;
  ok('老玩家升级：跨世进度没丢', srvRuns >= metaRuns, `本机轮回 ${metaRuns} → 服务器 ${srvRuns}`);
  // 进大厅、角色列表
  await A.page.click('#btn-enter'); await A.page.waitForTimeout(800);
  const lobbyOn = await A.page.evaluate(() => !document.getElementById('lobby').hidden);
  await A.page.click('#btn-roles'); await A.page.waitForTimeout(600);
  const tabs = await A.page.$$eval('.role-tab:not(.is-empty)', (els) => els.length);
  ok('大厅和角色列表能打开', lobbyOn && tabs === rolesA.length, `命牌 ${tabs} 个`);
  await A.page.click('#roles-go'); await A.page.waitForTimeout(1500);
  const inGame = await A.page.evaluate(() => document.getElementById('title-screen')?.hidden || !document.getElementById('title-screen')?.offsetParent);
  ok('选角色进入游戏', inGame);

  // 2 重开：缓存是自己的、没改动 → 用服务器的，角色不变
  await A.page.reload(); w = await waitPhase(A.page);
  const rolesA2 = await roleNames(A.page);
  ok('杀进程重开：角色还在', w.s === '已同步' && rolesA2.join() === rolesA.join(), rolesA2.join('，'));

  // 3 杀进程前没传上去：本机有改动 + 服务器还是上次那份 → 以本机补传
  const puts = []; const T0 = Date.now();
  A.page.on('request', (r) => { if (r.url().includes('/v1/save') && r.method() === 'PUT') puts.push(`发出@${Date.now() - T0}`); });
  A.page.on('requestfinished', (r) => { if (r.url().includes('/v1/save') && r.method() === 'PUT') puts.push(`完成@${Date.now() - T0}`); });
  // 测试是绕过游戏直接改手机存储的（游戏自己改存档会「记一笔」，上传途中改了会再传一次）：
  // 所以必须等上一页那次上传传完再动手，否则旧上传传完会把测试刚设的「有未传改动」清掉（v10.0.14 查实的测试时序问题）
  for (let i = 0; i < 40; i++) { const d = await A.page.evaluate(() => localStorage.getItem('wendao.v3.dirty')); if (!d || d === 'wendao-deleted') break; await A.page.waitForTimeout(250); } // 'wendao-deleted' 是存储里「已删除」的记号
  const st0 = await A.page.evaluate(() => ({ dirty: localStorage.getItem('wendao.v3.dirty'), base: localStorage.getItem('wendao.v3.baseId') }));
  puts.push(`改之前 dirty=${st0.dirty} base=${st0.base}`);
  const before = (await apiAs('A', 'GET', '/v1/me')).j.save?.id;
  await A.page.evaluate(() => {
    const k = 'wendao.v3.slot.r1'; const d = JSON.parse(localStorage.getItem(k)); d.state.char.name = '补传测试'; d.savedAt = Date.now();
    localStorage.setItem(k, JSON.stringify(d)); localStorage.setItem('wendao.v3.dirty', '1');
  });
  puts.push(`改完@${Date.now() - T0}`);
  await A.page.reload(); w = await waitPhase(A.page);
  // 补传在进游戏后后台做：最多等 8 秒
  let after = null;
  for (let i = 0; i < 32; i++) { after = await apiAs('A', 'GET', '/v1/save'); if (after.j.save?.id > before) break; await A.page.waitForTimeout(250); }
  const localR1 = await A.page.evaluate(() => { try { return JSON.parse(localStorage.getItem('wendao.v3.slot.r1')).state.char.name; } catch { return '读不到'; } });
  ok('没传上去就被杀：下次打开补传', after.j.save?.id > before && after.j.save?.bundle?.slots?.r1?.state?.char?.name === '补传测试', `存档号 ${before} → ${after.j.save?.id}，服务器上 r1=${after.j.save?.bundle?.slots?.r1?.state?.char?.name}，本机 r1=${localR1}，时间线 ${puts.join(' ')}`);

  // 4 第二台手机登同一账号：下载同样的角色
  const B = await newPhone('手机B');
  await B.page.goto(`http://localhost:${PORT}/`); w = await waitPhase(B.page);
  const rolesB = await roleNames(B.page);
  ok('换手机登同一账号：进度一样', w.s === '已同步' && rolesB.join() === (await roleNames(A.page)).join(), rolesB.join('，'));

  // 5 两台手机抢着存：B 先存，A 拿旧存档号再存 → 服务器拒绝（409）
  const cur = (await apiAs('A', 'GET', '/v1/save')).j.save;
  const b1 = { ...cur.bundle, savedAt: Date.now() };
  const p1 = await apiAs('A', 'PUT', '/v1/save', { bundle: b1, baseId: cur.id });
  const p2 = await apiAs('A', 'PUT', '/v1/save', { bundle: b1, baseId: cur.id });
  ok('两台手机抢存：后到的被拒绝', p1.status === 200 && p2.status === 409, `先存 ${p1.status}，后存 ${p2.status}`);
  // A 这台手机拿的是旧存档号：重开时以服务器为准（不覆盖别人的）
  await A.page.evaluate(() => localStorage.setItem('wendao.v3.dirty', '1'));
  await A.page.reload(); w = await waitPhase(A.page);
  const baseA = await ls(A.page, 'wendao.v3.baseId');
  ok('被抢先存过的手机重开：以服务器为准', w.s === '已同步' && Number(baseA) === p1.j.id && (await ls(A.page, 'wendao.v3.dirty')) == null, `本机存档号 ${baseA}，服务器 ${p1.j.id}`);

  // 6 同一台手机换账号：不能带上上一个人的角色
  await A.page.evaluate((c) => localStorage.setItem('__code', c), code('C'));
  await A.page.reload(); w = await waitPhase(A.page); w = await waitSwitch(A.page);
  const rolesC = await roleNames(A.page);
  const srvC = await apiAs('C', 'GET', '/v1/save');
  ok('同一台手机换账号：新账号是空的', w.s === '已同步' && rolesC.length === 0 && Object.keys(srvC.j.save?.bundle?.slots || {}).length === 0, `本机角色 ${rolesC.length} 个`);
  await A.page.evaluate((c) => localStorage.setItem('__code', c), code('A'));
  await A.page.reload(); w = await waitPhase(A.page); w = await waitSwitch(A.page);
  ok('换回原账号：角色回来', (await roleNames(A.page)).length === rolesA.length, (await roleNames(A.page)).join('，'));

  // 7 打开时连不上服务器：进不去，有重试；网络恢复后点重试能进
  const D = await newPhone('手机D');
  await D.page.route('https://sydnb.shop/wendao-api/**', (r) => r.abort());
  await D.page.goto(`http://localhost:${PORT}/`); w = await waitPhase(D.page);
  const blocked = await D.page.evaluate(() => ({ enter: document.getElementById('btn-enter').hidden, retry: !document.getElementById('btn-login-retry').hidden, hint: document.getElementById('login-hint').textContent }));
  await D.page.click('#title-screen', { position: { x: 195, y: 400 } }).catch(() => {}); await D.page.waitForTimeout(500);
  const stillLogin = await D.page.evaluate(() => document.getElementById('lobby').hidden);
  ok('断网打开：进不去、显示重试', w.s === '未连接' && blocked.enter && blocked.retry && stillLogin, blocked.hint);
  await D.page.unroute('https://sydnb.shop/wendao-api/**');
  await D.page.click('#btn-login-retry'); w = await waitPhase(D.page);
  ok('网络恢复点重试：能进', w.s === '已同步', `用时 ${w.ms}ms`);

  // 8 游戏中断网：本机继续玩，记成未同步；恢复后自动补传（这里只看状态标记）
  ok('页面报错', errs.length === 0, errs.join(' / ') || '无');
} catch (e) {
  ok('脚本异常', false, e.stack);
}
console.log(`TAG=${TAG}  通过 ${results.filter((r) => r.pass).length}/${results.length}`);
await browser.close(); srv.close();
process.exit(results.every((r) => r.pass) ? 0 : 1);
