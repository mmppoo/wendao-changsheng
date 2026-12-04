/**
 * v10 仙界篇界面：证道飞升过场 + 仙界面板的外壳。
 * 面板分七页（仙身 / 丹器 / 历练 / 神庭 / 天下 / 法则 / 天榜），每页的画法和按钮在各自的文件里：
 *   xianBodyUi.js（仙身、法则）、xianCraftUi.js（丹器）、xianTrialUi.js（历练）、
 *   xianCourtUi.js（神庭）、xianWorldUi.js（天下）、xianBoardUi.js（天榜）。
 * 这里只管：生成仙身、开关面板、页签、按钮分发、存档读写、联网同步、弹斗法战报。
 * 规则都在 engine/；存档读写走 main.js 传进来的 readMeta / commitMeta。
 */
import { createFightView } from './xianFightView.js';
import * as X from '../engine/xian.js';
import { LAWS } from '../data/realms.js';
import { onlineEnabled, onlineState, api, apiPublic, xianSnapshot, applyCourtState } from '../engine/online.js';
import { breadcrumb } from '../engine/report.js';
import { subtabs } from './xianKit.js';
import bodyPage from './xianBodyUi.js';
import craftPage from './xianCraftUi.js';
import trialPage from './xianTrialUi.js';
import courtPage from './xianCourtUi.js';
import worldPage from './xianWorldUi.js';
import lawPage from './xianLawUi.js';
import boardPage from './xianBoardUi.js';

const PAGES = [bodyPage, craftPage, trialPage, courtPage, worldPage, lawPage, boardPage];
const PAGE_BY_TAB = Object.fromEntries(PAGES.map((p) => [p.tab, p]));

