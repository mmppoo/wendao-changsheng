/**
 * 仙界「法则」页：十道法则进境、改参悟方向（领悟进哪一道；斗法主修在道谱里另设）、瓶颈秘考（文考 + 武考）、万法圆满进度。
 * 规则在 engine/xian.js（法则）和 engine/xianCraft.js（瓶颈秘考）。
 *
 * 瓶颈：法则冲圆满（5 重）、入道（6 重）、合道（7 重）要先过文考和武考。
 * - 「下一重要考」：gateTarget > 0，领悟还没攒满，可以先去考；
 * - 「卡在瓶颈」：gateTarget > 0 而且领悟已经攒满——不考就再也不涨（醒目标出）。
 * 页内状态 ctx.state('law')：open 展开哪一道、picks 文考选了什么、rule 武考选了哪种、last 上一次交卷结果。
 */
import * as X from '../engine/xian.js';
import * as K from '../engine/xianCraft.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import { WANFA_BONUS, GATE_QUESTIONS, GATE_WEN_CD_H, GATE_WU_CD_H } from '../data/xianCraft.js';
import { fmt, pct, bar, card, foot, btn, tip, leftText, chanceWord, chanceCls } from './xianKit.js';

const STAGE = X.XIAN_LAW_STAGES;

/**
 * 参悟方向那一道合道后，规则会自动换到下一道没合道的法则。
 * 包一层动作：动作前后参悟方向变了，就在结果里带上 mainMoved，after 里弹提示。神庭、仙身页也用。
 */
export function watchMain(fn) {
  return (x, ...rest) => {
    const before = x?.mainLaw;
    const r = fn(x, ...rest);
    if (r && typeof r === 'object' && r.ok !== false && x && before && x.mainLaw && x.mainLaw !== before) {
      return { ...r, mainMoved: { from: before, to: x.mainLaw } };
    }
    return r;
  };
}
/** 参悟方向自动换了的提示（没换返回空字）。 */
export function mainMovedText(res) {
  const m = res?.mainMoved;
  if (!m) return '';
  return `${LAW_BY_ID[m.from]?.name || ''}已合道，参悟方向自动换到${LAW_BY_ID[m.to]?.name || ''}`;
}

/** 这道法则的瓶颈情况；没有瓶颈返回 null。stuck：领悟攒满了、不考不涨。 */
export function gateOf(x, lid, t) {
  const target = K.gateTarget(x, lid);
  if (!target) return null;
  const g = K.gateStatusOf(x, lid, t);
  const stuck = X.lawStuck(x, lid);
  const canWen = !g.wen && g.wenCd <= 0;
  const canWu = !g.wu && g.wuCd <= 0;
  return { ...g, stuck, canWen, canWu, can: canWen || canWu };
}

/** 卡在瓶颈、现在就能去考的法则（红点用）。 */
function stuckReady(x, t) {
  return LAWS.some((l) => { const g = gateOf(x, l.id, t); return g && g.stuck && g.can; });
}

function stuckLine(g) {
  const left = [!g.wen && '文考', !g.wu && '武考'].filter(Boolean).join('和');
  return `卡在瓶颈：要过${left}`;
}

// ---------- 文考 ----------
function wenHtml(x, lid, g, t, S, esc) {
  const last = S.last && S.last.lid === lid ? S.last : null;
  const lastHtml = last ? `<div class="xl-result ${last.pass ? 'is-ok' : 'is-bad'}">
      <b>上次交卷：答对 ${last.right}/${last.total}，${last.pass ? '过了' : '没过'}</b>
      ${last.quiz.map((q, i) => {
    const mine = last.picks[i];
    const ok = mine === last.keys[i];
    return `<p class="${ok ? 'is-ok' : 'is-bad'}">${i + 1}. ${esc(q.q)}<br><span>你选：${mine == null || mine < 0 ? '没选' : esc(q.opts[mine] || '')}${ok ? ' · 对' : ` · 错，应选「${esc(q.opts[last.keys[i]] || '')}」`}</span></p>`;
  }).join('')}
    </div>` : '';
  if (g.wen) return `<div class="xl-step is-done"><b>文考</b><span>已过</span></div>${lastHtml}`;
  if (g.wenCd > 0) {
    return `<div class="xl-step is-cd"><b>文考</b><span>没过，还要歇 ${leftText(g.wenCd)}</span></div>${lastHtml}`;
  }
  const quiz = K.gateQuiz(x, lid, t);
  if (!quiz.ok) return `<div class="xl-step"><b>文考</b><span>${esc(quiz.reason)}</span></div>`;
  const picks = (S.picks && S.picks[lid]) || [];
  const qs = quiz.questions.map((q, i) => `<div class="xl-q">
      <p>${i + 1}. ${esc(q.q)}</p>
      <div class="xl-opts">${q.opts.map((o, oi) => `<button type="button" class="xl-opt${picks[i] === oi ? ' is-on' : ''}" data-act="law.pick" data-arg="${lid}:${i}:${oi}">${esc(o)}</button>`).join('')}</div>
    </div>`).join('');
  const missing = quiz.questions.filter((_, i) => picks[i] == null).length;
  return `<div class="xl-step"><b>文考</b><span>${GATE_QUESTIONS} 题斗法常识，错 2 题算没过，没过要歇 ${GATE_WEN_CD_H} 小时</span></div>
    ${lastHtml}
    ${qs}
    ${foot(missing ? `还有 ${missing} 题没选` : '选好了就交卷', btn('交卷', 'law.wen', `${lid}:${quiz.questions.map((_, i) => picks[i] ?? -1).join('.')}`, { disabled: missing > 0 }))}`;
}

