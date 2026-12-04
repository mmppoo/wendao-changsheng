/**
 * 仙界「神庭」页：官位与挑战、俸禄差事、八司。
 * 规则在 engine/xian.js；联网时挑战走服务器（/v1/xian/challenge）。
 */
import * as X from '../engine/xian.js';
import { applyCourtState } from '../engine/online.js';
import { fmt, card, foot, btn, foeRow, empty } from './xianKit.js';

const RANK_SEAT = (rk, seat) => ({ top: `${X.RANK_NUM[rk]}品`, big: seat });

function courtHtml(x, ctx) {
  const t = ctx.now();
  const S = ctx.state('court');
  const info = X.rankInfo(x);
  const rk = X.rankOf(x);
  const seat = x.court.mine ? Number(x.court.mine.split(':')[1]) + 1 : null;
  const prot = Math.max(0, x.court.protectUntil - t);
  const d = X.dayState(x, t);
  const offices = X.OFFICES.map((o) => `<button type="button" class="xian-office${x.office === o.id ? ' is-on' : ''}" data-act="court.office" data-arg="${o.id}"><b>${o.name}</b><span>${ctx.escapeHtml(o.desc)}</span></button>`).join('');
  const online = ctx.isOnline(x);
  const ch = online
    ? (() => { const td = x.court.serverToday || { used: 0, max: 3 }; return { used: td.used, max: td.max, left: Math.max(0, td.max - td.used), cooldown: Math.max(0, (x.court.cooldownUntil || 0) - t) }; })()
    : X.challengeStatus(x, t);
  const tg = online
    ? (S.targets
      ? { rank: S.targets.rank, reason: S.targets.reason, list: S.targets.list.map((it) => ({ key: it.seat, seat: it.seatNo, chance: it.chance, protected: it.protected, player: it.kind === 'player' ? it.no : null, npc: { name: it.name, realmText: it.realmText, power: it.power } })) }
      : { rank: null, list: [], reason: ctx.ui.net.error || '正在连接神庭…' })
    : X.challengeTargets(x, t);
  const rows = tg.list.map((it) => foeRow({
    ...RANK_SEAT(tg.rank, it.seat),
    name: `${ctx.escapeHtml(it.npc.name)}${it.player ? '<i class="xian-real">真人</i>' : ''}`,
    sub: `${it.player ? `玩家号 ${it.player} · ` : ''}${ctx.escapeHtml(it.npc.realmText)} · 战力 ${fmt(it.npc.power)}`,
    chance: it.protected ? null : it.chance,
    chanceText: it.protected ? '保护中' : '',
    button: btn('挑战', online ? 'court.challengeNet' : 'court.challenge', it.key, { style: 'outline', disabled: ch.left <= 0 || ch.cooldown > 0 || it.protected || ctx.ui.busy }),
  })).join('');
  const reports = (x.court.reports || []).slice(-4).reverse().map((r) => `<li class="${r.win ? 'is-ok' : 'is-bad'}">${ctx.escapeHtml(r.text)}</li>`).join('');
  const choresLeft = X.CHORES_PER_DAY - (d.chores || 0);
  return `
    <div class="shop-card xian-card xian-rankcard">
      <div class="xian-rank-badge"><span>${X.RANK_NUM[rk]}品</span></div>
      <div class="xian-rank-main">
        <b>${info.name}${seat ? ` · 第 ${seat} 席` : ''}</b>
        <span>天时 ×${info.speed} · 俸禄每日 ${fmt(X.salaryAmount(x))} 道行${prot > 0 ? ` · 上任保护还剩 ${Math.ceil(prot / 3600000)} 小时` : ''}</span>
      </div>
    </div>
    ${card('俸禄与差事', `差事 ${d.chores || 0}/${X.CHORES_PER_DAY}`, `
      <p>${x.office ? `你在${X.OFFICE_BY_ID[x.office].name}当差。` : '先选一个司任职，不同的司管不同的东西。'}每天领一次俸禄，做三趟差事。</p>
      ${foot('', btn(d.salary ? '俸禄已领' : `领俸禄 +${fmt(X.salaryAmount(x))}`, 'court.salary', '', { style: 'outline', disabled: d.salary })
        + btn(choresLeft <= 0 ? '差事做完了' : `当差 · ${ctx.escapeHtml(X.choreText(x, (d.chores || 0) + (x.stats.chores || 0)))}`, 'court.chore', '', { disabled: choresLeft <= 0 }))}`)}
    ${card('八司', '每天可调一次', `<div class="xian-offices">${offices}</div>`)}
    ${card(`挑战${tg.rank ? ` · ${X.COURT_RANKS[tg.rank].name}` : ''}`, `今日 ${ch.used}/${ch.max}${ch.cooldown > 0 ? ` · 冷却 ${Math.ceil(ch.cooldown / 60000)} 分` : ''}`, `
      <p>只能挑战高你一品的在任者，打的是对方的仙身快照。赢了两人换位置；输了不掉境界，只用掉一次机会，要歇半个时辰。</p>
      ${rows || empty(ctx.escapeHtml(tg.reason || '眼下没有可挑战的位置'))}`)}
    ${reports ? card('守位战报', '别人随时会来挑战', `<ul class="xian-reports">${reports}</ul>`) : ''}`;
}

