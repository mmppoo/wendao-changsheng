import { NPC_BY_ID } from '../npcs.js';

/** 优先按实际绑定的道侣性别判断（兼容旧档女号结侣宋宜/苏晚晴不穿帮）。 */
function isMaleSpouse(s) {
  const spId = s?.char?.spouseNpcId;
  if (spId) {
    const def = NPC_BY_ID[spId] || s?.dynamicFriends?.[spId];
    if (def?.gender) return def.gender === '男';
  }
  if (s?.flags?.['道侣']) return false;
  return s?.char?.gender === '女';
}

/** 主线级剧情链：由 STORY_TRIGGERS 在满足条件时插入当前回合。 */
export const STORY_EVENTS = [
  {
    id: 'story_jade_1', title: '玉牌', pool: 'story', tier: 3, weight: 0, minRealm: 0,
    text: '那枚刻着你名字的玉牌，又出现在你的枕边。\n\n你明明没有把它带出那座石洞。',
    choices: [
      {
        label: '握住它', hint: '',
        outcome: {
          text: '玉牌发热，你听见一个很老的声音：\n\n「第九个了。」\n\n「什么第九个？」\n「第九个拿到这块牌的人。前八个，都没能活到寿终。」',
          effects: { flag: { 玉牌说话: true } },
          goto: 'story_jade_2',
        },
      },
      {
        label: '把它砸碎', hint: '力量检定',
        roll: {
          p: 0.45, attrs: { 根骨: 0.01 },
          success: { text: '玉牌碎了。碎片里流出一缕黑气，散在空气里。\n\n你听见一声很轻的叹息。', effects: { demon: -10, attrs: { 道心: 3 }, flag: { 玉牌碎: true } } },
          fail: { text: '你砸下去，玉牌没碎，你的手流血了。血被它吸了进去。', effects: { hp: -20, demon: 10 } },
        },
      },
    ],
  },
  {
    id: 'story_jade_2', title: '第九个', pool: 'story', tier: 3, weight: 0,
    text: '玉牌里的声音继续说：\n\n「我们是同一块料子做的。每死一个，就换一个。你是第九个。」\n\n「那我死了呢？」\n「第十个。」',
    choices: [
      {
        label: '问：怎么破解', hint: '',
        outcome: { text: '「破不了。」它说，「除非你活得比它久。」\n\n「它是谁？」\n\n「它是写这块牌子的人。」', effects: { flag: { 玉牌来历: true } }, goto: 'story_jade_3' },
      },
      {
        label: '托人把玉牌扔进熔炉', hint: '花费 200 灵石雇人',
        require: 'stones >= 200', requireHint: '没有灵石',
        cost: { stones: 200 },
        outcome: { text: '你托铜谷炉坊的匠人，把玉牌扔进了熔铜的炉膛。\n\n三个月后，它又出现在你的枕边，边缘有一点焦。', effects: { demon: 5, flag: { 玉牌烧过: true } }, goto: 'story_jade_3' },
      },
    ],
  },
  {
    id: 'story_jade_3', title: '写牌子的人', pool: 'story', tier: 4, weight: 0,
    text: '你按声音的指引，在一座无名山下挖了三丈。\n\n挖出一口棺材。棺材里没有人，只有一块和玉牌一模一样的石碑，碑上刻着：\n\n「此生不许成仙。」',
    choices: [
      {
        label: '在碑上刻自己的名字', hint: '逆天',
        outcome: {
          text: '你刻完了最后一笔，碑裂了。\n\n天上打了一个雷，很远。\n\n你听见那个声音笑了：「有胆子。第十个，也许不一样。」',
          effects: { attrs: { 道心: 10, 悟性: 5 }, lifespan: 50, expPct: 0.4, title: '刻碑人', flag: { 刻碑: true } },
        },
      },
      {
        label: '把碑埋回去', hint: '稳',
        outcome: { text: '你把土填回去，踩实，又在上面种了一棵草。\n\n「我不惹你，你也别惹我。」你说。\n\n风把草吹得晃了晃。', effects: { attrs: { 道心: 5 }, demon: -10 } },
      },
    ],
  },
  {
    id: 'story_mother_1', title: '血色玉牌', pool: 'story', tier: 3, weight: 0, minRealm: 1,
    text: '你贴身的血玉牌忽然烫起来。\n\n你听见一个女人的声音，很轻，像隔着很多年：\n\n「别回西陲。」\n\n然后是一阵铁链拖地的声音。',
    choices: [
      {
        label: '回西陲', hint: '危险',
        outcome: { text: '你连夜西上。越往西，血玉牌越烫。\n\n在赤霞遗脉的山门外，你看见一根石柱，柱上锁着一具骨架。骨架的手腕上，系着和你一样的红绳。', effects: { flag: { 见母骸: true } }, goto: 'story_mother_2' },
      },
      {
        label: '不去', hint: '',
        outcome: { text: '你把玉牌塞进储物袋最深处。\n\n那天夜里，你梦见一个女人背对着你，一直在走。你追不上。', effects: { demon: 8, attrs: { 道心: 2 } } },
      },
    ],
  },
  {
    id: 'story_mother_2', title: '血池底', pool: 'story', tier: 4, weight: 0,
    text: '你潜入血池。池底有一座倒悬的宫殿，宫殿里全是镜子。\n\n每面镜子里都有一个女人，长得都一样。她们同时开口：\n\n「你终于来了。」',
    choices: [
      {
        label: '找出真的那个', hint: '神识检定',
        roll: {
          p: 0.5, attrs: { 神识: 0.012 },
          success: { text: '你闭上眼，用神识一寸寸摸过去。第七面镜子是温的。\n\n你伸手进去，牵出一缕残魂。她看着你，眼泪掉下来：「长这么大了。」', effects: { attrs: { 神识: 5, 道心: 4 }, flag: { 母魂: true } }, goto: 'story_mother_3' },
          fail: { text: '你分不清。所有的镜子都在喊你。你在宫殿里转了很久，最后被血池的水推了出来。', effects: { hp: -60, demon: 10 } },
        },
      },
      {
        label: '打碎所有镜子', hint: '',
        outcome: { text: '镜子全碎了。碎片里映出几千个你。\n\n你站在中间，忽然发现自己也在碎。', effects: { hp: -40, demon: 12 } },
      },
    ],
  },
  {
    id: 'story_mother_3', title: '残魂', pool: 'story', tier: 4, weight: 0,
    text: '母亲的残魂只够说三句话。\n\n「你父亲不是魔。」\n「赤霞遗脉在养一个东西。」\n「别让它看见你。」',
    choices: [
      {
        label: '问她：那你呢', hint: '',
        outcome: { text: '她笑了笑，开始变淡。\n\n「我啊……我这一辈子，就做对了一件事。」\n\n「什么？」\n\n「把你送出去了。」\n\n她散了。血玉牌裂成两半。', effects: { attrs: { 道心: 8 }, demon: -20, lifespan: 30, title: '母赠', items: ['xueyu'], flag: { 母魂散: true } } },
      },
      {
        label: '把她的残魂收进玉牌', hint: '逆天而行',
        outcome: { text: '你用禁术把残魂封进玉牌。\n\n她还在，但再也不能说话了。你贴身带着它，像带着一块石头。', effects: { demon: 15, attrs: { 神识: 5 }, flag: { 母魂封: true } } },
      },
    ],
  },
  {
    id: 'story_cave_1', title: '洞天', pool: 'story', tier: 4, weight: 0, minRealm: 2,
    text: '你在山中避雨，误入一处石缝。\n\n石缝后面是一个小世界：一亩田，一间屋，一口井。田里的稻子熟了，没有人收。\n\n屋里的桌上有一封信，信上写：「给下一个进来的人。」',
    choices: [
      {
        label: '读信', hint: '',
        outcome: {
          text: '「我筑基一百九十年，没能结丹。\n\n这地方是我一块一块搬出来的。我死之前把它留在这儿，谁进来归谁。\n\n只有一个条件：别让它荒了。」',
          effects: { flag: { 洞天: true }, attrs: { 道心: 3 } },
          goto: 'story_cave_2',
        },
      },
      {
        label: '先看看井', hint: '',
        outcome: { text: '井里有水，水面上浮着一层灵气，浓得几乎成雾。\n\n你捧起一口喝了。经脉里像过了一阵春风。', effects: { expPct: 0.3, flag: { 洞天: true } }, goto: 'story_cave_2' },
      },
    ],
  },
  {
    id: 'story_cave_2', title: '一亩田', pool: 'story', tier: 4, weight: 0,
    text: '你在这里住了下来。\n\n白天种田，晚上打坐。田里的稻子收了一茬，又种了一茬。\n\n有一天你在田埂上坐着，忽然觉得，这样过一辈子也不错。',
    choices: [
      {
        label: '留下', hint: '放弃一部分野心',
        outcome: { text: '你在这里住了三年。\n\n三年后你走出石缝，境界没涨多少，但整个人像被水洗过。\n\n石缝在你身后合上了。', effects: { attrs: { 道心: 10, 悟性: 5 }, demon: -20, expPct: 0.3, flag: { 洞天居住: true }, time: 36 } },
      },
      {
        label: '把洞天炼成自己的', hint: '空间灵根专属',
        require: 'char.rootId === "kongjian"', requireHint: '你没有撕裂虚空的本事',
        outcome: { text: '你用了七天，把整个小世界折起来，收进袖子里。\n\n从此你随身带着一亩田。累的时候进去坐坐。', effects: { attrs: { 神识: 10 }, lifespan: 100, flag: { 随身洞天: true }, title: '洞天主人' } },
      },
    ],
  },
  {
    id: 'story_lover_1', title: '一个人', pool: 'story', tier: 3, weight: 0, minRealm: 1,
    require: 'flag("道侣") && !flag("道侣已故")',
    text: (s) => (isMaleSpouse(s)
      ? '夜深回到洞府，院角石灯还亮着。\n\n他坐在灯下，膝上横着你早年用旧的那柄长剑，正拿一块青石细细磨去刃口崩出的暗缺；石桌小泥炉上温着一壶清酒，水汽轻响，不知已等了多久。'
      : '夜深回到洞府，窗下油灯还亮着。\n\n她坐在灯下，手边整整齐齐排着替你分拣好的丹瓶，膝上却摊着一件旧道袍，正一针一针补着袖口的破处——那是你早年穿旧的衣裳，早该收进箱底了。'),
    choices: [
      {
        id: 'stay_with_lover',
        label: (s) => (isMaleSpouse(s) ? '坐下，陪他' : '坐下，陪她'),
        hint: '静坐相伴',
        outcome: {
          text: (s) => (isMaleSpouse(s)
            ? '你在石凳上坐下，替他斟满两盏温酒。他停下手里的磨剑石，与你对饮了一夜，谁也没提山外的风波。\n\n天快亮时，剑刃上的旧缺磨平了，壶里的酒也刚好见底。'
            : '你在灯下坐了一夜。她没说话，你也没说，只听见银针穿过粗布的轻响。\n\n天亮时，旧袍补好了，针脚细密得看不出裂痕。'),
          effects: { relation: { 道侣: 20 }, attrs: { 道心: 3 } },
        },
      },
      {
        id: 'go_seclusion',
        label: '说：我要闭关了',
        hint: '转身入静',
        outcome: {
          text: (s) => (isMaleSpouse(s)
            ? '他磨剑的手顿了一下，随即抬头温和一笑：「去吧，酒我留着，等你出关再温。」\n\n你走到石室门口，听见院里泥炉撤火、青石落地的轻响。'
            : '她抬起头，笑了一下：「去吧，丹瓶都替你按品阶摆好了。」\n\n你走到门口，听见身后银针掉在青砖上的轻响。'),
          effects: { relation: { 道侣: -20 }, demon: 5 },
        },
      },
    ],
  },
  {
    id: 'story_lover_2', title: '同心护道', pool: 'story', once: true, tier: 4, weight: 0, minRealm: 4,
    require: 'flag("道侣") && !flag("道侣已故")',
    text: (s) => {
      const male = isMaleSpouse(s);
      const p = male ? '他' : '她';
      const detail = male
        ? '他从袖中取出一块温养多年的双生温魂玉，剑指轻划，将玉胚一分为二。月色落在他鬓边，比当年初识时多了几分沉静：「化神往后，每一次叩关都是生死大劫。我不要你独自扛雷。」'
        : '她从袖中取出一块温养多年的双生温魂玉，指尖凝起灵光，将玉胚一分为二。月色落在她眉眼间，一如当年初见时清澈：「化神往后，天威难测。你每入险地，我总要留一盏魂灯才安心。」';
      return `不知不觉，你们已并肩走过数百年风霜。山下的城池换了旗号，早年认得的故人多半化作了青冢，唯有洞府廊下还坐着两个人。\n\n今夜山月极清，${detail}\n\n${p}将其中半枚魂玉递到你掌心，要与你各分一缕本源神魂与寿元烙入玉中，结下生死相护的同心护道契。`;
    },
    choices: [
      {
        label: '分缕神魂入玉，共刻同心护道契',
        hint: '共立魂契',
        outcome: {
          text: (s) => {
            const p = isMaleSpouse(s) ? '他' : '她';
            return `你们指尖相抵，两缕本源真元在双生玉中交融成环，化作一道温润金纹没入彼此眉心。\n\n${p}握紧另外半枚魂玉，冲你展颜一笑：「往后纵遇绝境死劫，这一剑一雷，也有我替你先挡半分。」`;
          },
          effects: {
            lifespan: 80,
            attrs: { 道心: 6 },
            demon: -15,
            shield: 1,
            relation: { 道侣: 15 },
            flag: { 同心护道契: true },
          },
        },
      },
      {
        label: '多渡一成本源温养对方，将护身灵光留予伴侣',
        hint: '倾力护持',
        outcome: {
          text: (s) => {
            const p = isMaleSpouse(s) ? '他' : '她';
            return `落契成印的一瞬，你悄然多渡去一缕生机替${p}洗炼暗伤。${p}立时察觉，嗔怪地看了你一眼，反手亦将凝成的护体金光推回你心口。\n\n两枚魂玉在夜风里同时轻鸣，识海积压多年的杂念如春雪消融。`;
          },
          effects: {
            lifespan: 80,
            attrs: { 道心: 6 },
            demon: -15,
            shield: 1,
            relation: { 道侣: 20 },
            flag: { 同心护道契: true },
          },
        },
      },
    ],
  },
  {
    id: 'story_ascend_1', title: '天门', pool: 'story', tier: 5, weight: 0, minRealm: 8,
    text: '你站在山巅。天上有门，门是虚的，看得见，摸不着。\n\n守门的神将低头看你：「你要进来吗？」\n\n「进去之后呢？」\n「进去之后就再也回不来了。」',
    choices: [
      {
        label: '进去', hint: '踏入天门，飞升上界',
        outcome: { text: '你迈出一步，山河在脚下远去。', effects: { realmSet: 9 }, ending: 'e_ascend', dynamicAscend: true },
      },
      {
        label: '再等等', hint: '抗拒天门牵引（承受天威反噬，三次拒飞升可证红尘仙）',
        outcome: { text: '你硬扛着天门的威压退回山巅，气血翻涌，神魂被天道排斥，震得生疼。神将面无表情地关上了门，天边的云海慢慢散了。', effects: { counter: { refuse_ascend: 1 }, hpPct: -0.25, demon: 12, reputation: 50 } },
      },
    ],
  },
];

export const STORY_TRIGGERS = [
  { id: 'story_jade_1', when: 'flag("同名玉牌") && !flag("story:story_jade_1")' },
  { id: 'story_mother_1', when: 'char.originId === "demon_child" && realm >= 1 && !flag("story:story_mother_1")' },
  { id: 'story_cave_1', when: 'realm >= 2 && age >= 60 && !flag("story:story_cave_1")' },
  { id: 'story_lover_1', when: 'flag("道侣") && !flag("道侣已故") && realm >= 2 && !flag("story:story_lover_1")' },
  { id: 'story_lover_2', when: 'flag("道侣") && !flag("道侣已故") && realm >= 4 && rel("道侣") >= 55 && !flag("story:story_lover_2")' },
];
