/**
 * 五域舆图（v8）：引擎沿用 8 个地区编号，含义按 docs/WORLD_CANON.md §2 换成第一纪元的地方。
 * theme 对应像素画布场景主题：village / market / wild / sect / tribulation / ascend。
 * 所有 enemies / marketItems / exploreRewards 均严格对应 enemies.js 与 items.js。
 * secretRealms 是事件编号（events/*），保持不变；五层秘境的名称与层名在 src/engine/game.js 的 DELVE_THEMES。
 * landmarks 是此地的原典地点（供界面读取，不影响数值）。
 */
export const REGIONS = [
  {
    id: 'qingniu',
    name: '青石镇',
    distIndex: 0,
    minRealm: 0,
    danger: 1,
    theme: 'village',
    desc: '南泽临水的一座市镇。河湾渡五更开船，市集卸菜担，东田有几亩灵田，镇郊有一座废弃的青石老窑。玄衡别院的执事每年来量一回灵田，镇上人见到修士，也就这几回。',
    specialty: '东田灵田 · 河湾渡口 · 青石老窑',
    landmarks: ['河湾渡', '青石镇市集', '东田', '青石老窑', '玄衡别院', '青石祠庙', '青石井'],
    enemies: ['wolf', 'wild_boar', 'mire_toad', 'bone_crow', 'bandit', 'rogue'],
    secretRealms: ['wn_pet_egg_1', 'wrl_qn_tomb_1', 'wrl_qn_bamboo_1'],
    veinYield: { stones: 90, expPct: 0.08, items: ['lingcao', 'chiyang_shi', 'yinqi_dan'], label: '东田灵田残脉' },
    marketItems: [
      'yinqi_dan', 'peiyuan_dan', 'liaoshang_dan', 'huiling_dan', 'jiexin_dan',
      'shenxing_fu', 'jingang_fu', 'tie_jian', 'qingmu_jia', 'lingcao', 'chiyang_shi',
      // v10.0.10 祭炼法宝的关键材料在每个坊市都买得到，高境界不必回新手地区
      'xuantie',
    ],
    exploreRewards: [
      'lingcao', 'chiyang_shi', 'yinqi_dan', 'peiyuan_dan', 'liaoshang_dan',
      'jingang_fu', 'xuantie', 'yujian_yangshen',
    ],
  },
  {
    id: 'luoxia',
    name: '临河城与芦洲',
    distIndex: 1,
    minRealm: 0,
    danger: 1,
    theme: 'market',
    desc: '南泽的粮运枢纽。临河粮码头堆着待解北上的官粮，城外南圩田和河湾堤连着全境的水患。往下游是芦洲，旧河闸被黑风寨占着，粮船过闸要交钱。',
    specialty: '临河粮码头 · 河湾堤 · 芦洲旧河闸',
    landmarks: ['临河城', '临河粮码头', '临河东市', '南圩田', '河湾堤', '菱湖', '芦洲旧河闸'],
    enemies: ['bandit', 'herb_thief', 'rogue', 'creek_spirit', 'cultivator'],
    secretRealms: ['wn_stall_leak_1', 'wrl_lx_ghost_1', 'wrl_lx_clan_1'],
    veinYield: { stones: 160, expPct: 0.09, items: ['ningqi_dan', 'xuantie', 'huiling_dan'], label: '南圩水脉采灵' },
    marketItems: [
      'yinqi_dan', 'peiyuan_dan', 'ningqi_dan', 'huiling_dan', 'liaoshang_dan',
      'zhuji_dan', 'qingxin_dan', 'huxin_fu', 'shenxing_fu', 'zhangxin_leifu',
      'qingfeng_jian', 'biling_jie', 'hanbing_jian', 'yujian_qingfeng',
      // v10.0.10 祭炼法宝的关键材料在每个坊市都买得到，高境界不必回新手地区
      'xuantie',
    ],
    exploreRewards: [
      'yinqi_dan', 'ningqi_dan', 'huiling_dan', 'qingxin_dan',
      'xuantie', 'jianqi_fu', 'biling_jie', 'yujian_qingfeng',
    ],
  },
  {
    id: 'yaosen',
    name: '青崖谷与铜谷',
    distIndex: 2,
    minRealm: 1,
    danger: 2,
    theme: 'wild',
    desc: '东岭的谷地。上游铜谷炉火通宵不熄，私矿一层层往山里挖；下游青崖谷是青崖宗的药田，七十二涧的水养着灵芝和云母草。浊浆一下来，药苗就枯，两边为这条水争了不止一代。',
    specialty: '青崖药田 · 七十二涧 · 铜谷炉坊与私矿',
    landmarks: ['青崖镇', '青崖宗药田', '七十二涧', '铜谷矿镇', '铜谷炉坊', '石泉驿'],
    enemies: ['ghost', 'spirit_ape', 'beast', 'poison_python', 'blood_bat', 'stone_golem', 'blade_rogue', 'cultivator'],
    secretRealms: ['wn_blood_trial_1', 'wrl_ys_temple_1', 'wrl_ys_nest_1'],
    veinYield: { stones: 360, expPct: 0.10, items: ['qiannian_lingcao', 'yaoshou_neidan', 'biling_yu'], label: '七十二涧采药' },
    marketItems: [
      'liaoshang_dan', 'bixue_dan', 'huiling_dan', 'juling_dan', 'zhuji_dan',
      'jiejin_dan', 'pozhang_dan', 'qingxin_dan', 'zhuyan_dan', 'lingcao',
      'qiannian_lingcao', 'yaoshou_neidan', 'biling_yu',
      'huxin_fu', 'poxie_fu', 'xuanwu_dun', 'qingming_jing', 'yujian_benlei',
      // v10.0.10 祭炼法宝的关键材料在每个坊市都买得到，高境界不必回新手地区
      'xuantie',
    ],
    exploreRewards: [
      'lingcao', 'qiannian_lingcao', 'yaoshou_neidan', 'biling_yu',
      'juling_dan', 'jiejin_dan', 'bixue_dan', 'xuantie', 'leimu', 'yujian_benlei',
    ],
  },
  {
    id: 'guixu',
    name: '玄衡群峰',
    distIndex: 3,
    minRealm: 2,
    danger: 3,
    theme: 'wild',
    desc: '玄衡宗山门所在，九峰相连。主峰的护脉大阵年久失修，宗门为补阵四处收灵石、收矿税；天机阁藏着记载地脉变迁的古卷。外人上山，要有宗门的腰牌。',
    specialty: '护脉大阵 · 天机阁 · 东岭矿税',
    landmarks: ['玄衡宗山门', '护脉大阵', '天机阁', '玄衡外门'],
    enemies: ['sea_yaksha', 'coral_demon', 'ancient_puppet', 'thunder_roc', 'corpse_general', 'blood_cult', 'sword_rogue', 'jindan_elder'],
    secretRealms: ['ink_guixu_1', 'wrl_gx_dragon_1', 'wrl_gx_fleet_1'],
    veinYield: { stones: 880, expPct: 0.11, items: ['xingchen_sha', 'guixu_shanhu', 'bihai_xuanbing'], label: '护脉灵眼汲灵' },
    marketItems: [
      'dahuan_dan', 'juling_dan', 'jiejin_dan', 'huaying_dan', 'pozhang_dan', 'qingxin_dan',
      'bingxin_dan', 'yangshen_dan', 'qiannian_lingcao', 'biling_yu', 'yaoshou_neidan',
      'leimu', 'xingchen_sha', 'guixu_shanhu', 'bihai_xuanbing',
      'huxin_fu', 'poxie_fu', 'juling_zhenfu', 'suodi_fu', 'zixiao_ling', 'canghai_zhu', 'yujian_xuanbing',
      // v10.0.10 祭炼法宝的关键材料在每个坊市都买得到，高境界不必回新手地区
      'xuantie',
    ],
    exploreRewards: [
      'qiannian_lingcao', 'biling_yu', 'leimu', 'xingchen_sha', 'guixu_shanhu', 'bihai_xuanbing',
      'jiejin_dan', 'huaying_dan', 'dahuan_dan', 'juling_zhenfu', 'yujian_bagua',
    ],
  },
  {
    id: 'beihuang',
    name: '雁门与朔川',
    distIndex: 4,
    minRealm: 3,
    danger: 4,
    theme: 'tribulation',
    desc: '雁门关以北，冬季冻土深厚，关城、堡寨和挡马墙沿山而筑。北境边军欠饷已久，外堡守不住就往关城收。关外朔川草滩是朔部的牧道，互市与争冬营的摩擦一直没断。',
    specialty: '雁门关防 · 外堡烽燧 · 朔川牧道',
    landmarks: ['雁门关', '雁门外堡', '代北屯田', '朔川草滩', '云中城'],
    enemies: ['demon_general', 'ghost_king', 'abyss_leviathan', 'blood_elder', 'bone_dragon', 'soul_reaper', 'iron_titan', 'crimson_sword'],
    secretRealms: ['wrh_bh_altar_1', 'wrh_bh_dragon_1', 'wrh_bh_market_1'],
    veinYield: { stones: 2100, expPct: 0.12, items: ['longxue_jing', 'jiuyou_mingjing', 'xuesha_jing'], label: '代北寒泉淬炼' },
    marketItems: [
      'dahuan_dan', 'huaying_dan', 'huashen_dan', 'ningying_dan', 'yuanying_dan', 'pozhang_dan',
      'bingxin_dan', 'xisui_dan', 'duangu_dan', 'yanshou_dan', 'qiannian_lingcao', 'longxue_jing',
      'jiuyou_mingjing', 'xuesha_jing', 'huxin_fu', 'poxie_fu', 'suodi_fu', 'jiuxiao_leifu',
      'wanhun_fan', 'jinwu_yi', 'taixu_jian', 'yujian_xuesha',
      // v10.0.10 祭炼法宝的关键材料在每个坊市都买得到，高境界不必回新手地区
      'xuantie', 'leimu',
    ],
    exploreRewards: [
      'qiannian_lingcao', 'xingchen_sha', 'longxue_jing', 'jiuyou_mingjing', 'xuesha_jing',
      'huaying_dan', 'huashen_dan', 'ningying_dan', 'yuanying_dan', 'dahuan_dan', 'yujian_xingchen',
    ],
  },
  {
    id: 'zhongzhou',
    name: '宁京与河洛',
    distIndex: 5,
    minRealm: 4,
    danger: 5,
    theme: 'sect',
    desc: '宁朝都城宁京所在。户部税册和地方实亩对不上，朝官要清丈，河洛门阀的庄园不肯让人量地。修士在这里多依附内廷或受朝廷供奉，没有官凭路引和门阀保人，进城都难。',
    specialty: '宁京宫阙 · 户部清丈 · 河洛门阀庄园',
    landmarks: ['宁京城', '户部', '河洛城', '河洛门阀庄园', '郑邑', '颍川'],
    enemies: [
      'demon_king', 'sword_phantom', 'star_golem', 'venom_wyrm', 'blood_fiend_king',
      'void_stalker', 'thunder_sovereign', 'void_fiend', 'heaven_envoy', 'abyss_kraken',
      'blade_saint_shade', 'nether_marshal', 'mirror_demon',
    ],
    secretRealms: ['ink_jianzhong_1', 'wrh_zz_tourney_1', 'wrh_zz_star_1'],
    veinYield: { stones: 5200, expPct: 0.13, items: ['faze_canpian', 'xukong_jing', 'qilin_jiao'], label: '河洛地脉悟道' },
    marketItems: [
      'dahuan_dan', 'huashen_dan', 'yuanying_dan', 'jianyi_dan', 'leiyuan_dan',
      'xinghui_dan', 'lianxu_dan', 'xukong_jing', 'faze_canpian', 'qilin_jiao',
      'fenghuang_yu', 'jiuzhuan_dan', 'jiuxiao_leifu', 'bagua_xuanjia', 'xinghe_shan',
      'donghuang_zhong', 'qiankun_jie', 'yujian_xukong', 'yujian_yinguo',
      // v10.0.10 祭炼法宝的关键材料在每个坊市都买得到，高境界不必回新手地区
      'xuantie', 'leimu', 'longxue_jing',
    ],
    exploreRewards: [
      'faze_canpian', 'xukong_jing', 'huashen_dan', 'lianxu_dan',
      'longxue_jing', 'qilin_jiao', 'fenghuang_yu', 'jianyi_dan', 'xinghui_dan', 'xisui_lingye',
    ],
  },
  {
    id: 'kunlun',
    name: '玉门与沙州',
    distIndex: 6,
    minRealm: 5,
    danger: 6,
    theme: 'tribulation',
    desc: '玉门关扼着西陲的咽喉，往西是沙州绿洲。十三大井是商道的命脉，玉门守军、朔部西巡牧团和通远商会靠一纸盟约共保水路，沙盗在暗处盯着井位。盐湖出盐，流沙下埋着前朝的废墟。',
    specialty: '十三大井 · 盐湖 · 玉门关',
    landmarks: ['玉门关', '沙州城', '沙州绿洲', '十三大井', '盐湖'],
    enemies: [
      'old_monster', 'chaos_beast', 'kunlun_guardian', 'crimson_asura', 'star_devourer',
      'frost_empress', 'ancient_corpse', 'immortal_sword_remnant', 'void_emperor',
      'blood_ocean_lord', 'golden_dragon_king', 'yin_yang_elder',
    ],
    secretRealms: ['ink_kunlun_1', 'wrh_kl_palace_1', 'wrh_kl_river_1'],
    veinYield: { stones: 14000, expPct: 0.15, items: ['dao_fruit', 'kunlun_shenmu', 'hundun_muqi'], label: '十三大井汲灵' },
    marketItems: [
      'dao_fruit', 'heti_dan', 'dacheng_dan', 'guangyin_lu', 'xukong_jing',
      'faze_canpian', 'kunlun_shenmu', 'hundun_muqi', 'tiandao_lotus', 'jiuzhuan_dan',
      'xianling_dan', 'taiyi_hudaofu', 'kunlun_jing', 'zhuxian_canjian', 'xuantian_baojia', 'yujian_hundun',
      'taichu_xingsui', 'xisui_lingye',
      // v10.0.10 祭炼法宝的关键材料在每个坊市都买得到，高境界不必回新手地区
      'xuantie', 'leimu', 'longxue_jing',
    ],
    exploreRewards: [
      'faze_canpian', 'dao_fruit', 'xukong_jing', 'kunlun_shenmu',
      'hundun_muqi', 'heti_dan', 'xianling_dan', 'guangyin_lu',
    ],
  },
  {
    id: 'jiuxiao',
    name: '白驼与赤霞旧府',
    distIndex: 7,
    minRealm: 6,
    danger: 7,
    theme: 'ascend',
    desc: '白驼以北是一片沙海。玄衡宗天机阁藏本记载，这里数千年前是古修诸派驻跸的赤霞旧府，后来为争地心磁砂妄引天火地脉，灵根崩毁，千里沃壤化为流沙。残殿埋在沙下，风大时露出一角。',
    specialty: '赤霞旧府 · 地心磁砂 · 灵根崩毁之地',
    landmarks: ['白驼驿', '白驼废墟', '赤霞旧府'],
    enemies: [
      'ancient_corpse', 'sky_arbiter', 'thunder_tribulation_avatar', 'fallen_immortal',
      'chaos_leviathan', 'karmic_demon_lord', 'celestial_warden', 'primordial_sword_immortal',
      'abyssal_immortal_demon',
    ],
    secretRealms: ['wrh_jx_gate_1', 'wrh_jx_fallen_1', 'wrh_jx_omen_1'],
    veinYield: { stones: 32000, expPct: 0.18, items: ['tiandao_lotus', 'jiuxiao_leijie', 'hundun_lingye', 'yuwaixinghe'], label: '磁砂残脉引气' },
    marketItems: [
      'tianjie_dan', 'dujie_shengdan', 'tiandao_lotus', 'xianling_dan', 'changsheng_guo',
      'hundun_lingye', 'dao_fruit', 'jiuzhuan_dan', 'jiuxiao_leijie', 'yuwaixinghe',
      'taiyi_hudaofu', 'hundun_zhong', 'taichu_xianjian',
      'taichu_xingsui', 'jiutian_xianjingsui', 'wanjie_buxiu_zhi', 'hunyuan_daojing',
      // v10.0.10 祭炼法宝的关键材料在每个坊市都买得到，高境界不必回新手地区
      'xuantie', 'leimu', 'longxue_jing',
    ],
    exploreRewards: [
      'tiandao_lotus', 'xianling_dan', 'tianjie_dan', 'dujie_shengdan',
      'jiuxiao_leijie', 'hundun_lingye', 'changsheng_guo', 'faze_canpian', 'yuwaixinghe',
    ],
  },
];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
