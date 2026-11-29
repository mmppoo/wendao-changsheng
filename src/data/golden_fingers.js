/**
 * 金手指：随身瓶、戒中残魂、面板、鉴宝镜、藏锋诀、道碑、吞噬、御兽、凡骨。tag 只写一句它做什么，不写流派。
 * perk 只写引擎里真实生效的效果；flag 键（金手指_*）被事件引用。
 */
export const GOLDEN_FINGERS = [
  {
    id: 'gf_bottle',
    name: '掌天小绿瓶',
    tag: '催熟灵草',
    icon: '瓶',
    color: '#58b98a',
    desc: '来历成谜的墨绿小瓶。子夜聚星月清辉凝露成液，滴于灵草之上，百年药性一夜可成。',
    perk: '闭关时偶有灵草凝成（结丹起为千年灵草）；洞府可「催熟灵草」，化为丹药与修为；服丹药效 +30%；开局携灵草 ×2。',
    apply: { items: ['lingcao', 'lingcao'], flag: { 金手指_绿瓶: true } },
  },
  {
    id: 'gf_sword_elder',
    name: '戒中老祖',
    tag: '残魂指点',
    icon: '戒',
    color: '#e6b95c',
    desc: '一枚不知传过几手的古旧戒指，内藏上古剑修一缕残魂。性情刻薄、眼界极高，临敌危急时会传音喝破对方破绽。',
    perk: '开局习得《太虚剑意》并携青锋剑，战力 +20%，悟性 +4、根骨 +3；参悟时悟性增幅更高；部分奇遇中可得老祖指点另辟蹊径。',
    apply: {
      items: ['qingfeng_jian'],
      techniques: [{ id: 'gf_sword_art', name: '《太虚剑意》', speed: 0.08, atk: 0.06, def: 0.02, lifespan: 0, align: '正', artName: '太虚一剑' }],
      attrs: { 悟性: 4, 根骨: 3 },
      flag: { 金手指_剑老: true },
    },
  },
  {
    id: 'gf_panel',
    name: '修仙面板',
    tag: '熟练度',
    icon: '板',
    color: '#5fb3c4',
    desc: '唯有你能看见的一方虚空玉板，吐纳修持皆化作熟练度刻度。岁月愈久，吐纳愈熟，进境随之愈快。',
    perk: '每历一年熟练度 +1，修炼速度 +1%（上限 +60%）；每破一大境，悟性 +2。',
    apply: { attrs: { 道心: 2 }, flag: { 金手指_面板: true } },
  },
  {
    id: 'gf_karma_mirror',
    name: '天机因果镜',
    tag: '鉴宝避凶',
    icon: '镜',
    color: '#7ab8d9',
    desc: '一面蒙尘古铜镜，可窥三息吉凶，亦能照出灵材宝器真伪。坊市拾漏、拍场竞价，总能先人一步。',
    perk: '神识 +6、气运 +6；奇遇与秘境寻宝成算提升；坊市、书肆、拍卖购价 -15%，拍得重宝遇尾随可识破反制；开局携护心符。',
    apply: { items: ['huxin_fu'], attrs: { 神识: 6, 气运: 6 }, flag: { 金手指_天机镜: true } },
  },
  {
    id: 'gf_stealth',
    name: '龟息藏锋诀',
    tag: '藏匿修为',
    icon: '龟',
    color: '#a3b88c',
    desc: '上古散修秘传匿息法门，藏起修为时，外人看你比实际低得更多。藏锋守拙，不争一时短长，笑到最后方为赢家。',
    perk: '道心 +6、寿元 +30 年；心魔滋生减半；受创 -18%，遁逃成算 +25%；拍得重宝遇尾随可识破反制；部分奇遇多出藏锋之选。',
    apply: { lifespan: 30, attrs: { 道心: 6 }, flag: { 金手指_苟道: true } },
  },
  {
    id: 'gf_signin',
    name: '万界道碑',
    tag: '行路得赏',
    icon: '碑',
    color: '#c08ae8',
    desc: '识海深处矗立一座无字古碑。每初临一处地界、每渡一大境，碑身便显一道古纹，降下相应造化。',
    perk: '初临各地皆得灵石赏赐（地界愈险愈厚）；每渡天劫赐灵石与破障丹；开局携 200 灵石与引气丹 ×2。',
    apply: { stones: 200, items: ['yinqi_dan', 'yinqi_dan'], flag: { 金手指_道碑: true } },
  },
  {
    id: 'gf_devour',
    name: '吞天魔功',
    tag: '吞噬精元',
    icon: '噬',
    color: '#b0466a',
    desc: '刻于古兽遗骨上的残缺魔功。每斩强敌，皆可吞炼其一身精元以补己用；只是杀意日积，心魔亦随之滋长。',
    perk: '斩敌修为 +60%，且有二成五几率吞得根骨或神识 +1；每次吞噬心魔 +2。',
    apply: { attrs: { 根骨: 2 }, flag: { 金手指_吞噬: true } },
  },
  {
    id: 'gf_beast',
    name: '御兽灵契',
    tag: '灵宠相伴',
    icon: '兽',
    color: '#d9925a',
    desc: '天生身负一道上古兽契。山野偶拾的青鸾雏鸟一见便认主相随，日后共历风霜，彼此相长。',
    perk: '开局携二阶青鸾雏鸟；灵宠全部加成 ×1.5。',
    apply: { pet: 'pet_bird', petLevel: 2, flag: { 金手指_御兽: true } },
  },
  {
    id: 'gf_none',
    name: '凡骨',
    tag: '本心问道',
    icon: '心',
    color: '#d44d38',
    desc: '不倚异宝，不借残魂，唯凭一颗向道之心，一步一印走出自己的长生路。',
    perk: '无开局异宝，但道心 +5、声望获取 +25%；开局获称号「赤手问道」；每世结算额外得 2 点轮回点。',
    apply: { attrs: { 道心: 5 }, title: '赤手问道', flag: { 金手指_无外物: true } },
  },
];

