// 登录底层回归（二）：游戏内浏览器存不了东西的手机，能不能登录、建角色、存档上传、重开后进度还在。
// 用法：node brokentest.mjs <包目录> <标签>
const { chromium } = await import(process.env.PLAYWRIGHT_CORE || '/Users/zhaohaoran/xianxia-oil-paint/node_modules/playwright-core/index.mjs');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [root, label] = process.argv.slice(2);
const LOCAL = process.env.E2E_API || 'http://localhost:8199/wendao-api';
const results = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass }); console.log(`${label} ${pass ? '通过' : '失败'} | ${name} | ${detail}`); };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const port = 4430 + Math.floor(Math.random() * 50);
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(port);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });

async function phone({ withKv, code, kvData = {} }) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(({ withKv, code, kvData }) => {
    // 这台手机的游戏内浏览器：网页存储一碰就报错
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } });
    const kv = new Map(Object.entries(kvData));
    window.__kv = kv;
    window.tap = {
      login: ({ success }) => setTimeout(() => success({ code }), 100),
      getSetting: ({ success }) => success({ authSetting: {} }),
      getUserInfo: ({ fail }) => fail && fail({}),
      createUserInfoButton: () => ({ onTap() {}, destroy() {} }),
      ...(withKv ? { setStorageSync: (k, v) => kv.set(k, String(v)), getStorageSync: (k) => kv.get(k) || '', removeStorageSync: (k) => kv.delete(k) } : {}),
    };
  }, { withKv, code, kvData });
  // 正式包连的是线上地址：测试时转到本机测试服务器
  await ctx.route('https://sydnb.shop/wendao-api/**', async (route) => {
    const u = route.request().url().replace('https://sydnb.shop/wendao-api', LOCAL);
    const resp = await route.fetch({ url: u });
    await route.fulfill({ response: resp });
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  let st = '';
  for (let i = 0; i < 50; i++) { st = await page.textContent('#login-status').catch(() => ''); if (st === '已同步' || st === '未连接') break; await page.waitForTimeout(300); }
  return { ctx, page, st, errs };
}
const code = `dev:${label}${Date.now().toString(36)}`;
for (const withKv of [false, true]) {
  const tag = withKv ? '（TapTap 容器存储能用）' : '（什么都存不了）';
  const A = await phone({ withKv, code: `${code}${withKv ? 'k' : 'n'}` });
  ok(`登录${tag}`, A.st === '已同步', `状态：${A.st}`);
  if (A.st !== '已同步') { await A.ctx.close(); continue; }
  await A.page.click('#btn-enter'); await A.page.waitForTimeout(800);
  await A.page.click('#btn-play'); await A.page.waitForTimeout(1200);
  await A.page.click('#origin-grid > *:first-child').catch(() => {});
  await A.page.fill('#input-name', '存不住').catch(() => {});
  await A.page.click('#btn-roll').catch(() => {}); await A.page.waitForTimeout(1500);
  for (let i = 0; i < 20; i++) { if (await A.page.$('#choices .choice:not([disabled])')) break; const b = await A.page.$('.overlay:not([hidden]) .btn-primary:not([disabled])'); if (b) await b.click().catch(() => {}); await A.page.waitForTimeout(600); }
  let n = 0;
  for (let i = 0; i < 12; i++) { const b = await A.page.$('#choices .choice:not([disabled])'); if (!b) break; await b.click().catch(() => {}); n++; await A.page.waitForTimeout(250); }
  ok(`建角色开玩${tag}`, n >= 5, `点了 ${n} 步`);
  // 切后台：马上上传
  await A.page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await A.page.waitForTimeout(3000);
  const kvData = withKv ? await A.page.evaluate(() => Object.fromEntries(window.__kv)) : {};
  const acc = await A.page.textContent('#title-account').catch(() => '');
  await A.ctx.close();
  // 重开：浏览器存储还是坏的（内存清空），容器存储里的东西还在
  const B = await phone({ withKv, code: `${code}${withKv ? 'k' : 'n'}`, kvData });
  ok(`重开后登录${tag}`, B.st === '已同步', `状态：${B.st}`);
  await B.page.click('#btn-enter').catch(() => {}); await B.page.waitForTimeout(800);
  const hero = await B.page.textContent('#lobby-hero-name').catch(() => '');
  ok(`重开后角色还在${tag}`, hero.includes('存不住'), `大厅角色：「${hero}」`);
  ok(`页面报错${tag}`, A.errs.length + B.errs.length === 0, [...A.errs, ...B.errs].slice(0, 2).join(' / ') || '无');
  await B.ctx.close();
}
console.log(`${label} 通过 ${results.filter((r) => r.pass).length}/${results.length}`);
await browser.close(); srv.close();
process.exit(results.every((r) => r.pass) ? 0 : 1);
