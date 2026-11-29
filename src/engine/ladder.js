/**
 * 五域四大可挑战榜单体系（v8.6）：
 *
 * 1. 同境天骄榜（prodigy）：十境各有 5 位同境天骄（若宿敌健在，在对应境界高悬榜首；
 *    宿敌若在剧情中亡故/隐退则动态补位，绝不出现死人挂榜）。支持稳步踢榜或「越位直挑高位」
 *    一步登天（击败高位后自动划过低位、防回头刷奖）；登顶第一后每 36 月开放「应战守榜」，
 *    每境守榜领赏封顶 3 次，失手则榜首易主可再夺回。
 * 2. 逆伐越阶榜（upset）：真仙以下开放，3 位高一大境守关名宿，真吃高一境压制硬碰硬验金石，
 *    非致死重伤退场，打通三关得一次性专属越阶称号与厚赏。
 * 3. 神兵试剑榜（weapon）：五域兵器谱，需至少祭炼 1 阶本命法宝或持有法器装备方可问剑，
 *    5 位持名兵的器修名家，可越位直挑，胜赠本命法宝祭炼珍材与一次性器榜魁首称号。
 * 4. 五域通缉黑榜（bounty）：每境 5 名高危通缉恶修/悍匪，真生死斗法（战败无保护，慎入），
 *    高额赏金+声望+宗门贡献（魔门弟子自动切为「黑吃黑」文案），杀清即止绝不重刷。
 *
 * 严格防刷与逻辑铁律：
 * - 前三榜均标记 nonLethal: true（点到为止不碎护心符、不计击杀、不发斩杀假传闻、不伪造擂台胜场）。
 * - 天骄/越阶/试剑共享 6 个月挑战冷却（ladderCdUntil），守榜独立 36 个月冷却（ladderDefendCdUntil），
 *   黑榜独立 3 个月追凶冷却（bountyCdUntil）。
 * - 100% 宁朝五域专名，零旧世界禁用词。
 */
import { REALMS } from '../data/realms.js';
import { SECTS, SECT_BY_ID } from '../data/sects.js';
import { REGIONS } from '../data/regions.js';
import { ITEM_BY_ID } from '../data/items.js';
import { PROVOKER_SURNAMES, PROVOKER_GIVENS } from '../data/faceSlapScenarios.js';
import { advanceMonths, monthlyExp } from './state.js';

const BOARD_NAMES = [
  '青石新锐榜', '南泽潜龙榜', '五域结丹榜', '玄黄元婴榜',
  '五域化神榜', '苍穹炼虚榜', '山海合体榜', '大乘风云录', '渡劫天骄谱', '万古真仙谱',
];

const CROWN_TITLES = [
  '炼气魁首', '潜龙第一', '结丹第一人', '元婴独尊',
  '化神榜首', '炼虚魁首', '合体至尊', '大乘魁首', '渡劫第一人', '万古仙尊',
];

const UPSET_TITLES = [
  '逆伐筑基', '跨境斩丹', '逆伐元婴', '越阶撼化神',
  '逆伐炼虚', '越阶压合体', '跨境战大乘', '逆伐渡劫', '半步逆仙',
];

const WEAPON_CROWN_TITLES = [
  '铁锋初鸣', '利刃魁首', '灵兵第一', '玄器独尊',
  '器榜尊者', '神兵巨擘', '山海器首', '大乘剑魁', '绝世神兵主', '万兵共尊',
];

const SIGNATURE_STYLES = [
  '惊雷快剑', '赤阳重拳', '玄冰符剑', '百影身法', '裂石霸刀',
  '星斗困阵', '碧玉指劲', '焚火掌印', '幽影寒枪', '紫霄剑气',
];

const SIGNATURE_WEAPONS = [
  '玄铁重刀', '赤焰龙枪', '青霜法剑', '紫雷古戟', '玄星宝印',
  '碎玉双环', '墨竹判官笔', '寒铁长戈', '流云折扇', '金乌宝轮',
];

const BOAST_LINES = [
  '「同境之内，能接我十招者屈指可数。」',
  '「榜单前五的位置，不是随便哪个散修都能碰瓷的。」',
  '「想踩着我的名字扬名？先问过我手中兵刃答不答应。」',
  '「听说近来有匹黑马？正好拿你当我的磨刀石。」',
  '「五域同辈，除了榜首那位，其余皆土鸡瓦狗。」',
];

const OUTLAW_EPITHETS = [
  '血手屠夫', '断魂毒婆', '赤眉劫修', '黑水凶盗', '阴风煞客',
  '噬骨狂徒', '裂喉恶修', '夺魄散人', '铁钩悍匪', '枯木邪道',
];

const OUTLAW_CRIMES = [
  '劫杀三支商队，灭口筑基护卫',
  '私盗灵脉矿眼，重伤州府巡差',
  '在荒道设阵截杀落单修士夺宝',
  '以邪法掠夺凡镇生机，民怨沸腾',
  '暗杀门户长老后潜逃五域边陲',
];

const RUNG_MULT = { 5: 0.92, 4: 0.98, 3: 1.04, 2: 1.1, 1: 1.18 };
const RUNG_ENEMIES = ['cultivator', 'blade_rogue', 'sword_rogue', 'crimson_sword', 'jindan_elder'];
const WEAPON_MATS = ['chiyang_shi', 'xuantie', 'leimu', 'leimu', 'xingchen_sha', 'xingchen_sha', 'longxue_jing', 'longxue_jing', 'kunlun_shenmu', 'hundun_muqi'];

