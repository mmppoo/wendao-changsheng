/**
 * 仙界「神庭」页：三个小页签。
 * - 官位（office）：官位与挑战、俸禄差事、八司。联网时挑战走服务器（/v1/xian/challenge）。
 * - 司务（duty）：本司两件差事、司绩、虚职、司务赏。规则在 engine/xian.js（dutyStatus、claimDutyReward）。
 * - 悬赏（bounty）：每天 6 张挑 3 张，缉拿 / 急征 / 寻踪。规则在 engine/xianDuty.js。
 * 页内状态 ctx.state('court')：targets 联网挑战名单、btSel 正在挑加码的缉拿令、raise 各张选了哪些加码。
 */
import * as X from '../engine/xian.js';
import * as D from '../engine/xianDuty.js';
import { applyCourtState } from '../engine/online.js';
import { watchMain, mainMovedText } from './xianLawUi.js';
import { BOUNTY_RAISES, BOUNTY_RAISE_CAP, BOUNTY_FAIL_MUL, BOUNTY_TRIES, BOUNTY_MIN_REALM } from '../data/xianCraft.js';
import { fmt, pct, bar, card, foot, btn, gotoBtn, foeRow, empty, tip, list, gainRow, gainText as resText, chanceWord, chanceCls, px, R } from './xianKit.js';

const RANK_SEAT = (rk, seat) => ({ top: `${X.RANK_NUM[rk]}品`, big: seat });

/** 做某件事去哪：司务、寻踪共用。 */
const GO = {
  mijing: ['秘境走一趟', '去秘境', 'trial', 'mj'],
  trial: ['每日试炼打一场', '去试炼', 'trial', 'trial'],
  pill: ['丹房收一炉成丹', '去炼丹', 'craft', 'dan'],
  exam: ['参加一次法则秘考', '去秘考', 'trial', 'exam'],
  tower: ['镇魔塔胜一层或领镇魔所得', '去爬塔', 'trial', 'tower'],
  practice: ['镇魔塔演武一场', '去演武', 'trial', 'tower'],
  challenge: ['挑战一次神庭仙位', '去挑战', 'court', 'office'],
  bounty: ['交一张天庭悬赏', '去悬赏', 'court', 'bounty'],
  forge: ['收一件仙器或祭炼一次', '去炼器', 'craft', 'gear'],
};
const TRAIL_GO = { mjWin: 'mijing', boss: 'mijing', dive: 'mijing', tower: 'tower', pill: 'pill' };
const goBtn = (k) => (GO[k] ? gotoBtn(GO[k][1], GO[k][2], GO[k][3]) : '');

// ---------- 小图（12×12） ----------
const ICON = {
  hunt: px(R(9, 1, 2, 2, '#e8fbff') + R(8, 3, 1, 1, '#c6bea8') + R(7, 4, 1, 1, '#c6bea8') + R(6, 5, 1, 1, '#c6bea8') + R(5, 6, 1, 1, '#c6bea8') + R(3, 6, 1, 1, '#c99a45') + R(4, 7, 1, 1, '#c99a45') + R(5, 8, 1, 1, '#c99a45') + R(3, 8, 1, 1, '#7a5a24') + R(2, 9, 1, 1, '#7a5a24') + R(1, 10, 1, 1, '#7a5a24')),
  deliver: px(R(5, 1, 2, 1, '#9c7c3c') + R(5, 2, 2, 1, '#c99a45') + R(4, 3, 4, 2, '#e6b95c') + R(5, 5, 2, 1, '#c99a45') + R(3, 6, 6, 4, '#e6b95c') + R(4, 7, 1, 2, '#ffe699') + R(4, 10, 4, 1, '#c99a45')),
  trail: px(R(2, 7, 2, 3, '#9fe8ff') + R(2, 6, 1, 1, '#6cd0f0') + R(4, 6, 1, 1, '#6cd0f0') + R(7, 2, 2, 3, '#9fe8ff') + R(7, 1, 1, 1, '#6cd0f0') + R(9, 1, 1, 1, '#6cd0f0')),
};
const TYPE_NAME = { hunt: '缉拿', deliver: '急征', trail: '寻踪' };

// ================= 官位 =================
/** 俸禄按钮上的道行：在副本上照引擎领一次（含虚职对折、天河加成、新人追赶）。 */
function salaryPreview(x, t) {
  const r = X.claimSalary(structuredClone(x), t);
  return r.ok ? r.dx : X.salaryAmount(x);
}

