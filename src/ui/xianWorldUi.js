/**
 * 仙界「天下」页：十道圣位、论道擂台、纪元天劫、八司工程、道统争锋、引路。
 * 规则在 engine/xianWorld.js（服务器和单机共用）。
 * - 联网（ctx.isOnline）：进页 GET /v1/xian/world 拿全服世界，动作 POST /v1/xian/world；服务器只判胜负，奖励由这里入账。
 * - 单机：engine/xianWorldLocal.js 同名函数，别的位置全是残影。
 * 两条路的界面一样：六个小页签都先从 snap() 拿到「服务器 GET 的形状」，再画。
 */
import * as X from '../engine/xian.js';
import * as WL from '../engine/xianWorldLocal.js';
import * as W from '../engine/xianWorld.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import { RING_COUNTER } from '../data/xianSkills.js';
import {
  THRONE_SEATS, THRONE_DAILY, THRONE_DEF_MS, THRONE_DECAY, THRONE_TITLES, THRONE_LECTURE,
  ARENA_TIERS, ARENA_TEAM_TIER, ARENA_DAILY, ERA_DAYS, JIE_OPEN_DAYS, JIE_DAILY, JIE_PHASES,
  PROJ_DAYS, PROJ_VOTE_DAYS, WONDERS, FACTIONS, FORTS, WAR_AP, FORT_ENV, FORT_HIT, MENTOR, WORLD_MIN_REALM, wonderBonus,
} from '../data/xianCraft.js';
import { R, px, fmt, pct, leftText, card, foot, btn, foeRow, empty, tip, list, bar, gainRow, gainText, gotoBtn, effRealm } from './xianKit.js';

const TAB = 'world';
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const lawName = (id) => LAW_BY_ID[id]?.name || '未知';
const lawIdByName = (n) => LAWS.find((l) => l.name === n)?.id || null;
const cnDate = (t) => new Date(num(t) + 8 * X.HOUR).toISOString().slice(0, 10);
const cnDayOf = (t) => Math.max(0, Math.floor((num(t) - W.WORLD_EPOCH) / X.DAY));
/** 到北京时间下一个零点还有多久。 */
const toMidnight = (t) => (Math.floor((num(t) + 8 * X.HOUR) / X.DAY) + 1) * X.DAY - 8 * X.HOUR - num(t);
const FAC_NAME = Object.fromEntries(FACTIONS.map((f) => [f.id, f.name]));
const S_ = (ctx) => ctx.state(TAB);

// =====================================================================
// 数据：服务器 GET 的形状（联网取 ctx.state，单机在仙身拷贝上算）
// =====================================================================
const isNet = (x, ctx) => Boolean(ctx.isOnline(x) && !S_(ctx).local);

/**
 * 单机：坐圣位的满 8 小时要守一次（残影来挑）。到点时在存档上结算一次（引擎把战报记进 x.throneReports），
 * 顺手把奇观等级抄回仙身；没到点什么都不做。
 */
function settleLocal(x, ctx, t) {
  const seats = x.world?.thrones?.seats || {};
  let due = false;
  for (const arr of Object.values(seats)) for (const h of arr || []) if (h && h.id === 'me' && t - num(h.defAt) >= THRONE_DEF_MS) due = true;
  if (!due || typeof ctx.withXian !== 'function') return x;
  ctx.withXian((xx) => { WL.throneStatus(xx, t); WL.projStatus(xx, t); });
  const fresh = ctx.readMeta?.()?.xian;
  if (fresh) { X.normalizeXian(fresh); return fresh; }
  return x;
}

/** 奇观等级是否一样（逐项比，不看键的顺序）。 */
function sameLevels(a, b) {
  const ka = Object.keys(a || {}).filter((k) => num(a[k]) !== 0);
  const kb = Object.keys(b || {}).filter((k) => num(b[k]) !== 0);
  return ka.length === kb.length && ka.every((k) => num(a[k]) === num(b?.[k]));
}
/**
 * 六个玩法的现状。settle=false 时只读（红点用）。
 * 返回 null：联网但还没拿到全服数据。
 */
function snap(x, ctx, { settle = true } = {}) {
  const S = S_(ctx);
  const t = ctx.now();
  if (isNet(x, ctx)) {
    const n = S.net;
    if (!n) return null;
    const bonus = wonderBonus(x.wonders).jie;
    return {
      net: true, x, t,
      thrones: n.thrones, throneDefense: n.throneDefense || null,
      arena: n.arena, arenaFoes: n.arenaFoes || [],
      jie: { ...n.jie, mul: num(n.jie?.mul, 1) * (1 + bonus) },
      proj: n.proj, war: n.war, mentor: n.mentor,
      gap: Math.max(0, num(n.catchRef?.realm) - num(x.realm)), ref: num(n.catchRef?.realm), active: num(n.active, 1),
      reports: S.defense ? [S.defense] : [],
      done: { lecture: Boolean(n.thrones?.lectured), warDaily: Boolean(n.war?.claimedToday), mentor: Boolean(n.mentor?.askedToday) },
    };
  }
  const real = settle ? settleLocal(x, ctx, t) : x;
  const c = structuredClone(real);
  const out = {
    net: false, x: real, t,
    thrones: WL.throneStatus(c, t), throneDefense: null,
    arena: WL.arenaStatus(c, t), arenaFoes: WL.arenaFoes(c, t),
    jie: WL.jieStatus(c, t), proj: WL.projStatus(c, t), war: WL.warStatus(c, t), mentor: WL.mentorStatus(c, t),
  };
  const ci = X.catchupInfo(real, t);
  out.gap = ci.gap; out.ref = ci.ref; out.active = 1;
  // 工程换轮后奇观等级变了：抄回仙身（丹器秘境读 x.wonders）
  if (settle && typeof ctx.withXian === 'function' && !sameLevels(out.proj.levels, real.wonders)) {
    ctx.withXian((xx) => { WL.projStatus(xx, t); });
    const fresh = ctx.readMeta?.()?.xian;
    if (fresh) { X.normalizeXian(fresh); out.x = fresh; }
  }
  out.reports = Array.isArray(out.thrones.reports) ? out.thrones.reports : [];
  out.done = { lecture: Boolean(out.thrones.lectured), warDaily: Boolean(out.war.claimedToday), mentor: Boolean(out.mentor.askedToday) };
  return out;
}

/** 能挑哪几席：照引擎 throneTargets，用状态里的「我的席位」拼一个只有我的世界去问（导出给测试对照）。 */
export function thTargets(th, law) {
  const seats = {};
  if (th.mine) { seats[th.mine.law] = Array(THRONE_SEATS).fill(null); seats[th.mine.law][th.mine.i] = { id: 'me' }; }
  return W.throneTargets({ thrones: { seats } }, { id: 'me' }, law);
}

// =====================================================================
// 小零件
// =====================================================================
const stats = (rows) => `<div class="xw-stats">${rows.filter(Boolean).map(([k, v, cls]) => `<div class="${cls || ''}"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
const why = (s) => (s ? `<p class="xw-why">${s}</p>` : '');
const rules = (items) => `<details class="xw-rules"><summary>怎么玩</summary>${list(items)}</details>`;
const refreshText = (t) => `${leftText(toMidnight(t))}后刷新`;
/** 小图标（12×12 像素）。 */
const ICO = {
  seat: px(R(5, 1, 2, 1, '#ffe699') + R(3, 2, 6, 1, '#e6b95c') + R(2, 3, 8, 1, '#c99a45') + R(4, 4, 4, 4, '#9c7c3c') + R(5, 5, 2, 2, '#ffe699') + R(2, 8, 8, 1, '#c99a45') + R(1, 9, 10, 2, '#7a5a24')),
  arena: px(R(1, 1, 2, 2, '#cfeaff') + R(3, 3, 2, 2, '#9fe8ff') + R(5, 5, 2, 2, '#6cb4db') + R(9, 1, 2, 2, '#f07660') + R(7, 3, 2, 2, '#d44d38') + R(2, 8, 3, 1, '#c6bea8') + R(7, 8, 3, 1, '#c6bea8') + R(1, 9, 2, 2, '#8e99ad') + R(9, 9, 2, 2, '#8e99ad')),
  jie: px(R(6, 0, 2, 3, '#ffe699') + R(4, 3, 3, 2, '#ffe699') + R(5, 5, 4, 1, '#e6b95c') + R(6, 6, 2, 2, '#e6b95c') + R(4, 8, 3, 1, '#c99a45') + R(3, 9, 2, 2, '#9c7c3c')),
  proj: px(R(5, 1, 2, 1, '#ffe699') + R(3, 2, 6, 1, '#e6b95c') + R(1, 3, 10, 1, '#c99a45') + R(2, 4, 1, 5, '#9c7c3c') + R(5, 4, 2, 5, '#9c7c3c') + R(9, 4, 1, 5, '#9c7c3c') + R(1, 9, 10, 2, '#7a5a24')),
  war: px(R(2, 1, 1, 10, '#c6bea8') + R(3, 1, 6, 1, '#f07660') + R(3, 2, 7, 2, '#d44d38') + R(3, 4, 6, 1, '#f07660') + R(1, 10, 4, 1, '#7a5a24')),
  mentor: px(R(3, 1, 2, 2, '#efe4c8') + R(2, 3, 4, 4, '#58b98a') + R(3, 7, 1, 3, '#2f7a58') + R(5, 7, 1, 3, '#2f7a58') + R(8, 4, 2, 2, '#efe4c8') + R(7, 6, 4, 3, '#6cb4db') + R(8, 9, 1, 2, '#2a4a66') + R(10, 9, 1, 2, '#2a4a66')),
};
const head = (ico, title, sub, tag = '') => `<div class="xw-head">${ico}<div><b>${title}</b><span>${sub}</span></div>${tag ? `<em>${tag}</em>` : ''}</div>`;

