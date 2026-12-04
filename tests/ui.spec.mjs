/**
 * 零依赖端到端 UI 测试（基于 Chrome DevTools Protocol + Node 22 原生 WebSocket/HTTP）：
 * 覆盖桌面 (1440×900) 与移动端 (390×844) 双端：
 * 标题绘卷 → 建角 → 八卦测灵根 → 主界面行动 → 键盘选择 → 储物袋服丹 →
 * 存档/读档/刷新恢复 → 剧情分支 & ch.combat 战斗 HUD → 天劫 HUD →
 * 结局 & 轮回 → 四栏图鉴（含隐藏成就遮蔽）→ 移动端五栏切换与零横向溢出 → 单文件离线版零报错。
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const ART = path.join(ROOT, 'tests', 'artifacts');
fs.mkdirSync(ART, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
      const fp = path.join(ROOT, rel);
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error('未找到 Chrome/Chromium，可设置 CHROME_PATH 环境变量');
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }
  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
      this.ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id && this.pending.has(msg.id)) {
          const { res, rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        } else if (msg.method && this.listeners.has(msg.method)) {
          for (const fn of this.listeners.get(msg.method)) fn(msg.params);
        }
      });
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result?.value;
  }
  async screenshot(filePath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
    fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
  }
  close() { this.ws?.close(); }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 6000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(60);
  }
  throw new Error('waitFor timeout');
}

async function launchChrome() {
  const bin = findChrome();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wendao-cdp-'));
  const port = 9222 + Math.floor(Math.random() * 600);
  const proc = spawn(bin, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--window-size=1440,900',
    'about:blank',
  ], { stdio: 'ignore' });

  let targets = null;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json`);
      if (r.ok) { targets = await r.json(); break; }
    } catch { /* retry */ }
    await sleep(100);
  }
  if (!targets) { proc.kill(); throw new Error('Chrome CDP 未启动'); }
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  const client = new CDPClient(pageTarget.webSocketDebuggerUrl);
  await client.connect();
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Log.enable');
  return {
    proc,
    client,
    cleanup: () => {
      client.close();
      proc.kill();
      setTimeout(() => { try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {} }, 250);
    },
  };
}