function officeHtml(x, ctx) {
  const t = ctx.now();
  const S = ctx.state('court');
  const info = X.rankInfo(x);
  const rk = X.rankOf(x);
  const seat = x.court.mine ? Number(x.court.mine.split(':')[1]) + 1 : null;
  const prot = Math.max(0, x.court.protectUntil - t);
  const d = X.dayState(x, t);
  const offices = X.OFFICES.map((o) => `<button type="button" class="xian-office${x.office === o.id ? ' is-on' : ''}" data-act="court.office" data-arg="${o.id}"><b>${o.name}</b><span>${ctx.escapeHtml(o.desc)}</span><span class="xc-duty-mini">司务：${ctx.escapeHtml(X.DUTIES[o.id]?.text || '')}</span></button>`).join('');
  const online = ctx.isOnline(x);
  const ch = online
    ? (() => { const td = x.court.serverToday || { used: 0, max: 3 }; return { used: td.used, max: td.max, left: Math.max(0, td.max - td.used), cooldown: Math.max(0, (x.court.cooldownUntil || 0) - t) }; })()
    : X.challengeStatus(x, t);
  const tg = online
    ? (S.targets
      ? { rank: S.targets.rank, reason: S.targets.reason, list: S.targets.list.map((it) => ({ key: it.seat, seat: it.seatNo, chance: it.chance, protected: it.protected, player: it.kind === 'player' ? it.no : null, npc: { name: it.name, realmText: it.realmText, power: it.power } })) }
      : { rank: null, list: [], reason: ctx.ui.net.error || '正在连接神庭…' })
    : X.challengeTargets(x, t);
  const chWhy = ch.left <= 0 ? '今天的挑战用完了，明天再来' : ch.cooldown > 0 ? `刚打过，歇 ${Math.ceil(ch.cooldown / 60000)} 分钟再挑` : '';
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
  const officeWhy = x.office && d.officeChanged ? '今天已经调过一次，明天再调' : '每天可调一次';
  return `
    <div class="shop-card xian-card xian-rankcard">
      <div class="xian-rank-badge"><span>${X.RANK_NUM[rk]}品</span></div>
      <div class="xian-rank-main">
        <b>${info.name}${seat ? ` · 第 ${seat} 席` : ''}${info.idle ? '<i class="xc-idle">虚职</i>' : ''}</b>
        <span>天时 ×${info.speed} · 俸禄每日 ${fmt(X.salaryAmount(x))} 道行${prot > 0 ? ` · 上任保护还剩 ${Math.ceil(prot / 3600000)} 小时` : ''}</span>
        ${info.idle ? `<span class="xc-warn">本周司务没做够，俸禄和天时打对折。${gotoBtn('去看司务', 'court', 'duty')}</span>` : ''}
      </div>
    </div>
    ${card('俸禄与差事', `差事 ${d.chores || 0}/${X.CHORES_PER_DAY}`, `
      <p>${x.office ? `你在${X.OFFICE_BY_ID[x.office].name}当差。` : '先选一个司任职，不同的司管不同的东西。'}每天领一次俸禄，做三趟差事。</p>
      ${foot(d.salary && choresLeft <= 0 ? '今天都做完了，明天再来' : '', btn(d.salary ? '俸禄已领' : `领俸禄 +${fmt(salaryPreview(x, t))}`, 'court.salary', '', { style: 'outline', disabled: d.salary })
        + btn(choresLeft <= 0 ? '差事做完了' : `当差 · ${ctx.escapeHtml(X.choreText(x, (d.chores || 0) + (x.stats.chores || 0)))}`, 'court.chore', '', { disabled: choresLeft <= 0 }))}`)}
    ${card('八司', officeWhy, `<div class="xian-offices">${offices}</div>`)}
    ${card(`挑战${tg.rank ? ` · ${X.COURT_RANKS[tg.rank].name}` : ''}`, `今日 ${ch.used}/${ch.max}${ch.cooldown > 0 ? ` · 冷却 ${Math.ceil(ch.cooldown / 60000)} 分` : ''}`, `
      <p>只能挑战高你一品的在任者，打的是对方的仙身快照。赢了两人换位置；输了不掉境界，只用掉一次机会，要歇半个时辰。</p>
      ${chWhy && rows ? tip(chWhy) : ''}
      ${rows || empty(ctx.escapeHtml(tg.reason || '眼下没有可挑战的位置'))}`)}
    ${reports ? card('守位战报', '别人随时会来挑战', `<ul class="xian-reports">${reports}</ul>`) : ''}`;
}