/** 页头：全服还是单机。 */
function modeLine(x, ctx, d) {
  const online = ctx.isOnline(x);
  if (d?.net) {
    const err = S_(ctx).netErr;
    return `<p class="xw-mode is-net">全服 · 真人和残影同场${ctx.myNo(x) ? ` · 玩家号 ${ctx.escapeHtml(String(ctx.myNo(x)))}` : ''}</p>`
      + (err ? `<div class="xw-neterr"><span>刚才没连上：${ctx.escapeHtml(err)}</span>${btn('重连', 'world.reload', '', { style: 'ghost', disabled: ctx.ui.busy })}${btn('先看单机', 'world.local', '', { style: 'ghost' })}</div>` : '');
  }
  return `<p class="xw-mode">单机 · 残影代打${online ? `<span class="xw-mode-btn">${btn('回全服', 'world.goNet', '', { style: 'ghost', disabled: ctx.ui.busy })}</span>` : ''}</p>`;
}
/** 联网但全服数据还没到（或出错）。 */
function netWait(x, ctx) {
  const err = ctx.ui.net?.error || S_(ctx).netErr || '';
  return `<p class="xw-mode is-net">全服</p>${card('天下', err ? '连不上' : '连接中', `
    <p>${err ? `全服数据取不到：${ctx.escapeHtml(err)}` : '正在取全服的圣位、擂台、天劫、工程和道统……'}</p>
    ${foot(err ? '可以先看单机，残影代打，规则一样。' : '', btn('重连', 'world.reload', '', { style: 'outline', disabled: ctx.ui.busy }) + (err ? btn('先看单机', 'world.local', '', { style: 'ghost' }) : ''))}`)}`;
}

/** 没到开放境界：整页只放一张说明。 */
const realmText = (r) => `${X.XIAN_REALMS[Math.max(0, Math.min(X.XIAN_REALMS.length - 1, num(r)))]?.name || ''}境`;
let viewOnline = false; // view() 每次画之前设好：联网时开放条件按服务器核定的境界说
function lockedCard(x, title, key, intro, gets) {
  const need = WORLD_MIN_REALM[key];
  const mine = effRealm(x, viewOnline);
  const note = viewOnline && mine < num(x.realm) ? `神庭按你的上线时长核定为${realmText(mine)}（本机是${realmText(x.realm)}），` : `你现在是${realmText(mine)}，`;
  return card(title, `${realmText(need)}开放`, `
    <p>${intro}</p>
    ${list([`能得：${gets}`, `${note}修到${realmText(need)}就开放。`])}`, 'is-locked');
}
const timeText = (at) => new Date(num(at) + 8 * X.HOUR).toISOString().slice(5, 16).replace('-', '月').replace('T', '日 ');
function reportText(r) {
  const seat = num(r.seat) === 0 ? '道尊' : `第 ${num(r.seat)} 席`;
  return `${timeText(r.at)} · ${r.foe || '残影'}来挑你的${lawName(r.law)}${seat}，${r.win ? '你守住了' : r.now != null ? `你没守住，退到第 ${r.now} 席` : '你没守住，离开了圣位'}`;
}

// =====================================================================
// 十道圣位
// =====================================================================
function throneView(x, d, ctx) {
  const S = S_(ctx);
  const esc = ctx.escapeHtml;
  const t = d.t;
  const th = d.thrones;
  if (!th.unlocked) return lockedCard(x, '十道圣位', 'throne', '十道法则各有十个圣位：1 位道尊、9 位护道圣使。以这道为主修、法则圆满就能去争，挑下哪席坐哪席。', '圣位称号（守道者、护道真君、万古道主）；道尊每天给同道讲道');
  const main = X.daoOf(x).main;
  const net = d.net;
  const law = LAW_BY_ID[S.thLaw] ? S.thLaw : (th.mine?.law || main);
  const L = th.laws.find((q) => q.id === law) || th.laws[0];
  const targets = thTargets(th, law);
  const seatSel = Number.isInteger(S.thSeat) && S.thSeat >= 0 && S.thSeat < THRONE_SEATS ? S.thSeat : (targets.length ? Math.max(...targets) : (th.mine?.law === law ? th.mine.i : THRONE_SEATS - 1));
  // 我的圣位
  let mineHtml;
  if (th.mine) {
    const seat = th.laws.find((q) => q.id === th.mine.law)?.seats[th.mine.i];
    const weeks = seat?.since ? Math.max(0, (t - seat.since) / (7 * X.DAY)) : 0;
    const decay = Math.min(THRONE_DECAY.max, Math.max(0, Math.floor(weeks) - THRONE_DECAY.after) * THRONE_DECAY.step);
    mineHtml = `<p>你坐在<b class="xw-hl">${lawName(th.mine.law)}${th.mine.i === 0 ? '道尊' : `第 ${th.mine.i} 席护道圣使`}</b>，这一任已坐 ${Math.floor(weeks)} 周。${decay > 0 ? `连任太久，守席时战力 -${pct(decay)}。` : `连任满 ${THRONE_DECAY.after} 周后每周 -${pct(THRONE_DECAY.step)}（最多 -${pct(THRONE_DECAY.max)}）。`}</p>`;
  } else mineHtml = '<p>你还没有圣位。挑下哪一席就坐哪一席，每人只占一席。</p>';
  const nextTitle = THRONE_TITLES.find((q) => q.weeks > th.title.weeks);
  const reps = (d.reports || []).slice().reverse();
  const latest = reps[0];
  const defHtml = reps.length ? `<p class="xw-sub">守位战报</p><ul class="xk-list">${reps.map((r) => `<li class="${r.win ? 'is-ok' : 'is-bad'}">${esc(reportText(r))}</li>`).join('')}</ul>
    ${latest && (latest.play || latest.log) ? foot('', btn('看回放', 'world.thReplay', '', { style: 'ghost' })) : ''}` : '';
  const top = card('我的圣位', `今日挑战 ${th.left}/${THRONE_DAILY}`, `
    ${head(ICO.seat, th.title.name ? `称号 · ${th.title.name}` : '十道圣位', `累计坐席 ${th.title.weeks} 周${nextTitle ? ` · 满 ${nextTitle.weeks} 周得「${nextTitle.name}」` : ' · 称号已到顶'}`)}
    <p>十道法则各有十个圣位：1 位道尊、9 位护道圣使。挑下哪席坐哪席，坐得越久称号越高，道尊还能天天给同道讲道。</p>
    ${mineHtml}${defHtml}
    ${th.mine ? tip('每 8 小时会有下一席的残影来挑你一次；输了往下退一席。') : ''}
    ${th.left <= 0 ? why(`今天的 ${THRONE_DAILY} 次挑战用完了，${refreshText(t)}。`) : ''}`);
  // 讲道
  const mainSeat0 = th.laws.find((q) => q.id === main)?.seats[0];
  const lecExp = mainSeat0?.real ? THRONE_LECTURE.real : THRONE_LECTURE.npc;
  const lecture = card('道尊讲道', d.done.lecture ? '今日已听' : '每天一次', `
    <p>你的主修是${lawName(main)}。${lawName(main)}道尊${mainSeat0 ? `是 ${esc(mainSeat0.name)}${mainSeat0.real ? '（真人）' : ''}` : ''}，听一次${lawName(main)}领悟 +${lecExp}（真人道尊讲 ${THRONE_LECTURE.real}，残影讲 ${THRONE_LECTURE.npc}）。</p>
    ${foot(d.done.lecture ? refreshText(t) : '', btn(d.done.lecture ? '今天听过了' : '听讲道', net ? 'world.thLectureNet' : 'world.thLecture', '', { disabled: d.done.lecture || ctx.ui.busy }))}`);
  // 十道
  const chips = th.laws.map((q) => {
    const lv = num(x.laws?.[q.id]);
    const cls = [q.id === law ? 'is-on' : '', q.eligible.ok ? '' : 'is-off', th.mine?.law === q.id ? 'is-mine' : ''].join(' ');
    return `<button type="button" class="xw-chip ${cls}" data-act="world.thLaw" data-arg="${q.id}"><b>${q.name}</b><span>${X.XIAN_LAW_STAGES[lv] || ''}${th.mine?.law === q.id ? ' · 我' : ''}</span></button>`;
  }).join('');
  const tile = (s) => {
    const cls = [s.i === seatSel ? 'is-on' : '', s.me ? 'is-me' : '', s.real ? 'is-real' : '', targets.includes(s.i) ? 'is-can' : ''].join(' ');
    return `<button type="button" class="xw-seat ${s.i === 0 ? 'is-zun' : ''} ${cls}" data-act="world.thSeat" data-arg="${s.i}"><small>${s.i === 0 ? '道尊' : `第 ${s.i} 席`}</small><b>${s.me ? '你' : esc(s.name)}</b></button>`;
  };
  const seats = L.seats;
  const sel = seats[seatSel];
  let reason = '';
  if (!L.eligible.ok) reason = esc(L.eligible.reason);
  else if (law !== main) reason = `争${lawName(law)}圣位要以${lawName(law)}为主修。`;
  else if (sel.me) reason = '这是你自己的席位。';
  else if (!targets.includes(seatSel)) reason = th.mine?.law === law ? (th.mine.i === 0 ? '你已是道尊。' : `你在这一道第 ${th.mine.i} 席，只能往上挑三席以内。`) : '外人先从第 1～9 席挑起，道尊要从前三席挑上去。';
  else if (th.left <= 0) reason = `今天的挑战用完了，${refreshText(t)}。`;
  const can = !reason;
  const weeksHeld = sel.since ? Math.floor(Math.max(0, t - sel.since) / (7 * X.DAY)) : 0;
  const detail = foeRow({
    top: seatSel === 0 ? '道尊' : '圣使', big: seatSel === 0 ? '尊' : seatSel,
    name: `${sel.me ? '你' : esc(sel.name)}${sel.real && !sel.me ? '<i class="xian-real">真人</i>' : ''}`,
    sub: sel.real ? `坐了 ${weeksHeld} 周` : seatSel === 0 ? '残影，比第九席强三成' : '残影守席，越往上越强',
    button: btn('挑战', net ? 'world.thFightNet' : 'world.thFight', `${law}:${seatSel}`, { style: 'outline', disabled: !can || ctx.ui.busy }),
  });
  const board = card(`${L.name} · 圣位`, L.eligible.ok ? '够格' : '不够格', `
    <div class="xw-chips">${chips}</div>
    <div class="xw-seats">${tile(seats[0])}<div class="xw-seat-grid">${seats.slice(1).map(tile).join('')}</div></div>
    ${detail}${why(reason)}
    ${law !== main ? foot(`你现在主修${lawName(main)}。`, gotoBtn('换道谱', 'craft', 'daopu')) : ''}
    ${rules([
      `每道 1 位道尊 + ${THRONE_SEATS - 1} 位护道圣使；要以这道为主修才能争。`,
      '这道要圆满才能争；道祖境以上要入道。',
      '外人挑第 1～9 席；已在这道的只能往上挑三席以内。赢了换位，原来的人往下挪一席。',
      `连任满 ${THRONE_DECAY.after} 周后每周战力 -${pct(THRONE_DECAY.step)}，最多 -${pct(THRONE_DECAY.max)}。`,
      `累计坐满 ${THRONE_TITLES.map((q) => `${q.weeks} 周得「${q.name}」`).join('，')}。`,
    ])}`);
  return top + lecture + board;
}