const gainText = (r) => [
  r.dx ? `道行 +${fmt(r.dx)}` : '',
  r.law ? `法则领悟 +${fmt(r.law)}` : '',
  r.layers ? `境界上涨 ${r.layers} 层` : '',
  r.lawUps?.length ? r.lawUps.join('，') : '',
].filter(Boolean).join('，');

export default {
  tab: 'court',
  subs: null,
  dot(x, t) {
    const d = X.dayState(x, t);
    return !d.salary || (d.chores || 0) < X.CHORES_PER_DAY;
  },
  view(sub, x, meta, ctx) { return courtHtml(x, ctx); },
  async load(sub, ctx) {
    ctx.state('court').targets = await ctx.online.api('GET', '/v1/xian/targets');
  },
  acts: {
    'court.salary': (x, arg, t) => X.claimSalary(x, t),
    'court.chore': (x, arg, t) => X.doChore(x, t),
    'court.office': (x, arg, t) => X.setOffice(x, arg, t),
    'court.challenge': (x, arg, t) => X.challenge(x, arg, t),
  },
  asyncActs: {
    async 'court.challengeNet'(seat, ctx) {
      const r = await ctx.online.api('POST', '/v1/xian/challenge', { seat });
      ctx.withXian((x) => applyCourtState(x, r.state));
      ctx.state('court').targets = await ctx.online.api('GET', '/v1/xian/targets').catch(() => ctx.state('court').targets);
      return { ok: true, net: r };
    },
  },
  after(kind, res, x, ctx, arg) {
    switch (kind) {
      case 'court.salary': ctx.toast(`领了${res.rank}的俸禄：${gainText(res)}${res.pill ? '，另得九转仙丹一枚' : ''}`, 'gold'); break;
      case 'court.chore': ctx.toast(`${res.text}：${gainText(res)}`, 'gold'); break;
      case 'court.office': ctx.toast(`调任${X.OFFICE_BY_ID[arg].name}`, 'gold'); break;
      case 'court.challenge':
        ctx.openFight({ title: `挑战 · ${res.rank}第 ${res.seat} 席`, me: x.name, foe: res.npc.name, win: res.win, log: res.log, play: res.play, result: res.win ? `你坐上了${res.rank}第 ${res.seat} 席，${res.npc.name}降到你原来的位置。上任后有 6 小时保护。` : '没打过，境界不掉，歇半个时辰再来。' });
        break;
      case 'court.challengeNet': {
        const r = res.net;
        const foe = r.foe.kind === 'player' ? `${r.foe.name}（玩家号 ${r.foe.no}）` : r.foe.name;
        ctx.openFight({
          title: `挑战 · ${r.rank}第 ${r.seat} 席`, me: x.name, foe: r.foe.name, win: r.win, log: r.log, play: r.play,
          result: r.win ? `你坐上了${r.rank}第 ${r.seat} 席，${foe}降到你原来的位置。上任后有 6 小时保护，全服都看得到。` : '没打过，境界不掉，歇半个时辰再来。',
        });
        if (r.win) ctx.sfx?.play?.('chime');
        break;
      }
      default: break;
    }
  },
};
