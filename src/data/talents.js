/** 轮回天赋：用轮回点永久解锁，此后每一世都生效。 */
export const TALENTS = [
  {
    id: 't_suhui', name: '宿慧', cost: 2,
    desc: '历次轮回读过的典籍都记在识海里，学什么都快一步。悟性 +10。',
    apply: { attrs: { 悟性: 10 } },
  },
  {
    id: 't_daozhong', name: '道种', cost: 1,
    desc: '历次轮回的心得沉淀下来，心境更稳。道心 +12。',
    apply: { attrs: { 道心: 12 } },
  },
  {
    id: 't_tongpi', name: '铜皮', cost: 1,
    desc: '历劫锻骨的旧底子未散，筋骨生来强韧。根骨 +10。',
    apply: { attrs: { 根骨: 10 } },
  },
  {
    id: 't_lingjue', name: '灵觉', cost: 1,
    desc: '神识生来敏锐，三尺之内风吹草动尽收心底。神识 +10。',
    apply: { attrs: { 神识: 10 } },
  },
  {
    id: 't_fuyuan', name: '福缘', cost: 1,
    desc: '逢凶化吉，机缘自寻上门。气运 +18，奇遇品阶大幅提升。',
    apply: { attrs: { 气运: 18 } },
  },
  {
    id: 't_pinang', name: '皮囊', cost: 1,
    desc: '仪容出众，行于五域颇得人缘。魅力 +15，坊市额外折扣 8%，道友好感增速 +25%。',
    apply: { attrs: { 魅力: 15 }, buffs: { npcAffinity: 0.25, shopDiscount: 0.08 } },
  },
  {
    id: 't_qianshi', name: '轮回余财', cost: 1,
    desc: '往次轮回里埋下的财物，只有你知道在哪。开局灵石 +2000、引气丹 ×2，每破大境额外取回一笔余财。',
    apply: { stones: 2000, items: ['yinqi_dan', 'yinqi_dan'], flag: { 前世秘藏: true } },
  },
  {
    id: 't_jianxin', name: '剑心', cost: 3,
    desc: '历次轮回练出的剑意刻在神魂里，拿起剑就懂。根骨 +4、悟性 +2，习得《无剑诀》并携青锋剑。',
    apply: {
      attrs: { 根骨: 4, 悟性: 2 },
      techniques: [{ id: 'wujian_jue', name: '《无剑诀》', atk: 0.22, speed: 0.08, align: '正', artName: '无剑心斩' }],
      items: ['qingfeng_jian'],
    },
  },
  {
    id: 't_danhuo', name: '丹火', cost: 2,
    desc: '历次轮回炼丹的手感还在，控火成丹更稳。习得《长春功》，炼丹成丹率 +10%。',
    apply: {
      techniques: [{ id: 'changchun_gong', name: '《长春功》', lifespan: 40, speed: 0.08, align: '正', artName: '长春生机火' }],
      buffs: { alchemyBonus: 0.1 },
    },
  },
  {
    id: 't_niming', name: '逆命', cost: 3,
    desc: '曾历生死大劫，深谙天道破绽所在。全境突破成功率永久 +6%。',
    apply: { buffs: { permBreakBonus: 6 } },
  },
  {
    id: 't_changsheng', name: '长生种', cost: 2,
    desc: '血脉中残留长生道韵，生机远胜常人。寿元 +60 年。',
    apply: { lifespan: 60 },
  },
  {
    id: 't_tianwai', name: '天外残卷', cost: 3,
    desc: '识海深藏一段奇异吐纳法门，行气极顺。修炼速度 +12%，开局习得《天外吐纳篇》。',
    apply: {
      buffs: { speed: 0.12 },
      techniques: [{ id: 'tianwai_canjuan', name: '《天外吐纳篇》', speed: 0, atk: 0.06, def: 0.06, lifespan: 10, align: '中', artName: '天外星引掌' }],
    },
  },
];

export const TALENT_BY_ID = Object.fromEntries(TALENTS.map((t) => [t.id, t]));