// =====================================================================
// 论道擂台
// =====================================================================
function orderOf(S) { const o = Array.isArray(S.arOrder) && S.arOrder.length === 3 && new Set(S.arOrder).size === 3 ? S.arOrder : [0, 1, 2]; return o; }
const beats = (a, b) => RING_COUNTER[a] === b;
/** 按对手亮出来的两套，挑克制最多的排法。 */
function autoOrder(mine, foeShow) {
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  let best = perms[0], bs = -99;
  for (const p of perms) {
    let s = 0;
    for (let k = 0; k < 3; k++) { const f = foeShow[k]; if (!f) continue; const m = mine[p[k]]; if (beats(m, f)) s += 1; if (beats(f, m)) s -= 1; }
    if (s > bs) { bs = s; best = p; }
  }
  return best;
}
function arenaView(x, d, ctx) {
  const S = S_(ctx);
  const esc = ctx.escapeHtml;
  const t = d.t;
  const ar = d.arena;
  if (!ar.unlocked) return lockedCard(x, '论道擂台', 'arena', '和积分相近的人斗法论道，赢了加分升段。七个段位，凌霄段起打三对三田忌赛马。', '每场论道玉（换器魂、丹方残页、器图残卷、龙血藤），季末按段位再发');
  const net = d.net;
  const team = Boolean(ar.team);
  const teamWait = Boolean(ar.tier.team) && !team;
  const next = ARENA_TIERS[ar.tier.i + 1];
  const dayInSeason = cnDayOf(t) % ERA_DAYS;
  const lineup = WL.lineupLaws(x);
  const main = X.daoOf(x).main;
  // 头
  const top = card(`论道擂台 · ${esc(ar.tier.name)}`, `今日 ${ARENA_DAILY - ar.left}/${ARENA_DAILY}`, `
    ${head(ICO.arena, `${fmt(ar.pts)} 分`, next ? `离「${next.name}」还差 ${fmt(next.min - ar.pts)} 分` : '已到最高段位', `第 ${num(ar.season) + 1} 季`)}
    <p>和积分相近的人斗法论道，赢了加分升段，每场都得论道玉，季末按段位再发一笔。</p>
    ${bar(next ? ar.pts - ar.tier.min : 1, next ? next.min - ar.tier.min : 1)}
    ${stats([['胜负', `${fmt(ar.w)} 胜 ${fmt(ar.l)} 负`], ['论道玉', fmt(ar.yu)], ['本季还剩', `${ERA_DAYS - dayInSeason} 天`]])}
    <p class="xw-rule">本周环境：<b>${esc(ar.rule.name)}</b> · ${esc(ar.rule.desc)}</p>
    ${ar.seasonEnd ? foot(`上一季你打到「${esc(ARENA_TIERS[ar.seasonEnd.tier]?.name || '')}」，可领 ${20 * (num(ar.seasonEnd.tier) + 1)} 论道玉。`, btn('领季末奖', net ? 'world.arSeasonNet' : 'world.arSeason', '', { disabled: ctx.ui.busy })) : ''}
    ${ar.left <= 0 ? why(`今天的 ${ARENA_DAILY} 场打完了，${refreshText(t)}。`) : ''}`);
  // 上一场结果
  const last = S.arLast;
  const lastHtml = last ? card('上一场', last.win ? '胜' : '负', `
    <p class="${last.win ? 'xw-ok' : 'xw-bad'}">对 ${esc(last.foe)}：${last.bouts.length > 1 ? `${last.bouts.filter((b) => b.win).length} 比 ${last.bouts.filter((b) => !b.win).length}，` : ''}${last.win ? '赢了' : '输了'}，积分 ${last.delta >= 0 ? '+' : ''}${last.delta}，论道玉 +${last.yu}。</p>
    ${last.bouts.length > 1 ? `<div class="xw-bouts">${last.bouts.map((b, k) => `<div class="xw-bout ${b.win ? 'is-ok' : 'is-bad'}"><span>第${'一二三'[k]}场</span><b>${esc(b.me)} 对 ${esc(b.foe)}</b><em>${b.win ? '胜' : '负'}</em>${btn(`看第${'一二三'[k]}场`, 'world.arBout', k, { style: 'ghost' })}</div>`).join('')}</div>` : foot('', btn('再看一遍', 'world.arBout', 0, { style: 'ghost' }))}`) : '';
  // 对手
  const foes = d.arenaFoes;
  const pick = team && foes.some((f) => f.id === S.arPick) ? S.arPick : null;
  const rows = foes.map((f) => foeRow({
    top: esc(f.tier), big: fmt(f.pts),
    name: `${esc(f.name)}${f.puppet ? '' : '<i class="xian-real">真人</i>'}`,
    sub: `亮出：${f.show.map(esc).join('、')}`,
    cls: f.id === pick ? 'xw-pick' : '',
    button: team
      ? btn(f.id === pick ? '排阵中' : '排阵', 'world.arPick', f.id, { style: 'outline', disabled: ar.left <= 0 })
      : btn('论道', net ? 'world.arFightNet' : 'world.arFight', f.id, { style: 'outline', disabled: ar.left <= 0 || ctx.ui.busy }),
  })).join('');
  let orderHtml = '';
  if (team && pick) {
    const foe = foes.find((f) => f.id === pick);
    const fIds = foe.show.map((n) => lawIdByName(n));
    const ord = orderOf(S);
    const rowsO = [0, 1, 2].map((k) => {
      const m = lineup[ord[k]];
      const f = fIds[k];
      const hint = !f ? '<em>对手藏着</em>' : beats(m, f) ? '<em class="is-good">你克他</em>' : beats(f, m) ? '<em class="is-bad">他克你</em>' : '<em>不相克</em>';
      return `<div class="xw-ord"><span>第${'一二三'[k]}场</span><b class="xw-foe-law">${f ? lawName(f) : '？'}</b><i>对</i><button type="button" class="xw-mine${S.arSel === k ? ' is-on' : ''}" data-act="world.arSwap" data-arg="${k}">${lawName(m)}</button>${hint}</div>`;
    }).join('');
    orderHtml = card('排出场顺序', '三局两胜', `
      <p>对手亮了前两场的主修，第三场藏着。点你的两张道谱对调顺序：拿克制的去打，把弱的那套送去第三场碰运气，这就是田忌赛马。</p>
      <div class="xw-order">${rowsO}</div>
      ${foot(S.arSel != null ? '再点一张，和它对调' : '', btn('按克制排', 'world.arAuto', pick, { style: 'ghost' }) + btn('开打', net ? 'world.arFightNet' : 'world.arFight', pick, { disabled: ar.left <= 0 || ctx.ui.busy }))}`);
  }
  const foesCard = card(team ? '今日对手 · 三对三' : '今日对手 · 一对一', `还能打 ${ar.left} 场`, `
    <p>${team ? '你已到凌霄段，打三对三：备三套主修不同的道谱，三局两胜。先点「排阵」。' : teamWait ? `你的段位已到凌霄，但${realmText(WORLD_MIN_REALM.team)}才打三对三，眼下还是一对一，出主修${lawName(main)}。` : `凡尘到登云是一对一，你出主修${lawName(main)}。凌霄段（${ARENA_TIERS[ARENA_TEAM_TIER].min} 分）且${realmText(WORLD_MIN_REALM.team)}起改打三对三。`}赢一场 +3 论道玉，输了也 +1。</p>
    ${rows || empty('今天没有对手')}`);
  // 三套道谱
  const draft = Array.isArray(S.luDraft) ? S.luDraft : null;
  const luChips = draft ? `<div class="xw-chips">${LAWS.map((l) => `<button type="button" class="xw-chip${draft.includes(l.id) ? ' is-on' : ''}" data-act="world.luPick" data-arg="${l.id}"><b>${l.name}</b><span>${X.XIAN_LAW_STAGES[num(x.laws?.[l.id])] || ''}${draft.includes(l.id) ? ` · 第${'一二三'[draft.indexOf(l.id)]}套` : ''}</span></button>`).join('')}</div>
    ${foot(`已选 ${draft.length}/3`, btn('取消', 'world.luEdit', '', { style: 'ghost' }) + btn('定下', 'world.lineup', draft.join(','), { disabled: draft.length !== 3 }))}` : foot('', btn('换三套', 'world.luEdit', '', { style: 'outline' }));
  const luCard = card('我的三套道谱', team ? '三对三用' : `凌霄段且${realmText(WORLD_MIN_REALM.team)}起用`, `
    <p>三套主修：${lineup.map(lawName).join('、')}。辅修和神通照你现在的道谱。${net ? '换了会同步到全服。' : ''}</p>${luChips}`);
  // 论道玉
  const shop = card('论道玉换东西', `有 ${fmt(ar.yu)} 块`, `<div class="xw-shop">${ar.shop.map((it) => `<div class="xw-shop-row">${gainRow(it.give)}<b>${esc(it.name)}</b><span>${it.cost} 玉</span>${btn('换', net ? 'world.arBuyNet' : 'world.arBuy', it.id, { style: 'outline', disabled: ar.yu < it.cost || ctx.ui.busy })}</div>`).join('')}</div>
    ${rules([
      `七个段位：${ARENA_TIERS.map((q) => q.name).join('、')}。每天 ${ARENA_DAILY} 场。`,
      '赢了 +24 分左右（打比你高的多拿），输了最多 -16 分。',
      `${ERA_DAYS} 天一季，季末按段位发论道玉（每高一段多 20），积分减半。`,
      '对手是积分相近的真人，人不够用论道傀儡补。你守擂输了一天最多被扣三次分。',
      '每周换一条环境规则，影响所有人。',
    ])}`);
  return top + lastHtml + orderHtml + foesCard + luCard + shop;
}