// ================= 司务 =================
/** 司务赏能拿到什么：在副本上照引擎领一次（材料换成具体那一阶、仙晶按境界放大）。 */
function dutyRewardPreview(x, t) {
  if (!x.office) return null;
  const c = structuredClone(x);
  X.dutyStatus(c, t);
  c.craft.duty.prev = X.SIJI_REWARD_NEED;
  c.craft.duty.claimed = null;
  const r = X.claimDutyReward(c, t);
  return r.ok ? r.got : null;
}

function dutyHtml(x, ctx) {
  const t = ctx.now();
  const esc = ctx.escapeHtml;
  const st = X.dutyStatus(x, t);
  if (!x.office) {
    return card('司务', '还没任职', `<p>每个司有两件自己的小差事，做别的玩法时顺手就算。先在「官位」里选一个司。</p>${foot('', gotoBtn('去选司', 'court', 'office', { style: 'primary' }))}`);
  }
  const o = X.OFFICE_BY_ID[x.office];
  const acts = (st.duty?.act || []).map((k) => foot(`<b>${GO[k]?.[0] || ''}</b>`, goBtn(k)));
  const pips = Array.from({ length: st.todayMax }, (_, i) => `<i class="${i < st.today ? 'is-on' : ''}"></i>`).join('');
  const rk = X.rankOf(x);
  // 虚职
  let keep;
  if (!st.keepNeed) keep = list([`你在${X.RANK_NUM[rk]}品，不会被降为虚职。坐到三品以上，每周就得做够司务。`]);
  else if (st.idle) {
    keep = `<div class="xc-alarm"><b>你现在是虚职</b><p>俸禄和天时加速都打对折。三品以上要上周司绩到 ${st.keepNeed.last} 点、或本周到 ${st.keepNeed.now} 点。本周再做 ${Math.max(0, st.keepNeed.now - st.week)} 点就能恢复实职。</p></div>`;
  } else {
    keep = list([
      `三品以上要干活：上周司绩到 ${st.keepNeed.last} 点、或本周到 ${st.keepNeed.now} 点，否则降为虚职（俸禄、天时打对折）。`,
      `现在：上周 ${st.last} 点${st.last >= st.keepNeed.last ? '（够了）' : ''}，本周 ${st.week} 点${st.week >= st.keepNeed.now ? '（够了）' : ''}，实职。`,
    ]);
  }
  const got = dutyRewardPreview(x, t);
  const claimed = !st.canClaim && st.last >= X.SIJI_REWARD_NEED;
  const claimWhy = st.canClaim ? '上周司绩够了，可以领' : claimed ? '这周已经领过了，下周再来' : `上周司绩满 ${X.SIJI_REWARD_NEED} 点才能领（上周 ${st.last} 点）`;
  return `
    ${card(`${o.name} · 司务`, `今日司绩 ${st.today}/${st.todayMax}`, `
      <p>每个司有两件自己的差事，做别的玩法时顺手就算，每次记 1 点司绩，一天最多 ${st.todayMax} 点。</p>
      <div class="xc-acts">${acts.join('')}</div>
      <div class="xian-pips xc-pips">${pips}</div>
      ${st.today >= st.todayMax ? tip('今天的司绩记满了，明天再做。') : ''}`)}
    ${card('司绩', `本周 ${st.week} · 上周 ${st.last}`, `
      <div class="xc-weeks"><div><span>本周</span><b>${st.week}</b></div><div><span>上周</span><b>${st.last}</b></div><div><span>司务赏要</span><b>上周 ${X.SIJI_REWARD_NEED}</b></div></div>
      ${keep}`, st.idle ? 'is-alarm' : '')}
    ${card('司务赏', st.canClaim ? '可领' : claimed ? '本周已领' : '未达标', `
      <p>上周司绩满 ${X.SIJI_REWARD_NEED} 点，这周可以领一次${o.name}的司务赏：</p>
      ${got ? gainRow(got) : ''}
      ${foot(claimWhy, btn('领司务赏', 'court.dutyClaim', '', { disabled: !st.canClaim }))}`, st.canClaim ? 'is-open' : '')}`;
}

// ================= 悬赏 =================
const rewardOf = (q, mul) => Object.fromEntries(Object.entries(q.reward).map(([k, v]) => [k, Math.max(1, Math.round(v * mul))]));
const raiseMul = (ids) => Math.min(BOUNTY_RAISE_CAP, 1 + ids.reduce((a, id) => a + (BOUNTY_RAISES.find((r) => r.id === id)?.mul || 0), 0));

