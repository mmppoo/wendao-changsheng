/**
 * 性别专属奇遇与灵根天堑宿命事件包（v9.8 · 宁朝五域）：
 *
 * 共 18 条精雕细琢的五域历练与闭关奇遇：
 * - 6 条女修专属世情与证道奇遇（gender == "女"）
 * - 6 条男修专属江湖与淬体奇遇（gender == "男"）
 * - 6 条灵根天堑与混元逆命奇遇（五灵根 / 四灵根 / 伪灵根 / 天灵根 / 混沌灵根）
 *
 * 严守宁朝五域专名与十境称谓（结丹、五域），零旧世界禁用词。
 */
export const GENDER_WORLD_EVENTS = [
  /* ===================== 一、女修专属奇遇（6 条） ===================== */

  // 1. 坊市纨绔 · 觊觎道基
  {
    id: 'gw_f_arrogant_scion',
    title: '坊市纨绔 · 觊觎道基',
    pool: 'world',
    tier: 3,
    weight: 10,
    once: true,
    minRealm: 1,
    maxRealm: 2,
    require: 'gender == "女"',
    text: '你在临河东市丹铺买完丹药，刚拐进僻静石巷，迎面便晃来一名锦袍玉带的世家纨绔，身后跟着两名佩刀随扈。\n\n那纨绔上下打量你周身沉凝的气机，折扇一合拦在巷心：「难得撞见道基这般干净的女散修。与其在山野里风餐露宿挣那几块碎灵石，不如签了这纸药奴契，进我家丹房替我试药养丹，保你三年不缺丹药——若不识抬举，今夜怕是走不出东市北巷。」',
    choices: [
      {
        label: '佯装退入暗处，掣刃反杀夺其储物袋',
        hint: '斗法',
        combat: {
          enemy: 'cultivator',
          matchRealm: 'player',
          scaleMult: 1.06,
          displayName: '觊觎道基的世家纨绔',
          win: {
            text: '你垂眸退后半步，诱他踏入巷角阴影，袖中寒芒骤吐！那纨绔被酒色掏空了底子，护身玉佩刚亮起便被你一击震碎，连同两名随扈一道栽倒在青石板上。\n\n你干净利落摘走他的储物袋，将那纸药奴契书塞进他嘴里：「想拿旁人道基养你家的丹，先掂掂自家脖颈硬不硬。」袋中除了一笔厚实灵石，竟还压着一枚家里替他备下的筑基丹。',
            effects: {
              stones: 450,
              items: ['zhuji_dan'],
              attrs: { 道心: 4, 根骨: 2 },
              expPct: 0.26,
              reputation: 45,
              counter: { faceslap_wins: 1 },
            },
          },
          lose: {
            text: '两名随扈刀路老辣，死死护在纨绔身前。你借巷墙借力刺穿纨绔掌心，趁巡街梆子声响起抽身远遁，把那张脸牢牢记在了心里。',
            effects: {
              hpStd: -25,
              attrs: { 道心: 3, 神识: 1 },
              expPct: 0.14,
            },
          },
        },
      },
      {
        label: '假意惶恐应承，引他误入巷尾废弃困阵',
        hint: '神识与悟性检定 · 失手斗法',
        roll: {
          p: 0.46,
          attrs: { 神识: 0.015, 悟性: 0.012 },
          success: {
            text: '你早用神识扫见巷尾旧宅门石下残存着半座前人留下的缚灵阵。你低头装作怯弱，引那纨绔得意忘形抢步上前，指尖悄然弹入一块碎石激活阵枢！\n\n青光骤合，主仆三人顿时摔作一团动弹不得。你从容搜走他怀中灵石与灵丹，扬长而去，任他们在冷风里干嚎到天明。',
            effects: {
              stones: 480,
              items: ['zhuji_dan', 'peiyuan_dan'],
              attrs: { 神识: 3, 悟性: 2, 道心: 3 },
              expPct: 0.24,
            },
          },
          fail: {
            text: '老随扈眼尖看破地砖旧纹，猛地拽住自家公子喝道：「这丫头耍诈，动手！」',
            combat: {
              enemy: 'bandit',
              matchRealm: 'player',
              scaleMult: 1.05,
              displayName: '纨绔随扈刀手',
              win: {
                text: '既已撕破脸，你索性正面强攻，数合间震断随扈钢刀，一脚将那吓瘫的纨绔踹进水沟，摘走储物袋飘然离巷。',
                effects: {
                  stones: 400,
                  items: ['zhuji_dan'],
                  attrs: { 道心: 4 },
                  expPct: 0.22,
                  counter: { faceslap_wins: 1 },
                },
              },
              lose: {
                text: '随扈拼死缠斗，你震开刀锋借夜色翻墙脱身，虽受了点轻伤，道心却愈发冷冽警醒。',
                effects: {
                  hpStd: -24,
                  attrs: { 道心: 2, 神识: 2 },
                },
              },
            },
          },
        },
      },
      {
        label: '亮出宗门信物与传讯符，喝令滚开',
        hint: '需在宗门势力',
        require: 'sect() != "" && sect() != "sanxiu"',
        requireHint: '需已投身宗门或朝廷势力',
        outcome: {
          text: '你指间夹起一枚门户传讯符，另一手亮出{sect}腰牌：「睁开眼看清楚，{sect}门下行走采买，你也配拦路？」\n\n身后那名老随扈脸色骤变，一把按住自家公子的脑袋连连赔礼，硬塞上一袋灵石与一瓶聚灵丹作赔罪茶资，拖着面无人色的纨绔狼狈逃出长巷。',
          effects: {
            stones: 340,
            items: ['juling_dan'],
            reputation: 50,
            attrs: { 道心: 3, 魅力: 2 },
            expPct: 0.18,
            counter: { flex_wins: 1 },
          },
        },
      },
    ],
  },

  // 2. 寒潭月魄 · 太阴涤脉
  {
    id: 'gw_f_taiyin_spring',
    title: '寒潭月魄 · 太阴涤脉',
    pool: 'wild',
    tier: 3,
    weight: 10,
    once: true,
    minRealm: 1,
    maxRealm: 3,
    require: 'gender == "女"',
    text: '望月之夜，你穿行青崖谷北侧幽涧，拨开垂藤后忽见一汪澄澈如镜的孤峰寒潭。满天月华垂落潭心，凝作丝丝缕缕银白月魄沉入水底。\n\n此地阴寒彻骨，男修阳刚气血入水便会激起寒毒反噬；唯独女修阴脉平和，恰可借这一潭太阴月魄洗涤经脉暗垢。',
    choices: [
      {
        label: '催动阴寒本源灵根，鲸吞满潭月魄入髓',
        hint: '太阴/冰/水灵根专属',
        require: 'char.rootId == "taiyin" || char.rootId == "bing" || char.rootId == "shui"',
        requireHint: '需太阴灵根、冰灵根或水灵根方可尽纳月魄本源',
        outcome: {
          text: '你足尖点水沉入潭心，体内{root}与满潭月魄一触即合！银白寒流顺着十二正经周流不息，非但毫无冻伤之苦，反而将积年吐纳留下的丹毒杂质一扫而空。\n\n破晓起身时，潭底还静静躺着一块凝结成形的寒潭玄冰髓。',
          effects: {
            expPct: 0.42,
            items: ['bihai_xuanbing', 'qingxin_dan'],
            attrs: { 神识: 4, 根骨: 3, 道心: 3 },
            lawId: 'star',
            lawExp: 45,
            demon: -15,
            lifespan: 20,
          },
        },
      },
      {
        label: '散去护体真元，入潭盘坐涤脉一夜',
        hint: '根骨与道心检定',
        roll: {
          p: 0.50,
          attrs: { 根骨: 0.013, 道心: 0.013 },
          success: {
            text: '刺骨寒意初时扎得经脉生疼，你守定灵台一寸寸引月华游走周天。待后半夜寒极生温，识海澄明如洗，连带潭底一块寒潭玄冰髓也收入囊中。',
            effects: {
              expPct: 0.30,
              items: ['bihai_xuanbing'],
              attrs: { 神识: 3, 根骨: 2, 道心: 2 },
              demon: -12,
            },
          },
          fail: {
            text: '子时寒潮骤盛，你经脉微僵不敢久留，及时跃上潭岸运功驱寒。虽耗去几分气血，神识仍在月魄浸润下清亮了不少。',
            effects: {
              hpStd: -20,
              expPct: 0.18,
              attrs: { 神识: 2, 道心: 2 },
              demon: -6,
            },
          },
        },
      },
      {
        label: '立于潭畔青石，以玉瓶采撷月华寒露',
        hint: '顺势而取',
        outcome: {
          text: '你不贸然涉险，只在潭畔盘坐吐纳，将水面浮起的三缕太阴寒露收入玉瓶，配合清心吐纳炼化一夜，心头躁火尽去。',
          effects: {
            expPct: 0.22,
            items: ['qingxin_dan', 'juling_dan'],
            attrs: { 神识: 2, 悟性: 2 },
            demon: -10,
          },
        },
      },
    ],
  },

  // 3. 雪峰女冠 · 煮雪论剑
  {
    id: 'gw_f_sword_sisters',
    title: '雪峰女冠 · 煮雪论剑',
    pool: 'world',
    tier: 3,
    weight: 10,
    once: true,
    minRealm: 1,
    maxRealm: 4,
    require: 'gender == "女"',
    text: '东岭风雪封山，你在半山残亭避雪时，见一名身披素灰道氅的紫霄剑阁女冠正架着泥炉煮雪烹茶，膝上横着一口古朴霜剑。\n\n见你独自顶风雪赶路，她推过一盏热茶，淡然道：「世间体修悍匪与世家男修，动辄仗着气血蛮力压人兵刃。我辈女修腕力不必与他们硬拼——剑走毫厘、截脉卸千钧，才是破重锤的正法。」',
    choices: [
      {
        label: '起身抱剑，请女冠在雪坪赐教三式',
        hint: '斗法',
        combat: {
          enemy: 'cultivator',
          matchRealm: 'player',
          scaleMult: 1.08,
          nonLethal: true,
          displayName: '紫霄剑阁游历女冠',
          win: {
            text: '漫天飞雪中，她连出三记重劈试你下盘，你现学现用，剑尖斜贴她剑脊七寸悄然一引，竟将千钧剑势卸入亭外积雪！\n\n女冠收剑入鞘，眼底掠过赞许：「一点就透，好悟性。」临别赠你一枚剑魄通明丹，雪地上两行剑痕久久未消。',
            effects: {
              lawId: 'sword',
              lawExp: 55,
              items: ['jianyi_dan'],
              attrs: { 悟性: 3, 道心: 3, 根骨: 2 },
              expPct: 0.28,
              reputation: 40,
            },
          },
          lose: {
            text: '她剑尖轻颤，只用三成腕力便封死了你三次变招，却在收势时慢了一拍，叫你看清了「截脉卸力」的落点。她留下一张剑意封灵符，踏雪远去。',
            effects: {
              lawId: 'sword',
              lawExp: 35,
              items: ['jianqi_fu'],
              attrs: { 悟性: 3, 道心: 2 },
              expPct: 0.20,
            },
          },
        },
      },
      {
        label: '添柴煮雪，静听她拆解截脉卸力的剑理',
        hint: '上前探问',
        outcome: {
          text: '炉水沸响，她以枯枝在雪地上画出人身气血换劲的三处迟滞关窍。你听了一宿，过往与重兵修士交手时的滞涩豁然贯通，临行还获赠一枚剑意封灵符。',
          effects: {
            lawId: 'sword',
            lawExp: 45,
            items: ['jianqi_fu'],
            attrs: { 悟性: 3, 神识: 2, 道心: 2 },
            expPct: 0.22,
            demon: -8,
          },
        },
      },
      {
        label: '拿出百块灵石添置炭火干粮，共话五域女修见闻',
        hint: '花费 100 灵石',
        require: 'stones >= 100',
        requireHint: '身上灵石不足 100',
        cost: { stones: 100 },
        outcome: {
          text: '你取出灵石与随身酒食相待，两人围炉夜话至天明。她不仅将紫霄剑阁外游总结的破力剑诀倾囊相授，还将一枚备用的剑魄通明丹留与你护道。',
          effects: {
            lawId: 'sword',
            lawExp: 50,
            items: ['jianyi_dan'],
            attrs: { 悟性: 3, 气运: 2, 道心: 2 },
            reputation: 30,
          },
        },
      },
    ],
  },

  // 4. 河洛深宅 · 内帏奇毒
  {
    id: 'gw_f_noble_matriarch',
    title: '河洛深宅 · 内帏奇毒',
    pool: 'world',
    tier: 3,
    weight: 9,
    once: true,
    minRealm: 1,
    maxRealm: 3,
    require: 'gender == "女"',
    text: '途经河洛大族聚居的郑邑时，一名大宅老嬷嬷焦急拦下你：府上掌印老夫人怪病缠身多日，内帏深宅严禁外姓男修入内诊视，重金礼聘过路女修入府一观。\n\n你随她步入重重锦帐，刚近榻前，便嗅出床头安神百合香灰底下混着一丝甜腻腐气——分明是二房有人暗下「蚀脉阴散」，想熬死老夫人夺走族中灵田印信。',
    choices: [
      {
        label: '当场探脉辨清毒源，运功替老夫人逼出阴散',
        hint: '神识与悟性检定',
        roll: {
          p: 0.48,
          attrs: { 神识: 0.014, 悟性: 0.014 },
          success: {
            text: '你指尖真元渡入老夫人腕脉，将盘踞心脉的蚀脉阴散一缕缕逼入银盆化作黑水，顺手揭开香炉夹层取出毒粉铁证。\n\n老夫人苏醒后雷霆震怒，当夜肃清二房内鬼，命老嬷嬷双手奉上厚重谢仪与珍藏的冰肌驻颜丹。',
            effects: {
              stones: 520,
              items: ['zhuyan_dan', 'qiannian_lingcao'],
              attrs: { 神识: 3, 悟性: 2 },
              lawId: 'pill',
              lawExp: 28,
              reputation: 55,
              karma: 15,
            },
          },
          fail: {
            text: '这味阴散纠缠日久，你费尽心力先护住老夫人心脉不失，开出清毒方子交予老嬷嬷，收下一笔诊金稳步离府。',
            effects: {
              stones: 260,
              items: ['jiexin_dan'],
              attrs: { 神识: 2, 道心: 2 },
              karma: 8,
            },
          },
        },
      },
      {
        label: '暗换香灰按兵不动，入夜替老夫人擒拿内鬼',
        hint: '斗法',
        combat: {
          enemy: 'rogue',
          matchRealm: 'player',
          scaleMult: 1.05,
          displayName: '二房买通的潜府毒修',
          win: {
            text: '三更时分，一名黑衣毒修潜入内室欲补最后一剂猛药，被你从屏风后暴起一掌震碎毒囊！人赃并获之下二房百口莫辩，老夫人重谢你五百余灵石与内库宝丹。',
            effects: {
              stones: 580,
              items: ['zhuyan_dan', 'juling_dan'],
              attrs: { 道心: 3, 神识: 2 },
              reputation: 65,
              karma: 14,
            },
          },
          lose: {
            text: '那毒修见势不妙炸开毒烟破窗而逃，虽未留住活口，却也彻底断了二房下毒的念想。老夫人感念救命之恩，照旧奉上诊金与解毒灵丹。',
            effects: {
              hpStd: -22,
              stones: 240,
              items: ['jiexin_dan'],
              attrs: { 神识: 2 },
            },
          },
        },
      },
      {
        label: '悄悄点破香炉蹊跷，收下诊金由侧门离去',
        hint: '谨慎退避',
        outcome: {
          text: '高门深宅的骨肉官司最是缠人。你只将香炉夹层指给贴身老嬷嬷看，收下应得诊金便从角门飘然离去，不沾半分门阀是非。',
          effects: {
            stones: 340,
            items: ['peiyuan_dan', 'qingxin_dan'],
            attrs: { 道心: 3, 悟性: 2 },
            expPct: 0.18,
          },
        },
      },
    ],
  },

  // 5. 古刹听雨 · 居士问心
  {
    id: 'gw_f_fanyu_lotus',
    title: '古刹听雨 · 居士问心',
    pool: 'sect',
    tier: 3,
    weight: 12,
    once: true,
    minRealm: 0,
    maxRealm: 3,
    require: 'gender == "女" && sect() == "fanyu_chan"',
    text: '秋雨连绵，南泽云山雾气漫过梵雨古寺后院的残荷池。你作为寺中带发修行的女居士，正在西院净舍温习禅门吐纳，守灯六十载的静慈老尼缓步走入雨亭。\n\n「前院武僧以铁棍降魔，那是刚猛法；我辈女子在古刹修行，当学池中莲台承雨——千点急雨打叶，根在泥下纹丝不动。」老尼拨亮青灯，考较你近日禅心。',
    choices: [
      {
        label: '临池端坐听雨一夜，应答老尼三句问心机锋',
        hint: '道心与悟性检定',
        roll: {
          p: 0.50,
          attrs: { 道心: 0.015, 悟性: 0.012 },
          success: {
            text: '雨声由密转疏，你将入世历练的杀伐与慈悲逐一剖开作答。天明雨歇时，老尼含笑颔首，以指尖佛光为你洗去识海阴霾，并记下一大笔门户功绩。',
            effects: {
              contribution: 180,
              attrs: { 道心: 5, 神识: 3, 悟性: 2 },
              lawId: 'karma',
              lawExp: 32,
              expPct: 0.30,
              demon: -20,
            },
          },
          fail: {
            text: '第三问卡在胸口未能尽解，老尼也不点破，只嘱你再听三年山雨。即便如此，一夜静坐仍令你心魔消减、修为精进。',
            effects: {
              contribution: 95,
              attrs: { 道心: 3, 悟性: 2 },
              expPct: 0.18,
              demon: -12,
            },
          },
        },
      },
      {
        label: '替西院誊录受潮古经，借檀墨磨砺定力',
        hint: '静观其变',
        outcome: {
          text: '你在青灯下端坐七日，一笔一画将三卷受潮《金刚伏魔禅》旁注誊抄清楚。墨香混着雨气入心，老尼赠你两瓶清修丹药，心头澄澈无尘。',
          effects: {
            contribution: 150,
            items: ['qingxin_dan', 'peiyuan_dan'],
            attrs: { 道心: 4, 根骨: 2 },
            expPct: 0.24,
            demon: -15,
            karma: 12,
          },
        },
      },
      {
        label: '步入雨幕演练禅门桩功，以绵密秋雨淬体',
        hint: '凝神查探',
        outcome: {
          text: '你赤足立在庭前青石上，任秋雨浇透衣衫，运转护体禅功将每一滴寒雨化开。柔韧气机贯通四肢百骸，连带寿元根基也厚实了一分。',
          effects: {
            contribution: 135,
            attrs: { 根骨: 4, 道心: 3 },
            expPct: 0.26,
            lifespan: 12,
          },
        },
      },
    ],
  },

  // 6. 沙海孤碑 · 女修证道录
  {
    id: 'gw_f_immortal_empress_stele',
    title: '沙海孤碑 · 女修证道录',
    pool: 'wild',
    tier: 4,
    weight: 11,
    once: true,
    minRealm: 3,
    maxRealm: 6,
    require: 'gender == "女"',
    text: '西陲沙州以西，一场黑沙暴削平了半座沙丘，露出一角深埋沙底的玄石洞府与半截孤碑。碑上古篆唯有女修阴柔灵机触碰方才显字：\n\n「吾生于边镇寒户，不依门阀，不托道侣，独行流沙四百载而证化神。后世女修至此，可入室观吾证道手迹。」洞门深处，一具守府古玉战傀正随封印开启缓缓抬首。',
    choices: [
      {
        label: '正面击破守府玉傀考校，入内室承接完整遗泽',
        hint: '斗法',
        combat: {
          enemy: 'iron_titan',
          matchRealm: 'player',
          scaleMult: 1.06,
          displayName: '守府古玉战傀',
          win: {
            text: '百招激战，你一剑点碎战傀胸口阵枢，石门轰然洞开。内室石榻干干净净，只留一卷刻在玄玉上的《孤沙证道录》、一枚法则残片与一瓶封存完好的古丹。\n\n读罢她一生独抗大漠风沙的笔迹，你只觉胸中道心浩荡，寿元与光阴感悟齐齐暴涨！',
            effects: {
              stones: 2800,
              items: ['faze_canpian', 'yuanying_dan'],
              lawId: 'time',
              lawExp: 85,
              attrs: { 道心: 6, 悟性: 4, 神识: 3 },
              expPct: 0.30,
              lifespan: 45,
              title: '孤沙证道',
            },
          },
          lose: {
            text: '古玉战傀防御惊人，你未能破门而入，却在交手间印证了碑上记载的古修运劲门道，退回沙丘时亦有所悟。',
            effects: {
              hpStd: -32,
              lawId: 'time',
              lawExp: 35,
              attrs: { 道心: 3, 悟性: 2 },
              expPct: 0.15,
            },
          },
        },
      },
      {
        label: '不惊动内室战傀，在孤碑前盘坐七日参悟碑文',
        hint: '凝神查探',
        outcome: {
          text: '大漠日升月落，你在孤碑前静坐七日，将碑阴记载的化神敛魂之术逐字揣摩透彻，又从碑缝沙砾中拾得西陲磁砂与一枚冰心雪莲丹。',
          effects: {
            items: ['bingxin_dan', 'xingchen_sha'],
            lawId: 'time',
            lawExp: 65,
            attrs: { 道心: 5, 悟性: 4 },
            expPct: 0.25,
            demon: -20,
            lifespan: 30,
          },
        },
      },
      {
        label: '扶正风蚀孤碑，以清泉三盏敬前辈风骨',
        hint: '仗义出手',
        outcome: {
          text: '你运起真元将半倾的石碑端正扶稳，倾出三盏清水洒在黄沙碑座前。水迹渗入石缝，底座暗匣悄然弹开，露出一枚温润如初的养神玉清丹与古修遗石。',
          effects: {
            stones: 1800,
            items: ['yangshen_dan'],
            lawId: 'karma',
            lawExp: 55,
            attrs: { 道心: 5, 气运: 4 },
            karma: 20,
            lifespan: 35,
          },
        },
      },
    ],
  },

  /* ===================== 二、男修专属奇遇（6 条） ===================== */

  // 7. 荒驿红袖 · 画皮迷局
  {
    id: 'gw_m_painted_skin',
    title: '荒驿红袖 · 画皮迷局',
    pool: 'wild',
    tier: 3,
    weight: 10,
    once: true,
    minRealm: 0,
    maxRealm: 2,
    require: 'gender == "男"',
    text: '夜雨滂沱，你在荒山废驿生火避雨。半掩的木门忽被推开，一名红袖微湿的貌美女子抱琴怯生生走入，自称商队遭劫走散，挨到火堆旁替你斟上一盏热酒：「荒山夜冷，公子可愿同奴家共饮一杯暖身？」\n\n火光摇晃间，你瞥见屋外暴雨竟未打湿她鞋尖半分，酒香底下更藏着一缕勾魂夺魄的甜腥异气。',
    choices: [
      {
        label: '一眼看破画皮幻相，暴起拔刃斩妖除祟',
        hint: '需道心或神识 ≥ 14 · 斗法',
        require: '道心 >= 14 || 神识 >= 14',
        requireHint: '需道心 ≥ 14 或神识 ≥ 14 方能一眼看破幻相',
        combat: {
          enemy: 'rogue',
          matchRealm: 'player',
          scaleMult: 1.06,
          displayName: '荒驿画皮幻祟',
          win: {
            text: '不等她酒盏递近，你眸光一冷，反手一记真元劈碎酒壶！红袖美人尖啸一声现出枯爪原形，十余合便被你斩于火堆旁。\n\n剖开妖躯取出一枚温热妖兽内丹，又在驿站后院枯井下翻出前几名遇害散修遗落的灵石袋，雨夜顿时清净下来。',
            effects: {
              stones: 380,
              items: ['yaoshou_neidan', 'peiyuan_dan'],
              attrs: { 道心: 4, 神识: 3 },
              expPct: 0.28,
              karma: 12,
            },
          },
          lose: {
            text: '那幻祟见伎俩败露，喷出一团腥雾抓伤你肩头，撞破漏窗遁入黑林。你守着火堆调息至天明，对荒野红粉陷阱愈发警惕。',
            effects: {
              hpStd: -24,
              attrs: { 道心: 2, 神识: 2 },
            },
          },
        },
      },
      {
        label: '暗扣护身兵刃，假意接盏试探虚实',
        hint: '道心与神识检定',
        roll: {
          p: 0.46,
          attrs: { 道心: 0.015, 神识: 0.015 },
          success: {
            text: '你接盏不饮，趁她倾身靠近的刹那突然扣住她脉门，真元轰然吐出！幻祟猝不及防受创，丢下内丹与一只抢来的储物袋狼狈逃入雨幕。',
            effects: {
              stones: 320,
              items: ['yaoshou_neidan'],
              attrs: { 道心: 3, 神识: 2 },
              expPct: 0.22,
            },
          },
          fail: {
            text: '那酒气钻鼻即迷，你神魂恍惚一瞬，已被妖爪按上胸口吸去一截精元灵力，幸而咬破舌尖剧痛惊醒才将它逼退！',
            effects: {
              hpStd: -30,
              mpStd: -25,
              demon: 6,
              attrs: { 神识: 1 },
            },
          },
        },
      },
      {
        label: '贪图温香软玉，接过热酒一饮而尽',
        hint: '驻足小憩',
        outcome: {
          text: '热酒入喉化作彻骨寒丝，眼前红袖美人顷刻变成一张青面枯皮！待你拼死震碎衣襟挣脱幻境时，体内精元已被吸去小半，连腰间灵石袋也被摸走一截，惊出一身冷汗。',
          effects: {
            hpStd: -38,
            mpStd: -35,
            stones: -60,
            demon: 10,
            attrs: { 道心: 1 },
          },
        },
      },
      {
        label: '抱剑移坐门边风口，冷言谢绝酒水直到天明',
        hint: '谨慎退避',
        outcome: {
          text: '你连火堆都让了出来，抱剑守在檐口冷风处，神识寸步不离。那女子枯坐半宿讨不到半点破绽，五更前化作黑烟悄然散去，草堆里倒露出一只前人遗落的钱袋。',
          effects: {
            stones: 150,
            attrs: { 道心: 3 },
            expPct: 0.16,
            demon: -5,
          },
        },
      },
    ],
  },

  // 8. 雁门烽火 · 摔碗赴阵
  {
    id: 'gw_m_frontier_wine',
    title: '雁门烽火 · 摔碗赴阵',
    pool: 'world',
    tier: 3,
    weight: 10,
    once: true,
    minRealm: 1,
    maxRealm: 4,
    require: 'gender == "男"',
    text: '北境雁门关外朔风如刀，外堡火盆旁蹲着十几个满身伤疤的边军老刀客，正在出关夜袭前分喝烈性烧刀子。\n\n独眼校尉见你一身阳刚气机行路至此，反手抛来一只粗陶大碗：「关外的风专刮软骨头！这位道兄看着是个痛快汉子，敢不敢干了这碗烧刀子，随老子出堡砍翻那伙劫粮马匪？」',
    choices: [
      {
        label: '仰脖饮尽摔碎陶碗，随边军铁骑乘夜出堡冲阵',
        hint: '斗法',
        combat: {
          enemy: 'blade_rogue',
          matchRealm: 'player',
          scaleMult: 1.08,
          displayName: '关外劫粮悍匪头目',
          win: {
            text: '烈酒入腹如火烧穿胸膛，你随众刀客踏雪突袭马匪营帐，正面三合劈翻那名凶悍头目！\n\n凯旋回堡时众卒齐声喝彩，独眼校尉把缴获的灵石与一粒军中珍藏的锻骨龙象丹拍进你怀里，一身煞气尽化作刚猛战意。',
            effects: {
              stones: 520,
              items: ['duangu_dan'],
              attrs: { 根骨: 4, 道心: 4 },
              expPct: 0.30,
              reputation: 65,
              karma: 15,
            },
          },
          lose: {
            text: '关外悍匪凶悍异常，你在乱军中硬扛数刀掩护伤卒撤回外堡。虽负了伤，一身筋骨与道心却在生死血火里打磨得愈发坚韧。',
            effects: {
              hpStd: -28,
              attrs: { 根骨: 3, 道心: 3 },
              expPct: 0.18,
              reputation: 25,
            },
          },
        },
      },
      {
        label: '连干三碗烈酒，以阳刚真元替众卒淬亮战刀',
        hint: '仗义出手',
        outcome: {
          text: '你连饮三碗烧刀子，并指抹过十余口边军横刀，替他们封入一缕破甲锐气。众刀客大喜过望，校尉回赠你一瓶碧血生肌丹与一块铜谷玄铁，胸中豪气激荡，积郁心魔一扫而空。',
          effects: {
            items: ['bixue_dan', 'xuantie'],
            attrs: { 根骨: 3, 道心: 4 },
            expPct: 0.24,
            reputation: 45,
            karma: 12,
            demon: -10,
          },
        },
      },
      {
        label: '守在烽燧火盆旁同老卒夜话，揣摩军阵杀伐劲',
        hint: '驻足小憩',
        outcome: {
          text: '你添上一捆干柴，听老卒讲起雁门关下几十年死战搏命的省力刀法。军伍杀伐没有半分花架子，听罢令你对气血搏杀之道大有裨益。',
          effects: {
            attrs: { 根骨: 2, 道心: 3, 悟性: 2 },
            lawId: 'blood',
            lawExp: 32,
            expPct: 0.22,
          },
        },
      },
    ],
  },

  // 9. 铜谷地肺 · 纯阳锻骨
  {
    id: 'gw_m_pure_yang_furnace',
    title: '铜谷地肺 · 纯阳锻骨',
    pool: 'wild',
    tier: 3,
    weight: 10,
    once: true,
    minRealm: 1,
    maxRealm: 3,
    require: 'gender == "男"',
    text: '深入铜谷废弃矿道百丈之下，前方岩缝忽现赤红火光——竟是一处尚未枯竭的地肺纯阳火口！炽烈地火夹杂精金矿气喷薄而出。\n\n寻常修士沾之即伤，唯独男修气血阳刚，若敢以肉身为锤砧引火入脉，便是一场脱胎换骨的纯阳造化。',
    choices: [
      {
        label: '催动至阳刚烈灵根，鲸吞地肺真火入髓锻骨',
        hint: '太阳/火/雷/金灵根专属',
        require: 'char.rootId == "taiyang" || char.rootId == "huo" || char.rootId == "lei" || char.rootId == "jin"',
        requireHint: '需太阳、火、雷或金灵根方可鲸吞地肺真火',
        outcome: {
          text: '你长啸一声踏上火口青岩，体内{root}轰然运转，将狂暴地肺纯阳火尽数扯入骨髓！周身骨骼发出炒豆般的爆鸣，暗伤尽愈，出矿时一拳便在铁壁上留下寸许深印。',
          effects: {
            expPct: 0.42,
            items: ['duangu_dan', 'chiyang_shi'],
            attrs: { 根骨: 5, 道心: 3 },
            lawId: 'pill',
            lawExp: 42,
            lifespan: 20,
            heal: 1,
          },
        },
      },
      {
        label: '赤膊盘坐火口三丈处，咬牙引三缕地火淬炼大筋',
        hint: '根骨与道心检定',
        roll: {
          p: 0.48,
          attrs: { 根骨: 0.014, 道心: 0.012 },
          success: {
            text: '汗水刚渗出皮肤便化作白汽，你死守牙关撑过三轮火潮冲刷，筋骨坚韧度硬生生拔高一截，顺手撬走火口旁伴生的赤阳炎石与玄铁。',
            effects: {
              expPct: 0.30,
              items: ['chiyang_shi', 'xuantie'],
              attrs: { 根骨: 4, 道心: 2 },
              lifespan: 10,
            },
          },
          fail: {
            text: '第三缕地火骤然暴涨，灼得你经脉火辣生疼，你果断翻身退开火口。虽受了些火毒灼伤，体魄仍在烈焰熬打下结实了几分。',
            effects: {
              hpStd: -26,
              expPct: 0.18,
              attrs: { 根骨: 2, 道心: 2 },
            },
          },
        },
      },
      {
        label: '不拿肉身犯险，借地肺余火温养器物并采掘炎石',
        hint: '顺势而取',
        outcome: {
          text: '你守在火道外围，借纯阳地火烘去随身铁器杂质，再凿下两块成色极佳的赤阳炎石与一块玄铁揣入囊中。',
          effects: {
            items: ['chiyang_shi', 'chiyang_shi', 'xuantie'],
            attrs: { 根骨: 2, 悟性: 2 },
            expPct: 0.18,
          },
        },
      },
    ],
  },

  // 10. 芦洲暗舫 · 诱饵反杀
  {
    id: 'gw_m_black_market_setup',
    title: '芦洲暗舫 · 诱饵反杀',
    pool: 'world',
    tier: 3,
    weight: 10,
    once: true,
    minRealm: 1,
    maxRealm: 3,
    require: 'gender == "男"',
    text: '暮霭笼罩芦洲水荡，一艘乌篷小舫忽然从芦苇丛中斜刺里撞出。船头一名衣衫凌乱的船娘哭喊着求救，说幼弟在舱内受了重伤，苦求过路壮士登船帮把手。\n\n你神识往水面下一掠，立刻察觉这空舫吃水深得反常——船底分明倒扣着四名含着芦管、手握分水刺的水寇暗桩，专拿好出风头的男修当肥羊宰！',
    choices: [
      {
        label: '假意跨上船头，真元贯脚震穿船板反杀伏匪',
        hint: '斗法',
        combat: {
          enemy: 'herb_thief',
          matchRealm: 'player',
          scaleMult: 1.10,
          displayName: '芦洲设局水寇头目',
          win: {
            text: '你一步踏上船头，不等舱内悍匪扑出，脚下真元轰然炸穿乌篷船底！水下四名水鬼当场被震晕浮起，舱内冲出的水寇头目也被你三招放翻，整船黑吃黑攒下的脏款尽归你手。',
            effects: {
              stones: 540,
              items: ['juling_dan', 'biling_yu'],
              attrs: { 神识: 3, 道心: 3 },
              expPct: 0.26,
              reputation: 50,
            },
          },
          lose: {
            text: '水寇借芦荡暗桩洒出石灰毒网，你震断渔网踏苇抽身，虽挨了一记冷镖，却也没叫这伙水匪讨着半分便宜。',
            effects: {
              hpStd: -25,
              attrs: { 神识: 2, 道心: 2 },
            },
          },
        },
      },
      {
        label: '隔水喝破船底四名水鬼行藏，逼整船贼寇交买命钱',
        hint: '神识与道心检定 · 失手斗法',
        roll: {
          p: 0.50,
          attrs: { 神识: 0.015, 道心: 0.012 },
          success: {
            text: '你负手立在堤岸上，随手一颗石子打断船底伸出的芦管：「水下四位憋得不难受么？舱里那位也一并出来罢。」\n\n满船贼寇骇然变色，当你乃深不可测的老手，忙不迭将舱底四百余灵石与丹符双手奉上求饶。',
            effects: {
              stones: 460,
              items: ['peiyuan_dan', 'shenxing_fu'],
              attrs: { 神识: 3, 悟性: 2 },
              reputation: 35,
            },
          },
          fail: {
            text: '舱内头目见行迹败露，索性恶向胆边生，呼哨一声率众硬扑上岸！',
            combat: {
              enemy: 'herb_thief',
              matchRealm: 'player',
              scaleMult: 1.10,
              displayName: '狗急跳墙的水寇头目',
              win: {
                text: '岸上没了水势遮掩，这伙水寇更是破绽百出，顷刻被你打得抱头鼠窜，留下满地灵石赃物。',
                effects: {
                  stones: 480,
                  items: ['juling_dan'],
                  attrs: { 道心: 3, 根骨: 2 },
                },
              },
              lose: {
                text: '对方人数众多，你且战且退撤回官道，暗记下这处芦荡水道。',
                effects: {
                  hpStd: -24,
                  attrs: { 神识: 2 },
                },
              },
            },
          },
        },
      },
      {
        label: '弹指震裂船橹示警，不入窄舱险地径直远去',
        hint: '谨慎退避',
        outcome: {
          text: '行走江湖，君子不立危墙之下。你屈指一弹震裂乌篷船尾木橹，在贼寇惊疑不定的目光中从容远去，心境波澜不惊。',
          effects: {
            attrs: { 神识: 3, 道心: 2 },
            expPct: 0.20,
            demon: -5,
          },
        },
      },
    ],
  },

  // 11. 罗汉堂前 · 铁棍锻体
  {
    id: 'gw_m_fanyu_staff',
    title: '罗汉堂前 · 铁棍锻体',
    pool: 'sect',
    tier: 3,
    weight: 12,
    once: true,
    minRealm: 0,
    maxRealm: 3,
    require: 'gender == "男" && sect() == "fanyu_chan"',
    text: '晨钟初歇，梵雨古寺罗汉堂前的青石坪上白雾翻涌。三十名赤膊武僧手执百斤铜谷玄铁棍齐声呼喝，棍风震得落叶悬空不坠。\n\n满背旧疤的首座武僧将一根碗口粗的熟铁齐眉棍抛进你怀里：「男儿入我梵雨罗汉堂，光会盘坐诵经镇不住山泽恶蛟！今日进棍阵走一遭，把虚浮灵气全砸进骨头里！」',
    choices: [
      {
        label: '踏入十八铁棍阵中，硬接首座武僧考校',
        hint: '斗法',
        combat: {
          enemy: 'cultivator',
          matchRealm: 'player',
          scaleMult: 1.06,
          nonLethal: true,
          displayName: '罗汉堂首座武僧',
          win: {
            text: '铁棍交击如闷雷滚过石坪！你沉腰立马硬接十余记重劈，反手一棍挑开阵门，震得首座武僧虎口微麻。\n\n满堂武僧轰然叫好，首座大笑拍着你肩头，赐下一粒寺藏锻骨龙象丹与两百点门户功绩！',
            effects: {
              contribution: 200,
              items: ['duangu_dan'],
              attrs: { 根骨: 5, 道心: 3 },
              expPct: 0.30,
              reputation: 40,
            },
          },
          lose: {
            text: '首座武僧一棍沉似一棍，第三十合将你震出白线之外。众师兄上前扶起你擦涂秘制药酒，一番硬砸下来，浑身筋骨反倒通透强健了一大截。',
            effects: {
              hpStd: -18,
              contribution: 110,
              items: ['bixue_dan'],
              attrs: { 根骨: 3, 道心: 2 },
              expPct: 0.20,
            },
          },
        },
      },
      {
        label: '双手执百斤铁棍，在晨雨中苦砸三千记伏魔桩',
        hint: '根骨与道心检定',
        roll: {
          p: 0.52,
          attrs: { 根骨: 0.015, 道心: 0.012 },
          success: {
            text: '从晨曦直砸到日影偏西，双臂酸麻如灌铅仍不肯停歇半息。最后一棍落下时气血轰鸣贯通脊柱，首座欣然赐下金刚护身符与培元丹嘉勉。',
            effects: {
              contribution: 160,
              items: ['jingang_fu', 'peiyuan_dan'],
              attrs: { 根骨: 4, 道心: 3 },
              expPct: 0.26,
              lifespan: 12,
            },
          },
          fail: {
            text: '两千余棍后双掌血泡尽破，你咬牙收桩调息，虽未满数，苦功亦实打实长在了自己筋骨上。',
            effects: {
              hpStd: -15,
              contribution: 95,
              attrs: { 根骨: 3, 道心: 2 },
              expPct: 0.18,
            },
          },
        },
      },
      {
        label: '演武后与众师兄互敷药酒，切磋护体禅门呼吸',
        hint: '上前探问',
        outcome: {
          text: '石坪演武散后，你与几名久驻罗汉堂的师兄对坐擦药，讨教挨重击时闭气卸力的法门，获赠护身符与疗伤丹，心头烦闷尽散。',
          effects: {
            contribution: 140,
            items: ['liaoshang_dan', 'jingang_fu'],
            attrs: { 根骨: 3, 道心: 3 },
            expPct: 0.22,
            demon: -12,
          },
        },
      },
    ],
  },

  // 12. 朔川残戟 · 战魂试脊
  {
    id: 'gw_m_general_broken_halberd',
    title: '朔川残戟 · 战魂试脊',
    pool: 'wild',
    tier: 4,
    weight: 11,
    once: true,
    minRealm: 3,
    maxRealm: 6,
    require: 'gender == "男"',
    text: '北境朔川深处的古冻原上，一杆丈二玄铁断戟笔直插在暗红冻土里——古籍残载，前朝一位镇北孤将在此死守孤隘，力竭战死而脊梁不弯。\n\n你才踏入十丈之内，冻原狂风骤止，一尊顶天立地的披甲残魂自断戟上显化，万钧铁血威压直砸你双肩，要试一试后世男儿的脊梁弯是不弯！',
    choices: [
      {
        label: '半步不退挺脊拔刃，与古将残魂正面酣战',
        hint: '斗法',
        combat: {
          enemy: 'crimson_sword',
          matchRealm: 'player',
          scaleMult: 1.08,
          nonLethal: true,
          displayName: '朔川不屈古将战魂',
          win: {
            text: '百余合硬碰硬的厮杀震裂百丈坚冰！最后一击落下，古将残魂仰天长笑，化作一道滚烫战意尽数灌入你脊骨，冻土下埋藏千年的古蛟血晶与剑魄通明丹破冰而出！',
            effects: {
              stones: 2800,
              items: ['longxue_jing', 'jianyi_dan'],
              lawId: 'blood',
              lawExp: 85,
              attrs: { 根骨: 6, 道心: 5 },
              expPct: 0.30,
              lifespan: 40,
              title: '铁脊战魂',
            },
          },
          lose: {
            text: '古将杀伐之气重若山岳，你虎口崩裂仍死战不跪。残魂收戟长叹，散去威压留下一缕纯粹战意没入你识海。',
            effects: {
              hpStd: -35,
              lawId: 'blood',
              lawExp: 38,
              attrs: { 根骨: 3, 道心: 3 },
              expPct: 0.16,
            },
          },
        },
      },
      {
        label: '单手紧握断戟寒铁，以一身气血硬扛万钧战意',
        hint: '根骨与道心检定',
        roll: {
          p: 0.48,
          attrs: { 根骨: 0.014, 道心: 0.014 },
          success: {
            text: '脚下冻土寸寸塌陷至膝，你腰背始终挺得笔直！三炷香后残戟发出一声清越龙吟，千年杀伐真意顺着掌心汇入丹田，戟下还露出一粒锻骨龙象丹。',
            effects: {
              stones: 2000,
              items: ['duangu_dan', 'xuantie'],
              lawId: 'sword',
              lawExp: 70,
              attrs: { 根骨: 5, 道心: 5 },
              expPct: 0.26,
              lifespan: 30,
            },
          },
          fail: {
            text: '寒铁反震之力震得你口角溢血，你仍撑到战意自然消散方才松手，筋骨在极限重压下坚凝了数分。',
            effects: {
              hpStd: -30,
              lawId: 'sword',
              lawExp: 32,
              attrs: { 根骨: 3, 道心: 2 },
              expPct: 0.15,
            },
          },
        },
      },
      {
        label: '倾出随身烈酒洒祭冻土，静观残戟古战纹',
        hint: '仗义出手',
        outcome: {
          text: '你解下酒囊倾洒于断戟之前，敬这位死守国土的无名先辈。狂暴煞气渐渐平息，戟身浮现出前朝战阵行气古纹，令你血海法则与道心大获进益。',
          effects: {
            stones: 1600,
            items: ['jianyi_dan'],
            lawId: 'blood',
            lawExp: 60,
            attrs: { 道心: 5, 悟性: 3 },
            karma: 20,
            demon: -18,
            lifespan: 25,
          },
        },
      },
    ],
  },

  /* ===================== 三、灵根天堑与宿命奇遇（6 条） ===================== */

  // 13. 测灵符黯 · 山门冷眼
  {
    id: 'gw_root_wuling_cold_eye',
    title: '测灵符黯 · 山门冷眼',
    pool: 'world',
    tier: 3,
    weight: 16,
    once: true,
    minRealm: 0,
    maxRealm: 0,
    require: '(char.rootId == "wuling" || char.rootId == "wulinggen" || char.rootId == "siling") && (char.sectId == null || char.sectId == "sanxiu")',
    text: '秋日临河选仙坪上旌旗招展，各派外门执事设案招徒。排在你前头的双灵根少年才按上测灵符便腾起三尺清光，引来满堂笑语礼遇。\n\n轮到你上前时，测灵符只在掌心泛起一团浑浊暗影。主案执事连眼皮都没抬，随手将你的号牌扫落尘土：「{root}，吐纳十年未必抵得上旁人一载，莫占着石阶挡路！」\n\n人群哄笑声里，场边老榆树下一名满手炉灰的青石老窑大匠磕了磕旱烟袋，朝你招手：「嫌灵根杂？老头子有座炼炭火窑缺人连守三天三夜，错一息便炸炉——你若熬得住，我替你写封旧友荐信。」',
    choices: [
      {
        label: '一言不发接过铁火钳，不眠不休守满三日炉火',
        hint: '耗损气血',
        outcome: {
          text: '三天三夜，炉口热浪烤裂嘴唇、铁钳磨穿掌心血泡，你硬是凭一股狠劲盯死每一丝火色起落，半点炭渣未偏。\n\n第四日清晨开窑，满炉灵炭晶莹如墨玉。老窑匠盯着你通红的双眼看了半晌，郑重取出一封盖着故交私印的荐信与一瓶引气丹塞进你手里：「仙门看灵根，炉火只看人心。拿着罢，日后投门户用得着！」',
          effects: {
            hpStd: -15,
            attrs: { 道心: 4, 悟性: 2 },
            expPct: 0.28,
            items: ['yinqi_dan'],
            flag: { 前辈荐信: true },
          },
        },
      },
      {
        label: '俯身拾起落灰号牌擦净，发誓只靠双手闯出一条野修路',
        hint: '审时度势',
        outcome: {
          text: '你弯腰捡起木牌揣进怀里，既未分辨半句，也未求旁人垂怜。走出选仙坪那刻，胸中那口闷气反倒凝作磐石般的定力——资质不如人，那便比旁人多熬十倍苦功。',
          effects: {
            stones: 90,
            attrs: { 道心: 5, 根骨: 2 },
            expPct: 0.30,
          },
        },
      },
      {
        label: '收拢掌心测灵符残灰，细细推演体内灵气散逸关窍',
        hint: '凝神查探',
        outcome: {
          text: '旁人只看符光亮不亮，你却盯着符纸烧焦的五道细纹出神，从中摸清了自家经脉换气最易漏灵的两处节点，回程还在山脚采得一株百年灵草。',
          effects: {
            items: ['lingcao'],
            attrs: { 悟性: 4, 神识: 3 },
            expPct: 0.25,
          },
        },
      },
    ],
  },

  // 14. 老窑暗格 · 五行化浊
  {
    id: 'gw_root_wuling_kiln_manual',
    title: '老窑暗格 · 五行化浊',
    pool: 'wild',
    tier: 3,
    weight: 14,
    once: true,
    minRealm: 0,
    maxRealm: 2,
    require: 'char.rootId == "wuling" || char.rootId == "siling"',
    text: '你在青石老窑深处一间坍塌的野修旧室避雨时，掌心驳杂的{root}灵气无意擦过窑壁五色釉砖——原本死寂的青、赤、黄、白、黑五块古砖竟同时微亮，咔嚓弹出一格石匣！\n\n匣中躺着半卷炭笔写就的《五行化浊手记》：百年前一位五灵根老散修苦思半生，发现单灵根虽快如孤箭，杂灵根却可按五行相生次序首尾相接，将经脉里的浊气硬生生磨成混元厚力！',
    choices: [
      {
        label: '依手记运转相生周天，化驳杂灵气为混元磨盘',
        hint: '凝神查探',
        outcome: {
          text: '你照着炭笔图示改换吐纳次序，平日里在丹田互相冲撞的几股杂气竟第一次顺畅咬合轮转！虽然行气依旧不算轻快，每一缕炼出的真元却比从前凝实厚重了数分。',
          effects: {
            lawId: 'chaos',
            lawExp: 45,
            attrs: { 悟性: 3, 道心: 3 },
            expPct: 0.25,
            items: ['peiyuan_dan'],
          },
        },
      },
      {
        label: '参透手记之余，继续摸索窑床底下的封灰铁匣',
        hint: '神识与气运检定',
        roll: {
          p: 0.50,
          attrs: { 神识: 0.014, 气运: 0.014 },
          success: {
            text: '你不仅将《五行化浊手记》悉数记熟，还顺着釉砖暗纹从窑底掘出那位老散修留给同病后人的遗泽——两百余块碎灵石与一瓶封蜡完好的聚灵丹！',
            effects: {
              lawId: 'chaos',
              lawExp: 45,
              attrs: { 悟性: 3, 道心: 3 },
              expPct: 0.25,
              stones: 280,
              items: ['juling_dan'],
            },
          },
          fail: {
            text: '窑底残砖塌落震伤手背，好在手记已牢牢刻入脑海，杂灵根相生轮转的关窍再无疑滞。',
            effects: {
              hpStd: -18,
              lawId: 'chaos',
              lawExp: 45,
              attrs: { 悟性: 3, 道心: 3 },
              expPct: 0.25,
            },
          },
        },
      },
    ],
  },

  // 15. 丹田闭塞 · 气血烘炉
  {
    id: 'gw_root_wulinggen_iron_body',
    title: '丹田闭塞 · 气血烘炉',
    pool: 'inner',
    tier: 4,
    weight: 16,
    once: true,
    minRealm: 0,
    maxRealm: 3,
    require: 'char.rootId == "wulinggen"',
    text: '闭关静室之中，伪灵根闭塞如铁石的苦楚再次袭来——辛辛苦苦引入体内的十成天地灵气，九成顺着毛孔散逸无踪，只剩一丝卡在胸腹间涨痛难忍。\n\n万籁俱寂里，你听见自己心脏如战鼓般沉重搏动，忽生一记狠念：既然丹田留不住外头清灵之气，索性将整具凡躯骨骼当作密闭铁炉，拿滚烫气血把那一丝灵气硬生生锻进骨髓深处！',
    choices: [
      {
        label: '逆转吐纳封死周身毛孔，以一身气血为炭重锻筋骨',
        hint: '审时度势',
        outcome: {
          text: '剧痛如万针攒刺百骸，你咬碎牙关一寸寸以血裹气、以骨锁灵！七日后睁开双眼，皮肤表面渗出一层腥黑杂质，原本漏气不止的肉身竟化作一口浑然一体的气血烘炉，寿元与根骨齐齐暴涨！',
          effects: {
            attrs: { 根骨: 6, 道心: 5 },
            lifespan: 25,
            expPct: 0.32,
            heal: 1,
          },
        },
      },
      {
        label: '猛催心头精血冲撞百骸暗窍，一鼓作气贯通血炉',
        hint: '根骨与道心检定',
        roll: {
          p: 0.52,
          attrs: { 根骨: 0.015, 道心: 0.014 },
          success: {
            text: '气血如洪流撞开十二处闭塞暗窍，无灵根之躯反倒修出了天灵根也羡慕不来的铜浇铁铸体魄，连血海杀伐真意也初窥门径！',
            effects: {
              attrs: { 根骨: 6, 道心: 5, 神识: 2 },
              lifespan: 25,
              expPct: 0.40,
              lawId: 'blood',
              lawExp: 38,
            },
          },
          fail: {
            text: '强冲暗窍震伤一处支脉，好在气血烘炉大势已成，根骨道心与寿元依旧实打实涨了一大截。',
            effects: {
              hpStd: -25,
              attrs: { 根骨: 6, 道心: 5 },
              lifespan: 25,
              expPct: 0.22,
            },
          },
        },
      },
    ],
  },

  // 16. 古墟灵髓 · 涤脉洗根
  {
    id: 'gw_root_xisui_spring',
    title: '古墟灵髓 · 涤脉洗根',
    pool: 'wild',
    tier: 4,
    weight: 13,
    once: true,
    minRealm: 2,
    maxRealm: 5,
    require: 'char.rootId == "wuling" || char.rootId == "siling" || char.rootId == "wulinggen"',
    text: '深入一处前朝塌陷古墟地缝时，你在百丈岩层下撞见一方白玉石池。钟乳石尖每隔数载滴落一滴温润如玉的地脉灵髓，池畔石刻写明此乃古修专为驳杂闭塞灵根所辟的「涤脉池」。\n\n然而通往玉池的石桥正中，一具高达丈余的古修机关傀已随你的脚步亮起赤红阵纹，沉重铁拳轰然砸落！',
    choices: [
      {
        label: '全力击碎守池机关傀，入玉池涤尽经脉沉疴',
        hint: '斗法',
        combat: {
          enemy: 'ancient_puppet',
          matchRealm: 'player',
          scaleMult: 1.08,
          displayName: '守池古修机关傀',
          win: {
            text: '激斗数十合，你寻准机关傀换劲间隙一击轰碎其胸口铜枢！踏入白玉石池浸泡三日，温润灵髓渗入四肢百骸，困锁你半生的经脉滞涩寸寸剥落，池畔石龛里还封着一瓶罕世洗髓涤脉灵液！',
            effects: {
              attrs: { 根骨: 5, 悟性: 4 },
              lifespan: 40,
              items: ['xisui_lingye', 'xisui_dan'],
              expPct: 0.32,
              flag: { 古墟涤脉: true },
            },
          },
          lose: {
            text: '古修机关傀铜皮铁骨，你硬拼数记未能闯过石桥，只能先退回地缝外调息，待战力精进再来讨教。',
            effects: {
              hpStd: -32,
              attrs: { 根骨: 2, 道心: 2 },
              expPct: 0.14,
            },
          },
        },
      },
      {
        label: '推演桥面古阵残纹暂困铁傀，趁隙入池涤脉',
        hint: '悟性与神识检定 · 失手斗法',
        roll: {
          p: 0.45,
          attrs: { 悟性: 0.014, 神识: 0.014 },
          success: {
            text: '你看出石桥地砖乃子母锁灵阵，数枚灵石打入阵眼便令那具机关傀僵立原地。你从容入池炼化地脉灵髓并收走池心凝成的一瓶洗髓涤脉灵液，连阵道感悟也深了一层！',
            effects: {
              attrs: { 根骨: 5, 悟性: 4 },
              lifespan: 40,
              items: ['xisui_lingye'],
              lawId: 'array',
              lawExp: 40,
              expPct: 0.28,
              flag: { 古墟涤脉: true },
            },
          },
          fail: {
            text: '残阵年久失修，刚一触碰反而彻底激怒了守池铁傀！',
            combat: {
              enemy: 'ancient_puppet',
              matchRealm: 'player',
              scaleMult: 1.08,
              displayName: '暴走的古修机关傀',
              win: {
                text: '退无可退之下你全力死战，硬生生拆散铁傀铜臂，跃入池中将地脉灵髓尽数炼化！',
                effects: {
                  attrs: { 根骨: 5, 悟性: 4 },
                  lifespan: 40,
                  expPct: 0.28,
                  flag: { 古墟涤脉: true },
                },
              },
              lose: {
                text: '铁傀重拳震塌半截石壁，你借烟尘掩护抽身撤出古墟，虽负了伤却保住根基不失。',
                effects: {
                  hpStd: -32,
                  attrs: { 根骨: 2, 道心: 2 },
                },
              },
            },
          },
        },
      },
    ],
  },

  // 17. 木秀于林 · 暗巷截杀
  {
    id: 'gw_root_tianling_envy',
    title: '木秀于林 · 暗巷截杀',
    pool: 'world',
    tier: 3,
    weight: 13,
    once: true,
    minRealm: 0,
    maxRealm: 2,
    require: 'char.rootId == "tianling" || char.rootId == "hundun"',
    text: '身怀万古难遇的「{root}」，你吐纳进境之快终究引来了有心人的忌惮。这夜你刚出坊市，巷口首尾同时落下四面封灵阵旗，三名黑衣死士持刃逼近。\n\n领头一人嗓音沙哑：「莫怪旁人心狠，要怪就怪你生了副叫各大世家寝食难安的绝世灵根——等你长成大树，这五域还有谁的活路？趁你羽翼未丰，今夜便请上路罢！」',
    choices: [
      {
        label: '放开无瑕本源真元，反手硬破困阵斩尽死士',
        hint: '斗法',
        combat: {
          enemy: 'blade_rogue',
          matchRealm: 'player',
          scaleMult: 1.12,
          displayName: '扼杀天骄的死士头目',
          win: {
            text: '他们只道你年浅境低，却不知{root}同阶真元之雄浑远胜常人！你全力催动气海，三拳两剑便震裂封灵阵旗，将死士头目当场格杀。\n\n收起对方丰厚买命悬赏与护道丹符，长街夜风吹散血腥——天骄之路，从来都是杀出来的。',
            effects: {
              stones: 560,
              items: ['zhuji_dan', 'huxin_fu'],
              attrs: { 道心: 5, 神识: 3 },
              expPct: 0.32,
              reputation: 70,
              counter: { faceslap_wins: 1 },
            },
          },
          lose: {
            text: '死士配合刁钻狠辣，你借{root}瞬间爆发的浑厚灵力震开一道缺口突围而出，从此深知木秀于林更须步步藏锋。',
            effects: {
              hpStd: -28,
              attrs: { 道心: 3, 神识: 2 },
              expPct: 0.16,
            },
          },
        },
      },
      {
        label: '引本源灵机倒灌阵旗，借阵力反噬逼问幕后黑手',
        hint: '悟性与神识检定',
        roll: {
          p: 0.50,
          attrs: { 悟性: 0.014, 神识: 0.014 },
          success: {
            text: '寻常封灵阵哪锁得住{root}的天地亲和？你逆引周遭灵气灌入阵角，四面阵旗轰然炸裂反伤死士！你顺势制住头目搜出买凶密金与丹符，令幕后世家投鼠忌器再不敢轻举妄动。',
            effects: {
              stones: 520,
              items: ['juling_dan', 'shenxing_fu'],
              attrs: { 神识: 4, 道心: 3, 气运: 2 },
              expPct: 0.26,
              reputation: 50,
            },
          },
          fail: {
            text: '死士果断引爆阵旗阻拦，你趁烟尘掠上屋脊脱身，顺手截下其中一人遗落的半袋灵石。',
            effects: {
              hpStd: -24,
              stones: 180,
              attrs: { 神识: 2, 道心: 2 },
              expPct: 0.15,
            },
          },
        },
      },
      {
        label: '震碎火符惊动巡城修士，敛去气息深藏不露',
        hint: '谨慎退避',
        outcome: {
          text: '你指尖弹碎一张赤火照明符，半座坊市瞬间警哨大作。三名死士不敢恋战仓皇退走，你亦换过衣衫隐入人流，将锋芒敛得滴水不漏。',
          effects: {
            attrs: { 神识: 3, 道心: 4 },
            expPct: 0.22,
            demon: -8,
          },
        },
      },
    ],
  },

  // 18. 五气朝元 · 混元初鸣
  {
    id: 'gw_root_wuling_ascend_resonance',
    title: '五气朝元 · 混元初鸣',
    pool: 'inner',
    tier: 5,
    weight: 18,
    once: true,
    minRealm: 4,
    maxRealm: 7,
    require: 'char.rootId == "wuling"',
    text: '洞府深处，踏入{realm}的元神静坐紫府。忽有一瞬，困扰你早年百载的金属锋锐、乙木绵长、玄水沉凝、离火暴烈、厚土浑重五道本源灵机，竟在识海上空首尾相衔，化作一轮五色圆融华盖！\n\n你霍然明悟：下三境时五行分散故而进境迟缓，世人便嗤笑五灵根为废材；殊不知修至高境参悟天地大道时，单灵根修士苦苦外求其余四行而不得，唯有你体内天生自具一方完整五行小乾坤——五气朝元之日，便是返本归混之时！',
    choices: [
      {
        label: '引胸中五气尽归紫府，证就混元大周天',
        hint: '凝神查探',
        outcome: {
          text: '五色华盖向内轰然坍缩，化作一缕混沌初开般的玄黄母气贯通元神！昔年山门前受尽的白眼与数百载苦熬，在这一刻尽数化作震古烁今的混元道果，寿元与混沌法则感悟扶摇直上！',
          effects: {
            lawId: 'chaos',
            lawExp: 160,
            attrs: { 道心: 8, 悟性: 5 },
            lifespan: 120,
            expPct: 0.35,
            demon: -30,
            title: '五气朝元',
          },
        },
      },
      {
        label: '五气轮转兼淬本命道兵，令身器同归混元',
        hint: '审时度势',
        outcome: {
          text: '你引五气朝元余韵一并灌入膝前本命法宝，五色道纹烙入器胎，本命法宝应声晋升一阶，元神亦稳稳踏入五气混元之境！',
          effects: {
            lawId: 'chaos',
            lawExp: 160,
            attrs: { 道心: 8, 悟性: 5 },
            lifespan: 120,
            artifactLevel: 1,
            expPct: 0.22,
            title: '五气朝元',
          },
        },
      },
    ],
  },
];
