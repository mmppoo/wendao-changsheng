/**
 * 仙界「仙身」页：境界、天时、破境、今日。
 * 规则在 engine/xian.js。
 */
import * as X from '../engine/xian.js';
import { fmt, bar, card, foot, btn } from './xianKit.js';

function heroHtml(x, ctx) {
  const r = X.XIAN_REALMS[x.realm];
  const need = X.layerNeed(x);
  const layers = X.XIAN_LAYERS.map((n, i) => `<div class="xian-layer${i < x.layer ? ' is-done' : ''}${i === x.layer ? ' is-now' : ''}"><span>${n}</span></div>`).join('');
  const full = x.layer === 3;
  const office = X.OFFICE_BY_ID[x.office];
  return `
    <div class="shop-card xian-card xian-hero">
      <div class="xian-hero-top">
        <div class="xian-portrait" aria-hidden="true"><span>${ctx.escapeHtml((x.name || '仙')[0])}</span></div>
        <div class="xian-hero-main">
          <div class="xian-name">${ctx.escapeHtml(x.name)}</div>
          <div class="xian-realm">${r.name}<small>${X.XIAN_LAYERS[x.layer]}</small></div>
          <div class="xian-sub">${X.rankInfo(x).name}${office ? ` · ${office.name}` : ''} · 战力 ${fmt(X.playerPower(x))}</div>
        </div>
      </div>
      <div class="xian-layers">${layers}</div>
      <div class="xian-dx"><span>道行</span><b>${fmt(Math.min(x.dx, need))} / ${fmt(need)}</b></div>
      ${bar(x.dx, need, full && x.dx >= need ? 'is-full' : '')}
      <p>${ctx.escapeHtml(r.desc)}</p>
    </div>`;
}

function tianshiHtml(x, t) {
  const pend = X.tianshiPending(x, t);
  const pendH = Math.floor(pend);
  const speed = X.rankInfo(x).speed;
  const pips = Array.from({ length: X.TIANSHI_MAX_HOURS }, (_, i) => `<i class="${i < pendH ? 'is-on' : ''}"></i>`).join('');
  return card('天时', `${pendH} / ${X.TIANSHI_MAX_HOURS} 时辰`, `
    <p>仙界不闭关。现实每过一小时攒一个时辰，离线也算，最多攒一天，要上线来领。官职越高，一个时辰得的道行越多（现在 ×${speed}）。</p>
    <div class="xian-pips">${pips}</div>
    ${foot(pendH >= X.TIANSHI_MAX_HOURS ? '已攒满，再不领就白白流走' : `再过 ${Math.max(1, Math.ceil((1 - (pend % 1)) * 60))} 分钟多一个时辰`,
    btn(pendH < 1 ? '不满一个时辰' : `领取 · 道行 +${fmt(pendH * X.FEN * speed)}`, 'body.tianshi', '', { disabled: pendH < 1 }))}`);
}

function gateHtml(x, ctx) {
  const r = X.XIAN_REALMS[x.realm];
  const next = X.XIAN_REALMS[x.realm + 1];
  const need = X.layerNeed(x);
  const full = x.layer === 3;
  const g = X.gateStatus(x);
  const rows = g.top
    ? '<p>你已站在仙道顶点。剩下的，是坐上神庭之主，把法则修到合道。</p>'
    : `<ul class="xian-gate">${g.items.map((it) => `<li class="${it.ok ? 'is-ok' : ''}"><span>${it.ok ? '✓' : '·'}</span>${ctx.escapeHtml(it.text)}<em>${ctx.escapeHtml(it.have)}</em></li>`).join('')}</ul>`;
  const canBreak = X.canBreak(x);
  return card(next ? `破入${next.name}` : '仙道顶点', full ? (x.dx >= need ? '道行已足' : '圆满 · 攒道行') : `先修到${r.name}圆满`, `
    ${rows}
    ${next ? foot(g.ok ? '条件都齐了' : `还差 ${g.missing.length} 项`, btn('破境', 'body.break', '', { disabled: !(canBreak && g.ok) })) : ''}`, full ? 'is-open' : '');
}

function todayHtml(x, t, ctx) {
  const d = X.dayState(x, t);
  const ch = ctx.isOnline(x) && x.court.serverToday ? { used: x.court.serverToday.used, max: x.court.serverToday.max, left: x.court.serverToday.max - x.court.serverToday.used } : X.challengeStatus(x, t);
  return card('今日', d.date || '', `
    <div class="xian-today">
      <div class="${d.salary ? 'is-done' : ''}"><span>俸禄</span><b>${d.salary ? '已领' : '可领'}</b></div>
      <div class="${(d.chores || 0) >= X.CHORES_PER_DAY ? 'is-done' : ''}"><span>差事</span><b>${d.chores || 0}/${X.CHORES_PER_DAY}</b></div>
      <div class="${(d.trials || 0) >= X.TRIALS_PER_DAY ? 'is-done' : ''}"><span>试炼</span><b>${d.trials || 0}/${X.TRIALS_PER_DAY}</b></div>
      <div class="${ch.left <= 0 ? 'is-done' : ''}"><span>挑战</span><b>${ch.used}/${ch.max}</b></div>
      <div class="${d.checkin ? 'is-done' : ''}"><span>机缘</span><b>${d.checkin ? '已得' : '去签到'}</b></div>
      <div class="${(d.lives || 0) >= X.LIVES_PER_DAY ? 'is-done' : ''}"><span>余泽</span><b>${d.lives || 0}/${X.LIVES_PER_DAY}</b></div>
    </div>
    ${x.pills > 0 ? foot(`九转仙丹 ×${x.pills}`, btn(`服一枚 · 道行 +${5 * X.FEN}`, 'body.pill', '', { style: 'outline' })) : ''}`);
}

const gainText = (r) => [
  r.dx ? `道行 +${fmt(r.dx)}` : '',
  r.law ? `法则领悟 +${fmt(r.law)}` : '',
  r.layers ? `境界上涨 ${r.layers} 层` : '',
  r.lawUps?.length ? r.lawUps.join('，') : '',
].filter(Boolean).join('，');

export default {
  tab: 'body',
  dot(x, t) {
    return X.tianshiPending(x, t) >= 1 || (X.canBreak(x) && X.gateStatus(x).ok) || !X.dayState(x, t).salary;
  },
  view(sub, x, meta, ctx) {
    const t = ctx.now();
    return heroHtml(x, ctx) + tianshiHtml(x, t) + gateHtml(x, ctx) + todayHtml(x, t, ctx);
  },
  acts: {
    'body.tianshi': (x, arg, t) => X.claimTianshi(x, t),
    'body.break': (x, arg, t) => X.breakthrough(x, t),
    'body.pill': (x, arg, t) => X.takePill(x, t),
  },
  after(kind, res, x, ctx) {
    if (kind === 'body.tianshi') { ctx.sfx?.play?.('chime'); ctx.toast(`领了 ${res.hours} 个时辰的天时：${gainText(res)}`, 'gold'); }
    if (kind === 'body.break') { ctx.sfx?.play?.('chime'); ctx.toast(`破境成功：${res.from} → ${res.to}`, 'gold'); }
    if (kind === 'body.pill') ctx.toast(`服下九转仙丹：${gainText(res)}`, 'gold');
  },
  gainText,
};
