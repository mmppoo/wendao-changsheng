/**
 * 仙界「历练」页：仙道试炼、九重秘境（后面加镇魔天塔、十道分塔、每日秘考）。
 * 规则在 engine/xian.js（试炼）和 engine/xianCraft.js（秘境、塔、分塔、秘考）。
 */
import * as X from '../engine/xian.js';
import * as K from '../engine/xianCraft.js';
import { MIJING_FLOORS, MIJING_BOSS_GAIN } from '../data/xianCraft.js';
import { R, matIcon, fmt, chanceWord, chanceCls, card, foeRow, btn, empty, gainText as resText } from './xianKit.js';

// ---------- 仙道试炼 ----------
function trialHtml(x, ctx) {
  const t = ctx.now();
  const esc = ctx.escapeHtml;
  const d = X.dayState(x, t);
  const used = d.trials || 0;
  const cells = Array.from({ length: X.TRIALS_PER_DAY }, (_, i) => `<div class="xian-tcell${i < used ? ' is-done' : ''}${i === used ? ' is-now' : ''}"><span>第${i + 1}场</span><b>${i < used ? '已战' : i === used ? '待战' : ''}</b></div>`).join('');
  const foe = used < X.TRIALS_PER_DAY ? X.trialFoe(x, t, used) : null;
  const p = X.playerPower(x, 'trial');
  const rt = X.realmTrialInfo(x);
  const rtUsed = d.rtrials || 0;
  return card('仙道试炼', `今日 ${used}/${X.TRIALS_PER_DAY}`, `
      <p>每天${X.TRIALS_PER_DAY}场，对手随你的战力变化。赢了得道行和法则领悟，输了也有一点。</p>
      <div class="xian-tcells">${cells}</div>
      ${foe ? foeRow({ top: '今日', big: used + 1, name: esc(foe.name), sub: `战力 ${fmt(foe.power)}`, chance: X.winChance(p, foe.power), button: btn('迎战', 'trial.daily') }) : empty('今天的试炼打完了，明天再来。')}`)
    + (rt ? card(rt.name, rt.open ? `今日 ${rtUsed}/${X.REALM_TRIALS_PER_DAY}` : `修到${X.XIAN_REALMS[x.realm].name}圆满开放`, `
      <p>破境前的一关。对手是${esc(rt.foe)}，比同境圆满的你强一截；赢一次就算过。</p>
      ${foeRow({ top: '破境', big: '关', name: esc(rt.foe), sub: `战力 ${fmt(rt.power)}`, chance: X.winChance(p, rt.power), button: btn('挑战', 'trial.realm', '', { disabled: !(rt.open && rtUsed < X.REALM_TRIALS_PER_DAY) }) })}`, rt.open ? 'is-open' : 'is-locked') : '');
}

// ---------- 九重秘境 ----------