// ---------- 武考 ----------
function wuHtml(x, lid, g, S, esc) {
  if (g.wu) return '<div class="xl-step is-done"><b>武考</b><span>已过</span></div>';
  if (g.wuCd > 0) return `<div class="xl-step is-cd"><b>武考</b><span>没过，还要歇 ${leftText(g.wuCd)}</span></div>`;
  // 过关把握要真打 24 场来估，按「法则、瓶颈、战力」记在页内状态里，选题时不重算
  const ck = `${lid}|${g.target}|${X.playerPower(x)}`;
  S.wuP ||= {};
  if (!S.wuP[ck]) S.wuP[ck] = Object.fromEntries(K.gateWuRules(x, lid).map((r) => [r.id, K.gateWuChance(x, lid, r.id)]));
  const rules = K.gateWuRules(x, lid).map((r) => ({ ...r, p: S.wuP[ck][r.id] }));
  const best = rules.reduce((a, b) => (b.p > a.p ? b : a), rules[0]);
  const sel = rules.find((r) => r.id === (S.rule && S.rule[lid])) || best;
  const rows = rules.map((r) => `<button type="button" class="xl-rule${r.id === sel.id ? ' is-on' : ''}" data-act="law.rule" data-arg="${lid}:${r.id}">
      <b>${esc(r.name)}</b><span>${esc(r.text)}</span><em class="${chanceCls(r.p)}">${chanceWord(r.p)} ${pct(r.p)}</em>
    </button>`).join('');
  return `<div class="xl-step"><b>武考</b><span>对手是你的镜像「${esc(g.name)}守关古碑灵」，三种考法挑一种；赢了还要达到条件才算过，没过要歇 ${GATE_WU_CD_H} 小时</span></div>
    <div class="xl-rules">${rows}</div>
    ${foot(`考法：${esc(sel.name)} · 过关把握 ${pct(sel.p)}`, btn('开打', 'law.wu', `${lid}:${sel.id}`))}`;
}

// ---------- 一道法则展开 ----------
function paneHtml(x, l, g, t, S, esc) {
  const lv = x.laws[l.id] || 0;
  const main = x.mainLaw === l.id;
  const mainLine = lv >= X.LAW_HE
    ? tip('已经合道，这一道修到头了，不能再当参悟方向。')
    : main
      ? tip('这是你的参悟方向：天时、差事、试炼得的领悟都进这一道。合道后会自动换到下一道没合道的法则。')
      : foot('天时、差事、试炼得的领悟只进参悟方向那一道。斗法用哪道主修在道谱里另设。', btn('设为参悟方向', 'law.main', l.id, { style: 'outline' }));
  if (!g) return `<div class="xl-pane">${mainLine}</div>`;
  const need = X.lawNeed(lv);
  const exp = x.lawExp[l.id] || 0;
  const head = g.stuck
    ? `<p class="xl-warn">领悟已经攒满（${fmt(exp)}/${fmt(need)}），不过秘考就一点都不会再涨。文考、武考都过了，立刻迈入「${g.stage}」。</p>`
    : `<p>冲「${g.stage}」要先过文考和武考。可以现在就考，过了以后领悟攒满（还差 ${fmt(Math.max(0, need - exp))}）自动迈入。</p>`;
  return `<div class="xl-pane">
    ${mainLine}
    <div class="xl-exam">
      ${head}
      ${wenHtml(x, l.id, g, t, S, esc)}
      ${wuHtml(x, l.id, g, S, esc)}
    </div>
  </div>`;
}

