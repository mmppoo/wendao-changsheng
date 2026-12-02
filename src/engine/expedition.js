/**
 * 域外征战系统引擎（v9.5）：
 * 负责战区状态管理、三战术出征（稳扎稳打推进 / 锋矢突袭斗法 / 战地巡查奇遇）、
 * 战区克复封王、重燃烽烟轮战与军功军需阁兑换。
 */
import { eventExpMult } from './tides.js';
import { REALMS, LAWS, realmLabel } from '../data/realms.js';
import { ITEM_BY_ID } from '../data/items.js';
import {
  EXPEDITION_ZONES, EXPEDITION_ZONE_BY_ID, EXPEDITION_PATROL_EVENTS, EXPEDITION_SHOP,
} from '../data/expeditions.js';
import {
  advanceMonths, monthlyExp, gainExp, gainLawExp, addItem, needExp, fullLawCount, cultivationExp, takeExternalExp,
  recomputeDerived, isGoldenFingerActive, isGoldenFingerAscended, isDead, techAlignmentConflict, yearOf, lingqiAt,
} from './state.js';
import { jieshuMods } from './meta.js';

/** 估算推进 months 个月后的保守剩余寿元（若途中踏入末法折寿期，提前预警防暴毙）。 */
function projectedRemainLifeMonths(state, months) {
  const c = state.char;
  const curRemain = Math.max(0, (c.lifespan || 0) - (c.age || 0));
  const futYear = yearOf(state) + Math.ceil(months / 12);
  const futL = lingqiAt(futYear);
  const futMofa = 0.4 + 0.6 * Math.max(0, Math.min(1, futL / 50));
  const curMofa = Math.max(0.4, c.mofaMult || 1);
  if (futMofa >= curMofa) return curRemain;
  const jMult = jieshuMods(c.jieshu || 0).lifespanMult || 1;
  const mortalMonths = 80 * 12;
  const curUnscaled = (c.lifespan || 0) / Math.max(0.25, jMult);
  const fullExtra = Math.max(0, curUnscaled - mortalMonths) / curMofa;
  const projLifespan = Math.round((Math.min(curUnscaled, mortalMonths) + fullExtra * futMofa) * jMult);
  return Math.max(0, projLifespan - (c.age || 0));
}

export function ensureExpeditionState(state) {
  if (!state.expedition || typeof state.expedition !== 'object') {
    state.expedition = { merit: 0, totalCampaigns: 0, zones: {}, cdUntil: 0, temperCdUntil: 0, clearedZones: [] };
  }
  const ex = state.expedition;
  if (typeof ex.merit !== 'number' || !Number.isFinite(ex.merit)) ex.merit = 0;
  if (typeof ex.totalCampaigns !== 'number') ex.totalCampaigns = 0;
  if (!ex.zones || typeof ex.zones !== 'object') ex.zones = {};
  if (!Array.isArray(ex.clearedZones)) ex.clearedZones = [];
  if (!Array.isArray(ex.recentPatrols)) ex.recentPatrols = [];
  for (const z of EXPEDITION_ZONES) {
    if (!ex.zones[z.id]) {
      ex.zones[z.id] = { progress: 0, clears: 0, lastResetAt: 0 };
    }
  }
  return ex;
}

function meritGainMult(state) {
  // 万界道碑升华为星海行道碑后，征战军功 +30%
  return isGoldenFingerAscended(state, 'gf_signin') ? 1.3 : 1;
}

function stageIndexOf(progress) {
  if (progress >= 68) return 2;
  if (progress >= 34) return 1;
  return 0;
}