export const GOLDEN_FINGER_BY_ID = Object.fromEntries(GOLDEN_FINGERS.map((g) => [g.id, g]));

export const PETS = [
  {
    id: 'pet_turtle', name: '玄水灵龟', icon: '龟',
    desc: '壳生八卦纹，寿与天齐，擅护主减伤与渡劫护道。',
    defBonus: 0.14, atkBonus: 0, stonesBonus: 0, luckBonus: 2, exploreBonus: 0.05,
    demonResist: 0.08, tribResist: 0.10, lifespan: 40,
  },
  {
    id: 'pet_bird', name: '青鸾雏鸟', icon: '鸾',
    desc: '尾羽带风雷，日行万里，擅破阵寻宝与加快探索。',
    atkBonus: 0.12, defBonus: 0.04, stonesBonus: 0.05, luckBonus: 6, exploreBonus: 0.25,
    demonResist: 0, tribResist: 0.05,
  },
  {
    id: 'pet_beetle', name: '噬金灵虫', icon: '虫',
    desc: '吞金噬铁，群出如云，专破修士护体灵光并搜刮灵石。',
    atkBonus: 0.18, defBonus: 0.04, stonesBonus: 0.18, luckBonus: 2, exploreBonus: 0.10,
    demonResist: 0, tribResist: 0,
  },
  {
    id: 'pet_fox', name: '九尾白狐', icon: '狐',
    desc: '通灵知人心，助主稳固道心、抵御心魔与招揽奇缘。',
    atkBonus: 0.06, defBonus: 0.06, stonesBonus: 0.06, luckBonus: 5, exploreBonus: 0.12,
    demonResist: 0.25, tribResist: 0.06, charm: 6,
  },
];

export const PET_BY_ID = Object.fromEntries(PETS.map((p) => [p.id, p]));
