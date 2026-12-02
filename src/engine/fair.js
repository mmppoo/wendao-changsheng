/**
 * 坊间盛会（v8.2）：赌石鉴宝、丹器斗法、五域天骄茶会三大公开打脸专场。
 *
 * 设计纪律：
 * - 每项盛会严格 12 个月冷却（state.fairCooldowns），杜绝刷钱刷属性。
 * - 属性涨幅共用 faceSlap.js 的每大境总额度（FS_ATTR_BUDGET = 8）。
 * - 真实读角色构筑：赌石看神识/气运/鉴宝流/天机镜/器灵；丹器看真实炼丹数/法宝阶数/火灵根/青崖宗/炉坊/小绿瓶；
 *   天骄茶会看战力/法则/道基结丹品质/儒道文气/敛息反差（末席惊艳全场）。
 * - 严守宁朝五域专名，不含任何旧世界禁用词。
 */
import { clamp } from './rng.js';
import { REALMS, realmLabel, LAW_STAGES } from '../data/realms.js';
import { REGION_BY_ID } from '../data/regions.js';
import { ITEM_BY_ID } from '../data/items.js';
import { PROVOKER_SURNAMES, PROVOKER_GIVENS } from '../data/faceSlapScenarios.js';
import {
  advanceMonths, addItem, gainExp, gainLawExp, monthlyExp, perceivedRealmLabel, perceivedRealmNum, maxLawLevel,
  isGoldenFingerActive,
} from './state.js';
import { bumpFaceSlapAttr, foundationScore } from './faceSlap.js';

function fairCost(char, base) {
  const pm = REALMS[char.realm]?.powerMult || 1;
  return Math.round(base * Math.pow(pm, 0.45));
}

function cooldownLeftMonths(state, kind) {
  const until = state.fairCooldowns?.[kind] || 0;
  return Math.max(0, until - (state.char?.age || 0));
}

