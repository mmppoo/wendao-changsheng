/**
 * 开局伏笔兑现与「三年之约」主线事件包（v9.4.1 · 宁朝五域）：
 *
 * 完整覆盖全部 11 大出身 × 24 条开局抉择分支（含战斗脱逃兜底），
 * 确保每一个开局伏笔在第 4~45 年内必有真实回响、硬核挑战与严密逻辑闭环。
 * 严守宁朝五域专名，不含任何旧世界禁用词。
 */
import { realmLabel } from '../realms.js';

export const ORIGIN_PAYOFF_EVENTS = [
  /* ===================== 1A. 退婚/立女户流 · 玄衡山下三年之约 ===================== */
  {
    id: 'payoff_three_year_oath',
    title: '玄衡山下 · 三年之约',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: (s) => {
      const c = s.char;
      const isF = c.gender === '女';
      const other = isF ? '河洛长房少主' : '河洛小姐';
      const aboveLianqi = (c.realm || 0) >= 1;
      const strong = aboveLianqi || (c.layer || 0) >= 7;
      const react = aboveLianqi
        ? `瞳孔骤然一缩，连身旁观战的玄衡执事都变了神色——谁也没料到，三年前被传经脉尽废的你，短短三载竟已踏入「${realmLabel(c)}」！`
        : strong
          ? '眼神微凝，似没料到你短短三载竟已重修至这般火候。'
          : '眉梢掠过一丝冷嘲：「我当是什么硬骨头，三年苦修，竟也只得如此？」';
      return isF
        ? `三年之期，今日已到。\n\n秋风卷过玄衡山门外的问道石坪，四周早已围满看热闹的玄衡外门弟子与河洛门阀随从。当年登门逼签并产赘约的管事与那名旁支三公子站在阶下，石坪正中负手而立的，则是替支脉撑腰的${other}——不过十九岁，已然修至「炼气八层巅峰」，半只脚踏在筑基门槛外。\n\n「三年前你撕了并产契书，扬言立女户独撑宗祠，还要上玄衡山讨回门楣体面。」${other}淡淡扫你一眼，${react}\n\n石坪四周议论嗡然。今日这一步，进或退，全看你这三年的筹备。`
        : `三年之期，今日已到。\n\n秋风卷过玄衡山门外的问道石坪，四周早已围满看热闹的玄衡外门弟子与河洛门阀随从。石坪正中，当年退婚的${other}负手而立，一身青白内门法衣无风自动——不过十九岁，已然修至「炼气八层巅峰」，半只脚踏在筑基门槛外。\n\n「三年前你撕了婚书，扬言今日要到玄衡山下讨回体面。」${other}淡淡扫你一眼，${react}\n\n石坪四周议论嗡然。今日这一步，进或退，全看你这三年的筹备。`;
    },
    choices: [
      {
        label: '踏上问道石坪，当众赴约一战',
        hint: '斗法 · 对手乃炼气八层巅峰内门天骄，极有难度',
        combat: {
          enemy: 'cultivator',
          matchRealm: 0,
          realmLabel: '炼气八层巅峰',
          scaleMult: 1.55,
          nonLethal: true,
          displayName: '河洛门阀·玄衡内门天骄',
          win: {
            text: (s) => (s.char?.gender === '女'
              ? '最后一记真元炸开，石坪青砖寸寸龟裂！对手仓促格挡却被震得连退七步、法剑脱手飞出三丈。\n\n玄衡山下霎时鸦雀无声。阶下那旁支三公子双腿发软，河洛管事面如土色，连执剑长老也缓缓睁眼看你。\n\n你收手归立，声音传遍石坪：「三年前你们携一纸赘约登堂，妄图吞我灵田、吃我宗祠绝户。今日玄衡山门作证，我{name}自立女户，独撑门楣——河洛支脉谁再敢伸半根指头，这柄落地的剑便是前车之鉴！」'
              : '最后一记真元炸开，石坪青砖寸寸龟裂！对手仓促格挡却被震得连退七步、法剑脱手飞出三丈，一缕青丝被余劲削断飘落尘埃。\n\n玄衡山下霎时鸦雀无声。河洛管事面如土色，连执剑长老也缓缓睁眼看你。\n\n你收手归立，声音传遍石坪：「三年前一百块碎灵石的羞辱，今日如数奉还。从此你走你的门阀大道，我修我的长生仙途，两不相欠！」'),
            effects: {
              stones: 480,
              items: ['zhuji_dan'],
              reputation: 120,
              expPct: 0.35,
              attrs: { 道心: 6, 根骨: 2, 悟性: 2 },
              title: '三载雪耻',
              flag: { 三年之约_胜: true, 三年之约_了: true },
              counter: { faceslap_wins: 1 },
            },
            log: '玄衡山下正面击败河洛天骄，了结三年之约',
          },
          lose: {
            text: (s) => (s.char?.gender === '女'
              ? '玄衡内门绝学果然凌厉，对手凭炼气八层巅峰的雄浑灵力与高阶法器，十余合后终究震开你的防势，剑尖停在你咽喉半寸。\n\n阶下那三公子刚要哄笑，河洛管事却冷哼止住。你抹去唇边血渍，反而朗声一笑：「我跌落尘泥两年、独撑空祠重修三载，已能逼你动用压箱底的杀招。我家门楣仍在，来日更进一境，再算后账！」说罢转身下山，竟无人敢拦。'
              : '玄衡内门绝学果然凌厉，对手凭炼气八层巅峰的雄浑灵力与高阶法器，十余合后终究震开你的防势，剑尖停在你咽喉半寸。\n\n四周哄笑四起，河洛管事冷哼：「三年也不过如此！」\n\n你抹去唇边血渍，反而笑出声来：「我跌落尘泥两年、白手重修三载，已能逼你动用压箱底的杀招。今日之败我认，来日更进一境，再算后账！」说罢转身下山，竟无人敢拦。'),
            effects: {
              hp: -25,
              reputation: 35,
              expPct: 0.25,
              attrs: { 道心: 5, 悟性: 2 },
              demon: 4,
              flag: { 三年之约_败: true, 三年之约_了: true },
            },
            log: '玄衡山下力战三年之约惜败，道心愈坚',
          },
        },
      },
      {
        label: '亮出底蕴锋芒，逼对方不敢轻举妄动',
        hint: '道心/悟性检定 · 若震慑不成当场转入斗法',
        roll: {
          p: 0.36,
          attrs: { 道心: 0.015, 悟性: 0.012 },
          success: {
            text: (s) => (s.char?.gender === '女'
              ? '你一步踏上青石，并不急着出手，只将这三年凝练的真元与锋锐道心尽数倾泻而出——石坪上竟隐隐响起金铁交鸣之声。\n\n对面那玄衡内门弟子脸色微变，手按剑柄迟迟未拔。观战的玄衡执事轻咳一声出面打圆场：「二位皆是难得苗子，旧日门户之争既已当众说清，河洛支脉不得再提并产之事。」河洛管事虽满心不甘，也只得领着三公子躬身奉上三百灵石与一瓶聚灵丹赔礼作罢。'
              : '你一步踏上青石，并不急着出手，只将这三年凝练的真元与锋锐道心尽数倾泻而出——石坪上竟隐隐响起金铁交鸣之声。\n\n对面那玄衡内门弟子脸色微变，手按剑柄迟迟未拔。观战的玄衡执事轻咳一声出面打圆场：「二位皆是难得苗子，旧约既已当众了清，便各赠灵药作罢。」河洛管事虽满心不甘，也只得咬牙奉上三百灵石与一瓶聚灵丹草草收场。'),
            effects: {
              stones: 300,
              items: ['juling_dan'],
              reputation: 75,
              attrs: { 道心: 4, 魅力: 2 },
              flag: { 三年之约_胜: true, 三年之约_了: true },
              counter: { flex_wins: 1 },
            },
            log: '玄衡山下以道心气势折服河洛门阀，了结三年之约',
          },
          fail: {
            text: '对方神识一扫便看破你气机尚虚，冷笑一声：「拿虚张声势来糊弄玄衡山门？先接我一剑再说话！」话音未落，剑光已逼至眉睫！',
            combat: {
              enemy: 'cultivator',
              matchRealm: 0,
              realmLabel: '炼气八层巅峰',
              scaleMult: 1.55,
              nonLethal: true,
              displayName: '河洛门阀·玄衡内门天骄',
              win: {
                text: (s) => (s.char?.gender === '女'
                  ? '对方轻敌抢攻反露破绽，被你险之又险抓住空当一击震退！满场哗然，河洛管事与那旁支三公子灰头土脸当众赔礼，丢下灵石匆匆离去。'
                  : '对方轻敌抢攻反露破绽，被你险之又险抓住空当一击震退！满场哗然，河洛管事灰头土脸丢下赔礼灵石匆匆离去。'),
                effects: {
                  stones: 420,
                  items: ['zhuji_dan'],
                  reputation: 110,
                  attrs: { 道心: 5, 悟性: 2 },
                  title: '三载雪耻',
                  flag: { 三年之约_胜: true, 三年之约_了: true },
                  counter: { faceslap_wins: 1 },
                },
                log: '三年之约绝境反杀，名动玄衡山下',
              },
              lose: {
                text: '仓促迎战终究落了下风，你被剑气震下石坪。你撑地起身，死死记住对手每一式剑路：「今日之辱，来日破境后再讨！」',
                effects: {
                  hp: -30,
                  reputation: 20,
                  attrs: { 道心: 4, 悟性: 2 },
                  demon: 6,
                  flag: { 三年之约_败: true, 三年之约_了: true },
                },
                log: '三年之约不敌退走，誓待破境清算',
              },
            },
          },
        },
      },
      {
        label: '自知火候未足，隐于人群观其剑路，待筑基再算',
        hint: '隐忍蓄势 · 失几分颜面，换悟性与后续清算之机',
        hideIf: 'realm >= 1',
        outcome: {
          text: '你立在石坪外围松林阴影里，静静看那玄衡内门弟子演完三式迎客剑，把对方灵力换气的两处死穴暗暗刻进脑海。\n\n日暮人群散去，传言笑你怯战失约，声望一时受损；但你心里雪亮——性命与道途比一时意气重百倍，这笔账，留到筑基之后加倍讨回便是。',
          effects: {
            reputation: -20,
            expPct: 0.25,
            attrs: { 悟性: 3, 神识: 2, 道心: 2 },
            flag: { 三年之约_缓: true, 三年之约_了: true },
          },
          log: '三年之约隐忍观敌，记下破绽待筑基清算',
        },
      },
    ],
  },

  /* ===================== 1B. 退婚/立女户流（非三年之约分支）· 暗流试探 ===================== */
  {
    id: 'payoff_fallen_clan_alt',
    title: '玄衡来客 · 暗中试探',
    pool: 'story',
    once: true,
    tier: 2,
    weight: 0,
    minRealm: 0,
    text: (s) => (s.char?.gender === '女'
      ? `距当年河洛支脉逼签并产赘约已过去三年。这日傍晚，两名身着青衫的年轻修士在镇口茶摊拦住了你的去路。\n\n领头一人腰悬河洛支脉玉牌，皮笑肉不笑地打量你：「听说当年拖着并产契书不肯画押的孤女少家主，这三年竟还没交出宗祠钥匙？${s.flags?.['开局_初露锋芒'] ? '当年打伤我家护院的账，三公子可还记着呢。' : '管事怕你暗中重修坏了收田的事，特派我们来验验你的成色。'}」`
      : `距当年河洛退婚已过去三年。这日傍晚，两名身着青衫的年轻修士在镇口茶摊拦住了你的去路。\n\n领头一人腰悬河洛支脉玉牌，皮笑肉不笑地打量你：「听说当年被退了婚的废少主，这三年竟没老老实实躺平？${s.flags?.['开局_初露锋芒'] ? '当年打伤我家护院的事，管事可还记着账呢。' : '管事怕你藏拙坏了口碑，特派我们来验验你的成色。'}」`),
    choices: [
      {
        label: '出手教训，让他们滚回河洛报信',
        hint: '斗法 · 击败河洛试探修士',
        combat: {
          enemy: 'bandit',
          matchRealm: 0,
          realmLabel: '炼气六层',
          scaleMult: 1.28,
          nonLethal: true,
          displayName: '河洛门阀试探弟子',
          win: {
            text: (s) => (s.char?.gender === '女'
              ? '三招未过，两人便被你震得筋骨酸麻倒地不起。你摘走他们身上盘缠，冷声道：「回去告诉你们管事与三公子，我家的宗祠灵田，姓不着外人。」'
              : '三招未过，两人便被你震得筋骨酸麻倒地不起。你摘走他们身上盘缠，冷声道：「回去告诉你们管事，少来青石镇碍眼。」'),
            effects: { stones: 240, items: ['peiyuan_dan'], reputation: 55, attrs: { 道心: 3, 根骨: 2 }, flag: { 河洛试探_了: true } },
            log: '击退河洛门阀暗中试探的弟子',
          },
          lose: {
            text: '对方联手突袭颇为阴狠，你受了些轻伤才借巷口脱身。河洛门阀的嘴脸，你又多记下一笔。',
            effects: { hp: -25, attrs: { 道心: 3, 神识: 2 }, flag: { 河洛试探_了: true } },
          },
        },
      },
      {
        label: '故意装弱套出他们口风',
        hint: '隐忍 · 摸清河洛支脉近况，稳妥获益',
        outcome: {
          text: '你故意咳了两声装作灵力滞涩，几句话便套出河洛支脉近来在临河东市争抢灵药生意的底细。两人见你「果真翻不起浪」，嗤笑两声拂袖而去，浑然不知底牌已落入你耳中。',
          effects: { attrs: { 悟性: 3, 神识: 3 }, expPct: 0.2, stones: 80, flag: { 河洛试探_了: true } },
          log: '装弱骗过河洛试探，摸清门阀动向',
        },
      },
    ],
  },

  /* ===================== 2A. 凡人流（救剑修）· 槐下故剑报恩 ===================== */
  {
    id: 'payoff_farmer_sword',
    title: '槐下故剑 · 报恩而来',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: '三年前那个在老槐树下被你藏进菜窖三夜的年轻剑修，竟寻回来了。\n\n他如今伤势尽复、腰悬青霜长剑，眉宇间已透出筑基境的锋锐剑意。见你仍在勤勉修行，他郑重拱手：「当年若非你手脚周密，我早已成了荒林枯骨。如今我已查清追杀我的那伙黑刀恶修盘踞在南泽暗道——这是我整理的剑道入门手札与一瓶培元丹，权作谢礼！」',
    choices: [
      {
        label: '收下剑札与灵丹，再请教三招护身剑意',
        hint: '习得剑道感悟与丹药，结下善缘',
        outcome: {
          text: '他在院中竹影下为你慢演三式敛锋剑诀，每一式皆直指实战要害。临行前他留下一枚传讯剑符：「他日若在南泽撞见背宽背刀的蒙面人，切记莫要留手。」',
          effects: { items: ['peiyuan_dan', 'juling_dan'], attrs: { 悟性: 3, 根骨: 2 }, lawExp: 35, lawId: 'sword', expPct: 0.3, karma: 10, flag: { 槐下报恩_了: true } },
          log: '昔日所救剑修登门报恩，授剑道手札与灵丹',
        },
      },
      {
        label: '婉拒重礼，只请他代为引荐修行门路',
        hint: '换取声望、灵石与筑基机缘指引',
        outcome: {
          text: '那剑修眼中赞赏更甚，将一袋灵石与一封手书塞进你手心：「心性沉稳、不贪浮利，你比许多大族子弟都更适合走这条长路。将来破筑基时，记住道心与筑基丹缺一不可。」',
          effects: { stones: 320, items: ['zhuji_dan'], reputation: 50, attrs: { 道心: 4, 气运: 2 }, flag: { 槐下报恩_了: true } },
          log: '婉拒剑修私礼，获赠筑基丹与修行指点',
        },
      },
    ],
  },

  /* ===================== 2B. 凡人流（捡布袋）· 暗记追索 ===================== */
  {
    id: 'payoff_farmer_bag',
    title: '旧布袋的暗记',
    pool: 'story',
    once: true,
    tier: 2,
    weight: 0,
    minRealm: 0,
    text: '三年过去，镇上忽然来了一名眼神阴鸷的灰袍散修，挨家挨户打听三年前老槐树下遗失的一只旧布袋——原来袋里混着一枚沾了追踪粉的碎灵石，气味虽已极淡，仍把他引到了青石镇附近。',
    choices: [
      {
        label: '暗中设伏先下手为强',
        hint: '斗法 · 斩草除根，夺其储物袋',
        combat: {
          enemy: 'rogue',
          matchRealm: 0,
          realmLabel: '炼气六层',
          scaleMult: 1.25,
          displayName: '循迹而来的灰袍散修',
          win: {
            text: '你借熟悉地形在荒坡拐角抢先发难，趁其未及祭符便一举制胜。搜出他身上余财与两枚丹药后，你一把火烧尽痕迹，彻底断了后患。',
            effects: { stones: 260, items: ['peiyuan_dan', 'liaoshang_dan'], attrs: { 神识: 3, 根骨: 2 }, karma: -5, flag: { 槐下暗记_了: true } },
            log: '反杀循迹寻袋的灰袍散修，断绝后患',
          },
          lose: {
            text: '对方手段比预想的狠辣，你借夜色与山路拼命遁走，虽保住性命却挨了一记阴掌。',
            effects: { hp: -30, attrs: { 神识: 3 }, flag: { 槐下暗记_了: true } },
          },
        },
      },
      {
        label: '祸水东引，把线索抛给黑风寨的人',
        hint: '神识/悟性博弈 · 坐山观虎斗',
        outcome: {
          text: '你把那块早早挑出来藏在河滩的带粉碎石，悄悄塞进了黑风寨采买喽啰的货筐里。三日后听说灰袍散修追进芦洲与水寇火并了一场，两败俱伤，青石镇从此再无人提旧袋的事。',
          effects: { attrs: { 悟性: 3, 神识: 3, 气运: 2 }, expPct: 0.2, flag: { 槐下暗记_了: true } },
          log: '巧设祸水东引，兵不血刃化解旧袋追踪',
        },
      },
    ],
  },

  /* ===================== 2C. 凡人流（指错方向）· 黑林故讯 ===================== */
  {
    id: 'payoff_farmer_mislead',
    title: '槐下指路 · 黑林故讯',
    pool: 'story',
    once: true,
    tier: 2,
    weight: 0,
    minRealm: 0,
    text: '三年前你在老槐树下故意给黑刀追兵指错方向，放跑了受伤的年轻剑修。今夜山村后林忽然传来一声轻哨——那名当年被你一句假话救下的剑修隐在树影里，低声道：「那伙追兵记恨当年被耍，派了个探子摸进青石山坳查底细。今夜我替你拦住后路，咱们合手端了他，还是你先避避风头？」',
    choices: [
      {
        label: '与剑修里应外合，当场拿下恶修探子',
        hint: '斗法 · 斩草除根，收获剑道心得与战利品',
        combat: {
          enemy: 'blade_rogue',
          matchRealm: 0,
          realmLabel: '炼气六层',
          scaleMult: 1.25,
          displayName: '黑刀恶修暗哨',
          win: {
            text: '剑修一剑封死退路，你顺势近身震碎对方护身灵符，干净利落将这名暗哨拿下！那剑修抚掌而笑：「当年你机敏过人，如今手里也有了真本事。」临走把探子身上的灵石与一卷入门剑诀全留给了你。',
            effects: { stones: 280, items: ['juling_dan', 'peiyuan_dan'], lawExp: 28, lawId: 'sword', attrs: { 悟性: 3, 道心: 2 }, karma: 8, flag: { 槐下指路_了: true } },
            log: '与当年脱险剑修联手剪除恶修暗哨，获赠剑诀与灵丹',
          },
          lose: {
            text: '恶修探子拼命炸开毒烟遁走，幸得剑修及时掩护才未伤筋动骨。剑修塞给你两枚灵药，嘱你早日修成筑基防身。',
            effects: { hp: -22, items: ['liaoshang_dan', 'peiyuan_dan'], attrs: { 悟性: 2, 道心: 2 }, flag: { 槐下指路_了: true } },
          },
        },
      },
      {
        label: '按兵不动，请剑修暗中将探子引离山村',
        hint: '稳妥 · 护住村里乡邻，零风险收获谢礼',
        outcome: {
          text: '你牢记当年剑修说的「活下来最紧要」，请他把探子一路引去十里外荒坡解决。次日清晨，自家门槛上静静放着一袋灵石、一瓶聚灵丹与半页敛息口诀，村里连鸡犬都未惊动一声。',
          effects: { stones: 220, items: ['juling_dan'], expPct: 0.28, attrs: { 悟性: 3, 神识: 2, 道心: 2 }, flag: { 槐下指路_了: true } },
          log: '借剑修之手悄然化解恶修追查，护住山村安宁',
        },
      },
    ],
  },

  /* ===================== 3A. 失宠皇嗣（装傻出宫）· 大内影卫夜袭 ===================== */
  {
    id: 'payoff_royal_assassin',
    title: '宁京密令 · 大内影卫',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: (s) => (s.char?.gender === '女'
      ? '三年前你抗拒河洛赐婚、装作手抖打翻毒酒连夜离京，本以为东宫就此罢手。这夜月黑风高，一名蒙面大内影卫悄无声息翻进院墙，寒光直指你眉心：「有人听闻七公主不仅逃了联姻，还在南泽修出了灵气、私藏着内廷密档——殿下还是永远闭上嘴比较稳妥。」'
      : '三年前你装作手抖打翻毒酒连夜离京，本以为贬藩南泽后东宫便会放手。这夜月黑风高，一名蒙面大内影卫悄无声息翻进院墙，寒光直指你眉心：「北境几位老将近来常打听七皇子的下落，又听说殿下在南泽修出了灵气——殿下还是永远做个痴儿比较稳妥。」'),
    choices: [
      {
        label: '不再藏拙，正面击退大内影卫立威',
        hint: '斗法 · 击败东宫影卫，从此斩断宫闱掣肘',
        combat: {
          enemy: 'bandit',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.38,
          nonLethal: true,
          displayName: '东宫大内影卫',
          win: {
            text: (s) => (s.char?.gender === '女'
              ? '一战落定，那大内影卫捂胸跪地，难以置信地望着你：「七公主……这两年果真一直在藏锋！」你收走其腰间密令与丹囊：「回京告诉东宫，联姻棋子本宫不做，如今本宫已自立门庭。谁再敢伸手断我仙途，七妹便将那册内廷密档昭告五域。」'
              : '一战落定，那大内影卫捂胸跪地，难以置信地望着你：「七殿下……这两年果真一直在藏锋！」你收走其腰间密令与丹囊：「回京告诉东宫，凡尘储位本王眼下懒得看，但谁敢伸手到本王仙途上来，莫怪七弟连宫墙根基一并掀了。」'),
            effects: { stones: 380, items: ['juling_dan', 'huxin_fu'], reputation: 70, attrs: { 道心: 4, 根骨: 2 }, flag: { 东宫密事_了: true } },
            log: '击败东宫秘遣影卫，彻底震慑宁京耳目',
          },
          lose: {
            text: '大内影卫身法诡谲，你虽拼尽全力将其惊走，肩头仍中了一记暗器。你冷笑包扎伤口——经此一遭，宁京这笔账算彻底记下了。',
            effects: { hp: -30, attrs: { 道心: 4, 神识: 2 }, flag: { 东宫密事_了: true } },
          },
        },
      },
      {
        label: '亮出宫禁旧牌，冷言与影卫立下互不侵犯之约',
        hint: '魅力/道心博弈 · 不动干戈，逼东宫收手',
        outcome: {
          text: (s) => (s.char?.gender === '女'
            ? '你神色淡然地将宫禁玉牌搁在石桌上，语气不疾不徐：「本宫既已离宫自立门庭，便懒得掺和宁京朝争。你若今日动了手，御史台与河洛诸族明早便会收到内廷密档的副册。井水不犯河水，对大家都好。」影卫凝视你良久，终究收刀躬身，留下四百灵石与一瓶培元丹没入夜色。'
            : '你神色淡然地将乳母塞来的宫禁玉牌搁在石桌上，语气不疾不徐：「本王对那把龙椅毫无兴致。你若今日动了手，宁京御史台与北境边帅明早便会收到我分藏三处驿站的密函。井水不犯河水，对大家都好。」影卫凝视你良久，终究收刀躬身，留下四百灵石与一瓶培元丹没入夜色。'),
          effects: { stones: 400, items: ['peiyuan_dan'], attrs: { 魅力: 3, 道心: 3 }, reputation: 40, flag: { 东宫密事_了: true } },
          log: '以宫禁旧牌与智计慑退大内影卫，换得清净修行',
        },
      },
    ],
  },

  /* ===================== 3B. 失宠皇嗣（点破毒酒）· 东宫秘使登门 ===================== */
  {
    id: 'payoff_royal_envoy',
    title: '宁京密旨 · 东宫秘使',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: (s) => (s.char?.gender === '女'
      ? '三年前你在宁京点破东宫安神散、拒了河洛联姻离京。今日一名身着素袍的东宫秘使悄悄寻至南泽，身旁跟着一名佩剑随行护卫，呈上一匣灵石与密信：「太子殿下感念七公主三年守口如瓶。近来朝局微澜，殿下托我捎话：只要七公主封存母妃留下的内廷旧档、安心修道，东宫绝不再提赐婚之事，且岁岁暗助丹药。」'
      : '三年前你在宁京点破东宫安神散，换得封口费贬藩南泽。今日一名身着素袍的东宫秘使悄悄寻至南泽，身旁跟着一名佩剑随行护卫，呈上一匣灵石与密信：「太子殿下感念七皇子三年守口如瓶。朝局将变、边军旧将异动，殿下托我捎话：只要七殿下专注仙途、不涉储位夺嫡，东宫愿岁岁暗助丹药。」'),
    choices: [
      {
        label: '收下灵石与密信，立下井水不犯河水之约',
        hint: '稳妥 · 拿稳东宫供奉，安心修行',
        outcome: {
          text: (s) => (s.char?.gender === '女'
            ? '你打开木匣验过灵石成色，含笑点头：「替本宫谢过皇兄美意。仙途浩渺，本宫早已自立门庭，宁京那摊浑水七妹本就懒得沾——只要东宫守规矩，当年那盏酒与内廷旧档便永远封在箱底。」秘使大喜躬身告退，留下四百灵石与聚灵丹。'
            : '你打开木匣验过灵石成色，含笑点头：「替本王谢过皇兄美意。仙途浩渺，凡俗储位七弟本就无意染指——只要东宫守规矩，当年那盏酒便永远烂在肚子里。」秘使大喜躬身告退，留下四百灵石与聚灵丹。'),
          effects: { stones: 420, items: ['juling_dan', 'peiyuan_dan'], attrs: { 魅力: 3, 道心: 3 }, reputation: 45, flag: { 东宫密事_了: true } },
          log: '与宁京东宫秘使重定默契，再获一笔修行供奉',
        },
      },
      {
        label: '笑请秘使身旁护卫切磋几招，给东宫递个下马威',
        hint: '斗法 · 以实力震慑东宫耳目，免得对方轻视',
        combat: {
          enemy: 'cultivator',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.35,
          nonLethal: true,
          displayName: '东宫秘使随行护卫',
          win: {
            text: (s) => `十余合间你便将东宫护卫震退三步，收手拱笑：「请回禀皇兄，${s.char?.gender === '女' ? '本宫' : '本王'}在南泽修行一切安好，${s.char?.gender === '女' ? '七妹门前清净惯了，' : '七弟闲散惯了，'}往后不必再劳烦秘使频频探望。」秘使脸色微变，连连躬身奉上加码的灵石与护心符，匆匆北返。`,
            effects: { stones: 460, items: ['juling_dan', 'huxin_fu'], reputation: 75, attrs: { 道心: 4, 根骨: 2 }, flag: { 东宫密事_了: true } },
            log: '试手压服东宫秘使护卫，令宁京再不敢轻慢',
          },
          lose: {
            text: '那护卫果然是东宫重金延请的高手，三十合后你棋差一招。秘使见你已能与内廷好手周旋如此之久，态度反倒愈发恭敬，依旧照单奉上灵石与培元丹。',
            effects: { stones: 300, items: ['peiyuan_dan'], attrs: { 道心: 3, 悟性: 2 }, flag: { 东宫密事_了: true } },
          },
        },
      },
    ],
  },

  /* ===================== 4. 商贾世家 · 二叔反扑断货局 ===================== */
  {
    id: 'payoff_merchant_shop',
    title: '药铺断货 · 二叔反扑',
    pool: 'story',
    once: true,
    tier: 2,
    weight: 0,
    minRealm: 0,
    text: (s) => {
      const bully = s.char?.gender === '女' ? '欺你年轻女流坐不稳东家交椅，要逼你低价盘出祖业。' : '要逼你低价盘出祖业。';
      return s.flags?.['开局_商道老辣']
        ? `三年前你反手逼二叔签十倍保契、迫他乖乖交还账本，二叔表面服软，暗地里却串通临河药行买断了青石镇周边的灵草渠道，今早竟带着打手堵在药铺门口，${bully}`
        : `三年前你当众戳破染色假灵芝、夺回药铺印信，二叔表面服软，暗地里却串通临河药行买断了青石镇周边的灵草渠道，今早竟带着打手堵在药铺门口，${bully}`;
    },
    choices: [
      {
        label: '甩出暗中备好的东岭采药契书，当场反将一军',
        hint: '悟性/财力博弈 · 彻底把二叔踢出商号',
        outcome: {
          text: '你早料到二叔不会死心，这三年暗中与青崖谷采药人签了直供长契。契书摊开，临河药行掌柜当场变脸赔罪；二叔囤货烂在手里赔得血本无归，灰溜溜滚出了青石镇。父亲大喜之下，把药铺压箱底的一枚筑基丹与五百灵石全交给了你。',
          effects: { stones: 520, items: ['zhuji_dan'], reputation: 65, attrs: { 悟性: 3, 魅力: 2 }, flag: { 药铺风波_了: true } },
          log: '反制二叔断货阴谋，稳固家族药业获赠筑基丹',
        },
      },
      {
        label: '以修士手段直接震慑打手与药行恶霸',
        hint: '斗法 · 打服上门闹事的护院修士',
        combat: {
          enemy: 'bandit',
          matchRealm: 0,
          realmLabel: '炼气六层',
          scaleMult: 1.25,
          nonLethal: true,
          displayName: '临河药行雇来的恶修',
          win: {
            text: '三合将药行雇来的恶修扫出门槛，整条街的商户齐齐拱手改口尊称你一声「仙师」。二叔瘫坐在台阶上，再不敢提分家二字。',
            effects: { stones: 460, items: ['juling_dan'], reputation: 80, attrs: { 道心: 3, 根骨: 2 }, flag: { 药铺风波_了: true } },
            log: '亲手打退药行恶修，震慑全镇商号',
          },
          lose: {
            text: '恶修出手阴毒，你虽护住店铺招牌却负了轻伤。父亲连夜托人调来灵草补上货源，叮嘱你早日修成筑基才是正道。',
            effects: { hp: -25, stones: 200, attrs: { 道心: 3 }, flag: { 药铺风波_了: true } },
          },
        },
      },
    ],
  },

  /* ===================== 5. 孤儿乞丐 · 狼窝兽皮玉简解封 ===================== */
  {
    id: 'payoff_orphan_slip',
    title: '兽皮玉简 · 血印解封',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: (s) => `三年前你在避雨山洞石缝里摸出${s.flags?.['开局_伏击地痞'] ? '、又凭一块青石护住的' : '的'}那截兽皮玉简，今夜在月光下忽然泛起淡青微芒。随你这三年灵力渐厚，玉简表层的封禁终于咔嚓裂开——里头竟藏着一位散修前辈临终所绘的藏宝秘窟图，就埋在青石老窑深处！`,
    choices: [
      {
        label: '连夜按图索骥，破开秘窟残阵',
        hint: '斗法 · 秘窟深处尚有一具守宝残傀',
        combat: {
          enemy: 'stone_golem',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.32,
          displayName: '古修遗留的守窟残傀',
          win: {
            text: '你劈碎那具运转了百年的木石残傀，推开石匣：里头静静躺着一枚灵气充盈的「筑基丹」、三百五十灵石，以及一卷散修前辈的阵法手记。当年破庙挨饿的野孩子，终于等到了自己的第一桶仙缘。',
            effects: { stones: 350, items: ['zhuji_dan', 'juling_dan'], lawExp: 30, lawId: 'array', attrs: { 气运: 3, 神识: 3 }, flag: { 狼窝玉简_了: true } },
            log: '循兽皮玉简破开古修秘窟，夺得筑基丹与阵法手记',
          },
          lose: {
            text: '守窟残傀力大无穷，你拼着挨了一击只顺走外室的灵石与一瓶培元丹，狼狈退回洞外。',
            effects: { hp: -28, stones: 180, items: ['peiyuan_dan'], attrs: { 根骨: 2 }, flag: { 狼窝玉简_了: true } },
          },
        },
      },
      {
        label: '只研读玉简里残存的行气心法，不冒死入窟',
        hint: '稳妥 · 悟性与修为大涨，零风险',
        outcome: {
          text: '你谨慎权衡利弊，决定先吃透玉简中那篇精妙的散修吐纳诀。闭门研读十日，经脉比从前宽阔了一线，修为顿进一截。',
          effects: { expPct: 0.45, attrs: { 悟性: 4, 道心: 3 }, flag: { 狼窝玉简_了: true } },
          log: '参悟洞中兽皮玉简残篇，吐纳进境大增',
        },
      },
    ],
  },

  /* ===================== 6. 寒门书生 · 雨渡重逢白衣老者 ===================== */
  {
    id: 'payoff_scholar_elder',
    title: '雨渡重逢 · 白衣问心',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: (s) => (s.flags?.['开局_茶楼题词']
      ? '细雨濛濛，你在临河渡口屋檐下避雨，忽听身旁有人轻笑：「当年书院茶楼一首词震裂瓷盏，小友这三年，可还记得那卷无名竹简里的字句？」\n\n回首看去，正是三年前留给你竹简的白衣老者！老者气机深不可测，抬手指向江面风雨，要考较你这三年的悟性与道心。'
      : '细雨濛濛，你在临河渡口屋檐下避雨，忽听身旁有人轻笑：「当年书院茶楼一别，小友这三年，可还记得『圣贤书立身，大道求长生』那句话？」\n\n回首看去，正是三年前在茶楼点拨过你的白衣老者！老者气机深不可测，抬手指向江面风雨，要考较你这三年的悟性与道心。'),
    choices: [
      {
        label: '以这三年修行感悟作答，请教法则门径',
        hint: '悟性/道心越高收获越丰，可提前初窥大道法则',
        outcome: {
          text: '你娓娓道出这三年从书卷入仙途的体悟，老者抚须大笑三声，伸指轻点你眉心：「好一个读书人的骨气！这缕光阴因果意韵与一枚聚灵丹便赠予你，他日若能筑基结丹，五域山海自有重逢之期。」语毕化作一叶轻舟消失在雨雾深处。',
          effects: { items: ['juling_dan', 'qingxin_dan'], attrs: { 悟性: 4, 道心: 4, 神识: 2 }, lawExp: 55, lawId: 'karma', expPct: 0.3, flag: { 白衣重逢_了: true } },
          log: '临河雨渡重逢白衣老者，获点拨因果感悟与灵丹',
        },
      },
      {
        label: '直言卡在修行资粮，恳求赐下破境助力',
        hint: '务实 · 获赠筑基丹与灵石',
        outcome: {
          text: '老者笑而不嗔：「修道本就财侣法地缺一不可，能直言不讳倒也坦荡。」他抛来一只白玉药瓶与二百余灵石：「好生打磨根基，莫负了当年茶楼那份定力与气象。」',
          effects: { stones: 240, items: ['zhuji_dan'], attrs: { 道心: 3, 气运: 2 }, flag: { 白衣重逢_了: true } },
          log: '重逢白衣老者，获赐筑基丹与资粮',
        },
      },
    ],
  },

  /* ===================== 7A. 山野猎户（尾随青狼）· 三冬灵泉 ===================== */
  {
    id: 'payoff_hunter_spring',
    title: '三冬灵泉 · 雪崖争锋',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: '第三场冬雪落定时，你心有所感重返雪崖岩洞。果然，那汪地脉灵泉正每隔三冬喷涌一次，泉眼正中竟凝出三滴温热如玉的地脉灵乳！那头眉心嵌晶的青背狼守在泉边，低低朝你呜咽示警——洞口外，三名循着药香摸来的采药恶修已拔刀闯入！',
    choices: [
      {
        label: '与青背狼并肩迎敌，守住灵泉地乳',
        hint: '斗法 · 击退抢泉恶修，独吞三冬地脉灵乳',
        combat: {
          enemy: 'herb_thief',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.32,
          displayName: '抢泉恶修头目',
          win: {
            text: '青背狼纵身扑咬缠住侧翼，你趁势一记硬拳轰碎恶修头目的护身灵罩！恶修惊呼遁逃，你与青背狼平分地脉灵乳——温热泉髓入腹，周身筋骨咔咔作响，修为与根骨齐齐暴涨！',
            effects: { expPct: 0.5, attrs: { 根骨: 5, 道心: 3 }, items: ['qiannian_lingcao', 'peiyuan_dan'], stones: 180, flag: { 雪崖灵泉_了: true } },
            log: '与青背狼并肩击退恶修，独得雪崖地脉灵乳',
          },
          lose: {
            text: '对方人多势众，青背狼拼命替你挡下一刀才掩护你冲出雪洞。虽失了灵乳，你背起受伤的青狼敷好草药，一人一兽情谊愈深。',
            effects: { hp: -25, attrs: { 根骨: 3, 道心: 3 }, karma: 10, flag: { 雪崖灵泉_了: true } },
          },
        },
      },
      {
        label: '趁乱捞走一滴灵乳，带着青狼从暗缝撤离',
        hint: '稳妥 · 避开硬拼，稳拿一滴地脉灵乳',
        outcome: {
          text: '老猎户懂得审时度势。你手疾眼快舀起一滴灵乳，吹哨唤走青狼钻进早年探好的崖底暗缝。事后听闻那伙恶修在泉边为分赃自相残杀，倒省了你动手的功夫。',
          effects: { expPct: 0.3, attrs: { 根骨: 3, 神识: 2 }, items: ['lingcao'], flag: { 雪崖灵泉_了: true } },
          log: '智取雪崖地脉灵乳，携青狼全身而退',
        },
      },
    ],
  },

  /* ===================== 7B. 山野猎户（迎战青狼）· 雪崖狼踪 ===================== */
  {
    id: 'payoff_hunter_wolf',
    title: '雪崖狼踪 · 岩洞异晶',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: (s) => (s.flags?.['开局_雪崖斩狼']
      ? '三年前你在雪崖一拳震杀那头额嵌灵晶的青背狼，声震镇口。今冬进山巡套时，一头体格更大、周身缠绕寒煞的老狼王循着旧血气堵住了你的下山路——它身后石窟里，正隐隐透出寒晶矿脉的冷芒！'
      : '三年前雪崖与青背狼交手未竟，你一直记着那头异兽额上的寒晶。今冬你筋骨已成、重登雪崖，果然在崖背石窟里撞见它守着几块灵晶寒髓，绿油油的双眼死死盯住你。'),
    choices: [
      {
        label: '正面硬撼雪崖狼王，夺下寒晶灵窟',
        hint: '斗法 · 力斩雪崖狼王，尽收寒晶灵草',
        combat: {
          enemy: 'wolf',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.36,
          displayName: '雪崖青背老狼王',
          win: {
            text: '山风呼啸，你硬扛一爪反手锁住狼王脖颈，凝实真元轰然炸开，震碎它一身寒煞！拨开狼窟枯骨，里头不仅堆着三百灵石折值的寒晶，竟还有一株百年寒灵草与前人遗落的筑基丹瓶。',
            effects: { stones: 280, items: ['zhuji_dan', 'lingcao'], attrs: { 根骨: 5, 道心: 3 }, reputation: 50, flag: { 雪崖狼踪_了: true } },
            log: '力斩雪崖青背老狼王，尽收寒晶灵窟宝藏',
          },
          lose: {
            text: '老狼王寒煞凌厉，你在雪地里翻滚卸力，顺手抓走窟口一株灵草借崖松脱身，筋骨反而在苦战中熬得更硬。',
            effects: { hp: -26, items: ['lingcao'], attrs: { 根骨: 4, 道心: 2 }, flag: { 雪崖狼踪_了: true } },
          },
        },
      },
      {
        label: '借风向设下猎户陷坑，智取寒髓脱身',
        hint: '稳妥 · 不硬拼，凭山野手艺稳获灵草与根骨打磨',
        outcome: {
          text: '猎户进山从不硬啃最硬的骨头。你借上风点起干松烟熏走狼群，绕进侧窟迅速凿下两块寒晶与灵草，反手拆掉雪桥扬长而去。',
          effects: { stones: 220, items: ['peiyuan_dan', 'lingcao'], expPct: 0.28, attrs: { 根骨: 3, 神识: 3 }, flag: { 雪崖狼踪_了: true } },
          log: '巧设烟障智取雪崖寒晶，全身而退',
        },
      },
    ],
  },

  /* ===================== 8A. 江湖游侠（书生荐书）· 试剑登门 ===================== */
  {
    id: 'payoff_wanderer_letter',
    title: '一纸荐书 · 试剑登门',
    pool: 'story',
    once: true,
    tier: 2,
    weight: 0,
    minRealm: 0,
    text: '三年前那位被你从山匪刀下救过的青衫书生托商队捎来急信：他已将你的荐书递进门户执事案头，执事听闻你剑路极快，今日特遣一名外门剑侍前来青石镇试剑——若能接下三招不败，不仅赏下重礼，更记你一份人情！',
    choices: [
      {
        label: '拔剑赴约，与外门剑侍痛快过招',
        hint: '斗法 · 胜则赢下剑道秘录与丰厚灵石',
        combat: {
          enemy: 'cultivator',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.32,
          nonLethal: true,
          displayName: '门户试剑外门剑侍',
          win: {
            text: '剑影交错十余合，你反手一记贴鞘点腕震开对方长剑！那剑侍收剑抚掌大笑：「好一把快剑！书生果然没夸大其词。」当场奉上执事备好的剑道手札、聚灵丹、剑气符与三百余灵石。',
            effects: { stones: 320, items: ['juling_dan', 'jianqi_fu'], lawExp: 35, lawId: 'sword', reputation: 65, attrs: { 悟性: 3, 根骨: 2 }, flag: { 荐书试剑_了: true } },
            log: '凭借书生荐书试剑折服门户剑侍，名声大噪',
          },
          lose: {
            text: '外门剑侍功底扎实，三十合后你终究棋差一招。对方拱手赞道：「以散修之身撑过我三十剑，已是难得。」临走留下两瓶丹药与一番指点。',
            effects: { items: ['peiyuan_dan', 'liaoshang_dan'], attrs: { 悟性: 3, 道心: 2 }, expPct: 0.25, flag: { 荐书试剑_了: true } },
          },
        },
      },
      {
        label: '以文会友，请剑侍饮酒换取五域剑闻',
        hint: '和平 · 增进人脉、道心与修为',
        outcome: {
          text: '你备下温酒与剑侍对坐论剑半日，对方听完你自创的凡俗化仙剑理颇为折服，赠你两张剑气符与一袋盘缠，约好他日宗门再会。',
          effects: { stones: 180, items: ['jianqi_fu', 'jianqi_fu'], attrs: { 魅力: 3, 悟性: 2 }, expPct: 0.2, flag: { 荐书试剑_了: true } },
          log: '与门户剑侍把酒论剑，结下善缘',
        },
      },
    ],
  },

  /* ===================== 8B. 江湖游侠（酒肆迎战师兄）· 过路剑修旧约 ===================== */
  {
    id: 'payoff_wanderer_swordsman',
    title: '酒肆剑约 · 过路高人',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: (s) => (s.flags?.['开局_酒肆败师兄']
      ? '三年前你在镇上酒肆以剑鞘翻倒旧师兄时，邻桌那名腰悬宗门令牌的过路剑修曾叹你「困在凡俗剑馆白白糟蹋了」。今日黄昏，他在青石镇外桥头负剑而立，朝你微笑扬眉：「三年不见，我倒要看看，你这口快剑如今磨出了几分仙家火候？」'
      : '三年前你在镇上酒肆遭旧师兄围攻，邻桌那名腰悬令牌的过路剑修替你震飞刀锋、问你「想不想学真正的剑」。三年后他在桥头重逢于你，抬剑相邀：「如今你经脉已稳，可敢接我三式练剑？」'),
    choices: [
      {
        label: '欣然拔剑，请过路剑修赐教',
        hint: '斗法 · 切磋印证剑道，无论胜负皆有剑道进益',
        combat: {
          enemy: 'cultivator',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.35,
          nonLethal: true,
          displayName: '腰悬令牌的过路剑修',
          win: {
            text: '剑鸣清越，你以出其不意的一记斜挑逼退剑修半步！对方哈哈大笑收剑入鞘：「三年便有这般锋芒，五域剑坛早晚有你的名字！」当场赠你一枚筑基丹引路的剑修心得、聚灵丹与剑气符。',
            effects: { stones: 300, items: ['zhuji_dan', 'jianqi_fu'], lawExp: 45, lawId: 'sword', reputation: 70, attrs: { 悟性: 4, 根骨: 2 }, flag: { 酒肆剑约_了: true } },
            log: '桥头切磋折服昔年酒肆过路剑修，获赠剑道秘传与筑基丹',
          },
          lose: {
            text: '三式未尽你便被对方精纯剑气震麻手腕，却也借此看清了仙家剑诀的运劲关窍。剑修赞许颔首，留下一瓶培元丹与剑道札记飘然而去。',
            effects: { items: ['peiyuan_dan', 'jianqi_fu'], lawExp: 28, lawId: 'sword', attrs: { 悟性: 3, 道心: 2 }, expPct: 0.25, flag: { 酒肆剑约_了: true } },
          },
        },
      },
      {
        label: '斟酒桥头，只请教凡俗剑理入道之法',
        hint: '稳妥 · 零风险收获剑道感悟与灵石',
        outcome: {
          text: '你提来两坛老酒与剑修席地而坐。对方见你不争一时胜负，索性把剑意凝气的三处关窍倾囊相授，临行还留下一袋灵石与两张剑气符。',
          effects: { stones: 200, items: ['jianqi_fu', 'peiyuan_dan'], lawExp: 32, lawId: 'sword', attrs: { 悟性: 3, 道心: 3 }, expPct: 0.22, flag: { 酒肆剑约_了: true } },
          log: '桥头把酒论剑，得过路剑修亲授剑道关窍',
        },
      },
    ],
  },

  /* ===================== 9A. 魔道遗孤（放出神识）· 母亲遗卷 ===================== */
  {
    id: 'payoff_demon_scroll',
    title: '庙底残卷 · 赤霞暗影',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: '三年前你从山神庙暗格取回的那卷母亲遗卷，今晚忽然与贴身血玉共鸣发烫！残卷空白处浮出一行暗红小字——竟是一式前世魔修都不曾见过的「凝魂秘诀」，同时窗外竹林里，一名循着血玉波动摸来的赤霞遗脉探子已悄然张开困阵！',
    choices: [
      {
        label: '引血玉煞气破阵反杀，拷问西陲赤霞真相',
        hint: '斗法 · 极险，胜则夺宝并提前窥见母亲线索',
        combat: {
          enemy: 'rogue',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.38,
          displayName: '赤霞遗脉暗探',
          win: {
            text: '暗探惊恐欲绝地倒在血泊里，临死吐出半句秘辛：「西陲……血池……你娘当年的东西还在……」你收起他身上的灵丹与灵石，血玉上的温度久久未散——待踏入筑基，西陲非去不可！',
            effects: { stones: 300, items: ['juling_dan', 'jiexin_dan'], lawExp: 35, lawId: 'blood', attrs: { 神识: 4, 道心: 3 }, demon: 4, flag: { 母亲遗卷_了: true } },
            log: '反杀赤霞遗脉暗探，窥得西陲血池秘辛',
          },
          lose: {
            text: '赤霞暗探的困阵极为刁钻，你强催前世残魂秘法撕开一角杀出重围，虽负伤却保住了残卷与血玉。',
            effects: { hp: -32, demon: 8, attrs: { 神识: 3, 道心: 2 }, flag: { 母亲遗卷_了: true } },
          },
        },
      },
      {
        label: '借残卷秘诀敛尽血玉气息，暗中参悟脱身',
        hint: '稳妥 · 降心魔、涨神识与修为',
        outcome: {
          text: '你立刻按残卷上的凝魂口诀收束血玉灵光。窗外暗探徘徊半宿一无所获，只得恨恨退去。经此一夜参悟，你不仅稳住了前世残魂，对自身血脉的掌控也深了一层。',
          effects: { expPct: 0.35, attrs: { 神识: 4, 道心: 3 }, demon: -6, flag: { 母亲遗卷_了: true } },
          log: '以母亲遗卷敛去血玉波动，化险为夷',
        },
      },
    ],
  },

  /* ===================== 9B. 魔道遗孤（装傻留印记）· 神识寻踪 ===================== */
  {
    id: 'payoff_demon_mark',
    title: '神识暗记 · 荒庙旧账',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: '三年前那晚你装作吓傻，悄悄在踹门邪修的衣角上打下一缕前世神识印记。今夜那枚印记忽然在青石镇北十里外的废弃山神庙亮起微弱共鸣——当年搜刮你家与母亲旧物的小头目，正躲在庙后暗窖分赃！',
    choices: [
      {
        label: '趁夜直闯荒庙，亲手连本带利讨回旧账',
        hint: '斗法 · 镇压邪修头目，夺回母亲遗卷与私藏灵石',
        combat: {
          enemy: 'rogue',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.35,
          displayName: '荒庙邪修小头目',
          win: {
            text: '神识先发制人震懵对方，你三招将那邪修头目彻底放倒。从暗窖箱底翻出母亲遗留的残卷半页、解心丹与三百余灵石，你拂袖离庙——重活一世，债果然要一笔笔算清。',
            effects: { stones: 320, items: ['juling_dan', 'jiexin_dan'], lawExp: 32, lawId: 'blood', attrs: { 神识: 4, 道心: 3 }, demon: 2, flag: { 母亲遗卷_了: true } },
            log: '循三年前神识暗记端掉荒庙邪修，夺回母亲残卷',
          },
          lose: {
            text: '暗窖藏有机关毒雾，你抢走外箱一瓶丹药与几块灵石果断抽身，却也把这伙邪修的底细摸了个透。',
            effects: { hp: -26, stones: 150, items: ['peiyuan_dan'], attrs: { 神识: 3, 道心: 2 }, flag: { 母亲遗卷_了: true } },
          },
        },
      },
      {
        label: '按兵不动，趁他们离庙饮酒时悄悄搬空暗窖',
        hint: '稳妥 · 零风险顺走暗窖资粮与残卷，不沾杀劫',
        outcome: {
          text: '前世杀伐过重才落得兵解下场，这一世你更懂借巧劲。等两拨邪修离庙去镇上吃酒，你悄无声息撬开暗窖，卷走母亲旧札与灵石袋后顺手抹去脚印，只留一地空箱气得他们狗咬狗。',
          effects: { stones: 260, items: ['peiyuan_dan', 'qingxin_dan'], expPct: 0.3, attrs: { 神识: 4, 道心: 3 }, demon: -5, flag: { 母亲遗卷_了: true } },
          log: '循神识暗记悄然搬空邪修暗窖，稳收母亲旧札',
        },
      },
    ],
  },

  /* ===================== 10. 古剑器灵 · 残剑初醒试锋 ===================== */
  {
    id: 'payoff_artifact_sword',
    title: '残剑初醒 · 剑灵试锋',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: (s) => (s.flags?.['开局_买断剑']
      ? '三年前你掏光铜钱从铁匠铺买下的那柄断剑，今夜在床头轰然清鸣！剑身锈壳大片剥落，一缕三千年前残留的古剑锋芒化作虚影悬在静室之中，直指你的眉心——它要考验这具重铸凡躯，还配不配执掌昔日神锋！'
      : '三年前老铁匠塞进你怀里的那柄断剑，今夜在床头轰然清鸣！剑身锈壳大片剥落，一缕三千年前残留的古剑锋芒化作虚影悬在静室之中，直指你的眉心——它要考验这具重铸凡躯，还配不配执掌昔日神锋！'),
    choices: [
      {
        label: '以神识入剑境，正面镇压昔日剑意虚影',
        hint: '斗法 · 驯服古剑锋芒，本命法宝直涨一阶',
        combat: {
          enemy: 'cultivator',
          matchRealm: 0,
          realmLabel: '炼气七层',
          scaleMult: 1.36,
          nonLethal: true,
          displayName: '三千年残剑虚影',
          win: {
            text: '剑意虚影轰然溃散，化作万点金辉倒灌入你的本命剑胎！原本凡铁般的剑胚骤然通灵、阶位直跃一重，剑道法则亦在你识海中刻下深印。',
            effects: { artifactLevel: 1, lawExp: 50, lawId: 'sword', attrs: { 悟性: 3, 神识: 3, 根骨: 2 }, items: ['xuantie', 'jianqi_fu'], expPct: 0.3, flag: { 残剑初醒_了: true } },
            log: '镇压三千年断剑虚影，本命法宝破阶、剑道底蕴大涨',
          },
          lose: {
            text: '昔年锋芒实在凌厉，你神识微震退回肉身。但经此一战，断剑似乎认可了你的骨气，留下一缕温顺剑气融入经脉。',
            effects: { hp: -22, lawExp: 25, lawId: 'sword', attrs: { 悟性: 3, 道心: 2 }, flag: { 残剑初醒_了: true } },
          },
        },
      },
      {
        label: '以本命心血温养安抚，徐徐炼化剑韵',
        hint: '稳妥 · 损耗少量气血，换取大量剑道感悟与灵材',
        outcome: {
          text: '你割破指尖将一滴精血点在断剑脊上，以当年熟悉的器灵律动轻声安抚。断剑低鸣三声，锈壳尽褪，化作精纯剑意与一块玄铁精华护持你身。',
          effects: { hp: -15, lawExp: 40, lawId: 'sword', items: ['xuantie'], attrs: { 神识: 3, 道心: 3 }, expPct: 0.25, flag: { 残剑初醒_了: true } },
          log: '以心血温养断剑，徐徐融汇三千年剑韵',
        },
      },
    ],
  },

  /* ===================== 11. 异界来客 · 青玉旧主气运之子 ===================== */
  {
    id: 'payoff_outsider_pendant',
    title: '青玉旧主 · 气运之子',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    minRealm: 0,
    text: (s) => (s.flags?.['开局_穿书善缘']
      ? '三年前你在城外破庙替一名落魄少年保住了旧青玉佩。今日在坊市街头，一名器宇轩昂、已然炼气九层的青衣青年大步迎上前来，一揖到底：「恩公！当年若非你仗义相助并嘱我藏好玉佩，我早丢了机缘！这三年玉佩里真醒了一位前辈残魂指点我修行——今日重逢，这点灵丹灵石万望恩公收下！」'
      : '三年前你在破庙花灵石买下那名落魄少年的旧青玉佩，却只开出一张灵草图。今日重逢，那少年竟不知从哪儿又另得了机缘，短短三载已修至炼气八层！他认出你来，目光复杂地抱拳：「当年那块青玉本是我家传之物，道友既已出价收走，今日可否切磋一场，权作了却旧日因果？」'),
    choices: [
      {
        label: '欣然应约，与青玉少年切磋印证大道',
        hint: '斗法 · 与「气运之子」一较高下，印证大道',
        combat: {
          enemy: 'cultivator',
          matchRealm: 0,
          realmLabel: '炼气八层',
          scaleMult: 1.42,
          nonLethal: true,
          displayName: '青玉旧主·气运少年',
          win: {
            text: '交手二十合，你凭超前眼光看穿他招式里那股生猛却急躁的劲头，一招制胜！那少年哈哈大笑彻底服气，双手奉上一枚筑基丹与三百灵石：「看来这五域真正的主角，另有其人！」',
            effects: { stones: 320, items: ['zhuji_dan'], reputation: 85, attrs: { 气运: 4, 悟性: 3, 道心: 3 }, flag: { 穿书旧主_了: true } },
            log: '力压昔日青玉气运少年，收获筑基丹与大份气运',
          },
          lose: {
            text: '这少年气运果然离谱，险中求胜反压你半筹。收招后他对你颇为敬重，赠你一瓶聚灵丹与二百灵石相谢当年因果。',
            effects: { stones: 200, items: ['juling_dan'], attrs: { 悟性: 3, 道心: 3 }, expPct: 0.3, flag: { 穿书旧主_了: true } },
          },
        },
      },
      {
        label: '笑言「剧本各有天命」，把酒交换五域密闻',
        hint: '和平 · 稳获灵石、丹药与气运',
        outcome: {
          text: '你摆摆手笑道不必动兵刃，拉他在茶肆坐下。他感念旧缘，不仅奉上灵石与聚灵丹，更把从高人处听来的五域灵气消长与筑基品阶秘闻和盘托出，令你受益匪浅。',
          effects: { stones: 280, items: ['juling_dan', 'peiyuan_dan'], attrs: { 气运: 3, 悟性: 3, 道心: 2 }, expPct: 0.25, flag: { 穿书旧主_了: true } },
          log: '与青玉少年把酒言欢，尽得修行秘闻与谢礼',
        },
      },
    ],
  },
];