export function buildExpeditionNode(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const ex = ensureExpeditionState(s);
  const view = s.scene?.expView || 'zones';
  const activeZoneId = s.scene?.zoneId || null;

  // 军需阁子视图
  if (view === 'shop') {
    const temperCdLeft = Math.max(0, (ex.temperCdUntil || 0) - c.age);
    const isFullExp = c.realm < REALMS.length - 1 && c.exp >= needExp(c);
    const allLawsFull = fullLawCount(c) >= LAWS.length;
    const choices = EXPEDITION_SHOP.map((it) => {
      const isTemperCd = it.type === 'expTemper' && temperCdLeft > 0;
      const isTemperBlocked = it.type === 'expTemper' && (c.realm < REALMS.length - 1 ? isFullExp : allLawsFull);
      const isLawBlocked = it.type === 'lawInsight' && allLawsFull;
      const lackMerit = ex.merit < it.cost;
      const disabled = lackMerit || isTemperCd || isTemperBlocked || isLawBlocked;
      let reason = '';
      if (isTemperBlocked) reason = c.realm < REALMS.length - 1 ? '当前小层修为已满，请先破境' : '十道法则已全圆满';
      else if (isLawBlocked) reason = '十道法则已全圆满';
      else if (isTemperCd) reason = `冷却中（余 ${Math.ceil(temperCdLeft / 12)} 年）`;
      else if (lackMerit) reason = `军功不足（需 ${it.cost}）`;
      return {
        id: `exp_buy_${it.id}`,
        label: `${it.name}（${it.cost} 军功）`,
        hint: isTemperBlocked
          ? reason
          : isLawBlocked
            ? reason
            : isTemperCd
              ? `战意尚待沉淀，还需 ${Math.ceil(temperCdLeft / 12)} 年可再淬修`
              : it.desc,
        action: 'expeditionBuy',
        params: { shopId: it.id },
        disabled,
        reason,
        effect: !disabled && it.id === 'merit_temper' ? 'primary' : '',
      };
    });
    choices.push({ id: 'exp_back_zones', label: '返回战区沙盘', hint: '查看五大域外战区', action: 'openExpedition', params: { expView: 'zones' } });
    return {
      id: 'expedition',
      title: '域外军需阁',
      text: `当前持有征战军功：【${ex.merit.toLocaleString()}】点 · 累计出征 ${ex.totalCampaigns} 次 · 已克复战区 ${ex.clearedZones.length} / ${EXPEDITION_ZONES.length}。\n\n军需阁专为前线立功修士开放，可将沙场战意直接化作小境界打磨修为，或换取域外星核、混沌灵液等绝世仙材。`,
      choices,
      subhub: true,
    };
  }

  // 单个战区作战部署界面
  if (activeZoneId && EXPEDITION_ZONE_BY_ID[activeZoneId]) {
    const z = EXPEDITION_ZONE_BY_ID[activeZoneId];
    const zs = ex.zones[z.id];
    const prog = Math.min(100, zs.progress || 0);
    const stIdx = stageIndexOf(prog);
    const stName = z.stageNames[stIdx];
    const cleared = prog >= 100;
    const alignConflict = techAlignmentConflict(c).conflict;
    const canAdvLife = projectedRemainLifeMonths(s, z.advanceMonths) > z.advanceMonths + 12;
    const canAssLife = projectedRemainLifeMonths(s, z.assaultMonths) > z.assaultMonths + 12;
    const canPatLife = projectedRemainLifeMonths(s, z.patrolMonths) > z.patrolMonths + 12;
    const choices = [];

    if (!cleared) {
      choices.push({
        id: `exp_adv_${z.id}`,
        label: `稳扎稳打 · 推进「${stName}」（${Math.round(z.advanceMonths / 12)} 年）`,
        hint: `低险推进 +35% 战区掌控（最高推至 95%，须斩首终极首领克复）· 实战修为 + 军功 +${Math.round(z.baseMerit * meritGainMult(s))} + 法则感悟`,
        action: 'expeditionAction',
        params: { zoneId: z.id, mode: 'advance' },
        disabled: alignConflict || !canAdvLife,
        reason: alignConflict ? '正邪功法相冲，强行出征恐心魔噬体，请先到洞府卸下相冲功法' : '剩余寿元（含将至末法折寿）不足以支撑本次远征，请先延寿或破境',
        effect: 'primary',
      });
      const heavyInjured = (c.injuries || 0) >= 2;
      choices.push({
        id: `exp_assault_${z.id}`,
        label: stIdx === 2
          ? `锋矢突袭 · 斩首「${z.bossName}」（${Math.round(z.assaultMonths / 12)} 年）`
          : `锋矢突袭 · 破阵「${stName}」（${Math.round(z.assaultMonths / 12)} 年）`,
        hint: stIdx === 2
          ? '斗法 · 战区终极斩首！非致死，胜则直接克复战区、获双倍军功与绝世仙材'
          : '斗法 · 高收益破阵！非致死，胜则战区掌控 +45%（最高推至 95%，须再克终极首领方算克复）、双倍军功与稀缺仙材',
        action: 'expeditionAction',
        params: { zoneId: z.id, mode: 'assault' },
        disabled: alignConflict || !canAssLife || heavyInjured,
        reason: alignConflict
          ? '正邪功法相冲，请先到洞府卸下相冲功法'
          : heavyInjured
            ? '身负重伤未愈，请先静养或服疗伤丹'
            : '剩余寿元不足以支撑本次突袭',
      });
    } else {
      const resetCd = Math.max(0, (zs.lastResetAt || 0) + 1200 - c.age);
      choices.push({
        id: `exp_reset_${z.id}`,
        label: `重燃烽烟 · 再开「${z.name}」新一轮战局`,
        hint: resetCd > 0
          ? `敌军残部尚在重整，还需 ${Math.ceil(resetCd / 12)} 年可再开新局（期间仍可战地巡查）`
          : '重置本战区掌控度为 0%，可再度推进与斩首赢取军功与仙材',
        action: 'expeditionReset',
        params: { zoneId: z.id },
        disabled: resetCd > 0,
        reason: `还需 ${Math.ceil(resetCd / 12)} 年`,
        effect: resetCd === 0 ? 'primary' : '',
      });
    }
    choices.push({
      id: `exp_patrol_${z.id}`,
      label: `战地巡查 · 寻访沙场奇遇（${Math.round(z.patrolMonths / 12)} 年）`,
      hint: '耗时短 · 触发随机战地奇遇（援军/夜袭/断碑悟道/陨星挖矿/星海行商），获取修为、军功与灵材',
      action: 'expeditionAction',
      params: { zoneId: z.id, mode: 'patrol' },
      disabled: alignConflict || !canPatLife,
      reason: alignConflict ? '正邪功法相冲，请先到洞府卸下相冲功法' : '剩余寿元（含将至末法折寿）不足',
    });
    if (isGoldenFingerActive(s, 'gf_signin')) {
      const rubKey = `道碑拓印:exp:${z.id}`;
      const rubbed = Boolean(s.flags?.[rubKey]);
      const steleName = isGoldenFingerAscended(s, 'gf_signin') ? '星海行道碑' : '万界道碑';
      choices.push({
        id: `exp_stele_${z.id}`,
        label: rubbed ? `【${steleName}】已拓印「${z.name}」道纹` : `【${steleName}】道碑拓印 · 铭刻「${z.name}」坐标`,
        hint: rubbed
          ? '已收录此战区空间古纹（永久战力 +2.5% 已生效）'
          : '不耗月数 · 首拓获丰厚当境灵石、空间法则感悟、战区仙材与永久 +2.5% 战力道纹',
        action: 'steleRubbing',
        params: { targetKey: `exp:${z.id}`, placeName: z.name, label: z.name, minRealm: z.minRealm, returnTo: 'expedition', returnMeta: { expView: 'zone', zoneId: z.id } },
        disabled: rubbed,
        reason: '本战区道碑已拓印',
      });
    }
    choices.push({
      id: 'exp_open_shop',
      label: `前往军需阁兑换（当前军功 ${ex.merit.toLocaleString()}）`,
      hint: '以战养道淬炼修为、换取域外星核 / 混沌灵液 / 太乙护道仙符',
      action: 'openExpedition',
      params: { expView: 'shop' },
    });
    choices.push({
      id: 'exp_back_all',
      label: '返回战区总览',
      hint: '切换其他域外战区',
      action: 'openExpedition',
      params: { expView: 'zones' },
    });

    return {
      id: 'expedition',
      title: `域外征战 · ${z.name}`,
      text: `${z.subtitle}（推荐境界：${z.recRealm}）\n\n${z.desc}\n\n当前战区掌控度：【${prog}%】${cleared ? `（已克复 ${zs.clears} 次 · 封号「${z.titleReward}」）` : ` · 当前阶段：${stName}`}\n持有军功：${ex.merit.toLocaleString()} 点 · 当前修为：${realmLabel(c)}${isGoldenFingerAscended(s, 'gf_signin') ? '\n【星海行道碑生效】本战区所有军功获取 +30%！' : ''}`,
      choices,
      subhub: true,
    };
  }

  // 战区总览
  const lines = EXPEDITION_ZONES.map((z) => {
    const zs = ex.zones[z.id];
    const unlocked = r >= z.minRealm;
    const tag = !unlocked
      ? `【需${REALMS[z.minRealm].name}】`
      : (zs.progress >= 100 ? `【已克复×${zs.clears}】` : `【掌控 ${zs.progress}%】`);
    return `· ${z.name}（${z.recRealm}）${tag} — ${z.subtitle}`;
  });
  const choices = EXPEDITION_ZONES.map((z) => {
    const zs = ex.zones[z.id];
    const unlocked = r >= z.minRealm;
    return {
      id: `exp_zone_${z.id}`,
      label: `出征 · ${z.name}（${z.recRealm}）${zs.clears > 0 ? ` · 已克复×${zs.clears}` : unlocked ? ` · ${zs.progress}%` : ''}`,
      hint: unlocked
        ? `${z.subtitle} · 阶段：${z.stageNames[stageIndexOf(zs.progress || 0)]} · 首通赐「${z.titleReward}」`
        : `需踏入【${REALMS[z.minRealm].name}】境方可承接此战区军令`,
      action: 'openExpedition',
      params: { expView: 'zone', zoneId: z.id },
      disabled: !unlocked,
      reason: `需${REALMS[z.minRealm].name}境`,
      effect: unlocked && zs.progress < 100 && r >= z.minRealm && r <= z.bossRealm + 1 ? 'primary' : '',
    };
  });
  choices.push({
    id: 'exp_shop_entry',
    label: `军功军需阁（当前军功 ${ex.merit.toLocaleString()}）`,
    hint: '战意淬修涨修为、兑换域外星核 / 混沌灵液 / 太乙护道仙符 / 法则残片',
    action: 'openExpedition',
    params: { expView: 'shop' },
  });
  const backToCave = ex.entryFrom === 'cave';
  choices.push({
    id: 'exp_back_world',
    label: backToCave ? '返回洞府' : '返回五域行走',
    hint: '',
    action: backToCave ? 'openCave' : 'openRegion',
  });

  return {
    id: 'expedition',
    title: '域外征战 · 五域边疆与星海远征',
    text: `修仙绝非枯坐洞府！从北疆妖潮、赤澜深渊到天外星海、绝灵古域乃至太初诸天边关——亲赴前线征战不仅比纯闭关更快打磨小境界，还能缴获域外星核、混沌灵液等非坊市绝世仙材！\n\n当前战功：【${ex.merit.toLocaleString()}】点 · 累计出征 ${ex.totalCampaigns} 次 · 已克复战区 ${ex.clearedZones.length} / ${EXPEDITION_ZONES.length}\n\n【五大递进战区】\n${lines.join('\n')}`,
    choices,
    subhub: true,
  };
}