function lawHtml(x, ctx) {
  const t = ctx.now();
  const esc = ctx.escapeHtml;
  const S = ctx.state('law');
  const gates = Object.fromEntries(LAWS.map((l) => [l.id, gateOf(x, l.id, t)]));
  // 卡在瓶颈的排最前；没点开过时，自动展开第一道能考的（手机上一进来就看得到考题）
  const order = [...LAWS.filter((l) => gates[l.id]?.stuck), ...LAWS.filter((l) => !gates[l.id]?.stuck)];
  if (S.open === undefined) S.open = LAWS.find((l) => gates[l.id]?.stuck && gates[l.id].can)?.id ?? null;
  const rows = order.map((l) => {
    const lv = x.laws[l.id] || 0;
    const need = X.lawNeed(lv);
    const exp = x.lawExp[l.id] || 0;
    const main = x.mainLaw === l.id;
    const g = gates[l.id];
    const open = S.open === l.id;
    const cls = lv >= X.LAW_HE ? 'is-he' : lv >= X.LAW_RU ? 'is-ru' : lv >= X.LAW_FULL ? 'is-full' : '';
    const tag = g ? (g.stuck ? '<i class="xl-tag is-stuck">卡在瓶颈</i>' : '<i class="xl-tag">下一重要考</i>') : '';
    return `<div class="xl-row${open ? ' is-open' : ''}${g?.stuck ? ' is-stuck' : ''}">
      <button type="button" class="xian-law ${cls}${main ? ' is-main' : ''}" data-act="law.open" data-arg="${l.id}">
        <span class="xl-el">${esc(l.element)}</span>
        <span class="xl-main"><b>${esc(l.name)}${tag}</b><em>${STAGE[lv]}${main ? ' · 参悟方向' : ''}</em>${lv < X.LAW_HE ? bar(exp, need, g?.stuck ? 'is-stuck' : '') : ''}</span>
        <span class="xl-num">${lv >= X.LAW_HE ? '合道' : `${fmt(exp)}/${fmt(need)}`}<small>${open ? '收起' : '展开'}</small></span>
        ${g?.stuck ? `<span class="xl-stuck">${stuckLine(g)}</span>` : ''}
      </button>
      ${open ? paneHtml(x, l, g, t, S, esc) : ''}
    </div>`;
  }).join('');

  const stuck = LAWS.filter((l) => gates[l.id]?.stuck);
  const ahead = LAWS.filter((l) => gates[l.id] && !gates[l.id].stuck);
  const top = stuck.length ? card('卡在瓶颈', `${stuck.length} 道`, `
    <p>这几道法则的领悟已经攒满，要过秘考（文考 + 武考）才能往上走，不考就一直停着。考题就在下面这道法则里。</p>
    <div class="xl-stucks">${stuck.map((l) => {
    const g = gates[l.id];
    const why = g.can ? stuckLine(g) : `冷却中：${[g.wenCd > 0 && `文考 ${leftText(g.wenCd)}`, g.wuCd > 0 && `武考 ${leftText(g.wuCd)}`].filter(Boolean).join('，')}后再考`;
    return foot(`<b>${esc(l.name)}</b> 冲「${g.stage}」 · ${why}`, btn(S.open === l.id ? '正在考' : '去考', 'law.open', l.id, { disabled: S.open === l.id, style: g.can ? 'primary' : 'outline' }));
  }).join('')}</div>`, 'xl-top') : '';

  const full = X.fullLawCount(x);
  const wanfa = full >= LAWS.length;
  return `${top}${card('十道法则', `圆满 ${full} · 入道 ${X.ruLawCount(x)} · 合道 ${X.heLawCount(x)}`, `
    <p>圆满之上还有「入道」「合道」两段。天时、差事、试炼得的领悟都进「参悟方向」那一道；冲圆满、入道、合道要先过秘考。点一道法则展开，可以改参悟方向、去考。斗法用哪道主修在丹器页的道谱里设。</p>
    <div class="xl-wanfa${wanfa ? ' is-ok' : ''}"><span>万法圆满</span><b>${wanfa ? `已成 · 全属性 +${pct(WANFA_BONUS)}` : `${full}/${LAWS.length} 道圆满 · 十道都圆满全属性 +${pct(WANFA_BONUS)}`}</b></div>
    ${bar(full, LAWS.length, wanfa ? 'is-full' : '')}
    ${ahead.length ? tip(`${ahead.map((l) => LAW_BY_ID[l.id].name).join('、')}下一重要考，领悟还没攒满，可以先考。`) : ''}
    <div class="xian-laws">${rows}</div>`)}`;
}