export const BOARD_TABS = [
  { id: 'prodigy', name: '同境天骄榜', short: '天骄榜' },
  { id: 'upset', name: '逆伐越阶榜', short: '越阶榜' },
  { id: 'weapon', name: '神兵试剑榜', short: '试剑榜' },
  { id: 'bounty', name: '五域通缉黑榜', short: '通缉黑榜' },
];

export function boardNameForRealm(realm = 0) {
  return BOARD_NAMES[Math.max(0, Math.min(BOARD_NAMES.length - 1, realm | 0))];
}

function pickUniqueName(rng, usedNames, fallback) {
  for (let k = 0; k < 20; k++) {
    const cand = rng.pick(PROVOKER_SURNAMES) + rng.pick(PROVOKER_GIVENS);
    if (!usedNames.has(cand)) {
      usedNames.add(cand);
      return cand;
    }
  }
  usedNames.add(fallback);
  return fallback;
}

function hasWeaponReady(char) {
  if ((char.artifactLevel || 0) >= 1) return true;
  return (char.inventory || []).some((it) => {
    const def = ITEM_BY_ID[it.id];
    return (it.qty ?? 1) > 0 && def?.equip && (def.equip.atk || 0) > 0;
  });
}

function playerWeaponLabel(char) {
  if ((char.artifactLevel || 0) >= 1 && char.artifactName) {
    return `本命「${char.artifactName}」（${char.artifactLevel}阶）`;
  }
  const eq = (char.inventory || [])
    .filter((it) => (it.qty ?? 1) > 0)
    .map((it) => ITEM_BY_ID[it.id])
    .filter((d) => d?.equip?.atk > 0)
    .sort((a, b) => (b.equip.atk || 0) - (a.equip.atk || 0))[0];
  return eq ? `佩兵「${eq.name}」` : '尚无趁手神兵';
}

/** 确保当前境界的 5 人同境天骄榜已生成，并动态同步宿敌生死状态（绝不留死人挂榜）。 */
export function ensureLadder(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  s.ladder = s.ladder || {};
  const rng = game.rng;
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
  const rivalName = s.flags?.['宿敌名'] || null;
  const rivalAlive = Boolean(rivalName && !s.flags?.['宿敌_了']);

  if (s.ladder[r] && Array.isArray(s.ladder[r].rivals) && s.ladder[r].rivals.length === 5) {
    const lad = s.ladder[r];
    // 严谨同步：若宿敌已在剧情里亡故/隐退而仍在榜首未败，立刻换上活着的宗门天骄补位
    const top = lad.rivals.find((x) => x.rank === 1);
    if (top && top.isNemesis && !rivalAlive && !top.defeated) {
      const used = new Set([c.name, ...lad.rivals.map((x) => x.name)]);
      top.name = pickUniqueName(rng, used, '补位魁首');
      top.sectName = rng.pick(sectPool).name;
      top.isNemesis = false;
      top.boast = '「原榜首既已退隐，这第一人的位子便由我来坐！」';
      lad.replacedNote = `（原榜首「${rivalName}」已退出五域风云，现由${top.sectName}「${top.name}」接掌榜首。）`;
    }
    return lad;
  }

  const usedNames = new Set([c.name]);
  const rivals = [];
  for (let rank = 5; rank >= 1; rank--) {
    let name;
    let sectName;
    let isNemesis = false;
    if (rank === 1 && rivalAlive && [1, 2, 3, 6].includes(r)) {
      name = rivalName;
      sectName = '宿敌';
      isNemesis = true;
      usedNames.add(name);
    } else {
      name = pickUniqueName(rng, usedNames, `榜客${rank}`);
      sectName = rng.pick(sectPool).name;
    }
    rivals.push({
      rank,
      name,
      sectName,
      isNemesis,
      style: rng.pick(SIGNATURE_STYLES),
      boast: isNemesis ? '「想登顶此榜？先跨过我这一关再说。」' : rng.pick(BOAST_LINES),
      enemyId: RUNG_ENEMIES[5 - rank] || 'cultivator',
      scaleMult: RUNG_MULT[rank] || 1.0,
      defeated: false,
      bypassed: false,
    });
  }
  rivals.sort((a, b) => a.rank - b.rank);
  s.ladder[r] = {
    realm: r,
    boardName: boardNameForRealm(r),
    playerRank: 6,
    crowned: false,
    defendWins: 0,
    rivals,
  };
  return s.ladder[r];
}

/** 确保当前境界的 3 关「逆伐越阶榜」已生成。 */
export function ensureUpsetBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderUpset = s.ladderUpset || {};
  if (r >= REALMS.length - 1) return { realm: r, maxed: true, stages: [], cleared: false };
  if (s.ladderUpset[r] && Array.isArray(s.ladderUpset[r].stages) && s.ladderUpset[r].stages.length === 3) {
    return s.ladderUpset[r];
  }
  const rng = game.rng;
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
  const nextRealmName = REALMS[r + 1]?.name || '高境';
  const used = new Set([s.char.name]);
  const defs = [
    { tier: 1, label: `新晋${nextRealmName}散修`, enemyId: 'cultivator', scaleMult: 0.68, boast: `「刚破${nextRealmName}也是高你一整个大境，岂容下境小辈挑衅！」` },
    { tier: 2, label: `${nextRealmName}门户执事`, enemyId: 'sword_rogue', scaleMult: 0.82, boast: `「境界鸿沟如天堑，你真以为靠些奇遇就能跨过来？」` },
    { tier: 3, label: `${nextRealmName}成名宿老`, enemyId: 'jindan_elder', scaleMult: 0.96, boast: `「若能以${REALMS[r].name}之身正面胜过老夫，五域从此记你之名！」` },
  ];
  const stages = defs.map((d) => ({
    tier: d.tier,
    name: pickUniqueName(rng, used, `守关${d.tier}`),
    title: d.label,
    sectName: d.tier === 1 ? '散修名宿' : rng.pick(sectPool).name,
    style: rng.pick(SIGNATURE_STYLES),
    boast: d.boast,
    enemyId: d.enemyId,
    targetRealm: r + 1,
    scaleMult: d.scaleMult,
    cleared: false,
  }));
  s.ladderUpset[r] = { realm: r, nextRealmName, stages, crowned: false };
  return s.ladderUpset[r];
}