export function buildFairHubNode(game) {
  const s = game.state;
  const c = s.char;
  const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
  const stoneCost = fairCost(c, 180);
  const craftCost = fairCost(c, 120);
  const salonCost = fairCost(c, 100);

  const cdStone = cooldownLeftMonths(s, 'stone');
  const cdCraft = cooldownLeftMonths(s, 'craft');
  const cdSalon = cooldownLeftMonths(s, 'salon');

  const mirrorSense = isGoldenFingerActive(s, 'gf_karma_mirror') || Boolean(s.flags?.['金手指_因果融魂']);
  const isAppraiser = c.originId === 'merchant' || c.originId === 'artifact_spirit' || mirrorSense || c.originId === 'outsider';
  const isHide = (c.auraStance || 'normal') === 'hide' && (c.realm > 0 || (c.layer || 0) > 0);

  const choices = [
    {
      id: 'fair_stone_steady',
      label: `赌石 · 挑石纹好的（入场 ${stoneCost.toLocaleString()} 灵石）`,
      hint: cdStone > 0
        ? `今年已开过石，还需 ${cdStone} 月`
        : `把握较大，看神识和气运${isAppraiser ? '，你的出身或机缘很占便宜' : ''}`,
      action: 'fairPlay',
      params: { kind: 'stone', mode: 'steady', cost: stoneCost },
      disabled: cdStone > 0 || c.stones < stoneCost,
      reason: cdStone > 0 ? `还需 ${cdStone} 月` : `需 ${stoneCost.toLocaleString()} 灵石`,
    },
    {
      id: 'fair_stone_gamble',
      label: `赌石 · 赌角落里的废料石（入场 ${stoneCost.toLocaleString()} 灵石）`,
      hint: cdStone > 0
        ? `今年已开过石，还需 ${cdStone} 月`
        : `把握小，赢了得两倍多灵石和一件稀有宝物${isAppraiser ? '；你的出身或机缘很占便宜' : ''}`,
      action: 'fairPlay',
      params: { kind: 'stone', mode: 'gamble', cost: stoneCost },
      disabled: cdStone > 0 || c.stones < stoneCost,
      reason: cdStone > 0 ? `还需 ${cdStone} 月` : `需 ${stoneCost.toLocaleString()} 灵石`,
      effect: isAppraiser && cdStone === 0 && c.stones >= stoneCost ? 'primary' : '',
    },
    {
      id: 'fair_craft',
      label: `斗丹斗器 · 当众比炼丹炼器（押金 ${craftCost.toLocaleString()} 灵石）`,
      hint: cdCraft > 0
        ? `今年已登过台，还需 ${cdCraft} 月`
        : `看你炼过多少炉丹（${s.counters.alchemy || 0} 炉）和法宝阶数（${c.artifactLevel || 0} 阶）`,
      action: 'fairPlay',
      params: { kind: 'craft', cost: craftCost },
      disabled: cdCraft > 0 || c.stones < craftCost,
      reason: cdCraft > 0 ? `还需 ${cdCraft} 月` : `需 ${craftCost.toLocaleString()} 灵石`,
    },
    {
      id: 'fair_salon_duel',
      label: `天骄茶会 · ${isHide ? '坐末席装弱，再一鸣惊人' : '和各地年轻高手比试'}（帖资 ${salonCost.toLocaleString()} 灵石）`,
      hint: cdSalon > 0
        ? `今年已赴过会，还需 ${cdSalon} 月`
        : isHide
          ? `你藏着修为（别人看你是${perceivedRealmLabel(c)}），${perceivedRealmNum(c) >= 4 ? "会被排在次席" : "会被排在末席"}`
          : `看你的根基（${foundationScore(s)}）和法则感悟（${LAW_STAGES[maxLawLevel(c)]}）`,
      action: 'fairPlay',
      params: { kind: 'salon', mode: isHide ? 'underdog' : 'prestige', cost: salonCost },
      disabled: cdSalon > 0 || c.stones < salonCost,
      reason: cdSalon > 0 ? `还需 ${cdSalon} 月` : `需 ${salonCost.toLocaleString()} 灵石`,
      effect: isHide && cdSalon === 0 && c.stones >= salonCost ? 'primary' : '',
    },
    { id: 'back_city', label: '离开盛会', hint: '回市集坊间', action: 'openCity' },
  ];

  return {
    id: 'fairHub',
    title: `${region.name} · 坊间盛会`,
    text: `街口悬着红绸，原石坊、丹器斗法台与茶楼雅集正人声鼎沸。各路世家子弟、外门修士聚在一处分高下，每项盛会一年只开一回。\n\n战绩：赌石 ${s.counters.fair_stone_wins || 0} 胜 · 丹器 ${s.counters.fair_craft_wins || 0} 胜 · 茶会 ${s.counters.fair_salon_wins || 0} 胜`,
    choices,
    subhub: true,
  };
}

