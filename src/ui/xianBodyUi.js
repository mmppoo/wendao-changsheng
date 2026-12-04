/**
 * 仙界「仙身」页：境界、新人追赶、天时、破境（每道门槛写清去哪做）、今日。
 * 规则在 engine/xian.js（境界、天时、破境、司务）、engine/xianCraft.js（秘境、塔、秘考）、engine/xianDuty.js（悬赏）。
 */
import * as X from '../engine/xian.js';
import * as K from '../engine/xianCraft.js';
import { bountyStatus } from '../engine/xianDuty.js';
import { LAWS } from '../data/realms.js';
import { TOWER_CLIMB_PER_DAY } from '../data/xianCraft.js';
import { fmt, pct, bar, card, foot, btn, gotoBtn, leftText } from './xianKit.js';
import { watchMain, mainMovedText } from './xianLawUi.js';

/** 按钮上的「道行 +N」：在副本上照引擎真领一次（含新人追赶加成），保证和领到的一样。 */
export function preview(x, fn) {
  const r = fn(structuredClone(x));
  return r && r.ok ? r.dx || 0 : 0;
}

function heroHtml(x, t, ctx) {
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
          <div class="xian-sub">${X.rankInfo(x).name}${X.rankInfo(x).idle ? '（虚职）' : ''}${office ? ` · ${office.name}` : ''} · 战力 ${fmt(X.playerPower(x))}</div>
        </div>
      </div>
      <div class="xian-layers">${layers}</div>
      <div class="xian-dx"><span>道行</span><b>${fmt(Math.min(x.dx, need))} / ${fmt(need)}</b></div>
      ${bar(x.dx, need, full && x.dx >= need ? 'is-full' : '')}
      <p>${ctx.escapeHtml(r.desc)}</p>
      ${catchupHtml(x, t)}
    </div>`;
}

/** 新人追赶：有没有加成、加多少。 */
function catchupHtml(x, t) {
  const c = X.catchupInfo(x, t);
  const ref = X.XIAN_REALMS[c.ref]?.name || '';
  if (!c.on) {
    return `<div class="xb-catch"><span>新人追赶</span><b>没有加成</b><em>前两成的仙家在${ref}境，你没落后两境以上，修行照常速度。</em></div>`;
  }
  return `<div class="xb-catch is-on"><span>新人追赶</span><b>道行 +${pct(c.mul)}</b>
    <em>前两成的仙家已到${ref}境，你落后 ${c.gap} 境：道行、圆满以下的法则领悟都多 ${pct(c.mul)}，每天多${c.extraMijing}趟秘境；还能请一位引路人助战。入道、合道、塔、天劫还得自己打。</em>
    ${foot('', gotoBtn('请引路人', 'world', 'mentor', { style: 'outline' }))}
  </div>`;
}

function tianshiHtml(x, t) {
  const pend = X.tianshiPending(x, t);
  const pendH = Math.floor(pend);
  const info = X.rankInfo(x);
  const speed = info.speed;
  const pips = Array.from({ length: X.TIANSHI_MAX_HOURS }, (_, i) => `<i class="${i < pendH ? 'is-on' : ''}"></i>`).join('');
  return card('天时', `${pendH} / ${X.TIANSHI_MAX_HOURS} 时辰`, `
    <p>仙界不闭关。现实每过一小时攒一个时辰，离线也算，最多攒一天，要上线来领。官职越高，一个时辰得的道行越多（现在 ×${speed}${info.idle ? '，虚职打了对折' : ''}）。</p>
    <div class="xian-pips">${pips}</div>
    ${foot(pendH >= X.TIANSHI_MAX_HOURS ? '已攒满，再不领就白白流走' : `再过 ${Math.max(1, Math.ceil((1 - (pend % 1)) * 60))} 分钟多一个时辰`,
    btn(pendH < 1 ? '不满一个时辰' : `领取 · 道行 +${fmt(preview(x, (c) => X.claimTianshi(c, t)))}`, 'body.tianshi', '', { disabled: pendH < 1 }))}`);
}

/** 门槛的键（和 gateStatus 里 items 的顺序一致）。 */
const GATE_KEYS = ['fullLaws', 'ruLaws', 'heLaws', 'tower', 'rank', 'trial'];

/** 每道门槛「去哪做」：说明 + 跳页按钮。 */
function whereOf(key, x, t) {
  const stuck = LAWS.filter((l) => X.lawStuck(x, l.id)).length;
  const lawTip = stuck ? `有 ${stuck} 道卡在瓶颈，先去法则页考过秘考` : null;
  switch (key) {
    case 'fullLaws': return [lawTip || '法则页：把一道没圆满的设为参悟方向攒领悟，冲圆满要过秘考', gotoBtn('去法则', 'law')];
    case 'ruLaws': return [lawTip || '法则页：圆满的法则设为参悟方向攒领悟，冲入道要过秘考', gotoBtn('去法则', 'law')];
    case 'heLaws': return [lawTip || '法则页：入道的法则设为参悟方向攒领悟，冲合道要过秘考', gotoBtn('去法则', 'law')];
    case 'tower': return ['历练页 · 镇魔天塔，往上爬', gotoBtn('去爬塔', 'trial', 'tower')];
    case 'rank': return ['神庭页 · 官位：挑战高你一品的在任者', gotoBtn('去挑战', 'court', 'office')];
    case 'trial': {
      const rt = X.realmTrialInfo(x);
      if (!rt) return ['', ''];
      const cd = Math.max(0, (x.jie?.cd || 0) - t);
      const pills = rt.pills > 0 ? `渡劫丹 ${rt.pills} 颗` : '还没有渡劫丹';
      const when = !rt.open ? '其余门槛都满足、修到圆满后开放' : cd > 0 ? `上次失败，调息还剩 ${leftText(cd)}` : '已开放';
      return [`历练页 · 仙道试炼里渡劫（${when}；每次耗一颗渡劫丹，${pills}）`,
        rt.pills > 0 ? gotoBtn('去渡劫', 'trial', 'trial') : gotoBtn('去炼丹', 'craft', 'dan')];
    }
    default: return ['', ''];
  }
}

function gateHtml(x, t, ctx) {
  const r = X.XIAN_REALMS[x.realm];
  const next = X.XIAN_REALMS[x.realm + 1];
  const need = X.layerNeed(x);
  const full = x.layer === 3;
  const g = X.gateStatus(x);
  const keys = r.gate ? GATE_KEYS.filter((k) => r.gate[k]) : [];
  const rows = g.top
    ? '<p>你已站在仙道顶点。剩下的，是坐上神庭之主，把法则修到合道。</p>'
    : `<ul class="xian-gate xb-gate">${g.items.map((it, i) => {
      const [where, go] = it.ok ? ['', ''] : whereOf(keys[i], x, t);
      return `<li class="${it.ok ? 'is-ok' : ''}"><span>${it.ok ? '✓' : '·'}</span><div class="xb-gt"><b>${ctx.escapeHtml(it.text)}</b>${where ? `<small>${ctx.escapeHtml(where)}</small>` : ''}</div><em>${ctx.escapeHtml(it.have)}</em>${go}</li>`;
    }).join('')}</ul>`;
  const canBreak = X.canBreak(x);
  const why = !next ? '' : g.ok && canBreak ? '条件都齐了'
    : !full ? `先修到${r.name}圆满（还差 ${3 - x.layer} 层）`
      : x.dx < need ? `道行还差 ${fmt(need - x.dx)}`
        : `还差 ${g.missing.length} 项`;
  return card(next ? `破入${next.name}` : '仙道顶点', full ? (x.dx >= need ? '道行已足' : '圆满 · 攒道行') : `先修到${r.name}圆满`, `
    ${rows}
    ${next ? foot(why, btn('破境', 'body.break', '', { disabled: !(canBreak && g.ok) })) : ''}`, full ? 'is-open' : '');
}

function todayHtml(x, t, ctx) {
  const d = X.dayState(x, t);
  const ch = ctx.isOnline(x) && x.court.serverToday ? { used: x.court.serverToday.used, max: x.court.serverToday.max, left: x.court.serverToday.max - x.court.serverToday.used } : X.challengeStatus(x, t);
  const duty = X.dutyStatus(x, t);
  const bs = bountyStatus(x, t);
  const bDone = bs.list.filter((q) => q.done).length;
  const mj = K.mijingStatus(x, t);
  const mjMax = mj.used + Math.max(0, mj.left);
  const tw = d.locked ? TOWER_CLIMB_PER_DAY : (d.twClimb || 0);
  const cell = (name, val, done) => `<div class="${done ? 'is-done' : ''}"><span>${name}</span><b>${val}</b></div>`;
  return card('今日', d.date || '', `
    <div class="xian-today xb-today">
      ${cell('俸禄', d.salary ? '已领' : '可领', d.salary)}
      ${cell('差事', `${d.chores || 0}/${X.CHORES_PER_DAY}`, (d.chores || 0) >= X.CHORES_PER_DAY)}
      ${cell('司绩', x.office ? `${duty.today}/${duty.todayMax}` : '未任职', !x.office || duty.today >= duty.todayMax)}
      ${cell('悬赏', bs.open ? `${bDone}/${bs.takeMax}` : '混元开放', !bs.open || bDone >= bs.takeMax)}
      ${cell('秘境', `${mj.used}/${mjMax}`, mj.left <= 0)}
      ${cell('爬塔', `${tw}/${TOWER_CLIMB_PER_DAY}`, tw >= TOWER_CLIMB_PER_DAY)}
      ${cell('试炼', `${d.trials || 0}/${X.TRIALS_PER_DAY}`, (d.trials || 0) >= X.TRIALS_PER_DAY)}
      ${cell('挑战', `${ch.used}/${ch.max}`, ch.left <= 0)}
      ${cell('机缘', d.checkin ? '已得' : '去签到', d.checkin)}
      ${cell('余泽', `${d.lives || 0}/${X.LIVES_PER_DAY}`, (d.lives || 0) >= X.LIVES_PER_DAY)}
    </div>
    <p class="xd-tip">司绩：本司司务记了几点；悬赏：今天交了几张；爬塔：今天镇魔塔胜了几层。</p>
    ${x.pills > 0 ? foot(`九转仙丹 ×${x.pills}`, btn(`服一枚 · 道行 +${fmt(preview(x, (c) => X.takePill(c, t)))}`, 'body.pill', '', { style: 'outline' })) : ''}`);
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
    return heroHtml(x, t, ctx) + tianshiHtml(x, t) + gateHtml(x, t, ctx) + todayHtml(x, t, ctx);
  },
  acts: {
    'body.tianshi': watchMain((x, arg, t) => X.claimTianshi(x, t)),
    'body.break': (x, arg, t) => X.breakthrough(x, t),
    'body.pill': (x, arg, t) => X.takePill(x, t),
  },
  after(kind, res, x, ctx) {
    if (kind === 'body.tianshi') { ctx.sfx?.play?.('chime'); ctx.toast(`领了 ${res.hours} 个时辰的天时：${gainText(res)}${mainMovedText(res) ? `。${mainMovedText(res)}` : ''}`, 'gold'); }
    if (kind === 'body.break') { ctx.sfx?.play?.('chime'); ctx.toast(`破境成功：${res.from} → ${res.to}`, 'gold'); }
    if (kind === 'body.pill') ctx.toast(`服下九转仙丹：${gainText(res)}`, 'gold');
  },
  gainText,
};
