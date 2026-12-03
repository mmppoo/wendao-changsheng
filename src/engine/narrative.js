import { eraSwap } from './worldText.js';
import { ENEMY_BY_ID } from '../data/enemies.js';
import { travelBlocked, tideStatusLine } from './tides.js';
import { compileCondition, buildContext } from './expr.js';
import { veinsOn, veinLine } from './veins.js';
import { tianjiEntries, tianjiLine, seclusionStopTarget } from './tianji.js';
import { eraYearOf } from './eras.js';
import { LEGACY_EVENT_IDS } from '../data/events/index.js';
import { REALMS, realmLabel, LAW_BY_ID, LAW_STAGES } from '../data/realms.js';
import { ROOT_BY_ID } from '../data/roots.js';
import { SECT_BY_ID, SECT_RANKS, sectRankName } from '../data/sects.js';
import { ITEM_BY_ID } from '../data/items.js';
import { REGION_BY_ID } from '../data/regions.js';
import { GOLDEN_FINGER_BY_ID, PET_BY_ID } from '../data/golden_fingers.js';
import {
  START_AGE_MONTHS, yearOf, canBreakthrough, needExp, bottleneckStatus, maxLawLevel, defaultLawFor,
  lifespanAlert, activeTechniques, maxTechSlots, techAlignmentConflict,
  currentWorldEra, activeDaoGoal, effectiveAttr, fromStandard,
} from './state.js';
import { liveNpcSnapshot, friendBreakthroughHelpInfo } from './friends.js';
import { expireGrudges } from './faceSlap.js';
import { hubAtmosphereLine } from './flavor.js';

export const EVENTS = [];
const SEEN_CHOICE_PREFIX = 'pick:';

export function registerEvents(list) {
  for (const ev of list) EVENTS.push(ev);
}

export function buildRegistry(extra = []) {
  const map = new Map();
  for (const ev of [...EVENTS, ...extra]) {
    if (map.has(ev.id)) throw new Error(`节点 id 重复: ${ev.id}`);
    map.set(ev.id, ev);
  }
  return map;
}

export function formatText(text, state) {
  if (!text) return '';
  // 函数正文也要替换 {name} 这类占位符
  if (typeof text === 'function') text = text(state);
  if (!text) return '';
  text = eraSwap(state, String(text)); // 第二纪元起，宁朝、宁京换成当世的朝代与京城
  const c = state.char;
  const root = ROOT_BY_ID[c.rootId];
  const sect = c.sectId ? SECT_BY_ID[c.sectId] : null;
  const sectDisplay = sect?.name || c.playerSectName || '散修';
  const rankName = sect
    ? (sectRankName(c.sectId, c.sectRank || 0, c.gender))
    : (c.playerSectName ? '开山祖师' : '无门无派');
  const cultYear = Math.max(1, Math.floor((c.age - START_AGE_MONTHS) / 12) + 1);
  return String(text)
    .replaceAll('{name}', c.name)
    .replaceAll('{rival}', state.flags?.['宿敌名'] || '那人')
    .replaceAll('{realm}', realmLabel(c))
    .replaceAll('{root}', root?.name || '凡体')
    .replaceAll('{sect}', sectDisplay)
    .replaceAll('{rank}', rankName)
    .replaceAll('{age}', String(Math.floor(c.age / 12)))
    .replaceAll('{year}', String(eraYearOf(cultYear)))
    .replaceAll('{stones}', String(c.stones))
    .replaceAll('{exp}', String(Math.floor(c.exp)))
    .replaceAll('{need}', String(Number.isFinite(needExp(c)) ? needExp(c) : '∞'))
    .replaceAll('{location}', c.location || '青石镇');
}

export const POOL_RECENT_LIMITS = { wild: 32, world: 28, sect: 16, inner: 24 };

export function recordRecentEvent(state, ev) {
  if (!state || !ev?.id) return;
  state.recent = [ev.id, ...(state.recent || []).filter((id) => id !== ev.id)].slice(0, 20);
  const kind = ev.pool;
  if (kind && POOL_RECENT_LIMITS[kind]) {
    state.recentByPool = state.recentByPool && typeof state.recentByPool === 'object'
      ? state.recentByPool
      : { wild: [], world: [], sect: [], inner: [] };
    const prev = Array.isArray(state.recentByPool[kind]) ? state.recentByPool[kind] : [];
    state.recentByPool[kind] = [ev.id, ...prev.filter((id) => id !== ev.id)].slice(0, POOL_RECENT_LIMITS[kind]);
  }
}

