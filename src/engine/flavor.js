/**
 * 网感与世界反馈引擎（v8.5）：
 * 1. 境界尊称与阶层气场：让主界描写随真实境界、宗门身份、近期战绩动态变化，告别万年不变的平淡句。
 * 2. 九大金手指活态旁白：在闭关、破境、斗法、斩敌、捡漏时发出贴合人设的传音/提示（纯演出反馈，不凭空叠数值）。
 * 3. 大境界破境异象与五域风闻：按道基品质、结丹品阶、灵根与境界生成高燃天地异象与围观反响。
 * 4. 映画化斗法播报：读取真实在用功法绝招、本命法宝、灵根与境差，取代干瘪的「你欺身出手」。
 *
 * 铁律：严守宁朝五域专名，零旧世界禁用词；所有描写严格读取 state 真实字段，绝不编造角色未拥有的器物或身份。
 */
import { REALMS, realmLabel } from '../data/realms.js';
import { ROOT_BY_ID } from '../data/roots.js';
import { PET_BY_ID } from '../data/golden_fingers.js';
import { ITEM_BY_ID } from '../data/items.js';
import { SECT_BY_ID, sectRankName } from '../data/sects.js';
import { activeTechniques, panelMastery, isGoldenFingerActive, isGoldenFingerAscended } from './state.js';

/** 境界尊称：世人眼里不同境界的分量。 */
export function realmHonorific(realm = 0, gender = '男') {
  const r = Number(realm) || 0;
  if (r <= 0) return gender === '女' ? '姑娘' : '少年';
  if (r === 1) return '道友';
  if (r === 2) return '真人';
  if (r === 3) return '老祖';
  if (r === 4) return '尊者';
  if (r <= 6) return '大能';
  if (r <= 8) return '半仙';
  if (r === 9) return '仙尊';
  if (r === 10) return '金仙';
  if (r === 11) return '太乙道尊';
  return '大罗道祖';
}

/** 境界气场主界开场白：不再元婴老祖回镇上还只写「稻子抽了穗」。 */
export function hubAtmosphereLine(state, regionId, fallbackLine) {
  const c = state.char;
  const r = c.realm || 0;
  const sect = c.sectId ? SECT_BY_ID[c.sectId] : null;
  const rank = sect ? sectRankName(c.sectId, c.sectRank || 0, c.gender) : (c.playerSectName ? '开山祖师' : null);
  const stance = c.auraStance || 'normal';
  const honor = realmHonorific(r, c.gender);
  const turn = state.turn || 0;

  const isRuins = regionId === 'jiuxiao';

  if (r >= 9) {
    if (isRuins) {
      return `漫天磁砂在你周身三尺外自行分开。你立于赤霞废墟高处望向五域山河，早已看透这一纪的灵潮兴衰。`;
    }
    const pool = [
      stance === 'hide'
        ? `你敛尽${REALMS[r].name}道韵，像个寻常老客般负手穿行街巷，身旁筑基散修擦肩而过，竟半点未觉。`
        : `你负手行过街巷，灵潮随步履暗涌。路过的筑基散修莫名觉得胸口发沉，却连你衣袂都没看清。`,
      `茶馆里正讲到百年前那桩旧案，说书人压根不知道，当年一锤定局的那位${honor}就坐在窗边喝粗茶。`,
      `五域山河起落如棋。你站在高处望了一眼远山云色，心里比谁都清楚这一纪的风向。`,
    ];
    return pool[turn % pool.length];
  }
  if (r >= 6) {
    if (isRuins) {
      return `风沙卷过白驼残垣，你周身${REALMS[r].name}灵光自然护体，连废墟深处游荡的古煞都不敢靠近十丈。`;
    }
    const pool = [
      stance === 'hide'
        ? `你把${REALMS[r].name}气机收进骨髓，缓步走过闹市，沿街往来的散修只当你是个寻常游方客。`
        : `你未曾刻意放威压，街上往来的修士仍纷纷下意识退到道旁，连茶铺伙计添水时手腕都在轻颤。`,
      stance === 'hide'
        ? fallbackLine
        : `本地几家大商号的掌事隔着半条街望了你一眼，回屋便急匆匆在底册里添了一行：「今日有${honor}过境。」`,
      fallbackLine,
    ];
    return pool[turn % pool.length];
  }
  if (r >= 4) {
    const pool = [
      stance === 'hide'
        ? `你敛去一身${REALMS[r].name}气机，混在人群里像个寻常散修，听着旁桌人吹嘘哪家结丹长老有多了不得。`
        : `你走过长街，沿途商号掌柜远远认出${honor}气象，纷纷起身拱手相迎。`,
      c.playerSectName
        ? `自你立下「${c.playerSectName}」，往来五域的散修见了你皆尊称一声「${c.name}祖师」。`
        : `茶楼二层几名宗门弟子正高谈阔论，察觉你身周若有若无的威压，声音齐刷刷低了下去。`,
      fallbackLine,
    ];
    return pool[turn % pool.length];
  }
  if (r >= 2) {
    const pool = [
      stance === 'hide'
        ? `你把${REALMS[r].name}修为压得严严实实，街口摆摊的商贩只当你是个刚入道的毛头散修，张口便报了个虚价。`
        : `你一路走来，街坊与低阶散修见了${REALMS[r].name}气势无不侧目避让，称呼早已换成了「${c.name}${honor}」。`,
      sect && (c.sectRank || 0) >= 2
        ? `腰间「${sect.name}·${rank}」的牌子才露出一角，巷口原本吆喝着收保护费的地痞便瞬间哑了火。`
        : (regionId === 'qingniu'
          ? `再回青石镇，当年在市集上对你冷眼相看的那几个管事，如今隔着十丈便弯腰行礼。`
          : fallbackLine),
      fallbackLine,
    ];
    return pool[turn % pool.length];
  }
  if (r === 1) {
    const pool = [
      stance === 'hide'
        ? `你收起筑基灵压走在长街上，几个炼气小辈擦肩而过，还拿眼斜乜着你的旧衣衫。`
        : `踏入筑基后，镇上和坊市的茶摊伙计眼神都变了——这方地界里，筑基已算拿得出手的人物。`,
      fallbackLine,
    ];
    return pool[turn % pool.length];
  }
  return fallbackLine;
}

