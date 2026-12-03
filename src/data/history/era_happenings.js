/**
 * v9.10 纪元各有天时、各有大事（只对 9.10 以后才进入的纪元；纪元记录上 rulesV >= 1 才生效）。
 *
 * - ERA_RULES：按主母题定这一纪元的「天时」，一样好处一样代价，整整一万年都算数。
 *   衰退、末法一类的纪元本来就在缩寿元、拖慢闭关，天时给的是补偿，不再加罚。
 * - ERA_HAPPENINGS：按母题类别写的纪元大事，每纪元挑三件（纪元第 2000、5000、8000 年前后）：两件出自主母题的类别、
 *   一件出自副母题的类别（没有副母题就按种子挑别的一类），同一世里出现过的先不重复。
 *   名字从纪元记录里的势力、宗门、城池、遗迹、受灾地填进去。
 *   选项分四种做法：调停（协作稳态）、借势（垄断繁盛）、动手（分裂耗竭）、远行（对外开拓），外加置身事外。
 *
 * 每件事可写 slots（只排在第几件：0 是第 2000 年、1 是 5000 年、2 是 8000 年）、avoid（不适合的主母题，比如灵气枯竭的纪元不出新灵穴）、
 * mainOnly（要接着前面的灾情说，只在天灾是主母题的纪元出现）。
 *
 * fx 字段（缺省为 1 或 0）：
 *   secl 闭关修为、law 法则感悟、veinRec 灵脉恢复、stones 所得灵石、fightStones / fightExp 斗法所得、
 *   eventExp 奇遇出征修为、prep 大劫准备花费、calGap 大劫间隔、threat 劫威加减、harvest 采灵脉门槛（百分比）
 */

export const ERA_RULES = {
  M01: { name: '灵泉新涌', gain: '各地灵脉恢复 ×1.5，奇遇修为 ×1.2', cost: '抢灵穴的人多，大劫来得早一成', fx: { veinRec: 1.5, eventExp: 1.2, calGap: 0.9 } },
  M02: { name: '诸宗相竞', gain: '斗法所得灵石 ×1.5、修为 ×1.2', cost: '仇家多，劫威 +5%', fx: { fightStones: 1.5, fightExp: 1.2, threat: 0.05 } },
  M03: { name: '仙门收赋', gain: '所得灵石 ×1.4', cost: '样样要过仙门的手，大劫准备贵三成', fx: { stones: 1.4, prep: 1.3 } },
  M04: { name: '通天之阶', gain: '闭关修为 ×1.15', cost: '天地气机紧绷，劫威 +10%', fx: { secl: 1.15, threat: 0.1 } },
  M05: { name: '断流守拙', gain: '法则感悟 ×1.5，斗法所得 ×1.3', cost: '各地灵脉恢复 ×0.7', fx: { law: 1.5, fightStones: 1.3, fightExp: 1.3, veinRec: 0.7 } },
  M06: { name: '残卷独参', gain: '法则感悟 ×1.6，劫威 -10%', cost: '所得灵石 ×0.75', fx: { law: 1.6, threat: -0.1, stones: 0.75 } },
  M07: { name: '机巧代工', gain: '大劫准备便宜三成，所得灵石 ×1.3', cost: '闭关修为 ×0.95', fx: { prep: 0.7, stones: 1.3, secl: 0.95 } },
  M08: { name: '百工兴旺', gain: '所得灵石 ×1.6', cost: '工坊吃地气，灵脉恢复 ×0.7', fx: { stones: 1.6, veinRec: 0.7 } },
  M09: { name: '机城林立', gain: '所得灵石 ×1.4，大劫准备便宜三成', cost: '城里人心浮动，劫威 +10%', fx: { stones: 1.4, prep: 0.7, threat: 0.1 } },
  M10: { name: '废墟拾荒', gain: '斗法修为 ×1.4，奇遇修为 ×1.3', cost: '所得灵石 ×0.8', fx: { fightExp: 1.4, eventExp: 1.3, stones: 0.8 } },
  M11: { name: '遗卷重光', gain: '奇遇、出征修为 ×1.5', cost: '闭关修为 ×0.95', fx: { eventExp: 1.5, secl: 0.95 } },
  M12: { name: '仙机相济', gain: '大劫准备便宜三成，闭关修为 ×1.05', cost: '所得灵石 ×0.85', fx: { prep: 0.7, secl: 1.05, stones: 0.85 } },
  M13: { name: '烽燧四起', gain: '斗法所得灵石 ×1.6、修为 ×1.3', cost: '劫威 +10%', fx: { fightStones: 1.6, fightExp: 1.3, threat: 0.1 } },
  M14: { name: '天下一统', gain: '大劫间隔拉长两成', cost: '所得灵石 ×0.85', fx: { calGap: 1.2, stones: 0.85 } },
  M15: { name: '朱门酒肉', gain: '所得灵石 ×1.5', cost: '灵脉恢复 ×0.8', fx: { stones: 1.5, veinRec: 0.8 } },
  M16: { name: '四海承平', gain: '劫威 -10%，灵脉恢复 ×1.2', cost: '斗法所得 ×0.8', fx: { threat: -0.1, veinRec: 1.2, fightStones: 0.8, fightExp: 0.8 } },
  M17: { name: '新法初行', gain: '法则感悟 ×1.3，奇遇修为 ×1.2', cost: '大劫准备贵两成', fx: { law: 1.3, eventExp: 1.2, prep: 1.2 } },
  M18: { name: '关门听潮', gain: '闭关修为 ×1.1，法则感悟 ×1.2', cost: '奇遇修为 ×0.85', fx: { secl: 1.1, law: 1.2, eventExp: 0.85 } },
  M19: { name: '远土拓荒', gain: '奇遇、出征修为 ×1.4，灵脉剩三成也能采', cost: '灵脉恢复 ×0.85', fx: { eventExp: 1.4, harvest: 30, veinRec: 0.85 } },
  M20: { name: '地气翻涌', gain: '灵脉恢复 ×1.3', cost: '大劫来得早一成五', fx: { veinRec: 1.3, calGap: 0.85 } },
  M21: { name: '寒夜静坐', gain: '闭关修为 ×1.1', cost: '灵脉恢复 ×0.7', fx: { secl: 1.1, veinRec: 0.7 } },
  M22: { name: '新泽初开', gain: '奇遇修为 ×1.3', cost: '大劫来得早一成', fx: { eventExp: 1.3, calGap: 0.9 } },
  M23: { name: '悬壶济世', gain: '法则感悟 ×1.3，劫威 -5%', cost: '所得灵石 ×0.85', fx: { law: 1.3, threat: -0.05, stones: 0.85 } },
  M24: { name: '天外来光', gain: '奇遇修为 ×1.3，法则感悟 ×1.2', cost: '劫威 +10%', fx: { eventExp: 1.3, law: 1.2, threat: 0.1 } },
};

