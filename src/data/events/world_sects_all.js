/**
 * 九州十三宗门与阵营风云大合集（182 节点 · 全程 wsa_ 前缀）。
 * 覆盖全部十三宗门（每宗 14 节点：8 宗门专属日常/试炼/内政 + 3 跨宗阵营/九州风云 + 1 组三段式镇宗传承链）：
 * 1. 太玄剑宗 (taixuan)   2. 青云门 (qingyun)     3. 丹霞谷 (danxia)
 * 4. 天音寺 (tianyin)     5. 万象书院 (wanxiang)  6. 寒山道观 (hanshan)
 * 7. 万宝阁 (wanbao)      8. 万兽山 (wanshou)     9. 机关城 (jiguan)
 * 10. 血魔宗 (xuemo)      11. 合欢宗 (hehuan)     12. 幽冥鬼道 (youming)
 * 13. 散修联盟 (sanxiu)
 */
export const WORLD_SECTS_ALL = [
  /* ========================================================================
   * 一、太玄剑宗（taixuan · 14 节点）
   * 风味：清霜寒铁、剑骨孤傲、外峰内峰暗涌、北疆守山门、剑峰三段传承
   * ======================================================================== */
  {
    id: 'wsa_tx_01', title: '剑冢听鸣', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "taixuan"',
    text: '霜降之夜，你提着铁扫帚巡过剑冢南坡。万柄旧剑斜插在乱草与碎雪之间，大多早已锈成钝铁。\n\n子时刚过，石阶尽头忽然响起一线极细的清鸣——不是风吹剑鞘，是某柄断刃在雪下轻颤，连你腰间佩剑也跟着发烫。守冢老卒缩在石亭里烤火，连头也没抬：「听见了？别乱摸，剑冢里的东西，认主之前先认血。」',
    choices: [
      {
        label: '扒开积雪，用真元去碰那截断剑', hint: '根骨与道心检定 · 悟一线剑意',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 根骨: 0.012, 道心: 0.01 },
          success: {
            text: '霜雪之下露出一截三寸黑铁断锋。你真元甫一触及，一股冷冽如冰泉的剑意逆冲入臂，震开两处淤塞支脉，随后散作点点银屑归于泥土。',
            effects: { expPct: 0.14, lawExp: 18, lawId: 'sword', attrs: { 根骨: 2 }, contribution: 120 },
          },
          fail: {
            text: '那缕古剑残意过于凛冽，割得你掌心鲜血淋漓。老卒丢来一丸伤药，哼了一声：「筋骨未成，急什么。」',
            effects: { hp: -35, attrs: { 道心: 1 }, items: ['liaoshang_dan'], contribution: 50 },
          },
        },
      },
      {
        label: '原地坐下，静静听剑鸣', hint: '稳妥参悟 · 剑道与心境渐进',
        cost: { month: 1 },
        outcome: {
          text: '你不动手，只阖目听那声清鸣在霜风里起落三回。待鸡鸣破晓，残锋彻底沉寂，你识海里却多了一道极直的剑影。',
          effects: { exp: 260, lawExp: 12, lawId: 'sword', attrs: { 悟性: 2, 道心: 1 }, contribution: 90 },
        },
      },
      {
        label: '找守冢老卒喝酒，问断剑来历', hint: '知晓剑宗秘闻 · 省力得赠剑符',
        outcome: {
          text: '老卒独眼一亮，倒了半碗浊酒给你：「三百年前北境一战，那位师叔一剑断了血河，人没回来，剑自己飞回剑冢。」说罢塞给你一张发黄的剑符。',
          effects: { items: ['jianqi_fu'], attrs: { 悟性: 1 }, contribution: 70 },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_02', title: '寒台试锋', pool: 'sect', tier: 2, weight: 8, minRealm: 1,
    require: 'sect() == "taixuan"',
    text: '问剑峰西侧的寒石台终年覆着一层薄霜。内门师兄沈孤云背剑立在台心，袖口沾着刚从北坡斩落的松雪。\n\n他朝你扬了扬下巴：「听说你在外门把《青锋养剑诀》练到了圆满？玄衡的剑，不是对着空气比划出来的。上台接我三剑，赢了，这枚养剑丹归你；输了，替我抄十遍《剑戒》。」',
    choices: [
      {
        label: '拔剑上台，硬接他三剑', hint: '战斗 · 筑基剑修',
        cost: { month: 1 },
        combat: {
          enemy: 'cultivator',
          win: {
            text: '霜屑四溅，你硬借他第三剑的回劲挑落其剑穗。沈孤云收剑入鞘，罕见地勾了勾嘴角：「剑气不虚。来日内门大比，我等你。」',
            effects: { expPct: 0.18, contribution: 220, reputation: 25, attrs: { 根骨: 2 }, items: ['jianyi_dan'] },
          },
          lose: {
            text: '你只接住两剑，第三剑被震得虎口开裂，长剑脱手插进石缝。沈孤云将剑抛回给你：「腕力够，腰马浮了。」你老老实实抄完十遍《剑戒》，倒也理顺了不少剑理。',
            effects: { hp: -45, attrs: { 悟性: 2, 道心: 1 }, contribution: 80 },
          },
        },
      },
      {
        label: '用木剑上台，专打他换招的空当', hint: '悟性检定 · 以巧论锋',
        cost: { month: 1 },
        roll: {
          p: 0.5, attrs: { 悟性: 0.015, 神识: 0.008 },
          success: {
            text: '木剑虽断成两截，断口却恰恰点在沈孤云收势的肘弯。他愣了一息，拱手道：「受教了。玄衡多的是硬骨头，缺你这双看剑的眼。」',
            effects: { expPct: 0.16, lawExp: 20, lawId: 'sword', contribution: 200, attrs: { 悟性: 3 } },
          },
          fail: {
            text: '木剑甫一交击便被剑气削作漫天木屑，你连退五步才稳住下盘。沈孤云摇头：「小巧之技，遇上真杀招是要丢命的。」',
            effects: { hp: -30, attrs: { 根骨: 1 }, contribution: 60 },
          },
        },
      },
      {
        label: '不比了，请他教一套步法', hint: '谦逊求教 · 稳赚修为',
        outcome: {
          text: '沈孤云皱了皱眉，终究没为难你，随手在霜面上划出七个落脚点：「剑修可以认输，不能怕出剑。记住这步法，下月再来。」',
          effects: { exp: 320, attrs: { 道心: 1, 悟性: 1 }, contribution: 75 },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_03', title: '断祖剑痕', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "taixuan"',
    text: '北疆传回一具红漆剑匣，匣中静静躺着半截断裂的青铜古剑——据说是玄衡第三代掌门佩剑「寒江」的残刃。剑身断口参差，残留着一缕挥之不去的北境赤血凶戾。\n\n器堂长老正犯难：若以玄铁重铸，剑虽复形，却会抹去当年祖师临阵斩魔留下的那道无上剑痕；若留作残剑供奉，赤血凶戾又日夜侵蚀剑骨。',
    choices: [
      {
        label: '交出一块玄铁，帮器堂补剑', hint: '消耗玄铁 · 获重奖与剑道真意',
        cost: { item: 'xuantie', month: 1 },
        outcome: {
          text: '玄铁化液裹住断口，却刻意留出半寸古痕未曾遮盖。剑身忽然发出一声低沉嗡鸣，那缕百年赤血凶戾被生生逼出，化作青烟散去。器堂长老抚须赞叹不已。',
          effects: { contribution: 340, reputation: 35, lawExp: 28, lawId: 'sword', attrs: { 悟性: 3, 道心: 2 } },
        },
      },
      {
        label: '用自己的剑气磨掉剑上赤血凶戾', hint: '根骨与道心检定 · 险中悟道',
        cost: { month: 1 },
        roll: {
          p: 0.5, attrs: { 根骨: 0.012, 道心: 0.012 },
          success: {
            text: '你的剑气与祖师残意合流，如雪峰崩落般碾碎那缕赤血凶戾。断剑虽未复原，却映出一幅祖师一剑断江的残影，烙进你的脑海。',
            effects: { expPct: 0.22, lawExp: 32, lawId: 'sword', contribution: 260, attrs: { 根骨: 3 } },
          },
          fail: {
            text: '赤血凶戾反噬顺着经脉窜入肺腑，你咳出一口暗红淤血。长老急忙出手镇压，叹息着赐下清心丹助你稳神。',
            effects: { hp: -55, demon: 6, items: ['qingxin_dan'], contribution: 110 },
          },
        },
      },
      {
        label: '拓下剑痕，建议断剑原样供奉', hint: '守旧存真 · 悟性提升',
        outcome: {
          text: '「剑折犹锋，正是玄衡筋骨。」长老沉吟良久，采纳了你的提议，将断剑悬于剑阁正梁，并许你留存那份剑痕拓本。',
          effects: { contribution: 180, attrs: { 悟性: 3, 道心: 2 }, exp: 420 },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_04', title: '外峰与内峰', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "taixuan" && char.sectRank >= 1',
    text: '护脉大阵下的洗脉寒泉每逢冬至才开三日，泉水能涤去经脉杂质、温养灵根。可今年名额刚贴出，外门七峰便炸了锅：三十个席位，内峰世家子弟竟占去二十四席。\n\n外峰几名寒门师弟攥着剑柄堵在执事堂台阶下，内峰领头的赵铭却冷笑连连：「寒泉按本事分座，弱者占着泉眼，不是糟蹋灵脉？」',
    choices: [
      {
        label: '提议摆擂台，按输赢分名额', hint: '战斗 · 孤鸿剑修',
        cost: { month: 1 },
        combat: {
          enemy: 'sword_rogue', displayName: '内峰弟子',
          win: {
            text: '你在碎雪里连胜内峰三名好手，剑尖垂地，无人再敢言声。戒律长老闻讯出面，当场划出十个寒门席位，外峰弟子看你的眼神从此不同。',
            effects: { contribution: 300, reputation: 45, karma: 15, attrs: { 道心: 3, 根骨: 2 }, flag: { 洗剑公道: true } },
          },
          lose: {
            text: '内峰底蕴终究深厚，你拼至灵力枯竭败下阵来。可外峰弟子扶起你时齐声叫好，戒律堂见群情激愤，亦勉强匀出五席。',
            effects: { hp: -60, injury: 1, reputation: 25, contribution: 140, attrs: { 道心: 3 } },
          },
        },
      },
      {
        label: '暗查执事堂账本，交给戒律堂', hint: '神识与魅力检定 · 以规制衡',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 神识: 0.012, 魅力: 0.01 },
          success: {
            text: '三日前几笔来路不明的灵石贿赂被你一并翻出。执事堂主事被罚去思过崖面壁三年，寒泉重开公试，长老另赏你三百灵石，从此对你青眼有加。',
            effects: { contribution: 280, reputation: 35, stones: 300, attrs: { 神识: 2, 悟性: 2 } },
          },
          fail: {
            text: '账册早已被人誊改得天衣无缝，你反被赵铭倒打一耙，斥为挑动同门内斗，只得自认晦气退场。',
            effects: { contribution: -40, reputation: -10, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '两边都不帮，去后山溪边磨剑', hint: '独善其身 · 心境清静',
        outcome: {
          text: '宗门里人多处必有是非。你提剑独坐寒溪，借流水冲刷剑锋，倒也避开了一场吃力不讨好的风波。',
          effects: { expPct: 0.14, demon: -5, attrs: { 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_05', title: '剑炉淬心', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "taixuan"',
    text: '赤铁谷深处的百炼剑炉轰鸣如雷。炉火不是寻常柴火，而是自地肺引出的庚金烈焰，赤中泛白，寻常法器靠得近了便会化作铁水。\n\n铸剑老怪赤着精铁般的臂膀，正用大钳夹出一枚通红剑胚，冲你吼道：「傻站着作甚？拿你的本命剑意来镇一锤！镇得住，剑炉分你三成精粹；镇不住，连你带剑一起烤成炭！」',
    choices: [
      {
        label: '顶着炉火，用剑意砸下一锤', hint: '根骨与道心检定 · 淬炼剑骨',
        cost: { month: 2 },
        roll: {
          p: 0.55, attrs: { 根骨: 0.012, 道心: 0.01 },
          success: {
            text: '铁锤落下的刹那，火星如银河炸开。一缕精纯庚金之气反涌入你经脉，连佩剑也多了一层淡金寒芒。老怪大笑三声，抛来一块西陲磁砂。',
            effects: { items: ['xingchen_sha'], lawExp: 32, lawId: 'sword', attrs: { 根骨: 4 }, expPct: 0.18, contribution: 240 },
          },
          fail: {
            text: '烈焰扑面，灼得你眉发焦卷、经脉剧痛。虽未铸成绝品，老怪见你硬扛着没松手，仍丢给你一瓶碧血生肌丹。',
            effects: { hp: -65, items: ['bixue_dan'], attrs: { 根骨: 2 }, contribution: 110 },
          },
        },
      },
      {
        label: '加赤阳炎石稳住炉火，在旁看锻打', hint: '消耗赤阳炎石 · 悟剑器合一',
        cost: { item: 'chiyang_shi', month: 1 },
        outcome: {
          text: '炉火由暴烈转为澄明，剑胚表面浮现九道细密雷纹。你立在炉边看了整整七日，终于明白为何玄衡古训说「器是剑之骨，意是剑之魂」。',
          effects: { expPct: 0.2, lawExp: 26, lawId: 'sword', attrs: { 悟性: 3 }, contribution: 260 },
        },
      },
      {
        label: '去炉外帮老怪拉风箱', hint: '踏实苦工 · 灵石与体魄小进',
        cost: { month: 1 },
        outcome: {
          text: '拉了一月玄铁风箱，双臂酸胀得几乎抬不起来，但呼吸却与剑炉吞吐合拍。老怪临别给了你一袋灵石与一把上好磨剑石。',
          effects: { stones: 450, attrs: { 根骨: 2 }, contribution: 150 },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_06', title: '除锈旧训', pool: 'sect', tier: 3, weight: 6, minRealm: 2,
    require: 'sect() == "taixuan"',
    text: '清理思过崖旧窟时，你在石壁缝里摸出一柄被铁链锁死的重剑。剑鞘内侧刻着一行极深的指痕：「玄衡历七百零四年，弟子谢无咎未降魔道，唯救凡村误违军令。」\n\n宗门卷宗上却分明写着：谢无咎临阵脱逃，勾结北境魔修，削籍除名。石窟外风声呜咽，似在等一个迟到了两百年的公断。',
    choices: [
      {
        label: '带着重剑去大殿，请求重查旧案', hint: '道心与魅力检定 · 触怒权贵或昭雪沉冤',
        cost: { month: 1 },
        roll: {
          p: 0.5, attrs: { 道心: 0.014, 魅力: 0.01 },
          success: {
            text: '当年主审那桩案子的长老早已坐化，掌门亲自启封密档，终于查明那年谢无咎孤身挡住赤霞遗脉偏师三日，换来三千凡人迁徙。宗门重刻英名碑，你获赐谢氏遗留剑意玉简。',
            effects: { karma: 40, reputation: 50, contribution: 320, attrs: { 道心: 4 }, lawExp: 30, lawId: 'sword', items: ['yujian_qingfeng'] },
          },
          fail: {
            text: '戒律堂几名宿老面色铁青：「陈年旧账，动摇宗门威严，休要多言！」你虽被训斥罚俸，走出大殿时却觉胸中剑气前所未有地清朗。',
            effects: { contribution: -60, karma: 20, attrs: { 道心: 4 }, demon: -10 },
          },
        },
      },
      {
        label: '不声张，自己给重剑除锈安葬', hint: '静守公义 · 心魔消散',
        cost: { month: 1 },
        outcome: {
          text: '你用了七日磨去重剑上的厚锈，青光重现那一刻，石窟里积郁百年的阴寒骤然散去。你替他在剑冢背风处埋下剑鞘，留下一壶清酒。',
          effects: { karma: 25, demon: -15, attrs: { 道心: 3 }, expPct: 0.16, contribution: 100 },
        },
      },
      {
        label: '记下剑意，把重剑封回石缝', hint: '明哲保身 · 稳得剑道感悟',
        outcome: {
          text: '死人已逝，活人的恩怨最难缠。你记住重剑上那股宁折不弯的劲道，合上石缝转身离去。',
          effects: { lawExp: 22, lawId: 'sword', attrs: { 悟性: 2 }, demon: 3 },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_07', title: '守山阻魔', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "taixuan" && char.sectRank >= 2',
    text: '黎明前最暗的一刻，玄衡群峰门外的警戒剑钟连响九声！\n\n西陲来的血雾竟借大雪掩护摸至山脚，三百名赤霞遗脉精锐结成赤血凶戾战阵，由一名血衣结丹魔修领衔，直扑护山剑阵的东南薄弱阵眼。此时掌门与大半长老正在闭关推演大阵，阵眼处只余你与十二名外门剑童。',
    choices: [
      {
        label: '一个人冲出去，先杀敌方头领', hint: '血战 · 赤霞遗脉结丹精锐',
        cost: { month: 1 },
        combat: {
          enemy: 'blood_cult',
          win: {
            text: '你一剑劈开血雾，将魔首钉死在山门石狮之下！魔军阵脚大乱，后山剑虹及时赶至，将残敌尽数绞杀。那一战后，外门剑童皆唤你「守门师兄」。',
            effects: { expPct: 0.28, contribution: 480, reputation: 65, karma: 30, lawExp: 35, lawId: 'sword', items: ['jiejin_dan'] },
          },
          lose: {
            text: '赤血凶戾刀气斩碎你的护体灵光，你拖着残躯死死抵住石门，直至长老剑光从天而降。虽身受重伤，山门终究寸步未失。',
            effects: { hp: -90, injury: 2, contribution: 280, reputation: 40, attrs: { 道心: 4 } },
          },
        },
      },
      {
        label: '带十二个剑童结阵，守到援兵来', hint: '悟性与道心检定 · 阵守无伤',
        cost: { month: 1 },
        roll: {
          p: 0.6, attrs: { 悟性: 0.012, 道心: 0.012 },
          success: {
            text: '十三柄飞剑连成一线霜墙，生生扛住血雾三轮猛攻，无一弟子折损。待主峰钟声大作、护山剑雨倾泻而下，长老当众记你首功。',
            effects: { contribution: 420, reputation: 50, karma: 25, expPct: 0.22, attrs: { 悟性: 3, 道心: 2 } },
          },
          fail: {
            text: '东南阵眼终被血雷炸开一道缺口，你拼死替两名剑童挡下一击，险险熬到援军合围。',
            effects: { hp: -70, injury: 1, contribution: 240, karma: 15, attrs: { 道心: 3 } },
          },
        },
      },
      {
        label: '用剑符炸断吊桥，再去求援', hint: '果决断桥 · 消耗灵石补修山道',
        cost: { stones: 300 },
        outcome: {
          text: '百丈玄铁吊桥轰然坠入雪谷，数十名魔修连同血幡一同跌入万丈冰涧。虽被后勤长老念叨了几句修桥费钱，战功却实打实记在你的玉牌上。',
          effects: { contribution: 340, reputation: 35, expPct: 0.16, attrs: { 悟性: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_08', title: '问剑碑刻', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "taixuan" && char.sectRank >= 2',
    text: '问剑峰绝顶有一块十丈黑曜石碑，凡玄衡历代元婴以上剑修，皆有资格在碑上留下一道剑痕，以供后辈观摩。\n\n石碑表面纵横交错着数百道前人剑气，有的霸道如崩雷，有的轻灵若游丝。今日云开雾散，执剑长老请来一盏寒茶，示意你提剑上前：「碑上还空着半尺青石，留一剑吧。」',
    choices: [
      {
        label: '用尽全力，在碑上劈一剑', hint: '剑道大进 · 声望与称号',
        cost: { month: 2 },
        outcome: {
          text: '剑光落碑无声，三息之后，石碑斜裂三寸深痕，周围十丈云雾尽被削平。数十年后，仍有新入门的剑童在此碑前枯坐悟剑。',
          effects: { expPct: 0.26, lawExp: 55, lawId: 'sword', reputation: 80, contribution: 450, attrs: { 根骨: 3, 道心: 3 }, flag: { 问剑留痕: true } },
        },
      },
      {
        label: '用手指在碑上轻轻划一道', hint: '重返璞归真 · 悟性与道心大涨',
        cost: { month: 2 },
        outcome: {
          text: '外行看去只是一道寻常划痕，唯有执剑长老盯着那道细线看了半晌，长叹道：「锋芒尽收，已近无剑之境。」',
          effects: { expPct: 0.24, lawExp: 50, lawId: 'sword', attrs: { 悟性: 5, 道心: 4 }, contribution: 420, demon: -12 },
        },
      },
      {
        label: '先不刻，花三个月看前人剑痕', hint: '厚积薄发 · 吸纳前人剑道',
        cost: { month: 3 },
        outcome: {
          text: '你对着黑曜石碑整整看了一个季度，从百位前辈的得失里照见自身破绽。虽未留名，手中剑却轻了三分、快了七分。',
          effects: { expPct: 0.3, lawExp: 65, lawId: 'sword', attrs: { 悟性: 4, 神识: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_09', title: '玄衡剑令 · 截魔北道', pool: 'world', tier: 3, weight: 7, minRealm: 1,
    text: '暮雪封山，官道尽头插着三柄刻有「玄衡」二字的青铜令剑。五名白衣剑修正在焦土上布设截杀阵，对面是十余名满身血气的北境魔修，两方剑拔弩张。\n\n领头的玄衡执事瞥见你路过，冷声喝道：「前方北道已被玄衡剑令封锁！若非魔道余孽，速退三里——或者，拔剑助阵！」',
    choices: [
      {
        label: '拔剑帮玄衡剑修打魔修', hint: '战斗 · 赤霞遗脉弟子',
        combat: {
          enemy: 'blood_cult',
          win: {
            text: '刀剑交击之声响彻雪谷，你替那名执事挡下一记偷袭血刃，反手斩翻魔首。玄衡执事破天荒地向你郑重抱拳，奉上剑宗谢礼。',
            effects: { expPct: 0.2, reputation: 45, karma: 25, stones: 380, items: ['jianqi_fu'], lawExp: 20, lawId: 'sword' },
          },
          lose: {
            text: '赤血凶戾漫天，你被魔修反扑震伤左肩。玄衡剑修结阵将你救出重围，虽未全歼敌寇，却也记下了你这份义气。',
            effects: { hp: -55, reputation: 20, karma: 15, items: ['liaoshang_dan'] },
          },
        },
      },
      {
        label: '趁乱救出被魔修抓来的药农', hint: '重义轻利 · 业力与道心双收',
        roll: {
          p: 0.65, attrs: { 神识: 0.01, 气运: 0.01 },
          success: {
            text: '你绕过正面剑雨，砍断囚车铁索，护着七名惊魂未定的药农逃入林间。老药农涕泪横流，把怀里藏着的一株千年灵草塞进你手里。',
            effects: { karma: 35, attrs: { 道心: 3 }, items: ['qiannian_lingcao'], reputation: 25 },
          },
          fail: {
            text: '一道流矢擦着你肋下飞过，好在仍护住了大半药农逃出生天。回望雪道，玄衡剑虹已映红半边天。',
            effects: { hp: -35, karma: 25, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '绕路走开，不掺和', hint: '明哲保身 · 顺路拾得残剑',
        outcome: {
          text: '玄衡与赤霞遗脉的旧账算不清。你顺着山脊绕过雪谷，只在枯松下捡到一张被风吹落的逃遁符箓。',
          effects: { items: ['shenxing_fu'], attrs: { 气运: 1 } },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_10', title: '问剑天下 · 论锋观星台', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '中州白玉台人声鼎沸。玄衡宗与观星台每隔一甲子便要在此「论锋」——明为正道切磋，暗里却争着未来六十年五域正道盟主的话事权。\n\n台上玄衡剑修一剑破云，观星台司辰步罡布阵、星斗困锁，两宗长老在观礼亭里笑得云淡风轻，袖下的灵力却早已暗中较劲。',
    choices: [
      {
        label: '在台下看三天比试', hint: '悟性大进 · 双法则感悟',
        cost: { month: 1 },
        outcome: {
          text: '你挤在石阶最前排看了三天三夜，剑虹斩星阵、星阵锁孤锋，一招一式皆成活教材。待大比散场，你只觉眼界豁然开朗。',
          effects: { expPct: 0.18, lawExp: 25, lawId: 'sword', attrs: { 悟性: 3, 神识: 2 } },
        },
      },
      {
        label: '散场后上台，找人比一招', hint: '战斗 · 结丹长老压境指点',
        combat: {
          enemy: 'jindan_elder',
          win: {
            text: '你一招破局，令观礼亭内两宗宿老同时起身！不论出身何门，今夜「{name}」二字已在中州坊市传开。',
            effects: { expPct: 0.25, reputation: 75, stones: 650, attrs: { 根骨: 2, 道心: 3 }, lawExp: 30, lawId: 'sword' },
          },
          lose: {
            text: '正道顶尖底蕴名不虚传，你三十招后败下阵来。可敢于当众向两宗递剑的胆魄，仍赢得满堂喝彩。',
            effects: { hp: -60, reputation: 35, attrs: { 悟性: 3 } },
          },
        },
      },
      {
        label: '在台下开赌局，顺便打听消息', hint: '气运与魅力检定 · 灵石进账',
        cost: { stones: 200 },
        roll: {
          p: 0.58, attrs: { 气运: 0.015, 悟性: 0.01 },
          success: {
            text: '你一眼看出观星台那位真传暗伤未愈，果断反手压玄衡险胜。盘口结算时，你兜里多了满满一袋上品灵石。',
            effects: { stones: 850, attrs: { 气运: 2 } },
          },
          fail: {
            text: '没料到观星台司辰临阵破境，一座星斗困阵锁死了剑路，爆冷翻盘。你输了本钱，只买了个教训。',
            effects: { attrs: { 悟性: 1 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_11', title: '残剑哭山 · 剑宗悬赏', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '荒岭破庙外雨水如注，一名披着破烂赤袍的断臂剑修靠在石柱旁擦拭染血长剑——正是玄衡宗悬赏三千灵石追杀的叛徒「血衣剑尊」。\n\n他抬眼看你，沙哑地笑了一声：「领赏的来得倒快。动手吧，不过动之前先听一句——我杀的那位长老，私底下拿外门弟子炼剑魄。」',
    choices: [
      {
        label: '不管缘由，杀他领赏', hint: '恶战 · 血衣剑尊',
        combat: {
          enemy: 'crimson_sword',
          win: {
            text: '雨夜里剑光交错数十合，血衣剑尊断剑脱手，临死前仍冷笑着指向玄衡群峰方向。你携其佩剑换得厚赏，心底却留下一根极细的刺。',
            effects: { stones: 2600, reputation: 60, expPct: 0.28, items: ['taixu_jian'], demon: 4 },
          },
          lose: {
            text: '他虽断一臂，剑意却狠厉如疯狼。你肩头中剑退入雨幕，只听见他在庙里笑得咳血。',
            effects: { hp: -85, injury: 2, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '给他一瓶疗伤丹，换他手里的证据', hint: '消耗疗伤丹 · 洞察隐秘与剑道',
        cost: { item: 'liaoshang_dan' },
        outcome: {
          text: '血衣剑尊盯着药瓶良久，忽然仰头吞下，抛给你一枚沾血玉简与半片剑意残纹：「带去给沈孤云或者剑宗掌门，别给执法峰。」言罢消失于雨夜。',
          effects: { items: ['faze_canpian'], lawExp: 35, lawId: 'sword', karma: 20, relation: { 沈孤云: 15 }, flag: { 血衣密证: true } },
        },
      },
      {
        label: '告辞离开，不掺和', hint: '静观其变 · 道心安稳',
        outcome: {
          text: '宗门深处的肮脏事，外人插手最易招祸。你拉低斗笠转身入雨，身后破庙渐隐于雾中。',
          effects: { attrs: { 道心: 2 }, demon: -4 },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_c1', title: '剑峰传承 · 霜阶问心', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "taixuan"',
    once: true,
    text: '十年一启的「剑峰古阶」在问剑峰云端现形。三千级青霜石阶直通九天罡风，每一级都压着历代剑修留下的问心剑压。\n\n玄衡剑痴沈孤云难得收起了玩世不恭，抱着无鞘铁剑立在阶口看你：「玄衡真正的镇宗传承不在藏经阁，在阶顶那座无字剑亭。走上去，别回头。」',
    choices: [
      {
        label: '不用护体灵光，硬走上去', hint: '根骨与道心检定 · 铸剑骨入二关',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 根骨: 0.012, 道心: 0.01 },
          success: {
            text: '霜风如万千小刀刮过衣袍，你一步一血印，硬生生踩碎三千级剑压，登临半山断崖时周身剑鸣竟与群峰同频！',
            effects: { expPct: 0.2, attrs: { 根骨: 4, 道心: 3 }, lawExp: 25, lawId: 'sword', flag: { 霜阶纯骨: true } },
            goto: 'wsa_tx_c2',
          },
          fail: {
            text: '行至两千阶，你双膝剧震，终究不得不撑开剑气护体才勉强登崖。虽失了几分纯粹，剑心却被压得愈发紧实。',
            effects: { hp: -50, attrs: { 根骨: 2, 道心: 2 } },
            goto: 'wsa_tx_c2',
          },
        },
      },
      {
        label: '拔剑劈开剑压，往上闯', hint: '凌厉破局 · 直入断崖千锋',
        cost: { month: 1 },
        outcome: {
          text: '你一路递出一百零八剑，将前人残留的威压寸寸劈碎。阶口沈孤云眼中亮起狂热战意：「好霸道的剑性！」',
          effects: { expPct: 0.18, lawExp: 22, lawId: 'sword', attrs: { 根骨: 3 }, relation: { 沈孤云: 15 }, flag: { 霜阶斩压: true } },
          goto: 'wsa_tx_c2',
        },
      },
      {
        label: '自觉还不够格，今天先不上', hint: '缓图后进 · 错失此次传承链',
        outcome: {
          text: '云雾重新合拢，古阶隐去。你记住石阶上的剑压节奏，默默回到洞府闭关打磨根基。',
          effects: { expPct: 0.12, attrs: { 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_c2', title: '剑峰传承 · 断崖千锋', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `半山断崖风雪骤停，千柄无主光剑悬在云海之上，剑尖齐齐指向你眉心。\n\n${s.flags['霜阶纯骨'] ? '你周身剑骨清越作响，悬空千剑齐齐垂锋三分，似在敬重纯正剑修。' : '千剑杀机锁死你全身要害，稍有迟疑便会万剑穿心。'}\n\n崖畔虚空凝出一道太古剑灵残影，抬手虚握，整座断崖周遭空气立如铁壁合拢。`,
    choices: [
      {
        label: '和剑灵残影正面打一场', hint: '生死试锋 · 太古剑灵残影',
        cost: { month: 1 },
        combat: {
          enemy: 'sword_phantom',
          win: {
            text: '你与残影对拼百招，终在电光石火间借断崖风势一剑贯穿其胸口！残影散作漫天清光，化作一枚白玉剑印落入你掌心，无字剑亭石门轰然洞开。',
            effects: { expPct: 0.28, lawExp: 40, lawId: 'sword', attrs: { 根骨: 3, 悟性: 3 }, flag: { 断崖胜灵: true } },
            goto: 'wsa_tx_c3',
          },
          lose: {
            text: '残影一剑挑飞你的长剑，剑气削落半截青衫。它却并未取你性命，反倒朝你颔首，让开半步通路：「败而不折，准入剑亭。」',
            effects: { hp: -70, attrs: { 道心: 3 }, lawExp: 20, lawId: 'sword' },
            goto: 'wsa_tx_c3',
          },
        },
      },
      {
        label: '收剑闭眼，用神识去感应千剑', hint: '悟性与神识检定 · 万剑朝宗',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 悟性: 0.014, 神识: 0.012 },
          success: {
            text: '你弃锋不用，反令千剑失了敌意。刹那间千柄光剑齐鸣绕身，太古剑灵长笑一声化光消散，为你铺出一条直通剑亭的银虹。',
            effects: { expPct: 0.25, lawExp: 45, lawId: 'sword', attrs: { 悟性: 4, 神识: 3 }, flag: { 断崖胜灵: true } },
            goto: 'wsa_tx_c3',
          },
          fail: {
            text: '神识被千剑余威反震得头痛欲裂，好在剑灵见你胆气过人，终究挥袖放你过了断崖。',
            effects: { hp: -45, mp: -40, attrs: { 神识: 2 }, lawExp: 18, lawId: 'sword' },
            goto: 'wsa_tx_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_tx_c3', title: '剑峰传承 · 玄衡一剑', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `无字剑亭四面透风，亭中空无一物，唯有石桌上刻着玄衡创派祖师的一句残问：「天下万剑归宗时，你手里握的是剑，还是苍生，抑或只是你自己？」\n\n${s.flags['断崖胜灵'] ? '你掌心白玉剑印骤然炽亮，亭顶浮现一道横贯苍穹的先天剑意。' : '残存剑气在亭柱间缓缓流转，静待你落下一字之答。'}这一念，将定你日后剑道气象。`,
    choices: [
      {
        label: '「剑斩不平，护我想护的人。」', hint: '侠剑证道 · 剑道法则与称号',
        cost: { month: 2 },
        outcome: {
          text: '石桌剑痕骤然大亮，一缕浩然清正的先天剑意垂落眉心。你走出剑亭时，玄衡群峰七十二峰铁剑齐齐清鸣三声，恭迎新一代传灯剑修。',
          effects: { expPct: 0.35, lawExp: 80, lawId: 'sword', attrs: { 根骨: 4, 道心: 5 }, contribution: 600, reputation: 90, karma: 35, items: ['taixu_jian'], title: '问剑传灯', flag: { 玄衡真传: true } },
        },
      },
      {
        label: '「剑不讲情面，只斩挡路之物。」', hint: '孤锋极道 · 极致杀伐剑意',
        cost: { month: 2 },
        outcome: {
          text: '罡风刹那撕裂云海，你的剑意如孤峰拔地而起，锐不可当。亭外沈孤云大笑拔剑遥敬，玄衡一脉又出了一位只问极境的孤锋剑痴。',
          effects: { expPct: 0.38, lawExp: 90, lawId: 'sword', attrs: { 根骨: 6, 悟性: 3 }, contribution: 550, reputation: 80, items: ['jianyi_dan', 'faze_canpian'], title: '问剑传灯', flag: { 玄衡真传: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 二、观星台（qingyun · 14 节点；v10.0.3 去掉旧青云门的玉清神雷，改回观天测灵）
   * 风味：门规三百（不可欺师、不可负友）、各州观测点、雷雨测灵、正道担当与妥协
   * ======================================================================== */
  {
    id: 'wsa_qy_01', title: '诸州论道会', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "qingyun"',
    text: '春分诸州论道会在大观星台下举行。临河、雁门、铜谷、沙州等各州观测点的人列座台上，明面是演法论经，暗里却为今年三条新探出的水灵脉该归哪处观测争得面红耳赤。\n\n青石观测点一位年轻女司辰轻声开口，却被临河观测点的灵台郎挥袖打断：「青石那边连年人手稀少，分了上品灵脉也是白白浪费！」',
    choices: [
      {
        label: '站出来，提议按除妖功劳分灵脉', hint: '魅力与道心检定 · 赢得各处敬重',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 魅力: 0.012, 道心: 0.01 },
          success: {
            text: '你一笔笔念出近十年各观测点出城除妖的伤亡簿，满场顿时鸦雀无声。监正含笑颔首，拍板令青石与铜谷两处观测点共分一脉，你也获赐一枚培元丹。',
            effects: { contribution: 200, reputation: 35, karma: 15, attrs: { 道心: 2, 魅力: 2 }, items: ['peiyuan_dan'] },
          },
          fail: {
            text: '临河观测点几名监丞联手压下你的提议，只推说台里自有考量。但散会后，青石观测点那位司辰悄悄赠你一瓶回灵丹聊表谢意。',
            effects: { contribution: 80, items: ['huiling_dan'], attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '提议各观测点共用灵脉外围', hint: '中正平和 · 契合观星台风',
        cost: { month: 1 },
        outcome: {
          text: '此议既保全大观测点的颜面，又让小观测点的人有处修行。各处监丞互望一眼，竟罕见地一致赞同。你趁势在论道会上演了一遍《观天测灵录》，心神豁达。',
          effects: { expPct: 0.16, contribution: 180, reputation: 25, attrs: { 悟性: 2, 道心: 2 } },
        },
      },
      {
        label: '坐在末席看各处演法，不掺和', hint: '潜心悟法 · 提升修为与悟性',
        outcome: {
          text: '各处争执不休时，你把各观测点同僚演示的测灵推算之法默默拆解入心，反倒比上台吵架收获更大。',
          effects: { exp: 320, attrs: { 悟性: 3 }, lawExp: 12, lawId: 'star' },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_02', title: '虹桥踏雾试', pool: 'sect', tier: 2, weight: 8, minRealm: 1,
    require: 'sect() == "qingyun"',
    text: '观星台主台与东侧副台之间架着一座十丈白虹云桥，桥下是翻涌的雾海。每逢监生要升司辰，少监总会命其独行虹桥。\n\n你才行至桥心，雾气骤然化作往昔旧景：一个酷似你挚友的身影跌在断崖边呼救，而桥彼端传来少监焦急的催促——「误了时辰，便算试炼落第！」',
    choices: [
      {
        label: '明知可能是幻象，还是去拉他', hint: '重情守诺 · 契合观星台第二条门规',
        cost: { month: 1 },
        outcome: {
          text: '你的手指触到对方袖口的刹那，幻境如琉璃碎裂。桥端白须少监抚掌大笑：「观星台规第二条，不可负友。纵使眼前是假，这颗心是真的。」',
          effects: { expPct: 0.18, attrs: { 道心: 4 }, demon: -12, contribution: 210, karma: 15 },
        },
      },
      {
        label: '用神识找出幻阵，破阵直走', hint: '神识与悟性检定 · 破妄通明',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 神识: 0.014, 悟性: 0.01 },
          success: {
            text: '你一眼锁定桥栏下三枚幻阵玉符，指尖按星位一点，破了幻雾。云桥重现真容，少监赞你心神清明、不被幻象所惑。',
            effects: { expPct: 0.18, attrs: { 神识: 3, 悟性: 2 }, contribution: 220, lawExp: 18, lawId: 'star' },
          },
          fail: {
            text: '强破幻阵反引动桥底罡风，吹得你衣衫猎猎、灵力大耗，狼狈爬上彼端石阶。',
            effects: { mp: -45, hp: -25, attrs: { 道心: 2 }, contribution: 90 },
          },
        },
      },
      {
        label: '坐在桥上，等雾自己散', hint: '以静制动 · 锤炼道心',
        outcome: {
          text: '你不救不破，只守住心神一点清明。半个时辰后云海自开，少监虽嫌你少了些锐气，却也承认你心性沉稳。',
          effects: { attrs: { 道心: 3 }, demon: -8, contribution: 130 },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_03', title: '正魔边哨夜', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "qingyun"',
    text: '细雨打湿了观星台南郊观测点的烽火台。今夜轮到你与两名同僚值守关卡，三更时分，山道浓雾里驶来一辆没有旗号的乌篷马车。\n\n掀帘一查，车夫竟是一名气息紊乱的魔道散修，怀里死死护着个高烧昏迷的六岁女童。「求仙长放行！」他跪在泥水里磕头，「这丫头不是魔修，只求去前方医馆抓副药！」',
    choices: [
      {
        label: '扣下魔修，先拿丹药救女童', hint: '法理与仁心兼顾 · 消耗疗伤丹',
        cost: { item: 'liaoshang_dan' },
        outcome: {
          text: '丹药化水服下，女童烧势渐退。细查之下，这魔修原是叛逃赤霞遗脉的小卒，因不忍杀童才连夜逃命。你按规将其押回观星台受审，却为他求了从轻发落。',
          effects: { karma: 35, reputation: 35, contribution: 220, attrs: { 道心: 3 }, demon: -8 },
        },
      },
      {
        label: '先搜车厢，防他使诈', hint: '战斗 · 潜伏邪修',
        combat: {
          enemy: 'rogue',
          win: {
            text: '果然！你剑尖挑开坐垫，暗格里竟藏着三张蚀阵魔符与一名潜伏的魔道刺客。一场苦战后你保住了边哨，亦妥善安置了被胁迫的孩童。',
            effects: { expPct: 0.2, contribution: 280, reputation: 40, karma: 20, stones: 240 },
          },
          lose: {
            text: '暗格刺客暴起偷袭，你仓促迎敌受了皮肉伤，幸得烽火台同门及时燃起警烟将贼人惊退。',
            effects: { hp: -50, contribution: 110, attrs: { 神识: 2 } },
          },
        },
      },
      {
        label: '按规矩办，让他原路回去', hint: '铁面守规 · 稳妥无险',
        outcome: {
          text: '边哨重地岂容私放魔修。你冷脸挥剑逼退马车，听着雨夜里渐远的咳声，虽无过错，心头却莫名发沉。',
          effects: { contribution: 140, demon: 3, attrs: { 道心: 1 } },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_04', title: '藏经密卷 · 旧案', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "qingyun"',
    text: '替藏经阁整理霉损古籍时，一卷夹在旧年天象底册夹层里的密函滑落案头。墨迹已暗，落款却是两百年前观星台一位已故监丞的私印。\n\n函中触目惊心地写着：当年被观星台联手剿灭的「翠微山小宗」，并非勾结魔道，而是因不肯交出祖传灵脉而被扣上了通魔罪名。',
    choices: [
      {
        label: '把密信交给监正，请他补偿后人', hint: '道心与魅力检定 · 直面宗门污点',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 道心: 0.012, 魅力: 0.012 },
          success: {
            text: '监正在值房里枯坐半晌，长叹一声：「正道最怕的不是犯错，是知错而不敢认。」他暗中拨出灵石与丹药归还翠微遗脉，并从库里取出一张玄衡宗符堂的掌心五雷符赐你。',
            effects: { karma: 45, attrs: { 道心: 5 }, demon: -15, contribution: 300, items: ['zhangxin_leifu'] },
          },
          fail: {
            text: '监正沉默收起密函，只淡淡道：「此事牵涉三宗旧盟，到此为止。」你退下石阶时，头一次看清名门正派衣袍下的阴影。',
            effects: { attrs: { 悟性: 3, 道心: 2 }, contribution: 120, demon: 3 },
          },
        },
      },
      {
        label: '只读底册，把密信放回原处', hint: '潜心推演 · 避开政治旋涡',
        outcome: {
          text: '两百年前的血债，掀开来未必救得了死人，反倒可能牵连无辜弟子。你合上夹层，只把正文里历年灵气消长的推算法门牢记于心。',
          effects: { lawExp: 26, lawId: 'star', expPct: 0.16, attrs: { 悟性: 2 } },
        },
      },
      {
        label: '私下找到翠微后人，送灵石和功法', hint: '私行公义 · 消耗灵石换来无愧于心',
        cost: { stones: 300, month: 1 },
        outcome: {
          text: '你在宁京城外寻到那户早已沦为凡俗猎户的翠微后人，悄悄留下灵石与引气吐纳法。走出村口时，天际恰好放晴。',
          effects: { karma: 50, demon: -18, attrs: { 道心: 4, 气运: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_05', title: '门规三百 · 欺师与负友', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "qingyun"',
    text: '观星台规三百条，头两条写在大殿照壁上：一曰不可欺师，二曰不可负友。\n\n可今夜这两条门规硬生生撞在了一处——与你一同入门的挚友林川跪在药堂外，怀里藏着一株私摘的百年灵草。他红着眼眶哑声道：「我娘在山下快撑不住了，师父闭关不批假，我若不偷这株草，天亮就没娘了！」巡夜监丞的灯笼已在十丈外晃动。',
    choices: [
      {
        label: '把灵草放回去，自己花钱买药给他', hint: '两全之策 · 消耗 260 灵石',
        cost: { stones: 260 },
        outcome: {
          text: '你拉住林川的手，把灵草悄悄栽回药畦，又将全部积蓄换成两瓶疗伤丹塞进他怀里。林川跪地磕了三个响头，从此成了你生死相托的过命之交。',
          effects: { karma: 35, attrs: { 道心: 4, 魅力: 2 }, demon: -12, contribution: 140, flag: { 观星台义友: true } },
        },
      },
      {
        label: '帮他引开执事，事后自己领罚', hint: '不负挚友 · 损贡献而厚道心',
        outcome: {
          text: '你故意踩断枯枝引走执事，换来林川御剑出城救母。三日后你主动去戒律堂领了三十记戒鞭，师父看你的眼神虽严厉，却暗自放缓了力道。',
          effects: { hp: -40, contribution: -80, karma: 30, attrs: { 道心: 5 }, demon: -10 },
        },
      },
      {
        label: '把林川交给执事，再求师尊给药', hint: '不欺师门 · 守正而险',
        roll: {
          p: 0.6, attrs: { 道心: 0.01, 魅力: 0.012 },
          success: {
            text: '师尊听完前因后果，虽罚林川面壁半年，却亲手赐下一枚观星台回生丹派人送出城去。林川愧疚落泪，知你救了他两条路。',
            effects: { contribution: 200, reputation: 25, karma: 20, attrs: { 道心: 3 } },
          },
          fail: {
            text: '执事死板不通人情，拖延了两日才报呈少监，待药送出城时已迟了一步。林川从此与你形同陌路，你夜夜难安。',
            effects: { contribution: 120, demon: 10, attrs: { 道心: 1 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_06', title: '雷雨测灵', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "qingyun" && char.sectRank >= 1',
    text: '盛夏午后，宁京城北乌云压顶，电蛇在云腹里游走。观星台主台上九面测灵罗盘同时失准，指针乱跳，灵气读数一刻之内翻了三倍。这不是寻常雷雨，是一股灵潮裹在雷云里过境。\n\n雷雨倾盆而下，监丞站在廊下高喝：「读数一刻一记，漏一刻就补不回来。怕雷的退到石栏外，敢上台的，去守罗盘！」',
    choices: [
      {
        label: '站到罗盘中间，顶着雷记读数', hint: '根骨与道心检定 · 测灵所得大进',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 根骨: 0.012, 道心: 0.012 },
          success: {
            text: '紫电几次落在台边，你咬牙运转心法护住身子，一刻不落地记下九盘读数。雷云过去时，你对灵潮涨落的感应又深了一层，册上的数字一笔没乱，监丞看完连说了三声好。',
            effects: { expPct: 0.22, lawExp: 35, lawId: 'star', attrs: { 根骨: 3, 道心: 2 }, contribution: 260, items: ['xingchen_sha', 'xingchen_sha', 'xingchen_sha'] },
          },
          fail: {
            text: '一道雷劈在最近的铜盘上，余波把你掀出台外，衣袍焦黑、浑身发麻。好在监丞及时挥袖泄去余威，你只记下了半册读数。',
            effects: { hp: -65, attrs: { 根骨: 2 }, lawExp: 15, lawId: 'star', contribution: 100 },
          },
        },
      },
      {
        label: '拿雷击木压住失准的罗盘', hint: '消耗雷击木 · 稳得库中重宝',
        cost: { item: 'leimu', month: 1 },
        outcome: {
          text: '你把雷击木横在罗盘边上。它在暴雨里绽出刺眼蓝芒，把乱窜的雷气吸走了九道，罗盘指针随之定住。雨过天晴，监丞记你一功，从库里取出一张紫霄神雷符赏你。',
          effects: { items: ['jiuxiao_leifu'], lawExp: 28, lawId: 'star', contribution: 240, attrs: { 悟性: 2 } },
        },
      },
      {
        label: '在石栏外看雷，记下雷电走向', hint: '稳妥悟道 · 无损长进',
        cost: { month: 1 },
        outcome: {
          text: '你在雨幕里细看电蛇分叉合拢的走向，再和罗盘读数一一对上。虽没上台，册子上却多了三页雷气消长的记录。',
          effects: { expPct: 0.14, lawExp: 20, lawId: 'star', attrs: { 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_07', title: '调停两处嫌隙', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "qingyun" && char.sectRank >= 2',
    text: '临河与雁门两处观测点向来不睦，近月更因一桩城外除妖抢功的旧怨闹到拔剑相向。两处的灵台郎约在落星涧私斗，消息一旦传出，观星台颜面扫地。\n\n监正不便亲自下场偏袒，密令你以灵台郎身份前去调停——既要压住火气，又不能寒了两边弟子的心。',
    choices: [
      {
        label: '一个人挡住两边，打服了再谈', hint: '战斗 · 结丹长老级试手',
        cost: { month: 1 },
        combat: {
          enemy: 'jindan_elder',
          win: {
            text: '你同时接住临河那人的刚猛剑势与雁门那人的疾风阵，硬生生将两人逼退三步。两边的人心服口服，乖乖随你回殿重议功劳簿。',
            effects: { contribution: 380, reputation: 55, expPct: 0.22, attrs: { 道心: 3, 魅力: 2 } },
          },
          lose: {
            text: '两人联手误伤于你，待他们回过神见你带伤仍寸步不让，羞愧难当，当场收剑认错。',
            effects: { hp: -65, contribution: 260, reputation: 35, attrs: { 道心: 4 } },
          },
        },
      },
      {
        label: '带坛酒过去，验妖尸分清功劳', hint: '神识与魅力检定 · 智解嫌隙',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 神识: 0.012, 魅力: 0.012 },
          success: {
            text: '你当场验出妖尸心脉是临河那边的掌力所震、咽喉为雁门那边的剑气所断——缺一不可。两边的人哑口无言，竟举碗共饮一坛梅酒，化干戈为玉帛。',
            effects: { contribution: 360, reputation: 50, karma: 20, attrs: { 魅力: 3, 神识: 2 }, stones: 400 },
          },
          fail: {
            text: '两方火气已上头，酒坛都被一剑劈碎。你只得亮出监正玉牌，强行把人押回台里，勉强止住血光。',
            effects: { contribution: 180, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '请受害村子的村长来当面道谢', hint: '正道感化 · 业力与道心双收',
        outcome: {
          text: '老村长颤巍巍递上一篮山杏：「没有几位仙师，俺们村早没了。」两处的灵台郎面红耳赤，默默归剑入鞘。',
          effects: { contribution: 290, karma: 35, reputation: 40, attrs: { 道心: 3 }, demon: -10 },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_08', title: '观星台除魔诏', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "qingyun" && char.sectRank >= 2',
    text: '大观星台钟鸣七声，观星台监正亲颁「除魔诏」：东岭一座废弃灵石矿脉塌陷，底下渗出古战场阴煞，已聚起一头元婴境妖将率众肆虐三县。\n\n各州观测点各遣精锐会师矿口，监正将主台那面测灵罗盘交到你手中：「{name}，此去生死难料，唯愿你带多少师弟出去，便尽量带多少人回来。」',
    choices: [
      {
        label: '拿着罗盘冲进矿里杀妖将', hint: '硬仗 · 元婴妖将',
        cost: { month: 2 },
        combat: { displayName: '古战场妖将', desc: '废矿底下古战场阴煞聚成的妖将。',
          enemy: 'demon_general',
          win: {
            text: '罗盘指针一定，你循着阴煞最浓处杀穿矿窟黑雾，一剑斩落妖将首级，把罗盘压在了灵脉之眼上！观星台众人齐声欢呼，三县百姓焚香遥拜观星台。',
            effects: { expPct: 0.3, contribution: 580, reputation: 85, karma: 45, lawExp: 45, lawId: 'star', items: ['zixiao_ling'] },
          },
          lose: {
            text: '矿底煞气极重，你拼着肋骨断裂才逼退妖将，掩护师弟们封死矿口撤离。监正亲自为你疗伤，赞你当得起观星台脊梁。',
            effects: { hp: -95, injury: 2, contribution: 320, reputation: 45, karma: 25, attrs: { 道心: 4 } },
          },
        },
      },
      {
        label: '先让各观测点合测方位，再合围', hint: '悟性与神识检定 · 谋定后动',
        cost: { month: 2 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.012, 神识: 0.012 },
          success: {
            text: '七处观测点的读数一合，阴煞聚处被钉得死死的，众人从七个方向同时出手，阴煞未及成势便烟消云散，妖将在重创之下狼狈遁走。全军无一阵亡，此战被写入观星台战典。',
            effects: { expPct: 0.26, contribution: 520, reputation: 70, karma: 40, lawExp: 38, lawId: 'star', items: ['dahuan_dan'] },
          },
          fail: {
            text: '妖将提前察觉阵眼偷袭西侧，虽最终击退魔潮，仍有数名师弟重伤，你自责不已。',
            effects: { hp: -55, contribution: 260, karma: 15, demon: 5, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '先护送三县百姓撤走', hint: '苍生为先 · 业力大增',
        cost: { month: 2 },
        outcome: {
          text: '你宁可放跑妖将，也要先把三县老幼护送到临河城外。虽未夺得头功，可那一道道功德清气落入识海，令你心魔尽消。',
          effects: { karma: 65, demon: -20, reputation: 55, contribution: 310, attrs: { 道心: 5 } },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_09', title: '观星台巡山 · 义诊荒村', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '大旱后的荒村弥漫着诡异绿瘴，几名身穿月白官服、下州府巡查的观星台司辰正在井台边以井水调药替村民压毒，个个灵力见底、面色发白。\n\n村外林影晃动，一头借疫气滋生的碧磷毒蟒正吐着信子逼近井台。领头的女司辰擦去额汗，望见你经过，抱拳高呼：「道友若念苍生不易，还请搭把手！」',
    choices: [
      {
        label: '去打毒蟒，替观星台司辰解围', hint: '战斗 · 碧磷毒蟒',
        combat: {
          enemy: 'poison_python',
          win: {
            text: '你斩落毒蟒七寸，村中绿瘴顿时散去大半。那位女司辰感激涕零，将清毒解障丹、灵石与剖出的蟒胆赠你结缘。',
            effects: { expPct: 0.18, karma: 30, reputation: 35, items: ['jiexin_dan', 'biling_yu'], stones: 220 },
          },
          lose: {
            text: '毒雾呛入肺腑，你踉跄后退，幸得观星台司辰合力布下一道困阵逼走毒蟒。村子保住了，你也得了一场恶战历练。',
            effects: { hp: -45, karma: 20, items: ['jiexin_dan'] },
          },
        },
      },
      {
        label: '送一枚清毒解障丹，解井水的毒', hint: '消耗清毒解障丹 · 功德无量',
        cost: { item: 'jiexin_dan' },
        outcome: {
          text: '丹丸化入井水，清香飘出三里，毒蟒闻味竟自行退入深山。观星台司辰记下你的名号，回台后传为美谈。',
          effects: { karma: 45, reputation: 45, attrs: { 道心: 3, 气运: 2 }, demon: -10 },
        },
      },
      {
        label: '远远指出毒蟒在哪，不进村', hint: '谨慎自保 · 留一份薄缘',
        outcome: {
          text: '你未曾涉险入村，只替他们指出毒蟒藏身的枯树。观星台司辰遥遥抱拳致谢，你继续赶路。',
          effects: { karma: 10, attrs: { 神识: 1 } },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_10', title: '正道盟书 · 碧落之约', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '西陲魔潮蠢动，观星台遣使遍走五域，于碧落江畔设「正道盟书」台，邀玄衡、青崖、古祠、客卿堂诸宗及四方豪杰歃血立约，共拒西陲赤霞遗脉。\n\n然而席间暗流汹涌：有小宗门抱怨观星台把最凶险的先锋位推给外人，却把灵脉战利品先划给大宗。',
    choices: [
      {
        label: '签盟书，并提议按战功分灵脉', hint: '魅力与道心检定 · 名扬正道',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 魅力: 0.014, 道心: 0.01 },
          success: {
            text: '满座中小宗门与散修齐声附和！观星台特使沉吟片刻，当场改写盟约条款，并赠你一瓶聚灵丹以示拉拢。',
            effects: { reputation: 70, karma: 30, stones: 600, attrs: { 魅力: 3, 道心: 2 }, items: ['juling_dan'] },
          },
          fail: {
            text: '大宗执事冷笑打断：「无根浮萍也敢议五域大事？」虽未改约，台下却有不少散修暗暗记住了你的胆识。',
            effects: { reputation: 25, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '不签盟书，只换一份西陲地图', hint: '进退自如 · 得机缘情报',
        outcome: {
          text: '你不愿被大宗盟书绑住手脚，却也借机换得一份西陲灵脉与魔军动向图，日后行走五域大有用处。',
          effects: { expPct: 0.16, attrs: { 悟性: 2, 神识: 2 }, items: ['shenxing_fu'] },
        },
      },
      {
        label: '不签，私下请书吏喝酒套话', hint: '花费灵石 · 洞察五域暗局',
        cost: { stones: 300 },
        outcome: {
          text: '几杯薄酒下肚，那名小吏吐露了观星台与玄衡暗中争夺西陲古脉古钥的秘辛。你收好玉简，深觉五域水深。',
          effects: { attrs: { 神识: 3, 气运: 2 }, lawExp: 20, lawId: 'karma' },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_11', title: '虹桥客至 · 论道观星台', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '观星台外三十级石阶，沙道盟的七香宝辇竟大摇大摆停在台门牌坊下！车帘微挑，一位红衣美妇手持桃花扇笑吟吟递上拜帖：「听闻观星台规清严，妾身特来借贵台一盏夜露醒酒，顺便讨教一二。」\n\n台门守卫如临大敌，周围看热闹的五域修士挤满了石阶，谁都看得出这是魔道故意来试探观星台虚实。',
    choices: [
      {
        label: '站出来，硬顶她的媚术', hint: '道心与神识检定 · 扬正道清名',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 道心: 0.014, 神识: 0.01 },
          success: {
            text: '漫天粉雾在你一缕澄澈道音下尽数消散。红衣美妇收扇掩唇一笑：「好一个清净骨头，妾身记住你了。」宝辇调头离去，观星少监亲自奉茶致谢。',
            effects: { reputation: 70, attrs: { 道心: 4 }, demon: -15, stones: 750, items: ['bingxin_dan'] },
          },
          fail: {
            text: '那股幽香竟引动你心底旧念，神魂恍惚了一瞬，险些失态。幸得台上钟声响起将魅音震散。',
            effects: { demon: 8, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '开两句玩笑，给两边台阶下', hint: '圆滑外交 · 魅力提升，两边结善缘',
        outcome: {
          text: '你笑着举杯邀两方共赏观星台雾海，化解了眼看就要动手的僵局。红衣美妇临走前抛给你一瓶驻颜奇香，观星台执事亦松了口气。',
          effects: { attrs: { 魅力: 4 }, stones: 500, items: ['zhuyan_dan'], reputation: 25 },
        },
      },
      {
        label: '站在一旁看两派斗法', hint: '旁观悟道 · 法则精进',
        outcome: {
          text: '红粉幻雾与观星台的护台阵光在台门前无声对撞半个时辰，你从双方的攻守起落里悟透不少攻守转换之道。',
          effects: { expPct: 0.2, lawExp: 30, lawId: 'star', attrs: { 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_c1', title: '观星雷室 · 三百年启封', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "qingyun"',
    once: true,
    text: '观星台主台地下，有一间三百年才开启一次的「雷室」。当年第一任监正在这里记录天雷落点、测算雷气消长，留下的测灵浑仪至今还在室中转动。石门以七道观星台镇印封死，门缝里泄出的雷气，让台上的测灵罗盘一靠近就乱跳。\n\n监正亲自解印，回头望向随行的人：「室里的读数三百年没人记过。雷气不认官阶，只认心定不定——谁先进去？」',
    choices: [
      {
        label: '走进雷室，护着罗盘记读数', hint: '道心与根骨检定 · 稳步入雷室',
        cost: { month: 1 },
        roll: {
          p: 0.6, attrs: { 道心: 0.012, 根骨: 0.01 },
          success: {
            text: '室内电弧如林，你心神不乱，护着手中的罗盘一路记下读数，顺着雷气最浓的方向走到了雷室深处。',
            effects: { expPct: 0.2, lawExp: 26, lawId: 'star', attrs: { 道心: 3, 根骨: 2 }, flag: { 雷洞清明: true } },
            goto: 'wsa_qy_c2',
          },
          fail: {
            text: '一道暗雷擦肩炸裂，震得你气血翻腾、衣袖成灰，手里的罗盘也裂了。好在守住心神没有倒下，咬牙进了第二道石廊。',
            effects: { hp: -55, attrs: { 根骨: 2 }, lawExp: 14, lawId: 'star' },
            goto: 'wsa_qy_c2',
          },
        },
      },
      {
        label: '先扔掌心五雷符引开雷气，再快步进去', hint: '消耗掌心五雷符 · 无伤闯关',
        cost: { item: 'zhangxin_leifu', month: 1 },
        outcome: {
          text: '五雷符在门口炸出一条清亮通路，室中乱窜的雷气被它引向两壁。监正点头，赞你用对了法子。',
          effects: { expPct: 0.18, lawExp: 30, lawId: 'star', attrs: { 悟性: 3 }, flag: { 雷洞清明: true } },
          goto: 'wsa_qy_c2',
        },
      },
      {
        label: '太危险，留在门口替同僚守着', hint: '稳健守成 · 错失后续传承',
        outcome: {
          text: '你守在门外替进去的同僚稳住封印，把外泄的雷气读数一刻一记。虽没进雷室深处，这一夜的读数却记得比谁都细，心也跟着定了几分。',
          effects: { contribution: 180, lawExp: 16, lawId: 'star', attrs: { 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_c2', title: '观星雷室 · 地底浑仪', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `雷室深处豁然开朗。正中立着一座三人高的铜浑仪，环上嵌满磁砂，三百年来一刻没停过。\n\n${s.flags['雷洞清明'] ? '你手中的读数一笔没乱，与浑仪的转速分毫不差。浑仪底座上那尊铜人只抬了抬头。' : '你衣袍焦黑、读数残缺，浑仪底座上那尊铜人骤然起身，满身磁砂嗡嗡作响！'}\n\n铜人挡在浑仪之前，审视着擅入祖地的后辈。`,
    choices: [
      {
        label: '正面迎战守台铜人', hint: '高阶硬仗 · 观星台古铜人',
        cost: { month: 1 },
        combat: {
          enemy: 'star_golem',
          win: {
            text: '铜人的双拳在你剑下崩落一地磁砂！它退回浑仪底座坐定，身后的石壁缓缓移开，露出通往祖师道台的石梯。',
            effects: { expPct: 0.28, lawExp: 45, lawId: 'star', attrs: { 根骨: 3, 道心: 3 }, flag: { 雷池伏灵: true } },
            goto: 'wsa_qy_c3',
          },
          lose: {
            text: '铜人一拳把你砸上室壁，你吐血不止，却始终护着怀里的读数册。铜人看了那本册子许久，收手坐回原处，放你踏上道台。',
            effects: { hp: -75, attrs: { 道心: 4 }, lawExp: 22, lawId: 'star' },
            goto: 'wsa_qy_c3',
          },
        },
      },
      {
        label: '坐到浑仪底下，默诵《观天测灵录》', hint: '道心与悟性检定 · 浑仪洗心',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 道心: 0.014, 悟性: 0.012 },
          success: {
            text: '浑仪的转动与你的吐纳渐渐合拍，体内积年浊气与心魔随之散尽！铜人垂首一礼，坐回了原处。',
            effects: { expPct: 0.26, lawExp: 48, lawId: 'star', demon: -20, attrs: { 道心: 4, 悟性: 3 }, flag: { 雷池伏灵: true } },
            goto: 'wsa_qy_c3',
          },
          fail: {
            text: '浑仪越转越快，你神识跟不上，几乎昏厥过去，全凭一口执念撑到它慢下来，却也脱去了一层凡胎浊气。',
            effects: { hp: -60, demon: -10, lawExp: 20, lawId: 'star', attrs: { 根骨: 2 } },
            goto: 'wsa_qy_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_qy_c3', title: '观星雷室 · 祖师道台', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `道台之上，一尊青石蒲团蒙尘三百年，石壁刻着观星台第一任监正临终前的笔迹：「天象不欺人，欺人的是记天象的人。读数宁可空着，不可错着。」\n\n${s.flags['雷池伏灵'] ? '浑仪的影子正好落在石壁上，把壁下三百年没人填的读数格子一格一格照了出来。' : '壁上的刻字被灯一照，映出你满身伤痕却澄澈的双眼。'}`,
    choices: [
      {
        label: '照壁上的法门推算，专测妖邪出没', hint: '星辰法则大成 · 得宝与称号',
        cost: { month: 2 },
        outcome: {
          text: '你照着壁上的法门，把三百年空着的读数一格一格补齐。走出雷室那日，观星台各处罗盘齐齐一跳，监正把主台的夜值底册交到了你手里。',
          effects: { expPct: 0.36, lawExp: 85, lawId: 'star', attrs: { 根骨: 4, 道心: 4 }, contribution: 600, reputation: 90, items: ['jiuxiao_leifu', 'xingchen_sha', 'xingchen_sha', 'xingchen_sha'], title: '主台执笔', flag: { 观星台紫霄: true } },
        },
      },
      {
        label: '只看天象，不问杀伐', hint: '星辰法则 · 寿元与道心大涨',
        cost: { month: 2 },
        outcome: {
          text: '你在道台上坐了七日，看浑仪一圈一圈地转，把三百年的星位在心里走了一遍。出雷室时你气息温润如玉，却令心怀鬼胎者不敢直视。',
          effects: { expPct: 0.32, lawExp: 65, lawId: 'star', attrs: { 道心: 5, 悟性: 5 }, lifespan: 40, demon: -20, contribution: 580, reputation: 85, items: ['xingchen_sha'], title: '主台执笔', flag: { 观星台紫霄: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 三、丹霞谷（danxia · 14 节点）
   * 风味：三百年不灭丹火、满谷药香、百草园、地火狂炉、丹道商战、九转丹鼎三段链
   * ======================================================================== */
  {
    id: 'wsa_dx_01', title: '百草园霜灾', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "danxia"',
    text: '谷中三百年的丹火从未熄过，可今夜百草园却落下一场古怪的白霜。霜里藏着无数芝麻大小的「寒髓蛾」，一夜之间便啃枯了半亩百年灵草！\n\n管园的周药师急得胡子直翘：「这批灵草是下月开炉炼筑基丹的主料！用烈火硬烧会毁了药田地脉，可再拖两刻，三百株药苗全得死绝！」',
    choices: [
      {
        label: '用小火熏出药烟，赶走寒髓蛾', hint: '悟性与神识检定 · 护全药田',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 神识: 0.01 },
          success: {
            text: '你细细调控丹火温度，温热药烟贴着叶尖掠过，寒髓蛾纷纷坠地化水，三百株灵草竟保住九成！周药师喜极而泣，当场分你两株上品灵草。',
            effects: { contribution: 200, expPct: 0.14, lawExp: 18, lawId: 'pill', items: ['lingcao', 'qiannian_lingcao'], attrs: { 悟性: 2 } },
          },
          fail: {
            text: '火候稍急，烤焦了外围十余株嫩芽，虽总算赶跑了寒蛾，仍被周药师心疼地数落了半宿。',
            effects: { contribution: 90, attrs: { 悟性: 1 }, items: ['lingcao'] },
          },
        },
      },
      {
        label: '抢收快死的灵草，当场炼成丹', hint: '止损得利 · 获培元丹',
        cost: { month: 1 },
        outcome: {
          text: '与其眼看药力烂在泥里，不如趁药性未散即刻封存。忙活到天明，你不仅替谷里挽回大半损失，还顺手凝出一枚培元丹和一枚回灵丹。',
          effects: { items: ['peiyuan_dan', 'huiling_dan'], contribution: 150, lawExp: 14, lawId: 'pill', attrs: { 悟性: 2 } },
        },
      },
      {
        label: '顺着霜迹去找放虫的人', hint: '战斗 · 采药黑修',
        combat: {
          enemy: 'herb_thief',
          win: {
            text: '果然是外头眼红青崖生意的黑修暗放寒蛾！你在后山竹林将其拿获，起出半袋偷采灵草，大功一件。',
            effects: { contribution: 240, reputation: 25, stones: 220, items: ['lingcao'] },
          },
          lose: {
            text: '黑修撒出一把毒粉遁走山雾，你虽挂了点彩，总算惊跑了放虫之人。',
            effects: { hp: -35, contribution: 100 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_02', title: '斗丹台试火', pool: 'sect', tier: 2, weight: 8, minRealm: 1,
    require: 'sect() == "danxia"',
    text: '青崖坪上的斗丹台香烟缭绕，十二口青铜丹炉一字排开。谷中一年一度的「试火斗丹」今日开锣——所有参赛弟子蒙上双眼，全凭鼻尖药香与神识辨温，于一炷香内将七味相克灵药炼成一炉清心丹。\n\n你身旁是号称青崖小天才的苏衡，他已率先拍开炉盖，赤金炉火腾起三尺，引得台下喝彩连连。',
    choices: [
      {
        label: '稳住火候，慢火炼丹', hint: '悟性与神识检定 · 夺丹台魁首',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 悟性: 0.015, 神识: 0.012 },
          success: {
            text: '香燃将尽，你轻拍炉腹，三枚通体无瑕、隐现丹晕的上品清心丹破雾飞出！苏衡盯着自己那枚微焦的丹丸怔了半晌，终究服气抱拳。',
            effects: { contribution: 260, reputation: 35, expPct: 0.16, lawExp: 26, lawId: 'pill', items: ['qingxin_dan', 'zhuji_dan'], attrs: { 悟性: 3 } },
          },
          fail: {
            text: '最后收丹时火势微抖，虽未炸炉，丹丸表面却多了两道裂纹，惜败于苏衡半筹。但丹堂长老仍夸你配药极准。',
            effects: { contribution: 130, lawExp: 14, lawId: 'pill', items: ['qingxin_dan'], attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '冒险留一点寒药药性，以毒攻毒', hint: '气运与悟性检定 · 炼出异品宝丹',
        cost: { month: 1 },
        roll: {
          p: 0.45, attrs: { 气运: 0.014, 悟性: 0.012 },
          success: {
            text: '炉顶冲起一缕罕见的碧青丹雾！开炉竟得一枚罕见冰心雪莲丹，连坐镇高台的丹尊都起身拍案叫绝！',
            effects: { contribution: 320, reputation: 45, lawExp: 32, lawId: 'pill', items: ['bingxin_dan'], attrs: { 悟性: 3, 气运: 2 } },
          },
          fail: {
            text: '一声闷响，丹炉炸开满面黑灰，把你熏成了花猫。台下哄堂大笑，你也只好摸着鼻子领了份清炉苦差。',
            effects: { hp: -25, contribution: 60, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '不争第一，稳稳炼一炉卖钱', hint: '稳扎稳打 · 灵石与修为兼得',
        cost: { month: 1 },
        outcome: {
          text: '你按部就班控火出丹，虽无惊艳之举，却颗颗圆润饱满。管事按价收走成丹，给了你一笔可观灵石。',
          effects: { stones: 380, contribution: 140, lawExp: 14, lawId: 'pill', exp: 300 },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_03', title: '地火炉驯焰', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "danxia"',
    text: '青崖宗地底三百丈有一条赤炎火脉，谷中三百年不灭的丹火皆源于此。今晨地脉翻身，第七号地火室的铜锁阵眼骤然发红，炽白火舌顺着烟道狂喷而出，整座丹房热得连青石板都开始龟裂。\n\n火室里还温养着长老炼了七七四十九日的半炉凝丹散胚！若此刻关死火闸，整炉灵药立刻化灰。',
    choices: [
      {
        label: '冲进火室，重画控火的阵法', hint: '根骨与悟性检定 · 驯服暴焰保丹胚',
        cost: { month: 1 },
        roll: {
          p: 0.54, attrs: { 根骨: 0.012, 悟性: 0.014 },
          success: {
            text: '你汗如雨下却手稳如磐，九道灵诀打入火眼，狂躁的赤白火龙竟乖乖蜷回炉底！三日后丹成，长老豪爽地分你一枚凝丹散。',
            effects: { contribution: 320, reputation: 40, lawExp: 30, lawId: 'pill', items: ['jiejin_dan'], attrs: { 根骨: 2, 悟性: 2 } },
          },
          fail: {
            text: '地火反扑灼伤你的双臂，你拼死拖出丹炉外罩，丹胚虽损了三成药力，总算保住了药室未塌。',
            effects: { hp: -60, contribution: 160, items: ['bixue_dan'], attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '投寒潭玄冰髓压住地火', hint: '消耗寒潭玄冰髓 · 完美化解且悟丹道',
        cost: { item: 'bihai_xuanbing' },
        outcome: {
          text: '冰髓入火眼，轰鸣顿息，丹房内瞬间化作清亮的水火太极之象。长老惊叹连连，将一卷私藏火候手札赠予你。',
          effects: { contribution: 400, reputation: 50, lawExp: 40, lawId: 'pill', attrs: { 悟性: 4 }, expPct: 0.22 },
        },
      },
      {
        label: '拉下闸门封死地火，先保人', hint: '舍丹保人 · 稳妥无伤',
        outcome: {
          text: '闸门轰然落下，半炉丹胚化作焦炭。长老虽痛心疾首，叹了口气也没怪你：「丹毁了还能再炼，弟子烧没了可补不回来。」',
          effects: { contribution: 140, karma: 15, attrs: { 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_04', title: '盗丹贼夜袭', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "danxia"',
    text: '夜雨掩盖了谷口的药香。你照例巡视晾药阁，却闻到一股不属于任何灵草的铁锈腥味——三道黑影正从屋脊倒挂下来，手中钩爪直探阁内新炼成的筑基丹玉匣！\n\n为首那人背负鬼头厚刀，见你撞破行藏，冷笑一声：「青崖宗的软脚药罐子，交出玉匣饶你一命！」',
    choices: [
      {
        label: '撒药粉放烟，提剑去拦贼', hint: '战斗 · 断魂刀客',
        combat: {
          enemy: 'blade_rogue',
          win: {
            text: '辛辣的赤阳药烟迷了贼人双眼，你趁势欺身斩断鬼头刀，将三名盗丹贼悉数捆在药柱上！丹堂重赏贡献与灵丹。',
            effects: { expPct: 0.2, contribution: 300, reputation: 35, stones: 320, items: ['zhuji_dan'] },
          },
          lose: {
            text: '刀客刀法极狠，划伤你胸口夺走一匣边角丹丸遁入雨夜。幸得你拼死护住了最珍贵的主匣。',
            effects: { hp: -55, injury: 1, contribution: 120, attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '悄悄退出门，拉机关锁死阁楼', hint: '以智擒贼 · 无伤建功',
        roll: {
          p: 0.62, attrs: { 悟性: 0.012, 气运: 0.01 },
          success: {
            text: '铁闸落下的刹那，阁内迷魂药雾齐发。不出一刻钟，三名凶悍刀客便软倒在地，你连汗都没出一滴便拿了头功。',
            effects: { contribution: 280, stones: 300, attrs: { 悟性: 2, 神识: 2 } },
          },
          fail: {
            text: '贼人警觉极高，破窗逃窜时顺手顺走两瓶回灵丹，好在未伤及谷中弟子。',
            effects: { contribution: 100, attrs: { 神识: 1 } },
          },
        },
      },
      {
        label: '故意放走一个，撒药粉跟踪他', hint: '神识检定 · 端掉黑市接应点',
        roll: {
          p: 0.52, attrs: { 神识: 0.014, 气运: 0.01 },
          success: {
            text: '你循着夜光药粉一路追出三十里，竟牵出临河东市一家专门销赃的黑店！谷中执法队连夜端窝，分你三成赃款。',
            effects: { stones: 680, contribution: 320, reputation: 40, attrs: { 神识: 3 } },
          },
          fail: {
            text: '大雨冲淡了药粉气味，追出十里便失了踪迹，只捡到对方慌乱丢下的一袋灵草。',
            effects: { items: ['lingcao', 'lingcao'], contribution: 110 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_05', title: '试药人风波', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "danxia"',
    text: '青崖宗的规矩，新方初成必先试药。焦须长老端着一粒泛着诡异紫晕的丹丸，笑眯眯堵在你洞府门前：「老夫新改的延寿丹，药性比古方烈三倍！寻常外门经脉太脆扛不住，我看你筋骨扎实——吞不吞？成了寿元大涨，翻车了老夫亲自替你洗胃！」',
    choices: [
      {
        label: '直接吞下去', hint: '根骨与气运检定 · 博大造化',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 根骨: 0.012, 气运: 0.012 },
          success: {
            text: '丹药入腹如吞滚油，随即化作一股绵长青气游走四肢百骸！你筋骨噼啪作响，竟硬生生多出二十载寿元，长老激动得直拍大腿！',
            effects: { lifespan: 20, expPct: 0.2, attrs: { 根骨: 3 }, contribution: 260, stones: 300 },
          },
          fail: {
            text: '药力失控直冲天灵，你浑身起满红疹、连吐三日绿水。长老尴尬地赔了你一瓶大还丹和两百灵石封口。',
            effects: { hp: -50, items: ['dahuan_dan'], stones: 200, contribution: 150 },
          },
        },
      },
      {
        label: '先刮点药末验一验', hint: '悟性检定 · 显露丹道慧眼',
        roll: {
          p: 0.55, attrs: { 悟性: 0.015, 神识: 0.01 },
          success: {
            text: '「赤阳花遇冰蚕露必生燥毒，长老少了一钱甘草作引！」长老闻言如雷灌顶，当场收你做半月丹童，倾囊传授调药秘诀。',
            effects: { lawExp: 32, lawId: 'pill', attrs: { 悟性: 4 }, contribution: 280, items: ['yanshou_dan'] },
          },
          fail: {
            text: '你猜错了药引配比，被长老吹胡子瞪眼训了一通：「纸上谈兵！」好在他也忘了逼你吞药。',
            effects: { attrs: { 悟性: 1 }, contribution: 70 },
          },
        },
      },
      {
        label: '推辞，去抓头妖猪来试药', hint: '稳健机敏 · 无险得酬',
        outcome: {
          text: '那头铁甲猪吞药后先是浑身冒烟，半个时辰后竟精神抖擞撞塌半堵墙。长老大喜过望，分了你一笔跑腿灵石。',
          effects: { stones: 280, contribution: 120, attrs: { 气运: 1 } },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_06', title: '丹毒反噬', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "danxia" && char.sectRank >= 1',
    text: '青崖弟子最怕的不是斗法，是「丹毒积脉」。内门师姐柳如烟为冲结丹瓶颈连吞九枚破障丹，今夜丹毒骤然爆发，她蜷在冰玉榻上浑身青紫、神智迷乱，经脉随时可能寸断。\n\n药堂长老恰好外出采药，值守丹房里只剩你一人。',
    choices: [
      {
        label: '用真火加银针，帮她逼出丹毒', hint: '悟性与神识检定 · 救人且悟药理',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.012, 神识: 0.014 },
          success: {
            text: '整整六个时辰，你额头青筋暴起，终于将九缕黑紫丹毒尽数引出她掌心。柳如烟苏醒后感激不尽，赠你家传养神玉清丹，你也彻底明白了过犹不及的丹道铁律。',
            effects: { karma: 35, contribution: 300, lawExp: 30, lawId: 'pill', items: ['yangshen_dan'], attrs: { 神识: 2, 道心: 2 } },
          },
          fail: {
            text: '一缕残毒反窜入你经脉，好在最终稳住了柳如烟心脉，待长老归来一并将你二人救治妥当。',
            effects: { hp: -55, karma: 25, contribution: 200, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '先煎清心丹给她服下，稳住神智', hint: '消耗清心丹 · 稳妥救治',
        cost: { item: 'qingxin_dan' },
        outcome: {
          text: '冰凉药汁入喉，柳如烟狂乱的灵息迅速平复。三日后长老归谷，赞你处置得当，补赐双倍贡献。',
          effects: { karma: 30, contribution: 320, reputation: 30, attrs: { 道心: 3 }, demon: -8 },
        },
      },
      {
        label: '放传讯火鹤叫长老，自己守着她', hint: '谨慎行事 · 小耗灵力无大险',
        cost: { mp: 40 },
        outcome: {
          text: '你以温和木火护住她心口半个时辰，终等来别峰长老出手解毒。虽未居首功，却也稳妥保全了同门性命。',
          effects: { contribution: 160, karma: 15, exp: 380 },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_07', title: '药王旧方残页', pool: 'sect', tier: 4, weight: 6, minRealm: 2,
    require: 'sect() == "danxia" && char.sectRank >= 2',
    text: '青崖祖师阁修缮屋顶时，梁木暗匣里掉出半张焦黄残纸，上头记载着失传已久的「九转回春方」。\n\n可惜最关键的三味辅药早已被火烤成黑洞，只留下一句耐人寻味的批注：「生机极处藏死气，死气绝处生春芽。」谷中几位长老争论七日仍莫衷一是。',
    choices: [
      {
        label: '闭关两个月，自己推算缺的三味药', hint: '悟性检定 · 丹道大突破',
        cost: { month: 2 },
        roll: {
          p: 0.54, attrs: { 悟性: 0.015, 神识: 0.01 },
          success: {
            text: '你陡然拍案——那缺失的三味竟是极寒毒草与枯松灰！以毒激生，方成回春真意。照方开炉试炼，竟一次成丹，满谷药香三日不散！',
            effects: { expPct: 0.25, lawExp: 48, lawId: 'pill', contribution: 480, reputation: 60, items: ['yujian_yangshen', 'dahuan_dan'], attrs: { 悟性: 4 } },
          },
          fail: {
            text: '连废七炉灵草仍差最后一线火候，虽未彻底补全古方，你对阴阳药理的理解却深了一大截。',
            effects: { expPct: 0.16, lawExp: 24, lawId: 'pill', contribution: 160, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '带残页去请丹尊云和丹老指点', hint: '结缘云和丹老 · 换丹经妙理',
        cost: { month: 1, stones: 300 },
        outcome: {
          text: '云和丹老拿烟袋敲了敲残页，怪笑两声随手写下三个歪扭大字：「白痴，连霜枯草都想不到？」你恍然大悟，重谢老丹尊后携方回谷。',
          effects: { relation: { 云和丹老: 25 }, lawExp: 40, lawId: 'pill', contribution: 380, attrs: { 悟性: 3 }, items: ['juling_dan'] },
        },
      },
      {
        label: '把残页公开，让全谷一起研究', hint: '胸怀坦荡 · 声望与贡献俱佳',
        outcome: {
          text: '你未将古方藏私，反倒激发了全谷钻研热潮。半年后集众人之智补全八成，丹堂将你的名字刻于方首。',
          effects: { contribution: 360, reputation: 50, karma: 25, attrs: { 道心: 3, 魅力: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_08', title: '青崖开炉大典', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "danxia" && char.sectRank >= 2',
    text: '十年一度的青崖开炉大典，五域诸宗皆遣重使来观礼求丹。高台之上，重逾万斤的「青崖神鼎」轰鸣预热，谷主因闭关稳境，特命你代为主持第一炉元婴宝丹的开火仪式。\n\n然而开炉前夕，你敏锐地察觉主药「千年灵草」竟被人悄悄调包成灵气枯竭的伪品！若贸然下药，满城贵客面前炸炉，青崖三百年清誉将毁于一旦。',
    choices: [
      {
        label: '拿自己的千年灵草顶上，事后查内鬼', hint: '消耗千年灵草 · 完美成丹扬威五域',
        cost: { item: 'qiannian_lingcao', month: 1 },
        outcome: {
          text: '青崖神鼎丹云冲霄，九枚元婴玉露丹腾空绕台三匝！五域使者赞叹不绝。大典后你顺藤摸瓜揪出收受通远商会黑钱的药库内奸，谷主重赏灵丹与灵石。',
          effects: { contribution: 560, reputation: 85, lawExp: 50, lawId: 'pill', items: ['ningying_dan'], stones: 1200, attrs: { 道心: 3, 悟性: 3 } },
        },
      },
      {
        label: '推迟开炉，当众验药揭穿内奸', hint: '神识与魅力检定 · 雷霆震慑',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 神识: 0.014, 魅力: 0.012 },
          success: {
            text: '你手托伪草步上高台，一语道破调包手法，满场哗然！那名暗使脸色煞白当场遁逃未遂。换上真药后一炉成丹，青崖威严反增三分。',
            effects: { contribution: 520, reputation: 80, lawExp: 42, lawId: 'pill', stones: 900, attrs: { 神识: 3, 魅力: 3 } },
          },
          fail: {
            text: '虽揪出了伪草避免炸炉，大典却不得不延期三日，引来几名他宗长老暗中讥讽。',
            effects: { contribution: 240, reputation: 15, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '临场改药方，硬用假药开炉', hint: '悟性极高者可破局 · 险中证丹道',
        cost: { month: 1 },
        roll: {
          p: 0.45, attrs: { 悟性: 0.016, 道心: 0.01 },
          success: {
            text: '你临场拆解药方，以地火精粹强补药力缺口，竟在众目睽睽下把伪草炼出七成药效的奇丹！满座丹修起身长揖。',
            effects: { expPct: 0.28, lawExp: 65, lawId: 'pill', contribution: 600, reputation: 95, attrs: { 悟性: 5 } },
          },
          fail: {
            text: '丹鼎终究发出一声闷雷般的炸响，药烟呛散半场宾客。你引咎领罚，从此更懂丹道不容半点侥幸。',
            effects: { hp: -60, contribution: -80, reputation: -25, attrs: { 道心: 3 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_09', title: '青崖采药队 · 东岭山林遇险', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '苍茫东岭山林雾气弥漫，一支背着竹篓的青崖宗采药队正被一群狂躁妖兽围在枯木坡上。青崖弟子多精于控火而不善搏杀，眼看一头通臂灵猿挥拳砸碎了他们的护体火罩。\n\n领队药师背着一筐沾泥的百年灵草，朝路过的你嘶声喊道：「道友救命！只要护我们出林，篓里灵草任挑三株！」',
    choices: [
      {
        label: '冲进兽群，打退灵猿', hint: '战斗 · 通臂灵猿',
        combat: {
          enemy: 'spirit_ape',
          win: {
            text: '你硬接灵猿数拳，一招将其震退山谷。采药队千恩万谢，不仅送你上好灵草，还塞来一瓶青崖自产回灵丹。',
            effects: { expPct: 0.18, karma: 25, reputation: 30, items: ['qiannian_lingcao', 'huiling_dan'] },
          },
          lose: {
            text: '灵猿力大无穷，震得你虎口崩裂，好在替药队争取了喘息之机，一行人狼狈逃出雾林。',
            effects: { hp: -45, karma: 15, items: ['lingcao', 'liaoshang_dan'] },
          },
        },
      },
      {
        label: '放烟火吓散兽群，带药队沿溪逃', hint: '智取解围 · 轻松获酬',
        roll: {
          p: 0.62, attrs: { 悟性: 0.012, 气运: 0.01 },
          success: {
            text: '烟火炸响，灵猿一时失措。你领着药队贴着溪水掩盖气味安然出林，药师奉上灵石与丹药酬谢。',
            effects: { stones: 280, items: ['lingcao', 'peiyuan_dan'], karma: 20, attrs: { 悟性: 2 } },
          },
          fail: {
            text: '烟火反倒激怒了灵猿，你一路狂奔才甩掉追兵，好在药队也趁乱逃了出去。',
            effects: { hp: -25, stones: 150, karma: 15 },
          },
        },
      },
      {
        label: '躲着不动，事后捡散落的灵草', hint: '冷血逐利 · 损业力得灵草',
        outcome: {
          text: '你隐在树冠冷眼旁观，待青崖弟子燃尽底牌符箓杀出重围后，悄然落坡拾走两株散落的灵草。',
          effects: { items: ['lingcao', 'lingcao'], karma: -18, demon: 4 },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_10', title: '丹药禁运 · 丹霞与万宝', pool: 'world', tier: 3, weight: 7, minRealm: 2,
    text: '落霞城坊市一夜之间筑基丹暴涨三倍！原来万宝阁囤积了大半灵草强压丹霞谷供价，丹霞谷一怒之下宣布停售全部成丹，两宗商战波及九州。\n\n街头巷尾无数散修买不到续命丹药叫苦连天，而你恰好撞见万宝阁车队与丹霞谷弟子在城门外对峙。',
    choices: [
      {
        label: '居中调解，劝两宗各退一步', hint: '魅力与悟性检定 · 居中调停名利双收',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 魅力: 0.014, 悟性: 0.012 },
          success: {
            text: '你算清双方耗下去的灵石死账，提出「以成丹换海路奇草」的折中契约。两宗执事各退半步，坊市丹价应声回落，两边各赠你一份厚礼。',
            effects: { stones: 750, reputation: 55, karma: 30, items: ['zhuji_dan'], attrs: { 魅力: 3 } },
          },
          fail: {
            text: '两宗正打到火头上，谁也不肯听外人说教，你只得悻悻退场。',
            effects: { attrs: { 悟性: 1 } },
          },
        },
      },
      {
        label: '下乡收灵草，转卖给丹霞谷', hint: '商机敏锐 · 消耗 300 灵石大赚',
        cost: { stones: 300 },
        outcome: {
          text: '你在乡野小市低价收草再转手交给焦头烂额的丹霞管事，一进一出净赚翻倍灵石，还顺手换了枚聚灵丹。',
          effects: { stones: 950, items: ['juling_dan'], attrs: { 气运: 2 } },
        },
      },
      {
        label: '自己掏钱送疗伤丹给穷散修', hint: '雪中送炭 · 业力与人缘大涨',
        cost: { item: 'liaoshang_dan' },
        outcome: {
          text: '那名散修握着丹瓶红了眼眶，临走前把一张自己探得的野药谷地图塞进你手里。',
          effects: { karma: 40, reputation: 35, items: ['qiannian_lingcao'], attrs: { 道心: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_11', title: '残炉药香 · 求丹青崖', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '青崖宗外十里的迎客亭挤满了各方大修——玄衡的剑长老、朔部草滩的驯兽客、甚至还有裹着黑袍的散仙，全为求取青崖宗三年才开一炉的「天阶续命丹」。\n\n丹童捧着玉盘走出山门：「谷主说了，灵石我们不缺。唯有一件——谁能答出丹火为何三百年不灭，谁便排头号炉位。」',
    choices: [
      {
        label: '「因为求药救命的人从没断过。」', hint: '切中丹道本心 · 获头号求丹礼遇',
        cost: { stones: 600 },
        outcome: {
          text: '山门内传来一声苍老朗笑！丹童连忙奉上一枚尚带余温的松鹤延寿丹，并传话称青崖宗随时欢迎你来论丹。',
          effects: { items: ['yanshou_dan'], lawExp: 35, lawId: 'pill', reputation: 50, attrs: { 悟性: 3, 道心: 2 } },
        },
      },
      {
        label: '不争了，在亭里和丹修们交流', hint: '广结丹缘 · 悟性与法则精进',
        cost: { month: 1 },
        outcome: {
          text: '你在亭中煮茶听诸宗丹师争锋，一夜便胜过十年苦读，识海里多出数门控火奇技。',
          effects: { expPct: 0.2, lawExp: 38, lawId: 'pill', attrs: { 悟性: 4 } },
        },
      },
      {
        label: '悄悄买下丹童倒掉的药渣', hint: '慧眼拾遗 · 气运检定',
        cost: { stones: 180 },
        roll: {
          p: 0.6, attrs: { 气运: 0.015, 悟性: 0.01 },
          success: {
            text: '旁人嫌弃的焦黑药渣里，竟沉着一粒未曾化开的九转丹胎精粹！你回洞府二次提炼，修为与生机大涨。',
            effects: { expPct: 0.24, lifespan: 15, lawExp: 25, lawId: 'pill' },
          },
          fail: {
            text: '药渣里的灵气早已散尽，只熬出两碗苦涩无比的清火茶。',
            effects: { demon: -6, attrs: { 道心: 1 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_c1', title: '九转丹鼎 · 封火初启', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "danxia"',
    once: true,
    text: '青崖宗最深处的「红莲地窟」里，供奉着创派祖师留下的九转丹鼎。鼎身九条火龙浮雕沉睡百年，唯当谷中出现丹心澄明之辈，鼎耳才会自鸣。\n\n今日你步入地窟添火，九龙竟齐齐吐出赤金火丝！守窟老药婆佝偻着背递来三味主药：「九转鼎醒，非福即祸。开炉，还是退步？」',
    choices: [
      {
        label: '接过主药，用自己的丹火开炉', hint: '悟性与神识检定 · 开启九转丹道',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.014, 神识: 0.01 },
          success: {
            text: '鼎腹轰鸣，九条火龙如活物般游走鼎壁。第一转药液凝作琥珀清露，老药婆眼中精光暴涨：「稳住心神，地火三昧要来了！」',
            effects: { expPct: 0.18, lawExp: 28, lawId: 'pill', attrs: { 悟性: 3 }, flag: { 九转初成: true } },
            goto: 'wsa_dx_c2',
          },
          fail: {
            text: '炉火骤然窜高三丈，烤得你双掌起泡。好在你死守神识未让药液焦枯，勉强拖进了第二转火候。',
            effects: { hp: -45, lawExp: 16, lawId: 'pill', attrs: { 道心: 2 } },
            goto: 'wsa_dx_c2',
          },
        },
      },
      {
        label: '先投一株千年灵草当火引', hint: '消耗千年灵草 · 稳入二关',
        cost: { item: 'qiannian_lingcao', month: 1 },
        outcome: {
          text: '灵草化作漫天青雾裹住暴烈火龙，九转丹鼎发出清越钟鸣，首转竟成十成药力！',
          effects: { expPct: 0.2, lawExp: 32, lawId: 'pill', attrs: { 悟性: 3 }, flag: { 九转初成: true } },
          goto: 'wsa_dx_c2',
        },
      },
      {
        label: '自认本事不够，告退', hint: '守拙退出 · 止步此链',
        outcome: {
          text: '火龙重新敛入鼎身。老药婆轻叹：「知进退亦是药理。」顺手赐你一瓶培元丹。',
          effects: { items: ['peiyuan_dan'], attrs: { 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_c2', title: '九转丹鼎 · 三昧炼心', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `炉火行至第五转，红莲地窟竟凭空飘起一股甜腻异香，引动你平生未竟执念与贪欲，化作灼人的丹心魔火。\n\n${s.flags['九转初成'] ? '鼎内琥珀药液清亮稳固，替你挡住了大半灼心幻焰。' : '鼎内药液剧烈沸腾，一缕心魔顺着丹火倒灌进你的识海！'}\n\n「以身为炉，炼丹先炼心。」老药婆的声音远在雾外，眼前已凝出一尊与你一模一样的心魔幻影。`,
    choices: [
      {
        label: '斩碎心魔幻影，守住药液', hint: '心魔死战 · 心魔',
        cost: { month: 1 },
        combat: {
          enemy: 'heart_demon',
          win: {
            text: '三昧真火化作清莲在识海绽放，心魔惨嚎着化为精纯燃料反哺丹鼎！鼎壁六转至八转雷纹一气贯通！',
            effects: { expPct: 0.26, lawExp: 42, lawId: 'pill', demon: -20, attrs: { 道心: 4 }, flag: { 丹心无垢: true } },
            goto: 'wsa_dx_c3',
          },
          lose: {
            text: '你被心魔扯入往事泥潭，险些松开控火印诀。危急关头老药婆敲响青铜药杵将你震醒，鼎内残焰犹存一线生机。',
            effects: { hp: -55, demon: 6, lawExp: 20, lawId: 'pill', attrs: { 道心: 2 } },
            goto: 'wsa_dx_c3',
          },
        },
      },
      {
        label: '不斩心魔，拿心魔之火来炼丹', hint: '道心与悟性检定 · 化魔为火',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 道心: 0.014, 悟性: 0.014 },
          success: {
            text: '「毒药亦是良药，贪念亦是火种！」你大笑收束心魔火丝投入丹鼎，炉火骤由赤金转为澄澈青紫，臻至八转大成！',
            effects: { expPct: 0.28, lawExp: 48, lawId: 'pill', demon: -15, attrs: { 悟性: 4, 道心: 3 }, flag: { 丹心无垢: true } },
            goto: 'wsa_dx_c3',
          },
          fail: {
            text: '心火险些反客为主烧毁经脉，你连吐两口淤血才勉强稳住鼎温，总算撑到了九转临门。',
            effects: { hp: -60, demon: 8, lawExp: 22, lawId: 'pill' },
            goto: 'wsa_dx_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_dx_c3', title: '九转丹鼎 · 丹成九转', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `七七四十九日将满，红莲地窟穹顶竟浮现一抹青崖瑞云！九转丹鼎发出清越龙吟，炉盖自动浮起三寸，一粒流转九道金纹的绝世宝丹正欲破鼎飞遁。\n\n${s.flags['丹心无垢'] ? '宝丹嗅到你澄澈丹心，竟主动盘旋在你掌心之上不肯离去。' : '宝丹灵性暴烈，眼看便要化虹冲破地窟！'}\n\n老药婆浑浊的双眼落下两行热泪：「三百年了，青崖宗总算又炼出九转真丹！」`,
    choices: [
      {
        label: '把结丹献给谷里镇派', hint: '丹道法则大进 · 功德、贡献与称号',
        cost: { month: 1 },
        outcome: {
          text: '一缕先天药气融入肺腑，你寿元骤增、丹火永固。九转续命丹供入青崖祖殿，谷主亲赐你「青崖真火」尊号，全谷药师莫不俯首。',
          effects: { expPct: 0.34, lawExp: 85, lawId: 'pill', lifespan: 60, attrs: { 悟性: 5, 道心: 4 }, contribution: 650, reputation: 95, items: ['dahuan_dan', 'yanshou_dan'], title: '青崖真火', flag: { 九转丹成: true } },
        },
      },
      {
        label: '把结丹收进玉瓶，自己留着', hint: '独得九转续命丹 · 仙途无忧',
        cost: { month: 1 },
        outcome: {
          text: '你指诀一收，将流光溢彩的九转续命丹收入白玉瓶中。老药婆笑着摆手：「谁炼的便是谁的造化，拿去吧！」',
          effects: { expPct: 0.3, lawExp: 75, lawId: 'pill', attrs: { 悟性: 4, 气运: 3 }, contribution: 450, reputation: 80, items: ['jiuzhuan_dan'], title: '青崖真火', flag: { 九转丹成: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 四、天音寺（tianyin · 14 节点）
   * 风味：寺中不供佛只供一口古钟、梵钟崖枯坐、镇魔塔异动、因果机锋、大梵古钟三段链
   * ======================================================================== */
  {
    id: 'wsa_ty_01', title: '钟崖枯坐', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "tianyin"',
    text: '青石祠庙没有泥塑金身的正殿，镇外山崖尽头只悬着一口青绿铜斑的巨大古钟。山风灌过钟口，发出一声声似有若无的低嗡，听久了竟叫人胸口发闷、往事翻涌。\n\n扫地的老庙祝敲了敲你面前的青石：「今夜值崖。听见哭声别回头，听见有人念经别跟着念——都是你心里长出来的草。」',
    choices: [
      {
        label: '闭上眼，任钟声震过全身', hint: '道心检定 · 固本清心',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 道心: 0.014, 神识: 0.008 },
          success: {
            text: '三更之后，风中果然传出故人唤你小名的低语。你不应不辨，只听那口古钟嗡鸣归于沉寂，黎明时分浑身如水洗般透亮。',
            effects: { expPct: 0.16, demon: -16, attrs: { 道心: 3, 神识: 2 }, lawExp: 18, lawId: 'karma', contribution: 140 },
          },
          fail: {
            text: '耳畔杂音越来越响，你险些顺着心火站起身来。老庙祝在背后轻拍你肩头，那一掌冰凉如秋水，把你拉回石台。',
            effects: { demon: -5, attrs: { 道心: 2 }, contribution: 75 },
          },
        },
      },
      {
        label: '用指节敲石头，跟着钟声打节拍', hint: '悟性检定 · 初窥钟音杀伐',
        cost: { month: 1 },
        roll: {
          p: 0.52, attrs: { 悟性: 0.014, 神识: 0.01 },
          success: {
            text: '指尖叩石的微响竟与十丈铜钟产生共鸣，方圆三丈碎雪骤然悬停半空！老庙祝驻足看了你三息：「你听出钟里的杀机了。」',
            effects: { expPct: 0.18, lawExp: 24, lawId: 'karma', attrs: { 悟性: 2, 神识: 2 }, contribution: 180 },
          },
          fail: {
            text: '音律差了半拍，反震得你耳膜嗡嗡作响，鼻端渗出一缕淡血。',
            effects: { hp: -25, attrs: { 神识: 1 }, contribution: 70 },
          },
        },
      },
      {
        label: '就着钟声抄一卷《大音希声》', hint: '踏实修行 · 稳增修为与贡献',
        cost: { month: 1 },
        outcome: {
          text: '墨香混着冷雾，一夜写满十二页黄纸。虽无顿悟奇象，丹田灵力却比平日沉实了一圈。',
          effects: { exp: 320, contribution: 120, demon: -8, attrs: { 道心: 1 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_02', title: '镇魔塔异动', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "tianyin"',
    text: '三更天，祠后的九层镇魔塔忽然传来铁链崩响！塔底镇压着百年前从北境捉回的怨煞恶魂，今夜恰逢朔月阴盛，第三层的朱砂符印裂开了一道手指宽的缝。\n\n浓黑怨气从石缝里嘶嘶涌出，如无数双枯手抓向塔廊灯火。值夜的守祠师兄满头大汗地按住镇符：「快！压不住这口阴眼，塔里三百厉鬼都要翻身！」',
    choices: [
      {
        label: '冲进塔廊，把逃出的怨魂打回去', hint: '战斗 · 怨魂',
        cost: { month: 1 },
        combat: {
          enemy: 'ghost',
          win: {
            text: '你口诵伏魔咒印，掌风夹着清越钟音劈碎黑雾，将厉鬼硬生生拍回塔心石棺！守祠弟子趁势补全朱砂符印，塔身重归死寂。',
            effects: { expPct: 0.2, contribution: 260, karma: 25, demon: -10, lawExp: 22, lawId: 'karma', items: ['poxie_fu'] },
          },
          lose: {
            text: '阴寒怨气钻入护体灵光，冻得你四肢僵麻。幸得祠老及时敲响崖上古钟，一声钟鸣震散残魂。',
            effects: { hp: -50, contribution: 110, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '贴镇魔破邪符封缝，一起念经', hint: '消耗镇魔破邪符 · 慈悲渡厄',
        cost: { item: 'poxie_fu' },
        outcome: {
          text: '金红符纸化作一轮符文光轮堵死裂缝，塔内凄厉尖啸竟渐渐转作低沉呜咽。那一夜有七缕沉怨自行散去，化作功德清光绕你周身。',
          effects: { karma: 45, demon: -18, contribution: 300, attrs: { 道心: 4 }, lawExp: 26, lawId: 'karma' },
        },
      },
      {
        label: '跑去撞警钟，叫全祠来封塔', hint: '守序无险 · 稳妥止灾',
        outcome: {
          text: '三声厚重钟鸣滚过山谷，十里内草木皆震，塔底怨煞瞬间萎靡大半。主祠赞你临危不乱，记你一笔守夜功。',
          effects: { contribution: 160, reputation: 20, attrs: { 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_03', title: '讲经石考问', pool: 'sect', tier: 2, weight: 8, minRealm: 1,
    require: 'sect() == "tianyin"',
    text: '秋叶铺满讲经石。祠里三位白眉祠老盘坐松下，每逢十五便考问门下弟子。前头三名庙祝背诵经文滚瓜烂熟，却全被老人一竹杖敲了回去。\n\n轮到你上前，居中的那位祠老只敲了敲空荡荡的木鱼：「青石祠庙既不供佛，也不念经求往生。那老朽问你——钟响时，是谁在听？」',
    choices: [
      {
        label: '不说话，伸手按住木鱼', hint: '无言破执 · 悟得最深',
        outcome: {
          text: '木鱼声戛然而止。满院落叶无声。那位祠老盯着你的手看了许久，忽然哈哈大笑，从袖中取出一串百年檀木念珠递来：「大音希声，你倒比那几个背书的省事。」',
          effects: { expPct: 0.2, lawExp: 28, lawId: 'karma', attrs: { 悟性: 3, 道心: 3 }, demon: -14, contribution: 240 },
        },
      },
      {
        label: '「妖魔怕，苦人安，我只听见铜响。」', hint: '实相清净 · 道心大进',
        outcome: {
          text: '三位祠老相视颔首。「不着鬼神，不着虚妄，是好根器。」居中的祠老亲手为你点破一处神识滞涩之穴。',
          effects: { expPct: 0.16, attrs: { 道心: 4, 神识: 2 }, contribution: 200, demon: -10 },
        },
      },
      {
        label: '引经据典，讲钟声镇魂的道理', hint: '重术轻悟 · 悟性小进',
        outcome: {
          text: '祠老听完轻轻摇头：「法理通了，人还站在门外。」倒也没敲你竹杖，只罚你多抄两卷清心咒。',
          effects: { exp: 340, attrs: { 悟性: 2 }, contribution: 110 },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_04', title: '雨夜因果试', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "tianyin"',
    text: '替祠里出门送药的路上，你在破败山神庙避雨，一名满脸刀疤的壮汉跪在门前磕得头破血流——他曾是横行三县的悍匪，半年前金盆洗手救下一村水灾，今夜却被当年仇家之子一路追杀至此。\n\n门外雨幕里，那名提着豁口柴刀的少年双目赤红，浑身发抖地盯着庙门：「庙里的！他杀了我爹娘全家！你护着他，青石祠庙的钟声还管不管冤魂？」',
    choices: [
      {
        label: '不拦复仇，让两人立生死状了断', hint: '不代天断业 · 因果法则感悟',
        outcome: {
          text: '你收起护身灵光退至檐下：「前孽是你种，今日是你收；仇恨报于此人，不得再连累他救过的无辜人。」最终悍匪弃刀受死，少年痛哭焚刀离去。你立在雨里，头一次看清因果丝线何其冰冷又公允。',
          effects: { lawExp: 32, lawId: 'karma', attrs: { 道心: 4, 悟性: 2 }, expPct: 0.16, contribution: 180 },
        },
      },
      {
        label: '带悍匪回祠赎罪，给少年灵石补偿', hint: '以慈悲止杀 · 消耗 260 灵石',
        cost: { stones: 260 },
        outcome: {
          text: '少年咬牙恨你多管闲事，却终究接过灵石背着年幼妹妹去了镇上。那悍匪在青石祠庙挑了三十年水，临终前微笑闭目。可那根因果丝，却系到了你的肩头。',
          effects: { karma: 35, attrs: { 道心: 3 }, demon: -8, contribution: 210 },
        },
      },
      {
        label: '念一段往生咒，劝少年放下刀', hint: '魅力与道心检定 · 渡化怨毒',
        roll: {
          p: 0.5, attrs: { 道心: 0.012, 魅力: 0.012 },
          success: {
            text: '沉静钟音涤去少年眉间黑气，他跪在泥水里大哭一场，终究未让仇恨毁掉自己后半生，那悍匪亦自断一臂以谢血债。',
            effects: { karma: 45, demon: -16, lawExp: 28, lawId: 'karma', attrs: { 道心: 4 }, contribution: 240 },
          },
          fail: {
            text: '「未经他人苦，莫劝他人善！」少年嘶声斥你虚伪，转身冲入暴雨。你掌心念珠冰凉，一时无言。',
            effects: { demon: 6, attrs: { 悟性: 2 }, contribution: 80 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_05', title: '抄经血墨', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "tianyin"',
    text: '祠庙后殿供着一卷古怪的无字旧经。每逢雨夜，经卷便会渗出细弱哭声，听说是早年一位老庙祝收拢的战乱遗孤执念，唯有以至诚真元研磨朱砂金墨重写经文，方能安抚其灵。\n\n前两位庙祝抄到一半便被经卷里的悲意勾动心魔，呕血退了出来。',
    choices: [
      {
        label: '用自己的血调朱砂，一口气抄完', hint: '耗气血换大功德 · 因果与神识俱进',
        cost: { hp: 40, month: 1 },
        outcome: {
          text: '笔锋落罢最后一划，旧经金光大盛，殿内呜咽化作清朗童谣随风散去。经卷反哺一缕古老的清净之意，令你神识清明倍增。',
          effects: { expPct: 0.2, karma: 40, demon: -18, lawExp: 28, lawId: 'karma', attrs: { 神识: 3, 道心: 3 }, contribution: 260 },
        },
      },
      {
        label: '不着急，分两个月慢慢抄', hint: '稳扎稳打 · 耗时两月无损圆满',
        cost: { month: 2 },
        outcome: {
          text: '你每日只写百字，不急不躁。两月之后经成卷合，祠老抚卷叹息，赐你一枚清心丹与厚厚一笔贡献。',
          effects: { items: ['qingxin_dan'], contribution: 220, attrs: { 道心: 3 }, demon: -12 },
        },
      },
      {
        label: '大喝一声，直接震散经里的执念', hint: '刚猛破邪 · 略损慈悲得战意',
        outcome: {
          text: '一声断喝如闷雷炸响后殿，哭声立止，旧经却也暗淡了三分。祠老皱眉看你一眼，终究只叹了一声「怒目亦是法」。',
          effects: { expPct: 0.14, attrs: { 根骨: 2 }, karma: -5, contribution: 120 },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_06', title: '镇邪咒破妄', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "tianyin" && char.sectRank >= 1',
    text: '青石镇外的回音峡终年浓雾不散，峡壁天然回荡百倍声波。祠中弟子要把《守祠镇魂咒》练到小成，必入峡中迎着乱石回声，把镇邪咒喊得压过回声。\n\n可近来峡深处潜入了一头擅织幻雾的妖兽，借回音放大迷魂之音，已令两名祠中弟子迷失其中。',
    choices: [
      {
        label: '走进峡里，用镇邪咒硬冲妖雾', hint: '战斗 · 裂云雷鹏',
        cost: { month: 1 },
        combat: {
          enemy: 'thunder_roc',
          win: {
            text: '你的镇邪咒撞上雷鹏长啸，竟借峡壁九重回音将其震得羽翼翻飞、狼狈逃窜！两名昏迷同门安然获救，你亦借此把音律神通推升一境。',
            effects: { expPct: 0.24, contribution: 340, reputation: 40, lawExp: 32, lawId: 'karma', attrs: { 根骨: 2, 神识: 3 } },
          },
          lose: {
            text: '狂风电鸣反震得你气血翻涌，好在强提一口气喝出咒声，惊醒了两名同门，三人结阵退出了雾峡。',
            effects: { hp: -65, contribution: 180, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '封住耳朵，只靠神识找人', hint: '神识检定 · 巧避正面恶战',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 神识: 0.014, 道心: 0.01 },
          success: {
            text: '你封住六识听觉，任凭幻音如潮却毫发无伤，悄无声息将两名同门背出回音峡，祠老赞你定力过人。',
            effects: { contribution: 280, karma: 25, attrs: { 神识: 4, 道心: 2 }, items: ['jingang_fu'] },
          },
          fail: {
            text: '雾峡迷路耗去大半灵力，虽终将同门寻回，自己却累得险些虚脱。',
            effects: { mp: -55, contribution: 150, attrs: { 神识: 2 } },
          },
        },
      },
      {
        label: '在峡口摆铜钹聚音，远远震醒同门', hint: '悟性破局 · 稳健圆满',
        outcome: {
          text: '你借铜钹聚音直入峡腹，清亮钹音如一柄利刃剖开幻雾，两名师兄应声清醒奔出峡口。',
          effects: { contribution: 220, lawExp: 22, lawId: 'karma', attrs: { 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_07', title: '渡化古战场', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "tianyin" && char.sectRank >= 2',
    text: '西陲的「饮马川」曾是千年前正魔决战古战场，入秋后阴气反涌，每到子时便见断戟寒光、阴兵列阵，方圆百里农田尽荒。\n\n青石祠庙奉五域之请设七日水陆法会超度亡魂，可法会行至第六夜，地底竟钻出一尊披挂残甲的结丹阴煞尸将，执戈直劈法坛！',
    choices: [
      {
        label: '提铁杖下坛，正面打尸将', hint: '恶战 · 阴煞尸将',
        cost: { month: 1 },
        combat: {
          enemy: 'corpse_general',
          win: {
            text: '金色掌印拍碎玄黑尸甲，尸将眼眶中千年不甘的幽火终于熄灭，缓缓单膝跪地化作一捧黄沙。漫天阴兵齐齐放下断戈，随黎明钟声消散于天际。',
            effects: { expPct: 0.28, karma: 55, contribution: 480, reputation: 65, lawExp: 42, lawId: 'karma', items: ['donghuang_zhong'] },
          },
          lose: {
            text: '尸毒侵蚀护体灵光，你呕血退回法坛，凭全祠上下合力诵经才勉强将其重新压回地底。',
            effects: { hp: -85, injury: 2, karma: 25, contribution: 240, attrs: { 道心: 3 } },
          },
        },
      },
      {
        label: '坐着不动，念经超度它', hint: '道心与神识检定 · 无兵刃而伏强煞',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 道心: 0.015, 神识: 0.012 },
          success: {
            text: '尸将重戈悬在你眉心半寸却再也劈不下去——那股磅礴无私的心意照见它生前也是护土忠魂。一声长叹后，千军化作点点金萤直入云霄！',
            effects: { expPct: 0.26, karma: 70, demon: -25, contribution: 500, reputation: 75, lawExp: 50, lawId: 'karma', attrs: { 道心: 5 } },
          },
          fail: {
            text: '千年戾气实在太重，经声险些被反冲震裂识海，幸得身边师兄及时敲响引魂磬助你撑过此劫。',
            effects: { hp: -55, mp: -50, karma: 25, contribution: 220 },
          },
        },
      },
      {
        label: '退到外围布阵，先把它封住', hint: '以阵锁煞 · 稳妥少损',
        outcome: {
          text: '你知强渡恐生大变，果断改度为封。虽未彻底平息饮马川阴气，却保住了百余名随行祠众的性命。',
          effects: { contribution: 280, karma: 20, lawExp: 22, lawId: 'array', attrs: { 悟性: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_08', title: '戒律堂断业', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "tianyin" && char.sectRank >= 2',
    text: '戒律堂香烟肃穆。一名年轻的守祠弟子玄明跪在青砖上，衣上血迹斑斑——他在镇外目睹三名邪修屠村，因来不及请示祠里，竟动了杀戒将三贼格杀当场，还一怒毁了贼首元神。\n\n依青石祠庙古规，蓄意杀生灭魂者须废去半身修为、逐出祠门。执戒的祠老闭目不语，将判笔递到你手中：「{name}，你如今已是祠里的栋梁，这一笔你来落。」',
    choices: [
      {
        label: '判：功过相抵，罚面壁三年', hint: '明辨本末 · 赢得祠中人心',
        outcome: {
          text: '你落笔如铁，满堂守祠弟子无不松了口气。执戒的祠老睁眼望你良久，微微颔首：「戒律是护心之栏，不是绑死手脚的绳。你懂得青石祠庙的钟为何而鸣。」',
          effects: { contribution: 460, reputation: 70, karma: 40, attrs: { 道心: 5, 魅力: 3 }, lawExp: 38, lawId: 'karma' },
        },
      },
      {
        label: '判：按戒重罚，让他下山护民赎罪', hint: '法不容情却留生路 · 因果深悟',
        outcome: {
          text: '玄明含泪叩首领命，此后十年孤身走遍北岭斩妖护民，成了北岭一带人人敬畏的镇邪人。戒律堂记你处事公允老辣。',
          effects: { contribution: 420, karma: 35, lawExp: 45, lawId: 'karma', attrs: { 悟性: 3, 道心: 3 }, items: ['yujian_yinguo'] },
        },
      },
      {
        label: '替玄明受罚，去崖上枯坐三个月', hint: '以身代业 · 心魔尽涤',
        cost: { month: 3 },
        outcome: {
          text: '你在冷风钟声里静坐九十日，将旁人杀业化入自身静定之中。下崖那日，全祠上下合掌相迎，你双目澄明如古井无波。',
          effects: { karma: 65, demon: -30, attrs: { 道心: 6 }, expPct: 0.25, contribution: 500, reputation: 80 },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_09', title: '钟声十里 · 祠庙除祟', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '夜半临河驿站鬼哭啾啾，镇上三家客栈接连有行商丢了魂魄。两名赤脚草鞋的青石祠庙庙祝正托着一只青铜小钟立在街心，每摇一响，满街黑雾便退缩三尺。\n\n可惜小钟裂了一道细缝，压不住屋顶盘踞的阴魂群。年长的庙祝望向灯下独坐的你，拱手笑道：「客官眉间灵气清亮，可愿借三分真元助老朽稳住钟声？」',
    choices: [
      {
        label: '往铜钟里输真元，帮他们驱鬼', hint: '消耗灵力 · 结祠庙善缘',
        cost: { mp: 35 },
        outcome: {
          text: '铜钟嗡然大作，清亮音浪荡出十里，屋顶群祟如雪消融！老庙祝拱手长揖，赠你一张青石祠庙亲绘的镇魔破邪符。',
          effects: { karma: 35, reputation: 35, items: ['poxie_fu'], demon: -12, attrs: { 道心: 2 } },
        },
      },
      {
        label: '跳上屋顶，直接杀领头的怨魂', hint: '战斗 · 怨魂',
        combat: {
          enemy: 'ghost',
          win: {
            text: '你凌空一击打散鬼雾，镇上昏睡的行商纷纷苏醒。驿站商贾凑出灵石厚谢，两名庙祝亦赞你果决侠义。',
            effects: { expPct: 0.18, stones: 320, karma: 30, reputation: 35 },
          },
          lose: {
            text: '怨魂尖啸震伤你心神，幸得街心铜钟骤响将其逼退，保住了小镇平安。',
            effects: { hp: -40, karma: 15, demon: -5 },
          },
        },
      },
      {
        label: '关门不出，在屋里听钟声', hint: '清静自修 · 抚平心魔',
        outcome: {
          text: '你在窗内细听那穿透夜雨的钟音，不觉心火尽消，待天明时客栈外已风平浪静。',
          effects: { demon: -10, attrs: { 神识: 2 }, lawExp: 14, lawId: 'karma' },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_10', title: '钟声斗玄阴 · 阴山渡厄', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '阴山乱葬岗上空，金光与鬼火撕裂了夜幕！\n\n青石祠庙十二名守祠弟子敲响行军铜钟，欲将百年前战死的三千孤魂尽数超度；而幽谷阴司的黑袍执事却摇动万魂幡，冷笑着要收这批煞魂回枯骨幽谷祭炼鬼兵。「庙里的少管闲事！」鬼修尖笑，「他们死都不愿散，凭什么由你们超度？」',
    choices: [
      {
        label: '帮青石祠庙打退玄阴鬼修', hint: '战斗 · 玄阴鬼修（结丹战力）',
        combat: {
          enemy: 'corpse_general',
          win: {
            text: '金光破开万魂黑雾，玄阴执事咬牙收幡遁走。三千战魂随钟声化雨归天，青石祠庙领队的祠老赠你一份重礼。',
            effects: { expPct: 0.24, karma: 45, reputation: 55, demon: -15, lawExp: 30, lawId: 'karma', items: ['bingxin_dan'] },
          },
          lose: {
            text: '鬼幡煞气汹涌，你负伤退入守祠弟子的阵中，虽未全胜，终究保住了大半孤魂免沦为鬼奴。',
            effects: { hp: -65, karma: 25, reputation: 25 },
          },
        },
      },
      {
        label: '暗中帮幽谷阴司，换他们的宝物', hint: '偏袒鬼道 · 业力下降得冥晶与法宝',
        outcome: {
          text: '你一记冷招打断祠众结阵的节拍，鬼修趁势卷走大半精魄。临遁前黑袍执事抛来一块阴山冥晶与一袋灵石：「识时务，幽谷阴司欠你一份人情。」',
          effects: { karma: -35, demon: 8, stones: 650, items: ['jiuyou_mingjing'], lawExp: 25, lawId: 'space' },
        },
      },
      {
        label: '站到两边中间，让战魂自己选', hint: '道心与神识检定 · 超然破局',
        roll: {
          p: 0.54, attrs: { 道心: 0.014, 神识: 0.012 },
          success: {
            text: '你高声一喝，竟然让混乱煞潮安静一瞬！两千倦魂随钟声散去，八百执念未消者自愿随玄阴而去。祠庙与阴司两边的执事惊异于你的气魄，竟同时收手退兵。',
            effects: { expPct: 0.22, lawExp: 40, lawId: 'karma', reputation: 65, attrs: { 道心: 4, 魅力: 3 } },
          },
          fail: {
            text: '战魂早已神智迷失，两宗也不买你的账，险些被余波卷入，只得狼狈抽身。',
            effects: { hp: -40, attrs: { 悟性: 2 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_11', title: '借钟镇心魔', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '临近大境突破的修士最惧心魔反噬，于是每逢岁末，青石祠庙门外便排起长队——连素来傲气的散修老怪与世家家主都肯放低身段，只求登钟崖听老主祠亲手敲响一次古钟。\n\n祠门口迎客的庙祝微笑相迎：「撞钟不收灵石，只问客官肯舍去心里哪一样执念。」',
    choices: [
      {
        label: '排队上崖，听主祠敲一次钟', hint: '心魔大减 · 突破成算提升',
        cost: { month: 1 },
        outcome: {
          text: '「铛——」浑厚铜音如春雷滚过识海，积郁经年的焦躁、杀意与畏惧被震得片甲不留！下山时你步履轻快，破境瓶颈竟松动了几分。',
          effects: { demon: -35, breakBonus: 12, attrs: { 道心: 4 }, lawExp: 25, lawId: 'karma' },
        },
      },
      {
        label: '捐香火灵石，换在钟下坐三天', hint: '消耗 800 灵石 · 顿悟与神识大涨',
        cost: { stones: 800, month: 1 },
        outcome: {
          text: '庙祝收下灵石，转进义仓作赈灾粮款。你在古钟下枯坐三昼夜，识海宽阔了整整一圈，寿元亦添数载。',
          effects: { expPct: 0.24, attrs: { 神识: 4, 道心: 3 }, lifespan: 15, karma: 30, demon: -20 },
        },
      },
      {
        label: '笑说「心魔我自己斩」，不听钟', hint: '自信傲骨 · 悟性与声望兼得',
        outcome: {
          text: '老主祠闻言朗声大笑，竟破例邀你入后堂喝了一壶山泉野茶。茶毕你虽未听钟，道心却凭空多了几分定力。',
          effects: { attrs: { 道心: 4, 悟性: 3 }, reputation: 45, expPct: 0.18 },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_c1', title: '青石古钟 · 无相听音', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "tianyin"',
    once: true,
    text: '青石祠庙开山古钟已三十年未曾主动齐鸣，今日黎明却无风自响九声，震落满崖松雪！\n\n主祠合掌步出空殿，神色凝重地望向你：「古钟自择传人。凡敢入钟腹枯坐七日者，若能熬过百相心魔与九重钟音，便可承接祠里秘传的《大音希声》真谛。{name}，你敢进这口暗钟吗？」',
    choices: [
      {
        label: '放下法宝，光脚进钟里打坐', hint: '道心检定 · 净身入钟启三关',
        cost: { month: 1 },
        roll: {
          p: 0.6, attrs: { 道心: 0.014, 神识: 0.01 },
          success: {
            text: '厚重钟壁落下，外界天光瞬间隔绝。一片绝对沉寂之中，你的心跳声竟如惊雷炸响，随即与古钟铭文产生奇妙共振。',
            effects: { expPct: 0.2, demon: -15, lawExp: 26, lawId: 'karma', attrs: { 道心: 3 }, flag: { 钟腹澄明: true } },
            goto: 'wsa_ty_c2',
          },
          fail: {
            text: '漆黑与死寂如潮水压迫神魂，你喘息渐重，险些按捺不住推壁而出，好在默诵清心咒撑过了头三日。',
            effects: { hp: -40, demon: 5, attrs: { 道心: 2 } },
            goto: 'wsa_ty_c2',
          },
        },
      },
      {
        label: '先吃一枚冰心雪莲丹，再进钟里', hint: '消耗冰心雪莲丹 · 稳入二关',
        cost: { item: 'bingxin_dan', month: 1 },
        outcome: {
          text: '冰凉药意如明月悬照识海，钟腹内的压抑瞬间化作清凉静境。古钟内壁万千古符文齐齐绽出淡金微光！',
          effects: { expPct: 0.2, demon: -25, lawExp: 32, lawId: 'karma', attrs: { 道心: 3, 神识: 2 }, flag: { 钟腹澄明: true } },
          goto: 'wsa_ty_c2',
        },
      },
      {
        label: '自觉定力不够，婉拒', hint: '守拙退步 · 止步此次传承',
        outcome: {
          text: '主祠微笑合掌：「不贪机缘，也是机缘。」古钟缓缓归寂。',
          effects: { attrs: { 道心: 2 }, demon: -8, contribution: 120 },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_c2', title: '青石古钟 · 心魔百相', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `钟腹第五日，外头主祠撞下第一记钟槌！\n\n轰然巨响在狭小钟腔里翻卷百倍，漆黑虚空映出你平生最畏惧的百般幻相：寿尽枯骨、挚友背叛、道基尽毁、沦为魔奴。${s.flags['钟腹澄明'] ? '你心神澄澈，看得出幻相边缘透出的铜绿钟壁。' : '钟音如重锤直砸眉心，百相心魔已化作实质扑面而来！'}`,
    choices: [
      {
        label: '正面出手，打散心魔幻影', hint: '死战 · 心魔',
        cost: { month: 1 },
        combat: {
          enemy: 'heart_demon',
          win: {
            text: '一记镇邪符印拍碎虚妄，百相心魔齐齐化作金烟消散！古钟发出清越悠长的龙吟，内壁现出开祠先人留下的最后一卷音纹。',
            effects: { expPct: 0.28, demon: -25, lawExp: 45, lawId: 'karma', attrs: { 道心: 4, 神识: 3 }, flag: { 钟内破魔: true } },
            goto: 'wsa_ty_c3',
          },
          lose: {
            text: '心魔利爪撕裂你的心神，你呕出一口心头淤血，却死死没有挪动半步蒲团。幻相终在黎明前不甘散去。',
            effects: { hp: -65, demon: -5, lawExp: 20, lawId: 'karma', attrs: { 道心: 3 } },
            goto: 'wsa_ty_c3',
          },
        },
      },
      {
        label: '不躲不打，任幻象自己散去', hint: '道心与悟性检定 · 慈悲化魔',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 道心: 0.015, 悟性: 0.012 },
          success: {
            text: '你向心魔合掌微笑：「你也是我，坐下听钟吧。」话音未落，狰狞魔影顿失凭依，化作漫天金莲反哺你的神魂！',
            effects: { expPct: 0.26, demon: -30, lawExp: 50, lawId: 'karma', attrs: { 道心: 5, 悟性: 3 }, flag: { 钟内破魔: true } },
            goto: 'wsa_ty_c3',
          },
          fail: {
            text: '一念动摇，幻相险些夺走你的心神，危急时刻外头主祠连撞三钟将你震醒。虽险些失守，总算熬到了第七日。',
            effects: { hp: -50, demon: 5, lawExp: 22, lawId: 'karma' },
            goto: 'wsa_ty_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_ty_c3', title: '青石古钟 · 大音希声', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `第七日破晓，古钟缓缓升起三尺，万丈晨光倾泻而入。你盘坐青石之上，周身尘埃不染。\n\n${s.flags['钟内破魔'] ? '你眉心隐现一枚淡金色古钟印记，方圆百里妖魔齐齐感到一阵源自灵魂深处的战栗。' : '你衣袍微破，双目却澄澈得能照见人心底细。'}\n\n主祠率全祠上下与三百镇民于崖畔相迎：「七日已满，{name}，你从钟里听到了什么？」`,
    choices: [
      {
        label: '「愿用钟声渡尽天下苦难。」', hint: '大慈大悲 · 因果法则、寿元与称号',
        cost: { month: 1 },
        outcome: {
          text: '话音落地，古祠古钟不敲自鸣，清音传出百里，山谷百花逆季绽放。主祠赐你镇狱古钟法宝，全祠尊你为「听钟证寂」的守钟人。',
          effects: { expPct: 0.35, lawExp: 85, lawId: 'karma', karma: 60, demon: -35, lifespan: 50, attrs: { 道心: 6, 神识: 4 }, contribution: 650, reputation: 95, items: ['donghuang_zhong'], title: '听钟证寂', flag: { 古祠传灯: true } },
        },
      },
      {
        label: '「我的道，只在眼下这一刻。」', hint: '枯坐明心 · 极致悟性与道心',
        cost: { month: 1 },
        outcome: {
          text: '满崖寂然无声，唯有松风过耳。你一念通透因果轮回之理，突破瓶颈再无心魔之忧。',
          effects: { expPct: 0.34, lawExp: 90, lawId: 'karma', demon: -40, breakBonus: 18, attrs: { 道心: 6, 悟性: 5 }, contribution: 600, reputation: 90, items: ['yujian_yinguo', 'tiandao_lotus'], title: '听钟证寂', flag: { 古祠传灯: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 五、万象书院（wanxiang · 14 节点）
   * 风味：不练剑练字，字成阵阵杀人、观星台、禁书楼、儒将外交、观星大阵三段链
   * ======================================================================== */
  {
    id: 'wsa_wx_01', title: '墨阵大考', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "wanxiang"',
    text: '清明小雨落进客卿堂后院的墨池，一年一度的「一字定阵」考校在青石长廊摆开。主考的老客卿袖手立于廊端，将三十六张白宣铺在风口，身后则是六尊蓄势待发的机关弩傀。\n\n「客卿堂的人不练铁剑，练笔锋。」老客卿淡声道，「半炷香内，各写一字成阵。能挡住三轮灵箭不破宣纸者，记为上等。」',
    choices: [
      {
        label: '写一个「镇」字，立起墨墙挡箭', hint: '悟性与神识检定 · 以稳破锐',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.014, 神识: 0.01 },
          success: {
            text: '黑墨离纸三寸凝成铁画银钩，三轮灵箭撞上墨墙纷纷折断坠地！主考的老客卿抚须赞道：「笔沉气厚，已有大家气象。」',
            effects: { expPct: 0.16, lawExp: 20, lawId: 'array', attrs: { 悟性: 2, 神识: 2 }, contribution: 180 },
          },
          fail: {
            text: '第三轮灵箭穿透了右下角墨纹，宣纸撕裂半寸。老客卿摇头批了个「中下」，指点你运笔收尾太急。',
            effects: { attrs: { 悟性: 2 }, contribution: 85, exp: 260 },
          },
        },
      },
      {
        label: '写一个「移」字，把箭挪回去', hint: '悟性极高者可惊艳全场 · 阵道与空间兼悟',
        cost: { month: 1 },
        roll: {
          p: 0.48, attrs: { 悟性: 0.016, 气运: 0.01 },
          success: {
            text: '宣纸轻颤，十八支灵箭竟在墨光中凭空折返，精准钉碎了机关弩臂！三位主考客卿齐齐起身拍案：「字成杀阵，奇才！」',
            effects: { expPct: 0.2, lawExp: 28, lawId: 'array', reputation: 35, contribution: 260, attrs: { 悟性: 3, 神识: 2 } },
          },
          fail: {
            text: '阵纹过于繁复，灵力衔接慢了半拍，反震得你虎口发麻、墨汁溅了一脸。',
            effects: { hp: -25, attrs: { 悟性: 2 }, contribution: 70 },
          },
        },
      },
      {
        label: '照标准画八卦守纹，求稳过关', hint: '稳妥稳进 · 必得贡献与修为',
        cost: { month: 1 },
        outcome: {
          text: '八卦墨纹中规中矩撑过三轮箭雨。主考点点头：「虽无新意，根基扎实。」给你记了考评优等。',
          effects: { exp: 340, lawExp: 14, lawId: 'array', contribution: 140, attrs: { 道心: 1 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_02', title: '禁书楼残简', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "wanxiang"',
    text: '深秋校勘古籍时，你在客卿堂禁书楼三层角落发现一卷用红绳死死缠绕的漆黑竹简。绳结早已脆化，竹简竟自行翻开一页，墨字如游蛇般爬动，直往你眼底钻。\n\n那上面记载的竟是百年前被客卿堂列为禁术的「逆阵噬灵篇」——不借天地灵气，而是强行抽取阵中活人精元催动大阵！',
    choices: [
      {
        label: '只研究怎么破这邪阵，不学', hint: '悟性与道心检定 · 化邪为正',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 道心: 0.012 },
          success: {
            text: '你看破邪阵七处反噬死穴，提笔在空白竹简写下克制之法，呈给客卿堂主事后获大赏，阵道造诣骤增一截！',
            effects: { expPct: 0.2, lawExp: 32, lawId: 'array', contribution: 300, karma: 20, attrs: { 悟性: 3, 道心: 2 } },
          },
          fail: {
            text: '黑字里残留的怨念险些扰乱你的神识，你连忙合卷退开，额头已被冷汗浸透。',
            effects: { demon: 8, attrs: { 神识: 2 }, contribution: 90 },
          },
        },
      },
      {
        label: '偷偷记下几招，留着保命', hint: '魔阵诱惑 · 修为暴涨而染心魔',
        outcome: {
          text: '你合上竹简时，指尖残留着一丝冰凉黑墨。虽损了几分正气，可那几招险恶杀阵确实令你实力大增。',
          effects: { expPct: 0.26, lawExp: 30, lawId: 'array', demon: 12, karma: -20, attrs: { 悟性: 2 } },
        },
      },
      {
        label: '不再看，封好交给守楼的老客卿', hint: '守礼明慎 · 得赠古阵玉简',
        outcome: {
          text: '守楼的老客卿接过竹简长舒一口气：「前任整理书库的清客就是多看了一页，疯了十年。你守得住好奇心，难得。」顺手赐你一瓶养神丹。',
          effects: { contribution: 200, demon: -10, attrs: { 道心: 3 }, items: ['yangshen_dan'] },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_03', title: '星图失窃案', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "wanxiang"',
    text: '客卿堂档房警铃大作！户部寄存的《周天星斗残图》竟在雨夜不翼而飞，档房阵法完好无损，唯有窗棂上留着半个泛着银光的虚空脚印。\n\n首席客卿面色沉凝：「能不触动八卦锁灵阵便进出档房，贼人必通空间遁法，多半还没出宁京城！{name}，你速带罗盘截人！」',
    choices: [
      {
        label: '顺着脚印上的星光追去拦贼', hint: '战斗 · 裂界暗影（外围斥候：断魂刀客）',
        cost: { month: 1 },
        combat: {
          enemy: 'blade_rogue',
          win: {
            text: '你在城西柳巷一笔「锁」字截断对方遁光！一场恶斗后夺回《周天星斗残图》，贼人咬碎毒囊前供出背后竟有域外暗影插手。',
            effects: { expPct: 0.22, contribution: 340, reputation: 45, lawExp: 26, lawId: 'star', items: ['xingchen_sha'] },
          },
          lose: {
            text: '贼人借空间符纸逃脱，你挨了一记暗刀，好在扯下了半片沾着星辉的地图边角。',
            effects: { hp: -55, contribution: 140, lawExp: 14, lawId: 'star' },
          },
        },
      },
      {
        label: '不追，请九门落锁、开护城阵', hint: '悟性与神识检定 · 瓮中捉鳖',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 神识: 0.012 },
          success: {
            text: '九门同时落锁，护城阵三十六根阵柱齐放银芒，城中虚空顿时凝如铁板！盗贼一头撞在无形阵壁上被生擒活捉，首席客卿大喜过望，赏你观星秘录。',
            effects: { contribution: 360, reputation: 50, lawExp: 32, lawId: 'star', attrs: { 悟性: 3, 神识: 2 }, items: ['yujian_xingchen'] },
          },
          fail: {
            text: '锁阵慢了三息，盗贼终究撕裂界缝逃出了城。你虽未能截住贼人，反倒借这次推演摸清了不少阵眼枢纽。',
            effects: { contribution: 110, lawExp: 18, lawId: 'array', attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '查值班名册，找出内应', hint: '冷静破案 · 除内患获重赏',
        outcome: {
          text: '你一眼看出外盗必有内应，连夜查出一名被通远商会重金收买的档房杂役，顺藤摸瓜在渡口截回了原图。',
          effects: { contribution: 300, stones: 450, reputation: 35, attrs: { 神识: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_04', title: '客卿出使', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "wanxiang"',
    text: '中州边境两座凡人诸侯国因争夺一条灵矿河谷连年征战，背后竟各有一批散修与小宗门暗中推波助澜。战火一起，流民十万，连朝廷在河谷设的义学都被烧了三座。\n\n客卿堂主事亲手为你换上一身官服、递来户部铁令：「以力压人易，以理定局难。此去两军阵前，把这场仗给我停下来。」',
    choices: [
      {
        label: '独自去两边大营，讲利害劝停战', hint: '魅力与悟性检定 · 不战屈人之兵',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 魅力: 0.015, 悟性: 0.012 },
          success: {
            text: '你摊开中州水文灵脉图，当众算清再战三月两军必遭北境魔修渔翁得利。两位主帅冷汗涔涔，当夜撤兵三百里！十万凡人免遭涂炭。',
            effects: { karma: 55, reputation: 70, contribution: 420, attrs: { 魅力: 4, 道心: 3 }, stones: 600 },
          },
          fail: {
            text: '其中一方的散修客卿恼羞成怒掀翻帅案，险些动武。你只得亮出客卿堂杀阵玉符强压局面，勉强换来半年休战。',
            effects: { karma: 25, reputation: 30, contribution: 220, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '夜袭挑事的散修客卿，再去议和', hint: '战斗 · 孤鸿剑修',
        cost: { month: 1 },
        combat: {
          enemy: 'sword_rogue',
          win: {
            text: '一笔「惊雷」墨阵破开营帐，你三招制服唯恐天下不乱的幕后客卿。次日两军见靠山倒台，乖乖在河畔签下休战盟书。',
            effects: { expPct: 0.24, karma: 35, reputation: 60, contribution: 400, stones: 500 },
          },
          lose: {
            text: '对方早有防备，你负伤撤回驿馆，虽未一举建功，也吓得两军收敛了攻势。',
            effects: { hp: -65, contribution: 180, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '在河谷布迷雾大阵，把两军隔开', hint: '以阵止战 · 阵道大进',
        cost: { month: 2, stones: 350 },
        outcome: {
          text: '你沿河立起七十二根青玉阵桩，一夜之间白雾锁谷，兵马入内便原地打转。两军无奈罢兵，客卿堂将你的「隔尘阵」收录阵典。',
          effects: { lawExp: 40, lawId: 'array', karma: 40, contribution: 380, reputation: 50, attrs: { 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_05', title: '凡城开蒙', pool: 'sect', tier: 2, weight: 8, minRealm: 1,
    require: 'sect() == "wanxiang"',
    text: '宁京客卿堂有个老规矩：新进的清客，都要去边城替户部办一季差事，顺带在当地义学教书。你在白河镇破庙教三十个泥腿孩童识字，却在某晚夜读时察觉镇底地气隐隐发颤。\n\n原来白河镇下压着一条濒临枯竭的古龙支脉，一旦崩塌，全镇三千凡人将被阴寒地裂吞没。',
    choices: [
      {
        label: '白天教书，夜里偷偷画阵补地脉', hint: '耗时两月 · 浩然功德与阵道双收',
        cost: { month: 2 },
        outcome: {
          text: '你把阵纹藏在镇口石碑、学堂门联与井台青砖之中。两个月后孩童琅琅书声响起，竟隐隐与地底龙脉共鸣，危局消弭于无形。',
          effects: { karma: 45, demon: -16, lawExp: 30, lawId: 'array', contribution: 280, attrs: { 道心: 3, 悟性: 3 } },
        },
      },
      {
        label: '挑两个有灵根的孩子，教他们修炼', hint: '传道授业 · 因果结缘',
        cost: { month: 1 },
        outcome: {
          text: '那两个手沾泥巴的孩子竟极有韧性。数十年后白河镇出了一对护乡修士，家中一直供着你的长生牌位。',
          effects: { karma: 40, reputation: 35, contribution: 220, attrs: { 魅力: 3, 道心: 2 }, lifespan: 10 },
        },
      },
      {
        label: '花灵石把镇民迁走', hint: '耗资 320 灵石 · 务实救急',
        cost: { stones: 320 },
        outcome: {
          text: '三千百姓虽舍不得故土，终究保住了性命。次月地裂发生，空无一人的老镇陷落三尺，镇民纷纷向你磕头谢恩。',
          effects: { karma: 35, reputation: 30, contribution: 180 },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_06', title: '校勘天机残碑', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "wanxiang" && char.sectRank >= 1',
    text: '客卿堂从西陲古脉外围运回七块裂纹密布的太古星阵碑。七块石碑年代各异、字迹互有矛盾，三名宿老校勘半年仍理不出头绪。\n\n你提灯走过石碑，忽觉碑文排列并非寻常文字，倒像是从高空俯瞰星海的阵眼投影——若按凡人习惯从右往左读，自然句句不通。',
    choices: [
      {
        label: '飞到半空往下看，按星位重排碑文', hint: '悟性与神识检定 · 破译太古星阵',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.015, 神识: 0.012 },
          success: {
            text: '当你凌空三丈垂目望去，七块残碑上的笔锋竟瞬间连成一幅璀璨北斗杀阵！宿老们惊叹不已，客卿堂赐你《伏羲八卦阵简》以嘉殊功。',
            effects: { expPct: 0.22, lawExp: 38, lawId: 'star', contribution: 380, reputation: 50, items: ['yujian_bagua'], attrs: { 悟性: 4 } },
          },
          fail: {
            text: '星光在识海里搅成一团乱麻，你头晕目眩落回青砖，虽只解出三成碑文，仍令宿老们眼前一亮。',
            effects: { mp: -45, lawExp: 20, lawId: 'star', contribution: 180, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '带拓片去请教天机阁的周内史', hint: '结缘周内史 · 星阵与因果同进',
        cost: { month: 1 },
        outcome: {
          text: '周内史朱笔轻点，三言两语便点破了其中两处古星历差。她笑言宁京客卿堂总算出了个不死读书的聪明人。',
          effects: { relation: { 周内史: 25 }, lawExp: 32, lawId: 'star', contribution: 320, attrs: { 神识: 3, 悟性: 2 } },
        },
      },
      {
        label: '老老实实抄录碑文，不乱猜', hint: '严谨治学 · 稳赚修为与贡献',
        cost: { month: 1 },
        outcome: {
          text: '你老老实实做完七碑注疏，虽未破译全阵，却也在一笔一画里打磨出一手极稳的神识控墨之功。',
          effects: { expPct: 0.16, contribution: 210, attrs: { 神识: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_07', title: '护城墨阵大修', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "wanxiang" && char.sectRank >= 2',
    text: '百年一遇的月蚀将至，宁京城方圆三十六里的护城墨阵正迎来灵气潮汐低谷。一旦月蚀之时大阵出现缺口，潜伏中州多年的域外暗影与魔宗探子必会趁虚而入。\n\n客卿堂将最险峻的「天枢楼」阵眼交由你主持重绘——那是城北最高的一座角楼，罡风如刀，寻常笔墨一落纸便会吹散。',
    choices: [
      {
        label: '用西陲磁砂调墨，顶着大风重画阵眼', hint: '消耗西陲磁砂 · 大阵焕新获重赏',
        cost: { item: 'xingchen_sha', month: 1 },
        outcome: {
          text: '银辉混墨入石三分，狂风竟被笔势生生锁住！月蚀降临时，三十六里城墙文光冲霄，令暗处窥伺的魔修望风而逃。',
          effects: { contribution: 520, reputation: 70, lawExp: 48, lawId: 'array', attrs: { 悟性: 4, 神识: 3 }, items: ['bagua_xuanjia'] },
        },
      },
      {
        label: '不用笔墨，用手指凌空画阵', hint: '悟性与根骨检定 · 苦修成大阵',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 根骨: 0.01 },
          success: {
            text: '罡风割破你的袖袍，却割不断你凝于指尖的浩然阵纹！三日三夜之后，天枢阵眼大亮，满堂客卿齐声道贺。',
            effects: { expPct: 0.25, contribution: 460, reputation: 60, lawExp: 42, lawId: 'array', attrs: { 悟性: 3, 根骨: 2 } },
          },
          fail: {
            text: '一阵横风吹歪了收尾一笔，阵眼灵力倒灌震伤你的肺腑，好在副手及时补全，未误月蚀吉时。',
            effects: { hp: -70, contribution: 240, lawExp: 20, lawId: 'array' },
          },
        },
      },
      {
        label: '带三十个清客一起画', hint: '聚众成阵 · 稳妥且得人心',
        cost: { month: 1 },
        outcome: {
          text: '三十支狼毫同时落壁，虽不如独笔惊艳，却浑厚稳固如山岳。大修圆满落成，堂中清客从此对你唯命是从。',
          effects: { contribution: 380, reputation: 50, attrs: { 魅力: 3, 悟性: 2 }, lawExp: 28, lawId: 'array' },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_08', title: '客卿堂策论 · 仙凡之辩', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "wanxiang" && char.sectRank >= 2',
    text: '宁京客卿堂明伦堂座无虚席，三位百年不曾开口的老客卿并排端坐屏风之前。今年大策之题只有八个字——「仙凡殊途，何以为护？」\n\n前排几名供奉皆引经据典，大谈修士超然物外、不应沾染凡尘因果，听得堂外几名出身寒微的清客默默攥紧了拳头。轮到你登堂作答，三双古井般的眼睛齐齐落在你身上。',
    choices: [
      {
        label: '「没有凡人，成仙也只是孤魂野鬼。」', hint: '浩然正气 · 三位老客卿起立相揖',
        cost: { month: 1 },
        outcome: {
          text: '话音震动梁尘，三位老客卿沉默良久，竟齐齐离座向你长揖一礼！「入我客卿堂门，本就不是为了忘却人间。」明伦堂为你悬笔刻碑，你的道心与见识俱进！',
          effects: { expPct: 0.28, karma: 55, demon: -20, reputation: 85, contribution: 540, lawExp: 48, lawId: 'karma', attrs: { 道心: 5, 魅力: 4 } },
        },
      },
      {
        label: '「仙护凡，凡养仙，本是一体。」', hint: '以阵解世 · 悟性与阵道大进',
        cost: { month: 1 },
        outcome: {
          text: '你将整个五域看作一座阴阳相济的宏大阵局，仙为阵眼、凡为地基，无基则眼崩。首席客卿抚掌赞绝，赐你《星河羽扇》以为信物。',
          effects: { expPct: 0.26, lawExp: 55, lawId: 'array', reputation: 75, contribution: 520, items: ['xinghe_shan'], attrs: { 悟性: 5 } },
        },
      },
      {
        label: '「仙凡都苦，只有证道成仙能改天规。」', hint: '孤傲问道 · 剑走偏锋却振聋发聩',
        cost: { month: 1 },
        outcome: {
          text: '满堂哗然，三位老客卿却并未斥你狂妄，只幽幽叹道：「好一个改写天律……只是这条路，尸骨累累。」你走出明伦堂，破境之心愈发炽烈。',
          effects: { expPct: 0.3, breakBonus: 14, lawExp: 45, lawId: 'star', attrs: { 悟性: 4, 道心: 3 }, contribution: 440 },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_09', title: '墨阵封妖 · 清客拦路', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '官道竹桥前，一名手持折扇、衣摆沾泥的宁京客卿堂年轻清客正狼狈地往后倒退，手中狼毫在青石板上飞快画着墨线，勉强困住一头红眼狂暴的铁甲妖猪。\n\n墨线已开始崩裂，清客苦笑着朝你高喊：「这位道友！小生墨汁快干了，烦请帮忙补一刀或者借半瓶灵墨，事后必以阵符相报！」',
    choices: [
      {
        label: '趁妖猪被困，上去杀了它', hint: '战斗 · 铁甲妖猪',
        combat: {
          enemy: 'beast',
          win: {
            text: '妖猪轰然倒地，清客擦去额汗连声道谢，从书箱里摸出一张珍藏的聚灵阵符塞进你手里。',
            effects: { expPct: 0.18, karma: 20, items: ['juling_zhenfu'], reputation: 25, stones: 180 },
          },
          lose: {
            text: '妖猪撞断墨线把你顶飞三丈，好在清客拼尽灵力补画「困」字将其逼入山林。',
            effects: { hp: -45, karma: 15, items: ['huiling_dan'] },
          },
        },
      },
      {
        label: '指点他补阵，让他自己制住妖猪', hint: '悟性检定 · 阵道交流',
        roll: {
          p: 0.56, attrs: { 悟性: 0.015, 神识: 0.01 },
          success: {
            text: '清客依言补上一捺，八卦墨线骤然收紧，竟硬生生将妖猪压晕在地！他拱手敬你如师，奉上灵石与手抄阵诀。',
            effects: { lawExp: 24, lawId: 'array', stones: 320, attrs: { 悟性: 2 }, reputation: 30 },
          },
          fail: {
            text: '你喊错了一处方位，反令墨阵提前崩散，两人只好抱头鼠窜爬上古松避难。',
            effects: { hp: -20, attrs: { 气运: 1 } },
          },
        },
      },
      {
        label: '给他一张神行符，两人各自跑', hint: '消耗神行符 · 洒脱结缘',
        cost: { item: 'shenxing_fu' },
        outcome: {
          text: '清客贴符化风而去，临走不忘反手抛来一枚碧玉阵戒：「青山不改，中州见！」',
          effects: { items: ['biling_jie'], karma: 20, reputation: 20 },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_10', title: '阵道与机关 · 洛水论巧', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '中州洛水之滨，宁京客卿堂的一位老客卿竟与东岭炉坊的铜甲匠头摆开擂台「论巧」——一边挥毫以墨阵御天地灵气，一边齿轮轰鸣令十丈巨傀破阵强拆！\n\n围观的五域散修挤满河岸，谁都知道这是两大智道巨擘在争夺下一代大型传送阵的主导权。',
    choices: [
      {
        label: '在河边看三天比试', hint: '耗时一月 · 悟性与阵道双升',
        cost: { month: 1 },
        outcome: {
          text: '「阵以虚引气，器以实承压。」你在河畔石墩上看足三日，竟隐隐悟出以器载阵的奇思，修为与法则同步精进。',
          effects: { expPct: 0.2, lawExp: 35, lawId: 'array', attrs: { 悟性: 4, 神识: 2 } },
        },
      },
      {
        label: '上去提议把墨阵和机关合起来用', hint: '悟性与魅力检定 · 双宗重赏',
        roll: {
          p: 0.52, attrs: { 悟性: 0.015, 魅力: 0.01 },
          success: {
            text: '老客卿与匠头听完你的构想同时沉默半晌，随即齐声叫绝！两方各赠玄铁与阵典，邀你日后两边常走动。',
            effects: { stones: 800, reputation: 65, items: ['xuantie', 'juling_zhenfu'], lawExp: 32, lawId: 'array', attrs: { 悟性: 3 } },
          },
          fail: {
            text: '两方文人相轻、匠师傲骨，反而异口同声嫌你的构想「不伦不类」，你只得摸着鼻子下台。',
            effects: { attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '散场后收两边扔掉的破阵盘和零件', hint: '耗灵石 350 · 捡漏奇材',
        cost: { stones: 350 },
        outcome: {
          text: '你在一堆废铁废纸里翻出一块西陲磁砂碎片与半张完整的八卦符纸，转手便值回三倍本钱。',
          effects: { items: ['xingchen_sha', 'huxin_fu'], attrs: { 气运: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_11', title: '潜龙榜评 · 客卿堂执笔', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '中州听雨楼，宁京客卿堂的史官与天机阁执笔周内史正围炉重修《五域潜龙榜》。案上堆满十三宗门天骄战报，连北境魔修与南泽大泽散修的隐秘战绩都在其列。\n\n见你推门入楼，一名客卿堂史官搁下朱笔笑道：「正议到阁下名次呢。阁下是想名列前茅扬威五域，还是愿隐去锋芒省却麻烦？」',
    choices: [
      {
        label: '报出战绩，争个靠前的名次', hint: '声望大涨 · 得天机重礼',
        outcome: {
          text: '朱笔落纸生辉，你的名号次日便随飞鸽传遍八大灵域！虽少不了暗中忌惮的目光，五域同道对你的敬重亦水涨船高。',
          effects: { reputation: 90, attrs: { 魅力: 3, 道心: 2 }, stones: 600, relation: { 周内史: 15 } },
        },
      },
      {
        label: '请史官把我的名次压低十位', hint: '韬光养晦 · 气运与悟性提升',
        outcome: {
          text: '周内史抬眼笑了笑：「木秀于林，风必摧之。懂得收锋的人，往往活得最久。」她暗中赠你一缕星辰推演心得。',
          effects: { attrs: { 气运: 4, 悟性: 3 }, demon: -10, lawExp: 32, lawId: 'star', relation: { 周内史: 20 } },
        },
      },
      {
        label: '借看案上的各宗密报', hint: '消耗 600 灵石润笔费 · 窥探天机',
        cost: { stones: 600 },
        outcome: {
          text: '你通宵翻阅了三大箱五域密报，对天外巡猎使与北境魔渊的暗流了如指掌，识海豁然开朗。',
          effects: { expPct: 0.22, lawExp: 40, lawId: 'karma', attrs: { 神识: 4, 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_c1', title: '观星大阵 · 落墨定枢', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "wanxiang"',
    once: true,
    text: '岁星凌空之夜，宁京客卿堂后院阵台的灯火尽熄，唯余满天星斗倒映在百丈黑玉水镜之中。\n\n客卿堂主事亲手捧来一支万年紫毫古笔：「每逢甲子岁星归位，客卿堂便择一人执笔重演《周天星河阵》。画得成，可借星海窥破大道玄机；画不成，笔锋反噬将折损十年神识。」',
    choices: [
      {
        label: '接过紫毫笔，直接落笔画阵', hint: '悟性与神识检定 · 启观星三关',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.015, 神识: 0.012 },
          success: {
            text: '七笔落下，黑玉水镜骤然化作浩瀚星穹！漫天星光顺着笔杆奔涌入你识海，一座太古星河棋局在虚空徐徐展开。',
            effects: { expPct: 0.2, lawExp: 30, lawId: 'star', attrs: { 悟性: 3, 神识: 3 }, flag: { 观星定枢: true } },
            goto: 'wsa_wx_c2',
          },
          fail: {
            text: '星力重若山岳，险些震断你腕骨，虽歪斜了两笔，水镜依然被强行撕开了一道通往星河棋局的门户。',
            effects: { hp: -45, mp: -45, lawExp: 16, lawId: 'star', attrs: { 神识: 2 } },
            goto: 'wsa_wx_c2',
          },
        },
      },
      {
        label: '先撒西陲磁砂定住星位，再落笔', hint: '消耗西陲磁砂 · 稳步入星局',
        cost: { item: 'xingchen_sha', month: 1 },
        outcome: {
          text: '银砂落水化作三百六十五枚微缩星子，笔锋所过如鱼得水。客卿堂主事击节赞叹：「善借外物而不为外物所役！」',
          effects: { expPct: 0.22, lawExp: 35, lawId: 'star', attrs: { 悟性: 3, 神识: 2 }, flag: { 观星定枢: true } },
          goto: 'wsa_wx_c2',
        },
      },
      {
        label: '推辞，等神识更强再来', hint: '审慎止步 · 错失此次传承',
        outcome: {
          text: '你退下阵台，在石阶下仰望星海半宿，虽未入大阵，倒也借星辉涤静了识海。',
          effects: { expPct: 0.14, attrs: { 神识: 2 }, contribution: 120 },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_c2', title: '观星大阵 · 星河棋局', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `踏入水镜，周遭已无宁京城郭，唯见脚下三百六十一条银色阵线交织成无边星棋。\n\n${s.flags['观星定枢'] ? '天枢七星高悬你头顶垂下庇护银光，整座星局脉络纤毫毕现。' : '星轨错乱轰鸣，无数陨星碎片正朝你当头坠落！'}\n\n棋局彼端，一尊体表镶嵌西陲磁砂的「观星古守卫」迈步而出，双掌合十，欲以千钧星压考校执笔者的筋骨与阵道！`,
    choices: [
      {
        label: '以笔为剑，正面打古守卫', hint: '硬仗 · 观星古守卫',
        cost: { month: 1 },
        combat: {
          enemy: 'star_golem',
          win: {
            text: '你一笔点碎古守卫胸口紫微星核！青铜巨人轰然跪伏化作星尘，棋局尽头浮现一卷悬浮于星河中央的《客卿堂总纲》。',
            effects: { expPct: 0.28, lawExp: 45, lawId: 'star', attrs: { 悟性: 3, 根骨: 3 }, flag: { 星局破守: true } },
            goto: 'wsa_wx_c3',
          },
          lose: {
            text: '青铜重拳震碎你三层墨盾，你吐血退至天元棋位，却借势画成半座反震八卦阵迫停了古守卫的追击，险险过关。',
            effects: { hp: -75, lawExp: 24, lawId: 'array', attrs: { 悟性: 3 } },
            goto: 'wsa_wx_c3',
          },
        },
      },
      {
        label: '不硬拼，站上棋盘中心改动星局', hint: '悟性与神识检定 · 以阵破阵',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.015, 神识: 0.014 },
          success: {
            text: '一子落而满盘活！三百六十五颗大星顺你心意倒转半周，古守卫瞬间被阵势锁死动弹不得，朝你躬身行礼让开星路。',
            effects: { expPct: 0.26, lawExp: 50, lawId: 'array', attrs: { 悟性: 5, 神识: 3 }, flag: { 星局破守: true } },
            goto: 'wsa_wx_c3',
          },
          fail: {
            text: '星盘推演错算了一步，反遭两颗流星星辉擦伤肩背，好在仍借残阵勉强抢渡至总纲石台。',
            effects: { hp: -55, mp: -45, lawExp: 22, lawId: 'star' },
            goto: 'wsa_wx_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_wx_c3', title: '观星大阵 · 客卿堂归笔', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `星河中央的青玉书案上，《客卿堂总纲》无风自动，书页上并非死板文字，而是山川、星辰、草木、人心万般阵纹的生灭演化。\n\n${s.flags['星局破守'] ? '紫微帝星垂下一道银柱灌入你手中的紫毫古笔，整座宁京城的护城阵竟随你呼吸明灭！' : '总纲泛起温和清光，静待你以平生所学写下属于自己的一页新阵。'}`,
    choices: [
      {
        label: '专修《周天星斗杀阵》', hint: '星辰法则大成 · 得宝与称号',
        cost: { month: 2 },
        outcome: {
          text: '银笔收锋，满天星斗齐齐大亮！你走下阵台时，客卿堂主事率满堂客卿躬身授印，从此五域皆知宁京客卿堂出了位「观星执墨」大阵师。',
          effects: { expPct: 0.36, lawExp: 88, lawId: 'star', attrs: { 悟性: 5, 神识: 5 }, contribution: 650, reputation: 95, items: ['xinghui_dan', 'xinghe_shan'], title: '观星执墨', flag: { 客卿堂执墨: true } },
        },
      },
      {
        label: '自创能攻能守的《客卿堂无极阵》', hint: '阵道法则大成 · 防守与悟性登峰',
        cost: { month: 2 },
        outcome: {
          text: '一念落墨，方圆十里草木砖石皆可为阵眼！你神识大成，此后哪怕赤手空拳立于荒野，举手投足亦是天罗地网。',
          effects: { expPct: 0.34, lawExp: 90, lawId: 'array', attrs: { 悟性: 6, 道心: 4 }, contribution: 620, reputation: 90, items: ['bagua_xuanjia', 'yujian_bagua'], title: '观星执墨', flag: { 客卿堂执墨: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 六、寒山道观（hanshan · 14 节点）
   * 风味：观中不点灯（灯会让人忘记黑暗里有什么）、无灯夜守、冰湖观岁、雪暴孤寒、坐忘春秋三段链
   * ======================================================================== */
  {
    id: 'wsa_hs_01', title: '无灯夜守', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "hanshan"',
    text: '雁门关入夜从不点灯。老兵们说，灯火只照亮方寸暖处，却会让人忘了黑暗里蹲着什么，还让关外的探子看清了城头。\n\n子夜大雪封门，你独自值守漆黑的西角楼。楼外雪地上明明没有脚印，门廊下却响起极轻的靴底声，一步一步停在你背后三尺处，带起一阵比冰雪更冷的风。',
    choices: [
      {
        label: '不回头，不点符，静静听着', hint: '道心与神识检定 · 边军守夜老规矩',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 道心: 0.014, 神识: 0.01 },
          success: {
            text: '你屏息凝神，竟辨出那并非鬼祟，而是三百年前一位守关老将留在门槛上的护关寒意。它绕你转了半圈便悄然散去，留下一缕精纯玄冰灵气钻入你眉心。',
            effects: { expPct: 0.16, demon: -14, attrs: { 道心: 3, 神识: 2 }, lifespan: 5, contribution: 150 },
          },
          fail: {
            text: '寒气冻得你牙关打颤，终究没忍住回头望了一眼——背后空空如也，只因心神一乱，白白吹散了那一缕机缘。',
            effects: { hp: -20, attrs: { 道心: 2 }, contribution: 75 },
          },
        },
      },
      {
        label: '转身一剑砍向背后黑影', hint: '战斗 · 怨魂',
        combat: {
          enemy: 'ghost',
          win: {
            text: '原是一只趁雪夜摸上城头的雪山阴魅！你一剑将其冻裂，拂晓时守将见楼外冰渣，淡淡夸了一句「眼不盲」。',
            effects: { expPct: 0.18, contribution: 200, stones: 180, attrs: { 根骨: 2 } },
          },
          lose: {
            text: '黑影滑不留手，反抓伤你的肩头遁入雪幕。天亮后守将递来一碗热姜汤：「在黑里出剑，不能光靠眼睛。」',
            effects: { hp: -40, attrs: { 神识: 2 }, contribution: 80 },
          },
        },
      },
      {
        label: '摸黑往香炉插三根松枝香，打坐', hint: '无为自安 · 稳增修为与寿元',
        outcome: {
          text: '门廊下的脚步声在松香气息里渐渐远去。你一夜安眠无梦，醒来时只觉气血绵长了许多。',
          effects: { exp: 300, lifespan: 6, demon: -8, contribution: 110 },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_02', title: '冰湖观倒影', pool: 'sect', tier: 2, weight: 8, minRealm: 1,
    require: 'sect() == "hanshan"',
    text: '雁门后崖有一口三丈深的黑冰湖，腊月时湖面冻出三尺透明厚冰，底下却仍有几尾雪白冰鲤极慢、极慢地游动，仿佛湖底的光阴比世间慢了十倍。\n\n老兵玄霜裹着破旧灰棉袍坐在冰面钓鱼，钓钩上没有饵，鱼线冻在冰窟里：「别看鱼。看你自己冻在冰里的影子，是不是比去年老了一点。」',
    choices: [
      {
        label: '学老兵在冰上坐七天', hint: '悟性与道心检定 · 窥见光阴法则',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 道心: 0.012 },
          success: {
            text: '雪花落在你肩头竟像停顿了半息才化开！你骤然明悟雁门延寿真意：外急而内缓，岁华自慢。老兵临走丢给你半瓶冰雪朝露。',
            effects: { expPct: 0.18, lawExp: 26, lawId: 'time', lifespan: 15, attrs: { 道心: 3, 悟性: 2 }, contribution: 200 },
          },
          fail: {
            text: '寒气透骨冻得你灵脉僵直，只坐了三天便狼狈起身跑回暖室烤火，但也记住了那份彻骨清醒。',
            effects: { hp: -30, lifespan: 5, lawExp: 12, lawId: 'time', contribution: 85 },
          },
        },
      },
      {
        label: '用神识探湖底，看时间为何变慢', hint: '神识检定 · 偶获湖底冰髓',
        cost: { month: 1 },
        roll: {
          p: 0.52, attrs: { 神识: 0.014, 气运: 0.01 },
          success: {
            text: '湖底淤泥下竟沉着一块万年玄冰髓！你以隔空取物诀悄然摄起半块，玄霜只睁一只眼笑笑：「见者有份，莫涸泽而渔。」',
            effects: { items: ['bihai_xuanbing'], lawExp: 18, lawId: 'time', attrs: { 神识: 2 }, contribution: 160 },
          },
          fail: {
            text: '湖底寒脉骤然反吸你的神识，险些把魂魄冻在冰下，你急忙斩断神识退回，头痛了一整日。',
            effects: { mp: -45, attrs: { 神识: 2 }, contribution: 75 },
          },
        },
      },
      {
        label: '帮老兵扫雪，听他讲雁门旧事', hint: '淡泊听道 · 消心魔增道心',
        outcome: {
          text: '老兵说雁门历代守军里成仙的不多，活得比别家老祖久的却不少。「别人争着往天上爬，咱们先把脚下的雪看明白。」',
          effects: { demon: -14, attrs: { 道心: 3 }, lifespan: 10, contribution: 130 },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_03', title: '雁门雪暴救人', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "hanshan"',
    text: '大寒之夜暴雪封山，能见度不足三步。你奉守将之命出关寻找失联的采药山民，却在半山枯松下同时发现了两拨快被冻僵的人——\n\n左边是三个蜷缩发抖的凡人采药汉，右边是个胸口插着半截正道飞剑、气息奄奄的赤霞遗脉年轻弟子。风雪越刮越烈，你的灵力只够背起一边穿过雪崖。',
    choices: [
      {
        label: '先背三个山民回关', hint: '舍魔救凡 · 业力与道心大增',
        cost: { month: 1 },
        outcome: {
          text: '你脱下棉袍裹住三个冻得青紫的山民，顶着风雪背回关城。天亮后山民们捡回一命，枯松下那名魔修早已化作冰雕，只留一柄寒光铁剑。',
          effects: { karma: 40, reputation: 30, contribution: 220, attrs: { 道心: 3 }, demon: -10 },
        },
      },
      {
        label: '耗一半真元，把两拨人都拖进山洞', hint: '消耗灵力与气血 · 不分正邪皆救',
        cost: { hp: 35, mp: 45, month: 1 },
        outcome: {
          text: '漫长雪夜里，山民与魔修靠在同一堆枯枝旁谁也没动手。雪停后那魔修沉默地留下两百多灵石与一瓶赤血凶戾避寒药，低声道：「雁门的兵果然和别处不一样。」',
          effects: { karma: 50, demon: -16, stones: 240, contribution: 260, attrs: { 道心: 4, 根骨: 2 } },
        },
      },
      {
        label: '救山民，顺手拿走魔修的储物袋', hint: '冷峻务实 · 得灵石而略损业力',
        outcome: {
          text: '雪夜里讲究不得太多温情。你背着山民回关，顺手摸走魔修腰间一袋灵石与符纸，天亮时风雪已埋平了枯松。',
          effects: { karma: 5, stones: 380, items: ['shenxing_fu'], contribution: 140 },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_04', title: '被遗忘的老卒', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "hanshan"',
    text: '追一匹走失的战马误入雁门极北的冰裂谷，你在一条雪封石缝深处发现了一座没有门扉的冰窟。窟内坐着一名须发结满冰凌的枯瘦老兵，气息微弱得几乎与岩石融为一体。\n\n听见你的脚步声，他慢吞吞睁开一只浑浊的眼：「外面……现在是哪一年了？宁京城里那帮人，还在争谁说了算么？」你回想营中名册，竟从未见过这位活化石般的老前辈！',
    choices: [
      {
        label: '给他倒杯热茶，讲讲这六百年的事', hint: '尊老敬道 · 获老前辈指点延寿与秘卷',
        cost: { month: 1 },
        outcome: {
          text: '老兵听完轻轻笑了一声，指尖在冰面上划出三道玄冰行气路线：「原来过去六百年了，真快啊。这半卷《玄冰心经》你拿去，别告诉守将我还活着，省得他们天天来吵。」',
          effects: { items: ['yujian_xuanbing'], lifespan: 30, lawExp: 35, lawId: 'time', expPct: 0.22, attrs: { 道心: 4, 悟性: 3 }, flag: { 雁门旧祖: true } },
        },
      },
      {
        label: '问他雁门为什么不点灯', hint: '洞察大秘 · 神识与因果大涨',
        cost: { month: 1 },
        outcome: {
          text: '老兵眼中罕见地闪过一丝凛然冷光：「因为天上盯着下界的眼睛，只追着光亮走。谁点最亮的灯，谁最早被摘掉。」你听得背脊发凉，对五域仙途忽然有了截然不同的见解。',
          effects: { attrs: { 神识: 4, 悟性: 4 }, lawExp: 32, lawId: 'time', expPct: 0.2, contribution: 240, flag: { 无灯真意: true } },
        },
      },
      {
        label: '悄悄退出去，不打扰他', hint: '顺其自然 · 心境空明',
        outcome: {
          text: '你深深一拜，退回风雪之外。身后的冰缝悄无声息合拢，仿佛方才只是一场大雪里的幻梦。',
          effects: { demon: -18, attrs: { 道心: 4 }, lifespan: 12 },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_05', title: '霜钟煮雪茶', pool: 'sect', tier: 2, weight: 7, minRealm: 1,
    require: 'sect() == "hanshan"',
    text: '立冬初雪，关城营房的偏院里只支着一只泥炭小炉。沉默寡言的老队正叫住你，递来一只粗糙陶碗，里面是以松针初雪煮出的淡青茶汤，热气在冷空气里散得极慢。\n\n老队正盯着碗面浮冰：「雁门的兵最容易犯的错，是把冷清修成了冷酷。喝完这碗茶，说说你心里还有什么热着的东西。」',
    choices: [
      {
        label: '「人间烟火，还有没走完的长生路。」', hint: '冷外热内 · 契合边军真意',
        outcome: {
          text: '老队正嘴角难得扬起半寸：「很好。冻不死的火种，才配守雁门。」他将一枚温润的冰心雪莲丹悄悄滑进你袖口。',
          effects: { items: ['bingxin_dan'], attrs: { 道心: 3 }, demon: -12, contribution: 180 },
        },
      },
      {
        label: '「没有了，只想一心修道。」', hint: '太上忘情 · 根骨与定力大进',
        outcome: {
          text: '老队正叹了口气没反驳你：「太上忘情不是错，只是太冷了，容易断。」那一夜你的玄冰真元却骤然精纯了一大截。',
          effects: { expPct: 0.18, lawExp: 20, lawId: 'time', attrs: { 道心: 2, 神识: 2 }, contribution: 150 },
        },
      },
      {
        label: '不说话，喝完茶，给老队正添一碗', hint: '当下即道 · 寿元与心境双收',
        outcome: {
          text: '热茶落腹化作一缕暖流游走丹田。老队正失笑摇头，与你对坐听了一夜松雪落瓦，什么也没说，却什么都讲了。',
          effects: { lifespan: 12, demon: -14, exp: 380, contribution: 160 },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_06', title: '山民驱寒祟', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "hanshan" && char.sectRank >= 1',
    text: '雁门脚下的冻河村连着七夜鸡犬不宁，几户人家的水缸一夜结成黑冰，两个孩童发起高烧胡言乱语。村长踩着齐膝深雪爬上石阶，跪在关门外求军爷出关驱邪。\n\n营里没人讲究排场，你拎起一把桃木旧剑与三张符纸便独自进了村，却在枯井底感应到一股阴毒的溪涧水煞与潜伏怨魂。',
    choices: [
      {
        label: '跳进井里，杀掉井底邪祟', hint: '战斗 · 怨魂（借井脉成势）',
        combat: {
          enemy: 'ghost',
          win: {
            text: '寒光劈碎井底黑冰，邪祟嘶鸣消散！天亮时水缸冰融，孩童退烧。村民端来一锅滚烫山鸡汤，你只喝了一口便悄然回关。',
            effects: { karma: 40, reputation: 35, contribution: 280, expPct: 0.2, demon: -12, attrs: { 道心: 3 } },
          },
          lose: {
            text: '井底阴煞比预想更重，你肩头冻伤才险险将其封死在井眼之下，总算护住了全村平安。',
            effects: { hp: -50, karma: 25, contribution: 160, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '绕井念清心咒，劝它散去', hint: '道心与神识检定 · 无伤平祟',
        roll: {
          p: 0.58, attrs: { 道心: 0.014, 神识: 0.012 },
          success: {
            text: '原来井底只是个当年冻毙的卖炭老人执念。你以清净寒意安抚其魂，一炷香后黑冰尽化春水。',
            effects: { karma: 45, demon: -16, contribution: 260, lawExp: 24, lawId: 'karma', attrs: { 道心: 3 } },
          },
          fail: {
            text: '寒祟不听劝化反扑井口，逼得你耗去大半灵力才将其逼退回深井。',
            effects: { mp: -50, karma: 20, contribution: 140 },
          },
        },
      },
      {
        label: '用符封井，让村民另挖新井', hint: '务实省力 · 稳妥保平安',
        outcome: {
          text: '你没多逞强，连夜在村东另寻了一处阳脉泉眼。村民虽不懂仙法，却都记住了那个不留姓名的雁门边兵。',
          effects: { karma: 25, contribution: 190, attrs: { 悟性: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_07', title: '熄灯戒 · 破妄见真', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "hanshan" && char.sectRank >= 2',
    text: '中州正道盟遣来一名盛气凌人的结丹特使商议北境防务。特使嫌关城漆黑寒酸，竟不顾劝阻，亲手在议事堂点起一盏耀眼夺目的「九阳灵灯」，照得大殿纤毫毕现。\n\n就在灯光最盛的一刹那，你凭多年暗中守夜练就的直觉，猛然发觉特使身后拉长的影子里，竟多出了一只没有头颅的虚空暗爪！',
    choices: [
      {
        label: '吹灭灵灯，摸黑一剑刺向影子', hint: '战斗 · 裂界暗影（化形影魔：阴煞尸将同阶）',
        cost: { month: 1 },
        combat: {
          enemy: 'corpse_general',
          win: {
            text: '灯灭的刹那，那只借光藏身的影魔无所遁形，发出凄厉尖叫被你斩碎！重见星光时特使瘫坐蒲团冷汗直流，从此再不敢轻视雁门「不点灯」的古训！',
            effects: { expPct: 0.26, contribution: 460, reputation: 70, karma: 30, lawExp: 35, lawId: 'time', items: ['qingming_jing'] },
          },
          lose: {
            text: '影魔在暗中凶狠反扑划伤你的胸膛，幸得守将及时出手以玄冰封魂。特使羞愧难当，奉上灵石赔罪。',
            effects: { hp: -75, stones: 600, contribution: 260, reputation: 35 },
          },
        },
      },
      {
        label: '假装敬茶，暗中用神识困住影魔', hint: '神识检定 · 智擒影魔',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 神识: 0.015, 悟性: 0.012 },
          success: {
            text: '待特使低头饮茶，你骤然掐灭灵灯同时激发冰封阵！影魔连声都没出便被冻成冰雕，特使惊魂未定，对雁门佩服得五体投地。',
            effects: { contribution: 440, reputation: 65, stones: 700, attrs: { 神识: 4, 悟性: 2 }, lawExp: 30, lawId: 'space' },
          },
          fail: {
            text: '影魔嗅到杀机提前撕裂影子遁走山外，只留下一缕阴寒虚空气息，令人心悸。',
            effects: { contribution: 180, attrs: { 神识: 2 }, lawExp: 18, lawId: 'space' },
          },
        },
      },
      {
        label: '让特使立刻熄灯走人', hint: '冷峻拒客 · 护关无伤',
        outcome: {
          text: '特使怒拂袖而去，次日山下却传来他遇袭重伤的消息。守将只淡淡说了句：「不肯信暗处有狼的人，拦不住。」',
          effects: { contribution: 220, attrs: { 道心: 3 }, demon: -8 },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_08', title: '寒潭冰髓脉', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "hanshan" && char.sectRank >= 2',
    text: '雁门雪线之上有一处隐秘冰髓灵脉，乃是全营将士疗伤延寿的根本。今秋地脉轻震，灵气外泄百里，竟引来一伙北境魔修与贪婪散修结伴偷掘冰脉！\n\n守将正值闭关紧要关头，几位偏将各守关隘，你提着一柄寒霜古剑独自立于雪崖之上，俯瞰崖下十余名正挥镐掘冰的闯入者。',
    choices: [
      {
        label: '一个人跳下去，和魔修头领硬拼', hint: '恶战 · 血海长老',
        cost: { month: 1 },
        combat: {
          enemy: 'blood_elder',
          win: {
            text: '极寒潭水冻结了漫天血雾，你借千年冰髓之威一剑重创血海长老，余众望风溃逃！保住护关灵脉后，冰髓反哺一缕先天寒精入你体内。',
            effects: { expPct: 0.3, contribution: 560, reputation: 80, lifespan: 30, lawExp: 45, lawId: 'time', items: ['bihai_xuanbing', 'hanbing_jian'] },
          },
          lose: {
            text: '赤血凶戾巨掌击碎你的玄冰护罩，你拼死引动寒潭阵眼冰封谷口，虽负重伤，终究没让他们挖走半块冰髓。',
            effects: { hp: -95, injury: 2, contribution: 340, reputation: 45, attrs: { 道心: 4 } },
          },
        },
      },
      {
        label: '暗中引发雪崩，埋了他们', hint: '悟性与神识检定 · 无声退敌',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 神识: 0.012 },
          success: {
            text: '三道细若游丝的剑气切开崖顶冰檐，万钧雪浪轰然倾泻！闯入者死伤过半仓皇逃出雁门，连是谁动的手都没看清。',
            effects: { contribution: 500, reputation: 55, expPct: 0.24, attrs: { 悟性: 4, 神识: 2 }, items: ['bihai_xuanbing'] },
          },
          fail: {
            text: '雪崩被对方大修强行轰散，虽惊退了大半散修，也耗去你不少真元。',
            effects: { mp: -60, contribution: 260, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '出面谈判，破财打发他们走', hint: '止戈息事 · 消耗灵石打点',
        cost: { stones: 600 },
        outcome: {
          text: '对方见雁门深不可测，不愿硬拼死磕，收下外围寒玉便退走了。虽被几名年轻兵卒嫌软弱，守将出关后却称你护住了全营元气。',
          effects: { contribution: 320, attrs: { 道心: 3 }, lifespan: 15 },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_09', title: '无灯边兵 · 雪夜借宿', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '大雪封路的山岭破亭里，你刚生起一堆干柴，一个背着竹笠的灰袍边兵踩雪进来，二话不说抓起一捧雪把你的火堆给灭了。\n\n你正待发作，他竖指抵唇轻声道：「别出声，别点灯。往东边松林看——有东西正顺着火光找活人呢。」借着雪光望去，松林里果然晃动着三双惨绿妖瞳。',
    choices: [
      {
        label: '跟着边兵躲在暗处，等妖物过去', hint: '顺从奇人 · 悟得敛息与道心',
        outcome: {
          text: '整整半个时辰，惨绿妖瞳就在亭外十丈徘徊，却始终寻不到你们踪迹。妖物退去后，灰袍边兵拱手笑道：「雁门关清微，多谢道友忍住没拔剑。」赠你一瓶清心丹。',
          effects: { items: ['qingxin_dan'], demon: -12, attrs: { 道心: 3, 神识: 2 }, exp: 320 },
        },
      },
      {
        label: '不躲，冲进松林杀了妖兽', hint: '战斗 · 铁甲妖猪',
        combat: {
          enemy: 'beast',
          win: {
            text: '你提着染血妖核走回破亭，灰袍边兵无奈失笑，重新替你生起一堆火：「好霸气的路子，倒是我多事了。」顺手分你半壶暖身松酒。',
            effects: { expPct: 0.18, items: ['yaoshou_neidan'], reputation: 25, attrs: { 根骨: 2 } },
          },
          lose: {
            text: '林里妖兽比你估的凶悍许多，灰袍边兵叹着气出手一指将其冻退，把你拖回暗处敷了伤药。',
            effects: { hp: -45, items: ['liaoshang_dan'], attrs: { 道心: 1 } },
          },
        },
      },
      {
        label: '摸黑和边兵小声聊长生之道', hint: '雪夜论道 · 增寿与光阴感悟',
        outcome: {
          text: '这一夜没有灯火，两人的声音却格外清澈。天亮分别时，你只觉肺腑如饮冰雪，竟添了数载寿元。',
          effects: { lifespan: 12, lawExp: 20, lawId: 'time', attrs: { 悟性: 2, 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_10', title: '冰火之争 · 雁门与青崖', pool: 'world', tier: 3, weight: 7, minRealm: 2,
    text: '苍茫山脉深处新现一处罕见的「冰火双生洞」，左壁凝玄冰髓、右壁涌地心赤焰。青崖宗药师想引火炼丹，雁门守军欲守冰疗伤，两派正道向来井水不犯河水，今夜却在洞口剑拔弩张。\n\n青崖执事满脸通红：「冰脉紧挨火眼，不早早疏导地火，整座山都要炸！」雁门的老校尉冷眼回应：「你们一开火炉，万年冰髓三天就得化光！」',
    choices: [
      {
        label: '提议画阵隔开冰火，两家平分', hint: '悟性与魅力检定 · 完美调停获双礼',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 魅力: 0.012 },
          success: {
            text: '你在冰火交界处刻下阴阳鱼阵眼，寒热二气竟反倒彼此循环生生不息！两家执事大喜过望，各赠冰髓与灵丹谢你大才。',
            effects: { items: ['bihai_xuanbing', 'juling_dan'], reputation: 60, stones: 600, lawExp: 28, lawId: 'chaos', attrs: { 悟性: 3 } },
          },
          fail: {
            text: '阵纹刚刻到一半便被冰火冲撞震裂，两家各自冷哼一声，只得轮流按月开采。',
            effects: { hp: -30, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '帮青崖宗，换成丹分红', hint: '偏向青崖 · 得丹药与灵石',
        outcome: {
          text: '你帮青崖弟子稳住火眼引道，青崖管事豪爽地奉上一枚碧血生肌丹与厚礼，雁门的老校尉则默默看了你一眼，转身入雪。',
          effects: { items: ['bixue_dan'], stones: 550, lawExp: 22, lawId: 'pill', reputation: 15 },
        },
      },
      {
        label: '帮雁门守军护住冰脉', hint: '偏向雁门 · 增寿与冰道感悟',
        outcome: {
          text: '雁门的老校尉并未多言谢字，只将一滴采自冰眼的寒露点在你眉心，刹那清凉直透丹田。',
          effects: { lifespan: 20, demon: -16, lawExp: 24, lawId: 'time', attrs: { 道心: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_11', title: '黑暗里有什么', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '五域诸宗大能齐聚中州饮宴庆功，偏偏雁门关送来一封无字黑笺——唯有熄灭殿内所有灯火，以神识扫过黑笺，才见一行冰冷小字：「界海之外，黑暗正在靠近。灯越亮，来得越快。」\n\n殿内不少高阶修士嗤之以鼻，笑雁门的兵闭门造车、故弄玄虚。',
    choices: [
      {
        label: '独自熄灯，细看黑笺上的纹路', hint: '神识与悟性检定 · 提前洞悉界海劫机',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 神识: 0.015, 悟性: 0.012 },
          success: {
            text: '你骤然在黑笺纹路里窥见一丝域外虚空裂隙的真实坐标！虽冷汗湿背，却也借此领悟了空间与光阴交错之理。',
            effects: { expPct: 0.24, lawExp: 42, lawId: 'space', attrs: { 神识: 4, 悟性: 3 }, items: ['suodi_fu'], flag: { 雁门暗警: true } },
          },
          fail: {
            text: '黑笺上的寒意反噬神识，令你眼前发黑半刻，只隐约记住那份令人窒息的压迫感。',
            effects: { mp: -50, attrs: { 神识: 2 }, lawExp: 18, lawId: 'space' },
          },
        },
      },
      {
        label: '当众替雁门说话，请诸宗查裂缝', hint: '力排众议 · 声望与业力提升',
        outcome: {
          text: '虽有几名大宗长老面露不悦，天机阁与宁京客卿堂却暗中赞同你的警觉，赠你法则残片共研应对之策。',
          effects: { reputation: 65, karma: 30, items: ['faze_canpian'], attrs: { 道心: 3, 魅力: 2 } },
        },
      },
      {
        label: '不管闲事，给自己备好退路', hint: '明哲保身 · 得护身逃遁底牌',
        outcome: {
          text: '天塌下来有大乘老祖顶着，你默记雁门警示，回坊市悄悄多备了一张保命符箓。',
          effects: { items: ['huxin_fu'], attrs: { 气运: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_c1', title: '坐忘春秋 · 无灯初雪', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "hanshan"',
    once: true,
    text: '腊月初一，雁门关城后院那棵枯死三百年的老梅树忽然在无灯之夜冒出一朵冰晶白花。\n\n守将立于雪中，破天荒地亲口唤你入「坐忘雪窟」：「老梅开花，是光阴回潮之兆。入窟枯坐，熬过三载春秋幻雪，便能接续雁门最深一脉《坐忘春秋诀》。」',
    choices: [
      {
        label: '只穿单衣，直接进雪窟打坐', hint: '道心与根骨检定 · 启坐忘三关',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 道心: 0.014, 根骨: 0.01 },
          success: {
            text: '雪窟之内既无灯火，也无日夜。你呼吸渐缓，仿佛与百年坚冰融为一体，耳畔听见花开雪融的细微声响，悄然滑入光阴冰湖。',
            effects: { expPct: 0.2, lifespan: 15, lawExp: 28, lawId: 'time', attrs: { 道心: 3 }, flag: { 坐忘初寂: true } },
            goto: 'wsa_hs_c2',
          },
          fail: {
            text: '严寒一度冻裂你的唇角，心火险些失控，全靠默念无灯古训才稳住心神，艰难迈入第二重幻雪。',
            effects: { hp: -50, lifespan: 8, lawExp: 16, lawId: 'time', attrs: { 道心: 2 } },
            goto: 'wsa_hs_c2',
          },
        },
      },
      {
        label: '先用寒潭玄冰髓护住心脉，再进去', hint: '消耗寒潭玄冰髓 · 稳入二关',
        cost: { item: 'bihai_xuanbing', month: 1 },
        outcome: {
          text: '玄冰髓化作一汪清泉护住心脉，雪窟严寒反倒成了最温顺的吐纳灵源，你从容踏入光阴深境。',
          effects: { expPct: 0.22, lifespan: 20, lawExp: 32, lawId: 'time', attrs: { 道心: 3, 神识: 2 }, flag: { 坐忘初寂: true } },
          goto: 'wsa_hs_c2',
        },
      },
      {
        label: '怕在里面迷失，婉拒不进', hint: '惜身止步 · 错失此次传承',
        outcome: {
          text: '守将并未挽留，只折下那枝冰梅赠你：「凡心未冷，便多看几年人间。」',
          effects: { lifespan: 10, demon: -10, contribution: 120 },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_c2', title: '坐忘春秋 · 冰湖岁影', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `雪窟尽头化作一面无边漆黑冰镜。镜面里，你的倒影须臾白发苍苍，转眼又返作垂髫幼童。\n\n${s.flags['坐忘初寂'] ? '你心湖沉静，任岁月在镜面起伏，不起半点惶恐。' : '衰老的寒意顺着风钻入骨缝，冰镜里步出一道凝霜人影！'}\n\n那是太古玄冥寒意凝成的岁影残魂，抬手便要冻结你的寿元！`,
    choices: [
      {
        label: '拔剑劈碎冰镜里的人影', hint: '强敌试炼 · 心魔（岁影化身）',
        cost: { month: 1 },
        combat: {
          enemy: 'heart_demon',
          win: {
            text: '寒光劈碎漆黑冰镜，漫天岁月碎片化作点点银露汇入你丹田！镜后露出一座无灯雪亭，亭心悬着一滴不化朝露。',
            effects: { expPct: 0.28, lifespan: 25, lawExp: 45, lawId: 'time', attrs: { 道心: 4, 根骨: 2 }, flag: { 冰湖证岁: true } },
            goto: 'wsa_hs_c3',
          },
          lose: {
            text: '寒意侵体令你瞬生数缕白发，你咬破舌尖强提清明逼退岁影，跌跌撞撞闯进了无灯雪亭。',
            effects: { hp: -65, lifespan: -5, lawExp: 22, lawId: 'time', attrs: { 道心: 3 } },
            goto: 'wsa_hs_c3',
          },
        },
      },
      {
        label: '静静看着镜中的自己变老又变小', hint: '道心与悟性检定 · 顺时化劫',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 道心: 0.015, 悟性: 0.014 },
          success: {
            text: '当你不再畏惧老去，冰镜岁影竟朝你微笑稽首，化作一缕春风拂过面颊！枯雪消融，无灯雪亭近在咫尺。',
            effects: { expPct: 0.26, lifespan: 35, demon: -25, lawExp: 50, lawId: 'time', attrs: { 道心: 5, 悟性: 3 }, flag: { 冰湖证岁: true } },
            goto: 'wsa_hs_c3',
          },
          fail: {
            text: '一念不舍红尘华年，光阴反震让你吐出一口寒气，好在守住本心未堕魔障，终步入雪亭。',
            effects: { hp: -50, demon: 4, lawExp: 24, lawId: 'time' },
            goto: 'wsa_hs_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_hs_c3', title: '坐忘春秋 · 独照玄阴', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `无灯雪亭没有灯盏，亭顶却自然流淌着一缕清冷如月色的太古光阴。${s.flags['冰湖证岁'] ? '那滴不化朝露落入你眉心，你刹那听懂了雁门千年枯坐的真义：长生不是逃避黑暗，而是在无边长夜里自己成为那双清醒的眼。' : '雪亭寒气柔和下来，为你洗去尘世浮躁。'}\n\n走出雪窟那日，外界竟只过了一夜，可你的道行与寿元已然换了天地。`,
    choices: [
      {
        label: '继承《坐忘春秋》，专修长生', hint: '光阴法则大成 · 巨幅延寿与称号',
        cost: { month: 1 },
        outcome: {
          text: '一滴岁月朝露化作滔滔生机归于体内，守将在雪阶前向你微笑抱拳：「从今日起，雁门的夜，你也看得见了。」',
          effects: { expPct: 0.34, lawExp: 88, lawId: 'time', lifespan: 120, demon: -30, attrs: { 道心: 6, 神识: 4 }, contribution: 650, reputation: 85, items: ['guangyin_lu'], title: '雁门坐忘', flag: { 雁门真传: true } },
        },
      },
      {
        label: '把寒冰剑意和光阴之道合在一起', hint: '寒冰剑道与光阴双修 · 攻守兼备',
        cost: { month: 1 },
        outcome: {
          text: '你指尖轻弹，漫天飞雪悬停三息！雁门关万年少见的杀伐奇才就此诞生，守将赐你极品寒霜神兵与古卷。',
          effects: { expPct: 0.36, lawExp: 78, lawId: 'time', lifespan: 65, attrs: { 悟性: 5, 根骨: 4, 道心: 4 }, contribution: 600, reputation: 90, items: ['hanbing_jian', 'yujian_xuanbing'], title: '雁门坐忘', flag: { 雁门真传: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 七、万宝阁（wanbao · 14 节点）
   * 风味：天下没有不卖的东西（包括人）、三十六号库鉴宝、伪玉简黑帮、海路商队、盲匣拍、万宝总账三段链
   * ======================================================================== */
  {
    id: 'wsa_wb_01', title: '三十六号库鉴宝', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "wanbao"',
    text: '通远商会三十六号暗库终年点着鲛油长明灯，空气里混着沉香、灵石粉与旧铜味。大掌柜拨着紫檀算盘，将九件刚从北境收来的古物一字排开——青铜残镜、血纹骨笛、枯木剑鞘，件件灵光逼人。\n\n大掌柜头也不抬：「九件里头，七件真古珍、一件高仿赝品、一件带着噬主鬼咒的凶物。挑出凶物封库，赏四百灵石；挑错了，自己掏腰包赔库损。」',
    choices: [
      {
        label: '用神识一件件探，找出凶物', hint: '神识与悟性检定 · 练就鉴宝火眼',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 神识: 0.014, 悟性: 0.012 },
          success: {
            text: '你指尖停在那支温润如玉的旧玉簪前——表面祥和，内里却藏着三缕吸魂怨丝！大掌柜啪地拨响算盘珠，露出一丝笑意：「好眼力，没被外头那根吓人的血骨笛唬住。」',
            effects: { stones: 420, contribution: 180, expPct: 0.14, attrs: { 神识: 2, 悟性: 2 } },
          },
          fail: {
            text: '你指错了那柄锈迹斑斑的剑鞘，结果一摸玉簪差点被怨咒咬掉半截手指。掌柜摇头扣了你一笔见习赏钱。',
            effects: { hp: -25, stones: -80, attrs: { 悟性: 2 }, contribution: 60 },
          },
        },
      },
      {
        label: '拿照妖镜挨个照一遍', hint: '有清明照妖镜必成 · 或靠气运蒙中',
        roll: {
          p: 0.5, attrs: { 气运: 0.016, 神识: 0.008 },
          success: {
            text: '灯影一晃，那支玉簪竟在案上投出一道无头影！你顺手连那件高仿赝品也一并揪出，掌柜破例多发了双倍红利。',
            effects: { stones: 620, contribution: 220, reputation: 25, attrs: { 气运: 2 } },
          },
          fail: {
            text: '忙中出错，把真古珍当成了赝品打回，虽没中鬼咒，还是挨了掌柜一顿毒舌数落。',
            effects: { contribution: 70, attrs: { 悟性: 1 } },
          },
        },
      },
      {
        label: '老实说不会，在旁边看掌柜鉴', hint: '稳妥学艺 · 涨眼力得工钱',
        outcome: {
          text: '大掌柜倒没嘲笑你，亲手演示了听声、闻煞、验灵纹三绝，末了塞给你一袋月例灵石：「在通远商会，不懂装懂死得最快。」',
          effects: { stones: 200, attrs: { 悟性: 2 }, contribution: 110 },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_02', title: '伪玉简黑帮', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "wanbao"',
    text: '近半月来，临河东市接连有七名散修练功走火入魔，手里攥着的竟全是盖着「通远商会火漆印」的低价剑谱玉简！\n\n柜上查验后震怒：有人在城南暗巷搭了私窑，专仿通远商会印记兜售篡改经脉的毒玉简。若不三日内清剿，通远商会百年金字招牌将荡然无存！',
    choices: [
      {
        label: '扮成买家混进黑窑，一锅端', hint: '战斗 · 断魂刀客',
        cost: { month: 1 },
        combat: {
          enemy: 'blade_rogue',
          win: {
            text: '你踹翻作坊木门，斩断黑帮护法鬼头刀，当场查封三百枚伪玉简与私刻火漆印！大掌柜大悦，除重赏灵石外更赠你真品剑谱。',
            effects: { stones: 680, contribution: 300, reputation: 40, items: ['yujian_qingfeng'], expPct: 0.18 },
          },
          lose: {
            text: '黑帮设了连环弩机埋伏，你带伤杀出暗巷，好在及时引来商会护卫捣毁了窝点。',
            effects: { hp: -55, stones: 260, contribution: 140 },
          },
        },
      },
      {
        label: '先贴告示回收假玉简，再追货源', hint: '商道手腕 · 消耗 300 灵石大赚声望与线索',
        cost: { stones: 300, month: 1 },
        outcome: {
          text: '通远商会「假一赔三」的告示一出，非但没损信誉，反令五域客商交口称赞！你顺着回收玉简上的硫磺味端掉上游私窑，连本带利赚回双倍灵石。',
          effects: { stones: 900, reputation: 55, contribution: 340, attrs: { 魅力: 3, 悟性: 2 } },
        },
      },
      {
        label: '找黑帮背后的金主，逼他赔钱', hint: '以商制盗 · 灵石暴涨而略损正气',
        roll: {
          p: 0.58, attrs: { 魅力: 0.014, 气运: 0.01 },
          success: {
            text: '那金主竟是临河城一家落魄世家，见事迹败露吓得连夜送来一千灵石与珍稀灵材求和。算盘一响，通远商会滴血未流净赚一笔。',
            effects: { stones: 1000, contribution: 260, karma: -10, attrs: { 魅力: 2 } },
          },
          fail: {
            text: '对方狗急跳墙放火烧了作坊逃之夭夭，虽止住了伪简流入，却落了个两手空空。',
            effects: { contribution: 110, attrs: { 悟性: 1 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_03', title: '海路商队遇伏', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "wanbao"',
    text: '万宝阁三艘铁木楼船满载归墟珊瑚与东海玄冰驶过黑礁海峡，夜雾骤起，海面下忽然翻出数十道黑鳞身影——竟是一群深海夜叉截船劫货！\n\n更糟的是，你一眼瞥见船尾护航的副镖头正偷偷掐灭传讯信号灯，显然早已与海妖暗中勾结！',
    choices: [
      {
        label: '先拿下内奸，再上船头打夜叉', hint: '硬仗 · 深海夜叉',
        cost: { month: 1 },
        combat: {
          enemy: 'sea_yaksha',
          win: {
            text: '你反手敲晕内奸，提剑劈碎夜叉三叉戟！海妖见内应失效、货船炮弩齐发，嘶吼着潜回深海。三船奇珍丝毫无损，阁中按货值分你重红！',
            effects: { stones: 980, contribution: 360, reputation: 45, expPct: 0.22, items: ['guixu_shanhu'] },
          },
          lose: {
            text: '黑浪卷上甲板，你肩头挨了一戟，拼死护住主舱玉匣退回船舱，直至海城巡航宝船赶至才解危局。',
            effects: { hp: -70, injury: 1, stones: 420, contribution: 180 },
          },
        },
      },
      {
        label: '扔一箱藏了爆炎符的假货炸夜叉', hint: '悟性与气运检定 · 智保海船',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 气运: 0.012 },
          success: {
            text: '轰然巨响炸翻黑礁海面，夜叉群被赤焰震得七荤八素，内奸也在火光里暴露原形束手就擒！整趟海路利润暴增。',
            effects: { stones: 1100, contribution: 340, reputation: 40, attrs: { 悟性: 3 }, items: ['canghai_zhu'] },
          },
          fail: {
            text: '火药受海雾潮气只响了半数，虽惊退了海妖，仍被抢走两箱普通灵矿。',
            effects: { stones: 320, contribution: 140, attrs: { 悟性: 1 } },
          },
        },
      },
      {
        label: '扔一箱灵石给夜叉，买路过去', hint: '万宝商道 · 消耗 350 灵石止血保本',
        cost: { stones: 350 },
        outcome: {
          text: '「做买卖讲究算总账，拿三百五十灵石保三万的货，划算！」夜叉头目掂了掂灵石袋竟真的挥叉放行。大掌柜听后连夸你有大商风范。',
          effects: { stones: 820, contribution: 280, attrs: { 魅力: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_04', title: '盲匣豪赌拍', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "wanbao"',
    text: '通远商会每年秋分最癫狂的节目莫过于「三匣盲拍」——三只以隔绝神识的黑玄铁封死的古匣摆上红毡台，商规明言：里头必有一件无价上古奇珍、一件一文不值的朽木废铁、一件随时可能反噬开匣者的魔道凶物。\n\n今夜台下豪客云集，大掌柜特许商会伙计亦可用贡献与灵石下场参拍一匣。',
    choices: [
      {
        label: '花 500 灵石拍下最沉的左匣', hint: '气运与神识检定 · 一夜暴富或血本无归',
        cost: { stones: 500 },
        roll: {
          p: 0.55, attrs: { 气运: 0.016, 神识: 0.01 },
          success: {
            text: '黑铁封条撕开的刹那，璀璨金光映红整座拍卖厅——里头竟是一枚太古古蛟血晶与一袋上品灵石！全场轰动！',
            effects: { items: ['longxue_jing'], stones: 1200, reputation: 45, attrs: { 气运: 3 }, contribution: 200 },
          },
          fail: {
            text: '匣盖弹开，里面只躺着半块发霉的破碑砖，还喷出一股辛辣黑烟把你呛得直咳嗽。好在号里退了你些许安慰贡献。',
            effects: { hp: -30, contribution: 90, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '自己不拍，帮豪客看匣子收钱', hint: '稳赚不赔 · 魅力与悟性检定',
        roll: {
          p: 0.6, attrs: { 魅力: 0.012, 悟性: 0.012 },
          success: {
            text: '「赌匣十赌九输，卖水稳赚不赔。」你替三位世家公子排掉了那只冒煞气的右匣，三家各奉厚酬，你笑眯眯数灵石数到手软。',
            effects: { stones: 950, contribution: 240, attrs: { 悟性: 2, 魅力: 2 } },
          },
          fail: {
            text: '那位公子开了中匣只摸出几块旧铜钱，气得没给你赏钱，只白跑了一趟嘴皮子。',
            effects: { stones: 120, contribution: 80 },
          },
        },
      },
      {
        label: '买下没人要的破木匣', hint: '慧眼识珠 · 消耗 260 灵石',
        cost: { stones: 260 },
        outcome: {
          text: '里头果然空空如也，可你敲开双层匣底，木料本身竟是万年雷击木所雕！大掌柜看得直摇头：「好家伙，连匣子都让你赚走了。」',
          effects: { items: ['leimu'], attrs: { 悟性: 3, 气运: 2 }, contribution: 180 },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_05', title: '讨债血契', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "wanbao"',
    text: '通远商会的灵石好借，可逾期不还的债，连元婴老怪都赖不掉。\n\n账房丢给你一纸按着血指印的十年旧契：青川陈氏家主当年为求筑基丹借走八百灵石，如今家主渡劫身死，陈氏只剩老妇与几名炼气小辈守着半亩灵田。账房冷冰冰道：「今天是最后期限。要么拿回千二本息，要么把那半亩灵田连同老宅收归商会。」',
    choices: [
      {
        label: '不收房子，让陈家用灵草分期还', hint: '留人活路亦保商利 · 魅力与业力双丰收',
        outcome: {
          text: '陈氏老妇涕泪叩谢，不仅按年按季交足上品灵草，日后陈家子弟出息了还成了通远商会最忠实的灵药供应商。大掌柜算完长远账，破例夸你眼光毒辣。',
          effects: { karma: 35, contribution: 260, stones: 420, items: ['lingcao', 'qiannian_lingcao'], attrs: { 魅力: 3, 道心: 2 } },
        },
      },
      {
        label: '按契约办，封门收田', hint: '冷酷守契 · 灵石丰厚而损业力',
        outcome: {
          text: '你面无表情钉下通远商会封条，把哭喊的陈氏族人请出院门。当月全城欠债商号闻风丧胆，纷纷提前还清旧账，账房重赏你一笔高额提成。',
          effects: { stones: 1100, contribution: 320, karma: -30, demon: 6, reputation: 20 },
        },
      },
      {
        label: '先查查这笔账有没有问题', hint: '悟性与神识检定 · 清肃内蠹',
        roll: {
          p: 0.55, attrs: { 神识: 0.014, 悟性: 0.012 },
          success: {
            text: '原契本利早已还清，是账房恶执事私篡利息想吞陈氏灵田！你将假账摔在大掌柜桌上，既救了陈家，又分得抄没执事家产的赏金。',
            effects: { karma: 45, stones: 750, contribution: 340, reputation: 45, attrs: { 道心: 3, 神识: 2 } },
          },
          fail: {
            text: '恶执事后台极硬，反咬你办事不力，你只得自己垫了些灵石了结此契。',
            effects: { stones: -180, karma: 20, attrs: { 道心: 2 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_06', title: '妖族议价席', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "wanbao" && char.sectRank >= 1',
    text: '通远商会做生意不问人妖。苍茫东岭山林边缘的「白骨议价棚」里，一头化形半截、披着熊皮的结丹妖将一巴掌拍碎红木茶几，震得茶碗乱跳。\n\n「人族奸商！拿三百斤劣质玄铁就想换本王十枚妖兽内丹？当我妖族不识数么？今天不加三倍灵药，就把你留下来下酒！」',
    choices: [
      {
        label: '不慌，拿出丹药样品重新谈价', hint: '魅力与道心检定 · 商海舌战定大单',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 魅力: 0.015, 道心: 0.012 },
          success: {
            text: '你一眼看出妖将右臂旧伤未愈，随手推过一瓶疗伤宝丹笑道：「玄铁加一成，另送大王两瓶克制剑伤的碧血丹，换您十二枚内丹如何？」妖将狂笑拍腿，痛快画押！',
            effects: { stones: 1150, contribution: 380, reputation: 45, items: ['yaoshou_neidan', 'bixue_dan'], attrs: { 魅力: 4 } },
          },
          fail: {
            text: '妖将脾气暴躁根本不听绕弯子，摔杯翻脸把你轰出了白骨棚，这单生意险些黄掉。',
            effects: { hp: -35, contribution: 80, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '先打服它，再按公道价签约', hint: '战斗 · 珊瑚妖将同阶妖统领',
        cost: { month: 1 },
        combat: {
          enemy: 'coral_demon',
          win: {
            text: '妖族最敬强者！你三招震麻妖将双爪，它反倒咧嘴大笑敬你烈酒，爽快按通远商会原价交割全部内丹！',
            effects: { stones: 1050, contribution: 420, reputation: 50, expPct: 0.22, items: ['yaoshou_neidan'] },
          },
          lose: {
            text: '妖将蛮力骇人，震伤你虎口。好在通远商会暗卫及时亮旗压阵，双方勉强按折中价成交。',
            effects: { hp: -65, stones: 450, contribution: 180 },
          },
        },
      },
      {
        label: '让利两成，换三十年独家供货', hint: '放长线钓大鱼 · 消耗 400 灵石获大功',
        cost: { stones: 400 },
        outcome: {
          text: '妖将见你痛快不抠唆，拍着胸脯立下血誓，今后青崖深谷的紫雷矿与内丹只卖给通远商会一家。总号传令嘉奖！',
          effects: { contribution: 440, reputation: 45, stones: 900, attrs: { 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_07', title: '活人抵押契', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "wanbao" && char.sectRank >= 2',
    text: '通远商会牌匾下刻着一句令五域人又恨又敬的话：「天下没有通远商会不卖的东西，包括人。」\n\n暴雨夜，一名浑身湿透的年轻女修跪在典当柜台前，颤抖着将一纸「百年卖身死契」推了进来——她身负上品水灵根，只求典当自己百年自由，换一枚九千灵石的救命化婴丹去救垂死师尊。柜台后的白发当官平静望向你：「这笔买卖稳赚十倍，签不签？」',
    choices: [
      {
        label: '撕掉卖身契，改成借丹打工还债', hint: '商亦有道 · 业力大涨，结生死忠仆',
        cost: { stones: 600 },
        outcome: {
          text: '女修怔怔看着被撕碎的卖身契，伏地泣不成声。数月后她师尊脱险，师徒二人齐齐入通远商会客卿堂效力，替你赚回十倍灵石！',
          effects: { karma: 55, reputation: 65, contribution: 440, stones: 1400, demon: -16, attrs: { 道心: 4, 魅力: 3 } },
        },
      },
      {
        label: '按商规收下卖身契，给她丹药', hint: '冷酷商道 · 灵石与宗门贡献大涨',
        outcome: {
          text: '「通远商会不做善堂，只认契约。」白发当官赞许颔首。这笔买卖记入你的功绩簿，大掌柜亲批重赏，唯你夜里偶觉袖底血契沉手。',
          effects: { contribution: 520, stones: 1600, karma: -35, demon: 10, attrs: { 气运: 2 } },
        },
      },
      {
        label: '告诉她这丹不对症，指点她买别的药', hint: '实诚指路 · 省钱救人得善缘',
        outcome: {
          text: '你一眼看出她师尊症结在于心魔碎丹而非灵气枯竭。女修千恩万谢买走平价对症之药，临走把祖传的一块法则残片硬塞给你作谢礼。',
          effects: { karma: 45, items: ['faze_canpian'], reputation: 50, contribution: 280, attrs: { 悟性: 3, 道心: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_08', title: '灵石挤兑潮', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "wanbao" && char.sectRank >= 2',
    text: '中州谣言一夜沸腾，传闻通远商会总库在南泽大泽沉船亏空千万灵石！天刚蒙蒙亮，上千名修士手攥「通远商会通兑玉票」把中州分号围得水泄不通，高喊着立刻兑现上品灵石。\n\n账房面如死灰：库里现存灵石只够应付六成玉票，若是午时前止不住挤兑，不止分号倒闭，连通远商会百年商信都要崩塌！',
    choices: [
      {
        label: '把灵石全堆到街上，再高息卖宝券', hint: '魅力与悟性检定 · 惊天商战逆转危机',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 魅力: 0.015, 悟性: 0.014 },
          success: {
            text: '人们见灵石堆得像山一样高，又听说此刻不取反而多送一成利息与丹药优先购权，顿时一半人收起玉票、另一半人甚至反手存进更多灵石！危机瞬间化作大捷！',
            effects: { stones: 2400, contribution: 600, reputation: 90, attrs: { 魅力: 4, 悟性: 4 }, items: ['qiankun_jie'] },
          },
          fail: {
            text: '人群里混着敌宗雇来的托儿起哄砸店，虽勉强稳住大半储户，分号还是元气大伤，你贴进去不少私人灵石。',
            effects: { stones: -500, contribution: 260, attrs: { 道心: 3 } },
          },
        },
      },
      {
        label: '连夜抓造谣的人，罚他家产补库', hint: '铁腕清场 · 战斗（敌宗暗桩：孤鸿剑修）',
        cost: { month: 1 },
        combat: {
          enemy: 'sword_rogue',
          win: {
            text: '你在酒楼雅间生擒背后搅局的世家供奉与三名说客，追出巨额做空赌注当场充库！谣言不攻自破，全城客商拍手称快！',
            effects: { stones: 2100, contribution: 560, reputation: 80, expPct: 0.26, attrs: { 神识: 3 } },
          },
          lose: {
            text: '供奉剑法刁钻将你击伤遁走，好在谣言源头既已曝光，挤兑风潮也随之平息。',
            effects: { hp: -80, contribution: 300, reputation: 35 },
          },
        },
      },
      {
        label: '拿出镇号法宝当街拍卖', hint: '壮士断腕 · 稳保商信不倒',
        cost: { month: 1 },
        outcome: {
          text: '三件罕见灵宝一出，挤兑的人群立刻变成了狂热的竞拍客！半日之间非但平息挤兑，账上还多出一大笔流水。',
          effects: { stones: 1200, contribution: 480, reputation: 65, attrs: { 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_09', title: '通远商会黑市 · 暗价交易', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '无月之夜，荒岭古渡口忽然亮起十二盏幽蓝灯笼，三艘不挂旗号的通远商会黑篷船悄然靠岸。船头戴着铜面的执事轻摇铃铛：「子时开市，寅时散场。不问来历，不记姓名，只认灵石与真货。」\n\n摊位上摆着正道坊市绝迹的奇珍，也混着真假难辨的残卷古匣。',
    choices: [
      {
        label: '花 400 灵石买一枚来历不明的玉简', hint: '消耗 400 灵石 · 气运与神识检定',
        cost: { stones: 400 },
        roll: {
          p: 0.6, attrs: { 气运: 0.014, 神识: 0.012 },
          success: {
            text: '洗净海泥，里头竟藏着半卷完整的上古丹药秘方与一枚珍稀聚灵阵符！血赚！',
            effects: { items: ['juling_zhenfu', 'juling_dan'], expPct: 0.16, attrs: { 气运: 2 } },
          },
          fail: {
            text: '回去一查，里面只录了几篇残缺的杂谈游记，好在封匣的灵玉还能拆下来卖点钱。',
            effects: { stones: 160, attrs: { 悟性: 1 } },
          },
        },
      },
      {
        label: '把多余灵草卖给执事，顺便打听消息', hint: '消耗百年灵草 · 换高价灵石与情报',
        cost: { item: 'lingcao' },
        outcome: {
          text: '黑市收草价竟比寻常坊市高出三倍！铜面执事收下灵草，额外附赠你一条隐藏秘境的传闻线索。',
          effects: { stones: 380, attrs: { 神识: 2, 气运: 2 }, exp: 280 },
        },
      },
      {
        label: '只逛不买，看看各路人马', hint: '空手白嫖见识 · 悟性与神识微升',
        outcome: {
          text: '你在灯影里认出了沙道盟的暗香、黑风水寨的鬼币与东岭炉坊的铜牌，对五域地下商网有了全新认知。',
          effects: { attrs: { 神识: 2, 悟性: 2 }, exp: 240 },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_10', title: '商道无正邪 · 军火走私', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '北境前线正魔战火方酣，你却在峡谷暗道撞见一支挂着通远商会暗旗的秘密商队——十辆铁车装得满满当当，前五车是运给观星台的破邪雷符，后五车竟是运给赤霞遗脉的嗜血玄铁刀！\n\n领队管事笑呵呵迎上来拱手：「这位道友，通远商会只做买卖，不问正邪。这十车货你没看见，这袋灵石便是封口茶钱——如何？」',
    choices: [
      {
        label: '拔剑烧掉送给赤霞遗脉的五车货', hint: '正义凛然 · 战斗（护商结丹客卿：孤鸿剑修）',
        combat: {
          enemy: 'sword_rogue',
          win: {
            text: '烈焰吞没魔器铁车！通远商会管事铁青着脸率残部仓皇逃走。此事传到正道大营，诸宗对你大加赞赏，赠你正道厚礼。',
            effects: { karma: 50, reputation: 65, expPct: 0.24, items: ['zhangxin_leifu', 'dahuan_dan'] },
          },
          lose: {
            text: '商队护卫出手极狠，你受了伤仍毁掉两车魔刃，虽结怨通远商会，胸中正气却毫不弯折。',
            effects: { hp: -65, karma: 30, reputation: 30, attrs: { 道心: 3 } },
          },
        },
      },
      {
        label: '收下封口费，再低价买件护身宝物', hint: '实利至上 · 巨额灵石与法宝，略损业力',
        outcome: {
          text: '「识时务者为俊杰。」管事眉开眼笑塞给你一袋沉甸甸的灵石和一面玄武墨盾，商队悄无声息消失在峡谷暮色里。',
          effects: { stones: 1100, items: ['xuanwu_dun'], karma: -25, demon: 5 },
        },
      },
      {
        label: '记下交货时间，卖给正魔两边', hint: '比通远商会更懂生意 · 魅力与气运检定',
        roll: {
          p: 0.54, attrs: { 魅力: 0.014, 气运: 0.012 },
          success: {
            text: '你两头卖消息赚得盆满钵满，还顺手让两批军火在半路撞成一团乱麻，自己早已脱身千里之外。',
            effects: { stones: 1500, attrs: { 悟性: 3, 气运: 2 }, karma: -10 },
          },
          fail: {
            text: '消息漏得太快，两边都没给钱反倒派人查你底细，只好赶紧用神行符溜之大吉。',
            effects: { reputation: -15, attrs: { 气运: 1 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_11', title: '南泽大泽沉宝拍', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '通远商会在南泽大泽巨鲸岛举办十年一度的「沉宝大拍」，整座珊瑚海宫灯火如昼，十三宗门代表、玄衡深涧海族长老与无名散仙齐聚一堂。\n\n压轴拍品揭开红绸——竟是一块沾染上古仙气的法则残片与半瓶太虚炼神丹！拍卖台下叫价声此起彼伏，灵石如流水般翻滚。',
    choices: [
      {
        label: '花 1600 灵石拍下压轴法则残片', hint: '消耗 1600 灵石 · 必得顶级重宝',
        cost: { stones: 1600 },
        outcome: {
          text: '三声铜锤落定！全场目光聚焦于你所在的包厢，你从容收下法则残片与太虚灵丹，财力与气度令海内外群修侧目！',
          effects: { items: ['faze_canpian', 'lianxu_dan'], reputation: 80, attrs: { 魅力: 3 } },
        },
      },
      {
        label: '不竞拍，找人以物换物', hint: '精明淘货 · 气运与魅力检定',
        roll: {
          p: 0.58, attrs: { 魅力: 0.014, 气运: 0.012 },
          success: {
            text: '你在偏厅遇到一位急需灵石的南泽大泽散修，花极小代价便换到一颗罕见的菱湖定水珠与一瓶养神丹！',
            effects: { items: ['canghai_zhu', 'yangshen_dan'], stones: 300, attrs: { 气运: 2 } },
          },
          fail: {
            text: '海宫里人精遍地，你转了一圈没占到便宜，倒也白蹭了一顿极鲜的南泽大泽灵鱼宴。',
            effects: { hpPct: 0.3, mpPct: 0.3, attrs: { 魅力: 1 } },
          },
        },
      },
      {
        label: '坐在包厢看各宗怎么出价', hint: '洞察五域格局 · 悟性与神识大进',
        cost: { month: 1 },
        outcome: {
          text: '谁在狂扫雷击木、谁在暗收阴山冥晶、谁囊中羞涩——一场拍卖会看下来，五域未来十年的风向已被你尽收眼底。',
          effects: { expPct: 0.22, attrs: { 神识: 4, 悟性: 3 }, lawExp: 32, lawId: 'karma' },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_c1', title: '通远商会总账 · 验资启匣', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "wanbao"',
    once: true,
    text: '三十六号暗库最深处的玄铁石门今夜为你一人敞开。白发的总号东家端坐鎏金算盘之后，面前摆着一本以蛟龙皮装帧的《五域通远商会总账》——里面记着十三宗门欠下通远商会的所有隐秘人情、灵脉抵押与古宝去向。\n\n东家轻推算盘：「想接掌总账副印，先按老规矩『验资』——拿出你最值钱的筹码押在柜台，敢不敢赌自己走出这间库房？」',
    choices: [
      {
        label: '押上 800 灵石，接下副印', hint: '消耗 800 灵石 · 豪气验资入二关',
        cost: { stones: 800, month: 1 },
        outcome: {
          text: '东家眼中闪过赞赏：「财散人聚，连本钱都不敢押的，成不了大掌柜。」石壁滑开，露出一条刻满空间封锁铭文的暗账密道。',
          effects: { contribution: 300, attrs: { 魅力: 3, 气运: 2 }, flag: { 验资豪押: true } },
          goto: 'wsa_wb_c2',
        },
      },
      {
        label: '不押灵石，押上一道誓言', hint: '道心与魅力检定 · 空手套白狼',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 魅力: 0.015, 道心: 0.012 },
          success: {
            text: '「灵石有价，一位未来化神大修的诺言无价！」东家拍案大笑，竟真的收下你的口头道誓，推开了暗账密道！',
            effects: { contribution: 340, lawExp: 28, lawId: 'karma', attrs: { 魅力: 4, 道心: 2 }, flag: { 验资豪押: true } },
            goto: 'wsa_wb_c2',
          },
          fail: {
            text: '东家嗤笑一声：「空话谁不会说？先欠着五百灵石利息吧。」虽丢了点面子，他终究还是放你进了密道。',
            effects: { contribution: 120, attrs: { 悟性: 2 } },
            goto: 'wsa_wb_c2',
          },
        },
      },
      {
        label: '婉拒副印，继续当掌柜', hint: '稳健退步 · 错失总账传承',
        outcome: {
          text: '东家淡淡收起总账：「不贪大权，倒也长命。」顺手分你一笔年终分红。',
          effects: { stones: 500, contribution: 160 },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_c2', title: '通远商会总账 · 暗账追魂', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `踏入总账密道，万千悬空玉简竟齐齐震颤！原来三百年前一笔被赖掉的「鬼道巨债」化作一道索命阴契反噬总库，一尊披着黑链的「九幽勾魂使」正从总账裂缝里踏出，冷喝道：「三百年前你们通远商会卖了阴司一座灵矿，今日连本带利拿守库人的魂来抵！」\n\n${s.flags['验资豪押'] ? '你掌心的总账副印金光大盛，调动三十六号暗库全部禁制为你助阵！' : '副印微弱闪烁，你只能凭真本事扛住这笔百年死账！'}`,
    choices: [
      {
        label: '拔出兵器，正面打退勾魂使', hint: '硬仗 · 九幽勾魂使',
        cost: { month: 1 },
        combat: {
          enemy: 'soul_reaper',
          win: {
            text: '锁魂铁链被你硬生生斩断！勾魂使骇然退回阴裂，那笔三百年的鬼账当场勾销，暗库深处的「乾坤通宝殿」大门轰然开启！',
            effects: { expPct: 0.28, stones: 1800, lawExp: 40, lawId: 'space', attrs: { 根骨: 3, 魅力: 2 }, flag: { 暗账销魂: true } },
            goto: 'wsa_wb_c3',
          },
          lose: {
            text: '阴司锁链抽得你神魂剧痛，好在紧急激发总库护阵将勾魂使逼退，虽挂重彩，总算守住了总账未毁。',
            effects: { hp: -75, mp: -50, attrs: { 道心: 3 }, lawExp: 20, lawId: 'karma' },
            goto: 'wsa_wb_c3',
          },
        },
      },
      {
        label: '翻出旧契约，找漏洞跟他算账', hint: '悟性与魅力检定 · 一张嘴逼退阴差',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.015, 魅力: 0.014 },
          success: {
            text: '你指着账页冷笑：「契上写明甲子年交割，可当年阴司自己迟交了三百斤冥晶！真要算复利，是你们九幽欠我们通远商会八万灵石！」勾魂使算盘一拨竟哑口无言，仓皇遁走！',
            effects: { expPct: 0.26, stones: 2200, lawExp: 48, lawId: 'karma', attrs: { 悟性: 4, 魅力: 4 }, flag: { 暗账销魂: true } },
            goto: 'wsa_wb_c3',
          },
          fail: {
            text: '勾魂使不吃文绉绉那一套，挥链扫伤你的肩头，最后你只得丢出一批库藏冥晶勉强打发走了这位瘟神。',
            effects: { hp: -55, stones: -300, lawExp: 20, lawId: 'karma' },
            goto: 'wsa_wb_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_wb_c3', title: '通远商会总账 · 五域通宝', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `乾坤通宝殿中既无金银也无俗玉，唯有中央悬着一杆以天外玄星打造的「五域因果秤」。秤盘一端盛着天下灵石灵宝，另一端空无一物。\n\n${s.flags['暗账销魂'] ? '总号东家步入殿中抚掌长笑：「算得清利，镇得住鬼，五域通宝之脉后继有人了！」' : '总号东家轻抚铜秤：「商道极处，秤的早已不是灵石，而是人心与气运。」'}`,
    choices: [
      {
        label: '接下「通远商会执秤」大权', hint: '海量灵石、乾坤须弥戒与称号',
        cost: { month: 1 },
        outcome: {
          text: '因果秤微微一倾，万道金辉没入你识海！从此五域十三宗但凡大宗交易，皆须过你掌心一秤。你手握海量财源与须弥空间，仙途再无资粮之忧！',
          effects: { expPct: 0.34, stones: 6800, lawExp: 80, lawId: 'space', attrs: { 魅力: 5, 气运: 5 }, contribution: 680, reputation: 95, items: ['qiankun_jie'], title: '通远商会执秤', flag: { 通远商会通脉: true } },
        },
      },
      {
        label: '借因果秤琢磨等价交换的道理', hint: '因果法则大成 · 悟性与气运登峰',
        cost: { month: 1 },
        outcome: {
          text: '你骤然看透世间万物皆可交易、一切机缘皆有代价。天地法则在你眼中宛如清晰账本，破境与修为一路畅通无阻！',
          effects: { expPct: 0.36, stones: 3600, lawExp: 88, lawId: 'karma', attrs: { 悟性: 5, 气运: 4, 神识: 3 }, contribution: 600, reputation: 85, items: ['faze_canpian', 'dao_fruit'], title: '通远商会执秤', flag: { 通远商会通脉: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 八、万兽山（wanshou · 14 节点）
   * 风味：兽骨拱门、不许用强而契兽、百兽谷惊潮、孵化古卵、猎兽盗团、祖兽古陵三段链
   * ======================================================================== */
  {
    id: 'wsa_ws_01', title: '草滩惊潮', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "wanshou"',
    text: '立秋清晨，朔川草滩地底突然发出一声沉闷地鸣，裂隙里冒出刺鼻硫磺黑烟！部里圈养的三百头半驯灵兽登时红了眼，铁甲猪、青背狼、独角灵鹿乱作一团，卷起漫天烟尘直冲营地木栅！\n\n兽潮一旦冲破营栅，牧道下游两个凡人屯子便会沦为废墟。部族长老的骨笛在狂风里吹得嘶哑，却压不住最前头那头狂躁领头兽！',
    choices: [
      {
        label: '拦在兽潮前面，吹骨哨安抚头兽', hint: '根骨与魅力检定 · 化狂潮为静谧',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 根骨: 0.012, 魅力: 0.012 },
          success: {
            text: '狂奔的铁蹄就在你鼻尖三尺处硬生生刹住！你伸手抚上领头兽滚烫的额头，渡去一缕温和木灵气。一声低沉兽鸣传遍草滩，三百灵兽竟齐齐调头退回安全草坡！',
            effects: { expPct: 0.16, contribution: 220, karma: 25, attrs: { 根骨: 2, 魅力: 2 }, lifespan: 8 },
          },
          fail: {
            text: '领头妖兽已被黑烟熏疯，一肩膀将你撞飞数丈摔进灌木丛。好在你这一拦拖住了三息，让长老及时落下了封营木闸。',
            effects: { hp: -45, contribution: 110, attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '正面制住领头的铁甲妖猪', hint: '战斗 · 铁甲妖猪',
        combat: {
          enemy: 'beast',
          win: {
            text: '你赤手按住妖猪獠牙将其掀翻在泥潭！群兽见王被制，顿时畏缩停步。部族长老擦着汗赞你筋骨够硬，赏你灵兽内丹。',
            effects: { expPct: 0.18, contribution: 240, items: ['yaoshou_neidan'], attrs: { 根骨: 3 } },
          },
          lose: {
            text: '妖猪皮糙肉厚把你顶得肋骨生疼，幸得部里几名骑手齐放捆兽索才稳住局面。',
            effects: { hp: -50, contribution: 90, attrs: { 根骨: 1 } },
          },
        },
      },
      {
        label: '跑去地裂口撒药粉，盖住毒烟', hint: '治本止潮 · 消耗百年灵草',
        cost: { item: 'lingcao' },
        outcome: {
          text: '清凉药气盖过刺鼻黑烟，不出半刻钟狂躁兽群便渐渐清醒过来。长老夸你懂得照看兽性根本，而非一味打杀。',
          effects: { contribution: 230, karma: 20, attrs: { 悟性: 2, 道心: 2 }, lifespan: 6 },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_02', title: '古兽遗卵', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "wanshou"',
    text: '清理草滩边的温泉泥沼时，你摸出一枚足有石磨大小的灰褐色巨卵。卵壳布满龟裂纹路，贴耳细听，里头竟传来极缓慢、却如闷雷般的心跳声。\n\n部里驯鹰的老翁端详了半晌，啧啧称奇：「这颗卵少说埋了五百年，生机只剩游丝，怕是孵化不出个全须全尾的小东西。养，费灵草灵血；扔，又可惜了这点太古血脉。」',
    choices: [
      {
        label: '花两个月，用灵力和灵草孵它', hint: '消耗百年灵草与时间 · 气运与根骨检定',
        cost: { item: 'lingcao', month: 2 },
        roll: {
          p: 0.6, attrs: { 气运: 0.014, 根骨: 0.01 },
          success: {
            text: '咔嚓一声脆响！一头通体赤鳞、额生细角的幼兽顶破卵壳，湿漉漉地蹭了蹭你的掌心！它吐出一口先天灵雾反哺于你，筋骨与寿元大涨！它额上蜕下的那截玉色胎角，你收了起来。',
            effects: { expPct: 0.22, lifespan: 20, attrs: { 根骨: 4, 气运: 2 }, contribution: 300, items: ['qilin_jiao'], flag: { 古兽破壳: true } },
          },
          fail: {
            text: '两月苦守后，卵内微弱心跳终究还是停了。你将卵壳磨粉配药，倒也炼出一炉极滋补筋骨的锻骨药膏。',
            effects: { attrs: { 根骨: 2 }, lifespan: 8, contribution: 120 },
          },
        },
      },
      {
        label: '把古卵交给长老领赏', hint: '稳妥落袋 · 贡献与灵石兼得',
        outcome: {
          text: '部族长老大喜过望，称卵壳纹路里带着太古龙象的血脉，当场批了厚厚一笔贡献与锻骨龙象丹。',
          effects: { contribution: 280, stones: 400, items: ['duangu_dan'] },
        },
      },
      {
        label: '照着卵壳上的纹路琢磨练体', hint: '借物悟道 · 血海法则与根骨提升',
        cost: { month: 1 },
        outcome: {
          text: '你对着巨卵上的苍莽纹路参详一月，气血奔涌竟隐有龙吟象鸣之象！',
          effects: { expPct: 0.16, lawExp: 24, lawId: 'blood', attrs: { 根骨: 3, 悟性: 1 }, contribution: 150 },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_03', title: '驯服倔强灵猿', pool: 'sect', tier: 2, weight: 8, minRealm: 1,
    require: 'sect() == "wanshou"',
    text: '朔部的老规矩：契兽不许用强。可草滩边的野桃林里新来了一头通臂白猿，脾气犟得像块石头——三天打跑了五个想强行下契的年轻骑手，还把管规矩的老牧人的皮帽挂上了最高的树杈。\n\n白猿蹲在青石上啃着野桃，朝你龇牙咧嘴比划拳头，分明是在挑衅。',
    choices: [
      {
        label: '不用法器，空手跟白猿打一架', hint: '战斗 · 通臂灵猿',
        cost: { month: 1 },
        combat: {
          enemy: 'spirit_ape',
          win: {
            text: '拳拳到肉打到夕阳西下，白猿抹了把嘴角，竟咧嘴大笑递来半颗最甜的灵桃！从此它常跟在你身后练拳，助你筋骨日渐精进。',
            effects: { expPct: 0.2, attrs: { 根骨: 4 }, contribution: 260, reputation: 30, lifespan: 10 },
          },
          lose: {
            text: '白猿双臂如铁把你摔进桃树堆，却并未下狠手，反倒丢给你一颗青桃嘲笑。你揉着青肿爬起来，筋骨竟比先前耐打了不少。',
            effects: { hp: -45, attrs: { 根骨: 2, 道心: 1 }, contribution: 100 },
          },
        },
      },
      {
        label: '搬坛酒坐远处自己喝，等它凑过来', hint: '魅力与道心检定 · 不强求而自契',
        cost: { stones: 120, month: 1 },
        roll: {
          p: 0.6, attrs: { 魅力: 0.014, 道心: 0.01 },
          success: {
            text: '才喝到第三碗，白猿终究没忍住酒香溜下石崖，一屁股坐你对面抢过酒坛痛饮！一人一猿醉倒桃林，醒来时白猿已悄悄递出一缕本命眉心毛。',
            effects: { contribution: 280, attrs: { 魅力: 3, 根骨: 2 }, lifespan: 12, expPct: 0.16, items: ['peiyuan_dan'] },
          },
          fail: {
            text: '白猿趁你打盹连酒坛带果子一锅端跑上树梢，气得你哭笑不得。',
            effects: { attrs: { 道心: 2 }, contribution: 70 },
          },
        },
      },
      {
        label: '帮它拔掉掌心里的毒刺', hint: '神识检定 · 仁心结兽缘',
        roll: {
          p: 0.58, attrs: { 神识: 0.014, 悟性: 0.01 },
          success: {
            text: '原来白猿性情暴躁是因为掌心扎了猎兽者的断毒针！你替它挑刺敷药，这头傲气灵猿竟低头舔了舔你的手背，捧来一株藏在洞里的千年灵草。',
            effects: { karma: 30, items: ['qiannian_lingcao'], contribution: 260, attrs: { 神识: 2, 魅力: 2 } },
          },
          fail: {
            text: '你刚靠近它左掌便遭一巴掌拍开，野兽防心极重，只得慢慢图之。',
            effects: { hp: -25, contribution: 80 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_04', title: '猎兽盗团夜袭', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "wanshou"',
    text: '残月如钩，部里兽栏外围警铃骤响！一伙装备着铁网与麻醉毒弩的猎兽盗团竟敢摸上朔部草滩，专挑刚产崽的灵狐与幼麟下手，欲活剖内丹卖往中州黑市！\n\n血腥味混着幼兽哀鸣飘过草滩，朔部草滩上下最恨的便是这种剥皮拆骨的盗猎恶徒！',
    choices: [
      {
        label: '吹号叫上同门和灵兽，正面打', hint: '恶战 · 断魂刀客（盗团头目）',
        cost: { month: 1 },
        combat: {
          enemy: 'blade_rogue',
          win: {
            text: '漫山妖啸如潮，你一举斩杀盗团首领、劈开囚笼救出十二只幼兽！母兽们哀鸣转为欢啸，部族长老重赏贡献与灵石。',
            effects: { expPct: 0.22, karma: 35, contribution: 320, reputation: 45, stones: 460, items: ['bixue_dan'] },
          },
          lose: {
            text: '毒弩暗箭伤及你大腿，你咬牙挡在幼兽笼前寸步不退，终等来管兽栏的长老带巨熊碾碎贼众。',
            effects: { hp: -60, injury: 1, karma: 25, contribution: 180 },
          },
        },
      },
      {
        label: '绕到后面断他们退路，再放迷烟', hint: '悟性与神识检定 · 零伤亡全歼',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 神识: 0.012 },
          success: {
            text: '盗团刚想扛笼逃窜，却发现山道早被毒藤封死！一伙恶徒束手就擒，缴获的赃款与灵材全数归你处置。',
            effects: { stones: 620, contribution: 340, karma: 30, attrs: { 悟性: 2, 神识: 2 }, items: ['xuantie'] },
          },
          fail: {
            text: '盗团放火烧林借烟遁走，虽救下了全部幼兽，未能把这帮畜生彻底留住。',
            effects: { contribution: 180, karma: 20 },
          },
        },
      },
      {
        label: '抓个活口，审出黑市买家', hint: '追根溯源 · 绝后患获大功',
        outcome: {
          text: '朔部凭你审出的名单直接派骑手踏平了两家黑市商行，此后十年无人再敢打朔部草滩幼兽的主意！',
          effects: { contribution: 300, reputation: 50, karma: 25, stones: 350 },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_05', title: '寻回走失幼崽', pool: 'sect', tier: 2, weight: 7, minRealm: 1,
    require: 'sect() == "wanshou"',
    text: '朔部草滩镇山神兽「紫电灵豹」昨夜丢了一只刚满月的小豹崽！老豹急得在兽骨拱门前团团打转，喉间雷鸣滚滚，吓得年轻牧人谁也不敢靠近。\n\n你在山涧泥地上发现了几枚梅花状焦黑小脚印，一路延伸进雾气森森的裂风竹谷。',
    choices: [
      {
        label: '顺着脚印进竹谷找豹崽', hint: '战斗 · 碧磷毒蟒',
        combat: {
          enemy: 'poison_python',
          win: {
            text: '你劈开毒蟒缠绕，一把捞起炸毛的小豹崽送回兽骨门！紫电灵豹低头在你掌心轻轻一蹭，竟吐出一截珍贵雷击木相报！',
            effects: { items: ['leimu', 'biling_yu'], contribution: 280, reputation: 35, karma: 25, expPct: 0.18 },
          },
          lose: {
            text: '毒雾灼伤你的手臂，你拼着硬挨一尾扫击抱起小豹跃出竹谷，险险交还母豹。',
            effects: { hp: -50, contribution: 200, items: ['jiexin_dan'], karma: 20 },
          },
        },
      },
      {
        label: '学小豹叫，把它引出来', hint: '魅力与气运检定 · 零冲突寻回',
        roll: {
          p: 0.6, attrs: { 魅力: 0.014, 气运: 0.012 },
          success: {
            text: '小豹崽听见动静一蹦一跳钻出岩洞，还叼着一株不知从哪刨来的灵草！母豹见子归来欣喜若狂，赏你一道温润雷意洗脉。',
            effects: { lawExp: 20, lawId: 'thunder', items: ['qiannian_lingcao'], contribution: 240, attrs: { 魅力: 2 } },
          },
          fail: {
            text: '学得太像反倒引来了两头觅食的山狼，一番缠斗后好不容易才把吓傻的小豹抱回营地。',
            effects: { hp: -25, contribution: 160, attrs: { 根骨: 1 } },
          },
        },
      },
      {
        label: '回去叫同门一起搜', hint: '协作稳进 · 稳赚贡献与人缘',
        outcome: {
          text: '五名同门撒开大网半日便寻回了贪玩的豹崽，虽贡献平分，倒也结交了几位靠谱师兄弟。',
          effects: { contribution: 150, attrs: { 魅力: 1 }, exp: 280 },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_06', title: '兽王谈判', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "wanshou" && char.sectRank >= 1',
    text: '朔部驯得了草滩上的马群，却从不招惹朔川北山里的大妖。入冬食少，北山一头元婴境妖王领着群妖压至兽骨拱门外三里，咆哮着要朔部交出东坡十里灵果林过冬。\n\n几位部帅都不在营中，部族长老们商议不休——硬打，两败俱伤便宜了虎视眈眈的正魔大宗；白给，朔部草滩颜面扫地。你主动请缨出骨门与兽王一谈。',
    choices: [
      {
        label: '一个人提坛酒去找兽王谈', hint: '魅力与道心检定 · 化敌为盟',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 魅力: 0.015, 道心: 0.012 },
          success: {
            text: '兽王铜铃巨目盯着你丝毫不怯的双眼，忽然仰天长啸：「朔部草滩总算出了个带种的崽！」双方立约共享三成冬果，北山群妖反过来替朔部巡守北界！',
            effects: { contribution: 420, reputation: 60, attrs: { 魅力: 4, 道心: 3 }, lifespan: 15, items: ['duangu_dan'] },
          },
          fail: {
            text: '兽王一爪拍碎酒坛震退你十步，只冷哼着丢下一句「十日后我再来讨说法」便撤回深林。',
            effects: { hp: -45, contribution: 160, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '挑战兽王手下的先锋，打服再谈', hint: '战斗 · 裂云雷鹏',
        cost: { month: 1 },
        combat: {
          enemy: 'thunder_roc',
          win: {
            text: '你生生撕裂雷鹏风幕将其震落尘埃！兽王见朔部骑手战力惊人，收敛爪牙，只讨了两筐疗伤灵药便心满意足退兵。',
            effects: { expPct: 0.25, contribution: 450, reputation: 65, attrs: { 根骨: 3 }, items: ['yaoshou_neidan'] },
          },
          lose: {
            text: '雷鹏双爪抓裂你的护甲，你浴血死战不退半步，兽王敬你血性，终究没再逼迫朔部草滩割林。',
            effects: { hp: -70, injury: 1, contribution: 240, reputation: 30, attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '拿多余的灵草和矿石换它退兵', hint: '消耗 350 灵石 · 务实息争',
        cost: { stones: 350 },
        outcome: {
          text: '兽王领着满载冬粮与疗伤草的妖群退回朔川北山，部里免了一场腥风血雨。',
          effects: { contribution: 300, karma: 20, attrs: { 悟性: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_07', title: '血脉返祖阵', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "wanshou" && char.sectRank >= 2',
    text: '朔部草滩核心秘术「血脉返祖」凶险无比——须将灵兽置于上古兽骨祭坛中央，以精血与灵药激发其潜藏的太古洪荒血脉。一旦成功，灵兽脱胎换骨；稍有不慎，便会爆体疯魔。\n\n今日轮到你为一名重伤频危、却仍不肯认命的老契兽主持返祖大阵。老兽目光浑浊却倔强地望着你，将性命全然相托。',
    choices: [
      {
        label: '用古蛟血晶引血脉，神识护住老兽', hint: '消耗古蛟血晶 · 必成返祖奇迹',
        cost: { item: 'longxue_jing', month: 1 },
        outcome: {
          text: '赤金血雾冲天而起！老兽枯槁皮毛尽数脱落，竟化出一头威风凛凛的赤鳞瑞兽！它反哺你一缕太古生机，连带着你对血海与混沌大道都有了惊人感悟！',
          effects: { expPct: 0.28, lifespan: 40, lawExp: 45, lawId: 'blood', attrs: { 根骨: 4, 道心: 3 }, contribution: 500, reputation: 65 },
        },
      },
      {
        label: '分自己的气血给它，一起硬扛', hint: '根骨与道心检定 · 患难同契',
        cost: { hp: 50, month: 1 },
        roll: {
          p: 0.58, attrs: { 根骨: 0.014, 道心: 0.012 },
          success: {
            text: '你与老兽气血相连，在狂暴兽威里咬牙挺过七个时辰！一声震谷长啸后老兽重获新生，朔部草滩众长老无不肃然起敬！',
            effects: { expPct: 0.26, lifespan: 25, lawExp: 38, lawId: 'blood', attrs: { 根骨: 4, 道心: 3 }, contribution: 460, reputation: 55 },
          },
          fail: {
            text: '返祖血雷反噬震碎祭坛一角，虽没能让老兽彻底蜕变，总算保住了它一条性命与半数生机。',
            effects: { hp: -65, contribution: 200, attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '不返祖了，改成给老兽养命', hint: '慈悲护生 · 业力与寿元增长',
        outcome: {
          text: '老兽似乎听懂了你的心意，温顺地伏在祭坛蹭着你的膝头。虽未惊天动地，你却悟得朔部契最质朴的本心。',
          effects: { karma: 40, demon: -16, lifespan: 18, contribution: 260, attrs: { 道心: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_08', title: '兽骨门誓', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "wanshou" && char.sectRank >= 2',
    text: '北境正魔大战胶着，正道联军竟遣来一队全副武装的使团堵在朔部草滩兽骨拱门外，傲慢宣读盟令：「大敌当前，朔部草滩须即刻交出五百头三阶灵兽充作前线冲阵炮灰，违者视同通魔！」\n\n拱门之内，成百上千头通灵异兽发出愤怒低吼，朔部骑手个个眼眶发红——灵兽是同生死共呼吸的伙伴，岂能当牲口送去填刀口！',
    choices: [
      {
        label: '出门和联军督战使打一场', hint: '硬仗 · 妖将同阶（联军元婴督战使：血衣剑尊战力）',
        cost: { month: 1 },
        combat: {
          enemy: 'crimson_sword',
          win: {
            text: '你携百兽啸音一拳轰碎督战使护体剑罡，冷声喝道：「朔部草滩愿派弟子与伙伴并肩抗魔，但谁敢把我们的伙伴当炮灰，先问过这扇兽骨门！」使团灰溜溜撤退，全山弟子振臂高呼！',
            effects: { expPct: 0.3, contribution: 580, reputation: 90, karma: 35, attrs: { 根骨: 4, 道心: 4 }, items: ['qilin_jiao'] },
          },
          lose: {
            text: '你浴血倒在骨门石阶前，百兽齐齐冲出挡在你身前怒视使团！联军见激怒朔部草滩必酿大祸，终究不敢强抢，收回狂言退去。',
            effects: { hp: -90, injury: 2, contribution: 360, reputation: 55, attrs: { 道心: 4 } },
          },
        },
      },
      {
        label: '提议朔部草滩自己组队参战，不交兽', hint: '不卑不亢 · 魅力与道心检定',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 魅力: 0.015, 道心: 0.012 },
          success: {
            text: '你一番话有理有节、既保大义又护尊严，使团无从发作只得应允！战后朔部草滩独立战功赫赫，从此五域无人敢轻慢御兽一脉。',
            effects: { contribution: 520, reputation: 80, karma: 35, stones: 900, attrs: { 魅力: 4, 道心: 3 } },
          },
          fail: {
            text: '使团死咬盟令不松口，双方在营地僵持半月，直到观星监正亲自传书调停才算收场。',
            effects: { contribution: 260, reputation: 25, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '封山，宣布朔部草滩中立', hint: '彻底中立 · 护全山安宁',
        outcome: {
          text: '朔部咆哮震彻朔川北山，兽骨拱门轰然闭合。纵使外界议论纷纷，山中万千生灵却得以安然度过战火。',
          effects: { contribution: 340, lifespan: 20, demon: -12, attrs: { 道心: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_09', title: '朔川北山借道 · 御兽客', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '深入朔川北山采药时，雾林里突然窜出一头雪白巨狼挡住去路，狼背上却坐着一名嘴里叼着草根的朔部草滩年轻御兽客。\n\n他拍拍狼头朝你扬手：「前边三里是赤尾妖王的产崽地，外人闯进去九死一生。想绕道还是想捡它蜕下的妖皮？给一百灵石买路，或者陪我这大白练两手！」',
    choices: [
      {
        label: '给他 100 灵石，请他带路', hint: '消耗 100 灵石 · 省险得宝',
        cost: { stones: 100 },
        outcome: {
          text: '御兽客笑呵呵接过灵石，领你钻过一条隐秘兽道，不仅避开妖王领地，还顺手采到一株百年灵草与几颗灵果。',
          effects: { items: ['lingcao', 'peiyuan_dan'], attrs: { 气运: 2 }, exp: 280 },
        },
      },
      {
        label: '放下兵器，和白狼比划两下', hint: '战斗 · 通臂灵猿同阶灵兽（雪狼）',
        combat: {
          enemy: 'spirit_ape',
          win: {
            text: '巨狼被你几招按住后颈，委屈地呜咽一声。御兽客惊叹你体魄强悍，爽快送你一枚妖兽内丹结交朋友！',
            effects: { expPct: 0.18, items: ['yaoshou_neidan'], attrs: { 根骨: 3 }, reputation: 25 },
          },
          lose: {
            text: '巨狼扑击极快将你掀翻草地，御兽客吹哨唤回灵狼，丢来一瓶伤药笑道：「下次练硬了再来！」',
            effects: { hp: -40, items: ['liaoshang_dan'], attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '谢过他，自己绕路走', hint: '谨慎自保 · 平安无事',
        outcome: {
          text: '多一事不如少一事，你按他所指安全走出雾林，省下一场无妄之灾。',
          effects: { attrs: { 道心: 1, 神识: 1 }, exp: 200 },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_10', title: '妖潮合围 · 朔部与观星台', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '朔川北山外缘的落枫谷正上演一场令人错愕的对峙：一队观星台下州府除妖的司辰正把几头伤痕累累的灵兽逼入绝境，而几名朔部草滩御兽客却挡在妖兽身前怒目拔刀！\n\n观星台司辰喝道：「此妖昨夜踏毁山下三亩灵田，当诛！」朔部骑手嘶吼：「它是被北境血修惊疯的契兽，已经恢复神智，你们凭什么见妖就杀！」',
    choices: [
      {
        label: '查看灵兽伤口，劝两边先别打', hint: '神识与魅力检定 · 化解两宗干戈',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 神识: 0.014, 魅力: 0.012 },
          success: {
            text: '你当场拔出妖兽后腿一枚猩红骨针！真相大白，两宗弟子羞愧收兵，转头联手端了山谷里的血修暗桩，各赠你厚礼谢恩！',
            effects: { karma: 45, reputation: 65, stones: 650, items: ['bixue_dan', 'qingxin_dan'], attrs: { 神识: 3, 魅力: 2 } },
          },
          fail: {
            text: '两方火气太旺根本听不进去，还是打成了一团，你只得趁乱护着重伤幼兽退出了山谷。',
            effects: { hp: -35, karma: 20, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '替灵兽赔两百灵石，换它一命', hint: '消耗 200 灵石 · 功德无量',
        cost: { stones: 200 },
        outcome: {
          text: '观星台司辰见凡人损失有了着落便收剑退去。朔部草滩御兽客深深抱拳，赠你一枚骨鳞蟒胆。',
          effects: { karma: 40, items: ['biling_yu'], reputation: 45, attrs: { 道心: 3 } },
        },
      },
      {
        label: '帮观星台司辰杀了这妖兽', hint: '偏向正道除妖 · 战斗（铁甲妖猪）',
        combat: {
          enemy: 'beast',
          win: {
            text: '妖兽毙命，观星台司辰赞你嫉恶如仇奉上灵石，朔部骑手却红着眼骂你冷血，双方恩怨更深。',
            effects: { stones: 480, reputation: 30, expPct: 0.18, karma: -10 },
          },
          lose: {
            text: '契兽临死反扑极其惨烈，你挂彩退场，深感人妖之争绝非黑白两字能断。',
            effects: { hp: -50, attrs: { 悟性: 2 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_11', title: '百兽夜哭 · 寻药救兽', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '秋风卷过朔川北山，朔部草滩方圆百里传出凄厉绵长的兽泣声——一种罕见的「腐骨兽瘟」自北境随迁徙妖禽传入部里的兽栏，上百头高阶灵兽奄奄一息！\n\n朔部草滩急悬千金重榜，广邀五域丹修、医修与奇人入山共抗兽瘟。',
    choices: [
      {
        label: '献出大还丹和解毒方子', hint: '消耗大还丹 · 获绝世瑞兽奇珍报答',
        cost: { item: 'dahuan_dan', month: 1 },
        outcome: {
          text: '药汤顺着草滩灵泉流遍各处兽栏，七日之后兽瘟尽止！朔部草滩主亲自出骨门相送，将一枚罕见朱雀真羽赠予你！',
          effects: { karma: 65, reputation: 85, items: ['fenghuang_yu'], lifespan: 25, attrs: { 魅力: 3, 道心: 3 } },
        },
      },
      {
        label: '进源头洞窟，杀掉散瘟的妖物', hint: '恶战 · 妖将（毒疫魔兽）',
        cost: { month: 1 },
        combat: {
          enemy: 'demon_general',
          win: {
            text: '你摧毁洞窟毒囊、斩杀散疫妖物，兽栏里的瘴气顿时消散！朔部草滩奉上千枚灵石与锻骨重宝酬谢大恩！',
            effects: { expPct: 0.28, stones: 1400, karma: 55, reputation: 80, items: ['duangu_dan'] },
          },
          lose: {
            text: '毒瘴入肺险些夺命，好在击碎了半数毒囊遏制了瘟势，朔部草滩连忙抬你出洞悉心救治。',
            effects: { hp: -85, karma: 35, items: ['jiexin_dan'], stones: 500 },
          },
        },
      },
      {
        label: '运药草来，平价卖给朔部草滩', hint: '消耗 400 灵石备货 · 稳赚差价与人情',
        cost: { stones: 400 },
        outcome: {
          text: '你没趁火打劫，平价供草解了燃眉之急。朔部草滩感念厚道，结算了丰厚灵石并赠你两枚妖兽内丹。',
          effects: { stones: 980, items: ['yaoshou_neidan', 'yaoshou_neidan'], karma: 25, reputation: 35 },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_c1', title: '祖兽古陵 · 骨门听啸', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "wanshou"',
    once: true,
    text: '朔部草滩最深处的禁地「祖兽古陵」以一头太古巨龙的完整肋骨搭成拱门，唯有每代最得百兽信任的骑手，方有资格在月圆之夜踏入古陵接受「朔部同契」大试。\n\n今夜百兽齐鸣，白发大首领为你系上兽骨环：「祖兽英灵不喜奴役，更不喜软骨头。走进骨门，让它们听听你血里的声音。」',
    choices: [
      {
        label: '脱掉护体法衣，大吼一声走进去', hint: '根骨与道心检定 · 血气震陵启三关',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 根骨: 0.014, 道心: 0.01 },
          success: {
            text: '你的长啸竟激起漫山白骨共鸣！拱门之上亮起远古金纹，狂暴兽压瞬间化作浩荡暖流涌入四肢，引你步入陵墓深处。',
            effects: { expPct: 0.2, lifespan: 15, lawExp: 26, lawId: 'blood', attrs: { 根骨: 4 }, flag: { 骨门震啸: true } },
            goto: 'wsa_ws_c2',
          },
          fail: {
            text: '太古威压如泰山压顶，震得你膝骨咯咯作响、唇角溢血，却仍咬牙一步步跨过了骨门门槛。',
            effects: { hp: -55, attrs: { 根骨: 2, 道心: 2 } },
            goto: 'wsa_ws_c2',
          },
        },
      },
      {
        label: '献一枚妖兽内丹祭拜，再进去', hint: '消耗妖兽内丹 · 敬意通关',
        cost: { item: 'yaoshou_neidan', month: 1 },
        outcome: {
          text: '内丹化作清光散于骨门，古陵内传出一声慈和低鸣，漫天苍莽雾气自动向两侧分开迎你入内。',
          effects: { expPct: 0.18, lifespan: 15, lawExp: 28, lawId: 'blood', attrs: { 魅力: 3, 根骨: 2 }, flag: { 骨门震啸: true } },
          goto: 'wsa_ws_c2',
        },
      },
      {
        label: '怕镇不住，婉拒', hint: '审慎退步 · 错失祖兽传承',
        outcome: {
          text: '大首领点头收起骨环：「御兽先御己心，不急。」赐你一瓶锻骨药汤。',
          effects: { attrs: { 根骨: 2 }, contribution: 120 },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_c2', title: '祖兽古陵 · 血脉共鸣', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `古陵中心是一座被朔部遗骸环绕的巨大祭潭，潭心盘踞着一头由太古龙象与洪荒妖王残意凝聚的「冥海骨蛟」。\n\n${s.flags['骨门震啸'] ? '你周身沸腾的浩荡血气令骨蛟眼中闪过一丝激赏，并未第一时间下杀手。' : '骨蛟甩尾掀起滔天白骨浪涛，冷漠审视着你这名渺小人族！'}\n\n「人族小辈，想借我族万古灵脉？先接住太古洪荒的怒火！」`,
    choices: [
      {
        label: '正面和骨蛟硬拼', hint: '硬仗 · 冥海骨蛟',
        cost: { month: 1 },
        combat: {
          enemy: 'bone_dragon',
          win: {
            text: '你赤手崩裂骨蛟龙爪，震得整座古陵尘埃落定！骨蛟发出畅快龙吟，俯下巨大头颅将一枚太古祖兽印推到你面前！',
            effects: { expPct: 0.28, lawExp: 45, lawId: 'blood', attrs: { 根骨: 4, 道心: 3 }, flag: { 祖陵伏蛟: true } },
            goto: 'wsa_ws_c3',
          },
          lose: {
            text: '蛟尾扫得你筋骨欲断，你死死抱住龙角绝不松手。骨蛟大笑松开爪牙：「够蛮，够倔，配进祖坛！」',
            effects: { hp: -80, attrs: { 根骨: 3, 道心: 3 }, lawExp: 24, lawId: 'blood' },
            goto: 'wsa_ws_c3',
          },
        },
      },
      {
        label: '收起杀意，和兽灵平等说话', hint: '魅力与神识检定 · 万灵共鸣',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 魅力: 0.015, 神识: 0.012 },
          success: {
            text: '「我不做朔部之主，只做朔部之友。」话音落，千百道太古兽影同时发出温和低鸣！骨蛟收起煞气低首致意，祖兽坛石门应声而开！',
            effects: { expPct: 0.26, lifespan: 25, lawExp: 48, lawId: 'chaos', attrs: { 魅力: 4, 神识: 3 }, flag: { 祖陵伏蛟: true } },
            goto: 'wsa_ws_c3',
          },
          fail: {
            text: '洪荒兽灵性情暴烈，险些震伤你识海，幸亏你临危稳住血气才勉强熬过考校踏上祖坛。',
            effects: { hp: -55, mp: -45, lawExp: 20, lawId: 'blood' },
            goto: 'wsa_ws_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_ws_c3', title: '祖兽古陵 · 朔部俯首', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `祖兽坛顶，一缕金红交织的太古洪荒元气如长虹悬空。${s.flags['祖陵伏蛟'] ? '万千兽影齐齐伏地，连草滩上的兽群也同时响起震彻云霄的恭迎兽潮之啸！' : '洪荒元气缓缓垂落，等待你以肉身与道心承接朔部草滩万载薪火。'}\n\n这一刻，天地草木禽兽的呼吸仿佛尽在你一念之间。`,
    choices: [
      {
        label: '用洪荒精血炼体，走肉身路子', hint: '根骨与血海法则飙升 · 获古蛟血晶与称号',
        cost: { month: 2 },
        outcome: {
          text: '筋骨爆鸣如雷，你周身气血化作真龙巨象虚影！走出古陵之日，营地朔部齐齐俯首，大首领授你「朔部同契」最高骨令！',
          effects: { expPct: 0.36, lawExp: 88, lawId: 'blood', lifespan: 65, attrs: { 根骨: 7, 道心: 3 }, contribution: 650, reputation: 95, items: ['longxue_jing', 'duangu_dan'], title: '朔部同契', flag: { 朔部传人: true } },
        },
      },
      {
        label: '走人兽共生的路，专修长寿', hint: '混沌法则与巨额寿元 · 得麒麟玉角',
        cost: { month: 2 },
        outcome: {
          text: '浩瀚生机涌入体内，你寿元暴涨、气息温润如春风过林，此后行走五域朔川北山如履平地，无一妖兽敢犯！',
          effects: { expPct: 0.34, lawExp: 82, lawId: 'chaos', lifespan: 100, attrs: { 根骨: 4, 魅力: 5, 气运: 4 }, contribution: 620, reputation: 90, items: ['qilin_jiao', 'fenghuang_yu'], title: '朔部同契', flag: { 朔部传人: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 九、机关城（jiguan · 14 节点）
   * 风味：会自己走路的城、三百年未露面的城主、巨型青铜齿轮、失控傀儡、天工图纸大比、九层核室三段链
   * ======================================================================== */
  {
    id: 'wsa_jg_01', title: '水轮主轴卡齿', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "jiguan"',
    text: '东岭炉坊的总炉忽然剧烈一震，铜谷里响起刺耳的金属摩擦声——给十二座炉子鼓风的大水轮，左边第三轮的地下传动主轴卡死在了一道花岗岩暗缝里！\n\n齿轮舱内蒸汽滚烫、铜轮火花四溅。老匠头抹了把黑油喊道：「别停主炉！一停火，炉里这一窑军械全得废！谁能钻进三尺窄缝把卡住的玄铁销钉敲松，头功记他名下！」',
    choices: [
      {
        label: '拿铁锤钻进缝里敲销钉', hint: '悟性与根骨检定 · 巧手救炉火',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.014, 根骨: 0.01 },
          success: {
            text: '你在随时可能合拢的巨齿间隙里冷静连敲七锤，卡死的销钉应声弹出！大水轮轰然转动起来，满舱匠工吹响铜哨为你欢呼！',
            effects: { expPct: 0.16, contribution: 220, stones: 320, attrs: { 悟性: 2, 根骨: 2 }, items: ['xuantie'] },
          },
          fail: {
            text: '一根滚烫蒸汽管擦破了你的手臂，好在销钉终究被震松了一半，师兄们趁势拉起了铁链。',
            effects: { hp: -40, contribution: 100, attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '用一块玄铁做楔片，加固主轴', hint: '消耗玄铁 · 坊里重赏与阵道感悟',
        cost: { item: 'xuantie', month: 1 },
        outcome: {
          text: '你飞快雕出三枚自带灵纹的玄铁楔片卡入齿槽，水轮转得竟比从前还要顺滑三分！老匠头当场把你的改良画进了坊志。',
          effects: { contribution: 300, reputation: 35, lawExp: 22, lawId: 'array', attrs: { 悟性: 3 }, stones: 280 },
        },
      },
      {
        label: '留在外面控蒸汽阀，配合师兄', hint: '稳扎稳打 · 必得贡献与修为',
        outcome: {
          text: '你双手紧握铜阀精准控压，配合里头同门顺利排障，既无险情，又摸透了总炉蒸汽动力之理。',
          effects: { contribution: 140, exp: 300, attrs: { 悟性: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_02', title: '失控古傀儡', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "jiguan"',
    text: '东岭炉坊第三号工坊火光冲天！一尊刚从古修遗迹挖回来拆解的千年玄铁傀儡，竟在注入灵石测验时突然灵核暴走，双目亮起刺目猩红，挥舞丈长铁臂砸塌了半座炉房！\n\n工坊里堆满尚未封存的火药雷珠与珍贵图纸，一旦被它闯进东侧仓库，整座工坊都要飞上天！',
    choices: [
      {
        label: '迎上去，硬拆它后颈的灵核', hint: '硬仗 · 古修机关傀儡',
        cost: { month: 1 },
        combat: {
          enemy: 'ancient_puppet',
          win: {
            text: '金铁交鸣火花四溅！你借一记巧劲撬开傀儡肩甲，一把扯出滚烫灵核！古傀儡轰然跪地，工坊保住，你更从它内部结构里偷学到一门失传上古机括术！',
            effects: { expPct: 0.22, contribution: 340, reputation: 40, lawExp: 28, lawId: 'array', items: ['xuantie', 'xuanwu_dun'] },
          },
          lose: {
            text: '古傀儡铁拳沉如山岳，震得你虎口裂血退开三步，幸得你顺手锁死了东仓铁门，拖到了重弩队赶来将其制伏。',
            effects: { hp: -65, injury: 1, contribution: 160, attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '用铁索绊倒它，再断灵路', hint: '悟性与神识检定 · 以巧克刚',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.015, 神识: 0.012 },
          success: {
            text: '你三根铁索精准套住它膝弯传动轮，这尊万斤巨物竟轰隆摔了个狗啃泥，彻底哑火！工坊众匠师齐声喝彩！',
            effects: { contribution: 320, stones: 450, lawExp: 26, lawId: 'array', attrs: { 悟性: 3, 神识: 2 } },
          },
          fail: {
            text: '铁索被傀儡一把扯断，反抽伤你的肩头，最后靠众匠工齐砸磁铁砂才勉强拖停它。',
            effects: { hp: -45, contribution: 130, attrs: { 悟性: 1 } },
          },
        },
      },
      {
        label: '先抢出孤本图纸，等傀儡自己停', hint: '保全核心 · 稳妥止损',
        outcome: {
          text: '你护着孤本图纸撤出工坊，半个时辰后傀儡砸烂三堵石墙自己灵力耗尽停机。虽赔了些墙砖钱，核心传承一页未丢。',
          effects: { contribution: 200, attrs: { 悟性: 2 }, stones: 180 },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_03', title: '天工图纸大比', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "jiguan"',
    text: '东岭炉坊最热闹的不是比武，而是五年一度的「天工制图大比」。坊里的演器大厅中，百名学徒与匠工埋首铜案，沙漏倒计时三日——考题只有一句：「以百斤玄铁、十枚中品灵石为限，造一件能救同门性命之物。」\n\n有人拼命堆砌连发重弩，有人雕琢巨型铁盾，你铺开空白蓝图，脑中灵光一闪。',
    choices: [
      {
        label: '造一件遇袭自动弹开的护心甲', hint: '悟性与神识检定 · 巧夺天工魁首',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.015, 神识: 0.01 },
          success: {
            text: '试器场上，一记结丹重箭射来，你那件轻若蝉翼的铁甲刹那叠成八卦玄盾硬生生卸开全部劲道！大匠击节叹赏，重赏贡献并赐你成品宝甲！',
            effects: { contribution: 340, reputation: 45, lawExp: 28, lawId: 'array', items: ['qingmu_jia', 'huxin_fu'], attrs: { 悟性: 3 } },
          },
          fail: {
            text: '弹开枢纽慢了半息，虽挡下了箭矢，却把甲片震裂了两块，惜获三等评阶。',
            effects: { contribution: 140, attrs: { 悟性: 2 }, stones: 200 },
          },
        },
      },
      {
        label: '造一个帮主人逃命的傀儡', hint: '奇思妙想 · 空间与机关结合',
        cost: { month: 1 },
        outcome: {
          text: '评委们看得目瞪口呆——逃命机关竟然也能造得如此精妙！此图当场被军械司买断，付了你一笔丰厚专利灵石！',
          effects: { stones: 680, contribution: 260, lawExp: 22, lawId: 'space', items: ['shenxing_fu'], attrs: { 悟性: 2, 气运: 2 } },
        },
      },
      {
        label: '改良守城连弩，让它不卡箭', hint: '实用为王 · 贡献与声望双收',
        cost: { month: 1 },
        outcome: {
          text: '虽不花哨，却让边关守卒连射速度提升三成且永不卡弦！弩坊全体匠工举杯敬你，记你大功一件。',
          effects: { contribution: 280, reputation: 35, karma: 15, attrs: { 悟性: 2, 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_04', title: '停炉之夜守坊', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "jiguan"',
    text: '炉坊每三年要停火七日检修总炉。偏偏就在停炉检修的第四夜，一伙垂涎炉坊库房那批军械的魔道与劫修联军借山雨掩护扑上矿镇围墙，数百道黑钩铁索瞬间搭上了外墙！\n\n总炉此时熄着火，护镇炮阵尚未蓄满灵能！你奉命镇守西侧第三炮塔，三名魔道精锐已踏着铁索杀上垛口！',
    choices: [
      {
        label: '守住炮塔，杀爬上来的魔修', hint: '血战 · 赤霞遗脉弟子',
        cost: { month: 1 },
        combat: {
          enemy: 'blood_cult',
          win: {
            text: '你在垛口血战半个时辰，终听脚下传出震天动地的灵炉轰鸣！十二门玄铁巨炮齐射，将墙外劫修轰得灰飞烟灭！你获守镇首功！',
            effects: { expPct: 0.25, contribution: 440, reputation: 60, stones: 650, items: ['xuantie', 'bixue_dan'] },
          },
          lose: {
            text: '魔刀斩开你的护肩，你拉响炮塔自毁油闸逼退敌人，总算保住了主炮枢纽未落敌手。',
            effects: { hp: -70, injury: 1, contribution: 240, reputation: 30 },
          },
        },
      },
      {
        label: '改接灵脉，把护罩变成电网', hint: '悟性与神识检定 · 匠师神操作',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.015, 神识: 0.012 },
          success: {
            text: '刹那蓝电沿着铁索倒窜而下，整面西墙化作雷霆炼狱，数十名登墙劫修连墙砖都没摸着便焦黑坠落！守镇的老炉头目瞪口呆。',
            effects: { contribution: 460, reputation: 65, lawExp: 34, lawId: 'thunder', attrs: { 悟性: 4 }, stones: 550 },
          },
          fail: {
            text: '灵脉超载炸碎了半座铜炉，虽成功震断了敌军铁索，你也挨了场不轻的电弧反震。',
            effects: { hp: -55, contribution: 200, lawExp: 16, lawId: 'array' },
          },
        },
      },
      {
        label: '让战傀顶住垛口，自己去修主炮', hint: '分工有序 · 稳妥保坊',
        outcome: {
          text: '铁傀虽折损三尊，却替你争取了宝贵时间。主炮提前一刻钟蓄满开火，一举击溃来敌！',
          effects: { contribution: 340, reputation: 40, attrs: { 悟性: 2, 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_05', title: '踏砖无声试', pool: 'sect', tier: 2, weight: 7, minRealm: 1,
    require: 'sect() == "jiguan"',
    text: '东岭炉坊的老规矩，学徒要从总炉顶层走到底层不碰响一块砖，而库房底下还有一条更刁钻的「千响暗廊」——昨日一名师兄取灵核时失手坠入廊底，昏迷在机关阵中央。\n\n暗廊青砖下埋着千根牵一发而动全身的毒针铜丝，唯有脚步轻重与呼吸频率精准卡在齿轮咬合间隙，方能一步步把人完好背出来。',
    choices: [
      {
        label: '听着齿轮声，踩着空隙走进去', hint: '神识与悟性检定 · 身法与眼力大进',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 神识: 0.014, 悟性: 0.012 },
          success: {
            text: '三百步暗廊，未响一声机括！你背着师兄走出铁门时，守廊老匠师默默竖起一根大拇指，塞给你一卷奇门步法心得。',
            effects: { karma: 30, contribution: 280, expPct: 0.18, attrs: { 神识: 3, 悟性: 2 }, items: ['shenxing_fu'] },
          },
          fail: {
            text: '回程最后三步踩偏半寸，两根冷箭擦着你小腿飞过，好在仍拼死把师兄护出了暗廊。',
            effects: { hp: -40, karma: 25, contribution: 180, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '从顶上通风口放钩索，把人吊上来', hint: '另辟蹊径 · 智者不走死路',
        outcome: {
          text: '「谁规定救人一定要走地板？」你拆开天花通风栅，三两下就把昏迷师兄平安拉上廊顶。老匠师哭笑不得，却也佩服你脑子活络。',
          effects: { contribution: 240, karma: 20, attrs: { 悟性: 3 }, stones: 220 },
        },
      },
      {
        label: '用磁石卡死机关，再进去救人', hint: '消耗 200 灵石置办强磁 · 稳妥霸道',
        cost: { stones: 200 },
        outcome: {
          text: '机括铜丝被强磁吸得纹丝不动，你背着师兄大摇大摆走出暗廊，顺便把师兄落下的灵核也一并捡回。',
          effects: { contribution: 260, karma: 25, items: ['xuantie'] },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_06', title: '坊主密信', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "jiguan" && char.sectRank >= 1',
    text: '坊主常年守在总炉边，很少出铜谷。今晨一只巴掌大的青铜机关雀忽然落在你窗台，吐出一枚刻着坊主暗印的黄铜密筒。\n\n密筒未封蜡，纸条上只有简短一行墨字：「三日后子时，送至宁京客卿堂。沿途莫拆第三重铜扣。」你刚收好密筒，便察觉窗外屋檐掠过两道窥伺黑影！',
    choices: [
      {
        label: '不拆信，一路护送到客卿堂', hint: '战斗 · 断魂刀客（截信暗刺）',
        cost: { month: 1 },
        combat: {
          enemy: 'blade_rogue',
          win: {
            text: '你在荒岭斩落两名截信黑衣人，子时整将完好密筒交到首席客卿手中。回到铜谷那日，窗台又飞来两只铜雀，衔着珍稀西陲磁砂与坊主的密赏！',
            effects: { expPct: 0.22, contribution: 400, reputation: 45, items: ['xingchen_sha'], stones: 550, flag: { 城主信使: true } },
          },
          lose: {
            text: '刺客毒镖划伤你肋下，你借机关烟雾遁走，拼着半条命仍把密筒按时送到了客卿堂。',
            effects: { hp: -65, contribution: 260, stones: 300 },
          },
        },
      },
      {
        label: '偷偷拆开第三重铜扣看看', hint: '悟性与神识检定 · 窥见军械去向大秘',
        cost: { month: 1 },
        roll: {
          p: 0.52, attrs: { 悟性: 0.015, 神识: 0.014 },
          success: {
            text: '你竟完好复原了三重机括锁！信中赫然画着西陲古脉界壁裂缝的坐标——原来炉坊这几年赶造的那批重弩，名义上送往雁门，实则要运去西陲，堵住界海缺口！你心头巨震，收获惊人！',
            effects: { expPct: 0.24, lawExp: 36, lawId: 'space', contribution: 340, attrs: { 悟性: 4, 神识: 3 }, flag: { 行城大秘: true } },
          },
          fail: {
            text: '第三重铜扣内藏微型雷符，咔哒一声把密信烧成了灰烬！你脸色惨白回坊领罚，幸而坊主只传下一声冷哼并未取你性命。',
            effects: { hp: -35, contribution: -100, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '让机关鸽送信，自己去引开追兵', hint: '声东击西 · 无伤立功',
        cost: { month: 1 },
        outcome: {
          text: '追兵围住你搜了半天只搜出一块砖头，此时真正的铜筒早已安然落在客卿堂案头！首席客卿与坊里都赞你机变百出。',
          effects: { contribution: 360, reputation: 40, stones: 450, attrs: { 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_07', title: '灵核过载', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "jiguan" && char.sectRank >= 2',
    text: '东岭炉坊最底层的「太初灵炉」是整座炉坊的心脏，炉底直通铜谷地下的地火脉。今夜地火脉忽然翻涌，灵炉意外吸入过量狂暴地火，炉壁瞬间烧得通体透明，压力铜表指针死死顶在红线尽头！\n\n一旦主炉炸毁，整座铜谷矿镇连同镇上三万匠工与凡民都将化作一地铁灰！',
    choices: [
      {
        label: '投寒潭玄冰髓给主炉降温', hint: '消耗寒潭玄冰髓 · 化险为夷记头功',
        cost: { item: 'bihai_xuanbing', month: 1 },
        outcome: {
          text: '玄冰髓化作漫天寒霜裹住通红炉壁，狂暴地火竟被驯服为纯净动力，总炉火力暴增一倍！全镇匠工鸣钟致谢，赐你重宝！',
          effects: { contribution: 540, reputation: 75, karma: 40, lawExp: 40, lawId: 'array', items: ['bagua_xuanjia'], stones: 900 },
        },
      },
      {
        label: '爬上炉顶，把多余灵能引走', hint: '根骨与悟性检定 · 以身救镇',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 根骨: 0.014, 悟性: 0.014 },
          success: {
            text: '炙热灵流烤焦了你的法袍，却被你九指连弹顺畅引入十二条废热铜管！红表回落那一刻，全镇响起经久不息的铁锤敲击致敬声！',
            effects: { expPct: 0.28, contribution: 520, reputation: 80, karma: 45, attrs: { 根骨: 3, 悟性: 3 }, lawExp: 38, lawId: 'array' },
          },
          fail: {
            text: '泄压管爆开一团烈焰灼伤你胸背，好在及时压住了主炉爆炸，保住了满镇性命。',
            effects: { hp: -85, injury: 2, karma: 35, contribution: 340, reputation: 50 },
          },
        },
      },
      {
        label: '切断几层工坊的灵能，保主炉', hint: '断腕求生 · 务实止灾',
        outcome: {
          text: '数座偏炉闷响报废，主炉压力骤降一半！虽损失了些许外围工坊，总炉稳稳熬过了这一夜的地火。',
          effects: { contribution: 340, reputation: 40, attrs: { 道心: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_08', title: '傀儡有心否', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "jiguan" && char.sectRank >= 2',
    text: '你在炉坊废弃的旧工坊角落，遇见一尊早已断了一臂、本该被熔炼回炉的老旧青铜守卫傀儡。它既没有攻击你，也没有回炉报废，而是每逢清晨便咯吱作响地提着半个破铜瓢，一滴一滴浇灌石缝里一株枯黄的小青苔。\n\n查遍铭文才知道，三百年前造它的那位匠师临终前曾随口叮嘱了一句：「替我看好窗台那盆绿。」匠师早化作白骨，这具死铁却守了三百年。',
    choices: [
      {
        label: '用一块玄铁帮它修好', hint: '消耗玄铁 · 器魂觉醒，悟透器道本心',
        cost: { item: 'xuantie', month: 1 },
        outcome: {
          text: '新灵核亮起微光，老傀儡抬起崭新铁臂凝视半晌，忽然向你极缓慢地躬身行了一个三百年前的古礼，随后从胸腔暗格递出旧匠师遗留的绝世器道法则残片！',
          effects: { karma: 45, demon: -18, items: ['faze_canpian'], lawExp: 50, lawId: 'array', attrs: { 道心: 4, 悟性: 4 }, contribution: 420 },
        },
      },
      {
        label: '陪老傀儡坐三天', hint: '不动外物 · 道心与悟性双升',
        cost: { month: 1 },
        outcome: {
          text: '「人铸器，器亦映人。」你恍然明白为何东岭炉坊的炉火三百年没熄过——执念与承诺一旦刻入灵纹，便比血肉更长久。',
          effects: { expPct: 0.24, lawExp: 45, lawId: 'time', attrs: { 道心: 5, 悟性: 3 }, demon: -15, contribution: 340 },
        },
      },
      {
        label: '把青苔移到屋顶晒太阳', hint: '温柔送别 · 业力与寿元微增',
        outcome: {
          text: '见到青苔重新舒展绿意，老傀儡眼眶里的红光渐渐黯淡熄灭，安详地坐化在断墙边。你心头微酸，亦觉通透。',
          effects: { karma: 40, lifespan: 15, demon: -16, attrs: { 道心: 4 }, contribution: 280 },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_09', title: '炉坊车队过境', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '大地隆隆震颤，连茶碗里的水都泛起细密波纹！你走出荒野客栈，只见山道尽头烟尘蔽日——东岭炉坊的运械车队正缓缓穿过山谷，几十辆铁皮大车由炉坊造的铁甲机关牛拖着，一眼望不到头。\n\n车队每到一处歇脚，押车的匠工便向路过修士兜售新式机关弩与修补法器，也会随手丢下几袋灵石，赔偿被车轮压坏的田埂。',
    choices: [
      {
        label: '花 300 灵石买一面玄武墨盾', hint: '消耗 300 灵石 · 买到超值精品法器',
        cost: { stones: 300 },
        outcome: {
          text: '押车的黑脸匠头爽快把一面刚下炉的玄武墨盾递下来，还附赠了一瓶保养灵油，转眼车队又轰隆驶向远方。',
          effects: { items: ['xuanwu_dun'], attrs: { 气运: 1 } },
        },
      },
      {
        label: '站在山坡上看机关牛怎么拉车', hint: '悟性检定 · 领悟阵道与移山之力',
        roll: {
          p: 0.56, attrs: { 悟性: 0.015, 神识: 0.01 },
          success: {
            text: '你竟从机关牛迈步的震颤频率里看穿了「借地脉托重物」的奇阵妙理，修为与阵道感悟大进！',
            effects: { expPct: 0.16, lawExp: 24, lawId: 'array', attrs: { 悟性: 3 } },
          },
          fail: {
            text: '烟尘扑面迷了双眼，只觉这铁疙瘩吵得震耳欲聋，没看出太多门道。',
            effects: { attrs: { 悟性: 1 } },
          },
        },
      },
      {
        label: '去车辙里捡掉落的矿石', hint: '务实拾遗 · 白捡玄铁与赤阳石',
        outcome: {
          text: '车队颠簸着过了一段烂路，几车矿料撒了一地没人回头捡，你美滋滋捡起一块玄铁和一块赤阳炎石装进储物袋。',
          effects: { items: ['xuantie', 'chiyang_shi'], stones: 120 },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_10', title: '铁傀围剿 · 机关与赤霞邪修', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '西陲赤沙坡上血雾翻滚，一队赤霞遗脉劫掠团试图伏击东岭炉坊外出采矿的运输队，却一头撞上了东岭炉坊护航的「玄铁巨神傀」方阵！\n\n赤霞遗脉的噬血邪功对无血无肉的铁疙瘩毫无作用，五尊十丈巨傀迈着整齐铁步，正把一众魔修逼得节节败退、惨叫连连！',
    choices: [
      {
        label: '帮东岭炉坊截断魔修后路', hint: '战斗 · 赤霞遗脉弟子',
        combat: {
          enemy: 'blood_cult',
          win: {
            text: '魔匪腹背受敌瞬间崩溃！运输队匠头大喜，大方分给你一块玄铁、一块缴获的赤霞血晶与厚厚一袋灵石酬谢。',
            effects: { expPct: 0.22, karma: 30, reputation: 45, stones: 620, items: ['xuantie', 'xuesha_jing'] },
          },
          lose: {
            text: '一名魔修拼死反扑划伤你左臂，幸得巨傀一记重炮将其轰退。',
            effects: { hp: -55, stones: 240, karma: 15 },
          },
        },
      },
      {
        label: '趁乱去捡战场上的东西', hint: '火中取栗 · 气运检定',
        roll: {
          p: 0.58, attrs: { 气运: 0.015, 神识: 0.01 },
          success: {
            text: '你眼疾手快摸走赤霞血晶与一只完好的小型灵能弩匣，在双方打扫战场前飘然远去！',
            effects: { items: ['xuesha_jing', 'xuantie'], stones: 380 },
          },
          fail: {
            text: '刚伸手就被一尊战傀当成偷矿贼差点一炮轰飞，狼狈逃窜三里。',
            effects: { hp: -40, attrs: { 气运: 1 } },
          },
        },
      },
      {
        label: '在一旁看傀儡怎么打魔修', hint: '静观战阵 · 阵道与悟性提升',
        outcome: {
          text: '无血之躯克赤血凶戾、联阵炮火压散修——这场不对称的碾压之战让你对高阶斗法有了全新领悟。',
          effects: { expPct: 0.16, lawExp: 24, lawId: 'array', attrs: { 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_11', title: '废弃傀儡残骸', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '大漠流沙之下露出一截长达五丈的玄铁巨臂——那是百年前东岭炉坊奉军令造出、抵御域外魔潮时战损遗弃的一尊元婴级战傀残骸。\n\n消息走漏，已有几伙拾荒散修和炼器师围着巨臂争吵不休，谁都想撬开巨臂掌心里紧握的那颗半亮灵核，却又忌惮残骸内尚未失效的自毁机关。',
    choices: [
      {
        label: '用神识拆掉自毁机关，取灵核', hint: '悟性与神识检定 · 技压群雄得重宝',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.015, 神识: 0.014 },
          success: {
            text: '咔嗒三声轻响，巨臂五指缓缓松开，露出一块稀世西陲磁砂与完整灵宝护甲残件！四周散修看得目瞪口呆，无人敢抢！',
            effects: { items: ['xingchen_sha', 'bagua_xuanjia'], lawExp: 35, lawId: 'array', reputation: 60, attrs: { 悟性: 3 } },
          },
          fail: {
            text: '最后一道铜丝挑偏，残骸轰然自爆腾起百丈黑烟，把你震飞出去灰头土脸。',
            effects: { hp: -70, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '打跑其他人，自己破开巨臂', hint: '战斗 · 孤鸿剑修（领头拾荒强修）',
        combat: {
          enemy: 'sword_rogue',
          win: {
            text: '击退竞争者后你从容剖开战傀臂腔，收获大批极品玄铁与灵石！',
            effects: { stones: 1200, items: ['xuantie', 'xingchen_sha'], expPct: 0.24, reputation: 45 },
          },
          lose: {
            text: '对方人数占优合围伤你，只得放弃残骸退入沙丘疗伤。',
            effects: { hp: -75, attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '通知东岭炉坊来回收，领份谢礼', hint: '结善缘 · 稳赚灵石与声望',
        outcome: {
          text: '三日后东岭炉坊派飞舟收走战傀残臂，领队匠头感激你保全了同门核心机密，奉上重金与一枚聚灵阵符。',
          effects: { stones: 950, items: ['juling_zhenfu'], reputation: 50, karma: 20 },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_c1', title: '九层核室 · 铜门千锁', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "jiguan"',
    once: true,
    text: '东岭炉坊总炉底下最隐秘的第九层地室，一道刻满一千零八十道联动铜锁的巨大圆门已经三百年没向坊里人敞开过。今夜圆门忽然吐出一行赤金刻字——唤的正是你的名字。\n\n白须老大匠颤声扶住石栏：「三百年了……开坊祖师当年留下的『九层核室大考』终于重新亮灯！过得去，你便是东岭炉坊新一代天工执枢；过不去，便永远留在铁墙外。」',
    choices: [
      {
        label: '凭手艺一道道拨开铜锁', hint: '悟性与神识检定 · 巧开铜门入二关',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.015, 神识: 0.012 },
          success: {
            text: '千锁齐鸣如编钟奏响！厚重铜门缓缓向两侧滑开，你掌心隐隐印上一道天工灵纹，步入轰鸣回荡的核心巨厅！',
            effects: { expPct: 0.2, lawExp: 28, lawId: 'array', attrs: { 悟性: 3, 神识: 2 }, flag: { 千锁巧开: true } },
            goto: 'wsa_jg_c2',
          },
          fail: {
            text: '解至第九百锁时一处暗针弹伤指腹，虽略失优雅，你仍凭死磕劲头硬把最后一排铜环拧开了！',
            effects: { hp: -45, attrs: { 悟性: 2, 道心: 2 } },
            goto: 'wsa_jg_c2',
          },
        },
      },
      {
        label: '往锁孔里灌西陲磁砂，找出关键锁', hint: '消耗西陲磁砂 · 稳步入核室',
        cost: { item: 'xingchen_sha', month: 1 },
        outcome: {
          text: '银辉流过千锁，所有死锁尽暗、唯有七处关键主锁大亮！你七指连点，巨门无声敞开，老大匠看得叹为观止！',
          effects: { expPct: 0.22, lawExp: 32, lawId: 'array', attrs: { 悟性: 3, 神识: 2 }, flag: { 千锁巧开: true } },
          goto: 'wsa_jg_c2',
        },
      },
      {
        label: '自觉本事不够，退下', hint: '稳健辞考 · 错失此次传承',
        outcome: {
          text: '铜门上的赤金刻字缓缓熄灭。老大匠轻叹：「天工难求，留待有缘。」',
          effects: { contribution: 140, attrs: { 悟性: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_c2', title: '九层核室 · 巨傀试器', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `核室穹顶高悬着一轮模拟日月运转的青铜浑天仪，仪下矗立着一尊高达十丈的镇坊「机关巨神傀」！\n\n${s.flags['千锁巧开'] ? '你掌心天工灵纹亮起，巨神傀胸膛的火炮口徐徐收拢，仅以纯正战傀之威向你试招。' : '巨神傀浑身齿轮怒鸣，十丈铁拳裹挟雷光轰然砸落！'}\n\n冰冷浑厚的留音在穹顶回荡：「造物者，必先能制伏自己所造之物！」`,
    choices: [
      {
        label: '正面和巨神傀硬打', hint: '巅峰傀战 · 机关巨神傀',
        cost: { month: 1 },
        combat: {
          enemy: 'iron_titan',
          win: {
            text: '你在漫天蒸汽与电弧里凌空踏上巨傀肩头，一击震开胸膛中枢闸门！十丈巨神轰然单膝跪地，恭迎新任天工执枢步入祖师留座！',
            effects: { expPct: 0.28, lawExp: 45, lawId: 'array', attrs: { 根骨: 3, 悟性: 3 }, flag: { 核室伏傀: true } },
            goto: 'wsa_jg_c3',
          },
          lose: {
            text: '巨傀铁掌震碎你的护身灵光，你咳血倒退却顺势卡死了它脚踝主齿轮令其僵立当场。穹顶留音赞了一声「可堪大用」，放你过关。',
            effects: { hp: -80, attrs: { 悟性: 3, 道心: 2 }, lawExp: 22, lawId: 'array' },
            goto: 'wsa_jg_c3',
          },
        },
      },
      {
        label: '绕到浑天仪下改符纹，让它停下', hint: '悟性与神识检定 · 以技御巨傀',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.015, 神识: 0.014 },
          success: {
            text: '三息之间，你连改十二道灵纹脉络！十丈巨神傀铁拳停在你发梢前寸许，随即收拳垂首，化作你掌中听令重器！',
            effects: { expPct: 0.26, lawExp: 50, lawId: 'array', attrs: { 悟性: 5, 神识: 3 }, flag: { 核室伏傀: true } },
            goto: 'wsa_jg_c3',
          },
          fail: {
            text: '改刻符纹时触发雷禁反噬，虽终究令巨神停转，自己也被雷火劈得衣衫焦黑、灵力枯竭。',
            effects: { hp: -55, mp: -50, lawExp: 24, lawId: 'array' },
            goto: 'wsa_jg_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_jg_c3', title: '九层核室 · 天工承脉', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `核室最里端的祖师铜座空无一人，案上却静静放着一枚旋转不息的「虚空齿轮核心」，以及开坊祖师三百年前亲刻的一行小字：「凡人血肉终朽，唯有巧思与大阵可撼仙劫古关。若有一日我未能归来，便由后来者替我守着这炉火，走完最后一步。」\n\n${s.flags['核室伏傀'] ? '铜谷十二座炉子同时腾起火光，总炉发出低沉轰鸣，仿佛一头沉睡三百年的钢铁巨兽终于认出了新的主人！' : '虚空齿轮缓缓停在你掌心上方，散发着浩瀚的空间与阵法气息。'}`,
    choices: [
      {
        label: '接掌齿轮核心，专修阵道', hint: '阵道法则大成 · 得重甲与称号',
        cost: { month: 2 },
        outcome: {
          text: '万千机括图纸化作流光涌入识海！走出第九层时，老大匠率全坊三千匠工敲响玄铁锤礼，尊你为东岭炉坊「天工执枢」！',
          effects: { expPct: 0.36, lawExp: 90, lawId: 'array', attrs: { 悟性: 6, 根骨: 3 }, contribution: 680, reputation: 95, items: ['bagua_xuanjia', 'xuantie'], title: '天工执枢', flag: { 机关执枢: true } },
        },
      },
      {
        label: '琢磨齿轮折叠空间的原理，专修空间', hint: '空间法则大成 · 得虚空晶与须弥戒',
        cost: { month: 2 },
        outcome: {
          text: '原来总炉之下本就藏着空间折跃仙阵！你顿悟虚空至理，此后咫尺天涯、炼器藏界皆成等闲。',
          effects: { expPct: 0.34, lawExp: 88, lawId: 'space', attrs: { 悟性: 5, 神识: 4 }, contribution: 620, reputation: 90, items: ['xukong_jing', 'qiankun_jie'], title: '天工执枢', flag: { 机关执枢: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 十、血魔宗（xuemo · 14 节点）
   * 风味：没有门规（活下来的就是弟子）、北荒血池、长老派系暗杀、劫掠正道灵矿、血幡祭炼、修罗血海三段链
   * ======================================================================== */
  {
    id: 'wsa_xm_01', title: '血池生死试', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "xuemo"',
    text: '白驼血池滚烫腥甜，暗红泡沫里沉浮着不知哪代失败者的白骨。今夜是外门每季一次的「血池淬骨」——二十名新弟子跳进同一口药血潭，必须在沸腾煞气里泡满三昼夜。\n\n第二天子夜，离你三步远的一名疤脸师兄浑身发抖、眼眶赤红，手掌已悄悄摸向池底一块尖锐断骨——宗门明言：熬不住三天，杀一个同池之人吸其精气，也能算过关。',
    choices: [
      {
        label: '先下手，把他按进血潭', hint: '狠辣魔道本色 · 战斗（劫道散修同阶新徒）',
        cost: { month: 1 },
        combat: {
          enemy: 'bandit',
          win: {
            text: '暗红水花四溅，你踩着对方冰冷的尸身站直脊背，将翻涌赤血凶戾尽数纳入丹田！池畔监试执事露出满意的森白牙齿：「很好，够狠。」',
            effects: { expPct: 0.24, contribution: 200, attrs: { 根骨: 3 }, karma: -25, demon: 6, stones: 180 },
          },
          lose: {
            text: '对方拼死在你肋下捅出一道深口子，你咬碎牙关反咬断他手腕才逼退他，浑身浴血爬出池边。',
            effects: { hp: -50, attrs: { 根骨: 2 }, demon: 5, contribution: 90 },
          },
        },
      },
      {
        label: '喝他「滚远点」，自己硬扛三天', hint: '根骨与道心检定 · 霸气淬骨而不滥杀',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 根骨: 0.014, 道心: 0.01 },
          success: {
            text: '疤脸师兄被你眼里的冷意镇住，终究没敢扑上来。你咬破舌尖硬生生熬完三日，破水而出时周身皮肤泛起暗金血光，筋骨蜕变！',
            effects: { expPct: 0.2, attrs: { 根骨: 4, 道心: 2 }, contribution: 180, demon: 3, lawExp: 18, lawId: 'blood' },
          },
          fail: {
            text: '第三夜煞气攻心，你险些晕死在池底，被执事像拖死狗一样拽上岸丢进乱石堆。',
            effects: { hp: -45, demon: 6, attrs: { 根骨: 2 }, contribution: 75 },
          },
        },
      },
      {
        label: '提议两人背靠背，一起撑过去', hint: '魔宗罕见合纵 · 魅力与气运检定',
        roll: {
          p: 0.55, attrs: { 魅力: 0.012, 气运: 0.012 },
          success: {
            text: '疤脸汉子愣了一息，森然一笑把断骨扔回泥底。你们联手打退了两波偷袭者，双双活着走出血池，在冷酷魔宗里多了一个暂且能交后背的狠角色。',
            effects: { expPct: 0.18, contribution: 190, attrs: { 根骨: 2, 魅力: 2 }, stones: 220 },
          },
          fail: {
            text: '天亮前他还是趁你换气偷袭了一掌！好在你早留了一手护心灵力，反手打断他两根肋骨才脱身。',
            effects: { hp: -35, attrs: { 悟性: 2 }, demon: 4, contribution: 100 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_02', title: '长老派系暗杀', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "xuemo"',
    text: '赤霞遗脉没有师徒温情，只有白骨堂与血幡堂两派长老永无止境的火并。半夜你刚练完功，房门缝里悄悄塞进两封截然相反的血漆密令——\n\n白骨堂主许诺三百灵石与一颗破障丹，要你明夜下毒暗杀血幡堂的得意门生；而血幡堂主竟也递来密信，命你提着白骨堂巡夜执事的人头去换内门席位！',
    choices: [
      {
        label: '接血幡堂的令，去杀白骨堂执事', hint: '狠辣站队 · 战斗（断魂刀客）',
        cost: { month: 1 },
        combat: {
          enemy: 'blade_rogue',
          win: {
            text: '血雾散去，你提着沾血铁牌踏入血幡堂大殿。血幡堂主哈哈大笑拍着你肩头：「这才是本座要的刀！」重赏如雨落下。',
            effects: { expPct: 0.22, contribution: 340, stones: 520, karma: -35, demon: 8, items: ['xuesha_jing'] },
          },
          lose: {
            text: '白骨堂执事早有防备，你反中暗算逃回乱坟坡，两头落空还招了死仇。',
            effects: { hp: -60, injury: 1, contribution: -50, demon: 6 },
          },
        },
      },
      {
        label: '两边定金都收，再把密信交给老祖', hint: '悟性与气运检定 · 借老祖之手渔翁得利',
        cost: { month: 1 },
        roll: {
          p: 0.54, attrs: { 悟性: 0.015, 气运: 0.012 },
          success: {
            text: '次日拂晓，赤血老魔怒极出手把两个阳奉阴违的长老各抽碎半边魔躯，却对机敏告密、且滴血未沾的你大加赞赏！',
            effects: { contribution: 360, stones: 680, relation: { 赤血老魔: 20 }, attrs: { 悟性: 3 }, items: ['pozhang_dan'] },
          },
          fail: {
            text: '送信途中被白骨堂暗哨拦截，你只得烧毁密信硬杀出一条血路，险险保住性命。',
            effects: { hp: -50, contribution: 80, demon: 5 },
          },
        },
      },
      {
        label: '烧掉密信，申请去前线避风头', hint: '远离漩涡 · 稳健求生',
        outcome: {
          text: '三天后白骨堂与血幡堂火并死了十七名精锐，而你早已在白驼外围稳稳捞了一笔战利品。魔宗里活得最久的，往往是不替人当枪的聪明人。',
          effects: { stones: 340, expPct: 0.16, attrs: { 道心: 2, 悟性: 2 }, contribution: 140 },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_03', title: '劫掠正道灵矿', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "xuemo"',
    text: '赤雾弥漫西陲边境，赤霞遗脉三支魔骑突袭观星台管辖的黑石灵矿！正道守矿阵法已被血雷轰开缺口，矿道里堆满闪闪发光的中品灵石与玄铁原矿。\n\n然而山岭后方已升起三道求援青虹——玄衡与观星台的援军至多两刻钟便会合围！而矿洞角落还缩着二十名吓破胆的凡人矿工。',
    choices: [
      {
        label: '只拿灵石玄铁，不管矿工，赶紧撤', hint: '干脆利落 · 高收益且不造无谓屠戮',
        outcome: {
          text: '「灵石能换修为，杀几个凡人矿工既招业火又耽误撤退！」你装满储物袋率先冲出矿口，身后青虹刚至，你已扬长而去！',
          effects: { stones: 780, items: ['xuantie'], contribution: 280, expPct: 0.16, karma: -10 },
        },
      },
      {
        label: '留下断后，拦住正道先锋', hint: '恶战 · 孤鸿剑修（正道先锋）',
        cost: { month: 1 },
        combat: {
          enemy: 'sword_rogue',
          win: {
            text: '血浪劈碎正道剑光，你独力拖住援军先锋令魔宗满载而归！战后论功行赏，你分得三成矿脉红利与赤霞遗脉重赏！',
            effects: { stones: 1050, contribution: 420, reputation: 50, expPct: 0.24, karma: -25, demon: 6, items: ['xuesha_jing'] },
          },
          lose: {
            text: '正道剑意极烈，一剑洞穿你的肩胛。你借血遁秘法狼狈逃回白驼，好在主力已顺利搬空矿脉。',
            effects: { hp: -70, injury: 1, stones: 350, contribution: 200 },
          },
        },
      },
      {
        label: '杀光守矿残兵，血祭矿脉', hint: '极度血腥 · 血海法则暴涨，业力骤降',
        outcome: {
          text: '整座黑石矿化作修罗场，滚烫杀气灌满你的肺腑！正道从此将你的名字列上了西陲必杀黑榜，白驼众魔却对你敬畏有加。',
          effects: { expPct: 0.28, lawExp: 34, lawId: 'blood', stones: 820, contribution: 360, karma: -60, demon: 15, reputation: 35 },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_04', title: '血幡祭炼', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "xuemo"',
    text: '赤霞遗脉弟子人人须祭炼一面本命「赤血凶戾幡」。幡布已以百年血蚕丝织就，唯差最后一步「开锋血祭」——执事长老笑吟吟指着地牢铁笼，里面关着十名刚抓来的正道俘虏，而旁边石案上则摆着三枚从凶兽腹中剖出的狂暴赤霞血晶。\n\n「拿活人神魂祭幡，威力最快最毒；拿凶兽魔核祭幡，反噬极烈十有八九炸幡。你自己挑。」',
    choices: [
      {
        label: '不用活人，用魔核和自己的血炼', hint: '根骨与道心检定 · 魔道亦有底线',
        cost: { hp: 45, month: 1 },
        roll: {
          p: 0.56, attrs: { 根骨: 0.014, 道心: 0.012 },
          success: {
            text: '你怒吼着以肉身硬扛魔核反震，七窍溢血却生生将三颗兽核压进幡骨！血幡展动时竟无半分冤鬼哀嚎，唯余纯粹霸道的太古兽血杀意！',
            effects: { expPct: 0.24, lawExp: 36, lawId: 'blood', items: ['wanhun_fan'], attrs: { 根骨: 3, 道心: 3 }, contribution: 340, demon: -5 },
          },
          fail: {
            text: '兽核暴走炸碎半截幡杆，震伤你的脏腑。执事长老嗤笑一声：「在赤霞遗脉讲仁慈，迟早死在心软上。」',
            effects: { hp: -65, contribution: 120, lawExp: 18, lawId: 'blood' },
          },
        },
      },
      {
        label: '用战俘祭幡', hint: '极恶祭器 · 修为与法则暴涨，业力大损',
        cost: { month: 1 },
        outcome: {
          text: '惨叫声在祭坛回荡半宿，漆黑血幡终于染作妖异猩红，挥动间鬼哭神嚎、煞气滔天！你力量骤增，可每逢午夜耳畔总似有铁链拖地之声。',
          effects: { expPct: 0.3, lawExp: 44, lawId: 'blood', items: ['wanhun_fan'], contribution: 380, karma: -55, demon: 18 },
        },
      },
      {
        label: '每人只取一滴血，再花钱买妖兽血补', hint: '消耗 450 灵石 · 折中炼幡',
        cost: { stones: 450, month: 1 },
        outcome: {
          text: '你既没违背魔宗规矩，也没造下灭绝人性的血孽。成幡威能虽稍逊一筹，却灵动顺手、毫无反噬心魔之忧。',
          effects: { expPct: 0.18, lawExp: 26, lawId: 'blood', contribution: 260, attrs: { 悟性: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_05', title: '吞并小宗', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "xuemo"',
    text: '西陲边缘有个百余人的小家族宗门「苍松派」，守着一口清冽的中品灵泉。赤霞遗脉大军压境，苍松派老掌门颤巍巍跪在山门青石上，双手高举护山阵牌求饶：「魔宗大人开恩！灵泉、灵石我们双手奉上，只求饶过门下老幼一条生路！」\n\n随行的十余名赤霞遗脉狂徒舔着嘴唇，等你下令屠门抢宝。',
    choices: [
      {
        label: '收编苍松派，让他们年年上供', hint: '霸道务实 · 长远利益最大化',
        outcome: {
          text: '「死人挖不出灵石，活着的奴才才值钱。」你一脚踢开急着砍人的魔徒，命苍松老掌门立下血誓归降。此后该地年年上贡，宗门大赞你御下有术！',
          effects: { stones: 650, contribution: 320, reputation: 30, attrs: { 魅力: 2, 悟性: 2 }, karma: -10 },
        },
      },
      {
        label: '只拿走宝物，放他们逃走', hint: '魔中有仁 · 业力回升而略惹魔徒不满',
        outcome: {
          text: '老掌门涕泪横流带着弟子连夜南逃。虽有两名魔徒暗骂你妇人之仁，却被你一个冰冷眼神逼得闭了嘴。',
          effects: { stones: 420, items: ['juling_dan'], karma: 25, demon: -10, contribution: 200, attrs: { 道心: 3 } },
        },
      },
      {
        label: '任手下屠门抢光', hint: '穷凶极恶 · 掠夺海量灵石与杀气',
        outcome: {
          text: '冲天火光映红西陲夜空，方圆五百里小宗闻风颤栗，纷纷主动献上灵石求庇护。你荷包暴涨，脚下白骨亦多了一层。',
          effects: { stones: 1100, contribution: 360, karma: -50, demon: 15, expPct: 0.2, lawExp: 22, lawId: 'blood' },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_06', title: '赤血凶戾反噬镇心', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "xuemo" && char.sectRank >= 1',
    text: '赤霞遗脉功法进境冠绝五域，代价却是日夜如影随形的「血疯」。今夜你于赤岩洞府冲击小阶，经脉中积攒的滚烫赤血凶戾骤然冲进识海——眼前石壁尽化血肉，耳边全是狂笑与尖叫，仿佛有一股暴虐欲念逼你提刀冲出去屠尽眼前一切活物！',
    choices: [
      {
        label: '锁上石门，在识海里和心魔斗', hint: '生死镇心 · 心魔',
        cost: { month: 1 },
        combat: {
          enemy: 'heart_demon',
          win: {
            text: '你在识海血浪里硬生生掰断心魔脖颈！「煞气是我养的狗，岂容狗咬主人？」醒来时双目猩红尽褪，魔功反倒大进一重！',
            effects: { expPct: 0.26, demon: -24, lawExp: 34, lawId: 'blood', attrs: { 道心: 4, 根骨: 2 }, contribution: 240 },
          },
          lose: {
            text: '赤血凶戾冲垮识海堤防，你失控轰塌半座洞府才精疲力竭昏死过去，醒来浑身是伤、心魔更重。',
            effects: { hp: -75, demon: 12, attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '吃一枚清心丹，躺上寒玉床降温', hint: '消耗清心丹 · 稳妥化劫',
        cost: { item: 'qingxin_dan', month: 1 },
        outcome: {
          text: '冰凉药意顺着喉咙滑入丹田，沸腾血海顿时风平浪静。你将失控的煞气重新收束入骨，境界稳固如铁！',
          effects: { expPct: 0.2, demon: -25, attrs: { 道心: 3 }, contribution: 180 },
        },
      },
      {
        label: '冲出去找妖兽打一场，泄掉杀气', hint: '以战泄煞 · 耗气血换修为与战意',
        cost: { hp: 55, month: 1 },
        outcome: {
          text: '你赤手空拳在赤岩荒原撕碎了一整群嗜血妖蝠，浑身浴血大笑归洞，满腔憋闷杀气泄得干干净净！',
          effects: { expPct: 0.22, demon: -14, lawExp: 26, lawId: 'blood', attrs: { 根骨: 3 }, items: ['yaoshou_neidan'] },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_07', title: '叛徒剥皮令', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "xuemo" && char.sectRank >= 2',
    text: '赤霞遗脉悬下最高级别「剥皮令」：一名负责看管暗库的结丹内门弟子韩墨，竟盗走半卷《血海真经》与白驼防务图，正逃往观星台地界准备叛魔投正！\n\n你一路血遁疾追三千里，终于在界河渡口堵住了这名神色仓皇的叛徒。韩墨拔剑苦笑：「{name}，你真以为正道赢了我们能活，或者赤霞遗脉赢了老祖会放过我们这些耗材？让我走，防务图归你，经卷咱俩分！」',
    choices: [
      {
        label: '不废话，杀了他拿回东西', hint: '硬仗 · 赤霞遗脉弟子（叛逃精锐）',
        cost: { month: 1 },
        combat: {
          enemy: 'blood_cult',
          win: {
            text: '界河岸边血花飞溅！你提着叛徒首级与完好真经回山复命，赤血老魔大悦，亲赐血海秘宝与海量贡献！',
            effects: { expPct: 0.26, contribution: 500, reputation: 65, stones: 900, relation: { 赤血老魔: 20 }, items: ['xuesha_jing', 'jiejin_dan'] },
          },
          lose: {
            text: '韩墨拼死自爆法宝炸伤你的胸膛，跳入界河顺流遁走，只留下半张染血防务图。',
            effects: { hp: -75, injury: 1, contribution: 180 },
          },
        },
      },
      {
        label: '拿回东西，故意放他跳河逃走', hint: '留一线余地 · 复命同时暗结后路',
        outcome: {
          text: '你一剑削断他一条手臂夺走全部宗门机密，冷声道：「滚出五域别让我再看见你。」回去只报其坠河尸骨无存，既拿了重赏，又留了份隐秘人情。',
          effects: { contribution: 380, stones: 600, karma: 15, attrs: { 悟性: 3, 道心: 2 }, flag: { 放生韩墨: true } },
        },
      },
      {
        label: '先套出他的心得，再杀他领赏', hint: '极度狡诈 · 悟性与血海法则大涨',
        cost: { month: 1 },
        outcome: {
          text: '你假意答应分赃套出韩墨的秘法感悟，随即反手一刀毙命、拿其首级领赏！魔宗里谁讲信义谁死得快。',
          effects: { expPct: 0.28, lawExp: 38, lawId: 'blood', contribution: 460, stones: 800, karma: -35, demon: 10 },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_08', title: '赤血老魔召见', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "xuemo" && char.sectRank >= 2',
    text: '白驼血池之巅终年笼罩在暗红雷云之下。今日血池深处传来一声苍老却震人心魄的召唤——千年魔擘「赤血老魔」竟破例独召你踏上白骨王座台阶！\n\n老祖披着血色大氅，指尖轻敲骨座扶手，笑声低沉如雷：「{name}，你在宗里杀出了一片天。本座只问一句——若有一日正道联军攻破白驼，你是随本座把天捅个窟窿，还是趁乱踩着本座尸骨另立新宗？」',
    choices: [
      {
        label: '「老祖压不住天，我就踩着您上去。」', hint: '极合魔祖胃口 · 暴涨好感与天阶秘典感悟',
        cost: { month: 1 },
        outcome: {
          text: '死寂一息之后，赤血老魔竟放声狂笑，震得血池掀起十丈红浪！「好！好一个不甘人下的魔崽子！本座最恨磕头拍马的废物！」他随手弹出一道血光打入你识海，竟是《修罗战天录》核心精义！',
          effects: { expPct: 0.3, lawExp: 55, lawId: 'blood', relation: { 赤血老魔: 35 }, contribution: 560, reputation: 85, items: ['yujian_xuesha'], attrs: { 根骨: 4, 道心: 3 } },
        },
      },
      {
        label: '「先陪老祖杀穿中州再说！」', hint: '并肩狂战 · 得血海重宝与大赏',
        cost: { month: 1 },
        outcome: {
          text: '老祖眼中战意炽烈，挥袖赐你一枚太古古蛟血晶与千枚上品灵石：「痛快！中州那帮老古董，早该见见西陲的血了！」',
          effects: { expPct: 0.28, lawExp: 45, lawId: 'blood', relation: { 赤血老魔: 28 }, contribution: 540, stones: 1500, items: ['longxue_jing'] },
        },
      },
      {
        label: '请老祖赐教一招，用拳头回答', hint: '压境试手 · 血海长老（老祖化身）',
        combat: {
          enemy: 'blood_elder',
          win: {
            text: '你竟硬生生劈散老祖三成灵力所化血影！赤血老魔抚掌长叹：「白驼后继有人！」亲手替你打通两道隐脉！',
            effects: { expPct: 0.34, lawExp: 60, lawId: 'blood', attrs: { 根骨: 5 }, relation: { 赤血老魔: 40 }, contribution: 600, reputation: 90 },
          },
          lose: {
            text: '老祖化身一指震飞你十丈，却并未责罚，反而丢来一瓶九转大还丹：「筋骨还差三分，回去再杀十年！」',
            effects: { hp: -85, items: ['dahuan_dan'], relation: { 赤血老魔: 18 }, lawExp: 25, lawId: 'blood' },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_09', title: '西陲血雾 · 魔修拦路', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '西陲赤土荒道暮色如血。三名身穿暗红骨甲的赤霞遗脉巡山狩猎者斜倚在枯骨路碑下，手中宽刀滴着不知是妖兽还是修士的鲜血。\n\n见你独行经过，为首魔修舔了舔猩红牙齿笑道：「这地界叫赤霞遗脉的菜园子。两条路——留下灵石买条命，或者留下你一身精血给爷爷们补补！」',
    choices: [
      {
        label: '二话不说，拔刀就砍', hint: '战斗 · 断魂刀客（赤霞邪修狩猎者）',
        combat: { displayName: '赤霞巡山魔修', desc: '赤霞遗脉放在西陲荒道上的巡山狩猎者，骨甲暗红，刀上带血。',
          enemy: 'blade_rogue',
          win: {
            text: '你斩翻魔修首领，其余两人见踢到铁板惨叫逃遁！你搜刮战利品，竟摸出一颗罕见赤霞血晶与一袋赃款！',
            effects: { expPct: 0.2, stones: 460, items: ['xuesha_jing'], karma: 25, reputation: 35 },
          },
          lose: {
            text: '三名魔修结血阵围攻伤你肩背，你强燃一张遁符拼死逃出赤土荒道。',
            effects: { hp: -55, stones: -120, attrs: { 根骨: 1 } },
          },
        },
      },
      {
        label: '扔一袋灵石买路', hint: '消耗 250 灵石 · 破财消灾',
        cost: { stones: 250 },
        outcome: {
          text: '魔修掂了掂灵石袋大笑放行：「算你懂西陲的规矩！」你头也不回加快脚程离开险地。',
          effects: { attrs: { 悟性: 1 } },
        },
      },
      {
        label: '亮出旧玉牌，冒充赤霞遗脉的人', hint: '魅力与道心检定 · 狐假虎威',
        roll: {
          p: 0.54, attrs: { 魅力: 0.014, 道心: 0.012 },
          success: {
            text: '你煞有介事扔出一枚暗红旧玉牌冷喝：「耽误了血池大事，拿你们三条命填？」三个蠢货吓得脸色发白连忙躬身让道，还孝敬了你一瓶疗伤丹和一瓶回灵丹！',
            effects: { items: ['liaoshang_dan', 'huiling_dan'], stones: 180, attrs: { 魅力: 2 } },
          },
          fail: {
            text: '魔修一眼看出你在胡扯，骂骂咧咧挥刀追杀你三里地，跑得你气喘吁吁。',
            effects: { hp: -35, attrs: { 气运: 1 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_10', title: '正魔血战 · 断龙峡', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '断龙峡上空风云变色！玄衡宗的白虹剑阵、观星台的星斗困阵，正与赤霞遗脉漫天翻涌的九幽血雾撞得天崩地裂！\n\n峡谷两壁尸骨枕藉，断剑与破损血幡散落满地。一场牵动五域格局的百人正魔遭遇战正在你脚下惨烈展开！',
    choices: [
      {
        label: '帮正道一方，去破血雾阵眼', hint: '硬仗 · 赤霞遗脉弟子',
        combat: {
          enemy: 'blood_cult',
          win: {
            text: '你一击击穿血雾阵眼，正道剑虹趁势长驱直入！战后玄衡与观星台联军首领重赏你灵石、灵丹与正道赫赫声望！',
            effects: { expPct: 0.25, karma: 50, reputation: 70, stones: 750, items: ['jianyi_dan'] },
          },
          lose: {
            text: '赤血凶戾狂潮反扑震伤你肺腑，幸得正道援军掩护撤回山崖。',
            effects: { hp: -70, karma: 25, reputation: 30 },
          },
        },
      },
      {
        label: '帮赤霞遗脉，偷袭正道后营', hint: '倒向魔道 · 战斗（正道结丹长老）',
        combat: {
          enemy: 'jindan_elder',
          win: {
            text: '正道后营大乱溃退！赤霞遗脉统领大喜过望，分你大批缴获灵石与血道重宝，唯你从此上了正道通缉名录！',
            effects: { expPct: 0.28, stones: 1100, items: ['xuesha_jing', 'wanhun_fan'], karma: -55, demon: 12, reputation: 40 },
          },
          lose: {
            text: '正道长老剑威凛凛将你重创击退，你狼狈逃入荒野疗伤。',
            effects: { hp: -80, karma: -20, demon: 6 },
          },
        },
      },
      {
        label: '躲在崖缝里，事后捡东西', hint: '渔翁得利 · 气运与神识检定',
        roll: {
          p: 0.58, attrs: { 气运: 0.014, 神识: 0.012 },
          success: {
            text: '硝烟散尽后你悄然滑落峡谷，从乱石堆里摸出一袋上品灵石、一瓶大还丹与残存剑意符！',
            effects: { stones: 680, items: ['dahuan_dan', 'jianqi_fu'], attrs: { 气运: 2 } },
          },
          fail: {
            text: '被一道流弹般的血雷余波扫中，灰头土脸逃离断龙峡，只捡到些碎灵石。',
            effects: { hp: -45, stones: 180 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_11', title: '魔宗弃徒的密信', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '荒漠枯井旁躺着一名咽气前的赤霞遗脉暗探，他浑身插满同门的追魂毒针，枯瘦手指死死攥着半块染血羊皮图。\n\n临终前他盯着你惨笑：「老子替赤霞遗脉卖命八十年，就因为探到一座上古血矿，反被长老杀人灭口……拿去吧，不管是卖给通远商会还是自己去掘，别便宜那帮畜生！」',
    choices: [
      {
        label: '照着图去挖血矿', hint: '硬仗 · 血海长老（闻讯赶来的守矿魔修）',
        cost: { month: 1 },
        combat: {
          enemy: 'blood_elder',
          win: {
            text: '你抢先斩杀闻讯赶来的赤霞遗脉长老，掘空整座隐秘矿脉核心！古蛟血晶、赤霞血晶与如山灵石尽入你手！',
            effects: { expPct: 0.3, stones: 2200, items: ['longxue_jing', 'xuesha_jing'], lawExp: 38, lawId: 'blood', reputation: 65 },
          },
          lose: {
            text: '血海长老威势滔天，你被轰出暗窟吐血不止，好在顺手抓了一把矿壁灵晶没空手而归。',
            effects: { hp: -85, stones: 600, attrs: { 根骨: 2 } },
          },
        },
      },
      {
        label: '把坐标卖给正道盟和通远商会', hint: '智者生财 · 零风险暴富',
        outcome: {
          text: '两家闻讯疯狂加价，你稳稳落袋一千八百灵石抽身离去。半月后正魔在西陲为了那座矿打得头破血流，与你毫无干系。',
          effects: { stones: 1800, attrs: { 悟性: 3, 气运: 2 } },
        },
      },
      {
        label: '埋了暗探，把图烧掉', hint: '止戈积德 · 心魔大减',
        outcome: {
          text: '黄沙掩骨，羊皮化灰。你在埋骨石下意外摸到他生前藏着的一枚护身符与养神丹，似是他最后的谢礼。',
          effects: { karma: 45, demon: -20, items: ['huxin_fu', 'yangshen_dan'], attrs: { 道心: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_c1', title: '修罗血海试 · 骨阶饮煞', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "xuemo"',
    once: true,
    text: '北荒血池每隔百年彻底干涸一次，露出池底深达千丈的白骨旋梯——直通太古修罗魔主遗留的「修罗血海试炼场」。\n\n血煞老祖负手立于断崖俯瞰众弟子：「百年前下去十二个，爬上来两个，其中一个成了今天的大长老。想在魔道登顶，便踏上骨阶——活下来，血海认你作主！」',
    choices: [
      {
        label: '划破手腕放血，直接走下去', hint: '根骨与道心检定 · 霸烈启试入二关',
        cost: { hp: 40, month: 1 },
        roll: {
          p: 0.58, attrs: { 根骨: 0.014, 道心: 0.012 },
          success: {
            text: '狂暴修罗煞气化作赤红披风卷在你身周！千丈骨阶竟未曾压弯你的脊梁半寸，你周身战意如火直抵血海祭台！',
            effects: { expPct: 0.22, lawExp: 30, lawId: 'blood', attrs: { 根骨: 4 }, demon: 6, flag: { 骨阶战意: true } },
            goto: 'wsa_xm_c2',
          },
          fail: {
            text: '修罗煞气如万千钢针刺穿经脉，你连咳三口黑血几乎跌落深渊，全凭一股疯劲硬生生爬上了祭台。',
            effects: { hp: -65, demon: 10, attrs: { 根骨: 2 }, lawExp: 18, lawId: 'blood' },
            goto: 'wsa_xm_c2',
          },
        },
      },
      {
        label: '先吞一块赤霞血晶护体，再下去', hint: '消耗赤霞血晶 · 稳健入二关',
        cost: { item: 'xuesha_jing', month: 1 },
        outcome: {
          text: '以煞制煞！魔核精粹与血渊威压完美抵消，你气定神闲跨过白骨长阶，连血煞老祖都挑眉赞了一声「够稳」。',
          effects: { expPct: 0.24, lawExp: 34, lawId: 'blood', attrs: { 根骨: 3, 悟性: 2 }, flag: { 骨阶战意: true } },
          goto: 'wsa_xm_c2',
        },
      },
      {
        label: '觉得太危险，留在池边不下', hint: '惜命止步 · 错失此次传承',
        outcome: {
          text: '活着才是魔宗第一条铁律。你没下去送命，反而在池畔趁乱捡了几件死去同门留下的灵石法器。',
          effects: { stones: 450, contribution: 120 },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_c2', title: '修罗血海试 · 血影斩己', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `血渊尽头是一片无边无际的暗红镜海，海面缓缓升起一尊三丈血魔虚影——那是血海收集你生平所有杀戮与暴虐凝成的「血渊魔主」化身！\n\n${s.flags['骨阶战意'] ? '你周身沸腾的修罗战意竟与血海隐隐共振，魔主化身眼里闪过一丝兴奋。' : '魔主化身狂笑着掀翻百丈血浪，势要将你吞噬化作血海新养料！'}\n\n「要么吞了我执掌血海，要么被我吞了永沉池底！」`,
    choices: [
      {
        label: '迎着血浪正面砍过去', hint: '生死狂战 · 血海长老（血渊化身）',
        cost: { month: 1 },
        combat: {
          enemy: 'blood_elder',
          win: {
            text: '刀光劈断血浪，你生生将魔主化身撕作漫天精纯血雾尽数吞入丹田！无边血海轰然分流，一座猩红修罗王座自海底缓缓升起！',
            effects: { expPct: 0.3, lawExp: 48, lawId: 'blood', attrs: { 根骨: 4, 道心: 3 }, demon: -10, flag: { 血海斩魔: true } },
            goto: 'wsa_xm_c3',
          },
          lose: {
            text: '你浑身筋骨寸断跌落血水，却在濒死刹那反咬住魔影咽喉硬生生扯下它半团本源！魔影惨嚎散去，承认了你这股宁死不屈的疯劲。',
            effects: { hp: -85, demon: 8, attrs: { 根骨: 3 }, lawExp: 26, lawId: 'blood' },
            goto: 'wsa_xm_c3',
          },
        },
      },
      {
        label: '保持清醒，把魔影煞气吞下炼化', hint: '道心与根骨检定 · 以心驭血',
        cost: { month: 1 },
        roll: {
          p: 0.54, attrs: { 道心: 0.014, 根骨: 0.014 },
          success: {
            text: '「血海再大，也大不过握刀的手！」你张口鲸吞整团血影却眼神冰冷清明，修罗血海瞬间温顺如仆，托起王座迎你登临！',
            effects: { expPct: 0.28, lawExp: 50, lawId: 'blood', demon: -18, attrs: { 道心: 4, 根骨: 3 }, flag: { 血海斩魔: true } },
            goto: 'wsa_xm_c3',
          },
          fail: {
            text: '反噬煞气差点烧坏识海，你连喷三口血雾才勉强稳住心神，拖着残躯踏上王座石阶。',
            effects: { hp: -65, demon: 12, lawExp: 24, lawId: 'blood' },
            goto: 'wsa_xm_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_xm_c3', title: '修罗血海试 · 血海称尊', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `猩红王座之上悬浮着一滴凝聚太古修罗战意的「不灭真血」。${s.flags['血海斩魔'] ? '千丈血海为你翻腾咆哮，池外等候的血煞老祖猛然抬头望向地底，露出震动神色！' : '不灭真血微微颤动，静待活下来的强者伸手撷取。'}\n\n魔道从来不问出身善恶，只问你敢不敢把整片血海扛在肩上。`,
    choices: [
      {
        label: '一口吞下真血，走杀戮之道', hint: '血海法则大成 · 极致战力与称号',
        cost: { month: 2 },
        outcome: {
          text: '冲天血柱破开北荒黑云！你破池而出那日，血魔宗三千魔修齐齐单膝跪地，血煞老祖亲封你为「血海修罗」少尊！',
          effects: { expPct: 0.38, lawExp: 95, lawId: 'blood', attrs: { 根骨: 6, 道心: 3 }, contribution: 700, reputation: 95, relation: { 血煞老祖: 30 }, items: ['yujian_xuesha', 'longxue_jing'], title: '血海修罗', flag: { 血海称尊: true } },
        },
      },
      {
        label: '炼化真血，但去掉其中的疯狂', hint: '血海与道心兼修 · 清心破魔',
        cost: { month: 2 },
        outcome: {
          text: '你只取血海澎湃生机与战意，将残存疯狂尽数斩于池底！从此纵使身处魔宗，心魔亦难侵你分毫，进境快绝九州却根基稳如泰山！',
          effects: { expPct: 0.35, lawExp: 85, lawId: 'blood', demon: -30, lifespan: 45, attrs: { 根骨: 4, 道心: 5, 悟性: 3 }, contribution: 640, reputation: 90, items: ['duangu_dan', 'faze_canpian'], title: '血海修罗', flag: { 血海称尊: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 十一、合欢宗（hehuan · 14 节点）
   * 风味：以情为引以欲为炉、南疆桃花幻阵、敌宗夜宴谍影、照心古镜、红尘丝阵三段链
   * ======================================================================== */
  {
    id: 'wsa_hh_01', title: '桃花幻阵', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "hehuan"',
    text: '南疆合欢林四季桃花不败，风一吹便落得满肩胭脂色。入门头一课，执事师姐把你推进三里「痴情桃花阵」里，笑得眼波流转：「宗门说无情之人炼不出最烈的药。走出去吧——不过阵里的花瓣，会挑你心里最放不下那张脸来跟你说话。」\n\n刚走百步，雾色渐浓，一个温柔得令你鼻酸的熟悉背影果然提着纸灯在桃树下回过头来。',
    choices: [
      {
        label: '明知是幻象，笑着跟它道别', hint: '入情而能出情 · 契合合欢大道上乘',
        cost: { month: 1 },
        outcome: {
          text: '「多谢你陪我走过这一程。」话音落，桃花幻影含笑化作漫天灵瓣融入你的眉心！师姐拍手笑道：「不逃避情，也不被情困住——你是块修情道的好玉。」',
          effects: { expPct: 0.18, attrs: { 魅力: 3, 道心: 2 }, demon: -12, contribution: 180, lifespan: 8 },
        },
      },
      {
        label: '斩碎幻影，用神识硬破阵', hint: '神识与道心检定 · 决绝破阵',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 神识: 0.014, 道心: 0.01 },
          success: {
            text: '花雾四散，你一步踏出阵外。师姐微微挑眉：「心够狠，只是太绝情的人，练《合欢双修录》容易伤到自己哦。」仍按规给了你高阶赏格。',
            effects: { expPct: 0.16, attrs: { 神识: 2, 道心: 2 }, contribution: 170, lawExp: 16, lawId: 'karma' },
          },
          fail: {
            text: '斩碎一朵幻花反生出十朵，越斩心头越乱，直到天明阵法自停你才喘着粗气走出花林。',
            effects: { demon: 6, attrs: { 魅力: 1 }, contribution: 75 },
          },
        },
      },
      {
        label: '在桃树下陪幻影喝杯茶', hint: '以情入道 · 魅力与寿元双增',
        cost: { month: 1 },
        outcome: {
          text: '你借这场温柔旧梦把体内灵气运转了三遍，出阵时眼波含春、神韵大增，连花林灵蜂都绕你飞舞。',
          effects: { exp: 340, attrs: { 魅力: 4 }, lifespan: 12, contribution: 150 },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_02', title: '敌宗夜宴谍影', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "hehuan"',
    text: '合欢宗从不只靠刀剑争天下，九州各宗的机密一半是在酒杯与香风里流出来的。\n\n今夜你化名落霞城富商之子，混入青云外围一家世家执事的寿宴。丝竹靡靡、酒香微醺，你的任务是从那名戒心极重的执事嘴里套出下月正道押运灵石矿车的暗道时辰，却发现席间竟还有一名眼神锐利的太玄剑修一直盯着你的酒杯！',
    choices: [
      {
        label: '敬酒说笑，趁他喝醉套话', hint: '魅力与悟性检定 · 完美情报战',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 魅力: 0.015, 悟性: 0.012 },
          success: {
            text: '三杯青梅酿下肚，你滴水不漏地捧得那执事飘飘然说漏了嘴，还顺势朝那名太玄剑修遥遥举杯一笑，令对方反倒疑心尽消！回宗后香阁重赏！',
            effects: { contribution: 340, stones: 620, attrs: { 魅力: 3, 悟性: 2 }, expPct: 0.18, items: ['zhuyan_dan'] },
          },
          fail: {
            text: '太玄剑修一眼看破你袖口残留的南疆情花香，当场拔剑发难！你丢出烟雾香囊狼狈翻窗逃出寿宴。',
            effects: { hp: -45, contribution: 90, attrs: { 魅力: 1 } },
          },
        },
      },
      {
        label: '去缠住剑修聊天，让同门偷账本', hint: '胆大包天 · 魅力与神识检定',
        cost: { month: 1 },
        roll: {
          p: 0.54, attrs: { 魅力: 0.014, 神识: 0.012 },
          success: {
            text: '最危险的地方最安全！你把那剑修聊得兴起忘了巡查，同门顺顺利利拓印了整本押运密账！香阁长老笑得花枝乱颤，记你头功！',
            effects: { contribution: 380, stones: 700, reputation: 35, attrs: { 魅力: 3, 神识: 2 } },
          },
          fail: {
            text: '那剑修是个油盐不进的石头木头，聊了三句便觉不对劲拉响警铃，害你们空手逃窜。',
            effects: { hp: -35, contribution: 80 },
          },
        },
      },
      {
        label: '在他马车下放只窃听虫，提前走', hint: '稳健潜伏 · 零风险得大半情报',
        outcome: {
          text: '三天后香虫传回半段模糊暗道名称，虽不够详尽，胜在全身而退、无人察觉合欢宗曾来过。',
          effects: { contribution: 200, stones: 280, attrs: { 神识: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_03', title: '双修诱惑与真假情', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "hehuan"',
    text: '红烛摇曳的香阁内，内门最负盛名、也最危险的师兄（或师姐）晏无尘赤足踏过软毯，指尖轻挑起你的下颌，眼尾一抹桃花红晕醉人心魄。\n\n「{name}，你卡在瓶颈也有几月了吧？」对方呵气如兰，丝绸袖底却暗藏一丝隐秘的采补灵丝，「今夜陪我共参《合欢双修录》，借我阴阳真元助你破关——不过，究竟是你借我的火，还是我采你的元，得看谁先动了真心。」',
    choices: [
      {
        label: '答应，但反过来掌握主动', hint: '魅力与道心检定 · 双赢破境大进',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 魅力: 0.014, 道心: 0.014 },
          success: {
            text: '红烛燃尽三寸，晏无尘原本暗藏的采补灵丝竟被你四两拨千斤化作阴阳大循环！对方睁眼时眼底罕见地多了几分真切惊艳与敬重，两人修为齐齐暴涨、寿元大增！',
            effects: { expPct: 0.28, lifespan: 20, attrs: { 魅力: 4, 道心: 2 }, contribution: 280, breakBonus: 10 },
          },
          fail: {
            text: '你终究险些着了对方的道，被悄悄抽走一缕元阳精气，好在及时咬破舌尖抽身，只当交了一笔昂贵的红尘学费。',
            effects: { mp: -55, hp: -35, attrs: { 道心: 2 }, demon: 5 },
          },
        },
      },
      {
        label: '说：「平等可以，当炉鼎免谈。」', hint: '守住本心 · 赢得尊重与真心结交',
        outcome: {
          text: '晏无尘先是一愣，随即收起那套勾人把戏，大笑着给你倒了一杯清茶：「合欢宗里难得见个既不装正人君子、也不贪便宜的明白人。」那夜你们只谈情道不越雷池，反倒收获极大。',
          effects: { expPct: 0.18, demon: -14, attrs: { 道心: 3, 魅力: 3 }, contribution: 220, items: ['zhuyan_dan'] },
        },
      },
      {
        label: '揭穿香炉里的迷药，反讹一笔', hint: '魔宗老狐狸 · 悟性与神识检定',
        roll: {
          p: 0.55, attrs: { 神识: 0.014, 悟性: 0.012 },
          success: {
            text: '你指尖弹出香炉暗格里的迷药，笑吟吟敲了对方一瓶聚灵丹作赔罪礼！晏无尘咬牙切齿却又无可奈何，从此见你绕道走。',
            effects: { items: ['juling_dan'], stones: 360, attrs: { 神识: 2, 悟性: 2 }, contribution: 180 },
          },
          fail: {
            text: '翻脸太急反倒吃了一记桃花掌，揉着肩膀退出香阁。',
            effects: { hp: -40, attrs: { 悟性: 1 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_04', title: '照心古镜试', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "hehuan"',
    text: '合欢宗南阁供着一面边角斑驳的「照心古镜」。传闻凡步入镜前者，镜面不会映出你的皮囊，只会映出你最深处赤裸裸的欲望——贪权、好色、畏死、求爱、或对某人的执念。\n\n宗主隔着珠帘轻笑：「合欢弟子可以有千百种欲念，唯独不能骗自己。站过去，看看镜子里那个你，敢不敢认。」',
    choices: [
      {
        label: '直面镜中欲望：「这就是我。」', hint: '坦荡本真 · 心魔骤消，魅力与道心飞升',
        cost: { month: 1 },
        outcome: {
          text: '镜面刹那绽出温润华光，竟将你心底所有扭曲羞耻照得烟消云散！珠帘后宗主击掌赞叹：「正道把欲藏在袍子里发霉，我们把它晒在太阳下炼丹——你入门了！」',
          effects: { expPct: 0.24, demon: -26, attrs: { 道心: 4, 魅力: 4 }, lawExp: 32, lawId: 'karma', contribution: 340 },
        },
      },
      {
        label: '用神识反过来探古镜', hint: '悟性与神识检定 · 参悟红尘因果丝',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 神识: 0.014 },
          success: {
            text: '你竟透过镜面看到了连接九州众生的万千猩红因果情丝！一念通明，合欢情道与因果法则在你体内悄然合流！',
            effects: { expPct: 0.22, lawExp: 38, lawId: 'karma', attrs: { 神识: 3, 悟性: 3 }, contribution: 320, items: ['qingming_jing'] },
          },
          fail: {
            text: '反窥古镜反被镜中千百前人的痴怨洪流冲得头昏眼花，休养了半月才缓过劲来。',
            effects: { mp: -50, demon: 6, attrs: { 神识: 2 }, contribution: 120 },
          },
        },
      },
      {
        label: '在镜前放下一段旧心结', hint: '情断意明 · 寿元与心境齐升',
        outcome: {
          text: '镜中那个执拗的影子终于朝你挥了挥手，慢慢隐入铜光。你走出南阁，竟觉肩头轻了百斤。',
          effects: { lifespan: 20, demon: -20, attrs: { 道心: 4 }, contribution: 240 },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_05', title: '采摘情花瘴', pool: 'sect', tier: 2, weight: 7, minRealm: 1,
    require: 'sect() == "hehuan"',
    text: '南疆十万大山深处的「醉梦谷」，唯有每年芒种黎明前的一刻钟，绝壁上的七叶情花才会吐蕊盛放。此花是合欢宗炼制驻颜丹与魅香的绝品主药，可花开同时必伴随极致命的七彩迷魂毒瘴！\n\n同行的两名小师妹才刚靠近谷口，呼吸便已紊乱、神色迷离地朝万丈深渊走去！',
    choices: [
      {
        label: '先救醒师妹，再冒着毒瘴采花', hint: '道心与根骨检定 · 救人采药两不误',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 道心: 0.014, 根骨: 0.01 },
          success: {
            text: '你两掌震醒师妹，随后屏息化风掠过绝壁，在朝阳刺破瘴气前一息采下三朵极品七叶情花！回宗后获重赏驻颜宝丹与贡献！',
            effects: { karma: 25, contribution: 280, items: ['zhuyan_dan', 'qiannian_lingcao'], attrs: { 魅力: 2, 道心: 2 }, lifespan: 10 },
          },
          fail: {
            text: '护住师妹耽搁了半刻，花瓣在晨风里凋零了大半，自己也吸了一口毒瘴咳嗽不止，好在人皆平安。',
            effects: { hp: -35, karma: 20, contribution: 140, items: ['lingcao'] },
          },
        },
      },
      {
        label: '吃清毒解障丹，闯进去挖花', hint: '消耗清毒解障丹 · 独获绝品灵药',
        cost: { item: 'jiexin_dan' },
        outcome: {
          text: '七彩毒瘴遇清毒药气退避三舍！你顺手扶回师妹，更在谷底掘出百年难遇的情花王，卖给丹堂赚得盆满钵满！',
          effects: { stones: 680, contribution: 300, items: ['qiannian_lingcao'], attrs: { 魅力: 3 } },
        },
      },
      {
        label: '先杀守花的毒蟒，再采花', hint: '战斗 · 碧磷毒蟒',
        combat: {
          enemy: 'poison_python',
          win: {
            text: '毒蟒毙命，腥风反倒吹散了半谷花瘴！你满载蛇胆与情花而归，香阁众弟子无不佩服！',
            effects: { expPct: 0.2, items: ['biling_yu', 'qiannian_lingcao'], contribution: 300, stones: 320 },
          },
          lose: {
            text: '毒蟒吐雾封路，你掩护师妹狼狈撤出醉梦谷，只捡了几片散落花瓣。',
            effects: { hp: -50, contribution: 110 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_06', title: '为师姐护法', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "hehuan" && char.sectRank >= 1',
    text: '合欢宗大长老座下首徒霓裳师姐今夜于荷花水榭冲击元婴瓶颈，正值最忌惊扰的元神交融之刻，特邀你守在纱帘外护法。\n\n然而三更鼓响，水榭池底竟悄无声息钻出三名身穿黑衣的杀手——竟是霓裳当年戏弄过的一名中州世家少主重金聘来的复仇剑客，三口毒剑直刺纱帘！',
    choices: [
      {
        label: '守住廊桥，和刺客死战', hint: '硬仗 · 孤鸿剑修',
        cost: { month: 1 },
        combat: {
          enemy: 'sword_rogue',
          win: {
            text: '你在静悄悄的月色下生生压住所有刀剑响动将刺客斩落荷塘！黎明时分水榭灵光冲霄，霓裳师姐破境成婴，盈盈一拜赠你丰厚重礼与延寿珍药！',
            effects: { expPct: 0.25, contribution: 420, reputation: 50, stones: 750, lifespan: 15, items: ['yanshou_dan'], attrs: { 魅力: 3 } },
          },
          lose: {
            text: '你硬生生用后背替纱帘挡下一剑，震耳的落水声终于惊动外山长老赶来绞杀刺客。师姐虽破境险些受惊，对你拼死护法之恩铭记于心。',
            effects: { hp: -75, injury: 1, contribution: 300, stones: 500, items: ['dahuan_dan'] },
          },
        },
      },
      {
        label: '撒出幻丝，把刺客引进偏殿困住', hint: '魅力与悟性检定 · 合欢巧技退敌',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 魅力: 0.014, 悟性: 0.014 },
          success: {
            text: '三名杀手一头撞进你织好的红尘迷丝，竟互相把同伴看成了仇人拼得两败俱伤！水榭纱帘连晃都没晃一下，师姐破境圆满！',
            effects: { contribution: 400, stones: 680, lawExp: 30, lawId: 'karma', attrs: { 魅力: 3, 悟性: 3 } },
          },
          fail: {
            text: '刺客领头者意志极坚撕断了幻丝，逼得你硬接数招挂了彩才将其逼退。',
            effects: { hp: -55, contribution: 220 },
          },
        },
      },
      {
        label: '喊破雇主是谁，威胁报复逼退刺客', hint: '攻心为上 · 声威退敌',
        outcome: {
          text: '「动了霓裳，明夜你们少主床头便会多出三张合欢请帖。」黑衣杀手忌惮合欢宗防不胜防的暗杀手段，权衡片刻竟然恨恨退入水底！',
          effects: { contribution: 320, reputation: 40, attrs: { 魅力: 3, 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_07', title: '断情与入情', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "hehuan" && char.sectRank >= 2',
    text: '合欢宗派去青云门卧底十年的女弟子苏晴，今夜却独自逃回南疆跪在执事堂外请罪——她没有带回青云雷谱，反倒在十年朝夕相处里，真的爱上了那位替她挡过三道妖爪的青云内门师兄，并在宗门伏击前悄悄给对方送了信！\n\n刑堂长老冷笑亮出断情鞭：「卧底动了真情，坏了宗门大事！{name}，你来定夺——是按宗规抽散她一身修为，还是拿她做饵把那青云傻小子引过来一网打尽？」',
    choices: [
      {
        label: '替苏晴求情，放她走', hint: '以情恕情 · 损些许贡献，道心与因果暴涨',
        outcome: {
          text: '「宗门天天讲以情为引，真有人修出了至情，我们倒要抽死她？」你一句反问叫刑堂长老一时语塞。苏晴含泪叩首离去，数月后寄来一枚冰心雪莲丹与一道清净祝福。',
          effects: { karma: 55, demon: -20, contribution: -60, attrs: { 道心: 5, 魅力: 3 }, lawExp: 36, lawId: 'karma', items: ['bingxin_dan'] },
        },
      },
      {
        label: '不罚她，劝她向那人坦白身份', hint: '红尘试真情 · 魅力与悟性检定',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 魅力: 0.014, 悟性: 0.014 },
          success: {
            text: '那名青云弟子得知真相竟孤身闯入南疆合欢林，宁肯自罚戒鞭也要护苏晴周全！连冷面的刑堂长老都看得沉默良久，放二人双宿双飞，你更借这场红尘大戏悟透情道极境！',
            effects: { expPct: 0.26, lawExp: 45, lawId: 'karma', karma: 45, contribution: 380, reputation: 55, attrs: { 魅力: 4, 悟性: 3 } },
          },
          fail: {
            text: '青云弟子得知被骗十年后绝望斩袖而去。苏晴大哭一场后竟借极痛彻底勘破情劫，一举破入元婴，反而感激你让她早日梦醒。',
            effects: { contribution: 320, lawExp: 30, lawId: 'karma', attrs: { 悟性: 3 } },
          },
        },
      },
      {
        label: '用苏晴设局，伏击那个青云弟子', hint: '铁血魔道 · 高额贡献与灵石，业力骤降',
        outcome: {
          text: '你设下天罗地网生擒了孤身赴约的青云真传，换回大批正道赎金与雷法玉简。刑堂大赞你冷血干练，唯有苏晴看你的眼神彻底死灰一片。',
          effects: { contribution: 520, stones: 1200, items: ['zhangxin_leifu'], karma: -50, demon: 14 },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_08', title: '南疆香阁密报', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "hehuan" && char.sectRank >= 2',
    text: '合欢宗之所以屹立九州千年不倒，靠的不止双修之术，更是遍布十三宗门的无形香网。\n\n秋分之夜，七只白羽信鸽同时落在南疆香阁，吐出七方浸染不同花香的丝帕——太玄剑宗内峰失和、万宝阁东海沉船、血魔宗老祖密谋北伐、乃至上界巡查使暗中现身中州！阁主将朱砂笔递给你：「七方密报，今夜放哪三条出去搅动风云，压哪三条留着自用？」',
    choices: [
      {
        label: '放出北伐和太玄内讧的消息', hint: '纵横捭阖 · 灵石与宗门贡献爆涨',
        cost: { month: 1 },
        outcome: {
          text: '不出半月，正魔两道在边境打得不可开交，纷纷高价向南疆采购解毒丹药与情报！合欢宗坐山观虎斗净赚数万灵石，你分红丰厚！',
          effects: { stones: 1800, contribution: 560, reputation: 70, attrs: { 悟性: 4, 魅力: 3 }, karma: -20 },
        },
      },
      {
        label: '把上界巡查使的消息送给书院和天机阁', hint: '魔宗亦有苍生格局 · 大义结缘顾青衣',
        cost: { month: 1 },
        outcome: {
          text: '顾青衣收到暗香丝帕后亲自回信致谢：「合欢宗里竟有如此通透人物。」你既替宗门结下中州最深暗盟，亦悟得因果天机大势！',
          effects: { karma: 55, reputation: 80, relation: { 顾青衣: 30 }, lawExp: 48, lawId: 'karma', contribution: 480, items: ['faze_canpian'] },
        },
      },
      {
        label: '把七份密报拼起来对照', hint: '神识与悟性检定 · 独得仙缘',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 神识: 0.015, 悟性: 0.014 },
          success: {
            text: '七块丝帕拼合竟露出一处上古芳华仙窟！你悄然前往取走万年驻颜灵液与太虚丹，修为与寿元双双暴涨！',
            effects: { expPct: 0.3, lifespan: 40, items: ['lianxu_dan', 'zhuyan_dan'], attrs: { 魅力: 4, 气运: 3 }, contribution: 420 },
          },
          fail: {
            text: '拼错了两处花香暗码，扑了个空只寻到几株百年灵草，好在七方情报仍卖了个好价钱。',
            effects: { stones: 750, items: ['qiannian_lingcao'], contribution: 260 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_09', title: '桃花酒肆 · 合欢织网', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '中州边境的「春风渡」酒肆挂着一串桃木风铃。柜台后的红衣老板娘手摇团扇，明明笑语盈盈，你却敏锐地嗅到酒坛下压着南疆合欢宗独有的情花暗香。\n\n老板娘端来一壶免费桃花酿，眨眼笑道：「这位俊俏客官，打听九州哪家宗门的糗事、或者想换一瓶驻颜延寿的妙药？奴家这里不光收灵石，也收一个你心里藏着的小秘密哦。」',
    choices: [
      {
        label: '花 260 灵石，买她一份藏宝图', hint: '消耗 260 灵石 · 稳妥买情报',
        cost: { stones: 260 },
        outcome: {
          text: '老板娘笑嘻嘻收下灵石，递来一张标着野生千年灵草谷的丝帕地图，还叮嘱你夜里千万别一个人进北坡。',
          effects: { items: ['qiannian_lingcao', 'qingxin_dan'], attrs: { 神识: 2 }, exp: 280 },
        },
      },
      {
        label: '陪她喝三杯，反套她的话', hint: '魅力与道心检定 · 情场反杀',
        roll: {
          p: 0.56, attrs: { 魅力: 0.015, 道心: 0.01 },
          success: {
            text: '你酒量与口才丝毫不逊合欢老手，反而逗得老板娘咯咯直笑，破例免费送你一瓶驻颜奇药并透露了血魔宗近期的动向！',
            effects: { items: ['zhuyan_dan'], attrs: { 魅力: 3 }, reputation: 25, exp: 320 },
          },
          fail: {
            text: '桃花酿后劲奇大，你晕乎乎多嘴说了两句自家底细，醒来时桌上的灵石袋莫名轻了一小半。',
            effects: { stones: -120, attrs: { 道心: 1 } },
          },
        },
      },
      {
        label: '不喝酒，记下暗号就走', hint: '清心寡欲 · 防微杜渐',
        outcome: {
          text: '老板娘目送你背影啧啧摇头：「真是个不解风情的木头。」你走出酒肆，心境倒比先前沉稳了两分。',
          effects: { demon: -8, attrs: { 道心: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_10', title: '红尘离间计 · 正道生隙', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '落霞城听雪楼二层，太玄与青云两位负责联合巡防的金丹执事正为了楼中一名绝色琴姬争风吃醋、拍案拔剑！\n\n你只扫了一眼那名泪眼婆娑的琴姬腕间丝绦，便认出她是合欢宗极擅「织情丝」的高阶谍修——她弹的每一记琴音都在暗中放大两名正道执事心底的傲气与猜忌，眼看正道联防就要在酒楼里自相残杀！',
    choices: [
      {
        label: '震断琴弦，当众揭穿琴姬', hint: '正义破局 · 道心与神识检定',
        roll: {
          p: 0.58, attrs: { 道心: 0.014, 神识: 0.012 },
          success: {
            text: '七根冰蚕琴弦应声齐断！两名执事瞬间如梦初醒、冷汗湿背，琴姬掩唇冷笑化作漫天花瓣遁走。两宗执事羞愧重谢你化解大祸！',
            effects: { karma: 45, reputation: 65, stones: 720, items: ['bingxin_dan'], attrs: { 道心: 3 } },
          },
          fail: {
            text: '那琴姬身法诡谲反手甩出一袖催情毒香，害你呛得灵力紊乱，好在总算打断了两人拔剑火并。',
            effects: { hp: -40, demon: 5, karma: 25, reputation: 30 },
          },
        },
      },
      {
        label: '暗中帮琴姬一把，事后找她分钱', hint: '暗助合欢 · 损业力得厚礼与魅力',
        outcome: {
          text: '两宗执事彻底翻脸大打出手，正道边境防线瞬间松动。夜半琴姬翻窗而来，笑吟吟奉上一瓶驻颜丹与六百灵石：「阁下真懂风雅。」',
          effects: { stones: 600, items: ['zhuyan_dan'], attrs: { 魅力: 3 }, karma: -35, demon: 8 },
        },
      },
      {
        label: '悄悄传音劝琴姬收手', hint: '中立圆融 · 两不得罪得善缘',
        outcome: {
          text: '琴姬眼波微动，顺水推舟装晕退席，楼中风波平息。临别她塞给你一枚传音香囊，算结下一段南疆隐秘人脉。',
          effects: { attrs: { 魅力: 2, 气运: 2 }, reputation: 30, stones: 300 },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_11', title: '情花酿 · 南疆夜邀', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '中秋月圆之夜，合欢宗大开南疆「红尘花月宴」，广撒请帖邀九州元婴以上俊杰赴宴——无论正道剑尊、中立巨商还是魔道老怪，凡入合欢林者皆须暂放刀剑，共饮三百年一酿的「忘忧情花酒」。\n\n月下灯船浮满湖面，花香醉人，谁都知道这杯酒里既藏着延寿机缘，也藏着最柔情的试探。',
    choices: [
      {
        label: '上船喝三杯情花酒，和众人畅谈', hint: '风流洒脱 · 寿元、魅力与修为大增',
        cost: { month: 1 },
        outcome: {
          text: '佳酿入喉如春风化雪，满湖丝竹间你谈笑风生、气度折服四座！花宴散场时你不仅寿元大涨，更获合欢长老回赠延寿奇珍！',
          effects: { expPct: 0.24, lifespan: 30, attrs: { 魅力: 5, 道心: 2 }, reputation: 65, items: ['yanshou_dan'] },
        },
      },
      {
        label: '借宴会私下找人交换宝物', hint: '以宴为市 · 耗 500 灵石换稀世奇珍',
        cost: { stones: 500 },
        outcome: {
          text: '花月宴实则是九州顶级大修的隐秘交换会。你趁夜色换到一颗稀世法则残片与半瓶玉露丹，不虚此行！',
          effects: { items: ['faze_canpian', 'ningying_dan'], attrs: { 气运: 2 } },
        },
      },
      {
        label: '不去赴宴，在湖边看众人醉态', hint: '众人皆醉我独醒 · 道心与心魔净化',
        outcome: {
          text: '看尽灯船里名门正派的掩饰、魔道巨擘的狂放与凡尘痴怨，你忽觉心境通透明澈，心魔尽消！',
          effects: { demon: -25, attrs: { 道心: 5, 悟性: 3 }, lawExp: 32, lawId: 'karma' },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_c1', title: '红尘丝阵 · 落花织梦', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "hehuan"',
    once: true,
    text: '合欢林最深处的千年情花古树忽然满树落英如雨，织出一座通往云端的绯红丝桥——合欢宗创派老祖留下的镇宗秘境「红尘丝阵」为你开启了！\n\n宗主轻摇团扇，神色少有地郑重起来：「世人笑我合欢宗只会床笫采补，却不知情到极致可织因果、梦到深处可逆光阴。踏上红丝桥，若能走过万情镜廊而不迷失本我，宗门至高传承便归你！」',
    choices: [
      {
        label: '直接走上红丝桥', hint: '魅力与道心检定 · 从容入红尘三关',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 魅力: 0.014, 道心: 0.012 },
          success: {
            text: '漫天花雨缠绕你周身却不沾半点尘埃，你眼波澄澈含情而不迷醉，红丝桥自动绽开莲步迎你踏入万情镜廊！',
            effects: { expPct: 0.2, lifespan: 15, lawExp: 28, lawId: 'karma', attrs: { 魅力: 3, 道心: 2 }, flag: { 红尘清醒: true } },
            goto: 'wsa_hh_c2',
          },
          fail: {
            text: '花香勾起数段深埋旧梦，你脚步微晃险些坠下丝桥，咬破唇瓣强提清醒才步入镜廊。',
            effects: { hp: -40, demon: 6, attrs: { 魅力: 2 } },
            goto: 'wsa_hh_c2',
          },
        },
      },
      {
        label: '先吃一枚冰肌驻颜丹，再上桥', hint: '消耗冰肌驻颜丹 · 完美契合入二关',
        cost: { item: 'zhuyan_dan', month: 1 },
        outcome: {
          text: '驻颜丹化作绝美光华绕体，整座红尘丝阵竟如遇知音般温柔展开！宗主轻笑赞叹：「天生情道圣胎！」',
          effects: { expPct: 0.22, lifespan: 25, lawExp: 32, lawId: 'karma', attrs: { 魅力: 4 }, flag: { 红尘清醒: true } },
          goto: 'wsa_hh_c2',
        },
      },
      {
        label: '怕陷进去，行礼退下', hint: '守心止步 · 错失此次传承',
        outcome: {
          text: '绯红丝桥化作落花散去。宗主叹息一声：「不敢入情者，终难登情道极巅。」',
          effects: { demon: -10, contribution: 120 },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_c2', title: '红尘丝阵 · 万情镜廊', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `踏入镜廊，千面铜镜映出你一千种可能的人生——有的儿孙满堂却寿尽凡尘，有的独霸九州却孤老无人，有的与挚爱并肩却惨死劫云之下。\n\n${s.flags['红尘清醒'] ? '你指尖轻抚镜面，看透千般幻生皆是情丝倒影，丝毫不为所动。' : '千面镜中同时伸出柔软却致命的绯红情丝，化作一尊绝美而诡谲的「幻界心魔」！'}\n\n「何必苦修长生？留在我编织的温柔梦里，永远不痛不老，不好吗？」`,
    choices: [
      {
        label: '斩断情丝，打碎心魔', hint: '心魔死战 · 心魔',
        cost: { month: 1 },
        combat: {
          enemy: 'heart_demon',
          win: {
            text: '千面铜镜同时轰然炸裂！绝美魔影化作漫天灵光汇入你掌心，镜廊尽头露出合欢老祖留下的「芳华道台」！',
            effects: { expPct: 0.28, demon: -24, lawExp: 45, lawId: 'karma', attrs: { 道心: 4, 魅力: 3 }, flag: { 镜廊破梦: true } },
            goto: 'wsa_hh_c3',
          },
          lose: {
            text: '你一度沉溺温柔乡险些丢掉道剑，终在最后一刻记起长生初心，吐血挣脱情丝撞开道台大门！',
            effects: { hp: -65, demon: 5, attrs: { 道心: 3 }, lawExp: 22, lawId: 'karma' },
            goto: 'wsa_hh_c3',
          },
        },
      },
      {
        label: '把镜中的情丝收为己用', hint: '魅力与悟性检定 · 万情归丝',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 魅力: 0.015, 悟性: 0.014 },
          success: {
            text: '「梦是我造的，岂容梦来留我！」你轻弹指尖，千面铜镜竟齐齐听你号令化作万丈红尘丝海，恭送你踏上芳华道台！',
            effects: { expPct: 0.28, lifespan: 25, lawExp: 50, lawId: 'karma', attrs: { 魅力: 5, 悟性: 3 }, flag: { 镜廊破梦: true } },
            goto: 'wsa_hh_c3',
          },
          fail: {
            text: '情丝反缠险些锁死神魂，耗去大半灵力才勉强脱身步上道台。',
            effects: { mp: -55, hp: -45, lawExp: 22, lawId: 'karma' },
            goto: 'wsa_hh_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_hh_c3', title: '红尘丝阵 · 情尽道生', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `芳华道台之上，一朵永不凋零的先天青莲静静绽放在绯红情海中央。${s.flags['镜廊破梦'] ? '合欢老祖的一缕笑声穿越千年落入耳畔：「入过红尘，尝过爱恨，仍敢仰望长生——这才是真正的合欢大道！」' : '道台花雨徐徐落下，为你洗尽浮华俗气，唯余绝世风华。'}`,
    choices: [
      {
        label: '掌握情丝，专修因果之道', hint: '因果法则大成 · 魅力、寿元与称号',
        cost: { month: 2 },
        outcome: {
          text: '漫天绯红丝线化作一道隐秘金纹融入你眸光。走出合欢林那日，十万桃花齐齐低枝致敬，合欢宗尊你为「红尘织梦」圣使！',
          effects: { expPct: 0.36, lawExp: 90, lawId: 'karma', lifespan: 80, demon: -28, attrs: { 魅力: 7, 道心: 4 }, contribution: 680, reputation: 95, items: ['zhuyan_dan', 'yujian_yinguo'], title: '红尘织梦', flag: { 合欢圣传: true } },
        },
      },
      {
        label: '专修青春永驻的长生之道', hint: '光阴法则大成 · 巨幅延寿与绝品灵露',
        cost: { month: 2 },
        outcome: {
          text: '容颜永驻、生机不朽！你从盛放与凋零之间窥见光阴秘钥，寿元暴涨百载，战力与神韵皆臻化境！',
          effects: { expPct: 0.34, lawExp: 84, lawId: 'time', lifespan: 110, attrs: { 魅力: 5, 悟性: 4, 气运: 3 }, contribution: 620, reputation: 90, items: ['guangyin_lu', 'yanshou_dan'], title: '红尘织梦', flag: { 合欢圣传: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 十二、幽冥鬼道（youming · 14 节点）
   * 风味：鬼道弟子不葬（死后会自己走回黄泉渡）、黄泉渡行舟、镇压叛逆鬼王、古冢掘骨、魂灯暗市、十殿阎罗试三段链
   * ======================================================================== */
  {
    id: 'wsa_ym_01', title: '夜里撑船过闸', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "youming"',
    text: '芦洲旧河闸下游终年飘着冷雾，黑水无风自流。寨里的规矩，过闸要交钱。今夜轮到你撑乌篷船收过闸钱，船头坐着三个掏不出钱的客人：攥着半块破玉佩的穷书生、断了枪杆的边军老卒，还有一个哭着寻娘的孩子。\n\n老艄公靠在枯柳下抽着旱烟：「规矩记牢：没钱的，问清来路，收点能抵钱的东西。问错了人，把官军的探子放进来，整条闸都得赔进去。」',
    choices: [
      {
        label: '问清三人来路，帮他们把事办了', hint: '神识与道心检定 · 渡人渡到底得人情',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 神识: 0.014, 道心: 0.01 },
          success: {
            text: '书生是赶考误了船，老卒要回乡，孩子是从上游逃荒走散的。你替书生找了顺路的货船，送老卒到官道口，又在下游渡口替孩子寻着了娘。老卒临走塞给你一卷边军的水下闭气法，你练了一夜，神识豁然大涨！',
            effects: { expPct: 0.18, karma: 25, demon: -12, attrs: { 神识: 3, 道心: 2 }, contribution: 180 },
          },
          fail: {
            text: '老卒听你盘问来路，以为你要拿他去领赏，猛地扑翻了乌篷船！你浑身湿透冻得发抖爬上岸，被老艄公拎着竹篙敲了一记。',
            effects: { hp: -35, attrs: { 神识: 1 }, contribution: 75 },
          },
        },
      },
      {
        label: '不听废话，押去寨里做工抵船钱', hint: '铁腕水寇 · 省力而增煞气',
        cost: { month: 1 },
        outcome: {
          text: '你摇铃叫来两个喽啰，用铁链把三人拖进寨里的工棚抵船钱。老艄公吐出口白烟：「手够狠。只是以后你自己落了难，怕是没人替你撑伞。」',
          effects: { expPct: 0.16, contribution: 160, stones: 200, karma: -15, demon: 5 },
        },
      },
      {
        label: '免三人船钱，换书生半篇口诀', hint: '以钱换学 · 悟性与法则收益',
        outcome: {
          text: '书生大喜过望，把从旧书上背下的半篇奇门口诀尽数说了。船出闸口时，你只觉挪移方位、缩地换步之理隐隐通透。',
          effects: { exp: 320, lawExp: 18, lawId: 'space', attrs: { 悟性: 2, 神识: 2 }, contribution: 140 },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_02', title: '水牢暴乱', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "youming"',
    text: '寨子底下的水牢深处响起令人牙酸的锁链崩断声！关了十几年的官军水师悍将「裂颅」趁秋汛涨水挣开了玄铁镣铐，夺了刀，打伤两个看守的喽啰，正狂笑着朝总寨扑来！\n\n一旦让他冲出水牢，寨里关着的几百名俘虏和苦力都要跟着暴动！',
    choices: [
      {
        label: '一个人拦住他，打服了锁回去', hint: '恶战 · 水牢悍将',
        cost: { month: 1 },
        combat: {
          enemy: 'corpse_general', displayName: '水牢悍将·裂颅',
          win: {
            text: '你一记黑风寨的锁喉手砸翻裂颅，铁链缠身把他拖回水牢！囚犯们骇然伏地，寨里的头目重赏你冥晶与大笔贡献！',
            effects: { expPct: 0.24, contribution: 360, reputation: 45, items: ['jiuyou_mingjing'], attrs: { 神识: 3 } },
          },
          lose: {
            text: '裂颅凶悍异常，震伤了你的内腑。你咬牙引爆两张阴雷符炸塌水牢通道拖住他，直到总寨的头目带人赶来。',
            effects: { hp: -65, mp: -45, contribution: 160, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '布阵困住他，用神识压服他', hint: '神识与悟性检定 · 收为己用',
        cost: { month: 1 },
        roll: {
          p: 0.55, attrs: { 神识: 0.015, 悟性: 0.012 },
          success: {
            text: '幽绿阵纹自脚下展开，裂颅在你的神识压制下渐渐没了力气，最后扔下刀，跪地认你做主！你不但平了暴乱，还从他藏身的牢房里起出一面镇煞宝幡！',
            effects: { expPct: 0.22, contribution: 340, lawExp: 28, lawId: 'space', items: ['wanhun_fan'], attrs: { 神识: 3 } },
          },
          fail: {
            text: '神识交锋稍逊半筹，反被他一声暴喝震得耳鼻溢血，狼狈退至总寨护阵之内。',
            effects: { hp: -50, mp: -40, contribution: 100 },
          },
        },
      },
      {
        label: '扔块阴山冥晶当诱饵，趁机锁他', hint: '消耗阴山冥晶 · 巧擒悍将',
        cost: { item: 'jiuyou_mingjing' },
        outcome: {
          text: '裂颅认得这是值钱的冥晶，果然扑过去抢，你趁势收紧水牢铁链，一举把他捆成了铁粽！头目笑骂你舍得下本钱，赏了双倍贡献补你亏空。',
          effects: { contribution: 420, stones: 700, attrs: { 悟性: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_03', title: '古冢掘骨', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "youming"',
    text: '黑风寨除了收过路钱，还干着一样外人最忌讳的营生：汛后下水捞沉船、掘被水冲开的古墓。今年秋汛过后，芦洲淤泥下新冲出一座两千年前的结丹剑修古墓，石棺保存完好，棺中遗骸胸口压着一枚灵气逼人的「镇墓玉印」，而棺壁却刻着一行森冷遗嘱：\n\n「生前斩魔百人，死后唯求清静。扰吾长眠者，断子绝孙、剑煞缠魂。」',
    choices: [
      {
        label: '拜三拜，只拿棺外的陪葬品', hint: '盗亦有道 · 意外获前辈残魂赠礼',
        outcome: {
          text: '你三拜起身正欲退出墓室，石棺竟发出一声极轻的叹息。一缕清冽剑意浮出棺缝，化作一枚剑意封灵符与一袋古灵石落在你脚边——原来死去两千年的剑修，唯独不恨懂礼数的人。',
          effects: { karma: 30, demon: -12, items: ['jianqi_fu'], stones: 420, attrs: { 道心: 3, 神识: 2 }, contribution: 180 },
        },
      },
      {
        label: '撬开棺材，拿走玉印和陪葬', hint: '水寇手段 · 战斗（怨魂残煞）',
        combat: {
          enemy: 'ghost',
          win: {
            text: '你碾碎棺中涌出的残存剑煞怨灵，一把抄起镇墓玉印与陪葬玉器！回寨交差换得大笔灵石与贡献，唯手掌隐隐发寒。',
            effects: { stones: 760, contribution: 320, items: ['jiuyou_mingjing'], karma: -35, demon: 8, expPct: 0.2 },
          },
          lose: {
            text: '千年剑煞凌厉得吓人，一击削破你的法袍将你轰出墓道，空手狼狈逃命。',
            effects: { hp: -60, karma: -15, demon: 5 },
          },
        },
      },
      {
        label: '先念经超度剑煞，再取玉印', hint: '神识检定 · 既成其安息又得重宝',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 神识: 0.014, 悟性: 0.012 },
          success: {
            text: '你照寨里老人教的法子烧了三炷香、念了一段安魂词，墓室死气渐渐散开，残存剑意化作青虹飞散天际。你坦然收起已无执念的玉印与灵丹，业力不损反增！',
            effects: { expPct: 0.22, karma: 20, stones: 550, contribution: 280, items: ['juling_dan'], lawExp: 24, lawId: 'karma' },
          },
          fail: {
            text: '超度半途激怒了残留剑意，逼得你抱头退出石室，只顺手摸走墓门旁几块灵石。',
            effects: { hp: -35, stones: 180, contribution: 90 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_04', title: '闸下黑市', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "youming"',
    text: '每月十五子时，芦洲旧河闸下都会泊起一排不挂灯号的小船，这是黑风寨的黑市。船上不卖寻常货，卖的是从沉船、古墓里捞上来的东西：古修留下的青灯与冥晶，每盏灯里都封着一段前人残留的记忆碎片、功法残篇或秘宝藏点。\n\n一名高瘦船贩用枯指推来两盏绿火摇曳的魂灯：「换吗？三百五十灵石买左边这盏，或者拿你一段最难忘的旧事，换右边这盏亮得吓人的紫灯。」',
    choices: [
      {
        label: '花 350 灵石买左边的绿灯', hint: '消耗 350 灵石 · 稳妥买宝',
        cost: { stones: 350 },
        outcome: {
          text: '捏碎绿灯，里面竟封着一名上古散修临死前记下的空间挪移心得与一颗阴山冥晶！稳赚不亏！',
          effects: { items: ['jiuyou_mingjing'], lawExp: 24, lawId: 'space', expPct: 0.16, attrs: { 神识: 2 } },
        },
      },
      {
        label: '拿一段不要紧的旧记忆换右边紫灯', hint: '以忆换道 · 悟性与神识暴涨，略增心魔',
        outcome: {
          text: '你眉心一痛，似乎忘了某个早年曾让你辗转反侧的名字，却换来紫灯中一位化神修士毕生参悟的半缕法则本源！',
          effects: { expPct: 0.26, lawExp: 38, lawId: 'space', attrs: { 神识: 4, 悟性: 3 }, demon: 6, items: ['faze_canpian'] },
        },
      },
      {
        label: '拿灵丹跟船贩讲价，顺便打听消息', hint: '魅力与神识检定 · 黑市老油条',
        roll: {
          p: 0.56, attrs: { 神识: 0.012, 魅力: 0.012 },
          success: {
            text: '船贩被你砍价砍得发出一阵干涩笑声，破例白送你一盏残缺魂灯和一处沉船的方位！',
            effects: { stones: 450, items: ['yangshen_dan'], contribution: 180, attrs: { 神识: 2 } },
          },
          fail: {
            text: '船贩嫌你啰嗦，吹灭灯火撑船隐进了雾里，只留下一船舷冷露。',
            effects: { attrs: { 神识: 1 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_05', title: '不肯走的兵', pool: 'sect', tier: 2, weight: 7, minRealm: 1,
    require: 'sect() == "youming"',
    text: '寨里水牢关着一个身穿破烂皮甲的年轻官兵，是上个月劫粮船时扣下的。他已经七天不肯吃饭，也不肯写信让家里拿钱赎人。不管谁去劝，他都死死攥着一截锈铁箭头不松手：「俺娘眼睛瞎了，俺出门前答应过她秋收回家修屋顶！你们要杀就杀，赎金俺家一个子也拿不出来！」\n\n二寨主嫌他占着水牢又榨不出钱，命你三日内把这人处置掉。',
    choices: [
      {
        label: '去他老家替他娘修好屋顶', hint: '耗时一月 · 仁义水寇，功德与道心暴涨',
        cost: { month: 1, stones: 120 },
        outcome: {
          text: '你去他老家修好了屋顶，带回一片沾着阳光气息的新青瓦放在他掌心。年轻兵卒捧着瓦片哭得像个孩子，朝你磕了三个响头。你开了水牢的门，他大步踏上了回乡的渡船。那一瞬，一缕温润功德没入你神魂！',
          effects: { karma: 50, demon: -20, attrs: { 道心: 4, 神识: 2 }, contribution: 240, lifespan: 10 },
        },
      },
      {
        label: '编个他娘平安的口信，哄他吃饭', hint: '善意谎言 · 省力完成任务',
        outcome: {
          text: '你托人捎来一句「家里都好，屋顶邻居帮着修了」的口信。他终于松开锈箭头，吃了七天来的第一顿饭，没几日被同乡凑钱赎了回去。你看着他的背影，心里却隐隐有点不是滋味。',
          effects: { contribution: 180, exp: 320, attrs: { 神识: 2 }, demon: 2 },
        },
      },
      {
        label: '让他入寨当水手，寨里派人照顾他娘', hint: '两全之策 · 既守寨里规矩又安人子之心',
        outcome: {
          text: '兵卒擦干眼泪一口答应！从此黑风寨多了一名最忠心耿耿的水手，二寨主大赞你把这笔账算得滴水不漏！',
          effects: { contribution: 280, karma: 30, reputation: 30, attrs: { 魅力: 3, 神识: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_06', title: '州府换约', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "youming" && char.sectRank >= 1',
    text: '黑风寨与芦洲州府并非死敌，两边私下签过一份约：寨里每年给州府送一笔岁币，州府的水师就不往旧河闸来。今年恰逢换约，州府派来的玄袍通判却骤然狮子大开口，要寨里今后每年的岁币翻倍，否则就调水师封闸！\n\n韩彪命你带三箱冥晶赴河心画舫谈判，既要压住州府气焰，又不可真的彻底撕破脸。',
    choices: [
      {
        label: '拿州府收岁币的账册当筹码，逼他按旧约', hint: '魅力与神识检定 · 水寇铁腕外交',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 神识: 0.014, 魅力: 0.014 },
          success: {
            text: '你笑吟吟推开玉匣，露出这些年州府收岁币的账册抄本：「翻倍可以，但这本账我们可就送去宁京户部了。」玄袍通判脸色骤变，咬牙乖乖按旧约落印，还私下送你一面压箱底的魂幡赔罪！',
            effects: { contribution: 420, reputation: 55, stones: 800, items: ['wanhun_fan'], attrs: { 神识: 3, 魅力: 3 } },
          },
          fail: {
            text: '通判冷笑不吃威胁，拍案掀翻茶盏，你只得多贴了三百灵石，才勉强把岁币压回只涨两成。',
            effects: { stones: -300, contribution: 180, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '当场挑战他带来的护卫统领，打赢了再谈', hint: '硬仗 · 州府护卫统领',
        cost: { month: 1 },
        combat: {
          enemy: 'soul_reaper', displayName: '州府护卫统领',
          win: {
            text: '黑水翻涌百丈，你一掌震断护卫统领的锁链！玄袍通判眸光凝重，终于收起轻慢之心，不仅免去加价，更奉上阴山冥晶示好！',
            effects: { expPct: 0.26, contribution: 480, reputation: 65, items: ['jiuyou_mingjing'], lawExp: 35, lawId: 'space' },
          },
          lose: {
            text: '统领的铁链抽伤你的经脉，你稳住画舫不退半步。通判见黑风寨还有硬骨头，终究只微调了一成岁币。',
            effects: { hp: -75, mp: -50, contribution: 220, attrs: { 道心: 3 } },
          },
        },
      },
      {
        label: '提议用丹药法器代替岁币', hint: '奇思妙想 · 悟性与灵石双收',
        cost: { stones: 400 },
        outcome: {
          text: '州府的人其实早就馋寨里从沉船捞上来的丹药法器！通判眼睛一亮爽快签字，从此旧河闸成了芦洲最大的走私口子，你赚得盆满钵满！',
          effects: { stones: 1250, contribution: 400, attrs: { 悟性: 3, 魅力: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_07', title: '水蛟反噬', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "youming" && char.sectRank >= 2',
    text: '血月凌空之夜，黑风寨闸底的九口玄铜兽笼齐齐震响！寨里一位老头目耗费六十年养大的「铁甲水蛟」在血月下发了狂，挣碎贴在额头的镇兽黄符，反口重创了养它的老头目，正甩着铁尾撞向寨后的粮仓！',
    choices: [
      {
        label: '迎战水蛟，重新钉上锁鳞钉', hint: '恶战 · 发狂水蛟',
        cost: { month: 1 },
        combat: {
          enemy: 'corpse_general', displayName: '铁甲水蛟',
          win: {
            text: '七根玄铁锁鳞钉精准钉进水蛟七处鳞缝！它仰天怒号一声终于屈服，被你重新收作守寨的凶兽！受伤的老头目感激涕零，赠你珍藏养神宝丹！',
            effects: { expPct: 0.26, contribution: 480, reputation: 65, items: ['yangshen_dan', 'jiuyou_mingjing'], attrs: { 神识: 3 } },
          },
          lose: {
            text: '水蛟的獠牙透甲入骨，你拼死把它拖进寒泉陷阱，才没让它冲进粮仓伤人。',
            effects: { hp: -80, injury: 1, contribution: 260, items: ['jiexin_dan'] },
          },
        },
      },
      {
        label: '布阵遮住血月，再收服它', hint: '悟性与神识检定 · 智破血月煞',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.014, 神识: 0.014 },
          success: {
            text: '黑雾大阵升空蔽月，铁甲水蛟眼里的血光瞬间黯淡，乖乖退回玄铜兽笼里沉睡！寨里上下赞你沉着老辣！',
            effects: { contribution: 440, reputation: 55, lawExp: 34, lawId: 'array', attrs: { 悟性: 3, 神识: 3 }, stones: 600 },
          },
          fail: {
            text: '阵法刚起便被水蛟一尾扫碎一角，你只得硬扛着拖到执法的头目带人赶来合围。',
            effects: { hp: -55, contribution: 200 },
          },
        },
      },
      {
        label: '用雷符直接把水蛟烧死', hint: '果决除患 · 虽惹老头目心疼，却得寨众拥护',
        cost: { item: 'zhangxin_leifu' },
        outcome: {
          text: '一道五雷正火把铁甲水蛟烧成焦炭，守粮仓的喽啰们欢呼保命！老头目虽肉痛多年心血，却也不敢违背寨里规矩，反倒记你救人有功。',
          effects: { karma: 30, contribution: 340, reputation: 50, demon: -12, attrs: { 道心: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_08', title: '漂回来的老兄弟', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "youming" && char.sectRank >= 2',
    text: '黑风寨校场石碑上刻着一句老话：「寨里的兄弟死在外头，也要漂回旧河闸。」\n\n秋雨绵绵的黄昏，闸口迷雾里漂来一条破船，船上躺着一个浑身插满断剑的青衫汉子——那是五年前孤身赴南泽大泽探路、从此没了音讯的沈老三！他只剩最后一口气，挣扎着从怀里掏出一卷沾满海水与黑血的玉简递给你，话没说完，头一歪就去了。',
    choices: [
      {
        label: '接过玉简，替沈老三放一盏河灯', hint: '重情送归 · 得空间秘典与大道感悟',
        cost: { month: 1 },
        outcome: {
          text: '你展开玉简，里面是沈老三拼死从南泽大泽裂缝拓回的《太虚挪移经》残章，和他对生死的最后一句感言：「走了一万里，还是回家好。」那一夜你神魂大进，心中再无阴郁晦气，唯有苍凉豪情。',
          effects: { expPct: 0.3, lawExp: 52, lawId: 'space', demon: -20, attrs: { 神识: 4, 道心: 4 }, contribution: 480, items: ['yujian_xukong'] },
        },
      },
      {
        label: '查断剑来历，发誓替他报仇', hint: '铭记血仇 · 战意与修为大增',
        cost: { month: 1 },
        outcome: {
          text: '你认出断剑上刻着天外巡猎使暗桩的徽记！收起玉简与断剑，你眼中寒意凝如玄冰，破境之心从未如此坚定！',
          effects: { expPct: 0.32, breakBonus: 14, lawExp: 45, lawId: 'space', attrs: { 根骨: 3, 神识: 3 }, contribution: 460, reputation: 65, flag: { 沈兄断剑: true } },
        },
      },
      {
        label: '把玉简交给寨里，为他立碑', hint: '扬同门英名 · 声望与业力大涨',
        outcome: {
          text: '黑风寨虽被人叫作水匪，却也有自己的忠义风骨。全寨弟兄齐聚闸口为沈老三放了千盏河灯，灯火映红了整条旧河。',
          effects: { karma: 40, reputation: 80, contribution: 540, attrs: { 魅力: 3, 道心: 3 }, lawExp: 36, lawId: 'karma' },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_09', title: '夜船借道', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '芦洲水道浓雾锁河，三更时分忽闻一阵清脆却瘆人的铜铃声。前方水面漂着十二盏惨绿灯笼，一名斗笠黑袍的黑风寨引船人正领着十几条不挂旗号的货船缓缓前行，逢船便低声唱喝：\n\n「生船回避，夜船借道——莫回头，莫吹灯，莫问船上装的是什么。」',
    choices: [
      {
        label: '按规矩靠岸，低头等船队过去', hint: '守水路规矩 · 获引船人回礼',
        outcome: {
          text: '水风擦面而过，黑袍引船人经过你的船时略停半息，悄然丢下一枚阴山冥晶碎块：「懂规矩的，走夜路少碰晦气。」',
          effects: { items: ['jiuyou_mingjing'], demon: -8, attrs: { 神识: 2, 道心: 2 } },
        },
      },
      {
        label: '拦下船队，查有没有被拐的活人', hint: '战斗 · 押船打手',
        combat: {
          enemy: 'ghost', displayName: '押船打手',
          win: {
            text: '你跳上货船劈开舱门一看，果然有两个被拐来的凡人孩子塞在舱底！引船人冷哼一声撑船遁走，你把孩子送回了家，功德清气大涨！',
            effects: { expPct: 0.2, karma: 45, reputation: 40, demon: -12, stones: 260 },
          },
          lose: {
            text: '押船打手一拥而上把你打下了水，引船人冷笑着领船队远去，留你在雾里呛得头痛欲裂。',
            effects: { hp: -45, mp: -35, attrs: { 神识: 1 } },
          },
        },
      },
      {
        label: '抛五十灵石，向他讨个护身之物', hint: '消耗 50 灵石 · 购得实用阴符',
        cost: { stones: 50 },
        outcome: {
          text: '引船人接过灵石哑声一笑，抛来一张护心符：「往后在芦洲水上遇着麻烦，亮出它，寨里的人会给几分面子。」',
          effects: { items: ['huxin_fu'], attrs: { 气运: 1 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_10', title: '白骨渡口 · 水寨与古祠', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '中州白骨渡口风云翻卷！一名昔年力战北境魔潮、重伤后隐居的元婴老将被仇家追杀到江边，只剩一口气。黑风寨与青石祠庙竟同时赶到——\n\n黑风寨的黑袍执事要把他接回旧河闸养伤，请他入寨再执一次枪；青石祠庙的庙祝则敲响铜钟，坚称他伤重杀孽也重，该先送回祠里静养！两边隔江对峙，那老将夹在中间，脸色越来越白。',
    choices: [
      {
        label: '喝止两边，让老将自己选', hint: '尊重死者遗愿 · 道心与魅力检定',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 道心: 0.014, 魅力: 0.012 },
          success: {
            text: '老将苦笑抱拳：「北境未平，我还没杀够——愿随黑风寨再执一次枪！」青石祠庙的庙祝闻言叹息退步，黑风寨执事惊异于你的公允，与老将双双赠你重宝！',
            effects: { karma: 40, reputation: 70, items: ['jiuyou_mingjing', 'poxie_fu'], lawExp: 32, lawId: 'karma', attrs: { 道心: 3, 魅力: 3 } },
          },
          fail: {
            text: '两边各有执念，谁都不肯听你调解。推搡之间老将伤口崩裂，没能撑到天亮，令你唏嘘不已。',
            effects: { hp: -40, attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '帮青石祠庙，送老将回祠里', hint: '站在祠庙一边 · 战斗（黑风寨打手头目）',
        combat: {
          enemy: 'corpse_general', displayName: '黑风寨打手头目',
          win: {
            text: '钟声笼罩江面，老将被祠里的人稳稳抬上了船！青石祠庙奉上重谢，正道声望大增！',
            effects: { expPct: 0.24, karma: 50, reputation: 65, demon: -18, items: ['bingxin_dan'] },
          },
          lose: {
            text: '黑风寨的打手凶悍，将你击伤，好在你拖住的这片刻，祠里的人已经把老将抬上了船。',
            effects: { hp: -70, karma: 25, reputation: 25 },
          },
        },
      },
      {
        label: '暗中帮黑风寨把老将带走', hint: '偏向黑风寨 · 得冥晶与法宝，略损业力',
        outcome: {
          text: '你一招惊乱古祠铜钟节奏，黑风寨执事趁势把老将背上船大笑遁走，临行丢来一袋灵石与万魂招煞幡相谢。',
          effects: { stones: 750, items: ['wanhun_fan'], karma: -35, demon: 8 },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_11', title: '黑风寨夜市 · 灯下问故人', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '中元节子夜，黑风水寨破例在临河城外十里孤丘支起一座「问故人灯棚」。棚中只点着一盏惨白长生灯，守棚的老婆子沙哑开口：「凡尘修仙动辄数百年，总有那么一两个早就化作黄土的故人，你临别没来得及说上一句话吧？六百灵石，点一盏溯魂灯，准你隔着阴阳说三句。」',
    choices: [
      {
        label: '花 600 灵石点灯，跟故人说三句话', hint: '消耗 600 灵石 · 尽释尘缘，心魔清零般大减',
        cost: { stones: 600 },
        outcome: {
          text: '灯影摇晃间，那张早已模糊在岁月里的笑脸竟真的朝你轻轻点了点头。三句话毕灯火熄灭，你眼眶微湿却浑身轻松，积郁百年的心魔执念顷刻烟消云散！',
          effects: { demon: -40, attrs: { 道心: 6, 神识: 3 }, breakBonus: 14, lawExp: 35, lawId: 'karma' },
        },
      },
      {
        label: '花 600 灵石，改买一盏古剑修残灯', hint: '消耗 600 灵石 · 务实求道',
        cost: { stones: 600 },
        outcome: {
          text: '残灯青烟里现出三式凌厉绝伦的断空古剑与半缕空间感悟，助你修为与法则齐头并进！',
          effects: { expPct: 0.26, lawExp: 42, lawId: 'space', attrs: { 悟性: 3, 神识: 3 } },
        },
      },
      {
        label: '不点灯，在棚外喝茶看来往的人', hint: '大彻大悟 · 稳增道心与寿元',
        outcome: {
          text: '你看了一夜前来点灯的王侯、剑客与老妪，忽然读懂了长生路上最重的不是孤单，而是记得。',
          effects: { demon: -18, lifespan: 20, attrs: { 道心: 4, 悟性: 2 } },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_c1', title: '闸底水试 · 秋汛开门', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "youming"',
    once: true,
    text: '芦洲旧河闸底下，压着一座前朝修闸时沉下去的石殿。寨里人把闸底那片不见天日的深水叫作「黄泉」，石殿的青铜大门平日埋在淤泥里，只有秋汛退水那一夜才露出来。这是黑风寨历代只有最得信的人才能下去的「闸底试」。\n\n韩彪提着一盏苍白的避水灯立在闸口：「活着下去，再活着上来，你便是黄泉执灯人；上不来，便早些替寨里守闸门吧。」',
    choices: [
      {
        label: '提着避水灯，直接潜进石殿', hint: '神识与道心检定 · 稳执灯火入二关',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 神识: 0.015, 道心: 0.012 },
          success: {
            text: '闸底暗流扑面而来，你掌中的灯却纹丝不动、青光暴涨三尺！两侧的石雕兵俑在灯光里显出一条路，通往殿心的照水殿！',
            effects: { expPct: 0.22, lawExp: 28, lawId: 'space', attrs: { 神识: 3, 道心: 2 }, flag: { 鬼门灯明: true } },
            goto: 'wsa_ym_c2',
          },
          fail: {
            text: '暗流吹熄了半截灯芯，淤泥里伸出无数水草缠住你的脚踝！你强催元神挣断水草，喘息着闯进了照水殿。',
            effects: { hp: -50, mp: -45, attrs: { 神识: 2 }, lawExp: 16, lawId: 'space' },
            goto: 'wsa_ym_c2',
          },
        },
      },
      {
        label: '往灯里加一块阴山冥晶，再进去', hint: '消耗阴山冥晶 · 轻松踏入二关',
        cost: { item: 'jiuyou_mingjing', month: 1 },
        outcome: {
          text: '冥晶化作湛蓝幽火照亮十里黑水，闸底暗流都避开了灯光，你从容游进了石殿深处！',
          effects: { expPct: 0.22, lawExp: 34, lawId: 'space', attrs: { 神识: 3, 悟性: 2 }, flag: { 鬼门灯明: true } },
          goto: 'wsa_ym_c2',
        },
      },
      {
        label: '自觉还不够，先退回去', hint: '稳妥止步 · 错失闸底传承',
        outcome: {
          text: '青铜大门缓缓沉回淤泥。韩彪轻拍你肩头：「这道门，不怕晚，只怕急。」',
          effects: { attrs: { 神识: 2 }, contribution: 140 },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_c2', title: '闸底水试 · 照水古镜', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `照水古镜高悬十丈，幽光照彻你生平一切善恶功过！镜前立着一尊身披冥铁重甲、手持断魂大戟的守殿石将——那是前朝修闸时镇在殿里的机关，开口便如千人齐吼。\n\n${s.flags['鬼门灯明'] ? '你掌中的灯亮如明月，竟将古镜的摄魂威压挡开大半！' : '古镜幽光直照识海深处，勾动你平生一切罪业与恐惧化作实质枷锁！'}\n\n「生人擅闯闸心，先过古镜，再过我手中这杆大戟！」`,
    choices: [
      {
        label: '正面迎战守殿石将', hint: '硬仗 · 守殿石将',
        cost: { month: 1 },
        combat: {
          enemy: 'ghost_king', displayName: '守殿石将',
          win: {
            text: '你一刀劈裂冥铁重甲！石将轰然跪伏，古镜轰鸣着移开，露出殿心悬着一支朱笔的「闸心石台」！',
            effects: { expPct: 0.28, lawExp: 45, lawId: 'space', attrs: { 神识: 4, 根骨: 2 }, flag: { 孽镜伏王: true } },
            goto: 'wsa_ym_c3',
          },
          lose: {
            text: '石将的大戟震裂你的护身光幕，你呕出一口血，却死死托住灯火不灭！石将低吼一声「硬骨头」，退开半步放行。',
            effects: { hp: -80, mp: -50, attrs: { 道心: 3 }, lawExp: 24, lawId: 'space' },
            goto: 'wsa_ym_c3',
          },
        },
      },
      {
        label: '对着古镜，坦白自己一生善恶', hint: '道心与神识检定 · 无愧于心',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 道心: 0.015, 神识: 0.014 },
          success: {
            text: '「善是我做，恶亦我担，何须你这面破镜替我记账！」古镜骤然发出清越鸣响主动让路，石将收戟躬身相送！',
            effects: { expPct: 0.26, demon: -26, lawExp: 50, lawId: 'karma', attrs: { 道心: 5, 神识: 3 }, flag: { 孽镜伏王: true } },
            goto: 'wsa_ym_c3',
          },
          fail: {
            text: '古镜照出几处深藏心结，反震伤你神魂，好在拼尽灵力守住了心神清明，跌跌撞撞闯上闸心石台。',
            effects: { hp: -55, mp: -55, demon: 5, lawExp: 22, lawId: 'karma' },
            goto: 'wsa_ym_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_ym_c3', title: '闸底水试 · 朱笔水账', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `闸心石台上没有人，只有一支凌空旋转的朱笔，和一册空白的水账——前朝河道总督用它记下每一处闸口的水位与生死。${s.flags['孽镜伏王'] ? '朱笔发出清鸣，自己落进你掌心，闸底的黑水竟为你倒流三尺！' : '朱笔微微垂落，等你落下自己的一笔。'}\n\n「生者知死之重，死者念生之贵——这便是黑风水寨最深处的真经。」`,
    choices: [
      {
        label: '拿起朱笔，专修空间之道', hint: '空间法则大成 · 得《太虚挪移经》与称号',
        cost: { month: 2 },
        outcome: {
          text: '笔锋一划，闸底与水面之间的界壁在你眼前宛如薄纸！你浮出旧河闸那天，全寨点灯相迎，尊你为「黄泉执灯」！',
          effects: { expPct: 0.36, lawExp: 90, lawId: 'space', attrs: { 神识: 6, 悟性: 4 }, contribution: 680, reputation: 95, items: ['yujian_xukong', 'xukong_jing'], title: '黄泉执灯', flag: { 黄泉执灯: true } },
        },
      },
      {
        label: '在水账上落笔，专修生死因果', hint: '因果法则与寿元大进 · 得奇珍玉简',
        cost: { month: 2 },
        outcome: {
          text: '你从生死交界处偷得一缕不朽生机，不仅寿元暴涨、神魂愈发凝实，更洞悉万千因果命数！',
          effects: { expPct: 0.34, lawExp: 88, lawId: 'karma', lifespan: 85, demon: -28, attrs: { 神识: 5, 道心: 5 }, contribution: 640, reputation: 90, items: ['yujian_yinguo', 'tiandao_lotus'], title: '黄泉执灯', flag: { 黄泉执灯: true } },
        },
      },
    ],
  },

  /* ========================================================================
   * 十三、散修联盟（sanxiu · 14 节点）
   * 风味：无靠山无月例唯有一条命与自由、互助酒肆、秘境分赃、护镇抗世家、赏金猎盟、逍遥散盟三段链
   * ======================================================================== */
  {
    id: 'wsa_sx_01', title: '散修互助酒肆', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "sanxiu"',
    text: '临河城外西十里的「破碗居」没有大宗的雕梁画栋，只有一块被刀剑砍得坑坑洼洼的榆木悬赏板，和一坛三块下品灵石管够的糙米烧酒。\n\n今夜酒肆挤满了风尘仆仆的散修：墙角一个断了半截小指的炼气老散修正咳嗽着摊开一张发黄兽皮图，压低嗓音吆喝：「青石北坡新塌了个古修洞口，一个人进去十死无生！缺个手脚利索的搭伙，得了东西对半分——谁敢跟我喝这碗壮行酒？」',
    choices: [
      {
        label: '喝完酒，跟老散修搭伙探洞', hint: '气运与神识检定 · 散修拼的就是胆气',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 气运: 0.014, 神识: 0.01 },
          success: {
            text: '洞里果然藏着两头毒蟾与半间完好药室！你们背靠背杀出洞口，老散修居然是个讲信义的硬汉，真的把灵草与灵石一分不差劈成两半！',
            effects: { expPct: 0.18, stones: 340, items: ['lingcao', 'peiyuan_dan'], contribution: 180, attrs: { 气运: 2 } },
          },
          fail: {
            text: '古洞早已塌得只剩半截空石室，还惊动了窝毒蜂蜇得你们满头包，两人回到酒肆对着苦笑又干了两碗糙酒。',
            effects: { hp: -25, attrs: { 根骨: 1 }, contribution: 80 },
          },
        },
      },
      {
        label: '花五十灵石请全场喝酒，打听消息', hint: '消耗 50 灵石 · 结交草莽人脉',
        cost: { stones: 50 },
        outcome: {
          text: '酒肆里顿时哄堂叫好！你一晚听全了青石坡野药点、临河城黑市暗价与避开大宗巡查的野道，比啃三年玉简都管用！',
          effects: { exp: 320, attrs: { 魅力: 2, 悟性: 2 }, reputation: 25, contribution: 140 },
        },
      },
      {
        label: '接一桩没人要的护送药商的活', hint: '踏实跑腿 · 稳赚灵石与经验',
        cost: { month: 1 },
        outcome: {
          text: '大宗弟子嫌赚得少，恶修嫌油水薄，正好便宜了你。一路风餐露宿护着药商平安进城，拿到实在灵石与一瓶回灵丹。',
          effects: { stones: 280, items: ['huiling_dan'], karma: 15, contribution: 150 },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_02', title: '秘境分赃局', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "sanxiu"',
    text: '你们五个互不相识的散修拼死杀出荒谷秘境，躲进一处潮湿岩洞清点战利品。火把摇曳下，石地上只摆着一枚筑基丹、两瓶聚灵丹和八百块灵石，偏偏少了整整两份！\n\n洞里顿时死寂。刚才并肩抗兽的红脸刀客手指已悄悄按上刀柄，瘦猴阵修也暗中捏紧了符纸。散修结伴探险，出洞后的分赃局向来比妖兽更凶险。',
    choices: [
      {
        label: '提议：谁要筑基丹，谁补钱给别人', hint: '魅力与道心检定 · 镇住人心立散修规矩',
        roll: {
          p: 0.58, attrs: { 魅力: 0.014, 道心: 0.012 },
          success: {
            text: '众人愣了一息，竟齐齐松开兵刃点头称善！最急需破境的瘦猴拿走筑基丹、掏空积蓄补了你们一大笔灵石，五人破天荒地没动刀子，反倒结成日后常搭伙的老交情！',
            effects: { stones: 680, contribution: 280, reputation: 40, attrs: { 魅力: 3, 道心: 2 }, items: ['juling_dan'] },
          },
          fail: {
            text: '红脸刀客冷哼一声不买账，抄起筑基丹便想抢跑！一阵混战后大家各自抓了一把散落灵石，就此散伙。',
            effects: { hp: -40, stones: 260, contribution: 90 },
          },
        },
      },
      {
        label: '先打服红脸刀客，由我来分', hint: '硬碰硬 · 战斗（断魂刀客）',
        combat: {
          enemy: 'blade_rogue', displayName: '红脸刀客',
          win: {
            text: '你三招卸掉刀客鬼头刀，踩着他胸口冷声道：「按出力分，谁敢吞并同伙，先过我这关！」其余三人顿时服服帖帖，将头彩筑基丹拱手让给你！',
            effects: { expPct: 0.22, items: ['zhuji_dan'], stones: 480, contribution: 320, reputation: 35 },
          },
          lose: {
            text: '刀客与另一人暗中早有勾结围攻于你，你拼死扯过一瓶聚灵丹跳崖遁走，暗暗记住散修江湖人心险恶。',
            effects: { hp: -60, items: ['juling_dan'], attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '放弃筑基丹，拿点灵石先走', hint: '不贪绝头 · 聪明保命',
        outcome: {
          text: '你退让得痛快，无人拦你。走出三里后听见身后岩洞炸响法术轰鸣，你摸了摸怀里热乎乎的灵石，轻笑一声继续赶路。',
          effects: { stones: 320, items: ['juling_dan'], attrs: { 悟性: 2, 气运: 2 }, contribution: 140 },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_03', title: '护镇抗世家', pool: 'sect', tier: 3, weight: 8, minRealm: 1,
    require: 'sect() == "sanxiu"',
    text: '白沙镇是几百名底层散修好不容易在荒原边缘搭起来的安身坊市，不交大宗门税，彼此守望相助。可今晨镇口却来了二十名骑着灵马的临河世家供奉，一脚踹翻了牌坊！\n\n领头执事居高临下扬起地契：「这片灵脉从今日起归我族管辖！所有野狗散修，要么每月交五成收益当保护费，要么天黑前滚出白沙镇！」镇民与散修们攥紧了锈剑，却没人敢先出头对抗筑基后期的世家强修。',
    choices: [
      {
        label: '第一个站出来，迎战世家供奉', hint: '血战 · 筑基修士（世家供奉）',
        cost: { month: 1 },
        combat: {
          enemy: 'cultivator',
          win: {
            text: '你一招击碎世家供奉锦袍护罩，满镇散修顿时热血沸腾齐声呐喊拔刃！世家骑队见犯了众怒讨不到便宜，灰溜溜夹着尾巴逃回临河城！从此白沙镇奉你为头号客卿！',
            effects: { expPct: 0.22, karma: 35, reputation: 55, contribution: 360, stones: 520, attrs: { 道心: 3, 魅力: 3 }, flag: { 白沙护镇: true } },
          },
          lose: {
            text: '你被供奉打得吐血跌下石阶，可满镇散修被你的血性彻底激醒，数十人一拥而上硬把世家狗腿赶出了镇口！',
            effects: { hp: -65, injury: 1, karma: 30, reputation: 45, contribution: 240, attrs: { 道心: 3 } },
          },
        },
      },
      {
        label: '连夜联络附近散修，结盟对抗', hint: '魅力与悟性检定 · 聚散成势',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 魅力: 0.015, 悟性: 0.012 },
          success: {
            text: '次日黎明，三百名各路散修提着杂牌法器把镇口围得水泄不通！世家执事脸都绿了，赶紧赔笑说「误会一场」连夜撤走！散修联盟雏形由你一手撑起！',
            effects: { reputation: 60, contribution: 380, karma: 30, stones: 450, attrs: { 魅力: 4, 悟性: 2 } },
          },
          fail: {
            text: '散修们向来一盘散沙，大半不肯为了别镇得罪世家。最后大家只能凑钱交了一笔买路灵石暂缓风波。',
            effects: { stones: -180, contribution: 120, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '挖出世家的走私丑闻，交给执法队', hint: '智斗世家 · 滴血不流解镇围',
        outcome: {
          text: '三天后世家大宅自家后院起火，忙着应付正道追查，哪还顾得上吞并白沙镇！镇上老掌柜笑得合不拢嘴，送你一瓶上好疗伤丹与灵石。',
          effects: { contribution: 280, stones: 380, items: ['bixue_dan'], attrs: { 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_04', title: '赏金猎盟', pool: 'sect', tier: 3, weight: 7, minRealm: 1,
    require: 'sect() == "sanxiu"',
    text: '中州各大坊市联名贴出千金红榜：臭名昭著的嗜赤霞邪修修「血蝠道人」连屠三支商队，躲进苍茫山溶洞疗伤。大宗弟子嫌钻毒洞脏手，倒成了散修赏金猎人眼里的肥肉！\n\n三名身怀绝技的散修——一个善追踪的老猎户、一个精毒药的瘸腿女医、一个背巨斧的体修大汉——邀你凑齐四人小队共分赏金。',
    choices: [
      {
        label: '当主攻，带队杀进溶洞', hint: '恶战 · 嗜血蝠妖（血蝠道人本命妖身）',
        cost: { month: 1 },
        combat: {
          enemy: 'blood_bat',
          win: {
            text: '四人配合竟比大宗战阵还要刁钻凶狠！你一击断其妖翼，大汉补斧了结！领回千金红榜后按功平分，你独得一大笔赏金与名声！',
            effects: { expPct: 0.22, stones: 780, reputation: 50, karma: 30, contribution: 340, items: ['bixue_dan'] },
          },
          lose: {
            text: '溶洞狭窄被血蝠声波震伤耳膜，幸亏瘸腿女医撒出解瘴烟掩护四人逃出生天。',
            effects: { hp: -60, items: ['jiexin_dan'], contribution: 130 },
          },
        },
      },
      {
        label: '不进洞，在洞口设陷阱熏他出来', hint: '悟性与神识检定 · 低损领赏',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.014, 神识: 0.012 },
          success: {
            text: '浓烟灌进溶洞，血蝠道人呛得一头冲出洞口正中巨网与火阵，连大招都没放出便束手就擒！四人欢天喜地进城领赏大醉三日！',
            effects: { stones: 720, contribution: 320, karma: 25, attrs: { 悟性: 3 }, reputation: 45 },
          },
          fail: {
            text: '血蝠道人另掘了后洞逃之夭夭，只留下一窝发臭蝠粪，四人白忙活了半个月。',
            effects: { contribution: 90, attrs: { 神识: 2 } },
          },
        },
      },
      {
        label: '觉得大汉不可靠，不入伙', hint: '散修直觉 · 谨慎避险小赚一笔',
        outcome: {
          text: '果然！半月后听说那支小队分赏时内讧死了两个。而你早在外围顺手摸走了血蝠道人埋在枯树下的一小箱赃款灵石。',
          effects: { stones: 420, attrs: { 神识: 2, 气运: 2 }, contribution: 150 },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_05', title: '摆摊易物', pool: 'sect', tier: 2, weight: 8, minRealm: 0,
    require: 'sect() == "sanxiu"',
    text: '临河城外十里的「鬼灯夜集」专门供没钱租坊市铺面的散修席地摆摊。你铺开一块破油布，摆出几捆山草与闲置杂物，隔壁摊主是个缺了门牙的老散修，正愁眉苦脸地叫卖三块黑漆漆的奇异矿石与半卷被虫蛀了边角的旧功法。\n\n老散修瞥了你一眼：「小友，大宗弟子眼高于顶看不上咱这破烂。咱俩以物易物，或者拿一两百灵石捡个漏？」',
    choices: [
      {
        label: '用神识看过，花 180 灵石买下', hint: '消耗 180 灵石 · 气运与神识检定捡大漏',
        cost: { stones: 180 },
        roll: {
          p: 0.62, attrs: { 气运: 0.015, 神识: 0.012 },
          success: {
            text: '刮掉外面一层黑泥，里面竟是一块上好玄铁与一卷完好无损的《黄庭养气简》！你激动得心跳加速，散修夜集果然卧虎藏龙！',
            effects: { items: ['xuantie', 'yujian_yangshen'], attrs: { 气运: 2 }, contribution: 140 },
          },
          fail: {
            text: '回去一洗才发现矿石只是普通乌铁，旧卷缺了最关键的运功口诀，倒也练了回眼力。',
            effects: { attrs: { 悟性: 2 }, contribution: 60 },
          },
        },
      },
      {
        label: '帮两个摊子一起吆喝卖货', hint: '魅力检定 · 练就坊市营生本事',
        roll: {
          p: 0.6, attrs: { 魅力: 0.015, 气运: 0.01 },
          success: {
            text: '你三寸不烂之舌把几株寻常山草夸出花来，连路过的世家仆役都爽快买单！散摊时你数着鼓囊囊的灵石袋，老散修塞给你一张神行符当谢礼！',
            effects: { stones: 460, items: ['shenxing_fu'], attrs: { 魅力: 2 }, contribution: 160 },
          },
          fail: {
            text: '吆喝得嗓子冒烟也没几个冤大头上钩，只勉强卖出了几十块灵石填饱肚子。',
            effects: { stones: 60, attrs: { 魅力: 1 }, contribution: 70 },
          },
        },
      },
      {
        label: '用一株百年灵草换他的保命笔记', hint: '消耗百年灵草 · 稳涨见识与修为',
        cost: { item: 'lingcao' },
        outcome: {
          text: '老散修感动不已，把一本写满荒野避妖、辨毒、假死脱身诀窍的油纸册子郑重交给你。翻完一遍，你的修为与气运悄然见长！',
          effects: { exp: 380, attrs: { 气运: 2, 悟性: 2 }, contribution: 150 },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_06', title: '散修义诊与换丹', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "sanxiu"',
    text: '没有宗门丹堂撑腰，散修冲关破境最难的就是凑齐一颗筑基丹或凝丹散。五名常在白沙镇碰头的老散修凑在一起，把各自压箱底的千年灵草、妖兽内丹全摊在木桌上，打算合资请一位路过的青崖宗隐世老丹师开一炉宝丹。\n\n然而开炉灵材还差最后一味灵石与护炉人手，老丹师脾气古怪：「药材凑齐，还须找个信得过的人守炉七日——炸炉风险大伙平摊，成丹按股分！」',
    choices: [
      {
        label: '出 360 灵石入股，亲自守炉七天', hint: '消耗 360 灵石 · 悟性与气运检定',
        cost: { stones: 360, month: 1 },
        roll: {
          p: 0.62, attrs: { 悟性: 0.012, 气运: 0.014 },
          success: {
            text: '七日炉开，竟罕见地一次凝出六枚浑圆饱满的凝丹散！五名老散修喜极而泣跪谢苍天，分你最亮的一枚成丹与老丹师随手传下的控火诀窍！',
            effects: { items: ['jiejin_dan'], lawExp: 26, lawId: 'pill', contribution: 340, reputation: 45, attrs: { 气运: 2, 悟性: 2 } },
          },
          fail: {
            text: '第五日地火微偏，成丹只得两枚残次聚灵丹。众散修叹了口气仍按约分给你一瓶，没人埋怨半句——这便是散修的命。',
            effects: { items: ['juling_dan'], contribution: 160, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '免费帮忙护炉，不要主丹', hint: '仗义疏财 · 业力与人望暴涨',
        cost: { month: 1 },
        outcome: {
          text: '七日里你独自击退两波闻香摸来的窃贼，众散修感激不尽，不仅送你大还丹与清心丹，更在白沙镇立誓日后你有难必倾力相助！',
          effects: { karma: 45, reputation: 60, contribution: 380, items: ['dahuan_dan', 'qingxin_dan'], attrs: { 魅力: 3, 道心: 2 } },
        },
      },
      {
        label: '帮老丹师改风道，换他指点炼丹', hint: '偷师丹道 · 悟性与法则成长',
        cost: { month: 1 },
        outcome: {
          text: '老丹师没想到草莽散修里还有这等灵慧之人，欣然留你喝茶聊丹半月，让你省去数年摸索之苦！',
          effects: { expPct: 0.2, lawExp: 32, lawId: 'pill', attrs: { 悟性: 3 }, contribution: 220 },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_07', title: '无门之耻与傲骨', pool: 'sect', tier: 3, weight: 7, minRealm: 2,
    require: 'sect() == "sanxiu"',
    text: '中州灵脉大开，一家名门大宗的外事管事巡查坊市时看中了你的修为与根骨，摇着折扇满脸施舍地抛来一块外门杂役玉牌：「散修终究是野路子，没功法没靠山，走到头也就这点出息。跪下磕三个头、交出你一半身家当拜师礼，本管事破例赏你一个扫山杂役名额！」\n\n茶楼里十几名散修听得齐齐停下筷子，目光复杂地看着你。',
    choices: [
      {
        label: '把玉牌踢回去：「你家山门太小。」', hint: '不屈傲骨 · 战斗（挑衅护卫：孤鸿剑修同阶）',
        combat: {
          enemy: 'sword_rogue', displayName: '大宗护卫',
          win: {
            text: '三招击溃管事护卫，全楼散修轰然拍案叫绝！管事脸色铁青落荒而逃，你大笑买单请全楼共饮，散修自由风骨响彻坊市！',
            effects: { expPct: 0.24, reputation: 70, contribution: 420, demon: -18, attrs: { 道心: 5, 气运: 2 } },
          },
          lose: {
            text: '大宗护卫法宝精良将你震退撞翻茶桌，你擦去嘴角血丝却笑得更狂：「今日我记住了，他日我亲自上你山门还礼！」满楼散修起立扶你，敬意更甚！',
            effects: { hp: -70, reputation: 45, contribution: 260, attrs: { 道心: 4 } },
          },
        },
      },
      {
        label: '说「道不同不相为谋」，起身离开', hint: '宠辱不惊 · 道心与心境双修',
        outcome: {
          text: '管事一拳打在棉花上讪讪收起玉牌。茶楼角落一名隐世的结丹老散修朝你举杯致敬，顺手塞给你一枚私藏的聚灵阵符：「不气不馁，散修最珍贵的就是这副清醒骨头。」',
          effects: { items: ['juling_zhenfu'], demon: -14, attrs: { 道心: 4, 悟性: 2 }, contribution: 240 },
        },
      },
      {
        label: '反过来说要花钱雇他跑腿', hint: '魅力与气运检定 · 满堂爆笑扬名',
        roll: {
          p: 0.56, attrs: { 魅力: 0.015, 气运: 0.012 },
          success: {
            text: '一句话惹得满楼散修笑倒一片，把那趾高气扬的管事臊得满脸通红抱头鼠窜！你这句话传遍中州茶馆，声望暴涨！',
            effects: { reputation: 65, contribution: 320, attrs: { 魅力: 4, 气运: 2 }, stones: 300 },
          },
          fail: {
            text: '管事恼羞成怒甩出一道法术震翻你的茶碗扬长而去，虽出了口恶气也差点挨打。',
            effects: { hp: -25, reputation: 25, contribution: 140 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_08', title: '老散修遗匣', pool: 'sect', tier: 4, weight: 6, minRealm: 3,
    require: 'sect() == "sanxiu"',
    text: '荒原客栈里，曾与你共饮过几回浊酒的独眼老散修陈九终于熬到了寿元大限。他没有宗门收尸，也没有子孙披麻，临终前笑着把一只满是刀痕的黑铁匣推进你怀里。\n\n「老头子修了一百八十年，连元婴边都没摸到，可走遍了五域八大灵域，没给任何人磕过一次头，值了！」老陈闭眼前轻声道，「匣子里是我一辈子攒的逃命符、藏宝图和散修杂学，别让大宗那帮老爷糟蹋了。」',
    choices: [
      {
        label: '安葬老陈，再打开铁匣', hint: '薪火相传 · 得遁符、法宝与巨额气运',
        cost: { month: 1 },
        outcome: {
          text: '铁匣打开，里头整整齐齐码着一张缩地成寸符、一瓶养神玉清丹、两千块攒了一辈子的碎灵石，以及一本写满血泪智慧的《散修百活录》！你迎着落日仰头干杯，接过了这份自由却沉重的薪火。',
          effects: { expPct: 0.3, stones: 2000, items: ['suodi_fu', 'yangshen_dan'], lawExp: 45, lawId: 'space', karma: 40, demon: -20, attrs: { 气运: 4, 道心: 4 }, contribution: 520 },
        },
      },
      {
        label: '把一半灵石和秘闻捐给散修互助堂', hint: '大义传灯 · 声望、业力与道心飞跃',
        cost: { month: 1 },
        outcome: {
          text: '老陈一生最恨大宗垄断传承，你把他的《散修百活录》抄录百份免费贴满散修酒肆！无数底层散修因此多了一条活命路，五域散修从此尊你为精神领袖！',
          effects: { expPct: 0.26, stones: 1000, karma: 65, reputation: 90, contribution: 600, demon: -25, attrs: { 魅力: 5, 道心: 4 }, items: ['suodi_fu'] },
        },
      },
      {
        label: '按匣里的草图，替老陈去探险地', hint: '以冒险送老友 · 战斗（古修机关傀儡）',
        cost: { month: 1 },
        combat: {
          enemy: 'ancient_puppet',
          win: {
            text: '你击碎秘窟守卫傀儡，替老陈推开了那扇他梦了一辈子的古修石门！门后一枚稀世法则残片与长生灵果静静等候有缘人！',
            effects: { expPct: 0.32, items: ['faze_canpian', 'yanshou_dan'], lawExp: 48, lawId: 'chaos', reputation: 70, contribution: 540 },
          },
          lose: {
            text: '古傀儡凶猛异常将你震出石窟，你擦血一笑：果然是老陈敢挑的硬骨头，等境界高了再替他来拆！',
            effects: { hp: -75, stones: 600, attrs: { 根骨: 3 } },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_09', title: '散修集市 · 野路消息', pool: 'world', tier: 2, weight: 7, minRealm: 1,
    text: '三岔古道旁的枯槐树下，几十名无门无派的散修撑起破布篷组成了一日一散的「露水集」。这里没有大宗巡逻，也没人问你出身正邪，从妖兽碎骨到残缺地图什么都有人摆出来换灵石。\n\n一个戴着斗笠的散修客正压低声音兜售三条刚打听来的五域绝密风声。',
    choices: [
      {
        label: '花 150 灵石买下三条消息', hint: '消耗 150 灵石 · 稳获机缘与实用符箓',
        cost: { stones: 150 },
        outcome: {
          text: '野路消息虽粗俗却极其管用！你不仅摸清了附近秘境的避险路线，还低价捡到一张神行符与一瓶培元丹。',
          effects: { items: ['shenxing_fu', 'peiyuan_dan'], attrs: { 气运: 2, 神识: 1 }, exp: 280 },
        },
      },
      {
        label: '免费指点几个卡关的小散修', hint: '结善缘 · 业力、魅力与声望双收',
        outcome: {
          text: '几个小散修听得如获至宝，临散场凑出两株刚挖的新鲜百年灵草硬塞给你：「前辈不嫌俺们出身野，这点山货务必收下！」',
          effects: { karma: 30, reputation: 35, items: ['lingcao', 'lingcao'], attrs: { 魅力: 2, 道心: 2 } },
        },
      },
      {
        label: '盯住集市里的扒手，当场抓贼', hint: '战斗 · 采药黑修',
        combat: {
          enemy: 'herb_thief',
          win: {
            text: '你一脚踹翻偷袋黑修，满集市散修拍手叫好，摊主们豪爽凑出灵石谢你仗义出手！',
            effects: { stones: 340, karma: 25, reputation: 35, expPct: 0.16 },
          },
          lose: {
            text: '黑修撒了一把石灰迷眼逃窜，好在被你一掌逼得丢下了大半偷来的钱袋。',
            effects: { hp: -25, karma: 15, stones: 120 },
          },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_10', title: '大宗封山 · 散修争脉', pool: 'world', tier: 4, weight: 6, minRealm: 2,
    text: '中州西岭地壳隆起，竟喷涌出一条无主上品灵脉！消息才传开三天，三家名门大宗便联手立起百里禁制石碑封死山谷，宣称「无籍散修擅入者格杀勿论」。\n\n石碑外已经聚起上千名怒火中烧的散修联盟好手，高喊着「天地灵脉本无主，凭什么你们大宗吃肉连汤都不让散修喝！」眼看一场大宗与散修联盟的血腥冲突一触即发！',
    choices: [
      {
        label: '帮散修，带头破开封山禁制', hint: '对抗垄断 · 悟性与道心检定',
        cost: { month: 1 },
        roll: {
          p: 0.56, attrs: { 悟性: 0.014, 道心: 0.012 },
          success: {
            text: '你一眼看破禁制东南死角，率百名散修齐攻一点轰开缺口！大宗见群情难遏只得妥协划出外围三成灵脉供散修轮流吐纳，全场千人齐声高呼你的名号！',
            effects: { expPct: 0.26, reputation: 80, karma: 35, stones: 750, attrs: { 道心: 3, 魅力: 3 }, items: ['juling_dan'] },
          },
          fail: {
            text: '封山禁制反震极其凶猛，震得你虎口裂血退回人群，好在大宗也忌惮冲突扩大，最终稍微放宽了外山准入。',
            effects: { hp: -60, reputation: 35, attrs: { 道心: 2 } },
          },
        },
      },
      {
        label: '居中调停：大宗占主脉，散修分外脉', hint: '魅力检定 · 止血争名利双收',
        roll: {
          p: 0.58, attrs: { 魅力: 0.015, 悟性: 0.01 },
          success: {
            text: '大宗省了镇压血耗，散修得了实实在在的灵气机缘！两方代表竟同时向你抱拳致谢，各赠重礼！',
            effects: { stones: 900, reputation: 70, karma: 40, items: ['qiannian_lingcao', 'dahuan_dan'], attrs: { 魅力: 3 } },
          },
          fail: {
            text: '双方早结深怨，两头都不买你的账，骂你和稀泥，只得黯然退场。',
            effects: { attrs: { 悟性: 2 } },
          },
        },
      },
      {
        label: '趁乱从后山暗洞溜进去吸灵气', hint: '不问是非 · 独吞机缘，修为暴涨',
        cost: { month: 1 },
        outcome: {
          text: '外面吵得震天响，你独自在暗洞里畅快鲸吞了整整半月无主上品灵气，神清气爽悄悄溜走！',
          effects: { expPct: 0.3, attrs: { 气运: 3 }, lawExp: 24, lawId: 'chaos' },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_11', title: '逍遥酒约 · 论自由', pool: 'world', tier: 4, weight: 6, minRealm: 3,
    text: '南泽大泽绝壁老松下，一名背着破葫芦、穿着洗白麻衣的元婴老散修正自斟自饮，笑看远方天际御剑而过的宗门大舰。\n\n他朝路过的你晃了晃酒葫芦：「大宗门有灵脉有靠山，可你看看他们——长老发话就得去拼命，盟约一签就得站队，连爱谁恨谁都要过戒律堂。来，喝一口野酒，说说你修仙图的是长生大位，还是图个想去哪就去哪的痛快？」',
    choices: [
      {
        label: '接过酒：「能管住我的只有我自己。」', hint: '意气相投 · 获逍遥老散修倾囊相授',
        cost: { month: 1 },
        outcome: {
          text: '老散修抚掌狂笑，笑声惊起满崖海鸥！二人对饮至月上中天，他随手在松皮上刻下三道自由无拘的混沌遁法与缩地真意，飘然踏浪而去！',
          effects: { expPct: 0.26, lawExp: 45, lawId: 'space', demon: -22, attrs: { 气运: 4, 道心: 4 }, items: ['suodi_fu'] },
        },
      },
      {
        label: '「自由要靠实力守，请前辈赐教。」', hint: '以战会友 · 孤鸿剑修（压境老散修）',
        combat: {
          enemy: 'sword_rogue',
          win: {
            text: '三招过后酒葫芦毫发无损，老散修眼中亮起惊叹光芒：「好本事！有这份拳头，天下确实随你去！」赠你一瓶珍藏元婴灵露！',
            effects: { expPct: 0.3, items: ['ningying_dan'], reputation: 65, attrs: { 根骨: 3, 悟性: 3 } },
          },
          lose: {
            text: '老散修仅凭一根松枝便点破你三处破绽，却大笑着拍去你肩头尘土，塞给你一壶增寿仙酿。',
            effects: { hp: -55, lifespan: 18, attrs: { 悟性: 4 } },
          },
        },
      },
      {
        label: '「心自在，在宗门里也一样自由。」', hint: '圆融超脱 · 混沌法则与道心齐进',
        outcome: {
          text: '老散修怔了半晌，缓缓举起酒葫芦向你一敬：「是我着相了。大隐隐于市，大自在不在无门，而在无缚。」',
          effects: { expPct: 0.24, lawExp: 42, lawId: 'chaos', demon: -20, attrs: { 道心: 5, 悟性: 3 } },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_c1', title: '逍遥散盟 · 荒原聚义', pool: 'sect', tier: 4, weight: 7, minRealm: 2,
    require: 'sect() == "sanxiu"',
    once: true,
    text: '北境魔潮与正道大宗圈地夹击之下，中州数万无门散修眼看再无容身之所！白沙镇外百里荒原，三百名来自五湖四海的散修头领今夜燃起百堆篝火，推举一位能镇住场子、又绝不骑在兄弟头上的「逍遥散盟」旗主！\n\n篝火映红一张张风霜脸庞，一名独臂老散修把一面以破道袍缝成的「天地为宗」大旗插在你身前：「{name}，你一路走来没背弃过散修傲骨！这面破旗重逾千斤——你敢不敢扛？」',
    choices: [
      {
        label: '拔起大旗，答应当这个旗主', hint: '魅力与道心检定 · 聚义荒原启三关',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 魅力: 0.014, 道心: 0.012 },
          success: {
            text: '三百散修齐齐摔碗高呼！篝火连天彻夜不熄，散修们头一次不再是任人揉捏的一盘散沙——可黎明未至，山岗之外已亮起密密麻麻的敌宗合围火把！',
            effects: { expPct: 0.2, reputation: 65, contribution: 320, attrs: { 魅力: 3, 道心: 3 }, flag: { 荒原聚义: true } },
            goto: 'wsa_sx_c2',
          },
          fail: {
            text: '几名刺头散修高声质疑你资历尚浅，争吵未休之际，山岗外却骤然射来数道大宗清剿令箭，众人瞬间被迫背靠背迎敌！',
            effects: { reputation: 25, contribution: 140, attrs: { 道心: 2 } },
            goto: 'wsa_sx_c2',
          },
        },
      },
      {
        label: '花 600 灵石买丹药阵盘分给大家', hint: '消耗 600 灵石 · 财散人聚入二关',
        cost: { stones: 600, month: 1 },
        outcome: {
          text: '「空口大义不如实在灵丹！」众人见你如此敞亮豪气，顿时心悦诚服齐认大旗！然而大宗与世家联军已在荒原外围收紧铁网！',
          effects: { reputation: 70, contribution: 360, attrs: { 魅力: 4, 气运: 2 }, flag: { 荒原聚义: true } },
          goto: 'wsa_sx_c2',
        },
      },
      {
        label: '笑着婉拒，一个人走了', hint: '彻底逍遥 · 错失散盟传承',
        outcome: {
          text: '你摆摆手喝干最后一碗烈酒消失在荒原夜风里，虽未成一方霸主，却守住了最纯粹的孤身自在。',
          effects: { demon: -16, attrs: { 气运: 3 }, lifespan: 15 },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_c2', title: '逍遥散盟 · 破围立旗', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `荒原四面杀声震天！几家唯恐散修坐大的贪婪世家竟勾结北境劫修组成围剿联军，由一名元婴级血衣剑尊领衔，狂笑喝道：「一群无根野草也配开盟立旗？今夜把你们连同这面破布一起烧成灰！」\n\n${s.flags['荒原聚义'] ? '三百散修齐声怒吼结成野战乱阵死死护住你两侧，气势竟丝毫不输名门大宗！' : '营地仓促遇袭阵脚微乱，全凭你一人高举大旗稳住生死一线！'}`,
    choices: [
      {
        label: '扛着大旗，亲自迎战敌方首领', hint: '巅峰血战 · 血衣剑尊',
        cost: { month: 1 },
        combat: {
          enemy: 'crimson_sword',
          win: {
            text: '破旗卷碎漫天血剑！你当着数千双眼睛一举重创血衣剑尊，联军主帅胆寒溃逃！荒原篝火重燃，散修联盟彻底在五域立住了血火威名！',
            effects: { expPct: 0.3, reputation: 85, contribution: 500, lawExp: 45, lawId: 'chaos', attrs: { 根骨: 3, 道心: 4 }, flag: { 荒原破围: true } },
            goto: 'wsa_sx_c3',
          },
          lose: {
            text: '你浑身浴血大旗却始终未倒！三百散修红着眼齐齐引爆珍藏符箓炸退联军，硬生生把你背出了重围，保住了这面不屈旗帜！',
            effects: { hp: -85, reputation: 55, contribution: 300, attrs: { 道心: 4 }, lawExp: 24, lawId: 'chaos' },
            goto: 'wsa_sx_c3',
          },
        },
      },
      {
        label: '让散修分散开，去烧敌人粮草', hint: '悟性与气运检定 · 散修神兵法',
        cost: { month: 1 },
        roll: {
          p: 0.58, attrs: { 悟性: 0.015, 气运: 0.014 },
          success: {
            text: '「跟大宗拼正面那是傻子！」三百散修如群狼散入黑夜，一夜烧光联军七座辎重营！联军不战自乱仓皇退兵，五域从此再不敢小觑野路散修！',
            effects: { expPct: 0.28, reputation: 80, contribution: 480, stones: 1200, lawExp: 45, lawId: 'space', attrs: { 悟性: 4, 气运: 3 }, flag: { 荒原破围: true } },
            goto: 'wsa_sx_c3',
          },
          fail: {
            text: '联军反扑凶猛截住你率领的诱饵小队，一番死战负伤才勉强突围与大队汇合。',
            effects: { hp: -65, contribution: 240, lawExp: 22, lawId: 'space' },
            goto: 'wsa_sx_c3',
          },
        },
      },
    ],
  },
  {
    id: 'wsa_sx_c3', title: '逍遥散盟 · 天地为宗', pool: 'branch', tier: 5, weight: 0,
    text: (s) => `晨光照亮硝烟散尽的百里荒原，那面补丁摞补丁的「天地为宗」大旗迎风猎猎作响。\n\n${s.flags['荒原破围'] ? '天际竟有万千无形红尘愿力汇成清风拂过你周身——那不是某座仙山灵脉的馈赠，而是五域亿万无门无派、却依然不肯向命运低头的普通修士共同燃起的气运星火！' : '幸存的散修们围拢在破旗之下举起残缺酒碗，脸上满是浴火重生的倔强笑意。'}\n\n从此五域十三宗的格局里，真正多了一席属于自由散修的天地！`,
    choices: [
      {
        label: '融合各家杂学，自创混沌之道', hint: '混沌法则大成 · 全能成长、悟道果与称号',
        cost: { month: 2 },
        outcome: {
          text: '无门无派，便以天下万法为师！剑、丹、阵、符、遁五脉野路真意在你体内融作混沌清光！五域散修共尊你为「逍遥散盟主」！',
          effects: { expPct: 0.38, lawExp: 92, lawId: 'chaos', attrs: { 气运: 6, 悟性: 5, 道心: 4 }, contribution: 700, reputation: 100, items: ['dao_fruit', 'qiankun_jie'], title: '逍遥散盟主', flag: { 逍遥盟主: true } },
        },
      },
      {
        label: '定下规矩：来去自由，有难同当', hint: '空间法则与气运登峰 · 得太虚宝典与缩地符',
        cost: { month: 2 },
        outcome: {
          text: '你不设戒律堂、不收一分贡税，只留一盏荒原互助长明灯！从此五域八大灵域处处皆是你的耳目与落脚点，天高海阔任你纵横！',
          effects: { expPct: 0.35, lawExp: 88, lawId: 'space', lifespan: 60, demon: -30, attrs: { 气运: 7, 魅力: 5, 神识: 3 }, contribution: 650, reputation: 100, stones: 3200, items: ['suodi_fu', 'yujian_xukong'], title: '逍遥散盟主', flag: { 逍遥盟主: true } },
        },
      },
    ],
  },
];