/** 九大金手指在日常修炼 / 破境 / 斗法 / 暴击 / 斩敌 / 险胜时的活态旁白。 */
export function goldenFingerVoice(state, trigger, rng, extra = {}) {
  const c = state?.char;
  if (!c?.goldenFingerId || c.gfConcluded || state?.flags?.['金手指_已落幕']) return null;
  const pick = (arr) => arr[rng ? rng.int(0, arr.length - 1) : 0];
  const gfId = c.goldenFingerId;
  const petName = c.petId ? (PET_BY_ID[c.petId]?.name || '灵兽') : '青鸾';

  if (gfId === 'gf_sword_elder') {
    const kid = c.gender === '女' ? '丫头' : '小子';
    const isSpar = Boolean(state?.combat?.nonLethal || state?._lastCombatNonLethal);
    const map = {
      cultivate: [
        '【戒中老祖】「吐纳还算凑合，就是经脉拐弯处笨了点，换成老夫当年早冲破三道关了。」',
        '【戒中老祖】「行气别急着往丹田猛塞，沉半寸、压实了，往后结丹才不虚。」',
        '【戒中老祖】「哼，总算开窍了三分。照这路子练下去，倒也不算彻底丢老夫的脸。」',
      ],
      breakthrough: [
        '【戒中老祖】「哈哈，不错！这一关破得干脆，老夫这缕残魂也跟着痛快了几分！」',
        '【戒中老祖】「勉强及格罢。别得意，五域水深着呢，往后有的是硬骨头给你啃。」',
      ],
      combat_crit: [
        '【戒中老祖】「左肋空门那么大！对，就劈这儿，一剑断他气机！」',
        '【戒中老祖】「漂亮！这一击倒有老夫当年三成火候了！」',
      ],
      combat_win: isSpar
        ? [`【戒中老祖】「点到为止收剑利索，${kid}，这一手分寸总算拿捏住了。」`]
        : [
          '【戒中老祖】「就这点本事也敢拦路？搜干净他储物袋，穷酸东西说不定还藏着块好料。」',
          `【戒中老祖】「收拾得利索。${kid}，下回出手再狠三分，省得他还有力气喊长辈。」`,
        ],
      combat_upset: [
        `【戒中老祖】「越阶把人劈了？！好${kid}，老夫当年挑中你果然没走眼！」`,
      ],
      salvage: [
        `【戒中老祖】「哈哈哈！满场眼瞎的家伙，偏偏让你这${kid}把真货抄着了！」`,
      ],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_panel') {
    const asc = isGoldenFingerAscended(state, 'gf_panel');
    const cap = asc ? 90 : 65;
    const panelName = asc ? '问道玉碟' : '修仙面板';
    const m = panelMastery(c);
    const stage = m >= 60 ? '无上' : m >= 45 ? '道极' : m >= 32 ? '化境' : m >= 24 ? '圆满' : m >= 16 ? '大成' : m >= 8 ? '小成' : '初窥';
    const map = {
      cultivate: [
        `【${panelName}】周天吐纳熟练度：${m}/${cap}（${stage} · 修炼增速 +${m}%），丹田灵气稳步落账。`,
        `【${panelName}】气海刻度微亮，吐纳效率校正完毕（当前熟练度 ${m}/${cap} · ${stage}）。`,
      ],
      breakthrough: [
        `【${panelName}】叮！境界跃迁确认：当前「${realmLabel(c)}」，经脉上限与悟性刻度同步刷新。`,
      ],
      combat_crit: [
        `【${panelName}】已标红目标护体薄弱点，要害命中判定通过！`,
      ],
      combat_win: [
        `【${panelName}】战斗结算完毕，实战轨迹已收录（熟练度 ${m}/${cap}）。`,
      ],
      combat_upset: [
        `【${panelName}】警告解除！检测到越阶击杀记录，战力评估已刷新！`,
      ],
      salvage: [
        `【${panelName}】物品鉴定完成：真品估值远超底价，本次捡漏大赚！`,
      ],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_bottle') {
    const bName = isGoldenFingerAscended(state, 'gf_bottle') ? '先天岁华瓶' : '掌天小绿瓶';
    const map = {
      cultivate: [
        `【${bName}】怀中玉瓶沾染星月光阴，瓶身纹路微亮，隐隐有清冽仙露药香漫开。`,
      ],
      breakthrough: [
        `【${bName}】瓶中积蓄的星月清辉随你破境齐鸣，丹田药力顷刻化开。`,
      ],
      salvage: [
        `【${bName}】怀中玉瓶轻颤，竟与这件古旧灵物遥相呼应。`,
      ],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_karma_mirror') {
    const isSpar = Boolean(state?.combat?.nonLethal || state?._lastCombatNonLethal);
    const map = {
      cultivate: [
        '【天机因果镜】袖中铜镜微微一暖，替你照散识海里一缕浮躁杂念。',
      ],
      combat_crit: [
        '【天机因果镜】镜面闪过三息后的轨迹——你抢先半步截住了对方的变招！',
      ],
      combat_win: isSpar
        ? ['【天机因果镜】铜镜清光微映，将此番切磋对方换气的破绽与招路尽数映入心间。']
        : ['【天机因果镜】铜镜清光一扫战场，暗格里藏着的灵石半块没漏过你的眼。'],
      salvage: [
        '【天机因果镜】铜镜早照出锈壳下的宝光——这桩买卖稳赚不赔。',
      ],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_qingshi') {
    const map = {
      cultivate: ['【青史孤笔】闭关间隙，你翻开手札，笔尖在某个年份上停了很久。'],
      breakthrough: ['【青史孤笔】破境那一刻，笔杆微微发烫，像是史册上又多了一行你的名字。'],
      combat_win: ['【青史孤笔】你记下了这个人的名字。若有来世，他的结局或许会不一样。'],
      salvage: ['【青史孤笔】这件东西的来历，你在前世的手札里见过。'],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_leiji') {
    const map = {
      cultivate: ['【劫雷敕箓】静坐时，箓纸上封着的雷印偶尔跳一下，像心跳。'],
      breakthrough: ['【劫雷敕箓】破境的灵压引得箓纸嗡嗡作响，它在等下一场劫。'],
      combat_crit: ['【劫雷敕箓】你出手时袖底带出一线雷光，对方的护体灵光被燎开一道口子。'],
      combat_win: ['【劫雷敕箓】雷气在经脉里转了一圈，慢慢收回箓中。'],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_stealth') {
    const map = {
      cultivate: [
        '【龟息藏锋诀】你的吐纳毫无灵光外泄，连檐下栖着的雀儿都没察觉屋里坐着个修士。',
      ],
      breakthrough: [
        '【龟息藏锋诀】破境一瞬，你反手把外溢的异象硬生生摁回丈许之内——闷声发大财，最是安稳。',
      ],
      combat_win: [
        '【龟息藏锋诀】顺手抹掉现场痕迹，拍拍袖口转身入巷，深藏功与名。',
      ],
      salvage: [
        '【龟息藏锋诀】你神色不变把真宝揣进袖中，趁众人还在发愣，先一步悄然退席。',
      ],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_signin') {
    const sName = isGoldenFingerAscended(state, 'gf_signin') ? '星海行道碑' : '万界道碑';
    const map = {
      breakthrough: [
        `【${sName}】识海古碑轰然震鸣，又一道玄奥篆文亮起，映照此境道果。`,
      ],
      combat_upset: [
        `【${sName}】古碑微震，似乎记下了你以弱克强的这一战。`,
      ],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_devour') {
    const dName = isGoldenFingerAscended(state, 'gf_devour') ? '血海极道' : '吞天魔功';
    const map = {
      cultivate: [
        `【${dName}】丹田漩涡低沉旋转，方圆十丈灵气如鲸吞般倒灌入体。`,
      ],
      combat_crit: [
        `【${dName}】掌风裹挟漆黑吞噬之力，生生撕裂对方护体灵光！`,
      ],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_beast') {
    const pid = c.petId || 'pet_bird';
    const isSpar = Boolean(state?.combat?.nonLethal || state?._lastCombatNonLethal);
    const critLine = pid === 'pet_turtle'
      ? `【御兽灵契】${petName}玄甲震地激起水浪扰乱敌势，你顺势一击正中要害！`
      : pid === 'pet_fox'
        ? `【御兽灵契】${petName}九尾轻摇晃出幻影，敌手一滞间被你直取要害！`
        : pid === 'pet_beetle'
          ? `【御兽灵契】${petName}化作金光噬穿对方护体一角，你顺势猛击要害！`
          : `【御兽灵契】${petName}清鸣掠空封住敌手退路，你顺势一击正中要害！`;
    const winLine = isSpar
      ? `【御兽灵契】${petName}在场边欢快轻鸣一声，似也在为你这一战喝彩。`
      : pid === 'pet_turtle'
        ? `【御兽灵契】${petName}慢悠悠爬过战场，用爪子拍出一只滚落石缝的储物袋。`
        : pid === 'pet_fox'
          ? `【御兽灵契】${petName}轻盈一跃，衔回一只滚落草丛的储物袋放到你脚边。`
          : pid === 'pet_beetle'
            ? `【御兽灵契】${petName}嗡鸣绕飞一圈，替你挑出角落里藏着的灵石袋。`
            : `【御兽灵契】${petName}得意地扑棱两下翅膀，叼回一只滚落草丛的储物袋。`;
    const map = {
      cultivate: [
        `【御兽灵契】${petName}伏在蒲团旁随你一同吐纳，呼吸间竟与你气机隐隐相合。`,
      ],
      combat_crit: [critLine],
      combat_win: [winLine],
      salvage: [
        `【御兽灵契】${petName}冲着锈壳低叫了一声，灵兽对宝气的嗅觉果然没出错！`,
      ],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  if (gfId === 'gf_none') {
    const nName = isGoldenFingerAscended(state, 'gf_none') ? '无垢道骨' : '凡骨问道';
    const map = {
      breakthrough: [
        `【${nName}】无异宝护持，无残魂指点，这一步全是你一拳一息熬出来的。`,
      ],
      combat_upset: [
        `【${nName}】凭一双赤手掀翻高阶强敌，全场连根针落地都听得见。`,
      ],
    };
    return map[trigger] ? pick(map[trigger]) : null;
  }

  return null;
}

/** 大境界突破的天地异象描写与五域风闻（v9.4.1：全面支持十境品阶与龟息藏锋收敛异象）。 */
export function breakthroughSpectacle(state, { daoBase = null, goldCore = null, realmQuality = null } = {}) {
  const c = state.char;
  const r = c.realm || 0;
  const root = ROOT_BY_ID[c.rootId];
  const loc = c.location || '青石镇';
  const stealth = isGoldenFingerActive(state, 'gf_stealth');
  const q = realmQuality || (r === 1 ? daoBase : r === 2 ? goldCore : null);
  const qName = q?.name || '';
  const isTop = (q?.tier || 0) >= 4 && ((r <= 2 && (q?.tier || 0) >= 5) || (r >= 3 && (q?.tier || 0) >= 4));

  if (r === 1) {
    if (daoBase?.id === 'tiandao') {
      return {
        text: stealth
          ? `灵气化液的一刻，整座静室阵纹轰然嗡鸣，方圆三里灵气倒卷成涡。你急运龟息法门把漫天霞光硬生生压在屋檐之下，只觉丹田如铸琉璃——【天道筑基】成了！`
          : `灵气化液的刹那，洞府上空灵云倒卷三里，青石瓦檐齐声轻震！坊间茶铺的瓷碗「啪」地裂成两半，几名路过的散修骇然抬头：「这等灵潮，莫非有人结成了传说中的【天道筑基】？！」`,
        rumor: stealth
          ? `【风闻】${loc}昨夜似有一瞬灵潮异动，旋即归于平静，无人查明何人所为。`
          : `【五域惊闻】${loc}灵云倒卷三里，传闻「${c.name}」竟结成了万中无一的【天道筑基】！`,
      };
    }
    if (daoBase?.id === 'shang') {
      return {
        text: stealth
          ? `气海灵液澄澈如镜，一道青霞在室内一闪即收。你以龟息诀压住外泄灵光，【上品道基】已然大成，底蕴直追大宗真传！`
          : `气海灵液澄澈无瑕，洞府顶上垂落丈许青霞！窗外往来散修无不侧目赞叹：「这般灵机凝实，必是【上品道基】无疑！」`,
        rumor: `【风闻】「${c.name}」在${loc}铸就【上品道基】，坊间已传其有大宗真传之资。`,
      };
    }
    if (daoBase?.id === 'di') {
      return {
        text: `地脉灵气顺着蒲团倒灌入体，气海液泽深沉厚重，足足比寻常筑基浑厚三成——【地道筑基】已成，从此步入【${realmLabel(c)}】！`,
        rumor: `【风闻】「${c.name}」在${loc}引地脉成基，铸就【地道筑基】，坊间改口称了一声「${c.name}道友」。`,
      };
    }
    if (daoBase?.id === 'fan') {
      return {
        text: `你咬牙稳住躁动的灵气，虽根基略显仓促只成【凡品筑基】，终究跨过了凡俗与筑基的天堑，正式踏入【${realmLabel(c)}】！`,
        rumor: `【风闻】「${c.name}」在${loc}破境筑基，坊间称呼已改口叫了一声「${c.name}道友」。`,
      };
    }
    return {
      text: `真元凝液，周身百骸如经春雷洗伐，昔日炼气期的晦涩一扫而空。你推门而出，院外落叶竟随你呼吸无风自动——【${qName || '人道筑基'}】大成，正式迈入【${realmLabel(c)}】！`,
      rumor: `【风闻】「${c.name}」在${loc}破境筑基，坊间称呼已改口叫了一声「${c.name}道友」。`,
    };
  }
  if (r === 2) {
    if (goldCore?.id === 'jiuwen') {
      return {
        text: stealth
          ? `丹田液海轰然收束，九道紫玉灵纹如真龙盘旋烙上丹胎！你拼尽全力运起龟息诀锁死百丈灵潮，仍觉气海轰鸣如雷——万中无一的【九纹天道结丹】成了！`
          : `丹田液海轰然收束，九道紫玉灵纹如真龙盘旋烙上丹胎！方圆十里草木无风向你低伏，连远处观星台的罗盘指针都剧烈颤动——【九纹天道结丹】大成！`,
        rumor: stealth
          ? `【风闻】观星台昨夜记录到${loc}一瞬异常紫气，却寻不到源头所在。`
          : `【五域震动】${loc}紫气冲霄，「${c.name}」竟结成极品【九纹天道结丹】，诸方门户皆已递出拜帖！`,
      };
    }
    if (goldCore?.id === 'shang' || goldCore?.id === 'liouwen') {
      return {
        text: `液态真元坍缩成丸，${goldCore.id === 'shang' ? '八道' : '六道'}灵纹依次绕丹浮现，浩瀚丹威透壁而出！你睁眼轻笑——【${qName}】已成，正式迈入【${realmLabel(c)}】，五域之中已有资格被称为一声「真人」！`,
        rumor: `【风闻】「${c.name}」在${loc}凝成【${qName}】，从此五域又多了一位「${c.name}真人」。`,
      };
    }
    return {
      text: `液态真元坍缩为一枚灵丹${qName ? `（【${qName}】）` : ''}，浩瀚灵压瞬间透壁而出，震得院外古树簌簌落叶。你睁眼轻笑——【${realmLabel(c)}】已成，在这五域之中，你终于有资格被称为一声「真人」！`,
      rumor: `【风闻】「${c.name}」在${loc}结丹成功，从此五域又多了一位「${c.name}真人」。`,
    };
  }
  if (r === 3) {
    return {
      text: stealth
        ? `灵丹裂壳，一尊眉眼与你一般无二的元婴盘坐丹田${qName ? `，成就【${qName}】` : ''}。你反手掐诀把冲霄灵柱死死摁回静室，只余数丈清风拂动——你已踏入【元婴】老祖之境！`
        : `灵丹裂壳，一尊眉眼与你一般无二的元婴盘坐丹田${qName ? `，竟凝成【${qName}】` : ''}，睁眼一瞬灵光直贯长空！方圆数十里妖兽齐齐匍匐发抖，当地门阀管事遥望天象脸色剧变：「有元婴老祖出世了！」`,
      rumor: stealth
        ? `【风闻】${loc}坊间隐约传言有高人暗中破婴，却无人知其名姓。`
        : `【五域轰动】${loc}灵光贯空，「${c.name}」碎丹成婴${isTop ? `并证【${qName}】` : ''}，尊号「${c.name}老祖」传遍五域！`,
    };
  }
  if (r === 4) {
    return {
      text: stealth
        ? `元婴与天地灵机相融，神念一瞬间扫过百里山河又悄然收敛${qName ? `，成就【${qName}】` : ''}。五域大宗尚不知觉，世间已悄然多出一位【化神】尊者！`
        : `元婴与天地灵机彻底相融，一缕神念散出便可覆盖百里山河！苍穹之上似有你法相虚影一闪而逝${qName ? `，竟是【${qName}】气象` : ''}，五域大宗的护山大阵齐齐亮起示警微光——你已踏入【化神】，成为俯瞰众生的尊者！`,
      rumor: stealth
        ? `【风闻】五域护山大阵曾在一息间同时轻颤，诸宗老祖皆惊疑不定。`
        : `【天下惊震】「${c.name}」成就化神尊者${isTop ? `（【${qName}】）` : ''}，神念扫过百里，观星台连夜改写五域高人名册！`,
    };
  }
  if (r >= 12) {
    return {
      text: `九重大罗无量劫轰然散作漫天金雨！万载时光长河在你脚下显化又归于平静，五域山海、诸般因果尽入一念之间——你已证就无上【${qName || '大罗极境'}】，一证永证，超脱纪元兴亡！`,
      rumor: `【太初奇闻】苍穹紫气贯通五域，古籍从未记载的至高果位【${qName || '大罗'}】降临尘世，万古共尊「${c.name}道祖」！`,
    };
  }
  if (r === 11) {
    return {
      text: `七重天人五衰劫灰飞烟灭！你历大末法而不枯、收万道入掌中，浑身流转无极太乙道韵——【${qName || '太乙道尊'}】已成，一念可定一域千年气数！`,
      rumor: `【跨纪奇闻】天人五衰劫雷散尽，「${c.name}」竟破金仙樊笼证就【${qName || '太乙'}】，连沉睡地底的旧纪元遗老皆骇然闭关！`,
    };
  }
  if (r === 10) {
    return {
      text: `六重不朽金仙劫落尽，三尸执念化作青烟消散！你一点真灵染上不朽金光，纵逢灵潮起伏、万载寒暑亦难磨灭半分——【${qName || '金仙'}】已成！`,
      rumor: `【万古震动】五域苍穹金霞连绵三日，「${c.name}」斩去三尸、渡过六重金仙劫，证得不朽【${qName || '金仙'}】果位！`,
    };
  }
  if (r === 9) {
    return {
      text: `漫天劫云彻底溃散，一道清越道音自苍穹垂落，五域灵脉竟齐声共鸣！你终于褪尽凡骨踏入仙门——【${qName || '真仙'}】已成，前方更有金仙、太乙、大罗大道在苍穹尽头静候！`,
      rumor: `【万古奇闻】五域天地同鸣，传闻「${c.name}」已渡尽天劫，证得【${qName || '真仙'}】果位！`,
    };
  }
  const rootTag = root?.grade === '仙' || root?.grade === '天' ? `周身${root.name}异象冲霄，` : '';
  const qTag = qName ? `，品阶直登【${qName}】` : '';
  return {
    text: `${rootTag}磅礴天地灵机倒灌而入，方圆百里风云变色。你缓缓收功起身，举手投足已带天道威严——【${realmLabel(c)}】已成${qTag}！`,
    rumor: `【五域传闻】「${c.name}」在${loc}破入${REALMS[r]?.name}之境${isTop ? `并臻极境【${qName}】` : ''}，诸方大势力纷纷派人打探虚实。`,
  };
}

/** 映画化斗法招式描写：严格读取玩家真实的功法、法宝、灵根、境界差。 */
export function formatCombatAttackLine(state, enemy, dmg, { crit = false, counter = false, mode = 'attack', artName = '', interrupted = false, rng = null } = {}) {
  const c = state.char;
  const pick = (arr) => arr[rng ? rng.int(0, arr.length - 1) : 0];
  const gap = (c.realm || 0) - (enemy.mortal ? 0 : (enemy.realm || 0));
  const hasArtifact = (c.artifactLevel || 0) > 0 && c.artifactName && c.artifactName !== '无名青锋';
  const ownedWeapon = !hasArtifact && (c.inventory || []).some((it) => (it.qty ?? 1) > 0 && (ITEM_BY_ID[it.id]?.equip?.atk || 0) > 0);
  const weapon = hasArtifact ? `本命「${c.artifactName}」` : (ownedWeapon ? '手中兵刃' : '双掌灵劲');
  const active = activeTechniques(c);
  const techName = active.length ? active[active.length - 1].name : '';
  const root = ROOT_BY_ID[c.rootId];
  const dmgTxt = dmg.toLocaleString();

  if (mode === 'art') {
    const lead = techName
      ? `你催动${techName}，一招【${artName}】破空斩落！`
      : `你倾尽真元，一招【${artName}】撕裂长风！`;
    return `${lead}破开护体灵光，重创 ${dmgTxt} 伤害${interrupted ? '，顺势打断对方疗伤！' : '！'}`;
  }

  if (mode === 'spell') {
    const elemLine = root?.element && !['杂', '双', '无'].includes(root.element)
      ? `你掐诀引动${root.element}系灵威，术法轰然砸落`
      : `你指尖法诀连点，数道灵光凌空轰落`;
    return `${elemLine}，穿透对方护体，造成 ${dmgTxt} 伤害。`;
  }

  if (counter) {
    return pick([
      `【蓄势反击】你早看穿对方蓄力空门，侧身半寸，${weapon}顺势反撩！直取要害，造成 ${dmgTxt} 伤害！`,
      `【蓄势反击】对方旧力刚尽、新力未生，你一步踏入中宫猛击要害，轰出 ${dmgTxt} 伤害！`,
    ]);
  }

  if (gap >= 2) {
    return pick([
      `你甚至未曾挪步，单手轻挥，浩荡灵压已如山岳碾过${enemy.name}，造成 ${dmgTxt} 伤害！`,
      `高境威压如江河倾泻，你随手一击便震碎对方招架，造成 ${dmgTxt} 伤害！`,
    ]);
  }

  if (crit) {
    return pick([
      `【破绽必杀】${weapon}寒光一闪，擦着对方护体薄弱处切入，暴击 ${dmgTxt} 伤害！`,
      `【要害重创】你抓住转瞬即逝的空档全力爆发，${weapon}一击打得${enemy.name}踉跄后退，造成 ${dmgTxt} 伤害！`,
    ]);
  }

  return pick([
    `你催动真元欺身抢攻，${weapon}带起凌厉劲风，造成 ${dmgTxt} 伤害。`,
    `${techName ? `你运转${techName}，` : ''}步法一错抢占先手，击中${enemy.name}造成 ${dmgTxt} 伤害。`,
    `你沉腕递招，灵力灌注锋刃压逼而去，造成 ${dmgTxt} 伤害。`,
  ]);
}
