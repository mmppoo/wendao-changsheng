/**
 * 仙界「历练」页：仙道试炼、九重秘境、镇魔天塔、十道分塔、每日秘考。
 * 规则在 engine/xian.js（试炼）和 engine/xianCraft.js（秘境、塔、分塔、秘考），这里只画、只接线。
 * 小页签键：trial / mj / tower / branch / exam（别的页用 gotoBtn('去爬塔', 'trial', 'tower') 跳过来）。
 * 动作名一律 trial.* / mj.* 开头，免得和别页（法则页的瓶颈秘考等）重名。
 */
import * as X from '../engine/xian.js';
import * as K from '../engine/xianCraft.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import {
  MIJING_FLOORS, MIJING_BOSSES, MIJING_BOSS_GAIN, MIJING_BOSS_MULT, MIJING_BOSS_RARE, MIJING_PER_DAY,
  MIJING_DIVE_MAX, MIJING_DIVE_GAIN, MIJING_DIVE_NODES, MIJING_SWEEP_NEED, MIJING_SWEEP_RATE, MIJING_FLEE_HP, MIJING_STEP_REGEN,
  TOWER_FLOORS, TOWER_LOSSES_PER_DAY, TOWER_CLIMB_PER_DAY, TOWER_PRACTICE_PER_DAY, TOWER_MECHS, TOWER_YAMO, towerLevel,
  BRANCH_FLOORS, BRANCH_MIN_REALM, BRANCH_CLIMB_PER_DAY, BRANCH_LOSSES_PER_DAY,
  EXAM_MIN_REALM, EXAM_PER_LAW, EXAM_WIN, EXAM_LOSE, tierOfRealm, wonderBonus,
} from '../data/xianCraft.js';
import {
  px, R, matIcon, fmt, pct, chanceWord, chanceCls, card, foot, foeRow, btn, gotoBtn, bar, gainRow, costRow, gainText, list, empty, tip, resName,
} from './xianKit.js';