/** 确保当前境界的 5 人「神兵试剑榜」已生成。 */
export function ensureWeaponBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderWeapon = s.ladderWeapon || {};
  if (s.ladderWeapon[r] && Array.isArray(s.ladderWeapon[r].rivals) && s.ladderWeapon[r].rivals.length === 5) {
    return s.ladderWeapon[r];
  }
  const rng = game.rng;
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
  const used = new Set([s.char.name]);
  const usedWeapons = new Set();
  const rivals = [];
  for (let rank = 5; rank >= 1; rank--) {
    let wpn = rng.pick(SIGNATURE_WEAPONS);
    for (let k = 0; k < 12 && usedWeapons.has(wpn); k++) wpn = rng.pick(SIGNATURE_WEAPONS);
    usedWeapons.add(wpn);
    rivals.push({
      rank,
      name: pickUniqueName(rng, used, `器修${rank}`),
      sectName: rng.pick(sectPool).name,
      weapon: wpn,
      boast: `「我这口「${wpn}」温养数十载，且看你的法宝经不经得住一磕！」`,
      enemyId: RUNG_ENEMIES[5 - rank] || 'sword_rogue',
      scaleMult: (RUNG_MULT[rank] || 1) * 1.02,
      defeated: false,
      bypassed: false,
    });
  }
  rivals.sort((a, b) => a.rank - b.rank);
  s.ladderWeapon[r] = { realm: r, playerRank: 6, crowned: false, rivals };
  return s.ladderWeapon[r];
}

/** 确保当前境界的 5 名「五域通缉黑榜」恶修已生成。 */
export function ensureBountyBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderBounty = s.ladderBounty || {};
  if (s.ladderBounty[r] && Array.isArray(s.ladderBounty[r].targets) && s.ladderBounty[r].targets.length === 5) {
    return s.ladderBounty[r];
  }
  const rng = game.rng;
  const used = new Set([s.char.name]);
  const usedEp = new Set();
  const bountyEnemies = ['rogue', 'blade_rogue', 'crimson_sword', 'blood_elder', 'crimson_sword'];
  const bountyMults = [0.96, 1.04, 1.1, 1.16, 1.24];
  const targets = [];
  for (let i = 0; i < 5; i++) {
    let ep = rng.pick(OUTLAW_EPITHETS);
    for (let k = 0; k < 12 && usedEp.has(ep); k++) ep = rng.pick(OUTLAW_EPITHETS);
    usedEp.add(ep);
    const region = rng.pick(REGIONS);
    targets.push({
      idx: i,
      epithet: ep,
      name: pickUniqueName(rng, used, `凶徒${i + 1}`),
      regionName: region?.name || '南泽',
      crime: OUTLAW_CRIMES[i % OUTLAW_CRIMES.length],
      enemyId: bountyEnemies[i],
      scaleMult: bountyMults[i],
      slain: false,
    });
  }
  s.ladderBounty[r] = { realm: r, targets };
  return s.ladderBounty[r];
}

function boardSwitchChoices(currentBoard) {
  return BOARD_TABS.filter((t) => t.id !== currentBoard).map((t) => ({
    id: `tab_${t.id}`,
    label: `切换 · ${t.name}`,
    hint: t.id === 'bounty'
      ? '高危生死悬赏 · 斩恶修领官府重赏'
      : t.id === 'upset'
        ? '跨大境挑战高一境守关名宿'
        : t.id === 'weapon'
          ? '以本命法宝/佩兵问剑器榜名家'
          : '查看本境五强排位、踢榜或守榜',
    action: 'openTianji',
    params: { board: t.id },
  }));
}

