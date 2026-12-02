/**
 * v9.8.1 大劫（长闭关、十载悟道时有概率撞上，结丹以后才会出现）：
 * 玩家反馈「一路闭关就到大罗、后九千年挂机」，这里让长闭关有真实的风险。
 * - 迎战一项不设败北分支：打输即身死（护心符、护体仙符仍可抵一次）。
 * - 另有保命选项，但要付出洞府、灵石、修为的代价。
 * 只用原典已有势力与设定：赤霞遗脉、地脉、心魔。
 * 触发频率与冷却见 engine/game.js maybeGreatCalamity。
 */

// 由 scratch 模拟标定：中等养成在各境界硬拼约 25% 身死（下标 = 境界，0~1 不会触发）
// 大罗只有一层，单独标定
const BLOOD = [1, 1, 1.3, 1.74, 1.22, 1.32, 1.35, 1.41, 1.5, 1.58, 1.62, 1.6, 1.25];
const MIRROR = [1, 1, 1.91, 2.03, 1.42, 1.47, 1.51, 1.55, 1.63, 1.71, 1.77, 1.75, 1.32];
const scaled = (arr, k) => arr.map((x) => +(x * k).toFixed(2));
// 大劫里的斗法不能半路逃：要逃就在开打前选保命的那一项
const NO_FLEE = {
  noFlee: true,
  noFleeText: '退路已断，只能分出生死',
  draw: {
    text: '你们缠斗到天亮，谁也没能杀了谁。对方带着伤退走，你也伤得不轻，洞府被打烂了大半。',
    effects: { caveLevel: -1, stonesPct: -0.3, injury: 2 },
  },
};
// 提示写成函数就不会被通用的提示清洗删掉代价说明
const raw = (t) => () => t;
// 迎战选项的提示里带上对手强弱的大概，让玩家自己权衡打还是退
const withOdds = (base, choiceIndex) => (s, game) => {
  const odds = game?.combatOdds?.({ choiceIndex });
  return odds ? `${base} · ${odds.label}` : base;
};

