/**
 * 五域风云榜 / 潜龙踢榜系统（v8.5）：
 * 为每个大境界生成 5 位有血有肉的同境天骄（若宿敌健在，在对应境界高悬榜首俯视你）。
 * 玩家可下战书当众踢榜，真刀真枪走 powerCurve 同境斗法：
 * - 胜则当场挤掉对方排名、收彩头与五域热议风闻；
 * - 登顶本境榜首获一次性「本境魁首」称号与重赏；
 * - 严格 6 个月挑战冷却 + 每境每榜位仅可通关一次，彻底防刷。
 */
import { REALMS } from '../data/realms.js';
import { SECTS } from '../data/sects.js';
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

const SIGNATURE_STYLES = [
  '惊雷快剑', '赤阳重拳', '玄冰符剑', '百影身法', '裂石霸刀',
  '星斗困阵', '碧玉指劲', '焚火掌印', '幽影寒枪', '紫霄剑气',
];

const BOAST_LINES = [
  '「同境之内，能接我十招者屈指可数。」',
  '「榜单前五的位置，不是随便哪个散修都能碰瓷的。」',
  '「想踩着我的名字扬名？先问过我手中兵刃答不答应。」',
  '「听说近来有匹黑马？正好拿你当我的磨刀石。」',
  '「五域同辈，除了榜首那位，其余皆土鸡瓦狗。」',
];

const RUNG_MULT = { 5: 0.92, 4: 0.98, 3: 1.04, 2: 1.1, 1: 1.18 };
const RUNG_ENEMIES = ['cultivator', 'blade_rogue', 'sword_rogue', 'crimson_sword', 'jindan_elder'];

export function boardNameForRealm(realm = 0) {
  return BOARD_NAMES[Math.max(0, Math.min(BOARD_NAMES.length - 1, realm | 0))];
}

/** 确保当前境界的 5 人风云榜已生成。 */
export function ensureLadder(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  s.ladder = s.ladder || {};
  if (s.ladder[r] && Array.isArray(s.ladder[r].rivals) && s.ladder[r].rivals.length === 5) {
    return s.ladder[r];
  }
  const rng = game.rng;
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
  const usedNames = new Set([c.name]);
  const rivalName = s.flags?.['宿敌名'] || null;
  const rivalAlive = Boolean(rivalName && !s.flags?.['宿敌_了']);

  const rivals = [];
  for (let rank = 5; rank >= 1; rank--) {
    let name;
    let sectName;
    let isNemesis = false;
    if (rank === 1 && rivalAlive && [1, 2, 3, 6].includes(r)) {
      name = rivalName;
      sectName = '宿敌';
      isNemesis = true;
    } else {
      for (let k = 0; k < 16; k++) {
        const cand = rng.pick(PROVOKER_SURNAMES) + rng.pick(PROVOKER_GIVENS);
        if (!usedNames.has(cand)) { name = cand; break; }
      }
      name = name || `榜客${rank}`;
      sectName = rng.pick(sectPool).name;
    }
    usedNames.add(name);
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
    });
  }
  // rivals 按 rank 1..5 排好便于展示
  rivals.sort((a, b) => a.rank - b.rank);
  s.ladder[r] = { realm: r, boardName: boardNameForRealm(r), playerRank: 6, crowned: false, rivals };
  return s.ladder[r];
}

