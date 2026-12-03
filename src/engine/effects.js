import { stonesGainMult, eventExpMult } from './tides.js';
import {
  addItem, removeItem, gainExp, needExp, recomputeDerived, advanceMonths, gainLawExp, lateExpDamp, takeExternalExp, isLegacyPaceRun,
  maxTechSlots, titleBonuses, currentWorldEra, isGoldenFingerActive, isGoldenFingerAscended,
} from './state.js';
import { ITEM_BY_ID } from '../data/items.js';
import { SECT_BY_ID } from '../data/sects.js';
import { REALMS } from '../data/realms.js';
import { PET_BY_ID } from '../data/golden_fingers.js';
import { clamp } from './rng.js';
import { markRewrite } from './history.js';
import { standardOf } from '../data/powerCurve.js';

/**
 * 统一效果结算。所有剧情、物品、事件都只描述 effects，不直接改状态。
 * 返回给玩家看的文本行。
 */
export function applyEffects(state, effects = {}, ctx = {}) {
  const out = [];
  const c = state.char;
  if (!effects) return out;
  state.stats = state.stats || {};

  // v9.8.1 大劫：按比例损失灵石、洞府聚灵阵降阶、按比例损失当前修为
  if (effects.stonesPct && effects.stonesPct < 0) {
    const lose = Math.floor((c.stones || 0) * Math.min(1, -effects.stonesPct));
    if (lose > 0) { c.stones -= lose; out.push(`灵石 -${lose.toLocaleString()}`); }
  }
  if (effects.caveLevel && effects.caveLevel < 0) {
    const before = c.caveLevel || 1;
    c.caveLevel = Math.max(1, before + effects.caveLevel);
    if (c.caveLevel < before) out.push(`洞府聚灵阵 ${before}→${c.caveLevel} 阶`);
  }
  if (effects.expLossPct && effects.expLossPct > 0) {
    const lose = Math.floor((c.exp || 0) * Math.min(1, effects.expLossPct));
    if (lose > 0) { c.exp -= lose; out.push(`修为 -${lose.toLocaleString()}`); }
  }

  if (effects.exp || effects.expPct) {
    let wantExp = Math.max(0, Math.round(effects.exp || 0));
    let diluted = false;
    if (effects.expPct) {
      let pct = effects.expPct;
      if (effects._effRealm != null && (c.realm || 0) > effects._effRealm) {
        pct = pct / Math.pow(4.0, c.realm - effects._effRealm);
        diluted = true;
      }
      if (pct > 0) {
        // 丹药写明了「涨本层所需的 X%」且另有每层上限，不折减；奇遇、事件给的按境界折减
        wantExp += Math.max(1, Math.round(needExp(c) * pct * (effects._fromPill || isLegacyPaceRun(state) ? 1 : lateExpDamp(c.realm))));
      } else if (pct < 0 && Number.isFinite(c.exp)) {
        // 负的百分比原先被 Math.max(1, …) 变成 +1，现在按说的扣
        const lose = Math.min(c.exp, Math.round(needExp(c) * -pct));
        if (lose > 0) { c.exp -= lose; out.push(`修为 -${lose}`); }
      }
    }
    if (wantExp > 0 && !effects._fromPill && !effects._fromItem && eventExpMult(state) !== 1) wantExp = Math.round(wantExp * eventExpMult(state)); // 千年之势·对外开拓
    let pillCapped = false;
    const capRatio = isGoldenFingerActive(state, 'gf_bottle') ? 0.60 : 0.45;
    if (effects._fromPill && c.realm < REALMS.length - 1) {
      const layerKey = `${c.realm}:${c.layer}`;
      if (c._pillExpKey !== layerKey) {
        c._pillExpKey = layerKey;
        c._pillExpUsed = 0;
      }
      const cap = Math.max(50, Math.round(needExp(c) * capRatio));
      const room = Math.max(0, cap - (c._pillExpUsed || 0));
      if (wantExp > room) {
        wantExp = room;
        pillCapped = true;
      }
      c._pillExpUsed = (c._pillExpUsed || 0) + wantExp;
    }
    let extCapped = false;
    if (wantExp > 0) {
      const ext = takeExternalExp(state, wantExp, { bottle: isGoldenFingerActive(state, 'gf_bottle') });
      extCapped = ext.capped;
      wantExp = ext.exp;
    }
    if (wantExp > 0) {
      const gained = gainExp(state, wantExp);
      if (gained) {
        out.push(`修为 +${gained}${diluted ? '（丹药阶位偏低，药力大幅衰减）' : ''}${pillCapped ? '（本层丹毒渐满，余下须靠苦修或征战打磨）' : ''}${extCapped && !pillCapped ? '（这一层靠外力得的修为到头了，余下得闭关慢慢磨）' : ''}`);
      }
    } else if (extCapped && !pillCapped) {
      out.push('这一层靠奇遇、丹药得的修为已经到头，余下得闭关慢慢磨');
    } else if (pillCapped) {
      out.push(`本小层服丹/灵物所得修为已至上限（${Math.round(capRatio * 100)}%），再服难以炼化，须靠闭关或征战打磨破层`);
    }
  }
  if (effects.stones) {
    if (effects.stones > 0 && stonesGainMult(state) !== 1) effects = { ...effects, stones: Math.max(1, Math.round(effects.stones * stonesGainMult(state))) }; // 千年之势·垄断繁盛、纪元天时（可能小于 1）
    if (effects.stones < 0) {
      state.stats.goldSpent = (state.stats.goldSpent || 0) + Math.abs(effects.stones);
    }
    c.stones = Math.max(0, c.stones + effects.stones);
    out.push(`灵石 ${effects.stones > 0 ? '+' : ''}${effects.stones}`);
  }
  if (effects.hp || effects.hpPct || effects.hpStd) {
    const raw = (effects.hp || 0) + Math.round(c.maxHp * (effects.hpPct || 0))
      + Math.round((effects.hpStd || 0) * standardOf(c.realm).hp / standardOf(0).hp);
    const delta = raw > 0 && c.rootId === 'mu' ? Math.round(raw * 1.5) : raw;
    // v9.8.1：事件里的扣血不再直接打死人（文字常写「逃了出去」却判死）；真要致死的事件写 lethal: true 或走结局
    const floor = (delta < 0 && !effects.lethal && c.hp > 0) ? 1 : 0;
    const before = c.hp;
    c.hp = clamp(c.hp + delta, floor, c.maxHp);
    if (delta) out.push(`气血 ${delta > 0 ? '+' : ''}${delta}${floor && c.hp === 1 && before + delta < 1 ? '（只剩一口气）' : ''}`);
  }
  if (effects.mp || effects.mpPct || effects.mpStd) {
    const raw = (effects.mp || 0) + Math.round(c.maxMp * (effects.mpPct || 0))
      + Math.round((effects.mpStd || 0) * (REALMS[c.realm]?.powerMult || 1));
    c.mp = clamp(c.mp + raw, 0, c.maxMp);
    if (raw) out.push(`灵力 ${raw > 0 ? '+' : ''}${raw}`);
  }
  if (effects.lawExp) {
    const targetLaw = effects.lawId || null;
    if (effects._lawMaxLevel != null && targetLaw && (c.laws?.[targetLaw] || 0) >= effects._lawMaxLevel) {
      out.push('此符仅限入门启蒙，更高法则造诣须凭参悟、道碑或仙材精进');
    } else {
      const allowCascade = !(effects._fromItem && targetLaw);
      out.push(...gainLawExp(state, effects.lawExp, targetLaw, { allowCascade }));
    }
  }
  if (effects.attrs) {
    for (const [k, v] of Object.entries(effects.attrs)) {
      c.attrs[k] = Math.max(0, (c.attrs[k] || 0) + v);
      out.push(`${k} ${v > 0 ? '+' : ''}${v}`);
    }
    recomputeDerived(c);
  }
  if (effects.lifespan) {
    let addYears = effects.lifespan;
    let lifeDiluted = false;
    if (addYears > 0 && effects._fromItem && effects._effRealm != null && (c.realm || 0) > effects._effRealm + 2) {
      addYears = Math.max(1, Math.round(addYears * 0.45));
      lifeDiluted = true;
    }
    const before = c.lifespan;
    c.bonusLifespan = (c.bonusLifespan || 0) + addYears * 12;
    recomputeDerived(c);
    const actualYears = Math.round((c.lifespan - before) / 12);
    if (addYears > 0 && actualYears < addYears) {
      out.push(`寿元 +${Math.max(0, actualYears)} 年（已触及当前境界外延寿元上限）`);
    } else {
      out.push(`寿元 ${addYears > 0 ? '+' : ''}${addYears} 年${lifeDiluted ? '（低阶灵药对高境仙躯延寿减半）' : ''}`);
    }
  }
  if (effects.reputation) {
    let rep = effects.reputation;
    if (rep > 0 && c.rootId === 'taiyang') rep = Math.round(rep * 1.5);
    if (rep > 0 && c.rootId === 'an') rep = Math.max(1, Math.round(rep * 0.5));
    if (rep > 0 && c.goldenFingerId === 'gf_none') {
      rep = Math.round(rep * (isGoldenFingerAscended(state, 'gf_none') ? 1.35 : 1.25));
    }
    const tRep = titleBonuses(c).repBonus || 0;
    const eraRep = currentWorldEra(state).repMult || 1;
    if (rep > 0 && (tRep > 0 || eraRep > 1)) rep = Math.round(rep * (1 + tRep) * eraRep);
    c.reputation += rep;
    out.push(`声望 ${rep > 0 ? '+' : ''}${rep}`);
  }
  if (effects.contribution) {
    if (effects.contribution < 0) {
      state.stats.contribSpent = (state.stats.contribSpent || 0) + Math.abs(effects.contribution);
    }
    c.contribution = Math.max(0, c.contribution + effects.contribution);
    out.push(`门户贡献 ${effects.contribution > 0 ? '+' : ''}${effects.contribution}`);
  }
  if (effects.karma) {
    c.karma += effects.karma;
    out.push(`业力 ${effects.karma > 0 ? '+' : ''}${effects.karma}`);
  }
  if (effects.demon) {
    let dm = effects.demon;
    if (dm > 0 && isGoldenFingerActive(state, 'gf_stealth')) dm = Math.max(1, Math.round(dm * 0.5));
    if (dm > 0 && c.gender === '女') dm = +(dm * 0.88).toFixed(2);
    c.demon = clamp(c.demon + dm, 0, 100);
    const dmShown = Number.isInteger(dm) ? dm : +dm.toFixed(1);
    out.push(`心魔 ${dm > 0 ? '+' : ''}${dmShown}`);
  }
  if (effects.pet && PET_BY_ID[effects.pet]) {
    c.petId = effects.pet;
    if (!c.petLevel) c.petLevel = 1;
    out.push(`伴生灵兽「${PET_BY_ID[effects.pet].name}」认主`);
  }
  if (effects.artifactLevel) {
    const ART_NAMES = [
      '凡铁胚', '下品灵剑', '中品法宝', '上品通灵剑', '极品法宝',
      '地阶灵宝', '天阶灵宝', '后天仙宝', '先天至宝', '太古混沌仙剑', '太初问道仙兵',
      '混元造化仙器', '鸿蒙不朽道兵',
    ];
    const prevLvl = c.artifactLevel || 0;
    const eventCap = 10;
    const nextLvl = effects.artifactLevel > 0
      ? Math.min(Math.max(prevLvl, eventCap), prevLvl + effects.artifactLevel)
      : Math.max(0, prevLvl + effects.artifactLevel);
    c.artifactLevel = nextLvl;
    c.artifactName = ART_NAMES[c.artifactLevel] || c.artifactName || '无名青锋';
    recomputeDerived(c);
    const delta = c.artifactLevel - prevLvl;
    if (effects.artifactLevel > 0 && delta === 0) {
      out.push(`本命法宝「${c.artifactName}」已臻事件赐宝顶峰，余韵化入剑道法则`);
      out.push(...gainLawExp(state, 80, 'sword'));
    } else {
      out.push(`本命法宝「${c.artifactName}」阶位 ${delta >= 0 ? '+' : ''}${delta}（当前 ${c.artifactLevel} 阶）`);
    }
  }
  if (effects.injury) {
    c.injuries = Math.max(0, (c.injuries || 0) + effects.injury);
    out.push(`伤势 +${effects.injury}`);
  }
  if (effects.heal) {
    c.injuries = Math.max(0, (c.injuries || 0) - effects.heal);
    c.hp = c.maxHp;
    out.push('伤势痊愈');
  }
  if (effects.items) {
    for (const entry of effects.items) {
      const id = typeof entry === 'string' ? entry : entry.id;
      const qty = typeof entry === 'string' ? 1 : (entry.qty || 1);
      const def = ITEM_BY_ID[id];
      if (!def) continue;
      addItem(state, id, qty);
      out.push(`获得 ${def.name}${qty > 1 ? ` ×${qty}` : ''}`);
    }
  }
  if (effects.removeItems) {
    for (const entry of effects.removeItems) {
      const id = typeof entry === 'string' ? entry : entry.id;
      const qty = typeof entry === 'string' ? 1 : (entry.qty || 1);
      if (removeItem(state, id, qty)) out.push(`失去 ${ITEM_BY_ID[id]?.name || id}${qty > 1 ? ` ×${qty}` : ''}`);
    }
  }
  if (effects.techniques) {
    if (!Array.isArray(c.equippedTechs)) c.equippedTechs = [];
    const cap = maxTechSlots(c.realm);
    for (const t of effects.techniques) {
      if (!c.techniques.some((x) => x.id === t.id)) {
        c.techniques.push({ ...t });
        if (state.meta) {
          state.meta.techniquesSeen = Array.from(new Set([...(state.meta.techniquesSeen || []), t.id]));
        }
        if (c.equippedTechs.length < cap && !c.equippedTechs.includes(t.id)) {
          c.equippedTechs.push(t.id);
          c._manualUnequip = false;
          out.push(`习得并修习${t.name || '功法'}`);
        } else {
          out.push(`习得${t.name || '功法'}（可到洞府「功法」里选用）`);
        }
        recomputeDerived(c);
      }
    }
  }
  if (effects.title) {
    const list = Array.isArray(effects.title) ? effects.title : [effects.title];
    let added = false;
    for (const t of list) {
      if (!c.titles.includes(t)) {
        c.titles.push(t);
        out.push(`获得称号「${t}」`);
        added = true;
      }
    }
    if (added) recomputeDerived(c);
  }
  if (effects.flag) {
    for (const [k, v] of Object.entries(effects.flag)) state.flags[k] = v;
    if (effects.flag['道侣已故']) {
      const spouseId = c.spouseNpcId || ((state.flags['道侣'] && !state.flags['道侣_同船'] && !state.flags['道侣名_苏晚晴']) ? 'npc_su' : null);
      if (spouseId) {
        state.npcStates = state.npcStates || {};
        const st = state.npcStates[spouseId] || { v: 1, id: spouseId, history: [] };
        st.deceased = true;
        st.agedOut = true;
        st.bond = 'acquaintance';
        st.activity = '已先你一步长眠尘土，唯留坟前孤灯';
        state.npcStates[spouseId] = st;
        if (state.dynamicFriends?.[spouseId]) {
          state.dynamicFriends[spouseId].deceased = true;
        }
      }
    }
    let gfChanged = false;
    if (state.flags['金手指_已落幕'] && !c.gfConcluded) { c.gfConcluded = true; gfChanged = true; }
    if (state.flags['金手指_已升华'] && !c.gfAscended) { c.gfAscended = true; gfChanged = true; }
    if (gfChanged) recomputeDerived(c);
  }
  // v8 大历史：改动世界指标（粮储天数、路运、组织、号令等）与世界印记
  if (effects.world) {
    state.world = state.world || {};
    for (const [k, v] of Object.entries(effects.world)) {
      state.world[k] = (Number(state.world[k]) || 0) + Number(v || 0);
    }
  }
  if (effects.rewrite) {
    const line = markRewrite(state, effects.rewrite);
    if (line) out.push(line);
  }
  if (effects.worldFlag) {
    state.world = state.world || {};
    state.world.flags = { ...(state.world.flags || {}), ...effects.worldFlag };
  }
  if (effects.counter) {
    for (const [k, v] of Object.entries(effects.counter)) {
      state.counters[k] = (state.counters[k] || 0) + v;
    }
  }
  if (effects.breakBonus) {
    state.buffs.breakBonus = (state.buffs.breakBonus || 0) + effects.breakBonus;
    out.push(`下次突破成算 +${effects.breakBonus}%`);
  }
  if (effects.shield) {
    const before = state.buffs.shield || 0;
    state.buffs.shield = clamp(before + effects.shield, 0, 3);
    const added = state.buffs.shield - before;
    out.push(added > 0 ? `护体金光 +${added} 层（当前 ${state.buffs.shield}/3 层）` : '护体金光已叠满 3 层上限');
  }
  if (effects.immortalShield) {
    const before = state.buffs.immortalShield || 0;
    state.buffs.immortalShield = clamp(before + effects.immortalShield, 0, 3);
    state.buffs.shield = clamp((state.buffs.shield || 0) + effects.immortalShield, 0, 3);
    const added = state.buffs.immortalShield - before;
    out.push(added > 0 ? `太乙仙符护道 +${added} 层（当前 ${state.buffs.shield}/3 层）` : '护体仙符已叠满 3 层上限');
  }
  if (effects.escape) {
    state.buffs.escape = (state.buffs.escape || 0) + effects.escape;
    out.push(`神行遁符 +${effects.escape} 次`);
  }
  if (effects.buff) {
    if (effects.buff.breakBonus) state.buffs.breakBonus = (state.buffs.breakBonus || 0) + effects.buff.breakBonus;
    if (effects.buff.speed) state.buffs.speed = (state.buffs.speed || 0) + effects.buff.speed;
    if (effects.buff.shield) state.buffs.shield = clamp((state.buffs.shield || 0) + effects.buff.shield, 0, 3);
    if (effects.buff.immortalShield) {
      state.buffs.immortalShield = clamp((state.buffs.immortalShield || 0) + effects.buff.immortalShield, 0, 3);
      state.buffs.shield = clamp((state.buffs.shield || 0) + effects.buff.immortalShield, 0, 3);
    }
  }
  if (effects.relation) {
    for (const [k, v] of Object.entries(effects.relation)) {
      c.relations[k] = clamp((c.relations[k] || 0) + v, -100, 100);
    }
  }
  if (effects.sect !== undefined && effects.sect !== null) {
    if (effects.sect && c.sectBlacklist?.[effects.sect]) {
      out.push(`你昔年叛出${SECT_BY_ID[effects.sect]?.name || '该门户'}，山门戒律森严，拒不重纳`);
    } else {
      const prevSect = c.sectId;
      if (prevSect && prevSect !== effects.sect) {
        c.techniques = (c.techniques || []).filter((t) => !t.sectId || t.sectId === effects.sect);
        c.equippedTechs = (c.equippedTechs || []).filter((id) => c.techniques.some((t) => t.id === id));
      }
      if (effects.sect !== 'player_sect') {
        c.playerSectName = null;
        c.playerSectLevel = 0;
        c.playerSectDisciples = 0;
      }
      c.sectId = effects.sect || null;
      if (c.sectId) {
        const r = c.realm || 0;
        c.sectRank = r >= 6 ? 5 : r >= 4 ? 4 : r === 3 ? 3 : r === 2 ? 2 : r === 1 ? 1 : 0;
        c.contribution = 0;
        state.sectBoard = null;
        state.counters = state.counters || {};
        state.counters.sects_joined = (state.counters.sects_joined || 0) + 1;
        if (state.meta) state.meta.sectsJoined = Array.from(new Set([...(state.meta.sectsJoined || []), effects.sect]));
        state.flags[`入宗:${effects.sect}`] = true;
        out.push(`加入${SECT_BY_ID[effects.sect]?.name || effects.sect}`);
      } else if (prevSect) {
        c.sectRank = 0;
        c.contribution = 0;
        state.sectBoard = null;
        out.push(`脱离${SECT_BY_ID[prevSect]?.name || '原门户'}`);
      }
      recomputeDerived(c);
    }
  }
  if (effects.realmSet && Number.isInteger(effects.realmSet)) {
    const realm = REALMS[effects.realmSet];
    if (realm) {
      c.realm = effects.realmSet;
      c.layer = Math.min(effects.layerSet ?? 0, realm.layers - 1);
      c.exp = 0;
      out.push(`境界：${realm.name}`);
      recomputeDerived(c);
    }
  }
  if (effects.time) {
    out.push(...advanceMonths(state, effects.time, ctx.rng));
  }
  const achList = [
    ...(Array.isArray(effects.achievements) ? effects.achievements : []),
    ...(effects.achievement ? [effects.achievement] : []),
  ];
  if (achList.length && ctx.unlockAchievement) {
    for (const id of achList) {
      const name = ctx.unlockAchievement(id);
      if (name) out.push(`成就解锁：${name}`);
    }
  }
  state.updatedAt = Date.now();
  return out;
}