function finalizeZoneClear(game, zone, zs, lines) {
  const s = game.state;
  const c = s.char;
  const ex = ensureExpeditionState(s);
  const firstClear = (zs.clears || 0) === 0;
  zs.progress = 100;
  zs.clears = (zs.clears || 0) + 1;
  zs.lastResetAt = c.age;
  if (!ex.clearedZones.includes(zone.id)) ex.clearedZones.push(zone.id);
  const bonusMerit = Math.round(zone.baseMerit * (firstClear ? 2.2 : 1.2) * meritGainMult(s));
  ex.merit += bonusMerit;
  c.reputation += firstClear ? 350 + zone.minRealm * 45 : 140;
  const itemsGot = [];
  for (const itemId of zone.clearItems) {
    if (ITEM_BY_ID[itemId]) {
      addItem(s, itemId, 1);
      itemsGot.push(ITEM_BY_ID[itemId].name);
    }
  }
  if (firstClear && zone.titleReward && !c.titles.includes(zone.titleReward)) {
    c.titles.push(zone.titleReward);
    recomputeDerived(c);
    lines.push(`【战区克复·封王立碑】首克「${zone.name}」，赐绝世军爵称号「${zone.titleReward}」！`);
    game.pushRumor(`【域外捷报】「${c.name}」领军踏平【${zone.name}】，斩将夺旗获封「${zone.titleReward}」，五域震动！`);
  } else {
    lines.push(`【战区再度克复】第 ${zs.clears} 次横扫「${zone.name}」！`);
  }
  lines.push(`战区大赏：征战军功 +${bonusMerit}，缴获 ${itemsGot.join('、') || '珍材'}。`);
  s.counters.expedition_clears = (s.counters.expedition_clears || 0) + 1;
  if (ex.clearedZones.length >= EXPEDITION_ZONES.length) s.flags['踏平五大域外战区'] = true;
}