export function buildLadderNode(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const board = s.scene?.board || 'prodigy';
  const cdLeft = Math.max(0, (s.ladderCdUntil || 0) - c.age);
  const defendCdLeft = Math.max(0, (s.ladderDefendCdUntil || 0) - c.age);
  const bountyCdLeft = Math.max(0, (s.bountyCdUntil || 0) - c.age);
  const rumorLines = (s.rumors || []).slice(0, 3).map((rm) => `· ${rm}`);
  const pm = REALMS[r]?.powerMult || 1;
  const choices = [];
  let title = '';
  let body = '';

  if (board === 'prodigy') {
    const lad = ensureLadder(game);
    const rosterLines = lad.rivals.map((rv) => {
      if (lad.playerRank === rv.rank) return `第 ${rv.rank} 名：【你 · ${c.name}】（当前榜位）`;
      if (rv.defeated) return `第 ${rv.rank} 名：${rv.name}（${rv.sectName}）— 已被你击败`;
      if (rv.bypassed) return `第 ${rv.rank} 名：${rv.name}（${rv.sectName}）— 已被你越位甩在身后`;
      return `第 ${rv.rank} 名：${rv.name}（${rv.sectName} · 擅${rv.style}）`;
    });
    const unbeaten = lad.rivals.filter((rv) => !rv.defeated && !rv.bypassed && rv.rank < lad.playerRank);
    // 按由弱到强（rank 5→1）列出来，玩家可任选一位踢榜或越位直挑榜首！
    const ordered = [...unbeaten].sort((a, b) => b.rank - a.rank);
    for (const rv of ordered) {
      const isJump = rv.rank < lad.playerRank - 1;
      const prize = Math.round((160 + (6 - rv.rank) * 90) * Math.pow(pm, 0.5));
      choices.push({
        id: `ladder_ch_${rv.rank}`,
        label: `${isJump ? '越位直挑' : '下战书踢榜'} · 第 ${rv.rank} 名「${rv.name}」`,
        hint: cdLeft > 0
          ? `刚打完一场，还需 ${cdLeft} 月再下战书`
          : `三月 · 同境实打${isJump ? '（一步登天，胜则直接空降高位，下方榜位自动划过）' : ''} · 彩头 ${prize.toLocaleString()} 石`,
        action: 'ladderChallenge',
        params: { board: 'prodigy', rank: rv.rank },
        disabled: cdLeft > 0,
        reason: `还需 ${cdLeft} 月`,
        effect: rv.rank === lad.playerRank - 1 ? 'primary' : '',
      });
    }
    if (lad.playerRank === 1) {
      const defendLeft = Math.max(0, 3 - (lad.defendWins || 0));
      choices.push({
        id: 'ladder_defend',
        label: defendLeft > 0
          ? `应战守榜 · 迎战慕名踢馆天骄（本境余 ${defendLeft} 次有赏）`
          : `你已稳坐「${lad.boardName}」第一人`,
        hint: defendLeft <= 0
          ? (r >= REALMS.length - 1 ? '万古绝巅再无敌手，可切往神兵试剑榜或通缉黑榜' : '本境同辈皆已折服，破入下一大境后开启新榜')
          : defendCdLeft > 0
            ? `刚打退踢馆者，还需 ${defendCdLeft} 月才有新挑战者递帖`
            : '三月 · 迎战强劲踢馆新秀，胜则卫冕拿重赏，败则榜首易主！',
        action: 'ladderDefend',
        disabled: defendLeft <= 0 || defendCdLeft > 0,
        reason: defendLeft <= 0 ? '同辈已折服' : `还需 ${defendCdLeft} 月`,
        effect: defendLeft > 0 && defendCdLeft === 0 ? 'primary' : '',
      });
    }
    const nextTarget = ordered[0] || null;
    const headRankText = lad.playerRank <= 5
      ? `当前榜位：【${lad.boardName} · 第 ${lad.playerRank} 名】${lad.playerRank === 1 ? '（本境魁首）' : ''}`
      : `当前榜位：未入前五（可稳步踢第 5 名，亦可越位直挑榜首！）`;
    const taunt = nextTarget
      ? `\n\n【第 ${nextTarget.rank} 名 · ${nextTarget.name}】${nextTarget.boast}`
      : '\n\n满城茶肆皆传你稳坐本境魁首，不时仍有不知天高地厚的新秀递来战书想踩你上位。';
    const repNote = lad.replacedNote ? `\n${lad.replacedNote}` : '';
    title = `${lad.boardName} · 同境天骄榜`;
    body = `${headRankText}${repNote}\n战力：攻 ${game.playerAtk().toLocaleString()} / 术 ${game.playerSpellAtk().toLocaleString()} / 防 ${game.playerDef().toLocaleString()}\n\n【${lad.boardName}前五】\n${rosterLines.join('\n')}${taunt}\n\n【近期五域风闻】\n${rumorLines.join('\n') || '· 近期风平浪静。'}`;
  } else if (board === 'upset') {
    const up = ensureUpsetBoard(game);
    title = `五域逆伐越阶榜 · ${REALMS[r].name}境`;
    if (up.maxed) {
      body = `你已证得【真仙】果位，立于五域绝巅，世间再无高你一境的守关之人。\n\n可前往「万古真仙谱」迎战踢馆者，或转战「神兵试剑榜」「五域通缉黑榜」。`;
    } else {
      const stageLines = up.stages.map((st) => (
        st.cleared
          ? `第 ${st.tier} 关：${st.name}（${st.title} · ${st.sectName}）— 【已逆伐】`
          : `第 ${st.tier} 关：${st.name}（${st.title} · ${st.sectName} · 擅${st.style}）`
      ));
      for (const st of up.stages) {
        if (st.cleared) continue;
        const prize = Math.round((320 + st.tier * 220) * Math.pow(pm, 0.55));
        choices.push({
          id: `upset_ch_${st.tier}`,
          label: `逆伐第 ${st.tier} 关 · 挑${st.title}「${st.name}」`,
          hint: cdLeft > 0
            ? `刚打完一场，还需 ${cdLeft} 月`
            : `三月 · 对方实打实为【${up.nextRealmName}】境（受境界压制，极难！非致死但败会重伤） · 彩头 ${prize.toLocaleString()} 石`,
          action: 'ladderChallenge',
          params: { board: 'upset', tier: st.tier },
          disabled: cdLeft > 0,
          reason: `还需 ${cdLeft} 月`,
          effect: st.tier === up.stages.find((x) => !x.cleared)?.tier ? 'primary' : '',
        });
      }
      const nextSt = up.stages.find((x) => !x.cleared);
      body = `以【${REALMS[r].name}】之身硬撼【${up.nextRealmName}】守关名宿——绝不缩水，实吃跨大境威压。打通本境三关，即赐一次性绝世称号「${UPSET_TITLES[r] || '逆伐天下'}」！\n\n【本境越阶三关】\n${stageLines.join('\n')}\n\n${nextSt ? `【${nextSt.name}】${nextSt.boast}` : '本境三关已全数逆伐，五域皆惊！'}`;
    }
  } else if (board === 'weapon') {
    const wb = ensureWeaponBoard(game);
    const ready = hasWeaponReady(c);
    const matId = WEAPON_MATS[Math.min(WEAPON_MATS.length - 1, r)];
    const matName = ITEM_BY_ID[matId]?.name || '灵材';
    const rosterLines = wb.rivals.map((rv) => {
      if (wb.playerRank === rv.rank) return `器榜第 ${rv.rank}：【你 · ${c.name}】${ready ? `（持${playerWeaponLabel(c)}）` : '（暂未佩兵）'}`;
      if (rv.defeated) return `器榜第 ${rv.rank}：${rv.name}（持「${rv.weapon}」）— 已折锋认负`;
      if (rv.bypassed) return `器榜第 ${rv.rank}：${rv.name}（持「${rv.weapon}」）— 已被你越位压下`;
      return `器榜第 ${rv.rank}：${rv.name}（${rv.sectName} · 持「${rv.weapon}」）`;
    });
    const unbeaten = wb.rivals.filter((rv) => !rv.defeated && !rv.bypassed && rv.rank < wb.playerRank).sort((a, b) => b.rank - a.rank);
    for (const rv of unbeaten) {
      const isJump = rv.rank < wb.playerRank - 1;
      choices.push({
        id: `weapon_ch_${rv.rank}`,
        label: `${isJump ? '越位问剑' : '递帖试剑'} · 器榜第 ${rv.rank}「${rv.name}」`,
        hint: !ready
          ? '请先在洞府祭炼本命法宝或备妥攻击法器'
          : cdLeft > 0
            ? `还需 ${cdLeft} 月再试剑`
            : `三月 · 胜赠祭炼珍材「${matName}」与灵石${rv.rank === 1 ? `，登顶赐称号「${WEAPON_CROWN_TITLES[r] || '器榜魁首'}」` : ''}`,
        action: 'ladderChallenge',
        params: { board: 'weapon', rank: rv.rank },
        disabled: !ready || cdLeft > 0,
        reason: !ready ? '尚无本命法宝或佩兵' : `还需 ${cdLeft} 月`,
        effect: ready && rv.rank === wb.playerRank - 1 ? 'primary' : '',
      });
    }
    title = `五域兵器谱 · 神兵试剑榜（${REALMS[r].name}境）`;
    body = `当前佩兵：${playerWeaponLabel(c)}\n当前器榜排位：${wb.playerRank <= 5 ? `第 ${wb.playerRank} 名` : '未入前五'}\n\n【本境器榜五强】\n${rosterLines.join('\n')}\n\n${unbeaten.length ? `【器榜第 ${unbeaten[0].rank} · ${unbeaten[0].name}】${unbeaten[0].boast}` : '你已压服本境全部神兵名家，锋芒独绝！'}`;
  } else {
    // board === 'bounty'
    const bb = ensureBountyBoard(game);
    const evilPc = SECT_BY_ID[c.sectId]?.align === '邪';
    const targetLines = bb.targets.map((tg, i) => (
      tg.slain
        ? `${i + 1}. 【已伏诛】${tg.epithet}·${tg.name}（原窜扰${tg.regionName}）`
        : `${i + 1}. 【悬赏】${tg.epithet}·${tg.name}（${tg.regionName} · ${tg.crime}）`
    ));
    const alive = bb.targets.filter((t) => !t.slain);
    for (const tg of alive) {
      const rewardStones = Math.round((280 + tg.idx * 130) * Math.pow(pm, 0.55));
      choices.push({
        id: `bounty_ch_${tg.idx}`,
        label: `揭榜追凶 · 斩「${tg.epithet}·${tg.name}」`,
        hint: bountyCdLeft > 0
          ? `刚清剿一名凶徒，还需 ${bountyCdLeft} 月再揭新榜`
          : `二月 · 【生死斗法·慎入】战败危及性命 · 赏银 ${rewardStones.toLocaleString()} 石 + 高额声望${c.sectId ? ' + 贡献' : ''}`,
        action: 'ladderChallenge',
        params: { board: 'bounty', idx: tg.idx },
        disabled: bountyCdLeft > 0,
        reason: `还需 ${bountyCdLeft} 月`,
        effect: tg === alive[0] ? 'primary' : '',
      });
    }
    title = `五域通缉黑榜 · 生死悬赏（${REALMS[r].name}境）`;
    body = `${evilPc ? '州府悬红满街贴着这帮惹祸精的画像——管他正邪，杀完拿赏钱才叫实在。' : '州府与各大门户联名悬赏的本境凶徒，个个心狠手辣。揭榜即是生死搏杀，非擂台点到为止，量力而行！'}\n\n【本境黑榜五凶】\n${targetLines.join('\n')}\n\n${alive.length ? `尚余 ${alive.length}/5 名凶徒在逃。` : '本境通缉黑榜已清剿一空，州府记你大功！'}`;
  }

  choices.push(...boardSwitchChoices(board));
  choices.push({ id: 'back_city', label: '离开榜单', hint: '回市集坊间', action: 'openCity' });

  return {
    id: 'tianji',
    title,
    text: body,
    choices,
    subhub: true,
  };
}