/** 挑了这些加码之后的胜算：在副本上照引擎接下再看。 */
function huntPreview(x, i, raises, t) {
  const c = structuredClone(x);
  const r = D.bountyTake(c, i, t, raises);
  if (!r.ok) return null;
  const q = D.bountyStatus(c, t).list.find((it) => it.i === i);
  return { mul: r.mul, chance: q?.chance ?? 0 };
}

/** 这张接下的悬赏能不能交（或缉拿还能打）。 */
function bountyReady(q) {
  if (!q.taken || q.done) return false;
  if (q.type === 'deliver') return q.have >= q.n;
  if (q.type === 'trail') return (q.prog || 0) >= q.n;
  return q.tries < BOUNTY_TRIES;
}

function bountyRow(x, q, bs, S, t, esc) {
  const head = `<div class="xc-bt-head"><span class="xc-bt-type is-${q.type}">${ICON[q.type]}${TYPE_NAME[q.type]}</span><b>${esc(q.text)}</b></div>`;
  const mul = q.taken ? q.mul : 1;
  const reward = `<div class="xc-bt-gain"><span>赏</span>${gainRow(rewardOf(q, mul))}${mul !== 1 ? `<em>×${mul.toFixed(2)}</em>` : ''}</div>`;
  const full = bs.takenN >= bs.takeMax;
  const takeWhy = full ? `今天已接满 ${bs.takeMax} 张` : '';
  let body = '';
  if (q.type === 'hunt') {
    if (!q.taken) {
      if (S.btSel === q.i) {
        const sel = (S.raise && S.raise[q.i]) || [];
        const pv = huntPreview(x, q.i, sel, t) || { mul: raiseMul(sel), chance: q.chance };
        const raises = BOUNTY_RAISES.map((r) => `<button type="button" class="xc-raise${sel.includes(r.id) ? ' is-on' : ''}" data-act="court.btRaise" data-arg="${q.i}:${r.id}"><b>${esc(r.name)}</b><em>赏金 +${pct(r.mul)}</em></button>`).join('');
        body = `<div class="xc-bt-pane">
          <p>加码：自己给自己上难度，换更多赏金，最多 ×${BOUNTY_RAISE_CAP}。接下时定好，之后不能改。输一次赏金 ×${BOUNTY_FAIL_MUL}，一张令最多追 ${BOUNTY_TRIES} 次。</p>
          <div class="xc-raises">${raises}</div>
          <div class="xc-bt-gain"><span>加码后</span>${gainRow(rewardOf(q, pv.mul))}<em>×${pv.mul.toFixed(2)}</em></div>
          ${foot(`胜算 <em class="xc-ch ${chanceCls(pv.chance)}">${chanceWord(pv.chance)} ${pct(pv.chance)}</em>${takeWhy ? ` · ${takeWhy}` : ''}`,
            btn('收起', 'court.btSel', q.i, { style: 'ghost' }) + btn('确认接下', 'court.btTake', `${q.i}:${sel.join(',')}`, { disabled: full }))}
        </div>`;
      } else {
        body = foot(`胜算 <em class="xc-ch ${chanceCls(q.chance)}">${chanceWord(q.chance)} ${pct(q.chance)}</em>${takeWhy ? ` · ${takeWhy}` : ''}`, btn('挑加码接下', 'court.btSel', q.i, { style: 'outline', disabled: full }));
      }
    } else if (q.done) body = foot('已交令', '');
    else if (q.tries >= BOUNTY_TRIES) body = foot('追了两次都让他跑了，这张作废', btn('缉拿', 'court.btHunt', q.i, { disabled: true }));
    else {
      const raised = q.raises.map((id) => BOUNTY_RAISES.find((r) => r.id === id)?.name).filter(Boolean);
      body = `${raised.length ? tip(`加码：${raised.join('、')}`) : ''}
        ${foot(`胜算 <em class="xc-ch ${chanceCls(q.chance)}">${chanceWord(q.chance)} ${pct(q.chance)}</em> · 还能追 ${BOUNTY_TRIES - q.tries} 次${q.tries ? '（输过一次，赏金已降一档）' : ''}`, btn('缉拿', 'court.btHunt', q.i))}`;
    }
  } else if (q.type === 'deliver') {
    const enough = q.have >= q.n;
    if (!q.taken) body = foot(`丹囊里有 ${q.have}/${q.n} 颗${takeWhy ? ` · ${takeWhy}` : ''}`, btn('接下', 'court.btTake', q.i, { style: 'outline', disabled: full }));
    else if (q.done) body = foot('已交令', '');
    else body = foot(enough ? `丹囊里有 ${q.have} 颗，够交` : `丹囊里只有 ${q.have}/${q.n} 颗，先去丹房炼`, (enough ? '' : gotoBtn('去炼丹', 'craft', 'dan')) + btn('交丹', 'court.btDeliver', q.i, { disabled: !enough }));
  } else {
    const k = TRAIL_GO[q.k];
    if (!q.taken) body = foot(`接下之后才开始算${takeWhy ? ` · ${takeWhy}` : ''}`, btn('接下', 'court.btTake', q.i, { style: 'outline', disabled: full }));
    else if (q.done) body = foot('已交令', '');
    else {
      const p = q.prog || 0;
      body = `${bar(p, q.n, p >= q.n ? 'is-full' : '')}
        ${foot(p >= q.n ? `${p}/${q.n}，做到了` : `${p}/${q.n}，还差 ${q.n - p}`, (p >= q.n ? '' : goBtn(k)) + btn('交令', 'court.btClaim', q.i, { disabled: p < q.n }))}`;
    }
  }
  return `<div class="xc-bt${q.taken ? ' is-taken' : ''}${q.done ? ' is-done' : ''}">${head}${reward}${body}</div>`;
}