export function executeExpeditionAction(game, { zoneId, mode = 'advance' } = {}) {
  const s = game.state;
  const c = s.char;
  const zone = EXPEDITION_ZONE_BY_ID[zoneId];
  if (!zone) return { error: '未知战区' };
  if ((c.realm || 0) < zone.minRealm) return { error: `需踏入${REALMS[zone.minRealm].name}境方可出征此战区` };
  const ex = ensureExpeditionState(s);
  const zs = ex.zones[zone.id];
  if (techAlignmentConflict(c).conflict) return { error: '正邪功法相冲，强行出征恐心魔噬体，请先到洞府卸下相冲功法' };
  const months = mode === 'assault' ? zone.assaultMonths : mode === 'patrol' ? zone.patrolMonths : zone.advanceMonths;
  if (projectedRemainLifeMonths(s, months) <= months + 12) return { error: '剩余寿元（含末法折寿预估）不足以支撑本次出征，请先延寿或破境' };

  const rng = game.rng;
  const mMult = meritGainMult(s);

  // 模式 1：战地巡查动态奇遇
  if (mode === 'patrol') {
    const lines = advanceMonths(s, months, rng);
    if (isDead(s) || c.demon >= 100) { game.afterAction(); game.emit(); return {}; }
    ex.totalCampaigns++;
    s.counters.expedition_runs = (s.counters.expedition_runs || 0) + 1;
    const recent = Array.isArray(ex.recentPatrols) ? ex.recentPatrols : [];
    const freshPool = EXPEDITION_PATROL_EVENTS.filter((p) => !recent.includes(p.id || p.title));
    const ev = rng.pick(freshPool.length ? freshPool : EXPEDITION_PATROL_EVENTS);
    const evKey = ev.id || ev.title;
    ex.recentPatrols = [evKey, ...recent.filter((k) => k !== evKey)].slice(0, Math.min(5, Math.max(1, EXPEDITION_PATROL_EVENTS.length - 1)));
    const expGain = gainExp(s, cultivationExp(s, months, zone.expMonthMult * (ev.expMult || 1) * eventExpMult(s)));
    const meritGain = Math.round(zone.baseMerit * (ev.meritMult || 0.7) * mMult);
    ex.merit += meritGain;
    const stonesGain = Math.round(zone.baseStones * (ev.stonesMult || 0.5));
    c.stones += stonesGain;
    if (ev.reputation) c.reputation += ev.reputation;
    if (ev.karma) c.karma += ev.karma;
    if (ev.demon) c.demon = Math.max(0, Math.min(100, c.demon + ev.demon));
    if (ev.hpPctLoss) c.hp = Math.max(1, c.hp - Math.round(c.maxHp * ev.hpPctLoss));
    if (ev.attrs) {
      ex.patrolAttrsByRealm = ex.patrolAttrsByRealm || {};
      const usedA = ex.patrolAttrsByRealm[c.realm] || 0;
      let remA = Math.max(0, 6 - usedA);
      for (const [k, v] of Object.entries(ev.attrs)) {
        const add = Math.min(remA, v);
        if (add > 0) {
          c.attrs[k] = (c.attrs[k] || 0) + add;
          ex.patrolAttrsByRealm[c.realm] = (ex.patrolAttrsByRealm[c.realm] || 0) + add;
          remA -= add;
        }
      }
    }
    const lawLines = ev.lawMult ? gainLawExp(s, Math.round(zone.baseLawExp * ev.lawMult)) : [];
    const dropLines = [];
    if (ev.dropChance && rng.chance(ev.dropChance)) {
      const did = rng.pick(zone.dropPool);
      if (ITEM_BY_ID[did]) {
        addItem(s, did, 1);
        dropLines.push(`战地收获：「${ITEM_BY_ID[did].name}」×1`);
      }
    }
    if (zs.progress < 95) {
      zs.progress = Math.min(95, (zs.progress || 0) + 15);
      if (zs.progress >= 95) dropLines.push(`已肃清外围（95%），请用「锋矢突袭 · 斩首」击溃「${zone.bossName}」完成战区克复！`);
    }
    recomputeDerived(c);
    s.scene.result = {
      text: `【${zone.name} · ${ev.title}】\n\n${ev.text}`,
      lines: [
        `巡查历时 ${Math.round(months / 12)} 年${expGain > 0 ? ` · 实战修为 +${expGain.toLocaleString()}` : ''} · 军功 +${meritGain} · 灵石 +${stonesGain.toLocaleString()}`,
        ...lawLines,
        ...dropLines,
        ...lines,
      ],
      fx: 'event',
      returnTo: 'expedition',
      returnMeta: { expView: 'zone', zoneId: zone.id },
    };
    game.pushLog(`域外巡查·${zone.name}·${ev.title}`);
    game.afterAction();
    game.emit();
    return {};
  }

  // 模式 2：锋矢突袭（真实战术斗法！）
  if (mode === 'assault') {
    if (zs.progress >= 100) return { error: '本战区已克复，可点击「重燃烽烟」再开新局或进行战地巡查' };
    if ((c.injuries || 0) >= 2) return { error: '身负重伤未愈，不可强行锋矢突袭，请先回洞府静养或服疗伤丹' };
    const prevInjuries = c.injuries || 0;
    const preLines = advanceMonths(s, months, rng);
    if (prevInjuries > 0) c.injuries = Math.max(c.injuries || 0, prevInjuries);
    if (isDead(s) || c.demon >= 100) { game.afterAction(); game.emit(); return {}; }
    ex.totalCampaigns++;
    s.counters.expedition_runs = (s.counters.expedition_runs || 0) + 1;
    const stIdx = stageIndexOf(zs.progress || 0);
    const stName = zone.stageNames[stIdx];
    const targetR = stIdx === 0
      ? zone.minRealm
      : stIdx === 1
        ? Math.round((zone.minRealm + zone.bossRealm) / 2)
        : zone.bossRealm;
    const scaleM = Number((zone.bossScale * (stIdx === 0 ? 0.88 : stIdx === 1 ? 0.96 : 1.08)).toFixed(2));
    const winExp = Math.round(monthlyExp(s) * months * (zone.expMonthMult + 0.22));
    const winMerit = Math.round(zone.baseMerit * 1.9 * mMult);
    const dropItem = rng.pick(zone.dropPool);
    return game.startCombat({
      enemy: zone.bossEnemyId,
      matchRealm: targetR,
      scaleMult: scaleM,
      nonLethal: true,
      displayName: stIdx === 2 ? zone.bossName : `${zone.name}守将·${stName}`,
      desc: zone.bossDesc,
      returnToOnFlee: 'expedition',
      returnMetaOnFlee: { expView: 'zone', zoneId: zone.id },
      win: {
        text: `锋矢所向、势如破竹！你在「${zone.name} · ${stName}」阵前力斩强敌，敌营帅旗应声折断，五域联军乘胜推进千里！`,
        expeditionWin: {
          zoneId: zone.id,
          addProgress: stIdx === 2 ? 100 : 45,
          maxProgress: stIdx === 2 ? 100 : 95,
          bonusMerit: winMerit,
        },
        effects: {
          exp: winExp,
          stones: Math.round(zone.baseStones * 1.5),
          lawExp: Math.round(zone.baseLawExp * 1.4),
          reputation: 120 + zone.minRealm * 22,
          items: ITEM_BY_ID[dropItem] ? [dropItem] : [],
        },
        returnTo: 'expedition',
        returnMeta: { expView: 'zone', zoneId: zone.id },
        fx: 'breakthrough',
        log: `域外突袭大捷·${zone.name}·${stName}`,
      },
      lose: {
        text: `敌营阵势极险，你在重围之中杀出一条血路退回前哨大营，虽受创未陨，仍须休整伤势方可再行强突。`,
        effects: { hpPct: -0.05, injury: 1, exp: Math.round(winExp * 0.15), lawExp: Math.round(zone.baseLawExp * 0.25) },
        returnTo: 'expedition',
        returnMeta: { expView: 'zone', zoneId: zone.id },
      },
    }, { lines: preLines });
  }

  // 模式 3：稳扎稳打·阵前推进
  if (zs.progress >= 100) return { error: '本战区已克复，可点击「重燃烽烟」再开新局或进行战地巡查' };
  const lines = advanceMonths(s, months, rng);
  if (isDead(s) || c.demon >= 100) { game.afterAction(); game.emit(); return {}; }
  ex.totalCampaigns++;
  s.counters.expedition_runs = (s.counters.expedition_runs || 0) + 1;
  const stName = zone.stageNames[stageIndexOf(zs.progress || 0)];
  const expGain = gainExp(s, cultivationExp(s, months, zone.expMonthMult * eventExpMult(s)));
  const meritGain = Math.round(zone.baseMerit * mMult);
  ex.merit += meritGain;
  const stonesGain = zone.baseStones;
  c.stones += stonesGain;
  c.reputation += 75 + zone.minRealm * 12;
  const lawLines = gainLawExp(s, zone.baseLawExp);
  const extra = [];
  if (rng.chance(0.42)) {
    const did = rng.pick(zone.dropPool);
    if (ITEM_BY_ID[did]) {
      addItem(s, did, 1);
      extra.push(`战后缴获：「${ITEM_BY_ID[did].name}」×1`);
    }
  }
  if (zs.progress < 95) {
    zs.progress = Math.min(95, (zs.progress || 0) + 35);
    if (zs.progress >= 95) {
      extra.push(`战线已逼近敌酋主营（95%），请点击「锋矢突袭 · 斩首「${zone.bossName}」」完成克复！`);
    }
  }
  if (isGoldenFingerActive(s, 'gf_devour')) {
    const ascDevour = isGoldenFingerAscended(s, 'gf_devour');
    const devExp = gainExp(s, Math.round(monthlyExp(s) * months * (ascDevour ? 0.45 : 0.25)));
    c.demon = Math.min(100, (c.demon || 0) + (ascDevour ? 1 : 2));
    let devAttrNote = '';
    if (rng.chance(0.28)) {
      const ak = rng.chance(0.5) ? '根骨' : '神识';
      c.attrs[ak] = (c.attrs[ak] || 0) + 1;
      devAttrNote = `，${ak} +1`;
    }
    extra.push(`【${ascDevour ? '血海极道' : '吞天魔功'}】吞炼前线敌酋精元：修为 +${devExp.toLocaleString()}${devAttrNote}，心魔 +${ascDevour ? 1 : 2}`);
  }
  recomputeDerived(c);
  s.scene.result = {
    text: `你在「${zone.name}」稳扎稳打推进「${stName}」战线 ${Math.round(months / 12)} 载，步步立寨、以战养道，连拔敌军数座据点！战区掌控度提升至 ${zs.progress}%。`,
    lines: [
      `${expGain > 0 ? `实战修为 +${expGain.toLocaleString()} · ` : ''}征战军功 +${meritGain} · 灵石 +${stonesGain.toLocaleString()}`,
      ...lawLines,
      ...extra,
      ...lines,
    ],
    fx: zs.progress >= 100 ? 'breakthrough' : 'event',
    returnTo: 'expedition',
    returnMeta: { expView: 'zone', zoneId: zone.id },
  };
  game.pushLog(`域外征战·${zone.name}·${stName}`);
  game.afterAction();
  game.emit();
  return {};
}