export function startLadderChallenge(game, params = {}) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const board = params.board || 'prodigy';
  const pm = REALMS[r]?.powerMult || 1;

  // ==================== 1. 同境天骄榜（支持越位直挑） ====================
  if (board === 'prodigy') {
    const rank = Number(params.rank);
    const lad = ensureLadder(game);
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const target = lad.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < lad.playerRank);
    if (!target) return { error: '该榜位已拿下或已越过' };

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const isJump = target.rank < lad.playerRank - 1;
    const prizeStones = Math.round((160 + (6 - target.rank) * 90) * Math.pow(pm, 0.5));
    const prizeRep = 45 + (6 - target.rank) * 20 + r * 12 + (isJump ? 40 : 0);
    const prizeExp = r >= REALMS.length - 1 ? 0 : Math.round(monthlyExp(s) * (1.4 + (6 - target.rank) * 0.2));
    const isCrown = target.rank === 1;
    const firstCrown = isCrown && !lad.crowned;
    const crownTitle = CROWN_TITLES[Math.min(CROWN_TITLES.length - 1, r)];

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: r,
      scaleMult: target.scaleMult,
      isDemon: false,
      nonLethal: true,
      displayName: `${lad.boardName}第${target.rank}·${target.name}`,
      desc: `${target.sectName}出身的同境天骄，擅使${target.style}。${target.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'prodigy' },
      win: {
        text: isCrown
          ? (firstCrown
            ? `最后一击尘埃落定！「${target.name}」踉跄倒退三步，手中兵刃脱手落地。${isJump ? '你竟直接越位挑落榜首，一步登天！' : ''}满场观战修士沉默两息，旋即爆出冲天喝彩——从今日起，【${lad.boardName}】第一人的位置，刻上了「${c.name}」的名字！`
            : `你一鼓作气击退「${target.name}」，当众夺回【${lad.boardName}】第一宝座！满场喝彩雷动，失而复得的榜首更显威严！`)
          : `你硬生生破开「${target.name}」的${target.style}，当众将其逼出青石擂台！${isJump ? '连跨数席越位夺名，满座哗然！' : ''}坊间录事提笔划去旧名，将「${c.name}」写上【${lad.boardName} · 第 ${target.rank} 名】！`,
        ladderWin: { board: 'prodigy', realm: r, rank: target.rank, targetName: target.name, boardName: lad.boardName, isCrown, firstCrown, crownTitle, isJump },
        effects: {
          stones: prizeStones + (firstCrown ? Math.round(prizeStones * 0.8) : 0),
          reputation: prizeRep + (firstCrown ? 100 : 0),
          ...(prizeExp > 0 ? { exp: prizeExp } : {}),
          attrs: firstCrown ? { 道心: 2 } : {},
          ...(firstCrown ? { title: crownTitle } : {}),
          counter: { faceslap_wins: 1 },
        },
        returnTo: 'tianji',
        returnMeta: { board: 'prodigy' },
        fx: 'breakthrough',
        log: isCrown ? `登顶${lad.boardName}第一，力压${target.name}` : `踢榜击败${lad.boardName}第${target.rank}「${target.name}」`,
      },
      lose: {
        text: `「${target.name}」不愧榜上有名，一招${target.style}逼得你退下擂台。对方收招抱拳：「还差点火候，回去再磨练几年再来递战书罢。」你记下这一招的路数，转身离台。`,
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.25)), ...(r < REALMS.length - 1 ? { exp: Math.round(monthlyExp(s) * 0.8) } : {}), injury: 1 },
        returnTo: 'tianji',
        returnMeta: { board: 'prodigy' },
      },
    }, {
      lines: [...lines, `【${isJump ? '越位直挑' : '公开踢榜'}】你向${lad.boardName}第 ${target.rank} 名「${target.name}」递出战书，满城修士闻风围观！`],
    });
  }

  // ==================== 2. 逆伐越阶榜（真高一境守关） ====================
  if (board === 'upset') {
    if (r >= REALMS.length - 1) return { error: '已立于五域绝巅，无更高境界可越' };
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const up = ensureUpsetBoard(game);
    const tier = Number(params.tier);
    const st = up.stages.find((x) => x.tier === tier && !x.cleared);
    if (!st) return { error: '该越阶关卡已打通' };

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const prizeStones = Math.round((320 + st.tier * 220) * Math.pow(pm, 0.55));
    const prizeRep = 90 + st.tier * 45 + r * 18;
    const prizeExp = Math.round(monthlyExp(s) * (2.2 + st.tier * 0.45));
    const willCrown = up.stages.filter((x) => !x.cleared).length === 1;
    const upsetTitle = UPSET_TITLES[Math.min(UPSET_TITLES.length - 1, r)];

    return game.startCombat({
      enemy: st.enemyId,
      matchRealm: st.targetRealm,
      scaleMult: st.scaleMult,
      isDemon: false,
      nonLethal: true,
      displayName: `${st.title}·${st.name}`,
      desc: `${st.sectName}出身的【${up.nextRealmName}】境守关名宿，擅使${st.style}。${st.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'upset' },
      win: {
        text: `难以置信！你硬生生扛住高一大境的真元压制，一招破开「${st.name}」的护体灵光，将其震退五步！满场死寂三息，旋即爆出骇然惊呼——「${c.name}」竟以【${REALMS[r].name}】之身正面逆伐了【${up.nextRealmName}】名宿！${willCrown ? `\n\n本境越阶三关全数打通，五域传颂你为「${upsetTitle}」！` : ''}`,
        ladderWin: { board: 'upset', realm: r, tier: st.tier, targetName: st.name, nextRealmName: up.nextRealmName, isCrown: willCrown, crownTitle: upsetTitle },
        effects: {
          stones: prizeStones + (willCrown ? Math.round(prizeStones * 0.7) : 0),
          reputation: prizeRep + (willCrown ? 140 : 0),
          exp: prizeExp,
          lawExp: 24 + st.tier * 12 + r * 6,
          attrs: willCrown ? { 道心: 3, 根骨: 1 } : {},
          ...(willCrown ? { title: upsetTitle } : {}),
          counter: { faceslap_wins: 1, underdog_slaps: 1 },
        },
        returnTo: 'tianji',
        returnMeta: { board: 'upset' },
        fx: 'breakthrough',
        log: `以${REALMS[r].name}之身逆伐${up.nextRealmName}名宿「${st.name}」`,
      },
      lose: {
        text: `高一大境的真元压制宛如山岳。「${st.name}」一掌震碎你的架势，收手叹道：「敢递越阶战书便已有几分胆气，只可惜境界鸿沟难填，且回去养伤再谋。」`,
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.15)), exp: Math.round(monthlyExp(s) * 1.1), injury: 2 },
        returnTo: 'tianji',
        returnMeta: { board: 'upset' },
      },
    }, {
      lines: [...lines, `【逆伐越阶】你以${REALMS[r].name}修为向${up.nextRealmName}境「${st.name}」递出越阶战书，四座皆惊！`],
    });
  }

  // ==================== 3. 神兵试剑榜（五域兵器谱） ====================
  if (board === 'weapon') {
    if (!hasWeaponReady(c)) return { error: '请先在洞府祭炼本命法宝或备妥攻击法器，再来试剑器榜' };
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const wb = ensureWeaponBoard(game);
    const rank = Number(params.rank);
    const target = wb.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < wb.playerRank);
    if (!target) return { error: '该器榜席位已拿下或已越过' };

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const isJump = target.rank < wb.playerRank - 1;
    const isCrown = target.rank === 1;
    const matId = WEAPON_MATS[Math.min(WEAPON_MATS.length - 1, r)];
    const matName = ITEM_BY_ID[matId]?.name || '灵材';
    const prizeStones = Math.round((150 + (6 - target.rank) * 80) * Math.pow(pm, 0.5));
    const prizeRep = 40 + (6 - target.rank) * 18 + r * 12;
    const crownTitle = WEAPON_CROWN_TITLES[Math.min(WEAPON_CROWN_TITLES.length - 1, r)];

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: r,
      scaleMult: target.scaleMult,
      isDemon: false,
      nonLethal: true,
      displayName: `器榜第${target.rank}·${target.name}`,
      desc: `${target.sectName}器修名家，手执「${target.weapon}」。${target.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'weapon' },
      win: {
        text: `锵然金铁交鸣震彻擂台！你的${playerWeaponLabel(c)}硬生生压弯了「${target.name}」的「${target.weapon}」，对方虎口震裂，抱拳叹服：「好锋芒，这器榜第 ${target.rank} 的位置归阁下了！」临别还依约奉上一块祭炼珍材「${matName}」。`,
        ladderWin: { board: 'weapon', realm: r, rank: target.rank, targetName: target.name, weapon: target.weapon, isCrown, crownTitle, isJump },
        effects: {
          stones: prizeStones,
          items: [matId],
          reputation: prizeRep + (isCrown ? 90 : 0),
          lawExp: 18 + (6 - target.rank) * 5,
          lawId: 'sword',
          ...(isCrown ? { title: crownTitle } : {}),
          counter: { faceslap_wins: 1 },
        },
        returnTo: 'tianji',
        returnMeta: { board: 'weapon' },
        fx: 'breakthrough',
        log: isCrown ? `问剑登顶${REALMS[r].name}器榜第一，压服「${target.weapon}」` : `器榜试剑击败第${target.rank}「${target.name}」`,
      },
      lose: {
        text: `「${target.weapon}」势大力沉，震得你掌心发麻。你见锋芒稍逊一筹，收兵退下擂台——回去再把本命法宝祭炼几分，来日再战。`,
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.28)), lawExp: 10, lawId: 'sword', injury: 1 },
        returnTo: 'tianji',
        returnMeta: { board: 'weapon' },
      },
    }, {
      lines: [...lines, `【问剑器榜】你携${playerWeaponLabel(c)}挑战器榜第 ${target.rank}「${target.name}」（持「${target.weapon}」）！`],
    });
  }

  // ==================== 4. 五域通缉黑榜（真生死悬赏！） ====================
  if (board === 'bounty') {
    if ((s.bountyCdUntil || 0) > c.age) return { error: `刚清剿一名恶修，还需 ${s.bountyCdUntil - c.age} 月再揭新榜` };
    const bb = ensureBountyBoard(game);
    const idx = Number(params.idx);
    const tg = bb.targets.find((t) => t.idx === idx && !t.slain);
    if (!tg) return { error: '该通缉要犯已伏诛' };

    const lines = advanceMonths(s, 2, game.rng);
    s.bountyCdUntil = c.age + 3;
    const evilPc = SECT_BY_ID[c.sectId]?.align === '邪';
    const rewardStones = Math.round((280 + tg.idx * 130) * Math.pow(pm, 0.55));
    const rewardRep = 55 + tg.idx * 18 + r * 12;
    const rewardContrib = c.sectId ? 120 + tg.idx * 45 + r * 35 : 0;
    const bonusItem = tg.idx >= 3 ? 'pozhang_dan' : (tg.idx >= 1 ? 'dahuan_dan' : 'juling_dan');

    return game.startCombat({
      enemy: tg.enemyId,
      matchRealm: r,
      scaleMult: tg.scaleMult,
      isDemon: true,
      // 注意：通缉黑榜为真生死斗法（不设 nonLethal 与 lose 保命，败则危及性命！）
      displayName: `黑榜凶徒·${tg.epithet}${tg.name}`,
      desc: `窜扰${tg.regionName}的通缉恶修（${tg.crime}），见你揭榜而来，二话不说便下死手！`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'bounty' },
      win: {
        text: evilPc
          ? `生死搏杀尘埃落定，「${tg.epithet}·${tg.name}」伏诛倒地！你顺手搜光对方家当，拎着腰牌去州府换了赏银——管他什么正邪规矩，黑吃黑领官府的钱照样痛快！`
          : `一番恶战，作恶多端的「${tg.epithet}·${tg.name}」终被你当场格杀！你持信物赴州府销榜领赏，满街百姓拍手称快，官府与门户皆记你一笔实打实的功绩。`,
        ladderWin: { board: 'bounty', realm: r, idx: tg.idx, targetName: `${tg.epithet}·${tg.name}` },
        effects: {
          stones: rewardStones,
          reputation: rewardRep,
          ...(rewardContrib > 0 ? { contribution: rewardContrib } : {}),
          items: [bonusItem],
          karma: evilPc ? 0 : 12,
        },
        returnTo: 'tianji',
        returnMeta: { board: 'bounty' },
        fx: 'breakthrough',
        log: `揭黑榜斩杀通缉凶徒「${tg.epithet}·${tg.name}」`,
      },
    }, {
      lines: [...lines, `【生死悬赏】你在${tg.regionName}荒道截住黑榜恶修「${tg.epithet}·${tg.name}」——此战不留活口！`],
    });
  }

  return { error: '未知榜单类型' };
}

/** 登顶天骄榜后「应战守榜」：每 36 月迎战慕名踢馆者（每境领赏封顶 3 次；战败则榜首易主）。 */
export function startLadderDefend(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const lad = ensureLadder(game);
  if (lad.playerRank !== 1) return { error: '尚未登顶本境第一，无需守榜' };
  if ((lad.defendWins || 0) >= 3) return { error: '本境同辈皆已折服，无人再敢踢馆' };
  if ((s.ladderDefendCdUntil || 0) > c.age) return { error: `刚打退踢馆者，还需 ${s.ladderDefendCdUntil - c.age} 月` };

  const rng = game.rng;
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
  const used = new Set([c.name, ...lad.rivals.map((x) => x.name)]);
  const challenger = {
    name: pickUniqueName(rng, used, '踢馆新秀'),
    sectName: rng.pick(sectPool).name,
    style: rng.pick(SIGNATURE_STYLES),
  };

  const lines = advanceMonths(s, 3, rng);
  s.ladderDefendCdUntil = c.age + 36;
  const pm = REALMS[r]?.powerMult || 1;
  const prizeStones = Math.round((340 + (lad.defendWins || 0) * 120) * Math.pow(pm, 0.5));
  const prizeRep = 85 + r * 16;

  return game.startCombat({
    enemy: 'jindan_elder',
    matchRealm: r,
    scaleMult: 1.18 + (lad.defendWins || 0) * 0.05,
    isDemon: false,
    nonLethal: true,
    displayName: `踢馆天骄·${challenger.name}`,
    desc: `${challenger.sectName}新崛起的同境天骄，专程携战帖上门挑战你的「${lad.boardName}」第一宝座，擅使${challenger.style}。`,
    returnToOnFlee: 'tianji',
    returnMetaOnFlee: { board: 'prodigy' },
    onFleeLoseDefend: { realm: r, challenger },
    win: {
      text: `你稳立擂台中央，硬接「${challenger.name}」的杀招后反手一击将其震出圈外！满城观战者齐声喝彩——你第 ${(lad.defendWins || 0) + 1} 次卫冕成功，「${lad.boardName}」第一人之威愈发无可撼动！`,
      ladderWin: { board: 'defend', realm: r, targetName: challenger.name, boardName: lad.boardName },
      effects: {
        stones: prizeStones,
        reputation: prizeRep,
        ...(r < REALMS.length - 1 ? { exp: Math.round(monthlyExp(s) * 1.8) } : {}),
        counter: { faceslap_wins: 1 },
      },
      returnTo: 'tianji',
      returnMeta: { board: 'prodigy' },
      fx: 'breakthrough',
      log: `卫冕${lad.boardName}第一，打退踢馆天骄「${challenger.name}」`,
    },
    lose: {
      text: `长江后浪推前浪！「${challenger.name}」一招${challenger.style}势如破竹，竟硬生生将你逼下榜首宝座！坊间录事改写头名，你退至第二——待养精蓄锐，大可亲手夺回来！`,
      ladderLoseDefend: { realm: r, challenger },
      effects: { hp: Math.max(10, Math.round(c.maxHp * 0.25)), injury: 1 },
      returnTo: 'tianji',
      returnMeta: { board: 'prodigy' },
    },
  }, {
    lines: [...lines, `【卫冕守榜】${challenger.sectName}天骄「${challenger.name}」登门递帖，欲夺你「${lad.boardName}」榜首之位！`],
  });
}
