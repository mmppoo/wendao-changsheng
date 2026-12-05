// 登录底层回归（一）：各种异常情况下打开游戏，能不能登录进大厅、要几秒。用法：node login-chaos.mjs <包目录> <标签>（tests-e2e/run.mjs 会自动跑）
const { chromium } = await import(process.env.PLAYWRIGHT_CORE || '/Users/zhaohaoran/xianxia-oil-paint/node_modules/playwright-core/index.mjs');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [root, label] = process.argv.slice(2);
const LOCAL = process.env.E2E_API || 'http://localhost:8199/wendao-api';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const port = 4500 + Math.floor(Math.random() * 300);
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(port);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const stamp = Date.now().toString(36);

// 每种情况：tap 怎么表现（在页面里）、接口怎么出错（在路由里）、本机预先有什么
const cases = [
  { name: '新玩家第一次打开' },
  { name: '老玩家再次打开', reopen: true },
  { name: '老玩家再次打开，TapTap 登录很慢（10 秒）', reopen: true, loginDelay: 10000 },
  { name: 'TapTap 容器晚 2.5 秒才准备好', tapDelay: 2500 },
  { name: '新玩家，TapTap 登录很慢（10 秒才回）', loginDelay: 10000 },
  { name: 'TapTap 登录第一次失败', loginFailFirst: 1 },
  { name: '登录码校验第一次没过（服务器 401）', api: (p, n) => (p === '/v1/login' && n === 1 ? { status: 401, body: { error: 'TapTap 登录校验失败（1040029）' } } : null) },
  { name: '服务器前两次 502', api: (p, n, all) => (all <= 2 ? { status: 502, body: { error: 'Bad Gateway' } } : null) },
  { name: '刚打开断网 3 秒，之后恢复', offlineMs: 3000 },
  { name: '网很慢（每个请求 3 秒）', delay: 3000 },
  { name: '老玩家，网很慢（每个请求 3 秒）', delay: 3000, reopen: true },
  { name: 'TapTap 云存档一直不回话（新玩家）', cloudSilent: true },
  { name: '手机存储满了（写不进、能读）', quota: true },
  { name: '本机残留坏数据（坏凭证、坏玩家号、别人的未传进度）', junk: true },
  { name: '存档接口第一次上传撞车（409）', api: (p, n, all, m) => (p === '/v1/save' && m === 'PUT' && n === 1 ? { status: 409, body: { error: '云端有更新的存档，请先合并' } } : null) },
];

async function run(c, i) {
  const code = `dev:${label}${stamp}c${i}`;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript((o) => {
    if (o.quota) {
      const real = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { throw new DOMException('QuotaExceededError', 'QuotaExceededError'); };
    }
    if (o.junk) {
      localStorage.setItem('wendao.v3.token', 'tok-garbage');
      localStorage.setItem('wendao.v3.player', '{bad json');
      localStorage.setItem('wendao.v3.owner', '999999');
      localStorage.setItem('wendao.v3.dirty', '1');
      localStorage.setItem('wendao.v3.baseId', 'abc');
      localStorage.setItem('wendao.v3.meta', '{"broken":');
    }
    let fails = o.loginFailFirst || 0;
    const t = {
      login: ({ success, fail }) => {
        if (fails > 0) { fails--; setTimeout(() => fail && fail({ errMsg: 'login:fail' }), 200); return; }
        setTimeout(() => success({ code: o.code }), o.loginDelay || 300);
      },
      getSetting: ({ success }) => success({ authSetting: {} }),
      getUserInfo: ({ fail }) => fail && fail({}),
      createUserInfoButton: () => ({ onTap() {}, destroy() {} }),
    };
    if (o.cloudSilent) {
      t.env = { USER_DATA_PATH: '/u' };
      t.getCloudSaveManager = () => ({ getArchiveList() {}, createArchive() {}, updateArchive() {}, getArchiveData() {} });
      t.getFileSystemManager = () => ({ writeFile() {}, readFile() {} });
    }
    new MutationObserver(() => { const e = document.getElementById('login-status'); if (e && e.textContent === '已同步' && !window.__syncedAt) window.__syncedAt = performance.now(); }).observe(document, { subtree: true, childList: true, characterData: true });
    if (o.tapDelay) setTimeout(() => { window.tap = t; }, o.tapDelay); else window.tap = t;
  }, { ...c, api: undefined, code });
  const t0 = Date.now();
  const counts = {};
  let all = 0;
  await ctx.route('https://sydnb.shop/wendao-api/**', async (route) => {
    const req = route.request();
    const u = req.url().replace('https://sydnb.shop/wendao-api', LOCAL);
    const p = new URL(u).pathname.replace('/wendao-api', '');
    if (p !== '/v1/events') { all++; counts[p + req.method()] = (counts[p + req.method()] || 0) + 1; }
    if (c.offlineMs && Date.now() - t0 < c.offlineMs) return route.abort('internetdisconnected');
    await new Promise((r) => setTimeout(r, 150 + (p === '/v1/login' ? 500 : 0)));
    if (c.delay) await new Promise((r) => setTimeout(r, c.delay));
    const f = c.api && p !== '/v1/events' ? c.api(p, counts[p + req.method()], all, req.method()) : null;
    if (f) return route.fulfill({ status: f.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(f.body) });
    try { const resp = await route.fetch({ url: u }); await route.fulfill({ response: resp }); } catch { await route.abort(); }
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  let st = '';
  let hint = '';
  for (let k = 0; k < 150; k++) { st = await page.textContent('#login-status').catch(() => ''); if (st === '已同步') break; await page.waitForTimeout(300); }
  if (c.reopen && st === '已同步') {
    // 老玩家再次打开：同一台手机（本机数据都在）重开游戏
    await page.waitForTimeout(1500);
    await page.reload();
    st = '';
    for (let k = 0; k < 150; k++) { st = await page.textContent('#login-status').catch(() => ''); if (st === '已同步') break; await page.waitForTimeout(100); }
  }
  const ms = await page.evaluate(() => window.__syncedAt || 0).catch(() => 0);
  let lobby = false;
  if (st === '已同步') {
    await page.click('#btn-enter').catch(() => {});
    await page.waitForTimeout(1000);
    lobby = await page.evaluate(() => !document.getElementById('lobby').hidden).catch(() => false);
  } else hint = await page.textContent('#login-hint').catch(() => '');
  await ctx.close();
  return { name: c.name, pass: st === '已同步' && lobby, detail: st === '已同步' ? `打开后 ${(ms / 1000).toFixed(1)} 秒可进${lobby ? '，大厅正常' : '（大厅没打开）'}` : `停在：${st}｜${hint}`, errs };
}
const res = []; for (let i = 0; i < cases.length; i++) res.push(await run(cases[i], i));
for (const r of res) console.log(`${label} ${r.pass ? '通过' : '失败'} | ${r.name} | ${r.detail}${r.errs.length ? ' | 页面报错：' + r.errs[0].slice(0, 80) : ''}`);
console.log(`${label} 通过 ${res.filter((r) => r.pass).length}/${res.length}`);
await browser.close(); srv.close();
process.exit(res.every((r) => r.pass) ? 0 : 1);