export function applyExpeditionCombatWin(game, { zoneId, addProgress = 45, maxProgress = 100, bonusMerit = 0 } = {}) {
  const s = game.state;
  const zone = EXPEDITION_ZONE_BY_ID[zoneId];
  if (!zone) return [];
  const ex = ensureExpeditionState(s);
  const zs = ex.zones[zone.id];
  const out = [];
  if (bonusMerit > 0) {
    ex.merit += bonusMerit;
    out.push(`突袭斩首军功 +${bonusMerit}`);
  }
  const wasCleared = (zs.progress || 0) >= 100;
  const cap = Math.min(100, Math.max(0, maxProgress));
  zs.progress = wasCleared ? 100 : Math.min(cap, (zs.progress || 0) + addProgress);
  out.push(`「${zone.name}」战区掌控度升至 ${zs.progress}%`);
  if (isGoldenFingerActive(s, 'gf_devour')) {
    const c = s.char;
    const ascDevour = isGoldenFingerAscended(s, 'gf_devour');
    const devExp = gainExp(s, Math.round(monthlyExp(s) * (zone.assaultMonths || 24) * (ascDevour ? 0.55 : 0.30)));
    c.demon = Math.min(100, (c.demon || 0) + (ascDevour ? 1 : 2));
    let devAttrNote = '';
    if (game.rng && game.rng.chance(0.35)) {
      const ak = game.rng.chance(0.5) ? '根骨' : '神识';
      c.attrs[ak] = (c.attrs[ak] || 0) + 1;
      recomputeDerived(c);
      devAttrNote = `，${ak} +1`;
    }
    out.push(`【${ascDevour ? '血海极道' : '吞天魔功'}】吞炼阵前强敌精血：修为 +${devExp.toLocaleString()}${devAttrNote}，心魔 +${ascDevour ? 1 : 2}`);
  }
  if (!wasCleared && zs.progress >= 100) finalizeZoneClear(game, zone, zs, out);
  return out;
}