export function createXianPanel({ $, readMeta, commitMeta, toast, sfx, escapeHtml, getRunState, getAutoChar, now = () => Date.now() }) {
  const fightView = createFightView({ sfx });
  /** 界面状态：当前页、各页的小页签、各页自己的临时状态（ui.m[页名]）。 */
  const ui = { tab: 'body', sub: {}, m: {}, fight: null, timer: null, busy: false, net: { loading: false, error: '' } };

  // ---------- 生成仙身 ----------
  /**
   * 本世修成大罗（或老玩家修成过大罗）而还没有仙身时，生成一个并弹出证道飞升。
   * 返回 true 表示刚生成。
   */
  function ensure() {
    const st = getRunState();
    const c = st?.char;
    const inRun = Boolean(c && (c.realm || 0) >= 12 && !st.tribulation && !st.flags?.['渡劫失败']);
    if (inRun && st.meta?.xian) return false;
    const meta = readMeta();
    if (meta.xian) return false;
    if (!inRun && (Number(meta.maxRealm) || 0) < 12) return false;
    const src = inRun ? c : getAutoChar();
    const laws = src?.laws || {};
    meta.xian = X.createXian({ now: now(), name: src?.name || '无名', laws, mainLaw: src?.mainLawId || null, from: inRun ? 'ascend' : 'legacy' });
    commitMeta(meta);
    showAscend(meta.xian, inRun);
    return true;
  }

  function showAscend(x, inRun) {
    const box = $('ascend-body');
    if (!box) return;
    const fullNames = LAWS.filter((l) => x.laws[l.id] >= X.LAW_FULL).map((l) => l.name).join('、');
    box.innerHTML = `
      <div class="ascend-seal" aria-hidden="true">证<br>道</div>
      <p class="ascend-kicker">${inRun ? '大罗一证 · 永证' : '昔年证道 · 今日飞升'}</p>
      <h3 class="ascend-title">${escapeHtml(x.name)} 飞升仙界</h3>
      <p class="ascend-text">${inRun
        ? '九重大罗无量劫散尽，你的名字从凡界命簿上抹去。此身已是仙身，从此不再轮回，跟着你的账号永远留着。'
        : '你曾在某一世修成大罗。那一缕大罗真灵一直留在轮回之外，今日终于凝成仙身。从此不再轮回，跟着你的账号永远留着。'}</p>
      <div class="ascend-facts">
        <div><span>仙界一日</span><b>凡界千年</b></div>
        <div><span>起步境界</span><b>准圣初期</b></div>
        <div><span>带入法则</span><b>${escapeHtml(fullNames || '无')}</b></div>
      </div>
      <p class="ascend-note">仙界没有闭关。修行靠现实时间一天天攒，再加上神庭的官职、丹器、秘境、天塔和斗法；往上还有十境，天天来也要两年多。凡界还能接着轮回，只是凡界千年，在仙界不过一日。</p>
      <div class="ascend-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-ascend="later">稍后再去</button>
        <button type="button" class="btn btn-primary btn-sm" data-ascend="go">飞升仙界</button>
      </div>`;
    $('ascend-overlay').hidden = false;
    sfx?.play?.('chime');
  }

  // ---------- 入口按钮 ----------
  function refreshEntry(meta = null) {
    const m = meta || readMeta();
    const x = m?.xian;
    const btn = $('btn-xian');
    const menu = $('menu-xian');
    if (!x) { if (btn) btn.hidden = true; if (menu) menu.hidden = true; return; }
    const pend = Math.floor(X.tianshiPending(x, now()));
    const label = `仙界 · ${X.realmName(x)}${pend >= 1 ? ` · 天时 ${pend}` : ''}`;
    if (btn) { btn.hidden = false; btn.textContent = label; }
    if (menu) { menu.hidden = false; menu.textContent = label; }
  }

  // ---------- 存取 ----------
  function withXian(fn) {
    const meta = readMeta();
    if (!meta.xian) { toast('还没有仙身'); return null; }
    X.normalizeXian(meta.xian);
    const r = fn(meta.xian, meta);
    commitMeta(meta);
    return r;
  }

  // ---------- 联网（v10.1） ----------
  const isOnline = (x) => Boolean(onlineEnabled() && x?.court?.online);

  /** 给各页用的工具箱。 */
  const ctx = {
    ui,
    escapeHtml,
    toast,
    sfx,
    now,
    readMeta,
    withXian,
    isOnline,
    online: { enabled: onlineEnabled, state: onlineState, api, apiPublic },
    myNo: (x) => x?.court?.playerNo || onlineState.player?.no || null,
    /** 页面自己的临时状态。 */
    state: (tab) => (ui.m[tab] ||= {}),
    /** 弹出斗法战报：f = { title, me, foe, win, result, log, play? } */
    openFight: (f) => { ui.fight = f; },
    render: () => render(),
    sync: () => syncOnline(),
    refreshEntry: () => refreshEntry(),
    /** 切页：ctx.goto('trial', 'tower')。按钮上用 xianKit.gotoBtn。 */
    goto: (tab, sub) => goto(tab, sub),
  };

  function open(tab = null) {
    const meta = readMeta();
    if (!meta.xian) { toast('修成大罗才能飞升仙界'); return; }
    X.normalizeXian(meta.xian);
    const t = X.tick(meta.xian, now());
    commitMeta(meta);
    if (tab) ui.tab = tab;
    ui.fight = null;
    render();
    $('xian-overlay').hidden = false;
    if (t.reports.length) {
      const lost = t.reports.find((r) => !r.win);
      toast(lost ? lost.text : t.reports[t.reports.length - 1].text, lost ? '' : 'gold');
    }
    syncOnline();
    clearInterval(ui.timer);
    ui.timer = setInterval(() => {
      if ($('xian-overlay').hidden) { clearInterval(ui.timer); return; }
      renderCalendar(readMeta().xian);
      // 只在有倒计时的页上重画，免得打断玩家看长列表
      if (['body', 'craft'].includes(ui.tab) && !fightView.isOpen()) render();
    }, 60000);
  }

  /** 上传仙身快照，拿回服务器上的官位、今日次数和战报；连不上就留在单机。 */
  async function syncOnline() {
    if (!onlineEnabled() || ui.net.loading) return;
    const x0 = readMeta().xian;
    if (!x0) return;
    ui.net.loading = true;
    try {
      const s = await api('PUT', '/v1/xian', { xian: xianSnapshot(x0) }, { name: x0.name });
      withXian((x) => applyCourtState(x, s));
      ui.net.error = '';
      try { window.dispatchEvent(new CustomEvent('wendao:horn-poke')); } catch { /* ignore */ }
      const lost = (s.reports || []).find((r) => !r.win);
      if (lost) toast(lost.text);
      else if (s.reports?.length) toast(s.reports[s.reports.length - 1].text, 'gold');
      if (s.clamped) toast('仙身进度超出了从上线到现在能修到的上限，神庭按上限计算');
      ui.net.loading = false;
      await loadPage();
    } catch (e) {
      ui.net.error = e.message || '连不上神庭';
      ui.net.loading = false;
    }
    if (!$('xian-overlay').hidden) render();
  }

  /** 联网时，当前页要的全服数据（各页自己的 load）。 */
  async function loadPage() {
    const page = PAGE_BY_TAB[ui.tab];
    if (!page?.load || !onlineEnabled()) return;
    try {
      await page.load(curSub(page, readMeta().xian), ctx);
      ui.net.error = '';
    } catch (e) {
      ui.net.error = e.message || '连不上神庭';
    }
    if (!$('xian-overlay').hidden) render();
  }

  // ---------- 画 ----------
  function renderCalendar(x) {
    const el = $('xian-calendar');
    if (!el || !x) return;
    const cal = X.xianCalendar(x, now());
    const net = !onlineEnabled() ? '' : isOnline(x) && !ui.net.error
      ? `<span class="xc-net is-on">全服神庭 · 玩家号 ${escapeHtml(String(ctx.myNo(x) || ''))}${x.court?.clamped && Number.isFinite(Number(x.court.serverRealm)) ? ` · 神庭按上线时长核定为${escapeHtml(X.XIAN_REALMS[x.court.serverRealm]?.name || '')}境` : ''}</span>`
      : `<span class="xc-net">${ui.net.loading ? '正在连接神庭…' : '单机（连不上神庭）'}</span>`;
    el.innerHTML = `<div class="xc-main"><span>仙历</span><b>第 ${cal.year.toLocaleString()} 年 · ${cal.month} 月</b></div><div class="xc-sub">凡界已过 ${X.mortalYearsText(cal.mortalYears)}${net}</div>`;
  }

  /** 这一页当前的小页签（没选过就用第一个）。 */
  function curSub(page, x) {
    const items = page.subs ? page.subs(x, ctx) : null;
    if (!items?.length) return null;
    const cur = ui.sub[page.tab];
    return items.some((it) => it[0] === cur) ? cur : items[0][0];
  }

  function render() {
    const meta = readMeta();
    const x = meta.xian;
    if (!x) return;
    X.normalizeXian(x);
    renderCalendar(x);
    const t = now();
    // 页签上的红点：这一页有能领、能做的事
    document.querySelectorAll('#xian-tabs [data-xtab]').forEach((b) => {
      const page = PAGE_BY_TAB[b.dataset.xtab];
      b.classList.toggle('is-on', b.dataset.xtab === ui.tab);
      let dot = false;
      try { dot = Boolean(page?.dot?.(x, t, ctx)); } catch { dot = false; }
      b.classList.toggle('has-dot', dot);
    });
    const box = $('xian-body');
    // 斗法战报单独弹出来逐手回放（挂在页面最上层，面板重画不打断）
    if (ui.fight) { fightView.show(ui.fight); ui.fight = null; }
    const page = PAGE_BY_TAB[ui.tab] || bodyPage;
    const sub = curSub(page, x);
    const items = page.subs ? page.subs(x, ctx) : null;
    let html = '';
    try {
      html = page.view(sub, x, meta, ctx);
    } catch (e) {
      breadcrumb(`仙界画面出错：${ui.tab}/${sub} ${e?.message || e}`);
      html = `<p class="xian-empty">这一页暂时画不出来（${escapeHtml(e?.message || String(e))}）。换一页再回来试试；问题已经自动报给作者。</p>`;
      setTimeout(() => { throw e; }, 0);
    }
    box.innerHTML = (items && items.length > 1 ? subtabs(page.tab, items, sub) : '') + html;
  }

  // ---------- 点 ----------
  function findAct(kind) {
    for (const p of PAGES) {
      if (p.acts?.[kind]) return { page: p, fn: p.acts[kind], async: false };
      if (p.asyncActs?.[kind]) return { page: p, fn: p.asyncActs[kind], async: true };
    }
    return null;
  }

  async function act(kind, arg) {
    const t = now();
    breadcrumb(`仙界：${kind}${arg ? ` ${arg}` : ''}`);
    const found = findAct(kind);
    if (!found) return;
    const { page, fn } = found;
    // 只改界面的小动作（选中、展开）：不读写存档
    if (page.uiActs?.includes(kind)) { fn(null, arg, t, ctx); sfx?.play?.('click'); render(); return; }
    let res;
    if (found.async) {
      if (ui.busy) return;
      ui.busy = true;
      render();
      try { res = await fn(arg, ctx); } catch (e) { res = { ok: false, reason: e?.message || '没办成' }; }
      ui.busy = false;
    } else {
      res = withXian((x) => fn(x, arg, t, ctx));
    }
    if (!res) { render(); return; }
    if (res.ok === false) { toast(res.reason || '现在做不了'); render(); return; }
    const x = readMeta().xian;
    try {
      if (page.after) page.after(kind, res, x, ctx, arg);
      else if (res.text) toast(res.text, 'gold');
    } catch (e) {
      breadcrumb(`仙界提示出错：${kind} ${e?.message || e}`);
    }
    if (res.win === true) sfx?.play?.('chime');
    render();
    refreshEntry();
    // 破境、法则精进后马上同步：全服小喇叭能立刻喊出来
    if (isOnline(x) && (kind.endsWith('.break') || res.layers || res.lawUps?.length)) syncOnline();
  }

  /** 切到别的页（和小页签）。 */
  function goto(tab, sub = '') {
    if (!PAGE_BY_TAB[tab]) return;
    ui.tab = tab;
    if (sub) ui.sub[tab] = sub;
    ui.fight = null;
    sfx?.play?.('click');
    if (isOnline(readMeta().xian)) loadPage();
    render();
    $('xian-body').scrollTop = 0;
  }

  function wire() {
    $('btn-xian')?.addEventListener('click', () => { sfx?.play?.('click'); open(); });
    $('menu-xian')?.addEventListener('click', () => { $('menu-overlay').hidden = true; open(); });
    $('xian-tabs')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-xtab]');
      if (!b) return;
      ui.tab = b.dataset.xtab;
      if (isOnline(readMeta().xian)) loadPage();
      ui.fight = null;
      sfx?.play?.('click');
      render();
      $('xian-body').scrollTop = 0;
    });
    $('xian-body')?.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.act) { act(b.dataset.act, b.dataset.arg); return; }
      if (b.dataset.goto) { goto(...b.dataset.goto.split(':')); return; }
      if (b.dataset.sub) {
        const [tab, sub] = b.dataset.sub.split(':');
        ui.sub[tab] = sub;
        sfx?.play?.('click');
        if (isOnline(readMeta().xian)) loadPage();
        render();
        $('xian-body').scrollTop = 0;
      }
    });
    $('ascend-body')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ascend]');
      if (!b) return;
      $('ascend-overlay').hidden = true;
      if (b.dataset.ascend === 'go') open('body');
      refreshEntry();
    });
  }

  return { ensure, open, render, refreshEntry, wire, isOpen: () => !$('xian-overlay').hidden };
}