export const GREAT_CALAMITY_EVENTS = [
  {
    id: 'gc_prep_scout',
    title: '截杀血修探子',
    pool: 'story',
    tier: 4,
    weight: 0,
    minRealm: 2,
    text: '这些日子洞府附近总有人转悠。你顺着他们留下的血腥气找过去，在三十里外的破庙里摸到了两个赤霞遗脉的探子，正对着一张草图低声说话，图上画的是你的洞府。\n\n斩了他们，那边就少了眼睛；可要是失手，你就是替人家送上门的消息。',
    choices: [
      {
        label: '动手，一个都不放走',
        hint: '斗法 · 耗两年 · 赢了算一项大劫准备',
        months: 24,
        combat: {
          enemy: 'blood_elder',
          matchRealm: 'player',
          scaleMultByRealm: scaled(BLOOD, 0.62),
          displayName: '赤霞血修探子',
          desc: '赤霞遗脉放出来踩点的探子，身上带着血遁符。',
          win: {
            text: '两个探子都没能跑掉。你把那张画着洞府的草图烧了，顺手搜出半袋灵石。\n\n赤霞那边少了眼睛，真打上门来时，他们会摸不清你的底细。',
            effects: { flag: { gcprep_scout: true }, stones: 1200, reputation: 40 },
          },
        },
      },
      {
        label: '先不打草惊蛇',
        hint: '回洞府',
        outcome: { text: '你悄悄退了回去，记下了他们落脚的地方。' },
      },
    ],
  },
  {
    id: 'gc_blood_raid',
    title: '大劫 · 血修夺基',
    pool: 'story',
    tier: 5,
    weight: 0,
    minRealm: 2,
    text: '闭关到第几个年头，你已经记不清了。那天夜里，洞府外的禁制一层一层灭了下去，灭得很安静。\n\n来的是赤霞遗脉的掠灵血修。他们循着你闭关时外泄的灵压找了很久，石门外有人低声说：「道基养得正好，再等就老了。」\n\n洞府只有一个出口。',
    choices: [
      {
        label: '破关而出，正面迎战',
        hint: withOdds('生死斗法 · 败则身死', 0),
        combat: {
          enemy: 'blood_elder',
          matchRealm: 'player',
          scaleMultByRealm: BLOOD, ...NO_FLEE,
          displayName: '赤霞掠灵血修',
          desc: '赤霞遗脉的掠灵者，专抽闭关修士的道基炼药。',
          win: {
            text: '石门外最后一个血修倒下时，天已经亮了。你在他身上搜出一张名单，上面还有十几个闭关修士的名字，你的那一行已被朱笔圈过。\n\n你把名单烧了，回洞府重新封上禁制。这一回，封了三层。',
            effects: { stones: 3000, expPct: 0.3, reputation: 120, attrs: { 道心: 4 }, karma: 20 },
          },
        },
      },
      {
        label: '弃了洞府，从后山暗道遁走',
        hint: raw('神识与气运检定 · 失手会被追上，那一战不能逃、输了就死'),
        roll: {
          p: 0.72,
          attrs: { 神识: 0.01, 气运: 0.01 },
          success: {
            text: '你没回头。暗道尽头是一条山涧，你顺水漂出去三十里才敢上岸。\n\n半个月后你回去看过一次，洞府被翻了个底朝天，聚灵阵的阵眼被生生挖走。人还活着，别的都可以再攒。',
            effects: { caveLevel: -1, stonesPct: -0.3, attrs: { 道心: -2 } },
          },
          fail: {
            text: '暗道走到一半，身后有了脚步声。追上来的人不多，可前面的出口塌了，你只能回身。',
            combat: {
              enemy: 'blood_elder',
              matchRealm: 'player',
              scaleMultByRealm: scaled(BLOOD, 0.85), ...NO_FLEE,
              displayName: '截杀的赤霞血修',
              desc: '只追上来几个人，但退路已经被堵死了。',
              win: {
                text: '你从包围里杀了出来，浑身是血，有一半是自己的。洞府是回不去了。',
                effects: { caveLevel: -1, stonesPct: -0.2, injury: 1, expPct: 0.2 },
              },
            },
          },
        },
      },
      {
        label: '催动洞府聚灵大阵死守',
        hint: raw('道心检定 · 守不住就得拼命，那一战不能逃、输了就死'),
        roll: {
          p: 0.42,
          attrs: { 道心: 0.012 },
          success: {
            text: '你把聚灵阵逆转成杀阵，灵脉的力量顺着阵纹倒灌出去。门外传来几声闷哼，然后是远去的脚步声。\n\n阵眼烧坏了一角，修起来要不少灵石，但洞府守住了。',
            effects: { stonesPct: -0.15, attrs: { 道心: 3 }, reputation: 60 },
          },
          fail: {
            text: '阵法撑了三天，第四天清晨碎了。他们进来的时候，你还没来得及站起来。',
            combat: {
              enemy: 'blood_elder',
              matchRealm: 'player',
              scaleMultByRealm: scaled(BLOOD, 0.92), ...NO_FLEE,
              displayName: '破阵而入的赤霞血修',
              desc: '阵破之后，他们一拥而入。',
              win: {
                text: '你守住了，但洞府毁了大半。',
                effects: { caveLevel: -1, injury: 1, expPct: 0.15 },
              },
            },
          },
        },
      },
    ],
  },
  {
    id: 'gc_earth_vein',
    title: '大劫 · 地脉暴走',
    pool: 'story',
    tier: 5,
    weight: 0,
    minRealm: 2,
    text: '闭关正到要紧处，脚下的地脉忽然翻了个身。\n\n先是石壁渗出热气，接着整座山都在抖。聚灵阵引来的灵脉失了控，像一条被惊醒的蛇，在洞府底下来回冲撞。再这样下去，要么山塌，要么你经脉先炸。',
    choices: [
      {
        label: '以身为阵眼，强行镇住地脉',
        hint: raw('根骨与道心检定 · 失手重伤、折寿四十年、洞府降一阶'),
        roll: {
          p: 0.45,
          attrs: { 根骨: 0.012, 道心: 0.01 },
          success: {
            text: '你把自己钉在阵眼上，用经脉去接那股乱冲的灵脉。七天七夜之后，地脉安静了，顺着你的经脉沉回地底。\n\n你出关时，修为往前走了一大截，鬓边多了几根白发。',
            effects: { expPct: 0.55, attrs: { 根骨: 3, 道心: 3 }, lawExp: 60 },
          },
          fail: {
            text: '你没镇住。地脉从你的经脉里穿过去，把半座山掀了起来。你被埋在碎石底下三个月才爬出来，经脉断了好几处。',
            effects: { hpPct: -0.7, injury: 2, lifespan: -40, caveLevel: -1, demon: 10 },
          },
        },
      },
      {
        label: '散去聚灵阵，舍了这处洞府',
        hint: raw('保命 · 洞府降一阶、修为散去四成、灵石损两成、折寿二十年'),
        outcome: {
          text: '你亲手拆了聚灵阵，地脉没了牵引，慢慢沉了下去。山保住了，洞府也废了，这些年攒下的灵气散了大半，人也像老了一截。',
          effects: { caveLevel: -1, expLossPct: 0.4, stonesPct: -0.2, lifespan: -20 },
        },
      },
    ],
  },
  {
    id: 'gc_heart_backlash',
    title: '大劫 · 心魔破关',
    pool: 'story',
    tier: 5,
    weight: 0,
    minRealm: 2,
    text: '枯坐太久，你以为心里那些东西早就磨干净了。\n\n它就是挑这个时候出来的。静室里多了一个人，坐在你对面，长着你的脸，说着你这些年没说出口的话。它说：「你修了这么久，到底是为了什么？」\n\n你答不上来，它就笑了。',
    choices: [
      {
        label: '起身斩了它',
        hint: withOdds('生死斗法 · 败则走火入魔而亡', 0),
        combat: {
          enemy: 'cultivator',
          matchRealm: 'player',
          scaleMultByRealm: MIRROR, ...NO_FLEE,
          displayName: '心魔',
          desc: '它和你长得一模一样，它知道你所有的怕。',
          win: {
            text: '它散了，散之前看了你一眼，像是有点失望。\n\n静室里只剩你一个人。你坐了很久，然后把那个问题写在了墙上，打算慢慢想。',
            effects: { attrs: { 道心: 6 }, demon: -40, lawExp: 80 },
          },
        },
      },
      {
        label: '自散三成修为，把它压回去',
        hint: raw('保命 · 修为散去三成、悟性受挫、灵石损两成、折寿三十年'),
        outcome: {
          text: '你没跟它打。你把经脉里的灵力散出去三成，心魔没了依托，一点点淡了。\n\n你知道它没死，只是睡了。散掉的那些年月，也回不来了。',
          effects: { expLossPct: 0.3, stonesPct: -0.2, attrs: { 悟性: -3 }, lifespan: -30, demon: -20 },
        },
      },
    ],
  },
];