export function resetExpeditionZone(game, { zoneId } = {}) {
  const s = game.state;
  const c = s.char;
  const zone = EXPEDITION_ZONE_BY_ID[zoneId];
  if (!zone) return { error: '未知战区' };
  if ((c.realm || 0) < zone.minRealm) return { error: `需踏入${REALMS[zone.minRealm].name}境方可调度此战区` };
  const ex = ensureExpeditionState(s);
  const zs = ex.zones[zone.id];
  if ((zs.progress || 0) < 100) return { error: '本战区尚未克复，无需重启战局' };
  const cd = Math.max(0, (zs.lastResetAt || 0) + 1200 - c.age);
  if (cd > 0) return { error: `敌军残部尚在重整，还需 ${Math.ceil(cd / 12)} 年可再开新局` };
  zs.progress = 0;
  s.scene.result = {
    text: `【${zone.name} · 烽烟再起】域外残敌卷土重来，战区沙盘已重启，你可再度率军推进夺取军功与仙材！`,
    lines: [`「${zone.name}」掌控度已重置，随时可再度出征`],
    returnTo: 'expedition',
    returnMeta: { expView: 'zone', zoneId: zone.id },
  };
  game.emit();
  return {};
}

export function buyExpeditionShopItem(game, { shopId } = {}) {
  const s = game.state;
  const c = s.char;
  const ex = ensureExpeditionState(s);
  const entry = EXPEDITION_SHOP.find((x) => x.id === shopId);
  if (!entry) return { error: '未知军需物品' };
  if (ex.merit < entry.cost) return { error: `征战军功不足（需 ${entry.cost}）` };
  if (entry.type === 'expTemper') {
    if (c.realm < REALMS.length - 1 && c.exp >= needExp(c)) {
      return { error: '当前小层修为已满，请先破境后再行战意淬修' };
    }
    if (c.realm >= REALMS.length - 1 && fullLawCount(c) >= LAWS.length) {
      return { error: '十道天地法则皆已圆满，无需再兑战意淬修' };
    }
    const cd = Math.max(0, (ex.temperCdUntil || 0) - c.age);
    if (cd > 0) return { error: `战意淬修冷却中，还需 ${Math.ceil(cd / 12)} 年` };
    ex.merit -= entry.cost;
    ex.temperCdUntil = c.age + 240;
    const out = [];
    if (c.realm >= REALMS.length - 1) {
      out.push(...gainLawExp(s, 180));
    } else {
      const targetGain = takeExternalExp(s, Math.round(monthlyExp(s) * 144)).exp; // 不耗时的十二载修为，整笔算外力（化神起受每层上限）
      const got = gainExp(s, targetGain);
      out.push(`杀伐战意化入丹田：修为 +${got.toLocaleString()}（相当于十二载沙场苦修！）`);
    }
    s.scene.result = {
      text: '你引动沙场百战凝聚的滚滚战意洗练经脉，积年尘埃一扫而空，对当前小境界的打磨骤然精进一大截！',
      lines: [`消耗征战军功 ${entry.cost}（余 ${ex.merit.toLocaleString()}）`, ...out],
      fx: 'breakthrough',
      returnTo: 'expedition',
      returnMeta: { expView: 'shop' },
    };
    game.afterAction();
    game.emit();
    return {};
  }
  if (entry.type === 'lawInsight') {
    if (fullLawCount(c) >= LAWS.length) {
      return { error: '十道天地法则皆已圆满，无需再入道碑殿' };
    }
    ex.merit -= entry.cost;
    const lawLines = gainLawExp(s, 150);
    s.scene.result = {
      text: '你凭军功步入前线古战道碑殿，凝神参悟残碑上的太古大道刻痕，主修法则大有进益！',
      lines: [`消耗征战军功 ${entry.cost}（余 ${ex.merit.toLocaleString()}）`, ...lawLines],
      fx: 'breakthrough',
      returnTo: 'expedition',
      returnMeta: { expView: 'shop' },
    };
    game.afterAction();
    game.emit();
    return {};
  }
  if (entry.type === 'item' && ITEM_BY_ID[entry.itemId]) {
    ex.merit -= entry.cost;
    addItem(s, entry.itemId, entry.qty || 1);
    s.scene.result = {
      text: `军需官核验过你的战功玉符，双手奉上「${entry.name}」。`,
      lines: [`消耗征战军功 ${entry.cost}（余 ${ex.merit.toLocaleString()}），获得 ${entry.name}`],
      returnTo: 'expedition',
      returnMeta: { expView: 'shop' },
    };
    game.afterAction();
    game.emit();
    return {};
  }
  return { error: '暂不可兑换' };
}