export function resolveFairPlay(game, params = {}) {
  const s = game.state;
  const c = s.char;
  const rng = game.rng;
  const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
  const { kind = 'stone', mode = 'steady', cost = 100 } = params;

  if (cooldownLeftMonths(s, kind) > 0) return { error: '此项盛会今年已参与过' };
  if (c.stones < cost) return { error: `灵石不足（需 ${cost.toLocaleString()}）` };

  c.stones -= cost;
  s.stats.goldSpent = (s.stats.goldSpent || 0) + cost;
  const lines = advanceMonths(s, 1, rng);
  s.fairCooldowns = s.fairCooldowns || {};
  s.fairCooldowns[kind] = c.age + 12;
  const rival = rng.pick(PROVOKER_SURNAMES) + rng.pick(PROVOKER_GIVENS);
  const FAIR_EXCLUDE_PINNACLE = new Set(['tiandao_lotus', 'dujie_shengdan', 'dao_fruit']);
  const rawRare = region.veinYield?.items?.length ? region.veinYield.items : (region.exploreRewards || ['lingcao']);
  const filteredRare = rawRare.filter((id) => !FAIR_EXCLUDE_PINNACLE.has(id));
  const rarePool = filteredRare.length ? filteredRare : ['faze_canpian', 'pozhang_dan'];
  const commonPool = region.exploreRewards?.length ? region.exploreRewards.filter((id) => !FAIR_EXCLUDE_PINNACLE.has(id)) : ['lingcao', 'yinqi_dan'];
  if (!commonPool.length) commonPool.push('faze_canpian');

  // ==================== 一、赌石鉴宝 ====================
  if (kind === 'stone') {
    const mirrorActive = isGoldenFingerActive(s, 'gf_karma_mirror');
    const mirrorSoul = !mirrorActive && Boolean(s.flags?.['金手指_因果融魂']);
    const mirror = mirrorActive || mirrorSoul;
    const merchant = c.originId === 'merchant';
    const spirit = c.originId === 'artifact_spirit';
    const outsider = c.originId === 'outsider';
    const specialBonus = (mirror ? 0.24 : 0) + (merchant ? 0.16 : 0) + (spirit ? 0.14 : 0) + (outsider ? 0.1 : 0);
    const statBonus = (c.attrs.神识 || 10) * 0.007 + (c.attrs.气运 || 5) * 0.006;

    if (mode === 'gamble') {
      const p = clamp(0.24 + statBonus + specialBonus, 0.2, 0.88);
      if (rng.chance(p)) {
        const jackpot = rng.pick(rarePool);
        const prizeStones = Math.round(cost * 2.6);
        c.stones += prizeStones;
        addItem(s, jackpot, 1);
        c.reputation += 35 + c.realm * 8;
        s.counters.fair_stone_wins = (s.counters.fair_stone_wins || 0) + 1;
        s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
        bumpFaceSlapAttr(game, '神识', 1);
        const clueText = mirrorActive
          ? '袖中天机因果镜忽地发烫，引着你的目光落到废料堆底一块布满裂纹的灰石上。'
          : mirrorSoul
            ? '融入真灵的因果直觉微微一动，你一眼便锁定了废料堆底一块布满裂纹的灰石。'
            : merchant
            ? '三代商行练出的眼力没骗你，你一眼瞧出石皮下暗藏灵脉，伸手点了那块无人问津的边角废料。'
            : spirit
              ? '你指尖拂过废料堆，识海深处忽地传来一声清脆器鸣。'
              : '在一片哄笑声里，你弯腰抱起角落那块灰扑扑的废料原石。';
        const itemName = ITEM_BY_ID[jackpot]?.name || jackpot;
        lines.push(`【一刀定输赢】切出稀世奇珍「${itemName}」×1，赢下对赌灵石 +${prizeStones.toLocaleString()}，声望 +${35 + c.realm * 8}。`);
        game.pushRumor(`【坊间奇闻】「${c.name}」在${region.name}赌石坊专拣废料原石，一刀切出「${itemName}」，把对赌的${rival}气得当场失态。`);
        s.scene.result = {
          text: `${clueText}\n\n${perceivedRealmNum(c) >= 4 ? `一旁的世家阔少${rival}认得你这身修为，不敢明着笑，只凑到同伴耳边嘀咕：「花${cost}灵石抱块垫脚石，高人也有走眼的时候。」` : `一旁的世家阔少${rival}笑得前仰后合：「花${cost}灵石抱块垫脚石，还敢跟我加赌？切不出灵光，你把石渣咽下去。」`}\n\n解石刀落下第三寸，一道清亮宝光冲出石缝，整块「${itemName}」完整现形。棚下静了两息，旋即哗声四起。${rival}脸色铁青，拍出赌资便低头挤出了人群。`,
          lines,
          fx: 'breakthrough',
          returnTo: 'fairHub',
        };
      } else {
        lines.push(`废料原石切开只见半块碎玄铁，损失入场灵石 ${cost.toLocaleString()}。`);
        s.scene.result = {
          text: `解石刀一路切到底，那块灰石里只夹了星点灵渣。${rival}收走彩头，撇嘴笑了几声扬长而去。你掂了掂碎石皮，记下这回走眼的教训。`,
          lines,
          returnTo: 'fairHub',
        };
      }
    } else {
      const p = clamp(0.45 + statBonus + specialBonus * 0.8, 0.35, 0.92);
      if (rng.chance(p)) {
        const item = rng.pick(commonPool);
        const prizeStones = Math.round(cost * 1.55);
        c.stones += prizeStones;
        addItem(s, item, 1);
        c.reputation += 20 + c.realm * 5;
        s.counters.fair_stone_wins = (s.counters.fair_stone_wins || 0) + 1;
        const itemName = ITEM_BY_ID[item]?.name || item;
        lines.push(`【稳中取胜】切出「${itemName}」×1，连本带利收回灵石 +${prizeStones.toLocaleString()}，声望 +${20 + c.realm * 5}。`);
        s.scene.result = {
          text: `你放出神识细细探过石皮脉络，绕开几块虚有其表的浮料，择出一块灵气内敛的青皮原石。解石刀落，清光漫开，「${itemName}」成色十足。先前嗤笑你挑三拣四的${rival}偏偏切出块空心石，攥着碎石一言不发。`,
          lines,
          fx: 'alchemy',
          returnTo: 'fairHub',
        };
      } else {
        const back = Math.round(cost * 0.45);
        c.stones += back;
        lines.push(`原石成色平平，折价回血 ${back.toLocaleString()} 灵石。`);
        s.scene.result = {
          text: `石皮剥开后灵气散了大半，只够折回近半本钱。你在原石坊外站了片刻，回想着方才石纹上的错判。`,
          lines,
          returnTo: 'fairHub',
        };
      }
    }
    game.afterAction();
    game.emit();
    return;
  }

  // ==================== 二、丹器斗法台 ====================
  if (kind === 'craft') {
    const alchemySkill = Math.min(30, (s.counters.alchemy || 0) * 4) + (c.laws?.pill || 0) * 10;
    const forgeSkill = Math.min(30, (c.artifactLevel || 0) * 5);
    const sectBoost = (c.sectId === 'danxia' || c.sectId === 'jiguan' || c.sectId === 'lingyun_dan') ? 16 : 0;
    const rootBoost = c.rootId === 'huo' ? 14 : 0;
    const gfBoost = isGoldenFingerActive(s, 'gf_bottle') ? 18 : c.originId === 'artifact_spirit' ? 16 : 0;
    const mastery = Math.max(alchemySkill, forgeSkill) + sectBoost + rootBoost + gfBoost + (c.attrs.悟性 || 10) * 0.6;
    // 境界高出这些丹坊少主一大截，输面要小（元婴起每境 +5%）
    const p = (c.realm || 0) >= 6 ? 1 : clamp(0.18 + mastery * 0.011 + 0.05 * Math.max(0, (c.realm || 0) - 3), 0.15, 0.94);

    if (rng.chance(p)) {
      const rewardItem = rng.pick(rarePool);
      const prizeStones = Math.round(cost * 2.1);
      c.stones += prizeStones;
      addItem(s, rewardItem, 1);
      c.reputation += 32 + c.realm * 8;
      s.counters.fair_craft_wins = (s.counters.fair_craft_wins || 0) + 1;
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      const lawLines = gainLawExp(s, 18 + c.realm * 5, 'pill');
      const itemName = ITEM_BY_ID[rewardItem]?.name || rewardItem;
      lines.push(`【技压群雄】胜出丹器斗法台，赢彩头灵石 +${prizeStones.toLocaleString()}、「${itemName}」×1，声望 +${32 + c.realm * 8}。`, ...lawLines);
      game.pushRumor(`【丹器风闻】「${c.name}」在${region.name}丹器斗法台一手控火成丹压倒四座，令自诩高手的${rival}当场服输。`);
      s.scene.result = {
        text: `${perceivedRealmNum(c) >= 4 ? `台上丹坊少主${rival}正炫耀控火手法，见你登台，脸色一变，硬着头皮拱手：「前辈也来凑这个热闹？晚辈献丑了。」` : `台上丹坊少主${rival}正炫耀控火手法，见你登台便嗤笑：「哪来的野路子，别在台上炸炉丢人现眼。」`}\n\n你未搭腔，抬手引火入炉，火候稳得纹丝不乱。半柱香后炉盖掀开，丹香漫过半条长街，成色硬生生压过对方一筹。几名白须评委起身赞叹，${rival}盯着自己炉底那几枚焦边废丹，黑着脸拂袖下台。`,
        lines,
        fx: 'breakthrough',
        returnTo: 'fairHub',
      };
    } else {
      const lawLines = gainLawExp(s, 10 + c.realm * 3, 'pill');
      lines.push(`火候差了一线，惜败于台上老手。平日还需多开炉炼丹、祭炼法宝或参悟丹道。`, ...lawLines);
      s.scene.result = {
        text: `你尽力稳住炉火，终究因平日磨砺不足，成色逊了浸淫多年的${rival}半筹。对方收起彩头下台，你记下他方才提火收丹的手法，留待回洞府再琢磨。`,
        lines,
        returnTo: 'fairHub',
      };
    }
    game.afterAction();
    game.emit();
    return;
  }

  // ==================== 三、五域天骄茶会 ====================
  const fScore = foundationScore(s);
  const lawLv = maxLawLevel(c);
  const scholarBoost = c.originId === 'scholar' ? 14 : c.originId === 'royal' ? 10 : 0;
  const totalScore = fScore + lawLv * 8 + scholarBoost + (c.attrs.悟性 || 10) * 0.4;
  const p = (c.realm || 0) >= 6 ? 1 : clamp(0.24 + totalScore * 0.008 + 0.05 * Math.max(0, (c.realm || 0) - 3), 0.2, 0.94);

  if (rng.chance(p)) {
    const prizeStones = Math.round(cost * 2.2);
    const expGain = gainExp(s, Math.round(monthlyExp(s) * 1.4));
    c.stones += prizeStones;
    c.reputation += 40 + c.realm * 10;
    s.counters.fair_salon_wins = (s.counters.fair_salon_wins || 0) + 1;
    s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
    if (mode === 'underdog') s.counters.lowkey_wins = (s.counters.lowkey_wins || 0) + 1;
    else s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
    const daoxinGot = bumpFaceSlapAttr(game, '道心', 2);
    const lawLines = gainLawExp(s, 20 + c.realm * 6);
    const body = mode === 'underdog'
      ? (perceivedRealmNum(c) >= 4
        ? `因你藏着修为，只显「${perceivedRealmLabel(c)}」，茶会执事把你排在次席。主座上的门阀子弟${rival}自恃根基，举杯道：「这位道友面生，今日论道，还请多指教。」话里客气，眼神却是要掂量你的意思。`
        : `因你藏着修为，只显「${perceivedRealmLabel(c)}」，茶会执事随手将你排在门口末席。主座上的门阀子弟${rival}举杯嗤笑：「今年茶会门槛放得真低，什么小辈都放进来混茶喝。」`) + `\n\n论道过半，你搁下茶盏接了一句，直指他苦思三年的功法死结，顺势放出一缕${realmLabel(c)}道韵。满堂瓷盏齐声轻鸣，席间几人僵在座上，连执事都快步上前，躬身请你移步上座。`
      : `茶会高朋满座，门阀子弟${rival}仗着根基扎实，连辩数人未尝一败，正扬眉环顾四周。你起身接过话头，论道句句切中要害，周身法则气机更压得对方气脉滞涩。满席修士相继起身拱手敬茶，这回茶会头筹的灵石与名望，尽数落入你手。`;
    const expStr = expGain > 0 ? `，修为 +${expGain.toLocaleString()}` : '';
    const daoStr = daoxinGot > 0 ? `，道心 +${daoxinGot}` : '';
    lines.push(`【满座敬服】夺得天骄茶会头筹：灵石 +${prizeStones.toLocaleString()}${expStr}，声望 +${40 + c.realm * 10}${daoStr}。`, ...lawLines);
    game.pushRumor(`【茶会风闻】「${c.name}」在${region.name}天骄茶会上${mode === 'underdog' ? '自末席一言镇住全场' : '力辩群修夺得头筹'}，一时传遍坊间。`);
    s.scene.result = {
      text: body,
      lines,
      fx: 'breakthrough',
      returnTo: 'fairHub',
    };
  } else {
    const expGain = gainExp(s, Math.round(monthlyExp(s) * 0.7));
    lines.push(`茶会高手众多，你虽未夺魁，听诸修论道仍有所得${expGain > 0 ? `：修为 +${expGain.toLocaleString()}` : ''}。`);
    s.scene.result = {
      text: `席间藏龙卧虎，${rival}一手门阀秘传根基极稳，你交锋数合终究落了半步下风。好在听完诸家法门印证，对自身破境反倒添了几分体悟。`,
      lines,
      returnTo: 'fairHub',
    };
  }
  game.afterAction();
  game.emit();
}