// =====================================================================
// 纪元天劫
// =====================================================================
function jieView(x, d, ctx) {
  const esc = ctx.escapeHtml;
  const j = d.jie;
  if (!j.unlocked) return lockedCard(x, '纪元天劫', 'jie', `每 ${ERA_DAYS} 天降一次纪元天劫，大家一起打劫主的一管血，开 ${JIE_OPEN_DAYS} 天；每天换一个弱点，主修对上伤害翻倍。`, '每次攻打得道韵精粹；斩下劫主按出力分仙晶、器魂、丹方残页、道韵精粹');
  const t = d.t;
  const net = d.net;
  const main = X.daoOf(x).main;
  const ph = JIE_PHASES.findIndex((p) => p.id === j.phase?.id);
  const phases = `<div class="xw-phases">${JIE_PHASES.map((p, i) => `<div class="${i === ph ? 'is-on' : i < ph ? 'is-past' : ''}"><b>${p.name}</b><span>${esc(p.desc)}</span></div>`).join('')}</div>`;
  const counter = Object.keys(RING_COUNTER).find((q) => RING_COUNTER[q] === j.weak) || null;
  const best = [[j.weak, 2.5], ...(counter ? [[counter, 1.8]] : [])];
  const mulNow = num(j.mul, 1);
  const good = main === j.weak || main === counter;
  const sug = `今天的弱点是<b class="xw-hl">${esc(j.weakName)}</b>：主修${lawName(j.weak)}伤害 ×2.5${counter ? `，主修${lawName(counter)}（克${lawName(j.weak)}）×1.8` : ''}。`
    + `你主修${lawName(main)}，${good ? '正对上弱点。' : '没对上弱点。'}`
    + best.map(([q]) => `${lawName(q)}你是「${X.XIAN_LAW_STAGES[num(x.laws?.[q])] || ''}」`).join('，') + '。';
  let reason = '';
  const nextIn = num(j.nextOpen);
  if (!j.open) reason = `这一届已经闭劫，${nextIn} 天后开第 ${num(j.era) + 2} 届。${j.canClaim ? '先把本届奖励领了。' : j.myDmg > 0 ? '本届奖励已领。' : ''}`;
  else if (j.killed) reason = '劫主已经被斩了，等这一届七天过完领奖。';
  else if (j.left <= 0) reason = `今天的 ${JIE_DAILY} 次打完了，${refreshText(t)}。`;
  const share = j.max > 0 ? j.myDmg / j.max : 0;
  const main_ = card(`第 ${num(j.era) + 1} 届纪元天劫`, j.open ? `开劫第 ${num(j.day) + 1}/${JIE_OPEN_DAYS} 天` : '已闭劫', `
    ${head(ICO.jie, esc(j.boss?.name || '劫主'), `劫主主修${lawName(j.boss?.law)} · ${d.net ? `全服 ${fmt(d.active)} 人共一管血` : '单机：你一个人一管血'}`, j.killed ? '已斩' : esc(j.phase?.name || ''))}
    <p>每 ${ERA_DAYS} 天降一次纪元天劫，${d.net ? '全服' : '你'}一起打劫主的一管血，开 ${JIE_OPEN_DAYS} 天。斩下劫主，闭劫后按出力分奖。</p>
    ${bar(j.hp, j.max)}<p class="xw-num">劫血 ${fmt(j.hp)} / ${fmt(j.max)}</p>
    ${phases}
    ${j.open ? `<p>${sug}</p>` : ''}
    ${!good && j.open && !j.killed ? foot('想多打伤害，先换主修再来。', gotoBtn('换道谱', 'craft', 'daopu')) : ''}
    ${stats([['我的出力', fmt(j.myDmg)], ['占全血', pct(share, 1)], ['我的倍率', `×${mulNow.toFixed(2)}`], j.open ? ['今日', `${JIE_DAILY - num(j.left)}/${JIE_DAILY}`] : null])}
    ${foot(j.open && !j.killed ? `每次打 10 回合，打一次得道韵精粹${j.phase?.id === 'zhan' ? '；斩劫阶段撑满回合伤害 ×1.3' : ''}` : '',
      (j.canClaim ? btn('领天劫奖', net ? 'world.jieClaimNet' : 'world.jieClaim', '', { disabled: ctx.ui.busy }) : '')
      + btn('攻打劫主', net ? 'world.jieHitNet' : 'world.jieHit', '', { disabled: Boolean(reason) || ctx.ui.busy }))}
    ${why(reason)}
    ${rules([
      `每 ${ERA_DAYS} 天一届，开 ${JIE_OPEN_DAYS} 天，每天 ${JIE_DAILY} 次。`,
      '劫血分三段：破壳（劫主有劫壳，要破盾）→ 镇煞（会回血，要禁疗）→ 斩劫（降劫雷，撑满回合伤害 ×1.3）。',
      '每天换一个弱点：主修正是弱点 ×2.5，主修克弱点 ×1.8。御劫大阵每级再 +5%。',
      '斩了劫主：仙晶、器魂 3、丹方残页 2、道韵精粹 10～50（按出力）。没斩：保底仙晶和道韵精粹 5。闭劫后领。',
    ])}`);
  return main_;
}