async function main() {
  const { server, url } = await startServer();
  const { client, cleanup } = await launchChrome();
  const results = [];
  const consoleErrors = [];

  client.on('Runtime.exceptionThrown', (p) => consoleErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception'));
  client.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') consoleErrors.push((p.args || []).map((a) => a.value || a.description).join(' '));
  });

  async function check(name, fn) {
    try {
      const detail = await fn();
      results.push({ name, pass: true, detail: detail || '' });
      console.log(`  ✔ ${name}${detail ? ` — ${detail}` : ''}`);
    } catch (e) {
      results.push({ name, pass: false, detail: e.message });
      console.error(`  ✖ ${name} — ${e.message}`);
    }
  }

  const goto = async (targetUrl) => {
    await client.send('Page.navigate', { url: targetUrl });
    await waitFor(() => client.eval('typeof window.render_game_to_text === "function"'), 12000);
    await sleep(250);
  };
  const setViewport = (width, height, mobile = false) =>
    client.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
  const state = async () => JSON.parse(await client.eval('window.render_game_to_text()'));
  const finishTyping = async () => client.eval('window.advanceTime && window.advanceTime()');
  const click = async (sel) => {
    const ok = await client.eval(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el || el.disabled) return false; el.click(); return true; })()`);
    if (!ok) throw new Error(`无法点击 ${sel}`);
    await sleep(80);
  };

  try {
    await setViewport(1440, 900, false);
    await goto(url);
    await client.eval('localStorage.clear()');
    await goto(url);
    await sleep(300);
    await client.screenshot(path.join(ART, '01-title-desktop.jpg'));

    await check('桌面标题页与实时像素山海画布渲染', async () => {
      const info = await client.eval(`(() => ({
        title: document.querySelector('.game-title')?.textContent?.trim(),
        canvasW: document.getElementById('title-pixel-canvas')?.width || 0,
        overflow: document.documentElement.scrollWidth > window.innerWidth
      }))()`);
      if (info.title !== '这仙我修定了') throw new Error('标题错误 ' + info.title);
      if (info.canvasW < 200) throw new Error('像素标题画布缺失 width=' + info.canvasW);
      if (info.overflow) throw new Error('标题页横向溢出');
      return `${info.title} · pixelCanvas=${info.canvasW}px`;
    });

    await click('#btn-new');
    await sleep(200);
    await check('建角页出身卡、随身机缘、道号默认无名与像素骰子起名', async () => {
      const n = await client.eval('document.querySelectorAll(".origin-card").length');
      const gfs = await client.eval('document.querySelectorAll(".gf-card").length');
      const disabled = await client.eval('document.getElementById("btn-roll").disabled');
      const ph = await client.eval('document.getElementById("input-name")?.placeholder || ""');
      const hasDiceIcon = await client.eval('Boolean(document.querySelector("#btn-rand-name svg.px-icon"))');
      if (n < 11 || gfs < 9 || disabled || ph !== '无名' || !hasDiceIcon) {
        throw new Error(`n=${n}, gfs=${gfs}, disabled=${disabled}, ph=${ph}, dice=${hasDiceIcon}`);
      }
      await click('#btn-rand-name');
      const rolled1 = await client.eval('document.getElementById("input-name").value.trim()');
      await click('#btn-rand-name');
      const rolled2 = await client.eval('document.getElementById("input-name").value.trim()');
      if (!rolled1 || !rolled2 || rolled1 === rolled2) {
        throw new Error(`骰子起名异常 rolled1=${rolled1}, rolled2=${rolled2}`);
      }
      await click('.gf-card[data-gf="gf_sword_elder"]');
      await sleep(120);
      await client.screenshot(path.join(ART, '01b-create-desktop.jpg'));
      // 测试留空默认「无名」：直接校验 acceptRoot 回落逻辑并恢复自定义名「沈砚」
      await client.eval('document.getElementById("input-name").value = ""');
      await click('.origin-card[data-origin="fallen_clan"]');
      await click('.seg[data-gender="男"]');
      return `${n}出身 · ${gfs}机缘 · 骰子起名(${rolled1}→${rolled2}) · 留空占位=${ph}`;
    });

    // 先验证留空道号开局落为「无名」+ 测灵阵关窗重开不可白嫖重测
    await click('#btn-roll');
    await waitFor(() => client.eval(`(() => {
      const el = document.getElementById('roll-result');
      return el && el.textContent && el.textContent !== '……' && !el.classList.contains('spinning');
    })()`));
    const rolledBeforeClose = await client.eval('document.getElementById("roll-result").textContent.trim()');
    await client.eval('document.getElementById("roll-overlay").click()');
    await sleep(80);
    await click('#btn-roll');
    await sleep(100);
    const rolledAfterReopen = await client.eval('document.getElementById("roll-result").textContent.trim()');
    if (rolledAfterReopen !== rolledBeforeClose) {
      throw new Error(`测灵阵关窗重开白嫖重测漏洞: ${rolledBeforeClose} -> ${rolledAfterReopen}`);
    }
    await click('button[data-act="accept"]');
    await waitFor(() => client.eval('!document.getElementById("game-screen").hidden'));
    await check('道号留空默认「无名」', async () => {
      const s = await state();
      if (s.char.name !== '无名') throw new Error(`留空应为「无名」，实际为 ${s.char.name}`);
      return `默认道号=${s.char.name}`;
    });

    // 回到建角页，再填自定义名「沈砚」继续完整链路测试
    await client.eval('localStorage.clear()');
    await goto(url);
    await click('#btn-new');
    await sleep(150);
    await click('.gf-card[data-gf="gf_sword_elder"]');
    await click('.origin-card[data-origin="fallen_clan"]');
    await client.eval('document.getElementById("input-name").value = "沈砚"');
    await click('.seg[data-gender="男"]');
    await click('#btn-roll');

    await check('八卦测灵根动效与结果展示', async () => {
      await waitFor(() => client.eval(`(() => {
        const el = document.getElementById('roll-result');
        return el && el.textContent && el.textContent !== '……' && !el.classList.contains('spinning');
      })()`));
      await sleep(250);
      await client.screenshot(path.join(ART, '02-roll-desktop.jpg'));
      const res = await client.eval('document.getElementById("roll-result").textContent.trim()');
      const grade = await client.eval('document.getElementById("roll-grade").textContent.trim()');
      return `${res} (${grade})`;
    });

    await click('button[data-act="accept"]');
    await waitFor(() => client.eval('!document.getElementById("game-screen").hidden'));
    await finishTyping();
    await sleep(220);

    await check('退婚流开局场景与直入主界面八键、像素实景与风闻条', async () => {
      const openState = await state();
      if (openState.scene !== 'open_fallen_clan') throw new Error(`预期进入退婚流开场，实际 ${openState.scene}`);
      // 完成退婚流开场选择（撕碎退婚书）并进入主界
      await click('#choices .choice:not([disabled])');
      await finishTyping();
      await click('#choices .choice:not([disabled])');
      await finishTyping();
      await sleep(250);
      await client.screenshot(path.join(ART, '03-game-desktop.jpg'));
      const s = await state();
      const canvasW = await client.eval('document.getElementById("scene-pixel-canvas")?.width || 0');
      const portraitW = await client.eval('document.getElementById("char-portrait")?.width || 0');
      const rumor = await client.eval('document.getElementById("rumor-bar")?.textContent?.trim() || ""');
      const overflow = await client.eval('document.documentElement.scrollWidth > window.innerWidth');
      const extra = s.choices.filter((x) => /^闭关到「/.test(x.label || x.text || '')).length; // v9.9 天机简：有快到的大事时多一个「闭关到某事之前」
      if (s.char.name !== '沈砚' || s.choices.length - extra !== 8) throw new Error(`主界面初始化异常 choices=${s.choices.length}（${s.choices.map((x) => x.label || x.text).join('/')}）`);
      if (canvasW < 180 || portraitW < 32 || !rumor) throw new Error(`canvas=${canvasW} portrait=${portraitW}`);
      if (overflow) throw new Error('桌面端横向溢出');
      return `${s.char.name} · ${s.choices.length}项行动 · 像素实景=${canvasW}px`;
    });

    const before = await state();
    await click('#choices .choice:not([disabled])'); // 主界直达「闭关到修为满」
    await finishTyping();
    await check('主界直达闭关、修为外露切换与自动存档', async () => {
      const s = await state();
      const saved = await client.eval('Boolean(localStorage.getItem("wendao.v3.slot.0"))');
      if (s.char.exp <= before.char.exp || !saved) throw new Error(`状态未更新 exp=${s.char.exp} saved=${saved}`);
      await click('button[data-cycle-stance]');
      const st = await client.eval('window.__game.state.char.auraStance');
      return `scene=${s.scene} · exp=${s.char.exp} · atk=${s.char.atk} · 气机=${st}`;
    });

    await click('#choices .choice:not([disabled])'); // 继续，回主界
    await finishTyping();

    await check('v8.1 门户大殿、五域行走、五层秘境、万象打脸遇事与故人', async () => {
      await client.eval(`(() => {
        const g = window.__game;
        g.state.char.sectId = 'taixuan';
        g.state.char.contribution = 500;
        g.act_openSectHall();
        window.__render();
      })()`);
      await sleep(150);
      await client.screenshot(path.join(ART, '03b-sect-desktop.jpg'));
      const sectState = await state();
      if (sectState.scene !== 'sectHall' || !sectState.choices.some((c) => c.label.includes('藏经阁'))) {
        throw new Error('门户大殿渲染异常: ' + JSON.stringify(sectState.choices));
      }
      await client.eval('window.__game.act_openRegion(); window.__render();');
      const regState = await state();
      await client.eval('window.__game.act_startDelve(); window.__render();');
      const delveState = await state();
      await client.eval('window.__game.act_delveExtract(); window.__render();');
      await client.eval('window.__game.act_cityEncounter(); window.__render();');
      const fsState = await state();
      if (fsState.scene !== 'faceSlap' || fsState.choices.length < 5) {
        throw new Error(`万象打脸遇事渲染异常 scene=${fsState.scene} choices=${fsState.choices.length}`);
      }
      await click('#choices .choice:not([disabled])');
      await finishTyping();
      await client.eval('window.__game.act_openFair(); window.__render();');
      const fairState = await state();
      await client.eval('window.__game.act_openGrudgeBook(); window.__render();');
      const gbState = await state();
      if (fairState.scene !== 'fairHub' || gbState.scene !== 'grudgeBook') {
        throw new Error(`v8.2 subhub error fair=${fairState.scene} gb=${gbState.scene}`);
      }
      await client.eval('window.__game.act_openNpcHub(); window.__render();');
      const npcState = await state();
      if (regState.scene !== 'regionHub' || delveState.scene !== 'delve' || npcState.scene !== 'npcHub') {
        throw new Error(`subhub error reg=${regState.scene} delve=${delveState.scene} npc=${npcState.scene}`);
      }
      // 验证 hideIf 节点点击 ch.index 正确性
      await client.eval(`(() => {
        const g = window.__game;
        g.state.flags['临河暗尾夺玉'] = true;
        g.openScene('wrl_lx_clan_4');
        window.__render();
      })()`);
      const hideIdx = await client.eval('document.querySelector("#choices .choice")?.dataset?.index');
      if (Number(hideIdx) !== 2) throw new Error('hideIf ch.index 错位: ' + hideIdx);
      await client.eval('window.__game.act_backHub(); window.__render();');
      return `门户(${sectState.choices.length}项) · 秘境探幽 · 万象打脸(${fsState.choices.length}策略) · 故人(${npcState.choices.length}项) · hideIf索引=2`;
    });

    await check('储物袋直接服丹互动', async () => {
      // 前一步闭关会把修为修满，修满后服丹不再涨，先清零再测
      await client.eval('window.__game.state.char.exp = 0; window.__render();');
      const beforeExp = (await state()).char.exp;
      await client.eval(`(() => {
        window.__game.state.char.inventory.push({ id: 'yinqi_dan', qty: 1 });
        window.__render();
      })()`);
      await click('button[data-use-item="yinqi_dan"]');
      const afterExp = (await state()).char.exp;
      if (afterExp <= beforeExp) throw new Error('服用引气丹未涨修为');
      return `exp ${beforeExp} → ${afterExp}`;
    });

    await click('#btn-save');
    await check('存档面板 5 槽（自动 + 4 手动）与 1 号槽写入', async () => {
      const n = await client.eval('document.querySelectorAll("#slot-list .slot").length');
      if (n !== 5) throw new Error('槽位数量 ' + n);
      await click('button[data-act="save"][data-slot="1"]');
      const raw = await client.eval('localStorage.getItem("wendao.v3.slot.1")');
      if (!raw) throw new Error('1 号槽写入失败');
      return `${n} 槽位`;
    });
    await click('[data-close="save-overlay"]');

    await goto(url);
    await check('刷新恢复「继续今生」并读取 1 号档', async () => {
      const cont = await client.eval('!document.getElementById("btn-continue").hidden');
      if (!cont) throw new Error('继续按钮未显示');
      await click('#btn-continue');
      await finishTyping();
      await click('#btn-load');
      await click('button[data-act="load"][data-slot="1"]');
      await finishTyping();
      const s = await state();
      if (s.char.name !== '沈砚') throw new Error('读档角色名丢失');
      return `${s.char.name} 已恢复`;
    });

    await check('剧情分支与 ch.combat 战术斗法 2.0 HUD（含意图预告）', async () => {
      await client.eval('window.__game.openScene("ev_fox_fire"); window.__render();');
      await finishTyping();
      await click('#choices .choice:nth-child(2)');
      await finishTyping();
      await sleep(250);
      await client.screenshot(path.join(ART, '04-combat-desktop.jpg'));
      const s = await state();
      const hudVis = await client.eval('!document.getElementById("scene-combat-hud").hidden');
      const hasIntent = await client.eval('(document.querySelector(".combat-intent")?.textContent || "").includes("意图")');
      const toastTop = await client.eval('getComputedStyle(document.getElementById("toast-stack")).top');
      if (s.scene !== 'combat' || !hudVis || !hasIntent) throw new Error(`战斗HUD异常 scene=${s.scene} intent=${hasIntent}`);
      return `${s.title} · HUD+意图预告可见 · toastTop=${toastTop}`;
    });

    await check('天劫九霄雷阵 HUD 渲染', async () => {
      await client.eval(`(() => {
        const g = window.__game;
        g.state.combat = null;
        g.state.char.realm = 2;
        g.startTribulation('');
        window.__render();
      })()`);
      await finishTyping();
      await sleep(250);
      await client.screenshot(path.join(ART, '05-tribulation-desktop.jpg'));
      const orbs = await client.eval('document.querySelectorAll(".trib-orb").length');
      if (orbs !== 3) throw new Error('天劫阵图缺失');
      return '三重雷劫阵图正常';
    });

    await check('结局、轮回与图鉴（含轮回手札）', async () => {
      // 用测试机器人真实玩完一世（寿终、战死、心魔……哪种都行），走不到结局才强行收尾
      const endInfo = await client.eval(`(async () => {
        const { policy } = await import('/tests/bot.mjs');
        window.__debugStart({ name: '沈砚', originId: 'fallen_clan', rootId: 'shuangling' });
        const g = window.__game;
        for (let n = 0; n < 40000; n++) {
          const s = g.state;
          if (s.flags.finished || s.scene.id === 'ending') break;
          const chs = g.choices();
          const p = policy(g);
          let pick = (p && chs.find((c) => c.index === p.index)) || chs.find((c) => !c.disabled);
          if (!pick) break;
          if (pick.action === 'bingjie') pick = chs.find((c) => !c.disabled && c.action !== 'bingjie') || pick;
          g.choose(pick.index);
        }
        if (!g.state.flags.finished) g.finishEnding('e_ascend', { kind: 'old_age' });
        if (g.state.scene.result) g.proceed();
        window.__render();
        const ts = document.getElementById('toast-stack'); if (ts) ts.innerHTML = '';
        const rv = g.currentNode().review;
        return rv ? rv.total + '分 ' + rv.grade.name + ' · ' + rv.epithet + ' · ' + rv.causeLabel : '';
      })()`);
      await finishTyping();
      await sleep(250);
      const reviewText = await client.eval('document.getElementById("life-review").hidden ? "" : document.getElementById("life-review").textContent');
      if (!endInfo || !reviewText.includes('总评') || !reviewText.includes('各项得分') || !reviewText.includes('生平')) throw new Error('结局没有一世评定：' + endInfo);
      if (!reviewText.includes('此生轮回积分结算') || !reviewText.includes('轮回点')) throw new Error('结局缺少轮回积分结算卡片');
      await client.screenshot(path.join(ART, '06-ending-desktop.jpg'));
      await setViewport(390, 844, true);
      await sleep(400);
      await client.screenshot(path.join(ART, '06b-ending-mobile.jpg'));
      await setViewport(1440, 900);
      await sleep(300);
      // v9.0：从结局结算卡直达轮回宝阁，解锁先天自由点与金手指，并验证建角页加点与解锁生效
      // v9.1：先测试终局激励视频积分 ×2
      const ptsBeforeDouble = await client.eval('(window.__game?.state?.meta?.karmaPoints) || 0');
      const hasDoubleBtn = await client.eval('Boolean(document.querySelector("#life-review [data-ad-double]"))');
      if (!hasDoubleBtn) throw new Error('结局页缺少「看视频 · 再领一半」按钮');
      await click('#life-review [data-ad-double]');
      await waitFor(() => client.eval('!document.getElementById("ad-sim-overlay").hidden'));
      await sleep(220);
      await client.screenshot(path.join(ART, '06f-adsim-desktop.jpg'));
      await waitFor(() => client.eval('!document.getElementById("ad-sim-claim").disabled'), 5000);
      await click('#ad-sim-claim');
      await waitFor(() => client.eval('document.getElementById("ad-sim-overlay").hidden'));
      const ptsAfterDouble = await client.eval('(window.__game?.state?.meta?.karmaPoints) || 0');
      if (ptsAfterDouble <= ptsBeforeDouble) throw new Error(`终局广告双倍未增加积分: ${ptsBeforeDouble} -> ${ptsAfterDouble}`);

      await click('#life-review [data-open-shop]');
      await waitFor(() => client.eval('!document.getElementById("shop-overlay").hidden'));
      await sleep(150);
      await client.screenshot(path.join(ART, '06c-shop-desktop.jpg'));
      // v9.1：轮回宝阁每日看视频领 +5 轮回点
      const ptsBeforeDailyAd = await client.eval('(window.__game?.state?.meta?.karmaPoints) || 0');
      await click('#shop-body button[data-shop-daily-ad]');
      await waitFor(() => client.eval('!document.getElementById("ad-sim-claim").disabled'), 5000);
      await click('#ad-sim-claim');
      await waitFor(() => client.eval('document.getElementById("ad-sim-overlay").hidden'));
      const ptsAfterDailyAd = await client.eval('(window.__game?.state?.meta?.karmaPoints) || 0');
      if (ptsAfterDailyAd !== ptsBeforeDailyAd + 5) {
        throw new Error(`轮回宝阁每日看视频未领到 +5 点: ${ptsBeforeDailyAd} -> ${ptsAfterDailyAd}`);
      }
      const ptsBeforeShop = await client.eval('(window.__game?.state?.meta?.karmaPoints) || 0');
      await click('#shop-tabs .tab[data-stab="upgrades"]');
      await sleep(100);
      await click('#shop-body button[data-shop-upgrade="u_free_points"]');
      await sleep(100);
      const ptsAfterUp = await client.eval('(window.__game?.state?.meta?.karmaPoints) || 0');
      if (ptsAfterUp >= ptsBeforeShop) throw new Error(`升级先天自由点未扣积分: ${ptsBeforeShop} -> ${ptsAfterUp}`);
      await click('[data-close="shop-overlay"]');
      await click('#choices .choice.is-primary');
      await waitFor(() => client.eval('!document.getElementById("create-screen").hidden'));
      // v9.1：建角页验证锁定金手指「提前退出不发奖 + 完整观看临时试用一世」
      const lockedGfBtn = await client.eval('document.querySelector("#gf-grid .pick-chip.is-locked")?.dataset?.gf || ""');
      if (!lockedGfBtn) throw new Error('预期建角页存在未解锁金手指供试用测试');
      await click(`#gf-grid .pick-chip[data-gf="${lockedGfBtn}"]`);
      await sleep(100);
      // 1) 提前退出 -> 不得解锁
      await click(`#gf-detail button[data-trial-gf="${lockedGfBtn}"]`);
      await waitFor(() => client.eval('!document.getElementById("ad-sim-overlay").hidden'));
      await click('#ad-sim-abort');
      await waitFor(() => client.eval('document.getElementById("ad-sim-overlay").hidden'));
      const stillLocked = await client.eval(`document.querySelector('#gf-grid .pick-chip[data-gf="${lockedGfBtn}"]')?.classList.contains('is-locked')`);
      if (!stillLocked) throw new Error('提前退出广告不应解锁临时试用金手指');
      // 2) 完整观看 -> 解锁本世试用并自动选中
      await click(`#gf-detail button[data-trial-gf="${lockedGfBtn}"]`);
      await waitFor(() => client.eval('!document.getElementById("ad-sim-claim").disabled'), 5000);
      await click('#ad-sim-claim');
      await waitFor(() => client.eval('document.getElementById("ad-sim-overlay").hidden'));
      const trialed = await client.eval(`document.querySelector('#gf-grid .pick-chip[data-gf="${lockedGfBtn}"]')?.classList.contains('is-trial')`);
      if (!trialed) throw new Error('看完视频后未标记临时试用金手指 is-trial');
      // 验证建角页出现先天加点面板且可点击 + 加点
      const allocBtns = await client.eval('document.querySelectorAll("#alloc-block .alloc-btn").length');
      if (allocBtns < 12) throw new Error(`先天加点器未渲染 btns=${allocBtns}`);
      await click('#alloc-block button[data-alloc-attr="悟性"][data-alloc-delta="1"]');
      await click('#alloc-block button[data-alloc-attr="气运"][data-alloc-delta="1"]');
      await sleep(120);
      await client.screenshot(path.join(ART, '06d-create-alloc-desktop.jpg'));
      const allocBoosted = await client.eval('document.querySelectorAll("#alloc-block .alloc-cell.is-boosted").length');
      if (allocBoosted !== 2) throw new Error(`先天加点未高亮 boosted=${allocBoosted}`);
      await click('#btn-back-title');
      // v9.1：标题页隐私政策弹窗
      await click('#btn-privacy-title');
      await waitFor(() => client.eval('!document.getElementById("privacy-overlay").hidden'));
      const privText = await client.eval('document.getElementById("privacy-overlay").textContent');
      if (!privText.includes('本地存档') || !privText.includes('激励视频')) throw new Error('隐私政策正文缺失');
      await click('[data-close="privacy-overlay"]');

      // v9.1：战死触发「逆天改命」广告复活流程 E2E
      await client.eval(`(() => {
        window.__debugStart({ name: '逆命者', originId: 'fallen_clan', rootId: 'shuangling' });
        const g = window.__game;
        g.state.char.hp = 0;
        g.finishEnding('e_fallen_battle', { kind: 'combat' });
        window.__render();
      })()`);
      await waitFor(() => client.eval('window.__game?.state?.scene?.id === "reviveOffer"'));
      await sleep(200);
      await client.screenshot(path.join(ART, '06e-revive-desktop.jpg'));
      await click('#choices .choice.is-primary');
      await waitFor(() => client.eval('!document.getElementById("ad-sim-claim").disabled'), 5000);
      await click('#ad-sim-claim');
      await waitFor(() => client.eval('document.getElementById("ad-sim-overlay").hidden'));
      const revivedHp = await client.eval('window.__game?.state?.char?.hp || 0');
      const revivedFlag = await client.eval('Boolean(window.__game?.state?.flags?.adRevived)');
      if (revivedHp <= 0 || !revivedFlag) throw new Error(`逆天改命复活异常 hp=${revivedHp} flag=${revivedFlag}`);
      // 同世第二次战死应直入终局（每世限 1 次），转世后自动清 0 号槽
      await client.eval(`(() => {
        const g = window.__game;
        g.state.scene.result = null;
        g.finishEnding('e_fallen_battle', { kind: 'combat' });
        window.__render();
      })()`);
      await waitFor(() => client.eval('window.__game?.state?.scene?.id === "ending"'));
      await click('#choices .choice.is-primary');
      await waitFor(() => client.eval('!document.getElementById("create-screen").hidden'));
      await click('#btn-back-title');

      await click('#btn-gallery');
      const tabs = await client.eval('document.querySelectorAll("#codex-tabs .tab").length');
      await click('#codex-tabs .tab[data-tab="achievements"]');
      const body = await client.eval('document.getElementById("codex-body").textContent');
      await click('#codex-tabs .tab[data-tab="sects"]');
      const sectText = await client.eval('document.getElementById("codex-body").textContent');
      await click('#codex-tabs .tab[data-tab="techniques"]');
      const techSum = await client.eval('document.getElementById("codex-summary").textContent');
      const techTotal = Number((techSum.match(/\/\s*(\d+)/) || [])[1] || 0);
      await click('#codex-tabs .tab[data-tab="regions"]');
      const regText = await client.eval('document.getElementById("codex-body").textContent');
      if (tabs < 6 || !body.includes('？？？') || !sectText.includes('玄衡宗') || !sectText.includes('紫霄剑阁') || techTotal < 180 || !regText.includes('玉门与沙州')) {
        throw new Error(`图鉴内容异常 tabs=${tabs} techSum=${techSum}`);
      }
      await click('[data-close="codex-overlay"]');
      return `${endInfo} · ${tabs}栏图鉴(含轮回手札/${techTotal}功法/21宗门/五域) + 隐藏遮蔽正常`;
    });

    // ---------------- 移动端 390×844 适配验证 ----------------
    await setViewport(390, 844, true);
    await goto(url);
    await sleep(250);
    // v8.7 P0-4：终局转世后自动存档（0号槽）已清零，标题页「继续今生」应隐藏，杜绝刷新反复刷世数
    const contHidden = await client.eval('document.getElementById("btn-continue").hidden');
    if (!contHidden) throw new Error('终局转世后「继续今生」未隐藏，存在反复刷转世漏洞');
    await client.screenshot(path.join(ART, '07-title-mobile.jpg'));
    await click('#btn-new');
    await sleep(200);
    await click('#btn-rand-name');
    await sleep(120);
    await client.screenshot(path.join(ART, '07b-create-mobile.jpg'));
    const createMobOverflow = await client.eval('document.documentElement.scrollWidth > window.innerWidth');
    if (createMobOverflow) throw new Error('移动端建角页横向溢出');
    await click('#btn-roll');
    await waitFor(() => client.eval('!document.getElementById("roll-overlay").hidden && !!document.querySelector("#roll-actions button[data-act=accept]")'), 8000);
    await click('#roll-actions button[data-act="accept"]');
    await waitFor(() => client.eval('!document.getElementById("game-screen").hidden && !!window.__game?.state'));
    await sleep(200);
    // 回到洞府主界面截一张无滚动双列固定屏截图
    await client.eval('window.__game.state.combat = null; window.__game.state.scene = { id: "hub", result: null }; window.__render();');
    await sleep(220);
    await client.screenshot(path.join(ART, '08-game-mobile.jpg'));

    await check('移动端 390×844 与 375×667 双屏固定单屏、像素图标、面包屑与零溢出', async () => {
      const m1 = await client.eval(`(() => ({
        hud: getComputedStyle(document.getElementById('mobile-hud')).display !== 'none',
        mhudBars: document.querySelectorAll('#mobile-hud .mhud-bar-item').length,
        nav: getComputedStyle(document.getElementById('mobile-nav')).display !== 'none',
        pxIcons: document.querySelectorAll('#choices .px-icon').length,
        hubGrid: document.getElementById('choices').classList.contains('is-hub-grid'),
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        overflowY: document.documentElement.scrollHeight > window.innerHeight + 2,
        textReady: (document.getElementById('scene-text').textContent || '').length > 10
      }))()`);
      if (!m1.hud || m1.mhudBars !== 3 || !m1.nav || m1.pxIcons < 4 || !m1.hubGrid || m1.overflowX || m1.overflowY || !m1.textReady) {
        throw new Error(JSON.stringify(m1));
      }
      // 进入洞府与遇事场景，验证阅读态正文视窗不被底部多选项挤压
      await client.eval('window.__game.act_openCave(); window.__render();');
      await sleep(160);
      await client.screenshot(path.join(ART, '08c-cave-mobile.jpg'));
      await client.eval('window.__game.act_cityEncounter(); window.__render();');
      await sleep(160);
      await client.screenshot(path.join(ART, '08d-faceslap-mobile.jpg'));
      const readBox = await client.eval(`(() => ({
        isReading: document.querySelector('.story')?.classList.contains('is-reading'),
        scrollH: document.getElementById('story-scroll')?.getBoundingClientRect().height || 0,
        dockH: document.getElementById('story-dock')?.getBoundingClientRect().height || 0,
        overflowY: document.documentElement.scrollHeight > window.innerHeight + 2
      }))()`);
      if (!readBox.isReading || readBox.scrollH < 170 || readBox.overflowY) {
        throw new Error('移动端阅读区仍被挤压: ' + JSON.stringify(readBox));
      }
      await client.eval('window.__game.state.faceSlap = null; window.__game.act_backHub(); window.__render();');
      await sleep(120);

      // 进入仙门大殿验证移动端面包屑与 8 州域像素画布
      await client.eval('(() => { const c = window.__game.state.char; if (!c.sectId) { c.sectId = "taixuan"; c.sectRank = 0; } window.__game.act_openSectHall(); window.__render(); })()');
      await sleep(160);
      await client.screenshot(path.join(ART, '08b-sect-mobile.jpg'));
      const subVis = await client.eval('Boolean(document.querySelector("#subhub-bar .subhub-back"))');
      if (!subVis) throw new Error('移动端面包屑未显示');

      // v9.4：验证一体化五域榜单（顶部 5 Tab + 排位行 + 结交/拜访联动 + 底栏单返回键 + 零溢出）
      await client.eval('window.__game.act_openTianji({ params: { board: "prodigy" } }); window.__render();');
      await sleep(180);
      await client.screenshot(path.join(ART, '08e-ladder-mobile.jpg'));
      const lbInfo = await client.eval(`(() => ({
        isLadder: document.querySelector('.story')?.classList.contains('is-ladder'),
        boardVis: !document.getElementById('ladder-board')?.hidden,
        textHidden: document.getElementById('scene-text')?.hidden,
        tabs: document.querySelectorAll('#ladder-board .lb-tab').length,
        rows: document.querySelectorAll('#ladder-board .lb-row').length,
        dockChoices: document.querySelectorAll('#choices .choice').length,
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        overflowY: document.documentElement.scrollHeight > window.innerHeight + 2
      }))()`);
      if (!lbInfo.isLadder || !lbInfo.boardVis || !lbInfo.textHidden || lbInfo.tabs !== 6 || lbInfo.rows < 5 || lbInfo.dockChoices !== 1 || lbInfo.overflowX || lbInfo.overflowY) {
        throw new Error('一体化榜单移动端布局异常: ' + JSON.stringify(lbInfo));
      }
      // 切换至「诸天榜」第 6 分榜并验证移动端零溢出与 12 尊渲染
      await click('#ladder-board .lb-tab[data-lb-tab="multiverse"]');
      await sleep(140);
      const mvCheck = await client.eval(`(() => ({
        active: document.querySelector('#ladder-board .lb-tab.is-active')?.dataset?.lbTab,
        rows: document.querySelectorAll('#ladder-board .lb-row').length,
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        overflowY: document.documentElement.scrollHeight > window.innerHeight + 2
      }))()`);
      if (mvCheck.active !== 'multiverse' || mvCheck.rows !== 12 || mvCheck.overflowX || mvCheck.overflowY) {
        throw new Error('诸天榜移动端渲染或布局异常: ' + JSON.stringify(mvCheck));
      }
      // 点击骨龄榜 Tab 切换 + 点击行内「结交」按钮验证真实交互
      await click('#ladder-board .lb-tab[data-lb-tab="youth"]');
      await sleep(140);
      const youthActive = await client.eval('document.querySelector("#ladder-board .lb-tab.is-active")?.dataset?.lbTab');
      if (youthActive !== 'youth') throw new Error('榜单 Tab 切换失败: ' + youthActive);
      await click('#ladder-board [data-lb-befriend]');
      await sleep(150);
      const dynCount = await client.eval('Object.keys(window.__game.state.dynamicFriends || {}).length');
      if (dynCount < 1) throw new Error('榜单行内结交按钮未生效');
      await client.eval('window.__game.act_openTianji({ params: { board: "youth" } }); window.__render();');
      await sleep(120);
      const hasVisitBtn = await client.eval('Boolean(document.querySelector("#ladder-board [data-lb-visit]")) && Boolean(document.querySelector("#ladder-board .lb-fexp"))');
      if (!hasVisitBtn) throw new Error('已结交榜单 NPC 未展示「拜访」按钮与成长进度条');
      await click('#subhub-bar .subhub-back');
      await sleep(120);

      await click('#mobile-nav .mnav-btn[data-mtab="char"]');
      await sleep(150);
      await client.screenshot(path.join(ART, '09-char-mobile.jpg'));
      const charVis = await client.eval('getComputedStyle(document.getElementById("char-panel")).display !== "none"');
      await click('#mobile-nav .mnav-btn[data-mtab="bag"]');
      await sleep(120);
      await click('#mobile-nav .mnav-btn[data-mtab="log"]');
      await sleep(120);
      const logVis = await client.eval('getComputedStyle(document.getElementById("log-list")).display !== "none"');
      await click('#mobile-nav .mnav-btn[data-mtab="story"]');

      // 额外验证小屏 375×667 (iPhone SE) 零溢出
      await setViewport(375, 667, true);
      await sleep(180);
      await client.screenshot(path.join(ART, '10-se-mobile.jpg'));
      const se = await client.eval(`(() => ({
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        overflowY: document.documentElement.scrollHeight > window.innerHeight + 2
      }))()`);
      if (!charVis || !logVis || se.overflowX || se.overflowY) {
        throw new Error(`charVis=${charVis}, logVis=${logVis}, se=${JSON.stringify(se)}`);
      }
      return '390×844 & 375×667 固定单屏 + 3段像素条 + 像素图标 + 面包屑 + 零溢出';
    });

    // ---------------- v9.6 专项验收：默认机缘、宣纸皮肤对比度、正文去重与三大自愿激励视频节点 ----------------
    await setViewport(1440, 900, false);
    await goto(`${url}/?adsim=1`);
    await client.eval('localStorage.clear()');
    await goto(`${url}/?adsim=1`);
    await check('v9.6 宣纸皮肤对比度、正文不重复与三大自愿激励视频交互闭环', async () => {
      await click('#btn-new');
      await sleep(120);
      const createCheck = await client.eval(`(() => ({
        activeGf: document.querySelector('.gf-card.is-active')?.dataset?.gf,
        bottleLocked: Boolean(document.querySelector('.gf-card[data-gf="gf_bottle"]')?.classList.contains('is-locked')),
      }))()`);
      if (createCheck.activeGf !== 'gf_sword_elder' || !createCheck.bottleLocked) {
        throw new Error('新玩家默认金手指应为剑老且小绿瓶锁定: ' + JSON.stringify(createCheck));
      }

      // 轮回宝阁「天赋」栏也有每日赐福条
      await click('#btn-create-shop');
      await sleep(100);
      await click('#shop-tabs .tab[data-stab="talents"]');
      await sleep(100);
      const talentAdCount = await client.eval('document.querySelectorAll("#shop-body .shop-ad-bar").length');
      if (talentAdCount !== 1) throw new Error('天赋栏缺少每日赐福广告条: ' + talentAdCount);
      await click('#shop-overlay [data-close]');
      await sleep(80);

      // 启动测试档检查宣纸皮肤（Style B）与 result.lines 不在正文区重复
      await client.eval('window.__debugStart({ name: "林青", rootId: "siling", goldenFingerId: "gf_sword_elder" }); document.documentElement.dataset.ui = "b";');
      await sleep(100);
      const styleB = await client.eval(`(() => {
        const rb = document.getElementById('rumor-bar');
        const cs = getComputedStyle(rb);
        return { bg: cs.backgroundColor, color: cs.color };
      })()`);
      if (styleB.bg === styleB.color) throw new Error('宣纸皮肤 rumor-bar 仍黑底黑字: ' + JSON.stringify(styleB));

      await client.eval(`(() => {
        window.__game.state.scene.result = { text: '唯一正文段', lines: ['测试明细仅在底条展示'] };
        window.__render();
      })()`);
      const dupCheck = await client.eval(`(() => ({
        text: document.getElementById('scene-text').textContent || '',
        lines: document.getElementById('scene-lines').textContent || '',
      }))()`);
      if (dupCheck.text.includes('测试明细仅在底条展示') || !dupCheck.lines.includes('测试明细仅在底条展示')) {
        throw new Error('result.lines 正文重复渲染未修复: ' + JSON.stringify(dupCheck));
      }

      // 1) 向天借寿（lifespan_extend）+ 全局 is-ad-loading 防误触锁
      await client.eval(`(() => {
        const g = window.__game;
        g.state.scene = { id: 'hub', result: null };
        g.state.char.age = g.state.char.lifespan - 48;
        window.__render();
      })()`);
      await sleep(100);
      const clickedLife = await client.eval(`(() => {
        const btn = [...document.querySelectorAll('#choices .choice')].find((b) => b.textContent.includes('向天借寿'));
        if (!btn) return false;
        btn.click();
        return true;
      })()`);
      if (!clickedLife) throw new Error('大限危急主界未展示「向天借寿」按钮');
      await sleep(150);
      const lockedDuringAd = await client.eval('document.body.classList.contains("is-ad-loading")');
      if (!lockedDuringAd) throw new Error('播放激励视频期间未挂上全局 is-ad-loading 防误触锁');
      await waitFor(() => client.eval('!document.getElementById("ad-sim-claim").disabled'), 5000);
      await click('#ad-sim-claim');
      await sleep(150);
      const afterLife = await client.eval('({ flag: window.__game.state.flags.adLifespanExtended, loading: document.body.classList.contains("is-ad-loading") })');
      if (!afterLife.flag || afterLife.loading) throw new Error('向天借寿结算失败: ' + JSON.stringify(afterLife));

      // 2) 天机护道（breakthrough_bless，满足大境硬门槛 bn.ok 后展示）
      await client.eval(`(() => {
        const g = window.__game;
        g.state.char.realm = 1; g.state.char.layer = 3; g.state.char.exp = 999999;
        g.state.char.attrs.道心 = 60; g.state.char.laws = { sword: 1 };
        g.state.char.caveLevel = 4;
        g.state.scene = { id: 'breakthrough', result: null };
        window.__render();
      })()`);
      await sleep(100);
      const clickedBreak = await client.eval(`(() => {
        const btn = [...document.querySelectorAll('#choices .choice')].find((b) => b.textContent.includes('天机护道'));
        if (!btn) return false;
        btn.click();
        return true;
      })()`);
      if (!clickedBreak) throw new Error('大境叩关界面未展示「天机护道」按钮');
      await waitFor(() => client.eval('!document.getElementById("ad-sim-claim").disabled'), 5000);
      await click('#ad-sim-claim');
      await sleep(150);
      const hasBless = await client.eval('Boolean(window.__game.state.buffs.adBreakBless)');
      if (!hasBless) throw new Error('天机护道未生效');

      // 3) 紫霄护道（tribulation_shield）
      await client.eval(`(() => {
        const g = window.__game;
        g.state.char.realm = 4; g.state.char.layer = 0;
        g.startTribulation('');
        g.state.char.hp = Math.round(g.state.char.maxHp * 0.35);
        window.__render();
      })()`);
      await sleep(100);
      const clickedTrib = await client.eval(`(() => {
        const btn = [...document.querySelectorAll('#choices .choice')].find((b) => b.textContent.includes('紫霄护道'));
        if (!btn) return false;
        btn.click();
        return true;
      })()`);
      if (!clickedTrib) throw new Error('残血天劫未展示「紫霄护道」按钮');
      await waitFor(() => client.eval('!document.getElementById("ad-sim-claim").disabled'), 5000);
      await click('#ad-sim-claim');
      await sleep(150);
      const tribOk = await client.eval('Boolean(window.__game.state.flags.adTribShieldUsed && window.__game.state.tribulation?.shieldNextStage)');
      if (!tribOk) throw new Error('紫霄护道未生效');
      return '默认机缘 + 宣纸对比度 + 正文去重 + 向天借寿/天机护道/紫霄护道 + 全局锁全闭环';
    });

    // ---------------- 单文件离线版验证 ----------------
    await setViewport(1440, 900, false);
    await goto(`${url}/dist/wendao-changsheng.html`);
    await check('单文件版 dist/wendao-changsheng.html 离线像素画布加载', async () => {
      const ok = await client.eval(`(() => ({
        title: document.querySelector('.game-title')?.textContent?.trim(),
        canvasW: document.getElementById('title-pixel-canvas')?.width || 0,
        hasDebug: typeof window.render_game_to_text === 'function'
      }))()`);
      if (ok.title !== '这仙我修定了' || ok.canvasW < 200 || !ok.hasDebug) throw new Error(JSON.stringify(ok));
      return `离线单文件像素画布=${ok.canvasW}px`;
    });

    await check('全程零控制台错误', async () => {
      const real = consoleErrors.filter((e) => !e.includes('favicon'));
      if (real.length) throw new Error(real.slice(0, 3).join(' | '));
      return '0 error';
    });
  } finally {
    cleanup();
    server.close();
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\n${passed}/${results.length} 通过`);
  fs.writeFileSync(path.join(ART, 'report.json'), JSON.stringify({ results, consoleErrors }, null, 2));
  if (passed !== results.length) process.exit(1);
}

main().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