function bountyHtml(x, ctx) {
  const t = ctx.now();
  const esc = ctx.escapeHtml;
  const S = ctx.state('court');
  const bs = D.bountyStatus(x, t);
  const repLine = `<div class="xc-rep"><span>悬赏声望</span><b>${fmt(bs.rep)}${bs.title ? ` · ${bs.title}` : ` / ${fmt(bs.titleNeed)}`}</b></div>${bar(Math.min(bs.rep, bs.titleNeed), bs.titleNeed, bs.title ? 'is-full' : '')}`;
  const intro = `<p>每天 ${bs.list.length || 6} 张悬赏，挑 ${bs.takeMax} 张接：缉拿是斗法抓逃犯（可以加码换更多赏金），急征是交指定成色的丹，寻踪是去秘境、天塔、丹房做到指定的事。每交一张声望 +10（每条加码再 +5），满 ${fmt(bs.titleNeed)} 得「巡天御史」。</p>`;
  if (!bs.open) {
    return card('天庭悬赏', '未开放', `${intro}${empty(`修到${X.XIAN_REALMS[BOUNTY_MIN_REALM].name}境才能接悬赏。`)}`);
  }
  const taken = bs.list.filter((q) => q.taken);
  const rest = bs.list.filter((q) => !q.taken);
  const ready = taken.filter((q) => !q.done && q.type !== 'hunt' && bountyReady(q));
  const doneN = taken.filter((q) => q.done).length;
  return `
    ${card('天庭悬赏', `已接 ${bs.takenN}/${bs.takeMax} · 已交 ${doneN}`, `
      ${intro}
      ${repLine}
      ${ready.length > 1 ? foot(`${ready.length} 张可以交了`, btn('一键交令', 'court.btSettle')) : ''}`)}
    ${taken.length ? card('已接', `${bs.takenN}/${bs.takeMax}`, `<div class="xc-bts">${taken.map((q) => bountyRow(x, q, bs, S, t, esc)).join('')}</div>`) : ''}
    ${rest.length ? card(bs.takenN >= bs.takeMax ? '今天的其余悬赏' : '可接', bs.takenN >= bs.takeMax ? '已接满，明天刷新' : `还能接 ${bs.takeMax - bs.takenN} 张`, `<div class="xc-bts">${rest.map((q) => bountyRow(x, q, bs, S, t, esc)).join('')}</div>`) : ''}`;
}

// ---------- 红点 ----------
function officeDot(x, t) {
  const d = X.dayState(x, t);
  return !d.salary || (d.chores || 0) < X.CHORES_PER_DAY;
}
function dutyDot(x, t) { return Boolean(x.office) && X.dutyStatus(x, t).canClaim; }
function bountyDot(x, t) {
  const bs = D.bountyStatus(x, t);
  if (!bs.open) return false;
  return bs.takenN < bs.takeMax || bs.list.some(bountyReady);
}

const gainText = (r) => [
  r.dx ? `道行 +${fmt(r.dx)}` : '',
  r.law ? `法则领悟 +${fmt(r.law)}` : '',
  r.layers ? `境界上涨 ${r.layers} 层` : '',
  r.lawUps?.length ? r.lawUps.join('，') : '',
].filter(Boolean).join('，');