// =====================================================================
// 八司工程
// =====================================================================
/** 捐的是「用不完的」：每样留下一份底子，多出来的才捐。 */
const KEEP = { xianjing: 3000, xingsha: 60, daoyun: 400, danfang: 40, qitu: 20 };
const KEEP_TIER = 30;
function surplus(x) {
  const r = x.craft?.res || {};
  const give = {};
  for (const [k, v] of Object.entries(r)) {
    const keep = KEEP[k] != null ? KEEP[k] : /^(cao|jin)\d$/.test(k) || k.startsWith('fu_') ? KEEP_TIER : null;
    if (keep == null) continue;
    const n = Math.floor(num(v)) - keep;
    if (n > 0) give[k] = Math.min(100000, n);
  }
  return W.donateValue(give) > 0 ? give : {};
}
function projView(x, d, ctx) {
  const esc = ctx.escapeHtml;
  const p = d.proj;
  if (!p.unlocked) return lockedCard(x, '八司工程', 'proj', `${PROJ_DAYS} 天一轮，大家投票选一座奇观来修，再捐用不完的材料换功勋。八座奇观各 10 级，加成对所有人生效。`, '功勋回道韵精粹；奇观加成（成丹率、炼器率、秘境收获、天劫伤害等）');
  const t = d.t;
  const net = d.net;
  const triple = X.rankOf(x) <= 3;
  const lv = p.levels || {};
  const cyc = `<p class="xw-num">第 ${num(p.cycle) + 1} 轮 · 第 ${num(p.day) + 1}/${PROJ_DAYS} 天 · ${p.voting ? '投票中' : '捐材料'}</p>`;
  let body;
  if (!(p.options || []).length && !p.chosen) {
    body = card('本轮工程', '已修满', cyc + empty('八座奇观都修到 10 级了。'));
  } else if (p.voting) {
    const opts = p.options.map((o) => foeRow({
      top: `${num(lv[o.id])} 级`, big: fmt(o.votes), name: esc(o.name), sub: esc(o.desc),
      cls: p.voted === o.id ? 'xw-pick' : '',
      button: btn(p.voted === o.id ? '已投' : p.voted ? '改投' : '投这项', net ? 'world.pjVoteNet' : 'world.pjVote', o.id, { style: 'outline', disabled: p.voted === o.id || ctx.ui.busy }),
    })).join('');
    body = card('投票选工程', `投票还剩 ${PROJ_VOTE_DAYS - p.day} 天`, `
      ${head(ICO.proj, '八司工程', '十四天一轮，大家一起修一座奇观')}${cyc}
      <p>这一轮三选一，票多的开工。${triple ? '你是三品以上官员，一票算三票。' : '三品以上官员一票算三票，你的一票算一票。'}${p.voted ? `你投了${esc(WONDERS.find((q) => q.id === p.voted)?.name || '')}，还能改。` : ''}</p>
      <div class="xw-list">${opts}</div>`);
  } else {
    const give = surplus(x);
    const val = W.donateValue(give);
    const c = p.chosen;
    body = card(`开工 · ${esc(c?.name || '')}`, `本轮还剩 ${PROJ_DAYS - p.day} 天`, `
      ${head(ICO.proj, `${esc(c?.name || '')} · 现 ${num(lv[c?.id])} 级`, esc(c?.desc || ''))}${cyc}
      ${bar(p.have, p.need)}<p class="xw-num">功勋 ${fmt(p.have)} / ${fmt(p.need)}${p.have >= p.need ? ' · 已完工' : ''}</p>
      <p>捐你用不完的材料换功勋，每 ${W.DONATE_DAOYUN_PER} 功勋回 1 道韵精粹。完工这座奇观 +1 级，没完工只 +0.5 级。你这轮捐了 ${fmt(p.mine)} 功勋。</p>
      ${val > 0 ? `<p>这次会捐：</p>${gainRow(give)}<p class="xw-num">约 ${fmt(val)} 功勋，回道韵精粹 ${Math.floor(val / W.DONATE_DAOYUN_PER)}</p>` : ''}
      ${foot(`只捐超出部分：仙晶留 ${fmt(KEEP.xianjing)}，星砂留 ${KEEP.xingsha}，道韵精粹留 ${KEEP.daoyun}，丹方留 ${KEEP.danfang}，器图留 ${KEEP.qitu}，各阶药材矿材留 ${KEEP_TIER}，器魂不捐。`,
        btn('捐出多余', net ? 'world.pjGiveNet' : 'world.pjGive', '', { disabled: val <= 0 || ctx.ui.busy }))}
      ${val <= 0 ? why('现在没有用不完的材料。') : ''}`);
  }
  const wonders = card('八座奇观', '各 10 级', `<div class="xw-wonders">${WONDERS.map((w) => `<div class="xw-wonder${p.chosen?.id === w.id ? ' is-on' : ''}"><b>${esc(w.name)}</b><span>${esc(w.desc)}</span><em>${num(lv[w.id])}/10</em>${bar(num(lv[w.id]), 10)}</div>`).join('')}</div>
    ${rules([
      `${PROJ_DAYS} 天一轮：前 ${PROJ_VOTE_DAYS} 天投票，之后捐材料。`,
      '三品以上官员一票算三票。',
      '完工这座奇观 +1 级，没完工 +0.5 级；加成对所有人生效。',
    ])}`);
  return body + wonders;
}

// =====================================================================
// 道统争锋
// =====================================================================
/** 小地图上十二座要塞的位置（百分比）。玄门左上、幽冥右上、散修在下。 */
const FORT_POS = {
  xuanjing: [12, 16], jianbi: [32, 10], leichi: [20, 40], danxia: [38, 30],
  youdu: [88, 16], xuehai: [68, 10], yinguo: [80, 40], xukong: [62, 30],
  sanxiu: [50, 88], xinghe: [30, 70], guangyin: [70, 70], hundun: [50, 54],
};
const ROADS = [['xuanjing', 'jianbi'], ['xuanjing', 'leichi'], ['jianbi', 'danxia'], ['leichi', 'danxia'], ['jianbi', 'xuehai'], ['danxia', 'xukong'], ['danxia', 'hundun'],
  ['youdu', 'xuehai'], ['youdu', 'yinguo'], ['xuehai', 'xukong'], ['yinguo', 'xukong'], ['xukong', 'hundun'], ['leichi', 'xinghe'], ['yinguo', 'guangyin'],
  ['sanxiu', 'xinghe'], ['sanxiu', 'guangyin'], ['xinghe', 'hundun'], ['guangyin', 'hundun']];