export function buildLadderNode(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const lad = ensureLadder(game);
  const cdLeft = Math.max(0, (s.ladderCdUntil || 0) - c.age);
  const nextRank = lad.playerRank > 1 ? lad.playerRank - 1 : null;
  const target = nextRank ? lad.rivals.find((x) => x.rank === nextRank) : null;

  const rosterLines = lad.rivals.map((rv) => {
    const mine = lad.playerRank === rv.rank;
    if (mine) return `第 ${rv.rank} 名：【你 · ${c.name}】（本境排位）`;
    if (rv.defeated) return `第 ${rv.rank} 名：${rv.name}（${rv.sectName}）— 已被你击败挤下`;
    return `第 ${rv.rank} 名：${rv.name}（${rv.sectName} · 擅${rv.style}）${rv.rank === nextRank ? '  ◀ 下一战' : ''}`;
  });

  const rumorLines = (s.rumors || []).slice(0, 4).map((rm) => `· ${rm}`);
  const choices = [];
  if (target) {
    const pm = REALMS[r]?.powerMult || 1;
    const prize = Math.round((160 + (6 - target.rank) * 90) * Math.pow(pm, 0.5));
    choices.push({
      id: 'ladder_challenge',
      label: `下战书踢榜 · 挑战第 ${target.rank} 名「${target.name}」`,
      hint: cdLeft > 0
        ? `刚打完一场，还需 ${cdLeft} 月再下战书`
        : `三月 · 胜则跻身第 ${target.rank} 名，赢彩头 ${prize.toLocaleString()} 灵石与大额声望`,
      action: 'ladderChallenge',
      params: { rank: target.rank },
      disabled: cdLeft > 0,
      reason: `还需 ${cdLeft} 月`,
      effect: 'primary',
    });
  } else {
    choices.push({
      id: 'ladder_crowned',
      label: `你已是「${lad.boardName}」第一人`,
      hint: '本境再无敌手，破入下一大境后将开启新榜',
      action: 'openTianji',
      disabled: true,
      reason: '已登榜首',
    });
  }
  choices.push(
    { id: 'tianji_bounty', label: '接官府悬赏', hint: '两月 · 追捕当地通缉要犯，得灵石与声望', action: 'regionHunt' },
    { id: 'back_city', label: '离开', hint: '回市集坊间', action: 'openCity' },
  );

  const headRankText = lad.playerRank <= 5
    ? `当前榜位：【${lad.boardName} · 第 ${lad.playerRank} 名】${lad.playerRank === 1 ? '（魁首）' : ''}`
    : `当前榜位：未入前五（先挑战第 5 名即可登榜）`;
  const targetTaunt = target ? `\n\n【第 ${target.rank} 名 · ${target.name}】${target.boast}` : '\n\n满城茶肆皆传你稳坐本境魁首，同辈无一人敢再递战书。';

  return {
    id: 'tianji',
    title: `${lad.boardName} · 五域风云录`,
    text: `${headRankText}\n战力：攻 ${game.playerAtk().toLocaleString()} / 术 ${game.playerSpellAtk().toLocaleString()} / 防 ${game.playerDef().toLocaleString()}\n\n【${lad.boardName}前五】\n${rosterLines.join('\n')}${targetTaunt}\n\n【近期五域风闻】\n${rumorLines.join('\n') || '· 近期风平浪静。'}`,
    choices,
    subhub: true,
  };
}

export function startLadderChallenge(game, rank) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const lad = ensureLadder(game);
  if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
  const target = lad.rivals.find((x) => x.rank === rank && !x.defeated);
  if (!target) return { error: '该榜位已拿下' };

  const lines = advanceMonths(s, 3, game.rng);
  s.ladderCdUntil = c.age + 6;
  const pm = REALMS[r]?.powerMult || 1;
  const prizeStones = Math.round((160 + (6 - target.rank) * 90) * Math.pow(pm, 0.5));
  const prizeRep = 45 + (6 - target.rank) * 20 + r * 12;
  const prizeExp = Math.round(monthlyExp(s) * (1.4 + (6 - target.rank) * 0.2));
  const isCrown = target.rank === 1;
  const crownTitle = CROWN_TITLES[Math.min(CROWN_TITLES.length - 1, r)];

  return game.startCombat({
    enemy: target.enemyId,
    matchRealm: r,
    scaleMult: target.scaleMult,
    displayName: `${lad.boardName}第${target.rank}·${target.name}`,
    desc: `${target.sectName}出身的同境天骄，擅使${target.style}。${target.boast}`,
    win: {
      text: isCrown
        ? `最后一击尘埃落定！「${target.name}」踉跄倒退三步，手中兵刃脱手落地。满场观战修士沉默两息，旋即爆出冲天喝彩——从今日起，【${lad.boardName}】第一人的位置，刻上了「${c.name}」的名字！`
        : `你硬生生破开「${target.name}」的${target.style}，当众将其逼出青石擂台！观战茶客哗然四起，坊间录事提笔划去旧名，将「${c.name}」高高写上【${lad.boardName} · 第 ${target.rank} 名】！`,
      arenaWin: true,
      ladderWin: { realm: r, rank: target.rank, targetName: target.name, boardName: lad.boardName, isCrown, crownTitle },
      effects: {
        stones: prizeStones + (isCrown ? Math.round(prizeStones * 0.8) : 0),
        reputation: prizeRep + (isCrown ? 100 : 0),
        exp: prizeExp,
        attrs: isCrown ? { 道心: 2 } : {},
        ...(isCrown ? { title: crownTitle } : {}),
        counter: { faceslap_wins: 1 },
      },
      returnTo: 'tianji',
      fx: 'breakthrough',
      log: isCrown ? `登顶${lad.boardName}第一，力压${target.name}` : `踢榜击败${lad.boardName}第${target.rank}「${target.name}」`,
    },
    lose: {
      text: `「${target.name}」不愧榜上有名，一招${target.style}逼得你退下擂台。对方收招抱拳：「还差点火候，回去再磨练几年再来递战书罢。」你记下这一招的路数，转身离台。`,
      effects: { hp: Math.max(10, Math.round(c.maxHp * 0.25)), exp: Math.round(monthlyExp(s) * 0.8), injury: 1 },
      returnTo: 'tianji',
    },
  }, {
    lines: [...lines, `【公开踢榜】你向${lad.boardName}第 ${target.rank} 名「${target.name}」递出战书，满城修士闻风围观！`],
  });
}
