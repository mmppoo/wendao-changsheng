/**
 * 一世终了的评定：死因、评分（七项，满分 100）、生平节点、总评。
 *
 * 原则：结局画面上的每一句话都必须来自这一世真实记下的事。
 * - 生平节点由 trackLife() 在每次状态变化时记下（境界在第几年达成、拜入哪个门户、结为道侣、开宗立派）。
 * - 死因由 finishEnding 的调用处直接传入，不事后猜。
 * - 评分只用于展示，不影响轮回点。
 */
import { REALMS, realmLabel } from '../data/realms.js';
import { ORIGIN_BY_ID } from '../data/origins.js';
import { ROOT_BY_ID } from '../data/roots.js';
import { SECT_BY_ID, sectRankName } from '../data/sects.js';
import { NPC_BY_ID } from '../data/npcs.js';
import { START_AGE_MONTHS } from './state.js';
import { formatWorldYear, eraName } from './eras.js';

const yearOfAge = (ageMonths) => Math.max(1, Math.floor(((ageMonths ?? START_AGE_MONTHS) - START_AGE_MONTHS) / 12) + 1);

/** 每次状态变化后调用：把这一世的关键节点记下来（只增不改）。 */
export function trackLife(state) {
  const c = state?.char;
  if (!c || state.flags?.finished) return;
  const year = yearOfAge(c.age);
  // 渡劫尚未扛过时，c.realm 已指向目标境以供天劫公式与渡劫结局判定，但尚未真正成就该境，不提前记入生平
  const settledRealm = (state.tribulation || state.flags?.['渡劫失败'])
    ? Math.max(0, (c.realm || 0) - 1)
    : (c.realm || 0);
  if (!state.lifeTrack) {
    // 旧存档没有记录：从现在开始记，之前的境界不编造年份
    state.lifeTrack = { realmYears: {}, fromRealm: settledRealm, nodes: [], sect: c.sectId || null, titles: (c.titles || []).length, dao: Boolean(state.flags?.['道侣']), kaizong: Boolean(state.flags?.['开宗立派']), startYear: year };
    if (year <= 1) state.lifeTrack.fromRealm = -1;
  }
  const t = state.lifeTrack;
  for (let r = 1; r <= settledRealm; r++) {
    if (t.realmYears[r] == null && r > t.fromRealm) {
      t.realmYears[r] = year;
      t.nodes.push({ year, kind: 'realm', text: `成就${REALMS[r]?.name || ''}` });
    }
  }
  if (c.sectId && c.sectId !== t.sect) {
    const name = c.sectId === 'player_sect' ? (c.playerSectName || '自家门户') : (SECT_BY_ID[c.sectId]?.name || '');
    if (c.sectId === 'sanxiu') t.nodes.push({ year, kind: 'sect', text: '做了散修' });
    else if (c.sectId !== 'player_sect' && name) t.nodes.push({ year, kind: 'sect', text: `拜入${name}` });
    t.sect = c.sectId;
  }
  if (!c.sectId && t.sect && t.sect !== 'sanxiu') {
    t.nodes.push({ year, kind: 'sect', text: `离开${SECT_BY_ID[t.sect]?.name || '门户'}` });
    t.sect = null;
  }
  if (!t.dao && state.flags?.['道侣']) {
    t.dao = true;
    t.nodes.push({ year, kind: 'dao', text: `与${spouseName(state) || '道侣'}结为道侣` });
  }
  if (!t.kaizong && state.flags?.['开宗立派']) {
    t.kaizong = true;
    t.nodes.push({ year, kind: 'kaizong', text: `开宗立派${c.playerSectName ? `，立「${c.playerSectName}」` : ''}` });
  }
  if (!t.expeditionAll && state.flags?.['踏平五大域外战区']) {
    t.expeditionAll = true;
    t.nodes.push({ year, kind: 'feat', text: '踏平五大域外战区' });
  }
  const mvBest = state.multiverseBoard?.bestRank;
  if (mvBest != null && mvBest <= 12) {
    if (!t.mvEntered) {
      t.mvEntered = true;
      t.nodes.push({ year, kind: 'feat', text: `跻身诸天万界天骄榜第 ${mvBest} 尊` });
    }
    if (mvBest === 1 && !t.mvFirst) {
      t.mvFirst = true;
      t.nodes.push({ year, kind: 'feat', text: '横压十二尊，登临诸天万界榜第一' });
    }
  }
  const tn = (c.titles || []).length;
  if (tn > t.titles) {
    const fresh = c.titles.slice(t.titles);
    t.titles = tn;
    // 称号很多，只记前三个，免得生平被称号刷屏
    for (const name of fresh) {
      if (t.nodes.filter((n) => n.kind === 'title').length >= 3) break;
      t.nodes.push({ year, kind: 'title', text: `得称号「${typeof name === 'string' ? name : name?.name || ''}」` });
    }
  }
}