function warMap(war, sel, myFac) {
  const W_ = 160, H_ = 100;
  const pt = (id) => [FORT_POS[id][0] * W_ / 100, FORT_POS[id][1] * H_ / 100];
  // 地面：像素格子、三块地界
  let ground = '';
  for (let y = 0; y < H_; y += 4) for (let x0 = 0; x0 < W_; x0 += 4) {
    const h = ((x0 * 7 + y * 13) % 17);
    if (h === 0) ground += R(x0, y, 2, 2, '#1c2436');
    else if (h === 5) ground += R(x0 + 1, y + 1, 1, 1, '#2a3448');
  }
  const roads = ROADS.map(([a, b]) => { const [x1, y1] = pt(a); const [x2, y2] = pt(b); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="xw-road"/>`; }).join('');
  const svg = `<svg class="xw-map-bg" viewBox="0 0 ${W_} ${H_}" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true"><rect width="${W_}" height="${H_}" fill="#0e1420"/>${ground}${roads}</svg>`;
  const nodes = war.forts.map((f) => {
    const [l, tp] = FORT_POS[f.id] || [50, 50];
    const cls = [`is-${f.owner}`, f.cap ? 'is-cap' : '', f.id === sel ? 'is-on' : '', f.owner === myFac ? 'is-mine' : ''].join(' ');
    return `<button type="button" class="xw-node ${cls}" style="left:${l}%;top:${tp}%" data-act="world.wSel" data-arg="${f.id}"><i><s style="height:${Math.max(0, Math.min(100, num(f.hp)))}%"></s></i><span>${f.name}</span></button>`;
  }).join('');
  return `<div class="xw-map">${svg}${nodes}</div>`;
}
function warView(x, d, ctx) {
  const S = S_(ctx);
  const esc = ctx.escapeHtml;
  const war = d.war;
  if (!war.unlocked) return lockedCard(x, '道统争锋', 'war', `玄门、幽冥、散修三家争十二座要塞。每天 ${WAR_AP} 点战意，驻守自家要塞或攻打别家要塞。`, '攻城得道韵精粹；每天按自家要塞数领仙晶');
  const t = d.t;
  const net = d.net;
  const main = X.daoOf(x).main;
  const fac = war.faction?.id || null;
  const legend = `<div class="xw-legend">${FACTIONS.map((q) => `<span class="is-${q.id}"><i></i>${q.name} ${war.count[q.id]} 座</span>`).join('')}</div>`;
  if (!fac) {
    return card('道统争锋', '先选道统', `
      ${head(ICO.war, '三家争十二座要塞', '选一家入门，每季可换一次')}
      ${warMap(war, null, null)}${legend}
      <p>玄门、幽冥、散修三家各占四座要塞。入门后每天 ${WAR_AP} 点战意：驻守自家要塞，或者攻打别家要塞。每天按自家要塞数领仙晶。</p>
      ${foot('', FACTIONS.map((q) => btn(`入${q.name}`, net ? 'world.wJoinNet' : 'world.wJoin', q.id, { style: 'outline', disabled: ctx.ui.busy })).join(''))}`);
  }
  const forts = war.forts;
  const selId = forts.some((f) => f.id === S.wSel) ? S.wSel
    : (forts.find((f) => f.owner !== fac && !f.cap && f.law === main) || forts.find((f) => f.owner !== fac && !f.cap) || forts[0]).id;
  const f = forts.find((q) => q.id === selId);
  const mineFort = f.owner === fac;
  const envOk = f.law === main;
  const meIn = f.garrison.some((g) => g.me);
  let reason = '';
  if (war.ap <= 0) reason = `今天的战意用完了，${refreshText(t)}。`;
  else if (f.cap && !mineFort) reason = '大本营打不破。';
  const act = mineFort
    ? btn(meIn ? '已在驻守' : '驻守', net ? 'world.wGuardNet' : 'world.wGuard', f.id, { disabled: Boolean(reason) || meIn || ctx.ui.busy })
    : btn('攻城', net ? 'world.wHitNet' : 'world.wHit', f.id, { disabled: Boolean(reason) || ctx.ui.busy });
  const garrison = f.garrison.length
    ? list(f.garrison.map((g) => `${g.me ? '你' : esc(g.name)} · 疲惫 ${pct(num(g.fatigue))}${num(g.fatigue) >= 0.6 ? '（累倒了，不上场）' : ''}`))
    : tip(mineFort ? '没有守军，有人来攻就由守军残影顶上。' : `没有真人守军，由${esc(f.ownerName)}守军残影把守。`);
  const detail = card(`${esc(f.name)}${f.cap ? ' · 大本营' : ''}`, `${esc(f.ownerName)}`, `
    ${stats([['城防', `${fmt(f.hp)}/100`], ['法则环境', esc(f.envName)], ['我的主修', `${lawName(main)}${envOk ? ' +15%' : ''}`]])}
    ${bar(num(f.hp), 100)}
    <p>${mineFort ? `自家要塞。驻守是把你现在的道谱放进来当守军（最多 5 位，一人只守一处），每次用 1 点战意。` : f.cap ? '这是别家的大本营，打不破。' : `攻城：打这里状态最好的守军，赢了城防 -${FORT_HIT}，打到 0 就归你家；输了也让守军累两成。`}这里是${esc(f.envName)}环境，主修${esc(f.envName)}的人战力 +${pct(FORT_ENV)}${envOk ? '，正好是你' : ''}。</p>
    <p class="xw-sub">守军</p>${garrison}
    ${foot(`战意 ${war.ap}/${WAR_AP}`, act)}${why(reason)}`);
  const n = war.count[fac] || 0;
  const top = card(`道统 · ${esc(war.faction.name)}`, `战意 ${war.ap}/${WAR_AP}`, `
    <p>三家道统争十二座要塞。每天 ${WAR_AP} 点战意：驻守自家要塞，或攻打别家要塞；自家要塞越多，每天领的仙晶越多。</p>
    ${warMap(war, selId, fac)}${legend}
    ${tip('点地图上的要塞看详情。方块里的竖条是城防。')}
    ${foot(`自家 ${n} 座要塞，每座每天 50 仙晶（随境界涨）。`, btn(d.done.warDaily ? '今天领过了' : '领要塞俸', net ? 'world.wDailyNet' : 'world.wDaily', '', { disabled: d.done.warDaily || ctx.ui.busy }))}`);
  const others = FACTIONS.filter((q) => q.id !== fac);
  const more = card('改投道统', '每季一次', `
    <p>每一季（${ERA_DAYS} 天）只能换一次道统，换了会撤下你所有的驻守。</p>
    ${foot('', others.map((q) => btn(`改投${q.name}`, net ? 'world.wJoinNet' : 'world.wJoin', q.id, { style: 'ghost', disabled: ctx.ui.busy })).join(''))}
    ${rules([
      `每天 ${WAR_AP} 点战意，驻守或攻城各用 1 点，${refreshText(t)}。`,
      `十二座要塞，三座大本营打不破；每座有一道法则环境，主修对上 +${pct(FORT_ENV)}。`,
      `攻城赢了城防 -${FORT_HIT}，打到 0 易主；每天每座回 10 点城防。`,
      '守军每被打一次累两成，累到六成不上场，每天消两成。',
    ])}`);
  return top + detail + more;
}

// =====================================================================
// 引路
// =====================================================================
function mentorView(x, d, ctx) {
  const esc = ctx.escapeHtml;
  const m = d.mentor;
  const t = d.t;
  const net = d.net;
  const buff = x.craft?.buff?.mentor;
  const realmName = (r) => X.XIAN_REALMS[Math.max(0, Math.min(X.XIAN_REALMS.length - 1, num(r)))]?.name || '';
  const ok = d.gap >= MENTOR.minGap;
  let reason = '';
  if (!ok) reason = `要落后前两成玩家 ${MENTOR.minGap} 境以上才能请。前两成玩家在${realmName(d.ref)}境，你在${realmName(x.realm)}境${d.gap > 0 ? `，只落后 ${d.gap} 境` : '，没有落后'}。`;
  else if (d.done.mentor) reason = `今天已经请过了，${refreshText(t)}。`;
  const ask = card('请引路人', ok ? `落后 ${d.gap} 境` : '不够格', `
    ${head(ICO.mentor, '新人追赶', `每天请一位引路人助战，接下来 ${MENTOR.fights} 场斗法战力 +${pct(MENTOR.pct)}`)}
    ${buff && num(buff.n) > 0 ? `<p class="xw-ok">引路人助战中：还有 ${num(buff.n)} 场 +${pct(num(buff.pct))}。</p>` : ''}
    <p>${net ? '全服会挑一位比你高两境以上的真人来引路，他也会得一点功德。' : '单机没有真人，由引路残影来帮你。'}</p>
    ${foot('', btn(d.done.mentor ? '今天请过了' : '请引路人', net ? 'world.mAskNet' : 'world.mAsk', '', { disabled: Boolean(reason) || ctx.ui.busy }))}${why(reason)}`);
  const titled = Boolean(m.title);
  const give = card('当引路人', titled ? esc(m.title) : `功德 ${fmt(m.merit)}/${m.titleNeed}`, `
    <p>你的境界比新人高两境以上时，新人请引路人可能请到你，每次你得 1 点功德。每点功德换 ${MENTOR.meritDaoyun} 道韵精粹，累计满 ${m.titleNeed} 点得「${MENTOR.title.name}」。</p>
    ${bar(Math.min(m.merit, m.titleNeed), m.titleNeed)}
    ${stats([['累计功德', fmt(m.merit)], ['没换的', fmt(m.unpaid)], ['可换道韵', fmt(Math.max(0, m.unpaid) * MENTOR.meritDaoyun)]])}
    ${foot(net ? '' : '单机没有新人来请你，功德只在联网时攒。', btn('换道韵', net ? 'world.mClaimNet' : 'world.mClaim', '', { disabled: m.unpaid <= 0 || ctx.ui.busy }))}`);
  return ask + give;
}

// =====================================================================
// 红点
// =====================================================================
function dots(x, d) {
  if (!d) return {};
  const th = d.thrones;
  const ar = d.arena;
  const j = d.jie;
  const p = d.proj;
  const war = d.war;
  return {
    throne: Boolean(th.unlocked) && ((th.left > 0 && th.laws.some((q) => q.eligible.ok)) || !d.done.lecture),
    arena: Boolean(ar.unlocked) && (ar.left > 0 || Boolean(ar.seasonEnd)),
    jie: Boolean(j.unlocked) && ((j.open && !j.killed && j.left > 0) || Boolean(j.canClaim)),
    proj: Boolean(p.unlocked) && ((p.voting && !p.voted && (p.options || []).length > 0) || (!p.voting && Boolean(p.chosen) && W.donateValue(surplus(x)) > 0 && p.mine <= 0)),
    war: Boolean(war.unlocked) && Boolean(war.faction) && (war.ap > 0 || !d.done.warDaily),
    mentor: (d.gap >= MENTOR.minGap && !d.done.mentor) || d.mentor.unpaid > 0,
  };
}
function safeSnap(x, ctx) { try { return snap(x, ctx, { settle: false }); } catch { return null; } }

// =====================================================================
// 联网动作
// =====================================================================
async function fetchWorld(ctx) {
  const S = S_(ctx);
  let r;
  try { r = await ctx.online.api('GET', '/v1/xian/world'); } catch (e) { S.netErr = e?.message || '连不上'; throw e; }
  S.net = r;
  S.netErr = '';
  if (r?.throneDefense) S.defense = { ...r.throneDefense, at: ctx.now() };
  // 奇观等级、新人追赶的参照境界写回仙身（丹器秘境、道行加速都读这两样）
  ctx.withXian?.((x) => {
    if (r?.proj?.levels) x.wonders = { ...r.proj.levels };
    if (r?.catchRef && Number.isFinite(Number(r.catchRef.realm))) x.catchRef = { realm: Number(r.catchRef.realm), at: Number(r.catchRef.at) || ctx.now() };
  });
  return r;
}
/** 发一个动作：成功后入账（apply），再刷新全服数据。 */
async function post(ctx, feature, action, args, apply) {
  let r;
  try { r = await ctx.online.api('POST', '/v1/xian/world', { feature, action, args: args || {} }); } catch (e) { S_(ctx).netErr = e?.message || '连不上'; throw e; }
  if (!r || r.ok === false) return r || { ok: false, reason: '没办成' };
  if (apply) ctx.withXian((x) => apply(x, r));
  try { await fetchWorld(ctx); } catch (e) { S_(ctx).netErr = e?.message || '连不上'; /* 刷新失败就先用旧的 */ }
  return r;
}
const giveGot = (x, r) => { if (r.got) r.got = X.addRes(x, r.got); };

// =====================================================================
// 页面
// =====================================================================
const SUBS = [['throne', '十道圣位'], ['arena', '论道擂台'], ['jie', '纪元天劫'], ['proj', '八司工程'], ['war', '道统争锋'], ['mentor', '引路']];
const VIEWS = { throne: throneView, arena: arenaView, jie: jieView, proj: projView, war: warView, mentor: mentorView };

const winText = (ch) => (Number.isFinite(Number(ch)) ? `这一战胜算约 ${pct(ch)}。` : '');

export default {
  tab: TAB,
  subs: (x, ctx) => { const dt = dots(x, safeSnap(x, ctx)); return SUBS.map(([k, n]) => [k, n, Boolean(dt[k])]); },
  dot(x, t, ctx) { const dt = dots(x, safeSnap(x, ctx)); return Object.values(dt).some(Boolean); },
  view(sub, x, meta, ctx) {
    viewOnline = ctx.isOnline(x);
    const d = snap(x, ctx);
    if (!d) return netWait(x, ctx);
    const fn = VIEWS[sub] || throneView;
    return modeLine(d.x, ctx, d) + fn(d.x, d, ctx);
  },
  async load(sub, ctx) {
    const x = ctx.readMeta?.()?.xian;
    if (x && !ctx.isOnline(x)) return;
    try { await fetchWorld(ctx); } catch (e) { S_(ctx).netErr = e?.message || '连不上'; throw e; }
  },
  uiActs: ['world.thReplay', 'world.thLaw', 'world.thSeat', 'world.arPick', 'world.arSwap', 'world.arAuto', 'world.arBout', 'world.luEdit', 'world.luPick', 'world.wSel', 'world.local'],
  acts: {
    // ---- 只改界面 ----
    'world.thLaw': (x, arg, t, ctx) => { const S = S_(ctx); S.thLaw = arg; S.thSeat = null; return null; },
    'world.thSeat': (x, arg, t, ctx) => { S_(ctx).thSeat = Number(arg); return null; },
    'world.thReplay': (x, arg, t, ctx) => {
      const xx = ctx.readMeta?.()?.xian;
      const d = xx ? safeSnap(xx, ctx) : null;
      const r = (d?.reports || []).slice().reverse().find((q) => q.play || q.log);
      if (r) {
        const seat = num(r.seat) === 0 ? '道尊' : `第 ${num(r.seat)} 席`;
        ctx.openFight({ title: `守位 · ${lawName(r.law)}${seat}`, me: xx.name || '仙身', foe: r.foe || '残影', win: Boolean(r.win), log: r.log, play: r.play, result: r.win ? '残影来挑，你守住了席位。' : r.now != null ? `没守住，退到第 ${r.now} 席。` : '没守住，离开了圣位。' });
      }
      return null;
    },
    'world.arPick': (x, arg, t, ctx) => { const S = S_(ctx); S.arPick = arg; S.arSel = null; return null; },
    'world.arSwap': (x, arg, t, ctx) => {
      const S = S_(ctx);
      const k = Number(arg);
      const o = orderOf(S).slice();
      if (S.arSel == null || S.arSel === k) { S.arSel = S.arSel === k ? null : k; S.arOrder = o; return null; }
      [o[S.arSel], o[k]] = [o[k], o[S.arSel]];
      S.arOrder = o; S.arSel = null;
      return null;
    },
    'world.arAuto': (x, arg, t, ctx) => {
      const S = S_(ctx);
      const xx = ctx.readMeta?.()?.xian;
      const d = xx ? safeSnap(xx, ctx) : null;
      const foe = d?.arenaFoes.find((f) => f.id === arg);
      if (foe && xx) { S.arOrder = autoOrder(WL.lineupLaws(xx), foe.show.map(lawIdByName)); S.arSel = null; ctx.toast('按克制排好了'); }
      return null;
    },
    'world.arBout': (x, arg, t, ctx) => {
      const last = S_(ctx).arLast;
      const b = last?.bouts?.[Number(arg)];
      if (b) ctx.openFight({ title: `论道 · 第${'一二三'[Number(arg)] || ''}场`, me: `${last.me}（${b.me}）`, foe: `${last.foe}（${b.foe}）`, win: b.win, log: b.log, play: b.play, result: `${b.win ? '这一场赢了' : '这一场输了'}。全场${last.win ? '胜' : '负'}，积分 ${last.delta >= 0 ? '+' : ''}${last.delta}。` });
      return null;
    },
    'world.luEdit': (x, arg, t, ctx) => {
      const S = S_(ctx);
      if (S.luDraft) S.luDraft = null;
      else { const xx = ctx.readMeta?.()?.xian; S.luDraft = xx ? WL.lineupLaws(xx) : []; }
      return null;
    },
    'world.luPick': (x, arg, t, ctx) => {
      const S = S_(ctx);
      const dr = Array.isArray(S.luDraft) ? S.luDraft.slice() : [];
      const i = dr.indexOf(arg);
      if (i >= 0) dr.splice(i, 1); else if (dr.length < 3 && LAW_BY_ID[arg]) dr.push(arg);
      S.luDraft = dr;
      return null;
    },
    'world.wSel': (x, arg, t, ctx) => { S_(ctx).wSel = arg; return null; },
    'world.local': (x, arg, t, ctx) => { S_(ctx).local = true; return null; },
    // ---- 单机（同步，外壳读档→调用→存档）----
    'world.thFight': (x, arg, t) => { const [law, i] = String(arg).split(':'); return WL.throneChallenge(x, law, Number(i), t); },
    'world.thLecture': (x, arg, t) => WL.throneLecture(x, t),
    'world.arFight': (x, arg, t, ctx) => WL.arenaFight(x, arg, t, orderOf(S_(ctx))),
    'world.arBuy': (x, arg, t) => WL.arenaBuy(x, arg, t),
    'world.arSeason': (x, arg, t) => WL.arenaSeasonClaim(x, t),
    'world.lineup': (x, arg) => WL.setLineup(x, String(arg || '').split(',').filter(Boolean)),
    'world.jieHit': (x, arg, t) => WL.jieAttack(x, t),
    'world.jieClaim': (x, arg, t) => WL.jieClaim(x, t),
    'world.pjVote': (x, arg, t) => { const r = WL.projVote(x, arg, t); WL.projStatus(x, t); return r; },
    'world.pjGive': (x, arg, t) => { WL.projStatus(x, t); return WL.projDonate(x, surplus(x), t); },
    'world.wJoin': (x, arg, t) => { WL.warStatus(x, t); return WL.warJoin(x, arg, t); },
    'world.wGuard': (x, arg, t) => { WL.warStatus(x, t); return WL.warGarrison(x, arg, t); },
    'world.wHit': (x, arg, t) => { WL.warStatus(x, t); return WL.warAttack(x, arg, t); },
    'world.wDaily': (x, arg, t) => { WL.warStatus(x, t); return WL.warDaily(x, t); },
    'world.mAsk': (x, arg, t) => WL.mentorAsk(x, t),
    'world.mClaim': (x, arg, t) => WL.mentorClaim(x, t),
  },
  asyncActs: {
    async 'world.reload'(arg, ctx) { const S = S_(ctx); S.local = false; await fetchWorld(ctx); return { ok: true, quiet: true }; },
    async 'world.goNet'(arg, ctx) { const S = S_(ctx); S.local = false; try { await fetchWorld(ctx); } catch (e) { S.netErr = e?.message || '连不上'; } return { ok: true, quiet: true }; },
    async 'world.thFightNet'(arg, ctx) { const [law, i] = String(arg).split(':'); return post(ctx, 'throne', 'challenge', { law, i: Number(i) }); },
    async 'world.thLectureNet'(arg, ctx) { return post(ctx, 'throne', 'lecture', {}, (x, res) => { const l = X.addLawExp(x, res.exp, res.law); res.gained = l.gained; res.lawUps = l.ups; }); },
    async 'world.arFightNet'(arg, ctx) { return post(ctx, 'arena', 'fight', { foe: arg, order: orderOf(S_(ctx)) }); },
    async 'world.arBuyNet'(arg, ctx) { return post(ctx, 'arena', 'buy', { item: arg }, giveGot); },
    async 'world.arSeasonNet'(arg, ctx) { return post(ctx, 'arena', 'season', {}); },
    async 'world.jieHitNet'(arg, ctx) { return post(ctx, 'jie', 'attack', {}, giveGot); },
    async 'world.jieClaimNet'(arg, ctx) { return post(ctx, 'jie', 'claim', {}, giveGot); },
    async 'world.pjVoteNet'(arg, ctx) { return post(ctx, 'proj', 'vote', { id: arg }); },
    async 'world.pjGiveNet'(arg, ctx) {
      const x = ctx.readMeta().xian;
      const give = surplus(x);
      if (!Object.keys(give).length) return { ok: false, reason: '没有用不完的材料' };
      return post(ctx, 'proj', 'donate', { res: give }, (xx, r) => {
        const paid = {};
        for (const [k, v] of Object.entries(give)) { const n = Math.min(num(xx.craft.res[k]), v); if (n > 0) { xx.craft.res[k] -= n; paid[k] = n; } }
        r.paid = paid;
        r.got = X.addRes(xx, r.got || {});
      });
    },
    async 'world.wJoinNet'(arg, ctx) { return post(ctx, 'war', 'join', { fac: arg }); },
    async 'world.wGuardNet'(arg, ctx) { return post(ctx, 'war', 'garrison', { fort: arg }); },
    async 'world.wHitNet'(arg, ctx) { return post(ctx, 'war', 'attack', { fort: arg }, giveGot); },
    async 'world.wDailyNet'(arg, ctx) { return post(ctx, 'war', 'daily', {}, giveGot); },
    async 'world.mAskNet'(arg, ctx) { return post(ctx, 'mentor', 'ask', {}, (x, res) => { x.craft.buff = x.craft.buff || {}; x.craft.buff.mentor = { ...res.buff }; }); },
    async 'world.mClaimNet'(arg, ctx) { return post(ctx, 'mentor', 'claim', {}, giveGot); },
  },
  after(kind, res, x, ctx, arg) {
    const S = S_(ctx);
    const k = kind.replace(/Net$/, '');
    const name = x?.name || '仙身';
    switch (k) {
      case 'world.thFight': {
        const [law, i] = String(arg).split(':');
        const seat = Number(i) === 0 ? `${lawName(law)}道尊` : `${lawName(law)}第 ${i} 席`;
        S.thSeat = null;
        ctx.openFight({ title: `圣位 · ${seat}`, me: name, foe: res.foe, win: res.win, log: res.log, play: res.play, result: res.win ? `你坐上了${seat}${res.bumped ? '，原来的人往下挪了一席' : ''}。每 8 小时会有残影来挑你。` : `没打下来。${winText(res.chance)}输了不掉东西，只用掉一次挑战。` });
        break;
      }
      case 'world.thLecture':
        ctx.toast(`听${res.by || '道尊'}讲道：${lawName(res.law)}领悟 +${fmt(res.gained ?? res.exp)}${res.lawUps?.length ? `，${res.lawUps.join('，')}` : ''}`, 'gold');
        break;
      case 'world.arFight': {
        S.arLast = { ...res, me: name };
        S.arPick = null; S.arSel = null;
        const b = res.bouts?.[0];
        const score = res.bouts?.length > 1 ? `三局两胜 ${res.bouts.filter((q) => q.win).length} 比 ${res.bouts.filter((q) => !q.win).length}，` : '';
        if (b) ctx.openFight({ title: res.bouts.length > 1 ? '论道 · 第一场' : '论道', me: `${name}（${b.me}）`, foe: `${res.foe}（${b.foe}）`, win: res.bouts.length > 1 ? b.win : res.win, log: b.log, play: b.play, result: `${score}全场${res.win ? '胜' : '负'}，积分 ${res.delta >= 0 ? '+' : ''}${res.delta}（现 ${fmt(res.pts)}，${res.tier}），论道玉 +${res.yu}。${res.bouts.length > 1 ? '后面几场在擂台页点「看第二场」。' : ''}` });
        break;
      }
      case 'world.arBuy': ctx.toast(`换到：${gainText(res.got)}`, 'gold'); break;
      case 'world.arSeason': ctx.toast(`上一季打到「${res.tier}」，领了 ${res.yu} 论道玉`, 'gold'); break;
      case 'world.lineup':
        S.luDraft = null; S.arOrder = [0, 1, 2];
        ctx.toast('三套道谱定下了', 'gold');
        if (ctx.isOnline(x)) ctx.sync?.();
        break;
      case 'world.jieHit':
        ctx.openFight({ title: `纪元天劫 · ${res.phase}`, me: name, foe: W.eraOf(ctx.now()).boss.name, win: res.survived, log: res.log, play: res.play, result: `打掉劫血 ${fmt(res.dmg)}${res.killed ? '，劫主伏诛！闭劫后领大份奖励' : `（还剩 ${fmt(res.hp)}）`}。${gainText(res.got) ? `得${gainText(res.got)}。` : ''}` });
        break;
      case 'world.jieClaim': ctx.toast(`${res.killed ? '劫主已斩' : '劫主没斩下'}，领到：${gainText(res.got)}`, 'gold'); break;
      case 'world.pjVote': ctx.toast('投好了，投票期内还能改', 'gold'); break;
      case 'world.pjGive': ctx.toast(`捐了 ${gainText(res.paid)}，功勋 +${fmt(res.gongxun ?? res.value)}${gainText(res.got) ? `，回${gainText(res.got)}` : ''}`, 'gold'); break;
      case 'world.wJoin': ctx.toast(`入了${FAC_NAME[arg] || ''}`, 'gold'); S.wSel = null; break;
      case 'world.wGuard': ctx.toast('你的道谱进驻了这座要塞', 'gold'); break;
      case 'world.wHit':
        ctx.openFight({ title: '道统 · 攻城', me: name, foe: res.foe, win: res.win, log: res.log, play: res.play, result: res.win ? (res.taken ? `城破了！这座要塞归你家。${gainText(res.got) ? `得${gainText(res.got)}。` : ''}` : `赢了，城防 -${FORT_HIT}（还剩 ${fmt(res.hp)}）。${gainText(res.got) ? `得${gainText(res.got)}。` : ''}`) : '输了，不过守军也累了两成。' });
        break;
      case 'world.wDaily': ctx.toast(`自家 ${res.forts} 座要塞，领到：${gainText(res.got) || '无'}`, 'gold'); break;
      case 'world.mAsk': ctx.toast(`${res.by}来为你引路：接下来 ${res.buff.n} 场斗法战力 +${pct(res.buff.pct)}`, 'gold'); break;
      case 'world.mClaim': ctx.toast(`功德换到：${gainText(res.got)}`, 'gold'); break;
      default: break;
    }
  },
};