export function contextOf(state, game) {
  return buildContext(state, {
    hasAchievement: (id) => (game ? game.hasAchievement(id) : Boolean(state.meta.achievements?.[id])),
    getAttr: (k) => effectiveAttr(state.char, k),
  });
}

function scaleLeakedLowRealmRequire(reqSrc, state, node) {
  if (typeof reqSrc !== 'string' || !node) return reqSrc;
  if (!['wild', 'world', 'sect', 'inner'].includes(node.pool)) return reqSrc;
  const realm = Number(state?.char?.realm) || 0;
  const minR = Number(node.minRealm) || 0;
  const gap = realm - minR;
  if (gap < 2) return reqSrc;
  return reqSrc.replace(
    /((?:char\.attrs\.)?(?:悟性|根骨|神识|道心|气运|魅力)|attr\(\s*["'](?:悟性|根骨|神识|道心|气运|魅力)["']\s*\))\s*(>=|>)\s*(\d+)/g,
    (full, lhs, op, numStr) => {
      const n = Number(numStr);
      if (!(n > 0 && n <= 45)) return full;
      const floated = Math.round(n + gap * 10);
      return `${lhs} ${op} ${floated}`;
    },
  );
}

/** 门槛随境界上调后，理由里写的数字也跟着改成真实门槛。 */
function scaleRequireHint(hint, src, scaled) {
  if (!hint || typeof src !== 'string' || src === scaled) return hint;
  const re = /(?:悟性|根骨|神识|道心|气运|魅力)["']?\s*\)?\s*(?:>=|>)\s*(\d+)/g;
  const a = [...src.matchAll(re)].map((m) => Number(m[1]));
  const b = [...scaled.matchAll(re)].map((m) => Number(m[1]));
  if (!a.length || a.length !== b.length) return hint;
  const map = new Map();
  a.forEach((n, i) => { if (n !== b[i]) map.set(n, b[i]); });
  if (!map.size) return hint;
  return String(hint).replace(/\d+/g, (d) => (map.has(Number(d)) ? String(map.get(Number(d))) : d));
}

export function choiceAvailable(state, node, choice, game, { assumeKnown = false } = {}) {
  const ctx = contextOf(state, game);
  if (assumeKnown) ctx.assumeKnown = true;
  if (choice.once) {
    const key = `${SEEN_CHOICE_PREFIX}${node.id}:${choice.id ?? choice.label}`;
    if (state.counters[key]) return { ok: false, reason: '已选过' };
  }
  if (choice.require) {
    let pass = false;
    const reqExpr = scaleLeakedLowRealmRequire(choice.require, state, node);
    try { pass = compileCondition(reqExpr)(ctx); } catch (e) { console.warn('条件错误', node.id, choice.require, e.message); }
    if (!pass) return { ok: false, reason: scaleRequireHint(choice.requireHint, choice.require, reqExpr) || '条件不足', locked: true };
  }
  if (choice.disabled) {
    return { ok: false, reason: choice.reason || '暂不可用', locked: true };
  }
  const cost = choice.cost || {};
  const r = state.char.realm || 0;
  if (cost.stones && state.char.stones < cost.stones) return { ok: false, reason: `需 ${cost.stones.toLocaleString()} 灵石`, locked: true };
  const hpNeed = (cost.hp || 0) + (cost.hpStd ? Math.max(1, fromStandard(cost.hpStd, r, 'hp')) : 0);
  if (hpNeed > 0 && state.char.hp <= hpNeed) return { ok: false, reason: `气血不足（需 >${hpNeed}）`, locked: true };
  const mpNeed = (cost.mp || 0) + (cost.mpStd ? Math.max(1, fromStandard(cost.mpStd, r, 'mp')) : 0);
  if (mpNeed > 0 && state.char.mp < mpNeed) return { ok: false, reason: `灵力不足（需 ${mpNeed}）`, locked: true };
  if (cost.item && !state.char.inventory.some((i) => i.id === cost.item && i.qty > 0)) {
    return { ok: false, reason: `需 ${ITEM_BY_ID[cost.item]?.name || cost.item}`, locked: true };
  }
  return { ok: true };
}

export function markChoiceTaken(state, node, choice) {
  if (choice.once) {
    const key = `${SEEN_CHOICE_PREFIX}${node.id}:${choice.id ?? choice.label}`;
    state.counters[key] = (state.counters[key] || 0) + 1;
  }
}

/** 从事件池按条件、州域亲和度与权重抽取；regionId 优先当前州域专属奇遇。 */
/** 内省奇遇的出现频率：这一境已经轮过一遍后少见得多。 */
export function innerEventRate(state) {
  const ic = state.innerCycles;
  const n = ic && typeof ic === 'object' ? (ic[state.char.realm] || 0) : 0;
  // v9.8.2 真仙以后寿元以万年计，闭关里的内省奇遇降到四分之一（约八十年一回），免得每闭关十几年就被叫出来
  const high = (state.char.realm || 0) >= 9 ? 0.25 : 1;
  return high / (1 + 4 * n);
}

/**
 * v9.9 内省奇遇改成「关键节点才来」：闭关、修炼、参悟时的随机内省受境界冷却约束（境界越高隔得越久），
 * 破大境之后、心魔首次越线时由主界节点触发（force 绕过冷却）。
 */
export const INNER_COOLDOWN_YEARS = [30, 30, 50, 50, 100, 150, 200, 250, 300, 600, 900, 1200, 2000];
export function innerCooldownOk(state) {
  const intro = state.introspection;
  if (!intro || !Number.isFinite(intro.lastAge)) return true;
  const cd = INNER_COOLDOWN_YEARS[Math.min(INNER_COOLDOWN_YEARS.length - 1, state.char.realm || 0)] * 12;
  return (state.char.age || 0) - intro.lastAge >= cd;
}

const ENEMY_REALM_CACHE = new Map();
/** 事件里写死境界的斗法对手中最强的那个境界（按玩家境界匹配的不算）；没有就是 null。 */
function eventEnemyRealm(ev) {
  if (ENEMY_REALM_CACHE.has(ev.id)) return ENEMY_REALM_CACHE.get(ev.id);
  let mx = null;
  const visit = (o, depth) => {
    if (!o || typeof o !== 'object' || depth > 8) return;
    if (o.combat) {
      const sp = o.combat;
      const id = typeof sp === 'string' ? sp : sp?.enemy;
      const d = ENEMY_BY_ID[id];
      if (d && !(typeof sp === 'object' && sp.matchRealm === 'player')) {
        const r = typeof sp === 'object' && Number.isFinite(sp.matchRealm) ? sp.matchRealm : (d.realm ?? 0);
        mx = Math.max(mx ?? -1, r);
      }
    }
    for (const v of Object.values(o)) if (v && typeof v === 'object') visit(v, depth + 1);
  };
  visit(ev.choices, 0);
  visit(ev.nodes, 0);
  ENEMY_REALM_CACHE.set(ev.id, mx);
  return mx;
}

export function pickEvent(state, rng, game, kind = 'wild', regionId = null, force = false) {
  if (kind === 'inner' && !force && !innerCooldownOk(state)) return null;
  const ctx = contextOf(state, game);
  const curRegion = regionId || state.char.regionId || 'qingniu';
  const pool = EVENTS.filter((ev) => {
    if (LEGACY_EVENT_IDS.has(ev.id)) return false;
    if (ev.pool && ev.pool !== kind) return false;
    if (ev.minRealm != null && state.char.realm < ev.minRealm) return false;
    if (ev.maxRealm != null && state.char.realm > ev.maxRealm) return false;
    // 没写上限的宗门事件（师兄叫你上台、执事派差事），最多出现到起始境界往上三境
    if (ev.pool === 'sect' && ev.maxRealm == null && state.char.realm > (ev.minRealm || 0) + 3) return false;
    // 事件里写死的对手比你低三个大境界以上（筑基魔修拦大罗的路），不再抽到
    if (ev.pool !== 'story' && ev.pool !== 'history' && ev.pool !== 'branch') {
      const er = eventEnemyRealm(ev);
      if (er != null && er < state.char.realm - 2) return false;
    }
    if (ev.once && state.flags[`ev:${ev.id}`]) return false;
    if (ev.region && ev.region !== curRegion) return false; // 只属于某个州域的事，只在人在那里时出现
    if (ev.require) {
      try { if (!compileCondition(ev.require)(ctx)) return false; } catch { return false; }
    }
    return true;
  });
  if (!pool.length) return null;
  const poolRecent = Array.isArray(state.recentByPool?.[kind]) ? state.recentByPool[kind] : (state.recent || []);
  let candidates = pool.filter((ev) => !poolRecent.includes(ev.id));
  if (candidates.length < Math.min(6, pool.length)) candidates = pool;
  // 闭关里的内省奇遇：这一世没见过的先出，全见过一轮才会重复
  if (kind === 'inner') {
    const seen = Array.isArray(state.innerSeen) ? state.innerSeen : [];
    let fresh = pool.filter((ev) => !seen.includes(ev.id));
    if (!fresh.length) {
      // 按境界记「这一境的内省奇遇已经轮过几遍」，到了新境界、出了新奇遇，频率恢复
      const ic = state.innerCycles && typeof state.innerCycles === 'object' ? state.innerCycles : {};
      ic[state.char.realm] = (ic[state.char.realm] || 0) + 1;
      state.innerCycles = ic;
      state.innerSeen = [];
      fresh = candidates;
    }
    candidates = fresh;
  }
  const luck = 1 + effectiveAttr(state.char, '气运') * 0.02;
  const picked = rng.weighted(candidates, (ev) => {
    let w = (ev.weight || 1) * (ev.tier && ev.tier >= 4 ? luck : 1);
    if (ev.region && ev.region === curRegion) w *= 4.5;
    return w;
  });
  if (picked) {
    recordRecentEvent(state, picked);
    if (kind === 'inner') {
      state.innerSeen = [...(Array.isArray(state.innerSeen) ? state.innerSeen : []), picked.id];
      state.introspection = { ...(state.introspection || {}), lastAge: state.char.age || 0 };
    }
  }
  return picked;
}

/**
 * 「闭关到修为满」按钮：主界和洞府共用同一个。
 * 修为没满：一直修到满；修为已满但瓶颈未解：闭关等到条件够了再出关。
 */
export function seclusionChoice(state, { inCave = false, ...extra } = {}) {
  const c = state.char;
  const bn = bottleneckStatus(state);
  const full = canBreakthrough(c);
  if (full && !bn.ok) {
    if (inCave) return null;
    const missing = bn.missing || [];
    const waitLingqi = missing.length > 0 && missing.every((m) => String(m).includes('灵气'));
    if (waitLingqi) {
      const lp = bn.lingqiPlan;
      const tip = lp?.neededCaveLevel
        ? `修为已满，当世灵气尚不足；可进洞府将聚灵阵升至 ${lp.neededCaveLevel} 阶强聚灵气、参悟求「重大顿悟」或法则大成强破，亦可闭关候潮`
        : '修为已满，当世灵气尚不足；可进洞府升级聚灵阵、参悟求「重大顿悟」或法则大成逆天强破，亦可闭关候潮';
      return {
        id: 'seclusion_fix_lingqi', label: '去洞府谋破境之法',
        hint: tip,
        action: 'openCave', effect: 'primary', ...extra,
      };
    }
    return {
      id: 'seclusion_fix_bn', label: '去洞府补齐冲关条件',
      hint: `修为已满，但${bn.missing[0] || '瓶颈未解'}（光闭关不会涨道心或法则，请进洞府参悟或炼丹）`,
      action: 'openCave', effect: 'primary', ...extra,
    };
  }
  if (c.realm >= REALMS.length - 1) {
    return {
      id: 'seclusion', label: '闭关静坐',
      hint: '已是此世极境，修为不会再涨；闭关只为静心，遇到大事、心魔过重会自动出关（最长三百年）',
      action: 'seclusion', effect: 'quiet', ...extra,
    };
  }
  const capText = c.realm >= 9 ? '最长三百年' : '最长一百年';
  return {
    id: 'seclusion', label: '闭关到修为满',
    hint: veinsOn(state)
      ? `${veinLine(state, c.regionId)} · 一直修到这一层修为满（${capText}）`
      : `一直修到这一层修为满（${capText}）；遇到大事、心魔过重或大限告急会自动出关`,
    action: 'seclusion', effect: 'quiet', ...extra,
  };
}

/**
 * 主界：两个直达（修炼或闭关或冲关 / 在本地走走）+ 六个入口（洞府、五域、门户、市集、故人、此生）。
 */
export function buildHub(game) {
  const { state } = game;
  const c = state.char;
  const sect = c.sectId ? SECT_BY_ID[c.sectId] : null;
  const rankName = sect ? (sectRankName(c.sectId, c.sectRank || 0, c.gender)) : '散修';
  const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
  const progress = Math.min(100, Math.round(c.regionProgress?.[region.id] || 0));
  const bn = bottleneckStatus(state);
  const choices = [];

  // 第一个直达按钮：修为满且无瓶颈→冲击境界；否则→闭关到修为满（和洞府里是同一个按钮）。
  let first;
  if (canBreakthrough(c) && bn.ok) {
    first = { id: 'breakthrough', label: '冲击境界', hint: '修为已满，可以冲关', action: 'breakthrough', effect: 'quick', urgent: true };
  } else if ((c.demon || 0) >= 45) {
    // 心魔过重时，闭关会被打断，先把静养摆到最前
    first = { id: 'settle', label: '静养压心魔', hint: `心魔 ${Math.round(c.demon)}，到 100 会走火入魔而死 · 三个月，心魔降 5 到 11`, action: 'settle', effect: 'quick', urgent: c.demon >= 70 };
  } else {
    first = seclusionChoice(state, { effect: 'quick' });
  }
  // v9.9 天机简：闭关前能看到快要发生的事，可以只闭关到那之前（留两年赶路）
  const stopAt = first?.id === 'seclusion' && first.label === '闭关到修为满' && game?.registry ? seclusionStopTarget(state, game.registry) : null;
  // v9.13 洞府积蓄：离开游戏半小时以上，回来先领一份（不耗寿元）
  const off = typeof game?.offlineReward === 'function' ? game.offlineReward() : null;
  if (off) {
    choices.push({
      id: 'claim_offline',
      label: `洞府积蓄 · 领取（抵闭关 ${off.monthsText}）`,
      hint: `离开 ${off.hoursText}，聚灵阵照常运转，不耗寿元：${off.expFull ? '修为已满（不再涨）' : `修为 +${off.exp.toLocaleString()}`}、法则感悟 +${off.lawExp} 起、灵石 +${off.stones.toLocaleString()}`,
      action: 'claimOffline',
      effect: 'primary',
    });
    if (game.isAdReady?.()) {
      choices.push({ id: 'claim_offline_ad', label: '洞府积蓄 · 看视频领双份', hint: `${off.expFull ? '修为已满（不再涨）' : `修为 +${off.expAd.toLocaleString()}`}、法则感悟 +${off.lawExp * 2} 起、灵石 +${(off.stones * 2).toLocaleString()}`, action: 'claimOffline', params: { ad: true } });
    }
  }
  choices.push(
    first,
    ...(stopAt ? [{
      id: 'seclusion_until',
      label: `闭关到「${stopAt.title}」之前`,
      hint: `约 ${Math.max(1, stopAt.years - 2)} 年 · 留两年赶到${stopAt.where} · 修为满了也会出关`,
      action: 'seclusion',
      params: { untilAge: stopAt.untilAge, untilTitle: stopAt.title },
      effect: 'quick',
    }] : []),
    travelBlocked(state)
      ? { id: 'break_tide', label: '破关出世', hint: '结束「封闭自守」，出去走动 · 这一千年的试炼作废', action: 'breakTide' }
      : {
        id: 'quick_explore',
        label: `游历${region.name}`,
        hint: '三月 · 见闻奇遇、偶逢风波',
        action: 'regionExplore',
        params: { returnTo: 'hub' },
        effect: 'quick',
      },
  );
  const lifeWarn = lifespanAlert(c);
  if ((lifeWarn.level === 'critical' || lifeWarn.level === 'warn') && !state.flags?.adLifespanExtended && (!game?.isAdReady || game.isAdReady())) {
    const remYrs = Math.max(0, Math.floor((c.lifespan - c.age) / 12));
    const extendYrs = Math.max(25, Math.min(300, Math.round((REALMS[c.realm]?.lifespan || 120) * 0.25)));
    choices.push({
      id: 'ad_lifespan_extend',
      label: `向天借寿 · 燃魂续命（+${extendYrs}年）`,
      hint: `当前余寿约 ${remYrs} 年 · 看视频借天地残阳续命 ${extendYrs} 年并获十载顿悟提速（每世限 1 次）`,
      action: 'adLifespanExtend',
      effect: lifeWarn.level === 'critical' ? 'primary' : '',
      urgent: lifeWarn.level === 'critical',
    });
  }
  choices.push(
    {
      id: 'open_cave',
      label: '洞府修行',
      hint: '修炼、参悟、炼丹、功法',
      action: 'openCave',
      effect: 'quiet',
    },
    {
      id: 'open_region',
      label: '五域行走',
      hint: travelBlocked(state) ? '封闭自守中：只能搬洞府，不游历探索' : `秘境、远行 · 本地走过 ${progress}%`,
      action: 'openRegion',
    },
  );

  if (sect) {
    choices.push({
      id: 'open_sect',
      label: '门户',
      hint: `${sect.name} · ${rankName}`,
      action: 'openSectHall',
    });
  } else if (c.playerSectName) {
    choices.push({
      id: 'open_sect',
      label: '门户',
      hint: `${c.playerSectName} · 祖师 · ${c.playerSectLevel || 1}阶`,
      action: 'openSectHall',
    });
  } else {
    choices.push({
      id: 'find_sect',
      label: '投身门户',
      hint: '学功法、领差事',
      action: 'sectRecruit',
    });
  }

  choices.push(
    {
      id: 'open_city',
      label: '市集坊间',
      hint: '买卖、功法、拍卖',
      action: 'openCity',
    },
    {
      id: 'open_npc',
      label: '人脉交游',
      hint: (() => {
        const metIds = Array.from(new Set([...Object.keys(state.metNpcs || {}), ...(c.spouseNpcId ? [c.spouseNpcId] : [])]));
        if (!metIds.length) return '寻访本域人物 · 结交同道';
        let urgent = 0;
        for (const nid of metIds) {
          const sn = liveNpcSnapshot(state, nid, { persist: false });
          if (!sn || sn.deceased) continue;
          const help = friendBreakthroughHelpInfo(state, nid, { persist: false });
          if ((!sn.isSpouse && sn.age >= sn.lifespan * 0.84) || (help.available && help.kind === 'assist' && help.canExecute)) urgent++;
        }
        return urgent > 0
          ? `已识 ${metIds.length} 人 · ${urgent} 位故人待你照应/护法`
          : `已识 ${metIds.length} 人 · 拜访故交与当地寻访`;
      })(),
      action: 'openNpcHub',
    },
    {
      id: 'fate',
      label: '此生履历',
      hint: '功过因果、生平一览',
      action: 'fate',
    },
  );

  return {
    id: 'hub',
    title: `${region.name} · ${realmLabel(c)}`,
    text: () => {
      // 主界只写一两句眼前的景，加一条「眼下该做什么」；数值都在顶栏，不重复
      const SCENES = {
        qingniu: ['河湾渡口的船又摆了一趟，市集上有人在吆喝新米。', '东田里的稻子抽了穗，祠庙的钟敲过三下。', '老窑那边冒着烟，赵守又在祠庙门口贴告示。'],
        luoxia: ['临河粮码头上，扛包的人从早排到晚。', '河堤上风大，芦洲那头隐约有船影。', '城里茶馆在议论粮价，一天一个说法。'],
        yaosen: ['青崖谷的药田起了雾，七十二涧水声不断。', '铜谷的炉坊彻夜不熄，铁锤声隔着山都听得见。'],
        guixu: ['玄衡群峰云气缠绕，护山大阵的符光一明一灭。', '山门前的石阶上，外门弟子扫了一早上的落叶。'],
        beihuang: ['雁门关上烽燧无烟，关外草滩一片枯黄。', '朔川的风刮了一夜，边军在修补外堡的土墙。'],
        zhongzhou: ['宁京街上车马不断，宫墙里的事没人说得清。', '河洛的庄园连着庄园，佃户们低头赶路。'],
        kunlun: ['玉门关外黄沙漫天，商队在井边歇脚。', '沙州绿洲的井水又浅了一指，守井的人在吵架。'],
        jiuxiao: ['白驼废墟里只有风声，流沙底下压着旧府的屋脊。'],
      };
      const lines = SCENES[c.regionId] || SCENES.qingniu;
      const baseSceneLine = lines[(state.turn + c.realm) % lines.length];
      const sceneLine = hubAtmosphereLine(state, c.regionId, baseSceneLine);
      const alert = lifespanAlert(c);
      const alignInfo = techAlignmentConflict(c);
      const notes = [];
      if (alert.level === 'critical') notes.push(`【大限将至】${alert.text}`);
      else if (alert.level === 'warn') notes.push(`【寿元不多】${alert.text}`);
      if (alignInfo.conflict) notes.push('【功法相冲】正邪功法同修，心魔滋长、突破变难。');
      if (state.buffs?.majorEpiphany) {
        notes.push(`【重大顿悟 · ${state.buffs.majorEpiphany.title || '太虚明心'}】神念直契太虚，下次冲关可无视灵气不足且成算 +12%。`);
      }
      const yrNow = yearOf(state);
      if (state.flags?.['开局_三年之约'] && !state.flags?.['三年之约_了'] && yrNow < 4) {
        notes.push(`【三年之约】距玄衡山下三年之期尚余 ${4 - yrNow} 年！对手乃玄衡内门炼气八层巅峰天骄，务必抓紧修行、备好功法与丹药。`);
      }
      expireGrudges(state);
      const dueOath = (state.grudges || []).find((g) => g.status === 'owe' && g.dueYear && yrNow >= g.dueYear);
      if (dueOath) {
        notes.push(`【三年之约到期】昔年与「${dueOath.provokerName}」（${dueOath.provokerRealmLabel}）签下的三年之约已届期，可前往「市集坊间 → 恩怨簿」登门履约清算！`);
      }
      if (c.playerSectName) notes.push(`你的门户「${c.playerSectName}」门下 ${c.playerSectDisciples || 0} 人。`);
      // 故人实时关切：若有至交大限将至或卡关待护法，在主界轻声提醒一句
      const metIds = Array.from(new Set([...Object.keys(state.metNpcs || {}), ...(c.spouseNpcId ? [c.spouseNpcId] : [])]));
      for (const nid of metIds) {
        const sn = liveNpcSnapshot(state, nid, { persist: false });
        if (!sn || sn.deceased) continue;
        const rel = c.relations?.[sn.def?.relationKey] || 0;
        if (!sn.isSpouse && !sn.isSworn && rel < 20) continue;
        if (!sn.isSpouse && sn.age >= sn.lifespan * 0.84) {
          notes.push(`【故人暮年】${sn.name}（${sn.age}/${sn.lifespan}岁 · ${sn.realmStr}）大限将近，可赴「人脉交游」${sn.realm < 0 ? '引气点化' : '赠丹护法'}延寿。`);
          break;
        }
        const hInfo = friendBreakthroughHelpInfo(state, nid, { persist: false });
        if (hInfo.available && hInfo.kind === 'assist' && hInfo.canExecute) {
          notes.push(`【故人卡关】${sn.name}（${sn.realmStr}）已触及瓶颈，可赴「人脉交游」赠丹护法助其破境。`);
          break;
        }
      }
      const goal = activeDaoGoal(state);
      // 近来：最近听到的三条消息（世事在走，主界就该看得见）
      const freshNews = state.rumorAt != null && c.age - state.rumorAt <= 36;
      const recent = freshNews ? (state.rumors || []).slice(1, 4).map((r) => `· ${r}`) : [];
      const tj = game?.registry ? tianjiEntries(state, game.registry, 3) : [];
      const tideLine = tideStatusLine(state);
      const tjItems = [...tj.map((e) => `· ${tianjiLine(e)}`), ...(tideLine ? tideLine.split('\n').map((l) => `· ${l}`) : [])];
      const tjText = tjItems.length ? `\n\n天机\n${tjItems.join('\n')}` : '';
      return `${sceneLine}${notes.length ? `\n\n${notes.join('\n')}` : ''}${tjText}${recent.length ? `\n\n近来\n${recent.join('\n')}` : ''}\n\n眼下 · ${goal.label}：${goal.detail}`;
    },
    choices,
    hub: true,
  };
}

export function poolForAction(action) {
  switch (action) {
    case 'explore': return { kind: 'wild', chance: 0.55 };
    case 'travel': return { kind: 'world', chance: 0.6 };
    case 'sectTask': return { kind: 'sect', chance: 0.35 };
    default: return { kind: 'inner', chance: 0.08 };
  }
}