/** 九重秘境各自的配色：[天色上, 天色下, 远山, 近山, 门光]。 */
const MJ_PAL = [
  ['#16303a', '#2f6a5a', '#244a40', '#13261f', '#9ff0c0'], // 青冥药谷
  ['#3a1a16', '#8a3a24', '#5a2a1c', '#2a120c', '#ffcf5c'], // 赤霞矿脉
  ['#142236', '#3a6a8a', '#2a4a66', '#13233a', '#cfeaff'], // 玄冰古洞
  ['#120f24', '#3a2a5a', '#2a2244', '#16122a', '#ffe699'], // 星陨荒原
  ['#22080c', '#5a1018', '#3a0c12', '#1a0508', '#f07660'], // 幽冥血海
  ['#1a1430', '#5a4a8a', '#3a3066', '#1c1636', '#e9d5ff'], // 太虚幻境
  ['#1a1c22', '#4a505a', '#33373f', '#16181c', '#e8fbff'], // 混元剑冢
  ['#0e1420', '#2a3a5a', '#1e2a44', '#0c1220', '#d8b4ff'], // 鸿蒙道墟
  ['#06070c', '#1c1c2c', '#14141f', '#08080e', '#fff4c4'], // 无极天渊
];
function mjScene(floor, active) {
  const [s1, s2, m1, m2, glow] = MJ_PAL[floor] || MJ_PAL[0];
  const id = `mjg${floor}`;
  const mtn = (pts, c) => pts.map(([x, y, w]) => R(x, y, w, 48 - y, c)).join('');
  return `<svg class="mj-scene${active ? ' is-active' : ''}" viewBox="0 0 120 48" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient></defs>
    <rect width="120" height="48" fill="url(#${id})"/>
    ${R(14, 6, 1, 1, glow)}${R(40, 3, 1, 1, glow)}${R(88, 7, 1, 1, glow)}${R(104, 4, 1, 1, glow)}${R(70, 10, 1, 1, glow)}
    ${mtn([[0, 28, 10], [10, 24, 8], [18, 20, 6], [24, 23, 8], [32, 27, 10], [76, 26, 8], [84, 21, 6], [90, 17, 6], [96, 22, 8], [104, 26, 16]], m1)}
    ${mtn([[0, 36, 14], [14, 33, 10], [24, 38, 18], [78, 37, 14], [92, 32, 10], [102, 35, 18]], m2)}
    <g class="mj-gate">
      ${R(50, 18, 20, 3, '#06080e')}${R(48, 16, 24, 2, '#06080e')}${R(49, 17, 22, 1, '#9c7c3c')}
      ${R(52, 21, 3, 21, '#06080e')}${R(65, 21, 3, 21, '#06080e')}${R(53, 21, 1, 21, '#5a4a40')}${R(66, 21, 1, 21, '#5a4a40')}
      <rect class="mj-portal" x="55" y="21" width="10" height="21" fill="${glow}"/>
      ${R(57, 24, 6, 15, s2)}${R(58, 26, 4, 11, glow)}
    </g>
    ${R(0, 42, 120, 6, m2)}${R(40, 42, 40, 1, glow)}
  </svg>`;
}

