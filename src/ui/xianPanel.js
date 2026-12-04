/**
 * v10 仙界篇界面：证道飞升过场 + 仙界面板（仙身 / 神庭 / 试炼 / 法则 / 榜单）。
 * 规则都在 engine/xian.js；这里只负责画和点。存档读写走 main.js 传进来的 readMeta / commitMeta。
 */
import * as X from '../engine/xian.js';
import * as K from '../engine/xianCraft.js';
import { danHtml, gearHtml, mijingHtml } from './xianCraftUi.js';
import { RES } from '../data/xianCraft.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import { onlineEnabled, onlineState, api, apiPublic, xianSnapshot, applyCourtState } from '../engine/online.js';
import { breadcrumb } from '../engine/report.js';

export function createXianPanel({ $, readMeta, commitMeta, toast, sfx, escapeHtml, getRunState, getAutoChar, now = () => Date.now() }) {
  const ui = { tab: 'body', sub: { board: 'board', craft: 'dan', trial: 'trial' }, gsel: null, mjLast: null, mjNote: null, fight: null, timer: null, net: { targets: null, court: null, boards: null, loading: false, error: '' } };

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
        <div><span>带入法则</span><b>${escapeHtml(fullNames)}</b></div>
      </div>
      <p class="ascend-note">仙界没有闭关。修行只能靠现实时间一天天攒，再加上神庭的官职、差事和试炼；往上还有十境，最快也要一年左右。凡界还能接着轮回，只是凡界千年，在仙界不过一年。</p>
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

  function open(tab = null) {
    const meta = readMeta();
    if (!meta.xian) { toast('修成大罗才能飞升仙界'); return; }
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
      if (ui.tab === 'body' || ui.tab === 'craft') render();
    }, 60000);
  }

  // ---------- 联网（v10.1） ----------
  const isOnline = (x) => Boolean(onlineEnabled() && x?.court?.online);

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
      await loadTabData();
    } catch (e) {
      ui.net.error = e.message || '连不上神庭';
      ui.net.loading = false;
    }
    if (!$('xian-overlay').hidden) render();
  }

  async function loadTabData() {
    if (!onlineEnabled()) return;
    try {
      if (ui.tab === 'court') ui.net.targets = await api('GET', '/v1/xian/targets');
      if (ui.tab === 'board' && ui.sub.board === 'hist') {
        const history = await apiPublic('/v1/xian/history?limit=30');
        ui.net.history = history.list || [];
      }
      if (ui.tab === 'board' && ui.sub.board !== 'hist') {
        const [realm, law, court] = await Promise.all([apiPublic('/v1/xian/board?type=realm&limit=20'), apiPublic('/v1/xian/board?type=law&limit=10'), apiPublic('/v1/xian/court')]);
        ui.net.boards = { realm, law, court };
      }
      ui.net.error = '';
    } catch (e) {
      ui.net.error = e.message || '连不上神庭';
    }
    if (!$('xian-overlay').hidden) render();
  }

  async function challengeOnline(seat) {
    try {
      const r = await api('POST', '/v1/xian/challenge', { seat });
      withXian((x) => applyCourtState(x, r.state));
      const x = readMeta().xian;
      const foe = r.foe.kind === 'player' ? `${r.foe.name}（玩家号 ${r.foe.no}）` : r.foe.name;
      ui.fight = {
        title: `挑战 · ${r.rank}第 ${r.seat} 席`, me: x.name, foe: r.foe.name, win: r.win, log: r.log,
        result: r.win ? `你坐上了${r.rank}第 ${r.seat} 席，${foe}降到你原来的位置。上任后有 6 小时保护，全服都看得到。` : '没打过，境界不掉，歇半个时辰再来。',
      };
      if (r.win) sfx?.play?.('chime');
      ui.net.targets = await api('GET', '/v1/xian/targets').catch(() => ui.net.targets);
    } catch (e) {
      toast(e.message || '挑战没发出去');
    }
    render();
    refreshEntry();
    $('xian-body').scrollTop = 0;
  }

  // ---------- 画 ----------
  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString();
  const chanceWord = (p) => (p >= 0.75 ? '稳胜' : p >= 0.55 ? '占优' : p >= 0.4 ? '五五开' : p >= 0.2 ? '吃力' : '难敌');
  const chanceCls = (p) => (p >= 0.55 ? 'is-good' : p >= 0.4 ? 'is-even' : 'is-bad');

  function renderCalendar(x) {
    const el = $('xian-calendar');
    if (!el || !x) return;
    const cal = X.xianCalendar(x, now());
    const net = !onlineEnabled() ? '' : isOnline(x) && !ui.net.error
      ? `<span class="xc-net is-on">全服神庭 · 玩家号 ${escapeHtml(String(x.court.playerNo || onlineState.player?.no || ''))}</span>`
      : `<span class="xc-net">${ui.net.loading ? '正在连接神庭…' : '单机（连不上神庭）'}</span>`;
    el.innerHTML = `<div class="xc-main"><span>仙历</span><b>第 ${cal.year.toLocaleString()} 年 · ${cal.month} 月</b></div><div class="xc-sub">凡界已过 ${X.mortalYearsText(cal.mortalYears)}${net}</div>`;
  }

  function render() {
    const meta = readMeta();
    const x = meta.xian;
    if (!x) return;
    X.normalizeXian(x);
    renderCalendar(x);
    document.querySelectorAll('#xian-tabs [data-xtab]').forEach((b) => b.classList.toggle('is-on', b.dataset.xtab === ui.tab));
    const box = $('xian-body');
    const fight = ui.fight ? fightHtml(ui.fight) : '';
    const views = { body: bodyHtml, craft: craftTabHtml, court: courtHtml, trial: trialTabHtml, law: lawHtml, board: boardTabHtml };
    box.innerHTML = fight + (views[ui.tab] || bodyHtml)(x, meta);
  }

  function bar(cur, max, cls = '') {
    const pct = max > 0 ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
    return `<div class="xian-bar ${cls}"><i style="width:${pct.toFixed(1)}%"></i></div>`;
  }

  function bodyHtml(x) {
    const t = now();
    const r = X.XIAN_REALMS[x.realm];
    const need = X.layerNeed(x);
    const layers = X.XIAN_LAYERS.map((n, i) => `<div class="xian-layer${i < x.layer ? ' is-done' : ''}${i === x.layer ? ' is-now' : ''}"><span>${n}</span></div>`).join('');
    const pend = X.tianshiPending(x, t);
    const pendH = Math.floor(pend);
    const speed = X.rankInfo(x).speed;
    const pips = Array.from({ length: X.TIANSHI_MAX_HOURS }, (_, i) => `<i class="${i < pendH ? 'is-on' : ''}"></i>`).join('');
    const g = X.gateStatus(x);
    const gateRows = g.top
      ? '<p>你已站在仙道顶点。剩下的，是坐上神庭之主，把法则修到合道。</p>'
      : `<ul class="xian-gate">${g.items.map((it) => `<li class="${it.ok ? 'is-ok' : ''}"><span>${it.ok ? '✓' : '·'}</span>${escapeHtml(it.text)}<em>${escapeHtml(it.have)}</em></li>`).join('')}</ul>`;
    const full = x.layer === 3;
    const canBreak = X.canBreak(x);
    const next = X.XIAN_REALMS[x.realm + 1];
    const d = X.dayState(x, t);
    const office = X.OFFICE_BY_ID[x.office];
    const ch = isOnline(x) && x.court.serverToday ? { used: x.court.serverToday.used, max: x.court.serverToday.max, left: x.court.serverToday.max - x.court.serverToday.used } : X.challengeStatus(x, t);
    return `
      <div class="shop-card xian-card xian-hero">
        <div class="xian-hero-top">
          <div class="xian-portrait" aria-hidden="true"><span>${escapeHtml((x.name || '仙')[0])}</span></div>
          <div class="xian-hero-main">
            <div class="xian-name">${escapeHtml(x.name)}</div>
            <div class="xian-realm">${r.name}<small>${X.XIAN_LAYERS[x.layer]}</small></div>
            <div class="xian-sub">${X.rankInfo(x).name}${office ? ` · ${office.name}` : ''} · 战力 ${fmt(X.playerPower(x))}</div>
          </div>
        </div>
        <div class="xian-layers">${layers}</div>
        <div class="xian-dx"><span>道行</span><b>${fmt(Math.min(x.dx, need))} / ${fmt(need)}</b></div>
        ${bar(x.dx, need, full && x.dx >= need ? 'is-full' : '')}
        <p>${escapeHtml(r.desc)}</p>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>天时</b><span class="shop-tag">${pendH} / ${X.TIANSHI_MAX_HOURS} 时辰</span></div>
        <p>仙界不闭关。现实每过一小时攒一个时辰，离线也算，最多攒一天，要上线来领。官职越高，一个时辰得的道行越多（现在 ×${speed}）。</p>
        <div class="xian-pips">${pips}</div>
        <div class="shop-foot">
          <span class="shop-mile">${pendH >= X.TIANSHI_MAX_HOURS ? '已攒满，再不领就白白流走' : `再过 ${Math.max(1, Math.ceil((1 - (pend % 1)) * 60))} 分钟多一个时辰`}</span>
          <button type="button" class="btn btn-primary btn-sm" data-x="tianshi" ${pendH < 1 ? 'disabled' : ''}>${pendH < 1 ? '不满一个时辰' : `领取 · 道行 +${fmt(pendH * X.FEN * speed)}`}</button>
        </div>
      </div>
      <div class="shop-card xian-card${full ? ' is-open' : ''}">
        <div class="shop-card-top"><b>${next ? `破入${next.name}` : '仙道顶点'}</b><span class="shop-tag">${full ? (x.dx >= need ? '道行已足' : '圆满 · 攒道行') : `先修到${r.name}圆满`}</span></div>
        ${gateRows}
        ${next ? `<div class="shop-foot"><span class="shop-mile">${g.ok ? '条件都齐了' : `还差 ${g.missing.length} 项`}</span><button type="button" class="btn btn-primary btn-sm" data-x="break" ${canBreak && g.ok ? '' : 'disabled'}>破境</button></div>` : ''}
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>今日</b><span class="shop-tag">${escapeHtml(d.date || '')}</span></div>
        <div class="xian-today">
          <div class="${d.salary ? 'is-done' : ''}"><span>俸禄</span><b>${d.salary ? '已领' : '可领'}</b></div>
          <div class="${(d.chores || 0) >= X.CHORES_PER_DAY ? 'is-done' : ''}"><span>差事</span><b>${d.chores || 0}/${X.CHORES_PER_DAY}</b></div>
          <div class="${(d.trials || 0) >= X.TRIALS_PER_DAY ? 'is-done' : ''}"><span>试炼</span><b>${d.trials || 0}/${X.TRIALS_PER_DAY}</b></div>
          <div class="${ch.left <= 0 ? 'is-done' : ''}"><span>挑战</span><b>${ch.used}/${ch.max}</b></div>
          <div class="${d.checkin ? 'is-done' : ''}"><span>机缘</span><b>${d.checkin ? '已得' : '去签到'}</b></div>
          <div class="${(d.lives || 0) >= X.LIVES_PER_DAY ? 'is-done' : ''}"><span>余泽</span><b>${d.lives || 0}/${X.LIVES_PER_DAY}</b></div>
        </div>
        ${x.pills > 0 ? `<div class="shop-foot"><span class="shop-mile">九转仙丹 ×${x.pills}</span><button type="button" class="btn btn-primary-outline btn-sm" data-x="pill">服一枚 · 道行 +${5 * X.FEN}</button></div>` : ''}
      </div>`;
  }

  function courtHtml(x) {
    const t = now();
    const info = X.rankInfo(x);
    const rk = X.rankOf(x);
    const seat = x.court.mine ? Number(x.court.mine.split(':')[1]) + 1 : null;
    const prot = Math.max(0, x.court.protectUntil - t);
    const d = X.dayState(x, t);
    const offices = X.OFFICES.map((o) => `<button type="button" class="xian-office${x.office === o.id ? ' is-on' : ''}" data-office="${o.id}"><b>${o.name}</b><span>${escapeHtml(o.desc)}</span></button>`).join('');
    const online = isOnline(x);
    const ch = online
      ? (() => { const td = x.court.serverToday || { used: 0, max: 3 }; return { used: td.used, max: td.max, left: Math.max(0, td.max - td.used), cooldown: Math.max(0, (x.court.cooldownUntil || 0) - t) }; })()
      : X.challengeStatus(x, t);
    const tg = online
      ? (ui.net.targets
        ? { rank: ui.net.targets.rank, reason: ui.net.targets.reason, list: ui.net.targets.list.map((it) => ({ key: it.seat, seat: it.seatNo, chance: it.chance, protected: it.protected, player: it.kind === 'player' ? it.no : null, npc: { name: it.name, realmText: it.realmText, power: it.power } })) }
        : { rank: null, list: [], reason: ui.net.error || '正在连接神庭…' })
      : X.challengeTargets(x, t);
    const rows = tg.list.map((it) => `
      <div class="xian-foe">
        <div class="xian-foe-seat">${RANK_SEAT(tg.rank, it.seat)}</div>
        <div class="xian-foe-main"><b>${escapeHtml(it.npc.name)}${it.player ? '<i class="xian-real">真人</i>' : ''}</b><span>${it.player ? `玩家号 ${it.player} · ` : ''}${escapeHtml(it.npc.realmText)} · 战力 ${fmt(it.npc.power)}</span></div>
        <em class="${chanceCls(it.chance)}">${it.protected ? '保护中' : chanceWord(it.chance)}</em>
        <button type="button" class="btn btn-primary-outline btn-sm" data-challenge="${it.key}" ${ch.left <= 0 || ch.cooldown > 0 || it.protected ? 'disabled' : ''}>挑战</button>
      </div>`).join('');
    const reports = (x.court.reports || []).slice(-4).reverse().map((r) => `<li class="${r.win ? 'is-ok' : 'is-bad'}">${escapeHtml(r.text)}</li>`).join('');
    const choresLeft = X.CHORES_PER_DAY - (d.chores || 0);
    return `
      <div class="shop-card xian-card xian-rankcard">
        <div class="xian-rank-badge"><span>${X.RANK_NUM[rk]}品</span></div>
        <div class="xian-rank-main">
          <b>${info.name}${seat ? ` · 第 ${seat} 席` : ''}</b>
          <span>天时 ×${info.speed} · 俸禄每日 ${fmt(X.salaryAmount(x))} 道行${prot > 0 ? ` · 上任保护还剩 ${Math.ceil(prot / 3600000)} 小时` : ''}</span>
        </div>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>俸禄与差事</b><span class="shop-tag">差事 ${d.chores || 0}/${X.CHORES_PER_DAY}</span></div>
        <p>${x.office ? `你在${X.OFFICE_BY_ID[x.office].name}当差。` : '先选一个司任职，不同的司管不同的东西。'}每天领一次俸禄，做三趟差事。</p>
        <div class="shop-foot">
          <button type="button" class="btn btn-primary-outline btn-sm" data-x="salary" ${d.salary ? 'disabled' : ''}>${d.salary ? '俸禄已领' : `领俸禄 +${fmt(X.salaryAmount(x))}`}</button>
          <button type="button" class="btn btn-primary btn-sm" data-x="chore" ${choresLeft <= 0 ? 'disabled' : ''}>${choresLeft <= 0 ? '差事做完了' : `当差 · ${escapeHtml(X.choreText(x, (d.chores || 0) + (x.stats.chores || 0)))}`}</button>
        </div>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>八司</b><span class="shop-tag">每天可调一次</span></div>
        <div class="xian-offices">${offices}</div>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>挑战${tg.rank ? ` · ${X.COURT_RANKS[tg.rank].name}` : ''}</b><span class="shop-tag">今日 ${ch.used}/${ch.max}${ch.cooldown > 0 ? ` · 冷却 ${Math.ceil(ch.cooldown / 60000)} 分` : ''}</span></div>
        <p>只能挑战高你一品的在任者，打的是对方的仙身快照。赢了两人换位置；输了不掉境界，只用掉一次机会，要歇半个时辰。</p>
        ${rows || `<p class="xian-empty">${escapeHtml(tg.reason || '眼下没有可挑战的位置')}</p>`}
      </div>
      ${reports ? `<div class="shop-card xian-card"><div class="shop-card-top"><b>守位战报</b><span class="shop-tag">别人随时会来挑战</span></div><ul class="xian-reports">${reports}</ul></div>` : ''}`;
  }

  function RANK_SEAT(rk, seat) { return `<span>${X.RANK_NUM[rk]}品</span><b>${seat}</b>`; }

  function trialHtml(x) {
    const t = now();
    const d = X.dayState(x, t);
    const used = d.trials || 0;
    const cells = Array.from({ length: X.TRIALS_PER_DAY }, (_, i) => `<div class="xian-tcell${i < used ? ' is-done' : ''}${i === used ? ' is-now' : ''}"><span>第${i + 1}场</span><b>${i < used ? '已战' : i === used ? '待战' : ''}</b></div>`).join('');
    const foe = used < X.TRIALS_PER_DAY ? X.trialFoe(x, t, used) : null;
    const p = X.playerPower(x, 'trial');
    const rt = X.realmTrialInfo(x);
    const rtUsed = d.rtrials || 0;
    return `
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>仙道试炼</b><span class="shop-tag">今日 ${used}/${X.TRIALS_PER_DAY}</span></div>
        <p>每天三场，对手随你的战力变化。赢了得道行和法则领悟，输了也有一点。</p>
        <div class="xian-tcells">${cells}</div>
        ${foe ? `<div class="xian-foe"><div class="xian-foe-seat"><span>今日</span><b>${used + 1}</b></div><div class="xian-foe-main"><b>${escapeHtml(foe.name)}</b><span>战力 ${fmt(foe.power)}</span></div><em class="${chanceCls(X.winChance(p, foe.power))}">${chanceWord(X.winChance(p, foe.power))}</em><button type="button" class="btn btn-primary btn-sm" data-x="trial">迎战</button></div>` : '<p class="xian-empty">今天的试炼打完了，明天再来。</p>'}
      </div>
      ${rt ? `
      <div class="shop-card xian-card${rt.open ? ' is-open' : ' is-locked'}">
        <div class="shop-card-top"><b>${rt.name}</b><span class="shop-tag">${rt.open ? `今日 ${rtUsed}/${X.REALM_TRIALS_PER_DAY}` : `修到${X.XIAN_REALMS[x.realm].name}圆满开放`}</span></div>
        <p>破境前的一关。对手是${escapeHtml(rt.foe)}，比同境圆满的你强一截；赢一次就算过。</p>
        <div class="xian-foe"><div class="xian-foe-seat"><span>破境</span><b>关</b></div><div class="xian-foe-main"><b>${escapeHtml(rt.foe)}</b><span>战力 ${fmt(rt.power)}</span></div><em class="${chanceCls(X.winChance(p, rt.power))}">${chanceWord(X.winChance(p, rt.power))}</em><button type="button" class="btn btn-primary btn-sm" data-x="rtrial" ${rt.open && rtUsed < X.REALM_TRIALS_PER_DAY ? '' : 'disabled'}>挑战</button></div>
      </div>` : ''}`;
  }

  function lawHtml(x) {
    const rows = LAWS.map((l) => {
      const lv = x.laws[l.id] || 0;
      const need = X.lawNeed(lv);
      const exp = x.lawExp[l.id] || 0;
      const main = x.mainLaw === l.id;
      const cls = lv >= X.LAW_HE ? 'is-he' : lv >= X.LAW_RU ? 'is-ru' : lv >= X.LAW_FULL ? 'is-full' : '';
      return `<button type="button" class="xian-law ${cls}${main ? ' is-main' : ''}" data-law="${l.id}" ${lv >= X.LAW_HE ? 'disabled' : ''}>
        <span class="xl-el">${escapeHtml(l.element)}</span>
        <span class="xl-main"><b>${escapeHtml(l.name)}</b><em>${X.XIAN_LAW_STAGES[lv]}${main ? ' · 主修' : ''}</em>${lv < X.LAW_HE ? bar(exp, need) : ''}</span>
        <span class="xl-num">${lv >= X.LAW_HE ? '合道' : `${fmt(exp)}/${fmt(need)}`}</span>
      </button>`;
    }).join('');
    return `
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>十道法则</b><span class="shop-tag">圆满 ${X.fullLawCount(x)} · 入道 ${X.ruLawCount(x)} · 合道 ${X.heLawCount(x)}</span></div>
        <p>仙界的法则在圆满之上还有「入道」「合道」两段。天时、差事、试炼得的领悟都进主修那一道；点一道法则改主修。每道法则的进境都会加战力。</p>
        <div class="xian-laws">${rows}</div>
      </div>`;
  }

  /** 联网时的全服榜：真人境界榜、法则榜，神庭官位表（真人 + 众仙）。 */
  function onlineBoardHtml(x, meta, b) {
    const myNo = x.court.playerNo || onlineState.player?.no;
    const rows = (b.realm.list || []).map((r) => `<li class="${r.no === myNo ? 'is-me' : ''}"><span>${r.pos}</span><b>${escapeHtml(r.name)}<small>${r.no} · ${escapeHtml(r.post)}</small></b><em>${escapeHtml(r.realmText)}</em></li>`).join('');
    const mine = b.realm.mine && b.realm.mine.pos > (b.realm.list || []).length ? `<li class="is-me"><span>${b.realm.mine.pos}</span><b>${escapeHtml(x.name)}</b><em>${escapeHtml(X.realmName(x))}</em></li>` : '';
    const court = (b.court.court || []).filter((g) => g.rank <= 5 || g.players > 0).map((g) => `<div class="xian-court-row"><span>${escapeHtml(g.name)}${g.players ? `<small>真人 ${g.players}</small>` : ''}</span><b>${g.list.slice(0, 8).map((p) => `<i class="${p.kind === 'player' ? (p.no === myNo ? 'is-me' : 'is-real') : ''}">${escapeHtml(p.name)}</i>`).join('')}</b></div>`).join('');
    const laws = (b.law.list || []).map((r) => `<li class="${r.no === myNo ? 'is-me' : ''}"><span>${r.pos}</span><b>${escapeHtml(r.name)}</b><em>法则 ${r.lawPts} 重</em></li>`).join('');
    const best = meta.bestLifeScore?.total;
    return `
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>全服境界榜</b><span class="shop-tag">${b.realm.total || 0} 位仙身${b.realm.mine ? ` · 你第 ${b.realm.mine.pos}` : ''}</span></div>
        <ol class="xian-board">${rows || '<li><span>·</span><b>还没有人上榜</b><em></em></li>'}${mine}</ol>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>神庭榜</b><span class="shop-tag">全服共享官位</span></div>
        <div class="xian-court">${court}</div>
        <p>绿色是真人道友；其余位置由仙界众仙坐镇，等着你们去夺。</p>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>全服法则榜</b><span class="shop-tag">十道法则总进境</span></div>
        <ol class="xian-board">${laws || '<li><span>·</span><b>还没有人上榜</b><em></em></li>'}</ol>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>一世榜</b><span class="shop-tag">轮回篇最高评定</span></div>
        <p>${best ? `历世最高一世评定 <b class="xian-hl">${best}</b> 分。` : '还没有走完的一世。'}</p>
      </div>`;
  }

  function boardHtml(x, meta) {
    if (isOnline(x) && ui.net.boards) return onlineBoardHtml(x, meta, ui.net.boards);
    const rb = X.realmBoard(x, 10);
    const realmRows = rb.rows.map((r, i) => `<li class="${r.me ? 'is-me' : ''}"><span>${i + 1}</span><b>${escapeHtml(r.name)}</b><em>${escapeHtml(r.realmText)}</em></li>`).join('');
    const court = X.courtBoard(x).slice(0, 4).map((g) => `<div class="xian-court-row"><span>${escapeHtml(g.name)}</span><b>${g.list.map((p) => `<i class="${p.me ? 'is-me' : ''}">${escapeHtml(p.name)}</i>`).join('')}</b></div>`).join('');
    const laws = LAWS.map((l) => ({ l, lv: x.laws[l.id] || 0, exp: x.lawExp[l.id] || 0 })).sort((a, b) => b.lv - a.lv || b.exp - a.exp).slice(0, 5)
      .map((o) => `<li><span>${escapeHtml(o.l.element)}</span><b>${escapeHtml(o.l.name)}</b><em>${X.XIAN_LAW_STAGES[o.lv]}</em></li>`).join('');
    const best = meta.bestLifeScore?.total;
    return `
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>境界榜</b><span class="shop-tag">你排第 ${rb.myPos}</span></div>
        <ol class="xian-board">${realmRows}${rb.myPos > 10 ? `<li class="is-me"><span>${rb.myPos}</span><b>${escapeHtml(x.name)}</b><em>${escapeHtml(X.realmName(x))}</em></li>` : ''}</ol>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>神庭榜</b><span class="shop-tag">现任官位</span></div>
        <div class="xian-court">${court}</div>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>法则榜</b><span class="shop-tag">你的前五道</span></div>
        <ol class="xian-board">${laws}</ol>
      </div>
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>一世榜</b><span class="shop-tag">轮回篇最高评定</span></div>
        <p>${best ? `历世最高一世评定 <b class="xian-hl">${best}</b> 分。` : '还没有走完的一世。'}</p>
      </div>
      <p class="xian-foot-note">${onlineEnabled() ? (ui.net.error ? `连不上神庭：${escapeHtml(ui.net.error)}，先看本机的榜` : '正在取全服榜单…') : '眼下神庭由仙界众仙坐镇；联网之后，这些位置和榜单换成全服真人。'}</p>`;
  }

  /** 试炼页：仙道试炼 / 九重秘境 两个小页签。 */
  function trialTabHtml(x) {
    const sub = ui.sub.trial === 'mj' ? 'mj' : 'trial';
    const t = now();
    const mj = K.mijingStatus(x, t);
    const nav = `<div class="xian-subtabs"><button type="button" data-sub="trial:trial" class="${sub === 'trial' ? 'is-on' : ''}">仙道试炼</button><button type="button" data-sub="trial:mj" class="${sub === 'mj' ? 'is-on' : ''}">九重秘境${mj.run || mj.left > 0 ? '<i class="xian-dot"></i>' : ''}</button></div>`;
    return nav + (sub === 'mj' ? mijingHtml(x, t, escapeHtml, ui.mjLast, ui.mjNote) : trialHtml(x));
  }
  const resText = (g) => Object.entries(g || {}).filter(([, v]) => v > 0).map(([k, v]) => `${RES[k]?.name || k} ${v}`).join('，');

  /** 丹器页：丹房 / 器阁 两个小页签。 */
  function craftTabHtml(x) {
    const sub = ui.sub.craft === 'gear' ? 'gear' : 'dan';
    const t = now();
    const ready = (kind) => K.jobsOf(x, kind).some((j) => t >= j.end);
    const nav = `<div class="xian-subtabs"><button type="button" data-sub="craft:dan" class="${sub === 'dan' ? 'is-on' : ''}">太上丹房${ready('pill') ? '<i class="xian-dot"></i>' : ''}</button><button type="button" data-sub="craft:gear" class="${sub === 'gear' ? 'is-on' : ''}">天工器阁${ready('gear') ? '<i class="xian-dot"></i>' : ''}</button></div>`;
    return nav + (sub === 'gear' ? gearHtml(x, t, escapeHtml, ui.gsel) : danHtml(x, t, escapeHtml));
  }

  /** 天榜页：全服榜单 / 仙史 两个小页签。 */
  function boardTabHtml(x, meta) {
    const sub = ui.sub.board === 'hist' ? 'hist' : 'board';
    const nav = `<div class="xian-subtabs"><button type="button" data-sub="board:board" class="${sub === 'board' ? 'is-on' : ''}">全服榜单</button><button type="button" data-sub="board:hist" class="${sub === 'hist' ? 'is-on' : ''}">仙史</button></div>`;
    return nav + (sub === 'hist' ? histHtml(x) : boardHtml(x, meta));
  }

  /** 仙史页：全服编年史（谁第一个破某境、谁夺了高位）。有人突破的当下由顶上的小喇叭全服通告。 */
  function histHtml(x) {
    const online = isOnline(x);
    const annals = online && ui.net.history
      ? (ui.net.history.length ? ui.net.history.map((h) => `<li class="${h.kind === 'first' ? 'is-first' : ''}"><span>第 ${h.year} 年</span>${escapeHtml(h.text)}</li>`).join('') : '<li><span>·</span>仙史尚是空白，第一个破境、第一个坐上高位的道友会被写进这里。</li>')
      : `<li><span>·</span>${onlineEnabled() ? (ui.net.error ? `连不上神庭：${escapeHtml(ui.net.error)}` : '正在取仙史……') : '联网之后，全服第一个破境、高品官位易主都会写进仙史。'}</li>`;
    return `
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>仙史</b><span class="shop-tag">${X.tianliText(now())}</span></div>
        <ol class="xian-annals">${annals}</ol>
      </div>`;
  }

  function fightHtml(f) {
    const rounds = f.log.map((r, i) => `<li><span>第${i + 1}合</span>${escapeHtml(r.text)}<div class="xf-hp">${bar(r.a, 100, 'is-me')}${bar(r.b, 100, 'is-foe')}</div></li>`).join('');
    return `
      <div class="shop-card xian-card xian-fight ${f.win ? 'is-win' : 'is-lose'}">
        <div class="shop-card-top"><b>${escapeHtml(f.title)}</b><span class="shop-tag">${f.win ? '胜' : '负'}</span></div>
        <div class="xf-names"><span>${escapeHtml(f.me)}</span><em>对</em><span>${escapeHtml(f.foe)}</span></div>
        <ol class="xf-rounds">${rounds}</ol>
        <p class="xf-result">${escapeHtml(f.result)}</p>
        <div class="shop-foot"><span></span><button type="button" class="btn btn-ghost btn-sm" data-x="closefight">收起</button></div>
      </div>`;
  }

  // ---------- 点 ----------
  function gainText(r) {
    const parts = [];
    if (r.dx) parts.push(`道行 +${fmt(r.dx)}`);
    if (r.law) parts.push(`法则领悟 +${fmt(r.law)}`);
    if (r.layers) parts.push(`境界上涨 ${r.layers} 层`);
    if (r.lawUps?.length) parts.push(r.lawUps.join('，'));
    return parts.join('，');
  }

  function act(kind, arg) {
    const t = now();
    breadcrumb(`仙界：${kind}${arg ? ` ${arg}` : ''}`);
    if (kind === 'challenge' && isOnline(readMeta().xian)) { challengeOnline(arg); return; }
    if (kind === 'closefight') { ui.fight = null; render(); return; }
    if (kind === 'gsel') { ui.gsel = ui.gsel === arg ? null : arg; sfx?.play?.('click'); render(); return; }
    const res = withXian((x) => {
      switch (kind) {
        case 'tianshi': return X.claimTianshi(x, t);
        case 'break': return X.breakthrough(x, t);
        case 'pill': return X.takePill(x, t);
        case 'salary': return X.claimSalary(x, t);
        case 'chore': return X.doChore(x, t);
        case 'trial': return X.dailyTrial(x, t);
        case 'rtrial': return X.realmTrial(x, t);
        case 'office': return X.setOffice(x, arg, t);
        case 'law': return X.setMainLaw(x, arg);
        case 'challenge': return X.challenge(x, arg, t);
        case 'pstart': return K.startPill(x, arg, t);
        case 'collect': return K.collectJob(x, arg, t);
        case 'puse': return K.usePill(x, arg, t);
        case 'fstart': { const [sl, g] = String(arg).split(':'); return K.startForge(x, sl, Number(g), t); }
        case 'refine': return K.refineGear(x, arg, t);
        case 'recast': return K.recastGear(x, arg, t);
        case 'mjstart': return K.mijingStart(x, t);
        case 'mjpick': return K.mijingChoose(x, arg, t);
        default: return null;
      }
    });
    if (!res) return;
    if (!res.ok) { toast(res.reason); return; }
    const x = readMeta().xian;
    switch (kind) {
      case 'tianshi': sfx?.play?.('chime'); toast(`领了 ${res.hours} 个时辰的天时：${gainText(res)}`, 'gold'); break;
      case 'break': sfx?.play?.('chime'); toast(`破境成功：${res.from} → ${res.to}`, 'gold'); break;
      case 'pill': toast(`服下九转仙丹：${gainText(res)}`, 'gold'); break;
      case 'salary': toast(`领了${res.rank}的俸禄：${gainText(res)}${res.pill ? '，另得九转仙丹一枚' : ''}`, 'gold'); break;
      case 'chore': toast(`${res.text}：${gainText(res)}`, 'gold'); break;
      case 'office': toast(`调任${X.OFFICE_BY_ID[arg].name}`, 'gold'); break;
      case 'law': toast(`主修改为${LAW_BY_ID[arg].name}`); break;
      case 'pstart': sfx?.play?.('click'); toast(`${res.name}入炉，${Math.round((res.job.end - res.job.start) / 60000)} 分钟后出炉`); break;
      case 'collect':
        if (res.success === false) toast(res.refund != null && res.refundName ? `${res.slot}没锻成，退回${res.refundName} ${res.refund}` : `炸炉了，${res.name}没成。退回星砂 ${res.refund}，下次成丹率 +10%`);
        else if (res.slot) { sfx?.play?.('chime'); toast(res.kept ? `${res.slot}锻成：${res.name}` : `锻成${res.name}，不如现在这件，拆了退回${res.refundName} ${res.refund}`, 'gold'); }
        else { sfx?.play?.('chime'); toast(`出炉：${res.grade}${res.name}${res.count > 1 ? ' ×2（丹纹双丹）' : ''}`, 'gold'); }
        break;
      case 'fstart': sfx?.play?.('click'); toast(`${res.name}入炉开锻，${Math.round((res.job.end - res.job.start) / 3600000)} 个时辰后出炉`); break;
      case 'refine': if (res.success) { sfx?.play?.('chime'); toast(`祭炼成功：第 ${res.level} 重`, 'gold'); } else toast('祭炼没成，重数不掉，祝福 +10%'); break;
      case 'recast': if (res.success) { sfx?.play?.('chime'); toast(`重铸成色：${res.quality}`, 'gold'); } else toast(`没洗出更好的，仍是${res.quality}`); break;
      case 'mjstart': ui.mjLast = null; ui.mjNote = null; sfx?.play?.('chime'); toast(`踏入${res.name}`); break;
      case 'mjpick':
        ui.mjNote = null;
        // 岔口上的小斗法直接在秘境里显示结果，秘境之主才弹完整战报
        if (res.fight && !res.done) { ui.mjNote = { win: res.fight.win, foe: res.fight.foe, got: res.got }; if (res.fight.win) sfx?.play?.('chime'); }
        else if (res.fight) {
          ui.fight = { title: `九重秘境 · ${res.fight.foe}`, me: x.name, foe: res.fight.foe, win: res.fight.win, log: res.fight.log, result: res.fight.win ? `赢了。${resText(res.got) ? `得${resText(res.got)}。` : ''}` : `没打过。${resText(res.got) ? `只捡到${resText(res.got)}。` : ''}` };
        } else if (resText(res.got)) toast(`得${resText(res.got)}`, 'gold');
        if (res.done) { ui.mjLast = { total: res.total, win: Boolean(res.fight?.win), left: arg === 'leave' }; if (arg === 'leave') toast('见好就收，出了秘境'); }
        break;
      case 'puse': {
        const parts = [];
        if (res.dx) parts.push(`道行 +${fmt(res.dx)}`);
        if (res.bonus) parts.push(`战力永久 +${(res.bonus * 100).toFixed(2)}%`);
        if (res.law) parts.push(`法则领悟 +${fmt(res.law)}`);
        if (res.lawUps?.length) parts.push(res.lawUps.join('，'));
        if (res.buff) parts.push(`药力 +${Math.round(res.buff * 100)}%`);
        toast(`服下${res.grade}${res.name}：${parts.join('，')}`, 'gold');
        break;
      }
      case 'trial':
        ui.fight = { title: `仙道试炼 · ${res.foe.name}`, me: x.name, foe: res.foe.name, win: res.win, log: res.log, result: `${res.win ? '胜了' : '败了'}，${gainText(res)}` };
        break;
      case 'rtrial':
        ui.fight = { title: res.name, me: x.name, foe: res.foe.name, win: res.win, log: res.log, result: res.win ? `${res.name}已过，可以破境了。` : `没打过，今天还能再试 ${res.left} 次。` };
        break;
      case 'challenge':
        ui.fight = { title: `挑战 · ${res.rank}第 ${res.seat} 席`, me: x.name, foe: res.npc.name, win: res.win, log: res.log, result: res.win ? `你坐上了${res.rank}第 ${res.seat} 席，${res.npc.name}降到你原来的位置。上任后有 6 小时保护。` : '没打过，境界不掉，歇半个时辰再来。' };
        break;
      default: break;
    }
    if (res.win === true) sfx?.play?.('chime');
    render();
    refreshEntry();
    if (ui.fight) $('xian-body').scrollTop = 0;
    // 破境、法则精进后马上同步：全服小喇叭能立刻喊出来
    if (isOnline(x) && (kind === 'break' || res.layers || res.lawUps?.length)) syncOnline();
  }

  function wire() {
    $('btn-xian')?.addEventListener('click', () => { sfx?.play?.('click'); open(); });
    $('menu-xian')?.addEventListener('click', () => { $('menu-overlay').hidden = true; open(); });
    $('xian-tabs')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-xtab]');
      if (!b) return;
      ui.tab = b.dataset.xtab;
      if (isOnline(readMeta().xian)) loadTabData();
      ui.fight = null;
      sfx?.play?.('click');
      render();
      $('xian-body').scrollTop = 0;
    });
    $('xian-body')?.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.x) act(b.dataset.x);
      else if (b.dataset.office) act('office', b.dataset.office);
      else if (b.dataset.law) act('law', b.dataset.law);
      else if (b.dataset.challenge) act('challenge', b.dataset.challenge);
      else if (b.dataset.act) act(b.dataset.act, b.dataset.arg);
      else if (b.dataset.sub) {
        const [tab, sub] = b.dataset.sub.split(':');
        ui.sub[tab] = sub;
        sfx?.play?.('click');
        if (isOnline(readMeta().xian)) loadTabData();
        render();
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