export const ORIGIN_PAYOFF_TRIGGERS = [
  { id: 'payoff_three_year_oath', when: 'flag("开局_三年之约") && year() >= 4 && year() <= 45 && !flag("story:payoff_three_year_oath")' },
  { id: 'payoff_fallen_clan_alt', when: 'origin == "fallen_clan" && !flag("开局_三年之约") && year() >= 4 && year() <= 45 && !flag("story:payoff_fallen_clan_alt")' },
  { id: 'payoff_farmer_sword', when: 'flag("开局_救剑修") && year() >= 4 && year() <= 45 && !flag("story:payoff_farmer_sword")' },
  { id: 'payoff_farmer_bag', when: 'flag("开局_财不露白") && year() >= 4 && year() <= 45 && !flag("story:payoff_farmer_bag")' },
  { id: 'payoff_farmer_mislead', when: 'flag("开局_指错路") && year() >= 4 && year() <= 45 && !flag("story:payoff_farmer_mislead")' },
  { id: 'payoff_royal_assassin', when: 'flag("开局_出宫") && year() >= 4 && year() <= 45 && !flag("story:payoff_royal_assassin")' },
  { id: 'payoff_royal_envoy', when: 'flag("开局_太子人情") && year() >= 4 && year() <= 45 && !flag("story:payoff_royal_envoy")' },
  { id: 'payoff_merchant_shop', when: '(flag("开局_识假药") || flag("开局_商道老辣")) && year() >= 4 && year() <= 45 && !flag("story:payoff_merchant_shop")' },
  { id: 'payoff_orphan_slip', when: '(flag("开局_狼窝玉简") || origin == "orphan") && year() >= 4 && year() <= 45 && !flag("story:payoff_orphan_slip")' },
  { id: 'payoff_scholar_elder', when: 'flag("开局_白衣人") && year() >= 4 && year() <= 45 && !flag("story:payoff_scholar_elder")' },
  { id: 'payoff_hunter_spring', when: 'flag("开局_灵泉") && year() >= 4 && year() <= 45 && !flag("story:payoff_hunter_spring")' },
  { id: 'payoff_hunter_wolf', when: 'origin == "hunter" && !flag("开局_灵泉") && year() >= 4 && year() <= 45 && !flag("story:payoff_hunter_wolf")' },
  { id: 'payoff_wanderer_letter', when: 'flag("开局_书生荐书") && year() >= 4 && year() <= 45 && !flag("story:payoff_wanderer_letter")' },
  { id: 'payoff_wanderer_swordsman', when: 'origin == "wanderer" && !flag("开局_书生荐书") && year() >= 4 && year() <= 45 && !flag("story:payoff_wanderer_swordsman")' },
  { id: 'payoff_demon_scroll', when: 'flag("开局_母亲遗卷") && year() >= 4 && year() <= 45 && !flag("story:payoff_demon_scroll")' },
  { id: 'payoff_demon_mark', when: 'origin == "demon_child" && !flag("开局_母亲遗卷") && year() >= 4 && year() <= 45 && !flag("story:payoff_demon_mark")' },
  { id: 'payoff_artifact_sword', when: 'flag("开局_剑鸣") && year() >= 4 && year() <= 45 && !flag("story:payoff_artifact_sword")' },
  { id: 'payoff_outsider_pendant', when: '(flag("开局_穿书善缘") || flag("开局_剧本会变")) && year() >= 4 && year() <= 45 && !flag("story:payoff_outsider_pendant")' },
];