function gainChips(gain, realm) {
  const g = K.gainPreview(gain, realm);
  return Object.entries(g).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}${v}</span>`).join('');
}

/** last：上一趟走完时的结算（界面留着给玩家看）。 */
export function mijingHtml(x, t, escapeHtml, last, note = null) {
  const st = K.mijingStatus(x, t);
  const run = st.run;
  const floor = run ? run.floor : st.floor;
  const buff = K.fightBuffLeft(x);
  const p = X.playerPower(x, 'challenge', buff.fights ? buff.pct : 0);
  const floors = MIJING_FLOORS.map((n, i) => `<i class="${i < floor ? 'is-past' : i === floor ? 'is-now' : ''}" title="${n}"></i>`).join('');
  const head = `
    <div class="shop-card xian-card mj-head">
      <div class="mj-sky">${mjScene(floor, Boolean(run))}
        <div class="mj-title"><small>九重秘境 · 第 ${'一二三四五六七八九'[floor]} 重</small><b>${MIJING_FLOORS[floor]}</b></div>
      </div>
      <div class="mj-floors">${floors}</div>
      <div class="mj-meta"><span>今日 ${st.used}/${st.max} 趟</span><span>你的战力 ${Math.round(p).toLocaleString()}${buff.fights ? `（紫霄药力 ${buff.fights} 场）` : ''}</span></div>
    </div>`;
  if (!run) {
    const boss = K.mijingFoe(x, { level: x.realm + 0.5 }, 1);
    const ch = X.winChance(p, boss);
    const lastBox = last ? `
      <div class="shop-card xian-card mj-result ${last.win ? 'is-win' : ''}">
        <div class="shop-card-top"><b>上一趟所得</b><span class="shop-tag">${last.win ? '斩了秘境之主' : last.left ? '没打秘境之主就出来了' : '秘境之主没打过'}</span></div>
        <div class="mj-gains">${Object.entries(last.total || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}<b>${v}</b></span>`).join('') || '<em>两手空空</em>'}</div>
      </div>` : '';
    return `${head}${lastBox}
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>入秘境</b><span class="shop-tag">一趟五步</span></div>
        <p>每趟四个岔口，每个二选一：稳妥的少拿，冒险的要斗一场，赢了多拿、输了只拿一半。走到底是秘境之主，打赢了有大份材料。秘境跟着你的境界往深处开。</p>
        <div class="xian-foe"><div class="xian-foe-seat"><span>守关</span><b>主</b></div><div class="xian-foe-main"><b>${MIJING_FLOORS[floor]}之主</b><span>战力 ${boss.toLocaleString()}</span></div><em class="${chanceCls(ch)}">${chanceWord(ch)}</em>
        <button type="button" class="btn btn-primary btn-sm" data-act="mj.start" ${st.left > 0 ? '' : 'disabled'}>${st.left > 0 ? '进入' : '明日再来'}</button></div>
      </div>`;
  }
  const step = K.mijingStep(run);
  const path = Array.from({ length: 5 }, (_, i) => {
    const lg = run.log.find((l) => l.step === i);
    const cls = i < run.step ? (lg?.win === false ? 'is-lost' : 'is-done') : i === run.step ? 'is-now' : '';
    return `<li class="${cls}${i === 4 ? ' is-boss' : ''}"><i></i><span>${i === 4 ? '主' : i + 1}</span></li>`;
  }).join('');
  let body;
  if (!step.boss) {
    const optHtml = (key) => {
      const o = step[key];
      const pv = K.optionPreview(x, run, o);
      const chips = (g) => Object.entries(g || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}${v}</span>`).join('');
      let tag = '';
      let extra = '';
      let cls = 'is-safe';
      if (pv.kind === 'take') tag = '稳拿';
      if (pv.kind === 'fight') { cls = 'is-risk'; tag = `<em class="${chanceCls(pv.chance)}">${escapeHtml(pv.foe)} · ${chanceWord(pv.chance)}</em>`; extra = `<small>输了只拿：${chips(pv.lose) || '什么都没有'}</small>`; }
      if (pv.kind === 'law') { cls = pv.pass ? 'is-law is-pass' : 'is-law'; tag = `<em class="${pv.pass ? 'is-good' : 'is-bad'}">${pv.lawName}要 ${pv.need} 重 · 你 ${pv.have} 重</em>`; extra = pv.pass ? '' : `<small>不够只拿：${chips(pv.fail) || '什么都没有'}</small>`; }
      if (pv.kind === 'pay') { cls = 'is-pay'; tag = `<em class="${pv.can ? '' : 'is-bad'}">付出 ${chips(pv.cost)}</em>`; }
      if (pv.kind === 'bless') { cls = 'is-bless'; tag = `<em class="is-good">本趟后面斗法战力 +${Math.round(pv.buff * 100)}%</em>`; }
      return `<button type="button" class="mj-choice ${cls}" data-act="mj.pick" data-arg="${key}" ${pv.can ? '' : 'disabled'}>
        <b>${escapeHtml(o.label)}</b>${tag.startsWith('<') ? tag : `<em>${tag}</em>`}
        <span class="xd-cost">${chips(pv.gain)}</span>${extra}
      </button>`;
    };
    body = `
      <p class="mj-text">${escapeHtml(step.text)}。${run.buff ? `<span class="mj-buff">灵泉药力：斗法 +${Math.round(run.buff * 100)}%</span>` : ''}</p>
      <div class="mj-choices">${optHtml('a')}${optHtml('b')}</div>`;
  } else {
    const foe = K.mijingFoe(x, run, 1);
    const ch = X.winChance(X.playerPower(x, 'challenge', (buff.fights ? buff.pct : 0) + (run.buff || 0) + K.counterPct(x, step.law)), foe);
    const ct = K.counterText(x, step.law);
    body = `
      <p class="mj-text">${escapeHtml(step.text)}。战力 ${foe.toLocaleString()}，${chanceWord(ch)}。${ct ? `<span class="mj-buff">${ct}</span>` : ''}</p>
      <div class="mj-choices">
        <button type="button" class="mj-choice is-risk is-boss" data-act="mj.pick" data-arg="fight">
          <b>斩${escapeHtml(step.name)}</b><em class="${chanceCls(ch)}">${chanceWord(ch)}</em>
          <span class="xd-cost">${gainChips(MIJING_BOSS_GAIN, run.realm)}</span>
        </button>
        <button type="button" class="mj-choice is-safe" data-act="mj.pick" data-arg="leave"><b>见好就收</b><em>带着已得的出秘境</em></button>
      </div>`;
  }
  const got = Object.entries(run.gains || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}<b>${v}</b></span>`).join('');
  return `${head}
    <div class="shop-card xian-card mj-run">
      <ol class="mj-path">${path}</ol>
      ${note ? `<div class="mj-note ${note.win ? 'is-win' : 'is-lose'}"><b>${note.win ? '胜' : '负'}</b><span>${note.win ? '斩了' : '没打过'}${escapeHtml(note.foe)}${note.win ? '' : '，只捡到一半'}</span><div class="mj-gains">${Object.entries(note.got || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}<b>+${v}</b></span>`).join('') || '<em>一无所获</em>'}</div></div>` : ''}
      ${body}
      <div class="mj-bag"><span>本趟已得</span><div class="mj-gains">${got || '<em>还没有</em>'}</div></div>
    </div>`;
}

const gainLine = (r) => [
  r.dx ? `道行 +${fmt(r.dx)}` : '',
  r.law ? `法则领悟 +${fmt(r.law)}` : '',
  r.layers ? `境界上涨 ${r.layers} 层` : '',
  r.lawUps?.length ? r.lawUps.join('，') : '',
].filter(Boolean).join('，');

export default {
  tab: 'trial',
  subs: (x, ctx) => {
    const t = ctx.now();
    const mj = K.mijingStatus(x, t);
    const d = X.dayState(x, t);
    return [['trial', '仙道试炼', (d.trials || 0) < X.TRIALS_PER_DAY], ['mj', '九重秘境', Boolean(mj.run) || mj.left > 0]];
  },
  dot(x, t) {
    const d = X.dayState(x, t);
    const mj = K.mijingStatus(x, t);
    return (d.trials || 0) < X.TRIALS_PER_DAY || Boolean(mj.run) || mj.left > 0;
  },
  view(sub, x, meta, ctx) {
    const S = ctx.state('trial');
    return sub === 'mj' ? mijingHtml(x, ctx.now(), ctx.escapeHtml, S.mjLast, S.mjNote) : trialHtml(x, ctx);
  },
  acts: {
    'trial.daily': (x, arg, t) => X.dailyTrial(x, t),
    'trial.realm': (x, arg, t) => X.realmTrial(x, t),
    'mj.start': (x, arg, t) => K.mijingStart(x, t),
    'mj.pick': (x, arg, t) => K.mijingChoose(x, arg, t),
  },
  after(kind, res, x, ctx, arg) {
    const S = ctx.state('trial');
    switch (kind) {
      case 'trial.daily':
        ctx.openFight({ title: `仙道试炼 · ${res.foe.name}`, me: x.name, foe: res.foe.name, win: res.win, log: res.log, play: res.play, result: `${res.win ? '胜了' : '败了'}，${gainLine(res)}` });
        break;
      case 'trial.realm':
        ctx.openFight({ title: res.name, me: x.name, foe: res.foe.name, win: res.win, log: res.log, play: res.play, result: res.win ? `${res.name}已过，可以破境了。` : `没打过，今天还能再试 ${res.left} 次。` });
        break;
      case 'mj.start': S.mjLast = null; S.mjNote = null; ctx.sfx?.play?.('chime'); ctx.toast(`踏入${res.name}`); break;
      case 'mj.pick':
        S.mjNote = null;
        // 岔口上的小斗法直接在秘境里显示结果，秘境之主才弹完整战报
        if (res.fight && !res.done) { S.mjNote = { win: res.fight.win, foe: res.fight.foe, got: res.got }; if (res.fight.win) ctx.sfx?.play?.('chime'); }
        else if (res.fight) {
          ctx.openFight({ title: `九重秘境 · ${res.fight.foe}`, me: x.name, foe: res.fight.foe, win: res.fight.win, log: res.fight.log, play: res.fight.play, result: res.fight.win ? `赢了。${resText(res.got) ? `得${resText(res.got)}。` : ''}` : `没打过。${resText(res.got) ? `只捡到${resText(res.got)}。` : ''}` });
        } else if (resText(res.got)) ctx.toast(`得${resText(res.got)}`, 'gold');
        if (res.done) { S.mjLast = { total: res.total, win: Boolean(res.fight?.win), left: arg === 'leave' }; if (arg === 'leave') ctx.toast('见好就收，出了秘境'); }
        break;
      default: break;
    }
  },
};