/** 母题 → 纪元大事的类别。 */
export function happeningCat(motifId) {
  const n = Number(String(motifId).slice(1));
  if (n <= 6) return '修仙';
  if (n <= 12) return '机巧';
  if (n <= 19) return '朝局';
  return '天灾';
}

/** 纪元第几年前后来一件大事（每纪元三件）。 */
export const HAPPENING_YEARS = [2000, 5000, 8000];

/**
 * 每类三件，按先后。文本里可用：{power}{domain}{sect}{city}{ruin}{disaster}{conflict}。
 * 每件的 ways 列出这件事里能用的做法，各配一句说法；没列的做法这件事里没有。
 */
export const ERA_HAPPENINGS = {
  修仙: [
    {
      id: 'xx_vein',
      slots: [0, 1],
      avoid: ['M05', 'M06', 'M10'],
      title: '新灵穴',
      text: '{domain}深处的山腹裂开一道口子，灵气往外冒，十里外都看得见。{sect}的人和{power}的人前后脚赶到，都说是自家先发现的。两边的人越聚越多，谁也不肯先退。',
      ways: {
        协作稳态: { label: '出面划界，两家均分', hint: '要拿出一笔灵石作保' },
        垄断繁盛: { label: '替{power}守住灵穴', hint: '收一大笔酬劳，心魔 +6' },
        分裂耗竭: { label: '把{sect}的护法打回去', hint: '斗法；赢了修为、法则都有所得' },
      },
    },
    {
      id: 'xx_disciples',
      avoid: ['M05', 'M06', 'M10'],
      title: '收徒之争',
      text: '{sect}要开山收徒，派人把{city}一带有灵根的孩子都记进了名册。{power}说这些孩子是官府的人丁，不许带走。孩子的爹娘夹在中间，谁也得罪不起。',
      ways: {
        协作稳态: { label: '居中立约，两家各收一半', hint: '要拿出一笔灵石打点' },
        垄断繁盛: { label: '帮{sect}把人收尽', hint: '收一大笔谢礼，心魔 +6' },
        对外开拓: { label: '带愿意走的孩子去外域另立道场', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'xx_ruin',
      slots: [1, 2],
      title: '{ruin}开启',
      foe: { name: '{ruin}守灵', desc: '上一纪元留下来看门的东西，认不得新主人，只认闯进来的人。' },
      text: '{ruin}的禁制到了松动的年头。里面压着上一纪元留下的东西，够一家吃上几千年。消息传出去不到一个月，{city}的客栈就住满了。',
      ways: {
        协作稳态: { label: '约各家同进同出', hint: '要拿出一笔灵石作保' },
        分裂耗竭: { label: '抢在所有人前头闯进去', hint: '斗法；守遗迹的东西不好惹' },
        对外开拓: { label: '顺着遗迹里的旧图往外域找', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'xx_pill',
      avoid: ['M05', 'M06', 'M10'],
      title: '{city}丹会',
      text: '{city}开丹会，{sect}的一位长老当众炼出一炉九转丹，满城的人都看见了丹云。第二天，{power}就派人来，要把丹方收进府库，说这是天下的东西。',
      ways: {
        协作稳态: { label: '出钱买下丹方，抄给各家', hint: '要拿出一笔灵石' },
        垄断繁盛: { label: '帮{power}把丹方收走', hint: '收一大笔谢礼，心魔 +6' },
        对外开拓: { label: '去外域找丹方里缺的那味药', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'xx_heir',
      title: '{sect}争位',
      text: '{sect}的老掌门坐化了，座下两个弟子争位。一个要守着祖宗的规矩，一个要带着整个宗门投到{power}门下。两边的人已经在山门前拔了剑。',
      foe: { name: '{sect}首座弟子', desc: '要带宗门投靠{power}的那一位，剑法是老掌门亲手教的。' },
      ways: {
        协作稳态: { label: '请各峰长老出来共推一位', hint: '要拿出一笔灵石打点' },
        垄断繁盛: { label: '扶投靠{power}的那位上位', hint: '收一大笔谢礼，心魔 +6' },
        分裂耗竭: { label: '替守旧的那位打一场擂台', hint: '斗法；对面是首座弟子' },
      },
    },
    {
      id: 'xx_heretic',
      title: '魔修出山',
      text: '{ruin}里钻出来一伙练血功的魔修，专挑落单的修士下手，吸干了就扔在路边。{city}的城墙上贴满了画像，一个也没抓到。',
      foe: { name: '血功魔修首领', desc: '一身血气浓得发黑，笑的时候牙缝里都是红的。' },
      ways: {
        协作稳态: { label: '联络各家一起悬赏', hint: '要拿出一笔灵石' },
        分裂耗竭: { label: '亲自追进{ruin}', hint: '斗法；领头的那个很凶' },
        对外开拓: { label: '把他们一路赶出五域', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
  ],
  机巧: [
    {
      id: 'jq_workshop',
      slots: [0, 1],
      avoid: ['M10'],
      title: '工坊夺匠',
      text: '{city}新起的工坊用机关顶了半城匠人的活计。{sect}的炼器坊接不到单子，弟子们堵在工坊门口，工坊那边请了{power}的兵来守门。',
      ways: {
        协作稳态: { label: '说合两家，机关和炼器各接各的活', hint: '要拿出一笔灵石打点' },
        垄断繁盛: { label: '入股工坊', hint: '分一大笔红利，心魔 +6' },
        分裂耗竭: { label: '替匠人砸了工坊的机关', hint: '斗法；守坊的机关傀不好对付' },
      },
    },
    {
      id: 'jq_mine',
      slots: [0, 1],
      title: '开山取矿',
      text: '为了喂饱{city}的机关，{power}要开{domain}的山取矿。山底下正压着一条老灵脉，{sect}说挖穿了地气要翻身，{power}说那是修士吓唬人。',
      ways: {
        协作稳态: { label: '出钱布阵护脉，让他们绕着灵脉挖', hint: '要拿出一笔灵石布阵' },
        垄断繁盛: { label: '帮{power}把矿开出来', hint: '收一大笔酬劳，心魔 +6' },
        对外开拓: { label: '去外域另找一处矿', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'jq_runaway',
      slots: [1, 2],
      title: '机关失控',
      text: '{city}最大的那座机关塔失了控，日夜不停地抽地火。{disaster}一带的地面已经烫得站不住人，造塔的工匠早就跑了，没人知道怎么让它停下来。',
      ways: {
        协作稳态: { label: '联合各家一起封住地火', hint: '要拿出一笔灵石布阵' },
        分裂耗竭: { label: '一个人闯进塔里把核心毁掉', hint: '斗法；塔里的机关傀会拼命' },
        对外开拓: { label: '把{disaster}的人迁到外域去', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'jq_skyboat',
      avoid: ['M10'],
      title: '云舟开航',
      text: '{power}造了一艘能载千人的云舟，要开一条从{city}去外域的航线。航线正好穿过{sect}的护山大阵，{sect}说大阵一开，山里的灵气就散了。',
      ways: {
        协作稳态: { label: '出钱改阵，给云舟留一道门', hint: '要拿出一笔灵石布阵' },
        垄断繁盛: { label: '把这条航线包下来', hint: '分一大笔船票钱，心魔 +6' },
        对外开拓: { label: '随第一班云舟出海', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'jq_puppet',
      avoid: ['M10'],
      title: '傀儡替兵',
      text: '{power}要用机关傀替下边军。被裁下来的军户没了饷银，拖家带口聚在{city}城外，傀儡营就扎在他们对面。',
      ways: {
        协作稳态: { label: '出钱安置军户', hint: '要拿出一笔灵石' },
        垄断繁盛: { label: '帮{power}把傀儡造出来', hint: '分一大笔工钱，心魔 +6' },
        分裂耗竭: { label: '拆了傀儡营', hint: '斗法；营里的机关傀不认人' },
      },
    },
  ],
  朝局: [
    {
      id: 'zj_league',
      title: '{city}会盟',
      foe: { name: '城外刺客', desc: '不想让会盟成的那一方请来的人，蒙着脸，招招奔要害。' },
      text: '{power}在{city}设坛会盟，各方都派了人来，拉拢的、观望的、暗地里不想让这盟会成的，都在城里。有人递帖子来请你，也有人在城外等着你。',
      ways: {
        协作稳态: { label: '赴会，替弱的几家说话', hint: '要拿出一笔灵石打点' },
        垄断繁盛: { label: '站到{power}身后', hint: '收一大笔谢礼，心魔 +6' },
        分裂耗竭: { label: '去城外会一会等你的人', hint: '斗法；来的是谁不好说' },
      },
    },
    {
      id: 'zj_border',
      title: '界石之争',
      foe: { name: '边军客卿', desc: '先动手的那一方请来的帮手，拿了钱，就要把这一仗打完。' },
      text: '{domain}边上两家为一块界石打了起来，先是村子对村子，后来{power}调了兵，{sect}也派了人。界石还立在原地，两边已经死了不少人。',
      ways: {
        协作稳态: { label: '重新勘界，立一块新石', hint: '要拿出一笔灵石作保' },
        分裂耗竭: { label: '把先动手的那一方打服', hint: '斗法；对方请了帮手' },
        对外开拓: { label: '带两边的流民去外域开荒', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'zj_coup',
      slots: [1, 2],
      title: '新法与旧门',
      foe: { name: '门阀私兵统领', desc: '旧门阀养了几代的家将，修为不低，只认主家。' },
      text: '{power}要在{city}推行新法，把各家私占的田地、灵脉收回来重分。旧门阀不答应，纠集私兵准备逼宫，{sect}两边都不想得罪。',
      ways: {
        协作稳态: { label: '两头说和，新法缓一步行', hint: '要拿出一笔灵石打点' },
        垄断繁盛: { label: '帮{power}压住旧门阀', hint: '分到一大笔抄没的家财，心魔 +6' },
        分裂耗竭: { label: '截住逼宫的私兵', hint: '斗法；领头的是个狠角色' },
      },
    },
    {
      id: 'zj_tax',
      title: '灵石税',
      text: '{power}要给修士加一道灵石税，按修为高低收。{sect}牵头抗税，说修士不归凡人管；{power}的税吏已经带着兵上山了。',
      foe: { name: '{power}税吏', desc: '带兵上山收税的官，自己也修过几百年，手里有一道调兵的令牌。' },
      ways: {
        协作稳态: { label: '两边谈一个都能认的数', hint: '要拿出一笔灵石打点' },
        垄断繁盛: { label: '替{power}把税收上来', hint: '分一大笔抽成，心魔 +6' },
        分裂耗竭: { label: '把税吏打下山去', hint: '斗法；税吏不是好惹的' },
      },
    },
    {
      id: 'zj_envoy',
      title: '外邦来使',
      text: '外域来了一队使团，带着没见过的货物和学问，要在{city}开一处商馆。{power}拿不定主意，{sect}说这些人来路不明。',
      ways: {
        协作稳态: { label: '作保让商馆开起来', hint: '要拿出一笔灵石作保' },
        垄断繁盛: { label: '把这条商路攥在自己手里', hint: '分一大笔货利，心魔 +6' },
        对外开拓: { label: '随使团回访外域', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
  ],
  天灾: [
    {
      id: 'tz_refugee',
      slots: [0, 1],
      title: '{disaster}告急',
      text: '{disaster}遭了大灾，活下来的人拖家带口往{city}走。{city}的城门关了一半，城外的棚子一天比一天多，{power}和{sect}都还没拿出主意。',
      ways: {
        协作稳态: { label: '出钱开粥棚，劝{city}开城门', hint: '要拿出一笔灵石' },
        垄断繁盛: { label: '替{power}收拢流民去做工', hint: '收一大笔酬劳，心魔 +6' },
        对外开拓: { label: '领一批人去外域找活路', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'tz_source',
      mainOnly: true,
      slots: [1],
      title: '灾变之源',
      text: '这场灾不像是天意。有人在{ruin}底下看见一团东西，一呼一吸，地面就跟着起伏。{sect}派去的人一个也没回来。',
      ways: {
        协作稳态: { label: '联络各家一起镇压', hint: '要拿出一笔灵石布阵' },
        分裂耗竭: { label: '下去把那东西斩了', hint: '斗法；那东西很凶' },
        对外开拓: { label: '顺着地脉去外域找它的根', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'tz_rebuild',
      slots: [2],
      title: '重整山河',
      foe: { name: '圈地豪强', desc: '趁灾圈地的豪强，身边养着一群修过几年功夫的打手。' },
      text: '灾过去了，{disaster}剩下一片烂泥地。{power}和{sect}都想主持重建，也都想借这个机会多占几块好地。',
      ways: {
        协作稳态: { label: '出钱修堤，地按户分回去', hint: '要拿出一笔灵石' },
        垄断繁盛: { label: '帮{power}把地圈下来', hint: '分到一大笔地租，心魔 +6' },
        分裂耗竭: { label: '赶走趁乱圈地的人', hint: '斗法；对方养着打手' },
      },
    },
    {
      id: 'tz_plague',
      slots: [0, 1],
      title: '{city}疫起',
      text: '{city}起了怪病，人身上先起青斑，七天后就起不来床。城里的药铺被抢空了，{power}封了城门，{sect}的人说他们有药，只是不够。',
      ways: {
        协作稳态: { label: '出钱施药，开城门放人求医', hint: '要拿出一笔灵石' },
        垄断繁盛: { label: '把药囤下来高价卖给{power}', hint: '收一大笔药钱，心魔 +6' },
        对外开拓: { label: '去外域找能治这病的药', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
    {
      id: 'tz_beast',
      mainOnly: true,
      slots: [1, 2],
      title: '兽潮',
      text: '灾后{domain}的妖兽没了吃食，成群往人住的地方冲，领头的是一头活了几千年的兽王。{power}的兵挡了三回，三回都退了。',
      foe: { name: '{domain}兽王', desc: '一身铁色鬃毛，活了几千年，比大多数修士都懂得怎么杀人。' },
      ways: {
        协作稳态: { label: '联合各家沿山筑墙', hint: '要拿出一笔灵石布阵' },
        分裂耗竭: { label: '去斩兽王', hint: '斗法；兽王很凶' },
        对外开拓: { label: '把兽潮引向外域', hint: '耗十年；得地脉灵晶两枚、修为、寿元' },
      },
    },
  ],
};

/** 动手时的对手（按类别；某件事写了 foe 的用它自己的）。 */
export const HAPPENING_FOES = {
  修仙: { name: '{sect}护法', desc: '{sect}派出来的护法长老，护短，出手不留情面。' },
  机巧: { name: '失控机关傀', desc: '一人多高的铁傀，关节里冒着地火，没有痛觉，也不会退。' },
  朝局: { name: '{power}死士', desc: '吃{power}饭长大的死士，修的是杀人的功夫。' },
  天灾: { name: '{ruin}地煞', desc: '地底积了几千年的煞气凝成的东西，没有脸，只有一张嘴。' },
};

/** 按编号找纪元大事（带上它所属的类别）。 */
export const HAPPENING_BY_ID = Object.fromEntries(
  Object.entries(ERA_HAPPENINGS).flatMap(([cat, list]) => list.map((h) => [h.id, { ...h, cat }])),
);