const CN = '一二三四五六七八九十';
const LOCK_TEXT = '手机日期不对：比上次进仙界时早，今天的次数按用完算；把日期调回来就好。';
const stageName = (lv) => X.XIAN_LAW_STAGES[Math.max(0, Math.min(X.XIAN_LAW_STAGES.length - 1, Math.floor(Number(lv) || 0)))] || '未入门';
const realmName = (i) => X.XIAN_REALMS[i]?.name || '';
/** 胜算小牌：稳胜 · 约 83%。 */
const chanceTag = (p) => `${chanceWord(p)} · 约${pct(p)}`;
const signPct = (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;
/** 材料一行（数字加粗金色，用秘境的样式）。 */
const gainsBig = (g, none = '<em>两手空空</em>') => {
  const s = Object.entries(g || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span title="${resName(k)}">${matIcon(k)}<b>${fmt(v)}</b></span>`).join('');
  return `<div class="mj-gains">${s || none}</div>`;
};
const halfOf = (g) => Object.fromEntries(Object.entries(g || {}).map(([k, v]) => [k, Math.floor(v * 0.5)]));

// ---------- 仙道试炼 ----------
function trialHtml(x, ctx) {
  const t = ctx.now();
  const esc = ctx.escapeHtml;
  const d = X.dayState(x, t);
  const used = d.locked ? X.TRIALS_PER_DAY : d.trials || 0;
  const cells = Array.from({ length: X.TRIALS_PER_DAY }, (_, i) => `<div class="xian-tcell${i < used ? ' is-done' : ''}${i === used ? ' is-now' : ''}"><span>第${i + 1}场</span><b>${i < used ? '已战' : i === used ? '待战' : ''}</b></div>`).join('');
  const foe = used < X.TRIALS_PER_DAY ? X.trialFoe(x, t, used) : null;
  // 胜算和真打同一套：仙身斗法面板（带身上的药力）对对手面板
  const buff = K.fightBuffLeft(x);
  const fbPct = buff.fights ? buff.pct : 0;
  const rt = X.realmTrialInfo(x);
  const rtUsed = d.locked ? X.REALM_TRIALS_PER_DAY : d.rtrials || 0;
  let rtNote = '';
  // 和引擎 realmTrial 的检查顺序、原因一致
  if (rt) {
    if (x.layer < 3) rtNote = `修到${realmName(x.realm)}圆满才能渡${rt.name}`;
    else if (!rt.ready) rtNote = `先满足：${rt.need.join('、')}`;
    else if (Number(x.jie?.cd) > t) rtNote = `上次渡劫失败，还要调息 ${Math.ceil((Number(x.jie.cd) - t) / 3600000)} 小时`;
    else if (rt.pills < 1) rtNote = '没有渡劫丹，先去丹房炼一颗';
    else if (d.locked) rtNote = LOCK_TEXT;
    else if (rtUsed >= X.REALM_TRIALS_PER_DAY) rtNote = `今天已经渡了 ${X.REALM_TRIALS_PER_DAY} 次劫，明天零点再来`;
  }
  const towerLack = rt && rt.need?.some((s) => s.startsWith('镇魔塔'));
  return card('仙道试炼', `今日 ${used}/${X.TRIALS_PER_DAY}`, `
      <p>每天${X.TRIALS_PER_DAY}场，对手随你的战力变化。赢了得道行和法则领悟，输了也有一点。</p>
      <div class="xian-tcells">${cells}</div>
      ${foe ? foeRow({ top: '今日', big: used + 1, name: esc(foe.name), sub: `战力 ${fmt(foe.power)}`, chance: X.duelChance(X.playerSpec(x, 'trial', { pct: fbPct, gear: null }), foe.spec), button: btn('迎战', 'trial.daily') }) : empty(d.locked ? LOCK_TEXT : '今天的试炼打完了，明天零点再来。')}`)
    + (rt ? card(rt.name, rt.open ? `今日 ${rtUsed}/${X.REALM_TRIALS_PER_DAY}` : '未开', `
      <p>破境前的一关。对手是${esc(rt.foe)}，比同境圆满的你强一截；每次渡劫耗一颗渡劫丹，赢一次就算过。身上渡劫丹 ${rt.pills} 颗${rt.stacks ? `，劫韵 ${rt.stacks} 层（战力 +${Math.round(rt.bonus * 100)}%）` : ''}。</p>
      ${foeRow({ top: '破境', big: '劫', name: esc(rt.foe), sub: `战力 ${fmt(rt.power)}`, chance: X.duelChance(X.playerSpec(x, 'trial', { pct: fbPct + Number(buff.rtrial || 0) + rt.bonus, gear: null }), rt.spec), button: btn('渡劫', 'trial.realm', '', { disabled: Boolean(rtNote) }) })}
      ${rtNote ? tip(rtNote) : ''}
      ${towerLack ? foot('镇魔塔层数不够', gotoBtn('去爬塔', 'trial', 'tower', { style: 'outline' })) : rt.pills < 1 && rt.ready ? foot('', gotoBtn('去丹房', 'craft', 'dan')) : ''}`, rt.open ? 'is-open' : 'is-locked') : '');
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
function mjScene(floor, active, depth = 0) {
  const [s1, s2, m1, m2, glow] = MJ_PAL[floor] || MJ_PAL[0];
  const id = `mjg${floor}${depth}`;
  const mtn = (pts, c) => pts.map(([x, y, w]) => R(x, y, w, 48 - y, c)).join('');
  // 下潜：天色压暗、门光变红
  const dark = depth > 0 ? `<rect width="120" height="48" fill="#06080e" opacity="${0.22 * depth}"/>` : '';
  const g2 = depth > 0 ? '#f07660' : glow;
  return `<svg class="mj-scene${active ? ' is-active' : ''}" viewBox="0 0 120 48" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient></defs>
    <rect width="120" height="48" fill="url(#${id})"/>
    ${R(14, 6, 1, 1, glow)}${R(40, 3, 1, 1, glow)}${R(88, 7, 1, 1, glow)}${R(104, 4, 1, 1, glow)}${R(70, 10, 1, 1, glow)}
    ${mtn([[0, 28, 10], [10, 24, 8], [18, 20, 6], [24, 23, 8], [32, 27, 10], [76, 26, 8], [84, 21, 6], [90, 17, 6], [96, 22, 8], [104, 26, 16]], m1)}
    ${mtn([[0, 36, 14], [14, 33, 10], [24, 38, 18], [78, 37, 14], [92, 32, 10], [102, 35, 18]], m2)}
    ${dark}
    <g class="mj-gate">
      ${R(50, 18, 20, 3, '#06080e')}${R(48, 16, 24, 2, '#06080e')}${R(49, 17, 22, 1, '#9c7c3c')}
      ${R(52, 21, 3, 21, '#06080e')}${R(65, 21, 3, 21, '#06080e')}${R(53, 21, 1, 21, '#5a4a40')}${R(66, 21, 1, 21, '#5a4a40')}
      <rect class="mj-portal" x="55" y="21" width="10" height="21" fill="${g2}"/>
      ${R(57, 24, 6, 15, s2)}${R(58, 26, 4, 11, g2)}
    </g>
    ${R(0, 42, 120, 6, m2)}${R(40, 42, 40, 1, g2)}
  </svg>`;
}

/** 词缀小图（12×12）：按词缀配一张。 */
const AFFIX_ICON = {
  sha: px(R(5, 1, 2, 3, '#f07660') + R(3, 4, 6, 2, '#d44d38') + R(2, 6, 8, 3, '#a8382a') + R(4, 9, 4, 2, '#6a1a10') + R(5, 6, 2, 2, '#ffcf5c')),
  dun: px(R(2, 2, 8, 1, '#6cb4db') + R(2, 3, 8, 4, '#3a6a8a') + R(3, 7, 6, 2, '#2a4a66') + R(5, 9, 2, 1, '#2a4a66') + R(5, 3, 1, 6, '#06080e') + R(6, 5, 1, 1, '#06080e') + R(4, 6, 1, 1, '#06080e')),
  kuxue: px(R(5, 1, 2, 2, '#a8382a') + R(4, 3, 4, 3, '#d44d38') + R(3, 6, 6, 3, '#a8382a') + R(4, 9, 4, 1, '#6a1a10') + R(5, 4, 1, 1, '#f07660') + R(1, 10, 10, 1, '#5a3a1a')),
  xiling: px(R(2, 3, 1, 1, '#8e99ad') + R(5, 2, 1, 1, '#c6bea8') + R(8, 4, 1, 1, '#8e99ad') + R(3, 7, 1, 1, '#c6bea8') + R(7, 8, 1, 1, '#8e99ad') + R(10, 6, 1, 1, '#c6bea8')),
  quan: px(R(5, 1, 2, 2, '#e8fbff') + R(4, 3, 4, 2, '#9fe8ff') + R(3, 5, 6, 3, '#3fb3e0') + R(2, 8, 8, 2, '#2a8fc0') + R(1, 10, 10, 1, '#164f70')),
  bao: px(R(5, 0, 2, 2, '#fff4c4') + R(1, 5, 2, 2, '#fff4c4') + R(9, 5, 2, 2, '#fff4c4') + R(3, 3, 6, 6, '#ffcf5c') + R(4, 4, 4, 4, '#ffe699') + R(5, 10, 2, 2, '#fff4c4')),
  chao: px(R(1, 4, 2, 2, '#f07660') + R(5, 2, 2, 2, '#f07660') + R(9, 4, 2, 2, '#f07660') + R(0, 7, 12, 4, '#3a0c12') + R(2, 6, 2, 1, '#ffcf5c') + R(6, 6, 2, 1, '#ffcf5c') + R(9, 7, 1, 1, '#ffcf5c')),
};
function affixStrip(list) {
  return `<div class="mj-affix"><span class="mj-affix-k">本周词缀</span>${list.map((a) => `<div class="mj-affix-it">${AFFIX_ICON[a.id] || AFFIX_ICON.sha}<b>${a.name}</b><small>${a.desc}</small></div>`).join('')}</div>`;
}
/** 气血、法力两条。 */
function vitals(hp, mp, humin) {
  const low = hp < 0.35;
  return `<div class="mj-vit">
    <div class="mj-vit-row"><span>气血</span>${bar(hp, 1, `is-hp${low ? ' is-low' : ''}`)}<b class="${low ? 'is-bad' : ''}">${Math.round(hp * 100)}%</b></div>
    <div class="mj-vit-row"><span>法力</span>${bar(mp, 1, 'is-mp')}<b>${Math.round(mp * 100)}%</b></div>
    <div class="mj-vit-pill">${PILL_ICON}<span>护命丹 <b class="${humin ? '' : 'is-bad'}">${humin}</b> 颗</span><small>${humin ? `斗法中气血掉到三成五以下自动服一颗，回一成二；一场最多两颗，服了真扣` : '没有护命丹，气血见底时没得救'}</small></div>
  </div>`;
}
const PILL_ICON = px(R(4, 2, 4, 1, '#f07660') + R(3, 3, 6, 1, '#f07660') + R(2, 4, 8, 4, '#d44d38') + R(3, 8, 6, 1, '#a8382a') + R(4, 9, 4, 1, '#a8382a') + R(4, 4, 2, 2, '#ffd0c8') + R(3, 5, 1, 1, '#ffd0c8'), 12, 'is-pill');

function mjHead(x, st, run, t) {
  const floor = run ? run.floor : st.floor;
  const depth = run ? Number(run.depth) || 0 : 0;
  const buff = K.fightBuffLeft(x);
  const p = X.playerPower(x, 'challenge', buff.fights ? buff.pct : 0);
  const floors = MIJING_FLOORS.map((n, i) => `<i class="${i < floor ? 'is-past' : i === floor ? 'is-now' : ''}" title="${n}"></i>`).join('');
  const d = X.dayState(x, t);
  return `
    <div class="shop-card xian-card mj-head">
      <div class="mj-sky">${mjScene(floor, Boolean(run), depth)}
        <div class="mj-title"><small>九重秘境 · 第${CN[floor]}重${depth ? ` · 下潜第${CN[depth - 1]}层` : ''}</small><b>${MIJING_FLOORS[floor]}</b></div>
      </div>
      <div class="mj-floors">${floors}</div>
      <div class="mj-meta"><span>${d.locked ? '今日次数已锁' : `今日 ${st.used}/${st.max} 趟`}</span><span>战力 ${fmt(p)}${buff.fights ? `（紫霄药力 ${buff.fights} 场）` : ''}</span></div>
      ${affixStrip(run ? K.mijingRunRules(run).list : st.affixes)}
    </div>`;
}

/** 首领稀有掉落几率（下潜一层 ×1.4）。 */
function rareText(depth) {
  const m = Math.pow(MIJING_DIVE_GAIN, depth);
  return Object.entries(MIJING_BOSS_RARE).map(([k, p]) => `${resName(k)}${Math.round(Math.min(1, p * m) * 100)}%`).join('、');
}

function mjIdle(x, st, t, S) {
  const d = X.dayState(x, t);
  const humin = X.bagCount(x, 'humin');
  const boss = MIJING_BOSSES[st.floor] || MIJING_BOSSES[0];
  // 预估：用本周词缀、满气血满法力的一趟去估秘境之主（真进去后对手的种子会变，胜算会有一点出入）
  const pseudo = { id: 'yugu', floor: st.floor, realm: x.realm, level: x.realm + 0.5, aff: st.affixes.map((a) => a.id), depth: 0, hp: 1, mp: 1, buff: 0 };
  const fs = K.mijingFoeSpec(x, pseudo, MIJING_BOSS_MULT, boss.name, boss.law);
  const ch = X.duelChance(K.mijingMeSpec(x, pseudo), fs, { rules: K.mijingWeekRules(t).rules });
  const bossPow = K.mijingFoe(x, pseudo, MIJING_BOSS_MULT, boss.name, boss.law);
  const why = d.locked ? LOCK_TEXT : st.left > 0 ? '' : `今天的 ${st.used} 趟走完了，明天零点刷新`;
  const last = S.mjLast;
  const lastBox = last ? `
    <div class="shop-card xian-card mj-result ${last.win ? 'is-win' : ''}">
      <div class="shop-card-top"><b>上一趟带回</b><span class="shop-tag">${last.text}</span></div>
      ${gainsBig(last.total)}
    </div>` : '';
  // 扫荡实得：引擎给的预览和真扫荡同一个算法（带秘境天门、百草园加成）
  const sweepGain = K.mijingSweepPreview(x);
  const sweepBox = card('扫荡', st.canSweep ? '可扫荡' : `完美通关 ${Math.min(st.perfect, MIJING_SWEEP_NEED)}/${MIJING_SWEEP_NEED}`, `
    <p>这一重完美通关（不输一场、斩了秘境之主、不下潜也算）${MIJING_SWEEP_NEED} 次以后，可以花一趟次数直接拿走首领那份的 ${Math.round(MIJING_SWEEP_RATE * 100)}%，不用再走岔口。也算走了一趟：记司绩，吃秘境天门、百草园的长期加成；不吃本周词缀，也不算悬赏。</p>
    ${bar(Math.min(st.perfect, MIJING_SWEEP_NEED), MIJING_SWEEP_NEED, st.canSweep ? 'is-full' : '')}
    ${foot(st.canSweep ? `扫荡得 ${gainRow(sweepGain)}` : `还要完美通关 ${MIJING_SWEEP_NEED - st.perfect} 次`, btn('扫荡', 'mj.sweep', '', { disabled: !st.canSweep || st.left <= 0, style: 'outline' }))}
    ${st.canSweep && st.left <= 0 ? tip(why) : ''}`, 'mj-sweep');
  return `${lastBox}
    <div class="shop-card xian-card mj-enter">
      <div class="shop-card-top"><b>入秘境</b><span class="shop-tag">${st.left > 0 ? `还能走 ${st.left} 趟` : d.locked ? '次数已锁' : '今日已满'}</span></div>
      <p>一趟五个岔口，每个二选一，最后是秘境之主。<b class="mj-em">气血、法力一趟连着算</b>，路上斗输了只剩一成五气血；收获先记在这趟里，<b class="mj-em">收手或打完才入账</b>，随时可以收手。</p>
      ${foeRow({ top: '守关', big: '主', name: boss.name, sub: `战力 ${fmt(bossPow)} · ${LAW_BY_ID[boss.law]?.name || ''}`, chance: ch, chanceText: chanceTag(ch), button: btn(st.left > 0 ? '进入' : d.locked ? '次数已锁' : '明日再来', 'mj.start', '', { disabled: st.left <= 0 }) })}
      ${why ? tip(why) : ''}
      ${humin ? tip(`身上护命丹 ${humin} 颗，秘境里每场斗法真扣。`) : `<div class="mj-warn">${PILL_ICON}<span>身上没有护命丹，气血见底时没得救。</span>${gotoBtn('去丹房', 'craft', 'dan')}</div>`}
    </div>
    ${sweepBox}
    ${card('秘境规矩', '', list([
      `秘境跟着你的境界往深处开：准圣是第一重，往后一境一重，共九重。`,
      `每天 ${MIJING_PER_DAY} 趟（落后太多的新人多一趟），明天零点刷新。`,
      `岔口有五种：直接拿、斗一场（赢了多拿，输了只拿一点）、法则考校（这道法则够重数就过，不用打）、拿材料换、灵泉或洞府回气、祭坛拿气血换宝。每走一步回 ${Math.round(MIJING_STEP_REGEN.hp * 100)}% 气血、${Math.round(MIJING_STEP_REGEN.mp * 100)}% 法力。`,
      `斩了秘境之主后可以「带伤下潜」，最多 ${MIJING_DIVE_MAX} 层：每层再走 ${MIJING_DIVE_NODES} 个岔口、打更强的首领，收获 ×${MIJING_DIVE_GAIN}；下潜后输给首领，整趟收获丢一半。`,
      `首领稀有掉落：${rareText(0)}。`,
    ]), 'mj-rules')}`;
}

/** 一个岔口选项。 */
function optHtml(x, run, key, opt, esc) {
  const pv = K.optionPreview(x, run, opt);
  const chips = (g) => Object.entries(g || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span title="${resName(k)}">${matIcon(k)}${fmt(v)}</span>`).join('');
  let tag = '';
  let extra = '';
  let cls = 'is-safe';
  if (pv.kind === 'take') tag = '<em>稳拿</em>';
  if (pv.kind === 'fight') {
    cls = 'is-risk';
    tag = `<em class="${chanceCls(pv.chance)}">${esc(pv.foe)} · ${chanceTag(pv.chance)}</em>`;
    extra = `<small>战力 ${fmt(pv.power)}；输了气血掉到一成五，只拿：${chips(pv.lose) || '什么都没有'}</small>`;
  }
  if (pv.kind === 'law') {
    cls = pv.pass ? 'is-law is-pass' : 'is-law';
    tag = `<em class="${pv.pass ? 'is-good' : 'is-bad'}">${pv.lawName}要${stageName(pv.need)} · 你${stageName(pv.have)}</em>`;
    extra = pv.pass ? (pv.buff ? `<small>还得赐福：本趟斗法 +${Math.round(pv.buff * 100)}%</small>` : '<small>够格，不用打</small>') : `<small>不够只拿：${chips(pv.fail) || '什么都没有'}</small>`;
  }
  if (pv.kind === 'pay') { cls = 'is-pay'; tag = `<em class="${pv.can ? '' : 'is-bad'}">付出 ${costRow(x, pv.cost)}</em>`; if (!pv.can) extra = '<small>手里材料不够</small>'; }
  if (pv.kind === 'bless') { cls = 'is-bless'; tag = `<em class="is-good">本趟后面斗法战力 +${Math.round(pv.buff * 100)}%</em>`; }
  if (pv.kind === 'heal') { cls = 'is-bless'; tag = `<em class="is-good">回气血 ${Math.round(pv.hp * 100)}%、法力 ${Math.round(pv.mp * 100)}%</em>`; }
  if (pv.kind === 'altar') { cls = 'is-pay'; tag = `<em class="${pv.can ? 'is-bad' : 'is-bad'}">扣气血 ${Math.round(pv.hp * 100)}%</em>`; if (!pv.can) extra = '<small>气血不够献祭</small>'; }
  return `<button type="button" class="mj-choice ${cls}" data-act="mj.pick" data-arg="${key}" ${pv.can ? '' : 'disabled'}>
    <b>${esc(opt.label)}</b>${tag}
    <span class="xd-cost">${chips(pv.gain)}</span>${extra}
  </button>`;
}

function mjRun(x, st, t, S, esc) {
  const run = st.run;
  const depth = Number(run.depth) || 0;
  const step = K.mijingStep(run);
  const humin = X.bagCount(x, 'humin');
  const hp = Number(run.hp ?? 1);
  const mp = Number(run.mp ?? 1);
  const nodes = (run.events?.length || 0) + 1;
  const curLog = (run.log || []).filter((l) => (Number(l.depth) || 0) === depth);
  const at = step.after ? nodes : run.step;
  const path = Array.from({ length: nodes }, (_, i) => {
    const lg = curLog.find((l) => l.step === i);
    const boss = i === nodes - 1;
    const cls = i < at ? (lg?.win === false ? 'is-lost' : 'is-done') : i === at ? 'is-now' : '';
    return `<li class="${cls}${boss ? ' is-boss' : ''}"><i></i><span>${boss ? '主' : i + 1}</span></li>`;
  }).join('');
  const mulNow = Math.pow(MIJING_DIVE_GAIN, depth);
  const n = S.mjNote;
  const note = n ? `<div class="mj-note ${n.good ? 'is-win' : 'is-lose'}"><b>${n.good ? '得' : '失'}</b><span>${esc(n.text)}</span>${gainsBig(n.got, '<em>一无所获</em>')}</div>` : '';
  let body;
  if (step.after) {
    const half = halfOf(run.gains);
    body = `
      <p class="mj-text">秘境之主已斩。前面的路更深更险，可以带着现在的伤往下潜（还能潜 ${MIJING_DIVE_MAX - depth} 层）。</p>
      <div class="mj-dive">
        ${list([
          `气血、法力不回满：现在气血 ${Math.round(hp * 100)}%、法力 ${Math.round(mp * 100)}%，护命丹 ${humin} 颗。`,
          `下潜第${CN[depth]}层：再走 ${MIJING_DIVE_NODES} 个岔口，打一个更强的首领；这一层新得的收获 ×${Math.round(Math.pow(MIJING_DIVE_GAIN, depth + 1) * 100) / 100}。`,
          '岔口斗输只是掉气血，收获不丢。',
          '<b class="is-bad">输给下潜的首领：整趟收获（连前面已得的）丢一半。</b>',
        ])}
        <div class="mj-cmp">
          <div><span>现在收手带走</span>${gainsBig(run.gains)}</div>
          <div class="is-risk"><span>下潜后首领没打过只剩</span>${gainsBig(half)}</div>
        </div>
      </div>
      <div class="mj-choices">
        <button type="button" class="mj-choice is-risk is-boss" data-act="mj.pick" data-arg="dive"><b>带伤下潜</b><em class="is-bad">收获 ×${MIJING_DIVE_GAIN}，输了丢一半</em></button>
        <button type="button" class="mj-choice is-safe" data-act="mj.pick" data-arg="leave"><b>见好就收</b><em>全部带走</em></button>
      </div>`;
  } else if (step.boss) {
    const fs = K.mijingFoeSpec(x, run, MIJING_BOSS_MULT, step.name, step.law);
    const ch = X.duelChance(K.mijingMeSpec(x, run), fs, { rules: K.mijingRunRules(run).rules });
    const power = K.mijingFoe(x, run, MIJING_BOSS_MULT, step.name, step.law);
    const bossGain = K.optionPreview(x, run, { kind: 'take', gain: MIJING_BOSS_GAIN }).gain;
    const ct = K.counterText(x, step.law);
    const loseText = depth > 0 ? '<b class="is-bad">已下潜：这一场输了，整趟收获丢一半。</b>' : '没下潜：输了路上的收获照样带走。';
    body = `
      <p class="mj-text">${esc(step.text)}。<span class="mj-buff">战力 ${fmt(power)} · ${LAW_BY_ID[step.law]?.name || ''}${ct ? ` · ${ct}` : ''}</span></p>
      <div class="mj-choices">
        <button type="button" class="mj-choice is-risk is-boss" data-act="mj.pick" data-arg="fight">
          <b>斩${esc(step.name)}</b><em class="${chanceCls(ch)}">${chanceTag(ch)}</em>
          <span class="xd-cost">${gainRow(bossGain)}</span>
          <small>可能另掉：${rareText(depth)}</small>
        </button>
        <button type="button" class="mj-choice is-safe" data-act="mj.pick" data-arg="leave"><b>见好就收</b><em>不打首领，带着已得的出去</em></button>
      </div>
      ${tip(loseText)}`;
  } else {
    body = `
      <p class="mj-text">${esc(step.text)}。${run.buff ? `<span class="mj-buff">本趟赐福：斗法战力 +${Math.round(run.buff * 100)}%</span>` : ''}</p>
      <div class="mj-choices">${optHtml(x, run, 'a', step.a, esc)}${optHtml(x, run, 'b', step.b, esc)}</div>`;
  }
  const leaveBtn = step.after ? '' : btn('收手出去', 'mj.pick', 'leave', { style: 'outline' });
  return `
    <div class="shop-card xian-card mj-run">
      <div class="mj-runtop"><span>${depth ? `下潜第${CN[depth - 1]}层 · 收获 ×${Math.round(mulNow * 100) / 100}` : '第一程'}</span><span>${run.lost ? '这趟输过一场，不算完美通关' : '还没输过'}</span></div>
      <ol class="mj-path" style="grid-template-columns:repeat(${nodes},minmax(0,1fr))">${path}</ol>
      ${vitals(hp, mp, humin)}
      ${note}
      ${body}
      <div class="mj-carry">
        <div class="mj-carry-k"><b>现在出去能带走</b><small>收获要收手或打完才入账</small></div>
        ${gainsBig(run.gains, '<em>还没有</em>')}
        ${leaveBtn ? `<div class="mj-carry-btn">${leaveBtn}</div>` : ''}
      </div>
    </div>`;
}

function mijingHtml(x, ctx) {
  const t = ctx.now();
  const S = ctx.state('trial');
  const st = K.mijingStatus(x, t);
  const head = mjHead(x, st, st.run, t);
  return head + (st.run ? mjRun(x, st, t, S, ctx.escapeHtml) : mjIdle(x, st, t, S));
}

// ---------- 镇魔天塔 ----------

/** 六种机制的小图（12×12）。 */
const MECH_ICON = {
  dun: px(R(2, 1, 8, 1, '#d8b4ff') + R(1, 2, 10, 5, '#8a5cc8') + R(2, 7, 8, 2, '#6c3cc0') + R(4, 9, 4, 1, '#4a2a8a') + R(5, 10, 2, 1, '#4a2a8a') + R(5, 3, 2, 5, '#e9d5ff') + R(3, 4, 6, 2, '#e9d5ff')),
  lei: px(R(6, 0, 4, 1, '#fff4c4') + R(5, 1, 4, 2, '#ffe699') + R(4, 3, 4, 2, '#ffcf5c') + R(3, 5, 6, 1, '#ffcf5c') + R(5, 6, 3, 2, '#e6b95c') + R(4, 8, 3, 2, '#e6b95c') + R(3, 10, 2, 2, '#c99a45')),
  huan: px(R(1, 3, 4, 7, '#8e99ad') + R(2, 2, 2, 1, '#8e99ad') + R(2, 5, 1, 1, '#06080e') + R(7, 2, 4, 8, '#e8fbff') + R(8, 1, 2, 1, '#e8fbff') + R(8, 4, 1, 1, '#06080e') + R(10, 4, 1, 1, '#06080e') + R(7, 10, 1, 1, '#e8fbff') + R(9, 10, 1, 1, '#e8fbff')),
  sheng: px(R(2, 2, 3, 1, '#7fe0a0') + R(7, 2, 3, 1, '#7fe0a0') + R(1, 3, 10, 3, '#58b98a') + R(2, 6, 8, 2, '#3f8a4a') + R(3, 8, 6, 1, '#2f7a58') + R(5, 9, 2, 1, '#2f7a58') + R(3, 3, 1, 1, '#d8f8e8') + R(5, 4, 2, 3, '#d8f8e8') + R(4, 5, 4, 1, '#d8f8e8')),
  fan: px(R(3, 2, 6, 8, '#a8682a') + R(4, 3, 4, 6, '#d89a4a') + R(1, 3, 2, 1, '#f07660') + R(9, 3, 2, 1, '#f07660') + R(0, 6, 3, 1, '#f07660') + R(9, 6, 3, 1, '#f07660') + R(1, 9, 2, 1, '#f07660') + R(9, 9, 2, 1, '#f07660') + R(5, 0, 2, 2, '#f07660')),
  su: px(R(1, 2, 6, 1, '#9fe8ff') + R(3, 4, 7, 1, '#6cd0f0') + R(0, 6, 9, 1, '#e8fbff') + R(2, 8, 7, 1, '#6cd0f0') + R(4, 10, 5, 1, '#9fe8ff') + R(9, 5, 2, 3, '#e8fbff')),
};
const YAMO_ICON = px(R(3, 1, 6, 1, '#ffe699') + R(2, 2, 8, 8, '#c99a45') + R(3, 10, 6, 1, '#7a5a24') + R(3, 3, 6, 6, '#a8382a') + R(5, 4, 2, 4, '#ffe699') + R(4, 5, 4, 1, '#ffe699'));
const STAT_NAME = { atk: '道攻', def: '护体', hp: '气血', spd: '遁速', spi: '神识', res: '韧性', crit: '会心', eva: '闪避' };
const adjText = (o) => Object.entries(o || {}).map(([k, v]) => `${STAT_NAME[k] || '属性'} ${signPct(v)}`).join('、');

/** 镇魔天塔：十段塔身，每段五十层；已爬到的亮起，红线是破境要的层数。 */
function towerScene(best, gateNeed) {
  const tiers = [];
  for (let i = 0; i < 10; i++) {
    const w = 30 - i * 2;
    const x0 = 60 - w / 2;
    const y = 50 - (i + 1) * 4.6;
    const lo = i * 50;
    const fill = Math.max(0, Math.min(1, (best - lo) / 50));
    tiers.push(R(x0 - 1, Math.round(y) - 1, w + 2, 1, '#06080e'));
    tiers.push(R(x0, Math.round(y), w, 3, '#1c1a2a'));
    if (fill > 0) tiers.push(`<rect class="${fill < 1 ? 'tw-lit' : ''}" x="${x0}" y="${Math.round(y)}" width="${Math.max(1, Math.round(w * fill))}" height="3" fill="${fill < 1 ? '#ffcf5c' : '#9c7c3c'}"/>`);
    for (let k = 2; k < w - 1; k += 4) tiers.push(R(x0 + k, Math.round(y) + 1, 1, 1, fill >= (k / w) && fill > 0 ? '#fff4c4' : '#2a2244'));
  }
  let gate = '';
  if (gateNeed > 0 && gateNeed <= TOWER_FLOORS) {
    const i = Math.min(9, Math.floor((gateNeed - 1) / 50));
    const y = Math.round(50 - (i + 1) * 4.6) + 1;
    const ok = best >= gateNeed;
    const c = ok ? '#58b98a' : '#f07660';
    gate = `${R(30, y, 60, 1, c)}${R(88, y - 3, 1, 4, c)}${R(89, y - 3, 4, 2, c)}`;
  }
  return `<svg class="tw-scene" viewBox="0 0 120 54" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">
    <defs><linearGradient id="twsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0712"/><stop offset="1" stop-color="#2a1022"/></linearGradient></defs>
    <rect width="120" height="54" fill="url(#twsky)"/>
    ${R(12, 8, 1, 1, '#d8b4ff')}${R(30, 4, 1, 1, '#f07660')}${R(96, 9, 1, 1, '#d8b4ff')}${R(108, 5, 1, 1, '#ffe699')}${R(80, 2, 1, 1, '#d8b4ff')}
    ${R(0, 44, 22, 10, '#14101c')}${R(98, 42, 22, 12, '#14101c')}${R(14, 40, 10, 14, '#1a1222')}${R(92, 46, 8, 8, '#1a1222')}
    ${tiers.join('')}
    ${R(57, 0, 6, 3, '#06080e')}${R(58, 1, 1, 1, '#f07660')}${R(61, 1, 1, 1, '#f07660')}
    ${gate}
    ${R(0, 50, 120, 4, '#06080e')}${R(40, 50, 40, 1, '#5a1018')}
  </svg>`;
}

function mechBox(m, floor) {
  return `<div class="tw-mech${m.off ? ' is-off' : ''}">
    <div class="tw-mech-ico">${MECH_ICON[m.id] || MECH_ICON.dun}</div>
    <div class="tw-mech-main"><b>${floor ? `第 ${floor} 层 · ` : ''}${m.name}${m.off ? '（已被禁断令封住）' : ''}</b><span>${m.desc}</span><small>破法：${m.hint}</small></div>
  </div>`;
}

/** 每张压魔令打下一层的胜算：在仙身的副本上挑上这张令，再问引擎要胜算（和真打时同一套算法）。 */
function yamoChances(x, t, ids) {
  const out = {};
  for (const id of ids) {
    const y = structuredClone(x);
    K.towerPickYamo(y, id || null);
    out[id || ''] = K.towerStatus(y, t).chance;
  }
  return out;
}

function towerHtml(x, ctx) {
  const t = ctx.now();
  const d = X.dayState(x, t);
  const st = K.towerStatus(x, t);
  const best = st.best;
  const gateNeed = X.XIAN_REALMS[x.realm]?.gate?.tower || 0;
  const nextNeed = X.XIAN_REALMS[x.realm + 1]?.gate?.tower || 0;
  const gateLine = gateNeed
    ? (best >= gateNeed
      ? `<span class="is-good">破${realmName(x.realm + 1)}要塔 ${gateNeed} 层：已够</span>${nextNeed ? `<span>再往上破${realmName(x.realm + 2)}要 ${nextNeed} 层</span>` : ''}`
      : `<span class="is-bad">破${realmName(x.realm + 1)}还要爬到第 ${gateNeed} 层，差 ${gateNeed - best} 层</span>`)
    : '<span>已是仙道顶点，塔层不再卡破境</span>';
  const head = `
    <div class="shop-card xian-card tw-head">
      <div class="tw-sky">${towerScene(best, gateNeed)}
        <div class="tw-title"><small>镇魔天塔 · 共 ${TOWER_FLOORS} 层</small><b>第 ${best} 层</b></div>
      </div>
      <div class="tw-gate">${gateLine}</div>
      <div class="mj-meta"><span>${d.locked ? '今日次数已锁' : `今日爬 ${st.climbs}/${TOWER_CLIMB_PER_DAY} 层 · 输 ${st.losses}/${TOWER_LOSSES_PER_DAY} 次`}</span><span>演武剩 ${st.practiceLeft}/${TOWER_PRACTICE_PER_DAY}</span></div>
    </div>`;

  let nextBox = '';
  if (st.next) {
    const f = st.next;
    const why = d.locked ? LOCK_TEXT
      : st.losses >= TOWER_LOSSES_PER_DAY ? '今天输了三次，明天零点再来（输了不耗东西）'
        : st.climbs >= TOWER_CLIMB_PER_DAY ? `今天爬得够多了（${TOWER_CLIMB_PER_DAY} 层），明天零点再来`
          : '';
    const seal = f.seal ? `<div class="tw-seal"><b>法则压制</b><span>这一层的魔将压你的${LAW_BY_ID[f.seal]?.name || ''}：你${stageName(x.laws?.[f.seal])}，战力 ${signPct(st.mod)}（圆满不增不减，每低一重 -4%、最多 -20%；入道 +4%、合道 +8%）</span></div>` : '';
    const firstGain = K.resolveCost(K.towerFirstGain(f.floor), f.tier);
    let yamo = '';
    if (f.yamo) {
      const ids = f.yamo.choices.map((q) => q.id);
      const chs = yamoChances(x, t, ['', ...ids]);
      const picked = f.yamo.picked;
      const row = (q) => {
        const on = picked === q.id;
        return `<div class="tw-yamo-it${on ? ' is-on' : ''}">
          <div class="tw-yamo-name">${YAMO_ICON}<b>${q.name}</b><em class="${chanceCls(chs[q.id])}">${chanceTag(chs[q.id])}</em></div>
          <div class="tw-yamo-cmp"><span class="is-good">削它：${q.mechOff ? '机制失效' : adjText(q.foe)}</span><span class="is-bad">削你：${adjText(q.me)}</span></div>
          ${btn(on ? '已选这张' : '用这张', 'trial.towerYamo', q.id, { disabled: on, style: on ? 'outline' : 'primary' })}
        </div>`;
      };
      yamo = `<div class="tw-yamo">
        <div class="tw-yamo-top"><b>压魔令（三选一）</b><span>不用令：${chanceTag(chs[''])}</span></div>
        <p>第 ${f.floor} 层是大首领，比平时强一成半。挑一张令削它，你自己也吃一条副作用；不挑也能打。</p>
        ${f.yamo.choices.map(row).join('')}
        ${picked ? foot('想换回不用令', btn('不用令', 'trial.towerYamo', '', { style: 'ghost' })) : ''}
      </div>`;
    }
    nextBox = `
      <div class="shop-card xian-card tw-next${f.big ? ' is-big' : f.boss ? ' is-boss' : ''}">
        <div class="shop-card-top"><b>${f.big ? '大首领' : f.boss ? '镇守魔将' : '下一层'}</b><span class="shop-tag">第 ${f.floor} 层</span></div>
        ${foeRow({ top: '第', big: f.floor, name: f.name, sub: `${LAW_BY_ID[f.law]?.name || ''} · 战力 ${fmt(f.power)}`, chance: st.chance, chanceText: chanceTag(st.chance), button: btn('挑战', 'trial.towerFight', '', { disabled: !st.canFight }) })}
        ${why ? tip(why) : ''}
        ${f.mech ? mechBox(f.mech) : ''}
        ${seal}
        ${yamo}
        ${foot(`首通得 ${gainRow(firstGain)}`, '')}
      </div>`;
  } else {
    nextBox = card('镇魔天塔已登顶', `${TOWER_FLOORS} 层`, `<p>五百层全部镇平。还能每天领镇魔所得，演武会重打塔顶。</p>`, 'is-open');
  }

  const sweepGain = best >= 1 ? K.resolveCost(K.towerSweepGain(best), tierOfRealm(Math.min(9, Math.floor(towerLevel(best))))) : {};
  const swept = Boolean(st.swept);
  const pracWhy = d.locked ? LOCK_TEXT : st.practiceLeft <= 0 ? '今天的演武用完了，明天零点刷新' : '';
  const sweepWhy = d.locked ? LOCK_TEXT : best < 1 ? '先爬过第一层' : swept ? '今天领过了，明天零点再来' : '';
  const side = `
    <div class="shop-card xian-card tw-side">
      <div class="tw-side-row">
        <div><b>免费演武</b><span>打${st.next ? '下一层' : '塔顶'}试手：不计输赢、不给东西，先看清它的机制。今天还剩 ${st.practiceLeft} 次。</span></div>
        ${btn('演武', 'trial.towerPrac', '', { disabled: st.practiceLeft <= 0, style: 'outline' })}
      </div>
      ${pracWhy ? tip(pracWhy) : ''}
      <div class="tw-side-row">
        <div><b>镇魔所得</b><span>每天按最高层领一次：${gainRow(sweepGain, '还没有')}</span></div>
        ${btn(swept ? '已领' : '领取', 'trial.towerSweep', '', { disabled: Boolean(sweepWhy) })}
      </div>
      ${sweepWhy && !swept ? tip(sweepWhy) : ''}
    </div>`;

  // 前方的镇守：下一层之后的两道机制谜题
  const ahead = [];
  for (let f = Math.ceil((best + 2) / 5) * 5; f <= TOWER_FLOORS && ahead.length < 2; f += 5) {
    const foe = K.towerFoe(x, f);
    if (foe.mech) ahead.push(mechBox(foe.mech, f));
  }
  const aheadBox = ahead.length ? card('前方镇守', '早做准备', `<p>每五层是一位镇守魔将，各带一道机制；每五十层是大首领，开打前能挑压魔令。</p>${ahead.join('')}`, 'tw-ahead') : '';

  const legend = `<details class="tw-legend"><summary>六种机制怎么破</summary>${TOWER_MECHS.map((m) => mechBox({ id: m.id, name: m.name, desc: m.desc, hint: m.hint })).join('')}</details>`;
  const rules = card('天塔规矩', '', list([
    towerGateText(),
    `每天最多爬 ${TOWER_CLIMB_PER_DAY} 层，输 ${TOWER_LOSSES_PER_DAY} 次就收手；输了不耗任何东西。`,
    '首通一层给精金、仙晶；镇守魔将另给器魂精魄，每十层给器图，每二十五层给丹方残页。',
  ]) + legend, 'tw-rules');
  return head + nextBox + side + aheadBox + rules;
}

// ---------- 十道分塔 ----------
function branchHtml(x, ctx) {
  const t = ctx.now();
  const S = ctx.state('trial');
  const d = X.dayState(x, t);
  const st = K.branchStatus(x, t);
  if (!st.open) {
    return card('十道分塔', `${realmName(BRANCH_MIN_REALM)}境开放`, `
      <p>十道法则各有一座 ${BRANCH_FLOORS} 层的分塔，<b class="mj-em">只能用那一道当主修</b>去打，考的是每一道都修到家。</p>
      ${list([
        `修到${realmName(BRANCH_MIN_REALM)}境开放，你现在是${realmName(x.realm)}境。`,
        `开放后每天十道合计最多爬 ${BRANCH_CLIMB_PER_DAY} 层，输 ${BRANCH_LOSSES_PER_DAY} 次收手；输了不耗东西。`,
        '首通给道韵精粹和这道法则的领悟；每十层是道魔，带一道机制，另给器魂精魄。',
      ])}
      <div class="br-list is-locked">${st.list.map((l) => `<div class="br-row"><b>${l.name}</b><span>${stageName(l.level)}</span></div>`).join('')}</div>`, 'is-locked');
  }
  const why = d.locked ? LOCK_TEXT
    : st.climbs >= BRANCH_CLIMB_PER_DAY ? `今天已爬 ${BRANCH_CLIMB_PER_DAY} 层，明天零点刷新`
      : st.losses >= BRANCH_LOSSES_PER_DAY ? `今天输满 ${BRANCH_LOSSES_PER_DAY} 次了，明天零点刷新`
        : '';
  const main = x.dao?.main || x.mainLaw;
  const open = st.list.filter((l) => l.next);
  const selId = (S.brSel && st.list.some((l) => l.id === S.brSel)) ? S.brSel : (open.find((l) => l.id === main) || open[0] || st.list[0]).id;
  const sel = st.list.find((l) => l.id === selId);
  const total = st.list.reduce((a, l) => a + l.best, 0);
  const tw = K.towerStatus(x, t);
  const pracLeft = tw.practiceLeft;
  let detail;
  if (sel.next) {
    const f = sel.next;
    const ch = K.branchChance(x, sel.id);
    detail = `
      <div class="shop-card xian-card br-sel">
        <div class="shop-card-top"><b>${sel.name}分塔</b><span class="shop-tag">${sel.best}/${BRANCH_FLOORS} 层</span></div>
        ${bar(sel.best, BRANCH_FLOORS)}
        <p>以${sel.name}为主修应战（你${stageName(sel.level)}），原来的辅修照带，神通按默认顺序放。</p>
        ${foeRow({ top: '第', big: f.floor, name: f.name, sub: `${LAW_BY_ID[f.law]?.name || ''} · 战力 ${fmt(f.power)}`, chance: ch, chanceText: chanceTag(ch), button: btn('挑战', 'trial.branchFight', sel.id, { disabled: !st.canFight }) })}
        ${why ? tip(why) : ''}
        ${f.mech ? mechBox(f.mech) : ''}
        ${foot(`首通得 ${gainRow(K.branchFirstGain(f.floor))}，${sel.level >= X.LAW_HE ? `${sel.name}已合道，领悟不再涨` : `${sel.name}领悟约 +${120 + 4 * f.floor}`}`, btn('演武', 'trial.branchPrac', sel.id, { disabled: pracLeft <= 0, style: 'outline' }))}
        ${tip(`演武和镇魔天塔共用每天 ${TOWER_PRACTICE_PER_DAY} 次，今天还剩 ${pracLeft} 次；不计输赢、不给东西。`)}
      </div>`;
  } else {
    detail = card(`${sel.name}分塔`, '已登顶', `<p>${sel.name}分塔 ${BRANCH_FLOORS} 层全部打穿。换一道接着爬。</p>`, 'is-open');
  }
  const rows = st.list.map((l) => {
    const ch = l.next ? K.branchChance(x, l.id) : null;
    return `<button type="button" class="br-row${l.id === selId ? ' is-on' : ''}${l.next ? '' : ' is-top'}" data-act="trial.branchSel" data-arg="${l.id}">
      <b>${l.name}</b><span>${stageName(l.level)}</span>
      <i class="br-bar"><i style="width:${(l.best / BRANCH_FLOORS * 100).toFixed(1)}%"></i></i>
      <span class="br-n">${l.best}/${BRANCH_FLOORS}</span>
      ${ch == null ? '<em class="is-good">登顶</em>' : `<em class="${chanceCls(ch)}">${chanceWord(ch)}</em>`}
    </button>`;
  }).join('');
  return `
    <div class="shop-card xian-card br-head">
      <div class="shop-card-top"><b>十道分塔</b><span class="shop-tag">合计 ${total}/${BRANCH_FLOORS * LAWS.length} 层</span></div>
      <div class="br-today"><span>今天还能爬</span><b>${d.locked ? 0 : Math.max(0, BRANCH_CLIMB_PER_DAY - st.climbs)}</b><span>层（十道合计每天 ${BRANCH_CLIMB_PER_DAY} 层）· 输 ${st.losses}/${BRANCH_LOSSES_PER_DAY} 次</span></div>
    </div>
    ${detail}
    <div class="shop-card xian-card">
      <div class="shop-card-top"><b>十道一览</b><span class="shop-tag">点一道看详情</span></div>
      <div class="br-list">${rows}</div>
    </div>`;
}

// ---------- 每日秘考 ----------
function examHtml(x, ctx) {
  const t = ctx.now();
  const d = X.dayState(x, t);
  const st = K.examStatus(x, t);
  const tomorrow = K.examLaws(t + X.DAY).map((id) => LAW_BY_ID[id]?.name).join('、');
  if (!st.open) {
    return card('每日秘考', `${realmName(EXAM_MIN_REALM)}境开放`, `
      <p>每天开两道法则的考题：用那一道当主修，和同境界、同一道主修的古碑灵斗一场（同道内战），比的是这道法则修得多深。</p>
      ${list([`修到${realmName(EXAM_MIN_REALM)}境开放，你现在是${realmName(x.realm)}境。`, `赢了得这道法则领悟 +${EXAM_WIN.law}、道韵 ${EXAM_WIN.daoyun}；输了也有领悟 +${EXAM_LOSE.law}、道韵 ${EXAM_LOSE.daoyun}。`])}`, 'is-locked');
  }
  const doneN = st.list.filter((l) => l.done).length;
  const rows = st.list.map((l) => {
    const why = d.locked ? '日期不对' : l.done ? '今天考过了' : '';
    return `<div class="ex-law${l.done ? ' is-done' : ''}">
      ${foeRow({ top: '今日', big: l.name.slice(0, 1), name: `${l.name}古碑灵`, sub: `你${stageName(l.level)}`, chance: l.done ? null : l.chance, chanceText: l.done ? '已考' : chanceTag(l.chance), button: btn(l.done ? '已考' : '应考', 'trial.examTake', l.id, { disabled: l.done }) })}
      <div class="ex-pow"><span>你的战力 <b>${fmt(l.power)}</b></span><span>古碑灵 <b>${fmt(l.foe)}</b></span></div>
      <div class="ex-gain"><span class="is-good">赢：领悟 +${EXAM_WIN.law}、${gainRow({ daoyun: EXAM_WIN.daoyun })}</span><span>输：领悟 +${EXAM_LOSE.law}、${gainRow({ daoyun: EXAM_LOSE.daoyun })}</span></div>
      ${l.maxed ? tip(`${l.name}已合道，领悟不再涨，只得道韵精粹。`) : ''}
      ${why && !l.done ? tip(why) : ''}
    </div>`;
  }).join('');
  return card('每日秘考', `今日 ${doneN}/${st.list.length}`, `
    <p>今天开考两道法则，每道考一次。你以这一道当主修应考，对手是同境界、同主修的古碑灵，<b class="mj-em">同道内战，比的是这道法则的重数和辅修搭配</b>。</p>
    ${rows}
    ${d.locked ? tip(LOCK_TEXT) : tip(`明天零点换题：${tomorrow}。领悟数是基数，官职、新人追赶另有加成。`)}`, 'ex-card');
}

// ---------- 红点 ----------
/** 只用今天的次数算（重画时每次都跑，避免估胜率）。 */
function dots(x, t) {
  const d = X.dayState(x, t);
  const lk = Boolean(d.locked);
  const rt = X.realmTrialInfo(x);
  const trial = !lk && ((d.trials || 0) < X.TRIALS_PER_DAY || Boolean(rt?.open && rt.pills > 0 && (d.rtrials || 0) < X.REALM_TRIALS_PER_DAY && rt.cooldown <= 0));
  const mj = K.mijingStatus(x, t);
  const mjDot = Boolean(mj.run) || mj.left > 0;
  const best = Number(x.craft?.tower?.best) || 0;
  const tower = !lk && ((best < TOWER_FLOORS && (d.twLoss || 0) < TOWER_LOSSES_PER_DAY && (d.twClimb || 0) < TOWER_CLIMB_PER_DAY) || (best >= 1 && !d.twSweep));
  const br = x.craft?.tower?.br || {};
  const branch = !lk && x.realm >= BRANCH_MIN_REALM && (d.brClimb || 0) < BRANCH_CLIMB_PER_DAY && (d.brLoss || 0) < BRANCH_LOSSES_PER_DAY && LAWS.some((l) => (Number(br[l.id]) || 0) < BRANCH_FLOORS);
  const exam = !lk && x.realm >= EXAM_MIN_REALM && K.examLaws(t).some((id) => (Number(d[`ex_${id}`]) || 0) < EXAM_PER_LAW);
  return { trial, mj: mjDot, tower, branch, exam };
}

// ---------- 结果一句话 ----------
const gainLine = (r) => [
  r.dx ? `道行 +${fmt(r.dx)}` : '',
  r.law ? `法则领悟 +${fmt(r.law)}` : '',
  r.layers ? `境界上涨 ${r.layers} 层` : '',
  r.lawUps?.length ? r.lawUps.join('，') : '',
].filter(Boolean).join('，');
const withGot = (got, pre = '得') => (gainText(got) ? `${pre}${gainText(got)}` : '');

/** 塔层门槛说明：从境界表算，门槛一改这里跟着变。 */
function towerGateText() {
  const R = X.XIAN_REALMS;
  const g = R.map((r, i) => ({ to: R[i + 1]?.name, n: r.gate?.tower })).filter((o) => o.to && o.n);
  if (!g.length) return '';
  const steps = g.slice(2).map((o, i) => o.n - g[i + 1].n);
  const even = steps.length && steps.every((d) => d === steps[0]);
  const head = g.slice(0, 2).map((o) => `破${o.to}要 ${o.n} 层`).join('、');
  return `塔层是破境门槛：${head}${even ? `，往后每破一境多要 ${steps[0]} 层` : ''}，破${g[g.length - 1].to}要 ${g[g.length - 1].n} 层。`;
}

export default {
  tab: 'trial',
  subs: (x, ctx) => {
    const r = dots(x, ctx.now());
    return [['trial', '仙道试炼', r.trial], ['mj', '九重秘境', r.mj], ['tower', '镇魔天塔', r.tower], ['branch', '十道分塔', r.branch], ['exam', '每日秘考', r.exam]];
  },
  dot(x, t) {
    const r = dots(x, t);
    return r.trial || r.mj || r.tower || r.branch || r.exam;
  },
  view(sub, x, meta, ctx) {
    switch (sub) {
      case 'mj': return mijingHtml(x, ctx);
      case 'tower': return towerHtml(x, ctx);
      case 'branch': return branchHtml(x, ctx);
      case 'exam': return examHtml(x, ctx);
      default: return trialHtml(x, ctx);
    }
  },
  uiActs: ['trial.branchSel'],
  acts: {
    'trial.daily': (x, arg, t) => X.dailyTrial(x, t),
    'trial.realm': (x, arg, t) => X.realmTrial(x, t),
    'mj.start': (x, arg, t) => K.mijingStart(x, t),
    'mj.pick': (x, arg, t) => K.mijingChoose(x, arg, t),
    'mj.sweep': (x, arg, t) => K.mijingSweep(x, t),
    'trial.towerFight': (x, arg, t) => K.towerFight(x, t),
    'trial.towerPrac': (x, arg, t) => K.towerPractice(x, t),
    'trial.towerSweep': (x, arg, t) => K.towerSweep(x, t),
    'trial.towerYamo': (x, arg) => K.towerPickYamo(x, arg || null),
    'trial.branchFight': (x, arg, t) => K.branchFight(x, arg, t),
    'trial.branchPrac': (x, arg, t) => (x.realm < BRANCH_MIN_REALM ? { ok: false, reason: `${realmName(BRANCH_MIN_REALM)}境才开十道分塔` } : K.towerPractice(x, t, arg)),
    'trial.branchSel': (x, arg, t, ctx) => { ctx.state('trial').brSel = arg; return { ok: true }; },
    'trial.examTake': (x, arg, t) => K.examTake(x, arg, t),
  },
  after(kind, res, x, ctx, arg) {
    const S = ctx.state('trial');
    const me = x?.name || '仙身';
    switch (kind) {
      case 'trial.daily':
        ctx.openFight({ title: `仙道试炼 · ${res.foe.name}`, me, foe: res.foe.name, win: res.win, log: res.log, play: res.play, result: `${res.win ? '胜了' : '败了'}，${gainLine(res) || '没有收获'}。` });
        break;
      case 'trial.realm':
        ctx.openFight({ title: res.name, me, foe: res.foe.name, win: res.win, log: res.log, play: res.play, result: res.win ? `${res.name}已过，可以破境了。` : `没渡过去，用掉一颗渡劫丹；调息一天后再来，下次战力 +${Math.round((res.stacks || 0) * X.JIEYUN_STEP * 100)}%。` });
        break;
      case 'mj.start':
        S.mjLast = null; S.mjNote = null;
        ctx.sfx?.play?.('chime');
        ctx.toast(`踏入${res.name}`);
        break;
      case 'mj.sweep':
        S.mjLast = { total: res.got, text: '扫荡', win: true };
        ctx.toast(`扫荡完，${withGot(res.got) || '没有收获'}`, 'gold');
        break;
      case 'mj.pick': {
        S.mjNote = null;
        if (arg === 'leave') {
          S.mjLast = { total: res.total, text: '见好就收', win: false };
          ctx.toast(`收手出了秘境，${withGot(res.got, '带走') || '两手空空'}`, 'gold');
          break;
        }
        if (arg === 'dive') {
          S.mjNote = { good: true, text: `带伤下潜第${CN[(res.dive || 1) - 1]}层，后面的收获 ×${Math.round(Math.pow(MIJING_DIVE_GAIN, res.dive || 1) * 100) / 100}`, got: {} };
          ctx.toast('带伤下潜');
          break;
        }
        if (arg === 'fight') {
          // 秘境之主：弹完整战报
          const f = res.fight;
          let result;
          if (f.win && res.after) result = `斩了${f.foe}，${withGot(res.got) || '没掉东西'}。可以带伤下潜，也可以收手。`;
          else if (f.win) result = `斩了${f.foe}，潜到最深，整趟收获入账：${gainText(res.total) || '没有'}。`;
          else if (res.lostHalf) result = `没打过${f.foe}，下潜失手，整趟收获丢了一半，只带回：${gainText(res.total) || '没有'}。`;
          else result = `没打过${f.foe}，带回路上所得：${gainText(res.total) || '没有'}。`;
          if (f.pills) result += `服了 ${f.pills} 颗护命丹。`;
          ctx.openFight({ title: `九重秘境 · ${f.foe}`, me, foe: f.foe, win: f.win, log: f.log, play: f.play, result });
          if (res.after) S.mjNote = { good: true, text: `斩了${f.foe}${f.pills ? `，服了 ${f.pills} 颗护命丹` : ''}`, got: res.got };
          if (res.done) S.mjLast = { total: res.total, text: f.win ? '潜到最深' : res.lostHalf ? '下潜失手，丢了一半' : '首领没打过', win: f.win };
          break;
        }
        // 岔口：结果就地显示
        if (res.fight) {
          const f = res.fight;
          S.mjNote = { good: f.win, text: f.win ? `斩了${f.foe}${f.pills ? `，服了 ${f.pills} 颗护命丹` : ''}` : `没打过${f.foe}，狼狈逃开，气血只剩 ${Math.round(MIJING_FLEE_HP * 100)}%${f.pills ? `，还用掉 ${f.pills} 颗护命丹` : ''}`, got: res.got };
          if (f.win) ctx.sfx?.play?.('chime');
        } else if (res.kind === 'law') {
          S.mjNote = { good: Boolean(res.pass), text: res.pass ? '法则够格，过了' : '法则重数不够，只捡到一点', got: res.got };
        } else if (res.kind === 'heal') {
          S.mjNote = { good: true, text: `调息过后，现在气血 ${Math.round((res.hp || 0) * 100)}%、法力 ${Math.round((res.mp || 0) * 100)}%`, got: {} };
        } else if (res.kind === 'bless') {
          S.mjNote = { good: true, text: '得了赐福，本趟后面斗法更强', got: {} };
        } else {
          S.mjNote = { good: true, text: res.kind === 'altar' ? (gainText(res.got) ? '献了气血，换来宝物（出秘境才入账）' : '硬冲了出去，受了点伤') : '收进囊中（出秘境才入账）', got: res.got };
        }
        break;
      }
      case 'trial.towerFight':
        ctx.openFight({
          title: `镇魔天塔 · 第 ${res.floor} 层`, me, foe: res.foe.name, win: res.win, log: res.log, play: res.play,
          result: res.win ? `登上第 ${res.floor} 层，${withGot(res.got) || '没有首通奖励'}。` : `没打过第 ${res.floor} 层。输了不耗东西，看清它的路数再来。`,
        });
        break;
      case 'trial.towerPrac':
      case 'trial.branchPrac':
        ctx.openFight({ title: `演武 · ${res.foe.name}`, me, foe: res.foe.name, win: res.win, log: res.log, play: res.play, result: `演武${res.win ? '赢了' : '输了'}，不计输赢、不给东西。今天还能演武 ${res.left} 次。` });
        break;
      case 'trial.towerSweep':
        ctx.toast(`领到镇魔所得：${gainText(res.got) || '没有'}`, 'gold');
        break;
      case 'trial.towerYamo': {
        const q = TOWER_YAMO.find((y) => y.id === arg);
        ctx.toast(q ? `挑了${q.name}` : '不用压魔令');
        break;
      }
      case 'trial.branchFight': {
        const name = LAW_BY_ID[arg]?.name || '';
        const law = res.law ? `${name}领悟 +${fmt(res.law)}` : '';
        ctx.openFight({
          title: `${name}分塔 · 第 ${res.floor} 层`, me, foe: res.foe.name, win: res.win, log: res.log, play: res.play,
          result: res.win ? `登上${name}分塔第 ${res.floor} 层，${[withGot(res.got), law, ...(res.lawUps || [])].filter(Boolean).join('，')}。` : `没打过第 ${res.floor} 层。输了不耗东西。`,
        });
        break;
      }
      case 'trial.examTake':
        ctx.openFight({
          title: `每日秘考 · ${res.name}`, me, foe: res.foe.name, win: res.win, log: res.log, play: res.play,
          result: `${res.win ? '考过了' : '没考过'}，${[res.law ? `${res.name}领悟 +${fmt(res.law)}` : '', withGot(res.got), ...(res.lawUps || [])].filter(Boolean).join('，') || '没有收获'}。`,
        });
        break;
      default: break;
    }
  },
};