function spouseName(state) {
  const c = state.char || {};
  if (c.spouseNpcId) {
    if (NPC_BY_ID[c.spouseNpcId]?.name) return NPC_BY_ID[c.spouseNpcId].name;
    if (state.dynamicFriends?.[c.spouseNpcId]?.name) return state.dynamicFriends[c.spouseNpcId].name;
  }
  const namedFlag = Object.keys(state.flags || {}).find((k) => k.startsWith('道侣名_') && state.flags[k]);
  if (namedFlag) return namedFlag.slice('道侣名_'.length);
  if (state.flags?.['道侣'] && !state.flags?.['道侣_同船']) return NPC_BY_ID.npc_su?.name || '';
  return '';
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const logScale = (v, full) => clamp(Math.log10(1 + Math.max(0, v)) / Math.log10(1 + full), 0, 1);

/** 渡劫身死时 c.realm 指向所渡之境，但实际止步于前一境圆满。 */
function effectiveRealmChar(state, cause) {
  const c = state.char;
  if ((cause?.kind === 'tribulation' || state.flags?.['渡劫失败'] || state.tribulation) && (c.realm || 0) > 0) {
    const prev = c.realm - 1;
    const prevLayers = REALMS[prev]?.layers || 1;
    return { ...c, realm: prev, layer: prevLayers - 1 };
  }
  return c;
}

/** 七项评分。每项给出分数、满分和背后的事实。 */
export function scoreLife(state, cause = null) {
  const c = effectiveRealmChar(state, cause);
  const s = state;
  const year = yearOfAge(c.age);
  const layers = REALMS[c.realm]?.layers || 1;
  const realmFrac = clamp(((c.realm || 0) + Math.min(1, ((c.layer || 0) + 1) / layers)) / REALMS.length, 0, 1);
  const witnessed = Object.values(s.history || {}).filter((h) => h.source === '亲历').length;
  const rewrites = (s.rewrites || []).length;
  const kills = s.stats?.kills || 0;
  const arena = s.counters?.arena_win || 0;
  const ladderWins = Math.max(s.counters?.ladder_wins || 0, s.counters?.youth_ladder_wins || 0);
  const bountyKills = s.counters?.bounty_kills || 0;
  const fsWins = s.counters?.faceslap_wins || 0;
  const yuejie = s.counters?.yuejie_kills || 0;
  const karma = c.karma || 0;
  const demon = Math.round(c.demon || 0);
  const rep = c.reputation || 0;
  const close = Object.values(c.relations || {}).filter((v) => v >= 50).length;
  const disciples = s.counters?.disciples || 0;
  const hasSect = c.sectId && c.sectId !== 'sanxiu';
  const kaizong = Boolean(s.flags?.['开宗立派']);
  const dao = Boolean(s.flags?.['道侣']);
  const rankMax = 5;

  const lines = [];
  lines.push({ key: 'realm', name: '境界', max: 30, score: 30 * realmFrac, fact: realmLabel(c) });
  lines.push({ key: 'years', name: '寿数', max: 10, score: 10 * logScale(year, 3000), fact: `修行 ${year} 年，享年 ${Math.floor(c.age / 12)} 岁` });
  lines.push({ key: 'fame', name: '名望', max: 10, score: 10 * logScale(rep, 15000), fact: `声望 ${Math.round(rep).toLocaleString()}` });
  const karmaPart = Math.sign(karma) * logScale(Math.abs(karma), 3000);
  lines.push({ key: 'heart', name: '心性', max: 10, score: clamp(5 + 5 * karmaPart - (demon / 100) * 4, 0, 10), fact: `业力 ${karma >= 0 ? '+' : ''}${Math.round(karma).toLocaleString()}，心魔 ${demon}` });
  const fightPts = kills + arena * 3 + ladderWins * 6 + bountyKills * 4 + fsWins + yuejie * 10;
  lines.push({ key: 'fight', name: '斗法', max: 10, score: 10 * logScale(fightPts, 800), fact: `斩敌 ${kills}，擂台胜 ${arena}${ladderWins ? `，打榜胜 ${ladderWins}` : ''}，越阶胜 ${yuejie}` });
  lines.push({ key: 'world', name: '世事', max: 15, score: 15 * clamp((witnessed + rewrites * 3) / 10, 0, 1), fact: `亲历大事 ${witnessed} 件，改写 ${rewrites} 件` });
  const sectPts = kaizong ? 3 : hasSect ? 3 * clamp((c.sectRank || 0) / rankMax, 0, 1) : 0;
  const bondPts = Math.min(5, close * 0.7) + (dao ? 2 : 0) + Math.min(3, disciples / 10) + sectPts + Math.min(2, (c.titles || []).length / 10);
  const bondFacts = [`至交 ${close} 人`];
  if (dao) bondFacts.push('有道侣');
  if (disciples) bondFacts.push(`门徒 ${disciples} 人`);
  if (kaizong) bondFacts.push('开宗立派');
  else if (hasSect) bondFacts.push(`${SECT_BY_ID[c.sectId]?.name || '门户'}·${sectRankName(c.sectId, c.sectRank || 0, c.gender)}`);
  lines.push({ key: 'bond', name: '人脉', max: 15, score: Math.min(15, bondPts), fact: bondFacts.join('，') });

  for (const l of lines) l.score = Math.round(l.score * 10) / 10;
  const total = Math.round(lines.reduce((a, l) => a + l.score, 0));
  return { lines, total: clamp(total, 0, 100) };
}

/** 评等：甲乙丙丁戊。不用「品」，免得和功法、灵根、结局的品阶混在一起。 */
export function gradeOf(total) {
  if (total >= 85) return { mark: '甲', name: '甲等' };
  if (total >= 70) return { mark: '乙', name: '乙等' };
  if (total >= 50) return { mark: '丙', name: '丙等' };
  if (total >= 30) return { mark: '丁', name: '丁等' };
  return { mark: '戊', name: '戊等' };
}

/** 「见长」只在这一项确实出色时才说；寿数随境界走，不单独当长处。 */
const STRONG = { realm: 0.6, fame: 0.75, heart: 0.8, fight: 0.75, world: 0.6, bond: 0.6, years: 2 };
function strongest(lines) {
  const ratio = (l) => l.score / l.max;
  return [...lines].filter((l) => ratio(l) >= STRONG[l.key]).sort((a, b) => ratio(b) / STRONG[b.key] - ratio(a) / STRONG[a.key])[0] || null;
}

/** 这一生的题眼：先看有没有真正出色的一项，没有就按总分说。 */
function epithetOf(lines, state, total, cause) {
  const karma = state.char.karma || 0;
  if (karma <= -1500) return '恶名远扬';
  const best = strongest(lines);
  const realm = state.char.realm || 0;
  if (best) {
    return {
      realm: realm >= 12 ? '证得大罗' : realm === 11 ? '证得太乙' : realm === 10 ? '证得金仙' : realm >= 9 ? '证得真仙' : realm >= 6 ? '一方大能' : '修为精深',
      fame: '名动五域', heart: karma > 0 ? '心存仁善' : '心如止水',
      fight: '战功赫赫', world: '亲历兴亡', bond: '桃李满门',
    }[best.key];
  }
  if (total >= 50) return '稳扎稳打';
  if ((cause?.kind === 'combat' || cause?.kind === 'wound' || cause?.kind === 'tribulation') && realm <= 2) return '壮志未酬';
  return total >= 30 ? '平平一生' : '草草一生';
}

function causeSentence(cause, state) {
  const c = state.char;
  const year = yearOfAge(c.age);
  switch (cause?.kind) {
    case 'old_age': return `${formatWorldYear(year)}寿元耗尽，坐化而去`;
    case 'combat': return `${formatWorldYear(year)}与${cause.enemy || '强敌'}一战，殒命当场`;
    case 'wound': return `${formatWorldYear(year)}伤重不治`;
    case 'demon': return `${formatWorldYear(year)}心魔反噬，走火入魔而亡`;
    case 'tribulation': return `${formatWorldYear(year)}冲击${REALMS[c.realm]?.name || '下一境'}渡劫失败，身死道消`;
    case 'bingjie': return `${formatWorldYear(year)}主动兵解，转入轮回`;
    case 'era_end': return `随${eraName(cause.era || 1)}一同落幕`;
    case 'transcend': return `${formatWorldYear(year)}合三道印记，破界超脱`;
    default: return `${formatWorldYear(year)}走到了尽头`;
  }
}

export function causeLabel(cause) {
  return ({
    old_age: '寿终坐化', combat: '战死', wound: '伤重不治', demon: '走火入魔', tribulation: '渡劫身死',
    bingjie: '主动兵解', era_end: '纪元终结', transcend: '破界超脱', event: '命数如此',
  })[cause?.kind] || '命数如此';
}

/** 总评：每句话都只在对应事实存在时才写。 */
function summaryText(state, review) {
  const c = state.char;
  const t = state.lifeTrack || { realmYears: {}, nodes: [] };
  const parts = [];
  const origin = ORIGIN_BY_ID[c.originId]?.name;
  const root = ROOT_BY_ID[c.rootId]?.name;
  parts.push(`${c.name}，${origin ? `${origin}出身` : '出身寻常'}${root ? `，${root}` : ''}。`);
  const ry = Object.entries(t.realmYears || {}).map(([r, y]) => ({ r: Number(r), y })).sort((a, b) => a.r - b.r);
  if (ry.length) {
    const shown = ry.length <= 4 ? ry : [...ry.slice(0, 2), ry[ry.length - 1]];
    const txt = shown.map((x) => `${formatWorldYear(x.y)}${REALMS[x.r]?.name}`).join('，');
    parts.push(`${txt}${ry.length > shown.length ? '（中间几境从略）' : ''}。`);
  } else if ((c.realm || 0) === 0) {
    parts.push('终其一生未能筑基。');
  }
  const sect = c.sectId && c.sectId !== 'sanxiu' && c.sectId !== 'player_sect' ? SECT_BY_ID[c.sectId] : null;
  if (state.flags?.['开宗立派']) parts.push(`后来自立门户${c.playerSectName ? `「${c.playerSectName}」` : ''}。`);
  else if (sect) parts.push((c.sectRank || 0) > 0 ? `身在${sect.name}，做到${sectRankName(c.sectId, c.sectRank, c.gender)}。` : `身在${sect.name}，一直是${sectRankName(c.sectId, 0, c.gender)}。`);
  else if (c.sectId === 'sanxiu' || !c.sectId) parts.push('一生没有门户依靠。');
  const bonds = [];
  if (state.flags?.['道侣']) bonds.push(`与${spouseName(state) || '道侣'}结为道侣`);
  if ((state.counters?.disciples || 0) > 0) bonds.push(`收徒 ${state.counters.disciples} 人`);
  if (bonds.length) parts.push(`${bonds.join('，')}。`);
  const witnessed = Object.values(state.history || {}).filter((h) => h.source === '亲历').length;
  const rewrites = (state.rewrites || []).length;
  const deeds = [];
  if (witnessed) deeds.push(`亲历大事 ${witnessed} 件${rewrites ? `，其中 ${rewrites} 件因你改了结局` : ''}`);
  if (state.stats?.kills) deeds.push(`斩敌 ${state.stats.kills}`);
  if (state.flags?.['踏平五大域外战区']) deeds.push('踏平五大域外战区');
  else if ((state.expedition?.clearedZones?.length || 0) > 0) deeds.push(`克复域外战区 ${state.expedition.clearedZones.length} 处`);
  const mvRank = state.multiverseBoard?.bestRank;
  if (mvRank === 1) deeds.push('登临诸天万界天骄榜第一尊');
  else if (mvRank != null && mvRank <= 12) deeds.push(`名列诸天万界天骄榜第 ${mvRank} 尊`);
  if (deeds.length) parts.push(`${deeds.join('；')}。`);
  const eff = effectiveRealmChar(state, review.cause);
  const maxReached = Math.max(eff.realm || 0, ...Object.keys(t.realmYears || {}).map(Number));
  const fell = maxReached > (eff.realm || 0) ? `后来境界跌落，` : '';
  parts.push(`${fell}${causeSentence(review.cause, state)}，止于${realmLabel(eff)}。`);
  const ratio = (l) => l.score / l.max;
  const best = strongest(review.lines);
  const worst = [...review.lines].filter((l) => l.key !== 'years').sort((a, b) => ratio(a) - ratio(b))[0];
  if (best && worst && ratio(worst) < 0.25 && best.key !== worst.key) parts.push(`此生以${best.name}见长，${worst.name}是短处。`);
  else if (best) parts.push(`此生以${best.name}见长。`);
  return parts.join('');
}

/** 结局时调用一次，结果存进 endingReport，画面只读不算。 */
export function buildLifeReview(state, cause) {
  trackLife(state);
  const eff = effectiveRealmChar(state, cause);
  const { lines, total } = scoreLife(state, cause);
  const grade = gradeOf(total);
  const review = { cause, causeLabel: causeLabel(cause), lines, total, grade, epithet: epithetOf(lines, { ...state, char: eff }, total, cause) };
  const t = state.lifeTrack || { nodes: [] };
  const rewrites = (state.rewrites || []).map((r) => ({ year: r.year, kind: 'rewrite', text: r.text }));
  // 生平最多 11 条加临终一条。先保：改写的前三件大事、道侣、开宗、第一次和最后两次破境；
  // 再放中间几次破境、拜入门户、其余改写；离开门户、称号排最后
  const nodes = [...(t.nodes || []), ...rewrites].filter((n) => n && n.text).sort((a, b) => a.year - b.year);
  const realmIdx = nodes.filter((n) => n.kind === 'realm');
  const keyRealm = new Set([realmIdx[0], ...realmIdx.slice(-2)].filter(Boolean));
  let rw = 0;
  const pri = (n) => {
    if (n.kind === 'rewrite') return rw++ < 3 ? 0 : 2;
    if (n.kind === 'dao' || n.kind === 'kaizong' || n.kind === 'feat' || keyRealm.has(n)) return 0;
    if (n.kind === 'realm') return 1;
    if (n.kind === 'sect') return /^离开/.test(n.text) ? 3 : 2;
    return 3;
  };
  const kept = nodes
    .map((n, i) => ({ n, i, p: pri(n) }))
    .sort((a, b) => a.p - b.p || a.i - b.i)
    .slice(0, 11)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.n);
  review.year = yearOfAge(state.char.age);
  kept.push({ year: review.year, kind: 'end', text: cause?.kind === 'event' || !review.causeLabel ? '辞世' : review.causeLabel });
  review.timeline = kept;
  review.age = Math.floor(state.char.age / 12);
  review.realm = realmLabel(eff);
  review.summary = summaryText(state, review);
  return review;
}