/** 「光阴:0.2.1」→ ['time', [0,2,1]] */
function splitArg(arg) {
  const s = String(arg || '');
  const i = s.indexOf(':');
  return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)];
}

export default {
  tab: 'law',
  dot: (x, t) => stuckReady(x, t),
  view(sub, x, meta, ctx) { return lawHtml(x, ctx); },
  uiActs: ['law.open', 'law.pick', 'law.rule'],
  acts: {
    'law.open': (x, arg, t, ctx) => { const S = ctx.state('law'); S.open = S.open === arg ? null : arg; return null; },
    'law.pick': (x, arg, t, ctx) => {
      const [lid, qi, oi] = String(arg || '').split(':');
      const S = ctx.state('law');
      S.picks ||= {};
      const p = (S.picks[lid] ||= []);
      p[Number(qi)] = Number(oi);
      return null;
    },
    'law.rule': (x, arg, t, ctx) => { const [lid, rule] = splitArg(arg); const S = ctx.state('law'); (S.rule ||= {})[lid] = rule; return null; },
    'law.main': (x, arg) => X.setMainLaw(x, arg),
    /** 交卷：先记下题目和自己的选择（交卷后题目会换），再交。 */
    'law.wen': watchMain((x, arg, t, ctx) => {
      const [lid, rest] = splitArg(arg);
      const picks = rest.split('.').map((v) => (v === '' ? -1 : Number(v)));
      const quiz = K.gateQuiz(x, lid, t);
      const r = K.gateAnswer(x, lid, picks, t);
      if (r.ok && quiz.ok && ctx?.state) {
        const S = ctx.state('law');
        S.last = { lid, quiz: quiz.questions, picks, keys: r.keys, right: r.right, total: r.total, pass: r.pass };
        if (S.picks) S.picks[lid] = [];
      }
      return r.ok ? { ...r, lawUps: r.ups } : r;
    }),
    /** 武考：先算回放（同一个 now、过关前），再真打。 */
    'law.wu': watchMain((x, arg, t) => {
      const [lid, rule] = splitArg(arg);
      const name = LAW_BY_ID[lid]?.name || '';
      const stage = STAGE[K.gateTarget(x, lid)] || '';
      const r = K.gateWu(x, lid, t, rule || 'hp');
      // 回放用武考本身返回的（和结果同一场）
      return r.ok ? { ...r, lawName: name, stage, lawUps: r.ups } : r;
    }),
  },
  after(kind, res, x, ctx, arg) {
    const ups = (res.ups || []).join('，');
    if (kind === 'law.main') ctx.toast(`参悟方向改为${LAW_BY_ID[arg]?.name || ''}，之后的领悟都进这一道`);
    if (kind === 'law.wen') {
      if (!res.pass) ctx.toast(`文考没过：答对 ${res.right}/${res.total}，歇 ${GATE_WEN_CD_H} 小时再考`);
      else if (res.opened) { ctx.sfx?.play?.('chime'); ctx.toast(`文考过了，两场秘考都过了${ups ? `：${ups}` : '，领悟攒满就迈入下一重'}`, 'gold'); }
      else ctx.toast(`文考过了（答对 ${res.right}/${res.total}），还差武考`, 'gold');
    }
    if (kind === 'law.wu') {
      const why = res.pass
        ? (res.opened ? `武考过了，两场秘考都过了。${ups ? `${ups}。` : '领悟攒满就迈入下一重。'}` : '武考过了，还差文考。')
        : res.win
          ? `赢是赢了，但没做到「${res.rule}」，不算过。歇 ${GATE_WU_CD_H} 小时再考，可以换一种考法。`
          : `没打过古碑灵。歇 ${GATE_WU_CD_H} 小时再考，可以换一种考法。`;
      ctx.openFight({ title: `武考 · ${res.lawName}冲${res.stage}`, me: x.name, foe: `${res.lawName}守关古碑灵`, win: res.win, log: res.log, play: res.play, result: why });
    }
    // 参悟方向那道合道、自动换了下一道：最后再弹一条（盖过前面的提示）
    if (mainMovedText(res)) ctx.toast(mainMovedText(res), 'gold');
  },
};