const intArg = (arg) => Number(String(arg ?? '').split(':')[0]);

export default {
  tab: 'court',
  subs: (x, ctx) => {
    const t = ctx.now();
    return [['office', '官位', officeDot(x, t)], ['duty', '司务', dutyDot(x, t)], ['bounty', '悬赏', bountyDot(x, t)]];
  },
  dot(x, t) { return officeDot(x, t) || dutyDot(x, t) || bountyDot(x, t); },
  view(sub, x, meta, ctx) {
    if (sub === 'duty') return dutyHtml(x, ctx);
    if (sub === 'bounty') return bountyHtml(x, ctx);
    return officeHtml(x, ctx);
  },
  async load(sub, ctx) {
    if (sub && sub !== 'office') return;
    ctx.state('court').targets = await ctx.online.api('GET', '/v1/xian/targets');
  },
  uiActs: ['court.btSel', 'court.btRaise'],
  acts: {
    'court.salary': (x, arg, t) => X.claimSalary(x, t),
    'court.chore': watchMain((x, arg, t) => X.doChore(x, t)),
    'court.office': (x, arg, t) => X.setOffice(x, arg, t),
    'court.challenge': (x, arg, t) => X.challenge(x, arg, t),
    'court.dutyClaim': (x, arg, t) => X.claimDutyReward(x, t),
    'court.btSel': (x, arg, t, ctx) => { const S = ctx.state('court'); const i = intArg(arg); S.btSel = S.btSel === i ? null : i; return null; },
    'court.btRaise': (x, arg, t, ctx) => {
      const [i, id] = String(arg || '').split(':');
      const S = ctx.state('court');
      S.raise ||= {};
      const cur = S.raise[i] || [];
      S.raise[i] = cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id];
      return null;
    },
    /** 接悬赏：「序号:加码,加码」。 */
    'court.btTake': (x, arg, t, ctx) => {
      const [i, rs] = String(arg ?? '').split(':');
      const r = D.bountyTake(x, Number(i), t, rs ? rs.split(',').filter(Boolean) : []);
      if (r.ok && ctx?.state) { const S = ctx.state('court'); if (S.btSel === Number(i)) S.btSel = null; }
      return r;
    },
    'court.btHunt': (x, arg, t) => D.bountyHunt(x, intArg(arg), t),
    'court.btDeliver': (x, arg, t) => D.bountyDeliver(x, intArg(arg), t),
    'court.btClaim': (x, arg, t) => D.bountyClaim(x, intArg(arg), t),
    'court.btSettle': (x, arg, t) => {
      const list = D.bountySettle(x, t).filter((r) => r.ok);
      if (!list.length) return { ok: false, reason: '没有能交的悬赏' };
      const got = {};
      for (const r of list) for (const [k, v] of Object.entries(r.got || {})) got[k] = (got[k] || 0) + v;
      return { ok: true, n: list.length, got };
    },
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
      case 'court.chore': ctx.toast(`${res.text}：${gainText(res)}${mainMovedText(res) ? `。${mainMovedText(res)}` : ''}`, 'gold'); break;
      case 'court.office': ctx.toast(`调任${X.OFFICE_BY_ID[arg].name}`, 'gold'); break;
      case 'court.dutyClaim': ctx.toast(`领了司务赏：${resText(res.got) || '无'}`, 'gold'); break;
      case 'court.btTake': ctx.toast(res.mul > 1 ? `接下了，加码后赏金 ×${res.mul.toFixed(2)}` : '接下了', 'gold'); break;
      case 'court.btDeliver':
      case 'court.btClaim': ctx.toast(`交令：${resText(res.got)}`, 'gold'); break;
      case 'court.btSettle': ctx.toast(`交了 ${res.n} 张：${resText(res.got)}`, 'gold'); break;
      case 'court.btHunt': {
        const q = D.bountyBoard(x, ctx.now()).find((it) => it.i === intArg(arg));
        const name = q?.name || '逃犯';
        ctx.openFight({
          title: `缉拿 · ${name}`, me: x.name, foe: name, win: res.win, log: res.log, play: res.play,
          result: res.win ? `拿下了。赏：${resText(res.got)}。` : res.left > 0 ? `让他跑了，赏金降一档（×${BOUNTY_FAIL_MUL}），还能再追 ${res.left} 次。` : '让他跑了，这张缉拿令作废。',
        });
        break;
      }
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
