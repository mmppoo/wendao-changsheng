/**
 * 出身归来里程碑（v8.2 · 宁朝五域）：
 * 十一种经典网文开局的「风水轮流转 · 归来打脸」专属剧情。
 * 每世在走出两年停滞、踏入筑基（realm >= 1）后由 ORIGIN_COMEBACK_TRIGGERS 自动触发一次，
 * 直接呼应对应出身开局第一幕（origin_openings.js）中的轻慢、背叛或旧缘。
 *
 * 严格遵循宁朝五域专名与十境称谓（结丹、修行界），不含任何旧世界禁用词。
 */

// 这几段开场里，对方一眼看出你的真实修为
const REVEALS = new Set(['fallen_clan', 'royal', 'merchant', 'orphan', 'scholar', 'hunter', 'wanderer', 'demon_child', 'artifact_spirit', 'outsider']);
const cb = (originId, title, text, choices) => ({
  id: `cb_${originId}`,
  revealsRealm: REVEALS.has(originId),
  title,
  pool: 'story',
  once: true,
  tier: 3,
  weight: 0,
  text,
  choices,
});

export const ORIGIN_COMEBACK_EVENTS = [
  /* ===================== 1. 没落仙族 · 退婚流 ===================== */
  cb(
    'fallen_clan',
    '归来 · 河洛旧约，再无废人',
    (s) => `重过临河东市时，你在临街茶楼二层撞见了熟人。临窗雅席摆着精致茶点，主位坐的正是当年拍着退婚书登门的河洛支脉管事，下首赔笑的则是那两位急着划清界限的族亲。\n\n管事端茶抬眼，先认出你的眉目，奚落的话才滚到嘴边便硬生生卡住了。他身侧那名筑基供奉神识掠过你周身，脸色一沉，压声提醒：「管事慎言，这位已是{realm}，${(s.char?.realm || 0) <= 1 ? '与我同境' : '修为更在我之上'}。」\n\n青瓷茶盖「啪」地滑落桌面。雅间静得只剩江风穿窗，再没人提起当年「经脉废尽」四个字。`,
    [
      {
        label: '拍案讨说法，跟河洛供奉过招',
        hint: '正面清算 · 击败护道供奉，让河洛支脉当众赔礼',
        combat: {
          enemy: 'cultivator',
          displayName: '河洛门阀护道供奉',
          scaleMult: 0.78,
          win: {
            text: '不过三合，你一记真元震脱护道供奉手中长剑，剑锋斜斜钉进屋梁，余震未歇。\n\n你转向僵在椅上的河洛管事：「当年拿一百块碎灵石拍在我家供桌上，说我配不上玄衡宗门槛。如今我已入{realm}，这笔体面账，该怎么算？」\n\n管事额头见汗，哪还顾得上门阀架子，忙双手捧出赔罪灵石与一瓶聚灵丹，当着满楼茶客躬身认错。下首那两位族亲低着头盯着鞋尖，连大气也不敢喘。',
            effects: {
              stones: 420,
              items: ['juling_dan'],
              reputation: 85,
              expPct: 0.2,
              attrs: { 道心: 2, 根骨: 2 },
              title: '莫欺少年',
              flag: { 流派归来_fallen_clan: true },
              counter: { faceslap_wins: 1, origin_comeback: 1 },
            },
            log: '临河茶楼当众折服河洛支脉管事与供奉',
          },
          lose: {
            text: '那护道供奉在筑基境浸淫多年，招数老辣，硬生生逼退你两步。你稳住下盘，收气而立：「我才入{realm}，河洛门阀便要靠老辈供奉撑场。来日玄衡山下再会，看你们还能挡几回。」\n\n管事脸色发青，再不敢多吐半字，丢下茶钱便领人匆匆下楼。',
            effects: {
              hp: -25,
              reputation: 35,
              attrs: { 道心: 2 },
              flag: { 流派归来_fallen_clan: true },
              counter: { origin_comeback: 1 },
            },
            log: '与河洛护道供奉交锋，立威而归',
          },
        },
      },
      {
        label: '当面说清：旧约早翻篇了',
        hint: '各走各路 · 境界已别，懒得再费口舌',
        outcome: {
          text: '你走到案前，屈指在桌角那本旧账上敲了敲。\n\n「当年百块碎灵石的体面，我不稀罕讨回来。攀高枝也好，躲是非也罢，往后你们守着河洛支脉的门庭，我走我{realm}往上的道途，两不相干。」\n\n说完转身下楼。茶盏里的热气散了半晌，桌边几人仍僵坐着，谁也没敢出声。',
          effects: {
            reputation: 75,
            expPct: 0.18,
            attrs: { 道心: 3, 悟性: 1 },
            flag: { 流派归来_fallen_clan: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '从容了断河洛退婚旧怨，道心澄明',
        },
      },
      {
        label: '坐下来谈，让管事拿出赔礼',
        hint: '借势收利 · 从河洛支脉手里割下一块肥肉',
        outcome: {
          text: '你既未拍案也未动气，径直在管事对面落座，不紧不慢提起了当年退婚书上的措辞，顺带点出河洛支脉近来在临河城采买灵药时几处见不得光的地方。\n\n管事听出弦外之音，鬓角渗出冷汗，不敢敷衍半句。一盏茶工夫后，他亲笔签下让利文书，又把随身的五百灵石、一株千年灵草和一瓶培元丹推到你手边，只求日后行个方便。',
          effects: {
            stones: 500,
            items: ['qiannian_lingcao', 'peiyuan_dan'],
            reputation: 45,
            attrs: { 悟性: 2, 神识: 1 },
            flag: { 流派归来_fallen_clan: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '迫使河洛支脉管事让利赔礼',
        },
      },
    ],
  ),

  /* ===================== 2. 寒门山村子 · 凡人流 ===================== */
  cb(
    'farmer',
    '归来 · 槐下故道，再遇恶客',
    '回青石镇办事，你顺脚重走了一趟村外旧山道。日头斜挂在老槐树梢，林子里忽然传出喝骂与求饶声。\n\n拨开荆棘一看，两名背着宽背刀的蒙面恶修正堵着几个采药山民强抢灵草，旁边指点谁家有存货的，竟是当年拿田租刁难你家的势利里正。细瞧那恶修头目的身架与佩刀，正是当年在村口追杀受伤剑修的那伙余党。\n\n你一身粗布旧袍，里正压根没瞧出你已是{realm}修士，扯着嗓子朝恶修赔笑：「大爷，这人也是村里出来的穷种，早年连引气都费劲，兜里准藏着卖药钱。」',
    [
      {
        label: '不再装了，出手收拾恶修',
        hint: '正面清算 · 击败当年搜山恶修头目，护下乡邻',
        combat: {
          enemy: 'blade_rogue',
          displayName: '昔日搜山蒙面恶修',
          scaleMult: 0.76,
          win: {
            text: '恶修头目举刀劈落，被你凝实的{realm}真元迎面震断刀锋，整个人倒跌出去，接连撞折两棵老松。\n\n林道骤然静了下来。那势利里正腿一软，扑通跪进枯叶堆里，改口喊起了「仙师饶命」。你收走恶修身上的赃物，扶起惊魂未定的山民：「往后这片山林的规矩，别再由这等烂人定。」',
            effects: {
              stones: 380,
              items: ['juling_dan'],
              reputation: 75,
              karma: 15,
              attrs: { 根骨: 2, 道心: 2 },
              title: '寒门潜龙',
              flag: { 流派归来_farmer: true },
              counter: { faceslap_wins: 1, origin_comeback: 1 },
            },
            log: '青石山道斩除旧日搜山恶修，震慑势利里正',
          },
          lose: {
            text: '恶修头目见势不妙，拼死使出一记阴招划破你衣袖，趁着林间烟瘴仓皇逃窜。里正亲眼见你能与恶修硬拼，吓得磕头如捣蒜，乖乖掏出私藏的碎灵石赔罪，赌咒再不敢克扣山民半分。',
            effects: {
              hp: -25,
              stones: 180,
              reputation: 35,
              attrs: { 道心: 2 },
              flag: { 流派归来_farmer: true },
              counter: { origin_comeback: 1 },
            },
            log: '击退山道恶修，救下采药山民',
          },
        },
      },
      {
        label: '放出灵压吓退恶修，救人就走',
        hint: '点到即止 · 护下乡邻，不与凡俗旧怨纠缠',
        outcome: {
          text: '你没多废话，踏前半步，将{realm}的灵压沉沉压向山道。林间风声一滞，蒙面恶修虎口震裂，宽背刀叮当坠地；一旁的里正脸色惨白，一屁股坐进泥土里，连话都说不利索。\n\n你朝呆住的山民点点头：「天快黑了，回镇上去罢。」转身沿旧道远去，背后许久无人敢起身。',
          effects: {
            reputation: 70,
            karma: 18,
            expPct: 0.18,
            attrs: { 道心: 3, 悟性: 1 },
            flag: { 流派归来_farmer: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '以威压惊退山道恶修，救下乡邻',
        },
      },
      {
        label: '先装怂稳住他们，套出赃物藏处',
        hint: '暗中收网 · 摸清窝点，把赃物全端走',
        outcome: {
          text: '你照旧摆出乡下寒门后生怯生生的模样，借着递干粮的空当封住恶修退路，又三两句从吓破胆的里正嘴里撬出了他们囤货的暗洞。\n\n半个时辰后，恶修被麻绳捆实扔在官道石碑下，你则摸空了山洞里的灵石袋，顺手收走一株百年灵草、一株千年灵草和一瓶疗伤丹，临走还不忘拿枯枝扫平洞口脚印。',
          effects: {
            stones: 500,
            items: ['lingcao', 'qiannian_lingcao', 'liaoshang_dan'],
            reputation: 35,
            attrs: { 神识: 2, 气运: 1 },
            flag: { 流派归来_farmer: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '暗中摸空旧日恶修巢穴，满载而归',
        },
      },
    ],
  ),

  /* ===================== 3. 贬谪皇子 · 废太子流 ===================== */
  cb(
    'royal',
    '归来 · 驿馆重逢，旧茶回敬',
    '这日行至临河城南驿馆，恰逢宁京差船靠岸。仪仗簇拥着一名蟒袍内侍拾级而上，正是当年离京前夜给你递「饯行酒」、劝你安心做个富贵闲人的东宫近侍。\n\n他正端着架子敲打迎候的州府官吏，抬眼撞见街畔的你，愣了一瞬，随即摆出惯常的敷衍笑脸：「这不是七殿下么，在南泽别院养得倒还精神。」\n\n话没落音，随行护卫供奉一把扣住他肩头，压低嗓音急喝：「公公住口，殿下周身灵气沉实如岳，已是{realm}。」内侍脸上的假笑登时僵住，手中拂尘「啪」地掉在青石阶上。',
    [
      {
        label: '当众请公公喝一杯「回敬茶」',
        hint: '当众立威 · 拿旧日饯行酒讨个说法',
        outcome: {
          text: (s) => `你从驿馆茶案上端起一盏凉透的粗茶，一步步走上石阶。随行护卫供奉本欲上前拦阻，迎面撞上你一缕{realm}灵压，连退两步，手按刀柄终究没敢出鞘。\n\n你把茶盏递到内侍跟前：「当年宁京那杯加了安神散的饯行酒，${s.char?.gender === '女' ? '本宫' : '本王'}记到现在。今日茶虽粗劣，倒干净得很。公公远来辛苦，喝了罢。」\n\n满街官吏屏息垂首。内侍双膝一弯跪在石阶上，颤着手把冷茶咽尽，忙命随从奉上内廷赏赐的灵石与护心符赔罪，再不敢多打半句官腔。`,
          effects: {
            stones: 450,
            items: ['huxin_fu'],
            reputation: 90,
            attrs: { 魅力: 2, 道心: 2 },
            title: '潜龙出渊',
            flag: { 流派归来_royal: true },
            counter: { faceslap_wins: 1, origin_comeback: 1 },
          },
          log: '临河驿馆当众震慑东宫南下内侍',
        },
      },
      {
        label: '还他拂尘，托他给东宫带句话',
        hint: '点到为止 · 借内侍之口向宁京递话',
        outcome: {
          text: (s) => `你没有为难他，袖风一卷将地上拂尘托回他怀里。\n\n「公公何必惊慌。当年离京时你劝我安心做个闲人，这话倒说准了。若非在南泽清静这些年，${s.char?.gender === '女' ? '本宫' : '本王'}哪能踏入{realm}？回京后替我向皇兄请个安，就说南泽水土养人，${s.char?.gender === '女' ? '七妹' : '七弟'}长进不少。」\n\n内侍弓着腰连声称是，冷汗顺着脖颈滑进领口。直到你负手走出长街，他才敢扶着石栏直起身。`,
          effects: {
            reputation: 85,
            expPct: 0.18,
            attrs: { 道心: 2, 魅力: 2 },
            flag: { 流派归来_royal: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '托东宫内侍传信宁京，从容立威',
        },
      },
      {
        label: '拉他进偏厅，拿旧账要挟他',
        hint: '暗中收网 · 拿捏把柄，把东宫耳目变成自家暗桩',
        outcome: {
          text: '你摆手挥退州府官吏，请内侍进了驿馆偏厅。掩上门扉，你只将当年东宫药房那味安神散的出处，连同他此次南下采办的几处亏空逐一摊开，内侍登时泄了气。\n\n半个时辰后你步出驿馆，袖中多了五百余块官铸灵石、一枚内廷秘制的清心丹、一张护心符，还有一道暗记印信。往后东宫在南泽的风吹草动，怕是先要递到你案头了。',
          effects: {
            stones: 550,
            items: ['qingxin_dan', 'huxin_fu'],
            reputation: 45,
            attrs: { 神识: 2, 悟性: 1 },
            flag: { 流派归来_royal: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '拿捏东宫内侍旧账，换得内廷秘藏与暗线',
        },
      },
    ],
  ),

  /* ===================== 4. 药商少东 · 鉴宝神豪流 ===================== */
  cb(
    'merchant',
    '归来 · 药肆易主，二叔登门',
    (s) => `如今你在临河与青石镇一带的药材行当里已是举足轻重的人物。这日清晨，门房通传有旧亲求见，出去一看，竟是当年把持柜台、领着外乡客商拿染色假灵芝逼你收货的二叔。他独自捧着一只旧礼盒，局促地站在台阶下。\n\n这些年他另立门户后接连看走眼，又遭外客连环做局，铺面眼看就要抵债关张。昔日跟着起哄笑你「败家草包」的几名掌柜如今全躲着他走，他走投无路，才硬着头皮找上门来。\n\n你跨出门槛，一身{realm}气息未加掩饰，压得他呼吸一窒。满肚子攀亲的客套堵在嗓子眼，憋红了脸，连一声「${s.char?.gender === '女' ? '侄女' : '侄儿'}」也没叫出口。`,
    [
      {
        label: '请来老掌柜，当众重提旧事',
        hint: '当众清算 · 揭清当年假灵芝旧账，立稳商道名声',
        outcome: {
          text: '你没急着打发他，反而请来当年在铺里见过那株假灵芝的几位老掌柜和伙计吃茶，当着二叔的面，请众人把那天的事原原本本重述一遍：外乡客商，三百灵石，菌盖底下的朱砂粉。\n\n「二叔当年笑我荒废两年成了草包，今日怎倒求到草包门下？那株染过朱砂的灵芝，几位掌柜可都记得清楚。」\n\n满堂掌柜摇头叹息。二叔张口结舌，一句辩解也吐不出，只得低头赔礼，交出名下最后两份老主顾名录与抵账灵石，灰头土脸退出了临河东市。',
          effects: {
            stones: 450,
            reputation: 85,
            expPct: 0.16,
            attrs: { 神识: 2, 道心: 2 },
            title: '慧眼药魁',
            flag: { 流派归来_merchant: true },
            counter: { faceslap_wins: 1, origin_comeback: 1 },
          },
          log: '当众揭清二叔当年领人卖假灵芝的旧账，立稳商道威望',
        },
      },
      {
        label: '打发他走，叮嘱别再碰假药',
        hint: '一笔勾销 · 懒得落井下石，各安本分',
        outcome: {
          text: '你瞥了一眼他手里那盒成色粗糙的赔礼，抬手止住他开口。\n\n「旧事早翻篇了，我不踩你一脚，也不会白填你的窟窿。往后踏踏实实做小本买卖，别再碰掺假糊弄人的货，临河药行自然有你一口饭吃。」\n\n你语调寻常，既无怒意也无讥讽。二叔盯着你周身流转的{realm}清光，嘴唇动了动，终究长叹一声，抱起旧礼盒躬身退下了台阶。',
          effects: {
            reputation: 75,
            expPct: 0.18,
            attrs: { 道心: 3, 悟性: 1 },
            flag: { 流派归来_merchant: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '宽宏谢客，与旁支二叔了清旧事',
        },
      },
      {
        label: '低价盘下他的药铺和库房',
        hint: '低价吃进 · 凭眼力淘出老库房里的遗珠',
        outcome: {
          text: '你问明他欠债的数目，报出一个公道却不吃亏的折价，当场签契盘下了他的老药铺和城郊库房。\n\n二叔当是甩掉了烫手山芋，千恩万谢而去。隔日你带人清理库房角落那堆发霉陈货，一眼便从烂木匣底翻出一株被当成枯根弃置的千年灵草，匣夹层里还压着一瓶保存完好的聚灵丹。',
          effects: {
            stones: 580,
            items: ['qiannian_lingcao', 'juling_dan'],
            reputation: 45,
            attrs: { 神识: 2, 悟性: 2 },
            flag: { 流派归来_merchant: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '低价并购二叔旧药铺，从废匣中淘出珍稀灵药',
        },
      },
    ],
  ),

  /* ===================== 5. 山野孤儿 · 苟道逆袭流 ===================== */
  cb(
    'orphan',
    '归来 · 临河长街，旧狗拦路',
    '你在临河城闹市采买完丹材，沿街缓步而行。衣衫虽仍旧朴素，行止间已是{realm}修士的沉稳气度。街角转过两个人影，正撞上两张熟面孔：当年在破庙和山洞口欺凌你的地痞头子，正满脸堆笑，替一名早年看不起野修的外门杂役管事拎着酒盒。\n\n那地痞喝高了酒，瞥见你便撇嘴吆喝：「哟，这不是破庙里讨饭的野种么，怎么着，进城发财了？」\n\n话还没落音，身旁那名杂役管事脸色大变。他好歹懂些修行门道，一眼便看出你身上沉凝的{realm}修为，忙不迭伸手死死捂住地痞的嘴，额角瞬间沁出冷汗。',
    [
      {
        label: '上前按住两人，当街算旧账',
        hint: '当街立威 · 让欺软怕硬之辈低头赔罪',
        outcome: {
          text: '你步履未停，走到两人跟前，反手往那地痞肩头一按。凝实的{realm}气劲顺臂而下，压得那地痞双膝一沉，当街跪进青石缝里，酒意瞬间醒了个透。\n\n你转头看向僵在原地的杂役管事：「当年你在山脚骂野修是烂泥，今日再瞧瞧，谁像烂泥？」\n\n街上行人纷纷驻足。杂役管事双腿发颤，哪敢再摆半点架子，连忙掏出刚收的灵石袋和一瓶凝气丹双手奉上，拽着面无血色的地痞跌跌撞撞挤出了街口。',
          effects: {
            stones: 400,
            items: ['ningqi_dan'],
            reputation: 75,
            expPct: 0.18,
            attrs: { 根骨: 2, 道心: 2 },
            title: '野鹤凌霄',
            flag: { 流派归来_orphan: true },
            counter: { faceslap_wins: 1, origin_comeback: 1 },
          },
          log: '临河街头当众折服旧日地痞与势利杂役管事',
        },
      },
      {
        label: '不搭理他们，直接走过去',
        hint: '懒得计较 · 早已不是同路人',
        outcome: {
          text: '你脚步都没放慢，目光只从两人脸上一扫而过，径直向前走去。\n\n错身之际，一缕{realm}灵压随袖风掠过，地痞怀里的酒盒脱手砸在青石上，摔了个稀碎。酒香散了一地，杂役管事僵在原地，直目送你背影没入街市，才敢抬袖擦去额头冷汗。',
          effects: {
            reputation: 65,
            demon: -6,
            expPct: 0.18,
            attrs: { 道心: 3, 气运: 1 },
            flag: { 流派归来_orphan: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '临河偶遇旧日欺凌者，径直掠过不萦于怀',
        },
      },
      {
        label: '请他们去茶棚「叙旧」，套点门路',
        hint: '套出门路 · 放着活账本不用太可惜',
        outcome: {
          text: '你顺手搭住杂役管事的胳膊，笑着把他请进了巷尾茶棚。一盏茶还没凉透，管事便彻底服软，不但把私藏的灵石、一张护心符和一瓶培元丹全掏了出来，还把外门私下倒腾灵材的几条隐蔽门路一五一十交代干净。\n\n你放下茶碗起身离棚，留那地痞瘫坐在长凳上，半晌不敢挪窝。',
          effects: {
            stones: 500,
            items: ['huxin_fu', 'peiyuan_dan'],
            reputation: 35,
            attrs: { 气运: 2, 神识: 2 },
            flag: { 流派归来_orphan: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '借旧日管事套出外门私货门路与资粮',
        },
      },
    ],
  ),

  /* ===================== 6. 书院落榜生 · 儒道文圣流 ===================== */
  cb(
    'scholar',
    '归来 · 墨香未散，旧窗求符',
    '临河文人与散修圈里，近来常有人提起你的名字。这日你在书肆二楼煮茶翻书，店家领上来一位锦衣华服、眉心笼着晦气的年轻举人，备了重礼，专程求你赐一道镇邪护身符。\n\n来人掀帘抬头，整个人登时钉在门槛前。这不是旁人，正是当年放榜茶楼上嘲笑你「两年不进反退、读傻了书」最起劲的那名门阀同窗。\n\n案头纸墨间隐隐透着{realm}修士的灵力，他看在眼里，脸色由白转红，手里的紫檀礼匣一时竟不知该放还是该收。',
    [
      {
        label: '当众重提旧事，再提笔画符',
        hint: '一笔立威 · 当众了结昔年茶楼旧怨',
        outcome: {
          text: '你搁下茶盏，铺开一张黄纸：「昔年茶楼放榜，兄台笑我江郎才尽、读坏了脑子。如今倒备着重金来求我这落榜生画符，世事流转，比圣贤书里的文章还耐看。」\n\n楼里几名书生闻言纷纷停笔侧目。你提笔蘸墨，十余笔一气呵成，符成刹那清正灵气散开，将他眉心晦气一冲而净。那同窗双膝一软，当众深深一揖，放下紫檀礼匣，低着头快步下了楼。',
          effects: {
            stones: 420,
            reputation: 85,
            expPct: 0.18,
            attrs: { 悟性: 2, 道心: 2 },
            title: '文气惊鸿',
            flag: { 流派归来_scholar: true },
            counter: { faceslap_wins: 1, origin_comeback: 1 },
          },
          log: '书肆挥毫画符，当众折服昔日轻慢同窗',
        },
      },
      {
        label: '不提旧事，白送他一幅字',
        hint: '留几分颜面 · 赠字驱邪，不计前嫌',
        outcome: {
          text: '你只字未提茶楼旧事，提笔在宣纸上端正写下八字：「心无所愧，邪自不侵。」\n\n墨迹未干，{realm}文道清气透纸而出，他周身阴冷之感顿时散去大半。你把紫檀礼匣原样推回：「同窗一场，这幅字权作相赠，润笔就不必了。」\n\n他捧着墨迹未干的宣纸退下木梯，走到街心又回头望了一眼。二楼窗前，你已重新翻开了手里的书卷。',
          effects: {
            reputation: 80,
            karma: 18,
            expPct: 0.18,
            attrs: { 道心: 3, 悟性: 1 },
            flag: { 流派归来_scholar: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '以德报怨赠字驱邪，尽显儒修气度',
        },
      },
      {
        label: '照行价收他的钱画符',
        hint: '按价行事 · 礼金与人情一并落袋',
        outcome: {
          text: '你合上书卷，打开礼匣验过成色：「既来求符，照临河坊间行价，外加旧日同窗的润笔礼，正好合算。」\n\n那同窗见你肯收，反倒松了口气，除了五百灵石、破邪符与清心丹，还主动递上一枚门阀在州府的通关信物，恳请日后多加照拂。你把信物收进袖袋，重新斟了一盏茶。',
          effects: {
            stones: 500,
            items: ['poxie_fu', 'qingxin_dan'],
            reputation: 45,
            attrs: { 悟性: 2, 神识: 2 },
            flag: { 流派归来_scholar: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '收下门阀旧窗重金润笔与州府信物',
        },
      },
    ],
  ),

  /* ===================== 7. 山野猎妖人 · 体修横推流 ===================== */
  cb(
    'hunter',
    '归来 · 深谷妖啸，铁拳横推',
    '穿行东岭外围山谷时，前方岩壁下忽地传来法器崩裂的脆响，夹杂着几声急促呼救。\n\n你掠近一看，被堵在崖角的竟是当年在镇上笑你「只会蛮力的土猎户」那三名炼气子弟。三人结伴进山猎妖，撞上一头凶悍的筑基铁甲妖猪，护身符已耗光，飞剑劈在妖甲上只溅起火星，眼看退无可退。\n\n领头那人抬头认出你，神色一滞，随即迎面撞上你一身滚烫的{realm}气血威势，瞪圆双眼，半声呼救卡在了喉咙里。',
    [
      {
        label: '大步迎上去，徒手打妖猪',
        hint: '肉身硬撼 · 击杀筑基妖猪，叫旧日轻视者哑口无言',
        combat: {
          enemy: 'beast',
          displayName: '围困山谷的铁甲妖猪',
          scaleMult: 0.78,
          win: {
            text: '你连兵刃都未拔，迎着妖猪冲势踏碎脚下青岩，沉腰一记崩拳正面捣在它最厚的铁甲额骨上。一声闷响震得林叶簌簌坠落，那头逼得三人走投无路的筑基妖猪，竟被硬生生掀翻在地，抽搐两下便断了气。\n\n你顺手剖出滚烫的妖兽内丹在掌心掂了掂，转脸看向愣在崖角的三人：「当年笑我只会使蛮力，如今可够看？」三人脸皮发烫，齐齐抱拳弯腰，把身上灵石凑齐奉上谢命，再没人敢多嚼半句舌头。',
            effects: {
              stones: 380,
              items: ['yaoshou_neidan'],
              reputation: 80,
              expPct: 0.2,
              attrs: { 根骨: 3, 道心: 1 },
              title: '横推山岳',
              flag: { 流派归来_hunter: true },
              counter: { faceslap_wins: 1, origin_comeback: 1 },
            },
            log: '东岭山谷肉身击杀铁甲妖猪，震服昔日轻慢子弟',
          },
          lose: {
            text: '这头铁甲妖猪皮糙肉厚，你与它硬撼数记，胸口气血翻涌，终究凭一身蛮劲把它逼退深林。那三名子弟捡回一条命，先前的轻慢早没了影，忙凑出伤药与灵石抱拳致谢。',
            effects: {
              hp: -25,
              stones: 180,
              reputation: 40,
              attrs: { 根骨: 2 },
              flag: { 流派归来_hunter: true },
              counter: { origin_comeback: 1 },
            },
            log: '力退山谷妖兽，救下旧镇子弟',
          },
        },
      },
      {
        label: '一拳砸碎岩石吓唬它',
        hint: '震慑群兽 · 懒得多言，救完人便走',
        outcome: {
          text: '你稳步走到崖口，沉步出拳，一记直拳落在身侧半人高的青岩上。没带半点花哨灵光，巨石却轰然炸成碎砾，那股直扑面门的{realm}体修血气随风压开。\n\n铁甲妖猪低吼一声，野兽本能察觉不妙，调头撞开荆棘钻回了密林。你扫了眼僵在崖角的三人，只抛下一句「进山先练好筋骨，少凭嘴皮子讨生活」，转身大步离谷。',
          effects: {
            reputation: 75,
            karma: 15,
            expPct: 0.18,
            attrs: { 道心: 2, 根骨: 2 },
            flag: { 流派归来_hunter: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '一拳碎石惊退筑基妖兽，尽显体修威势',
        },
      },
      {
        label: '先谈好救命钱再出手',
        hint: '见者有份 · 救人收酬，顺手端了妖穴',
        outcome: {
          text: '你在崖顶抱臂站定：「救你们不难，不过山里有山里的规矩。身上灵石丹药拿出一半作买命钱，这头畜生归我。」\n\n三人命悬一线，哪敢还价，忙不迭连声应下。你惊退妖猪、收齐酬金，又凭老猎户的脚印辨识法循迹找到它的岩穴，从兽骨堆里翻出一枚早年留下的妖兽内丹和一瓶散修遗落的碧血生肌丹。',
          effects: {
            stones: 480,
            items: ['yaoshou_neidan', 'bixue_dan'],
            reputation: 40,
            attrs: { 根骨: 2, 气运: 1 },
            flag: { 流派归来_hunter: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '救下炼气子弟收取酬金，并搜空妖兽岩穴',
        },
      },
    ],
  ),

  /* ===================== 8. 江湖剑客 · 剑修打脸流 ===================== */
  cb(
    'wanderer',
    '归来 · 酒肆剑鸣，旧墙难仰',
    (s) => `背剑重过当年小镇，街角那家旧酒肆招牌如故。临街桌边坐着的，正是当年将你逐出门墙的剑馆老馆主，以及在酒馆里笑你「抱着破铁剑讨饭」的昔日师兄。\n\n剑馆这些年生意大不如前，师徒二人正陪着笑脸，宴请一名重金延请来镇场的散修剑客。那师兄抬眼撞见你，旧习难改，冷哼一声便要开口：「怎么，当年被赶出剑馆的废人，还敢回镇上……」\n\n半句话硬生生咽回了肚里。主座上那名筑基客卿剑修神色一凛，按剑起身，盯住你腰间长剑沉声道：「闭嘴。这位道友剑意沉凝，已是{realm}剑修，${(s.char?.realm || 0) <= 1 ? '与我同境' : '修为还在我之上'}，哪轮得到你们凡俗剑馆说三道四。」满堂登时鸦雀无声，老馆主与旧师兄脸色煞白，手里的竹箸「啪」地掉在碗边。`,
    [
      {
        label: '拔剑向客卿讨教三招',
        hint: '当众试剑 · 折服客卿剑修，了断昔日逐徒旧怨',
        combat: {
          enemy: 'cultivator',
          displayName: '剑馆重金客卿剑修',
          scaleMult: 0.78,
          nonLethal: true,
          isDemon: false,
          win: {
            text: '剑光起落不过三合，你以凝实剑意震偏客卿长剑，顺势用剑背轻敲他肩头，将人稳稳逼回桌畔。\n\n那客卿剑修长叹收剑，抱拳一礼：「道友剑意精纯，在下输得心服。」你转眼看向神色仓皇的旧师兄与满面羞愧的老馆主：「当年经脉未复被逐出门墙，今日回来，剑馆的匾额我没兴致砸。往后别再拿我当笑话讲便是。」\n\n师徒二人连忙拱手赔罪，捧出剑馆压箱底的剑符与灵石。当日傍晚，小镇酒肆里便传遍了你三招败客卿的事。',
            effects: {
              stones: 400,
              items: ['jianqi_fu'],
              reputation: 85,
              lawExp: 16,
              lawId: 'sword',
              attrs: { 悟性: 2, 道心: 2 },
              title: '一剑还山',
              flag: { 流派归来_wanderer: true },
              counter: { faceslap_wins: 1, origin_comeback: 1 },
            },
            log: '小镇酒肆三招折服客卿剑修，雪清剑馆逐徒之辱',
          },
          lose: {
            text: '那客卿剑修剑路刁钻，借酒肆地利架开你数记攻势。你收剑归鞘，袖袍犹带余风：「好剑法，难怪敢来此镇场。旧师门的账且记下，来日再论高低。」\n\n虽未分出高下，那股迫人的{realm}剑意已压得旧师兄不敢抬头，连大气也不敢喘。',
            effects: {
              hp: -25,
              reputation: 35,
              lawExp: 10,
              lawId: 'sword',
              attrs: { 悟性: 2 },
              flag: { 流派归来_wanderer: true },
              counter: { origin_comeback: 1 },
            },
            log: '与剑馆客卿剑修试剑，剑意更进一步',
          },
        },
      },
      {
        label: '在门槛石上划一道剑痕就走',
        hint: '恩怨两清 · 昔日门墙，早已留在身后',
        outcome: {
          text: '你连剑柄也没碰，转身跨出门槛时并指往脚下青石一划。\n\n「嗤」的一声轻响，坚硬青石上凭空裂开一道三寸深、细若发丝的笔直剑痕，剑鸣余韵久久不散。「当年一逐之恩，叫我早早跳出了这方天井。往后你我两不相欠，也莫再提我曾入此门墙。」\n\n你负手步入长街。身后那客卿剑修蹲身细看石上剑痕，半晌没说一句话；旧师兄僵立桌旁，再不敢往街口多看一眼。',
          effects: {
            reputation: 75,
            lawExp: 18,
            lawId: 'sword',
            attrs: { 道心: 3, 悟性: 1 },
            flag: { 流派归来_wanderer: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '酒肆门槛以指留痕，与旧剑馆恩断义绝',
        },
      },
      {
        label: '坐下喝酒，指点客卿几招',
        hint: '化气为财 · 不动刀兵，换一笔实在资粮',
        outcome: {
          text: '你拉凳坐下斟了碗酒，随口点破客卿剑修方才论剑时的两处招式滞涩。那客卿听完神色一喜，起身郑重一礼，敬上一枚封存剑意的剑符；老馆主与旧师兄见风使舵，赶紧把剑馆攒了多年的灵石和一块铜谷玄铁一并捧上赔罪。\n\n你收好礼匣起身离店，门外风清日暖，怀里沉甸甸的倒是实在。',
          effects: {
            stones: 460,
            items: ['xuantie', 'jianqi_fu'],
            reputation: 45,
            lawExp: 12,
            lawId: 'sword',
            attrs: { 悟性: 2, 根骨: 1 },
            flag: { 流派归来_wanderer: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '以剑道指点折服客卿，收下旧师门赔罪资粮',
        },
      },
    ],
  ),

  /* ===================== 9. 魔道遗孤 · 魔尊重生流 ===================== */
  cb(
    'demon_child',
    '归来 · 魔威重凝，索玉旧敌',
    '暮色四合，你行经荒山旧驿，林影间忽地掠出几道黑袍人影。领头那名面带刀疤的邪修头目盯住你腰间微泛红光的血玉牌，阴恻恻笑道：\n\n「找了这许多年，小崽子命倒硬。当年我派人踹你柴门没讨着血玉，今日亲自来收，乖乖交出来，留你全尸。」\n\n话音未落，山道晚风骤停。你抬眼望过去，属于前世魔道巨擘的一缕{realm}森寒魔威无声压落。刀疤邪修脸上狞笑瞬间冻住，只觉识海发沉、呼吸一窒，握刀的手不自觉抖了起来。',
    [
      {
        label: '放开全部魔威，亲手算旧账',
        hint: '彻底清算 · 镇压昔日索玉邪修头目',
        combat: {
          enemy: 'blade_rogue',
          displayName: '昔日索玉邪修头目',
          scaleMult: 0.78,
          win: {
            text: '刀疤邪修惊怒之下发狂反扑，被你一记森寒魔掌拍碎护体邪光，整个人倒飞砸进荒草丛，张口吐出大口血沫。\n\n你步到他身前，居高临下俯视着这个当年派人踹开柴门的邪修：「区区散匪，也敢惦记本座的物件。滚回去告诉背后主使，欠我的账，我会一笔一笔找上门算。」\n\n邪修头目弃下储物袋连滚带爬逃入夜色，袋里压着一块赤霞血晶，此生道途算是彻底断了。',
            effects: {
              stones: 440,
              items: ['xuesha_jing'],
              reputation: 75,
              demon: 4,
              attrs: { 神识: 2, 根骨: 2 },
              title: '魔威重燃',
              flag: { 流派归来_demon_child: true },
              counter: { faceslap_wins: 1, origin_comeback: 1 },
            },
            log: '荒山旧驿碾压昔日索玉邪修头目，震碎其道心',
          },
          lose: {
            text: '刀疤邪修拼死引爆一枚阴毒血符，借毒雾仓皇遁走。你肩头虽被擦破一道口子，可方才那一记魔威已在他心底扎下死结，往后怕是连血玉二字都不敢再提。',
            effects: {
              hp: -25,
              reputation: 35,
              demon: 3,
              attrs: { 神识: 2 },
              flag: { 流派归来_demon_child: true },
              counter: { origin_comeback: 1 },
            },
            log: '以魔威惊退昔日索玉邪修',
          },
        },
      },
      {
        label: '不动手，只放出一缕前世神识',
        hint: '一眼慑魂 · 不脏双手，直破其心防',
        outcome: {
          text: '你负手原地未动，只将一缕历经前世百战的森冷神识凝成细针，直刺刀疤邪修识海。\n\n「当年踹开柴门的，是你的人？」\n\n刀疤邪修喉头一甜，哇地呕出一口逆血，法刀当啷落地。那缕神识里的血腥杀气远非寻常{realm}修士所有，他脸色惨白，双膝一软跪倒在荒草里，抖着嗓子磕头讨饶。你转身没入夜色，身后许久只有急促的喘息声。',
          effects: {
            reputation: 80,
            demon: -4,
            expPct: 0.18,
            attrs: { 神识: 3, 道心: 1 },
            flag: { 流派归来_demon_child: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '一眼魔威震碎旧日邪修头目道心',
        },
      },
      {
        label: '用魔威逼他招出藏赃处和主使',
        hint: '先榨干情报 · 把赃物与线索一并收走',
        outcome: {
          text: '你收住杀气，只用神识死死锁住对方丹田，逐一问出他在荒山藏赃的暗窖方位，以及背后赤霞遗脉外围联络人的暗号。\n\n刀疤邪修哪敢隐瞒，连随身保命的丹药与灵石袋也一并奉上。你拎着满满一袋战利品转身入夜，留他瘫在旧驿荒草里发抖。',
          effects: {
            stones: 540,
            items: ['bixue_dan', 'juling_dan'],
            reputation: 40,
            demon: 2,
            attrs: { 神识: 2, 悟性: 2 },
            flag: { 流派归来_demon_child: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '慑服索玉邪修，尽收其荒山暗窖资粮',
        },
      },
    ],
  ),

  /* ===================== 10. 器灵重修 · 古剑化形流 ===================== */
  cb(
    'artifact_spirit',
    '归来 · 万刃俯首，再鉴名锋',
    '你在铜谷炉坊外的鉴器茶肆歇脚，正见一名衣饰招摇的散修捧着一口红绸裹剑大步进来，高声请坊中匠师掌眼他的「古修名器」。\n\n抬头一看，竟是当年在铁匠铺里炫耀「玄铁宝剑」、讥笑铺子全是废铜烂铁的那名散修。\n\n他撞见你，立刻撇嘴讥笑：「啧，这不是铁匠铺里那个笨嘴学徒么？如今也混进铜谷茶肆装行家了？」话音未落，你指节在茶盏沿上一叩，三千年器灵本源随{realm}灵气荡开，满堂宾客腰间佩剑霎时齐齐低鸣震颤。',
    [
      {
        label: '放出器灵之力，点破这柄「名器」',
        hint: '万刃共鸣 · 当众揭穿伪器，震服全场',
        outcome: {
          text: '你坐着没动，只朝他怀中长剑瞥了一眼：「夹层掺铅增重，剑脊火候老了七息，拿回炉废胚刷层灵漆就敢充古修名器，亏你拿得出手。」\n\n话音刚落，你并指虚按。一声清越剑吟自袖间荡开，那散修怀里的长剑率先发出一声哀鸣，脱手扎进青砖直打哆嗦；紧接着满堂二十余口刀剑齐齐出鞘半寸，剑尖齐齐朝你低垂嗡鸣。\n\n满肆匠师骇然起身拱手。那散修脸色煞白，连剑也不敢去拔，丢下赔礼灵石与玄铁转身挤出了门外。',
          effects: {
            stones: 400,
            items: ['xuantie', 'xuantie'],
            reputation: 90,
            lawExp: 18,
            lawId: 'sword',
            attrs: { 神识: 3, 悟性: 1 },
            title: '万刃俯首',
            flag: { 流派归来_artifact_spirit: true },
            counter: { faceslap_wins: 1, origin_comeback: 1 },
          },
          log: '铜谷茶肆令满堂兵刃共鸣跪伏，折服昔日狂妄散修',
        },
      },
      {
        label: '只指出剑上暗伤，接着喝茶',
        hint: '点到即止 · 懒得争辩，由他自己出丑',
        outcome: {
          text: '你端起茶盏抿了一口：「此剑护手下三寸藏着一道熔炼暗裂，真气灌过三成便要崩口伤腕。信不信随你。」\n\n那散修冷哼一声，偏不信邪，当众往剑身猛灌灵力要压你风头。下一瞬「咔嚓」一声脆响，剑脊果然从你指出的位置崩开深裂，震得他虎口见血、险些坐倒。满肆哗然，散修白着脸朝你匆匆一揖，捂着手腕快步离场。',
          effects: {
            reputation: 75,
            lawExp: 16,
            lawId: 'sword',
            attrs: { 道心: 3, 神识: 1 },
            flag: { 流派归来_artifact_spirit: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '一言点破伪名器暗伤，震服铜谷茶肆',
        },
      },
      {
        label: '说剑有裂，低价把它收走',
        hint: '慧眼捡漏 · 把对方不识货的真材揣进口袋',
        outcome: {
          text: '你一眼瞧出剑身虽是废胚，剑柄配重里却被糊涂匠人误嵌了一块极纯的赤阳炎石与玄铁精髓。\n\n你顺口点出剑身三处裂隙，把那散修吓得生怕炸手，随即顺水推舟，以废铁价替他「兜底收下」。待他暗喜脱手走远，你当着炉坊大匠的面震开剑柄取出炎石精髓。大匠大为惊叹，当场奉上厚酬与一枚剑意封灵符结交。',
          effects: {
            stones: 520,
            items: ['chiyang_shi', 'xuantie', 'jianqi_fu'],
            reputation: 45,
            attrs: { 悟性: 2, 神识: 2 },
            flag: { 流派归来_artifact_spirit: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '铜谷低价收下残剑，取出内藏赤阳炎石精髓',
        },
      },
    ],
  ),

  /* ===================== 11. 穿越者 ===================== */
  cb(
    'outsider',
    '归来 · 临河再逢，故人新途',
    '在临河东市酒楼二层临窗独酌时，楼下路过几名青石镇旧邻。当年他们没少笑你「整天发呆不修的怪胎」，此刻抬头望见你一身{realm}气象，只互相扯了扯袖口，默不作声走过去了。\n\n正琢磨着五域近况，一名青衫挺拔、眉目清朗的年轻修士步上木梯，在你案前站定，郑重一揖。你定睛一瞧，忍不住笑了：这不正是当年在破庙前被地痞堵住、怀揣旧青玉佩的落魄少年么。\n\n他如今也已步入修行，见你稳居{realm}，满眼敬意地低声笑道：「当年破庙前若非前辈解围，晚辈怕是早没命了。后来晚辈处处多留心眼，躲开好几桩凶险，反倒安稳得了份机缘。只是总觉得，这世道怎么跟说书先生讲的不太一样？」',
    [
      {
        label: '举杯：「说书人的话本该换了」',
        hint: '各走新途 · 世上哪有写死的命数',
        outcome: {
          text: '你替他斟满一盏灵茶：「世上哪有什么写定的命数。当年我发呆两年，是在摸清五域门道；如今踏入{realm}，往后的路怎么走，自己说了算。」\n\n少年听得神色一振，当众向你行了半师之礼，执意奉上一瓶聚灵丹与一袋灵石作谢仪。邻桌几位认出你来历的旧识放下酒杯，面面相觑，半晌没人接话。',
          effects: {
            stones: 420,
            items: ['juling_dan'],
            reputation: 85,
            expPct: 0.18,
            attrs: { 气运: 3, 道心: 1 },
            title: '不信天命',
            flag: { 流派归来_outsider: true },
            counter: { faceslap_wins: 1, origin_comeback: 1 },
          },
          log: '临河酒楼重逢当年破庙少年，受其半师之礼',
        },
      },
      {
        label: '再提醒他几个常见圈套',
        hint: '顺手提点 · 少走几段弯路',
        outcome: {
          text: '你呷了口茶，顺嘴提点两句：「往后去东岭历练，拍卖会上若有人故意抬价，别硬撑脸面；荒野撞见重伤垂危、眼神却亮得吓人的老头，先退三丈再搭话。」\n\n少年先是一愣，细细品了片刻才失笑抱拳，恭敬谢过。你摆手推回大半厚礼，只说了句「保重前程」，便转头望向窗外江水。',
          effects: {
            reputation: 80,
            karma: 15,
            expPct: 0.18,
            attrs: { 道心: 2, 悟性: 2 },
            flag: { 流派归来_outsider: true },
            counter: { flex_wins: 1, origin_comeback: 1 },
          },
          log: '酒楼再度提点破庙少年避开江湖圈套',
        },
      },
      {
        label: '收下厚礼，跟他约好长期供货',
        hint: '长线结交 · 与运势正旺之人合伙',
        outcome: {
          text: '与其同运势正旺的人争抢，不如早早结成合伙人。\n\n你爽快收下他执意奉上的五百多块灵石、一株千年灵草和一瓶聚灵丹，又顺手把青崖谷与铜谷的几条采买门路写给他。少年郑重应诺：「日后但凡在秘境觅得奇珍，必先送来请前辈过目。」两人碰杯饮尽，各自称心。',
          effects: {
            stones: 560,
            items: ['qiannian_lingcao', 'juling_dan'],
            reputation: 45,
            attrs: { 气运: 2, 悟性: 2 },
            flag: { 流派归来_outsider: true },
            counter: { lowkey_wins: 1, origin_comeback: 1 },
          },
          log: '收下破庙少年厚报并定下长线互利之约',
        },
      },
    ],
  ),
  /* ===================== 晚成：故人多已不在 ===================== */
  {
    id: 'cb_late',
    title: '归来 · 物是人非',
    pool: 'story',
    once: true,
    tier: 3,
    weight: 0,
    text: '修成{realm}那年，已是第{year}年。你重回当年起步的小镇，本想把旧账一笔笔算清。\n\n街口铺面已换了三回招牌，茶楼拆了又盖。当年轻慢你、算计你、堵你家门的那些人，凡俗的早成了黄土，侥幸踏上修行路的也早不知流落何方。只有一个须发皆白的老者认出你旧日眉眼，慢吞吞讲起那些人后来的下场。',
    choices: [
      {
        label: '去他们坟前站一站',
        hint: '一笑泯恩仇 · 道心澄明',
        outcome: {
          text: '你在荒坡寻到几座矮坟，墓碑上的字早叫雨水磨平了。你在坟前站了一炷香工夫，转身下山。压在心口几十年的那口气，到头来已寻不着对手。',
          effects: { attrs: { 道心: 3 }, demon: -10, expPct: 0.15, counter: { origin_comeback: 1 } },
          log: '晚成归来，旧怨随故人入土',
        },
      },
      {
        label: '打听他们后人过得怎样',
        hint: '花费 60 灵石 · 恩怨不及子孙 · 结一份善缘',
        require: 'stones >= 60',
        requireHint: '身上灵石不足 60',
        cost: { stones: 60 },
        outcome: {
          text: '那些人的后辈如今过得平平常常，种田的种田，跑船的跑船，早没人记得祖辈干过什么。你留下一袋灵石给其中最清贫的一户，没留姓名，转身出了镇口。',
          effects: { karma: 15, reputation: 20, attrs: { 道心: 2 }, counter: { origin_comeback: 1 } },
          log: '晚成归来，善待旧人之后',
        },
      },
    ],
  },
];

export const ORIGIN_COMEBACK_TRIGGERS = [
  // 筑基晚过第 45 年，开局那些凡俗故人多半已不在：走「物是人非」
  { id: 'cb_late', when: 'realm >= 1 && year() > 45 && !flag("story:cb_late") && !flag("story:cb_fallen_clan") && !flag("story:cb_farmer") && !flag("story:cb_royal") && !flag("story:cb_merchant") && !flag("story:cb_orphan") && !flag("story:cb_scholar") && !flag("story:cb_hunter") && !flag("story:cb_wanderer") && !flag("story:cb_demon_child") && !flag("story:cb_artifact_spirit") && !flag("story:cb_outsider")' },
  { id: 'cb_fallen_clan', when: 'origin == "fallen_clan" && realm >= 1 && year() <= 45 && !flag("story:cb_fallen_clan")' },
  { id: 'cb_farmer', when: 'origin == "farmer" && realm >= 1 && year() <= 45 && !flag("story:cb_farmer")' },
  { id: 'cb_royal', when: 'origin == "royal" && realm >= 1 && year() <= 45 && !flag("story:cb_royal")' },
  { id: 'cb_merchant', when: 'origin == "merchant" && realm >= 1 && year() <= 45 && !flag("story:cb_merchant")' },
  { id: 'cb_orphan', when: 'origin == "orphan" && realm >= 1 && year() <= 45 && !flag("story:cb_orphan")' },
  { id: 'cb_scholar', when: 'origin == "scholar" && realm >= 1 && year() <= 45 && !flag("story:cb_scholar")' },
  { id: 'cb_hunter', when: 'origin == "hunter" && realm >= 1 && year() <= 45 && !flag("story:cb_hunter")' },
  { id: 'cb_wanderer', when: 'origin == "wanderer" && realm >= 1 && year() <= 45 && !flag("story:cb_wanderer")' },
  { id: 'cb_demon_child', when: 'origin == "demon_child" && realm >= 1 && year() <= 45 && !flag("story:cb_demon_child")' },
  { id: 'cb_artifact_spirit', when: 'origin == "artifact_spirit" && realm >= 1 && year() <= 45 && !flag("story:cb_artifact_spirit")' },
  { id: 'cb_outsider', when: 'origin == "outsider" && realm >= 1 && year() <= 45 && !flag("story:cb_outsider")' },
];
