/**
 * 选项提示清洗与姿态规整：
 * 1. 只保留客观门槛与成本（花费、耗时、检定、斗法、折寿、业力、有风险），彻底洗掉「得财」「稳赚」「零风险」「获重宝」等功利结果剧透；
 * 2. 金仙宿命定局说明、灵兽择主与门规说明原样保留；
 * 3. 若原提示本身已是 2~6 字且不含任何收益/安危剧透的中性行动姿态短签（如「入格物馆」「谨慎退避」「静观其变」），予以保留。
 */
const ATTR = '(?:悟性|根骨|神识|道心|气运|魅力|身法|灵力|剑意|心性|名望|声望|业力|心魔|力量|定力|雷法|空间|阵道|丹道|光阴)';
const CHECK = new RegExp(`(${ATTR}(?:\\s*[与和/、]\\s*${ATTR})*)\\s*(检定|≥\\s*\\d+)`);
const NUM_COST = /(?:花费|耗费|耗|付|需|交|花)?\s*(\d[\d,]*)\s*(灵石|灵力|贡献)/;
const ITEM_COST = /^(?:消耗|交出|献出|耗(?=[^尽损时费灵寿]))\s*([^\s·，,（(]{1,10}?)(?=$|[，,·\s（(]|换|得|获|以|则|助|稳|轻|满|无)/;
const NEED_REALM = /^需\s*((?:炼气|筑基|结丹|元婴|化神|炼虚|合体|大乘|渡劫|真仙|金仙|太乙)[^\s·，,]{0,4}?)(?:以上)?$/;
const TIME = /^(?:耗费?|耗时|耗灵力|闭关|费时|以修为[^\s·，,]{0,4})?\s*([一二两三四五六七八九十半]{1,3}|\d{1,3})\s*(?:个)?(月|年)(?!光|华|色|轻|纪|少|老|间|前|后|来|一度)/;
const FIGHT = /^(?:斗法|强敌试炼|终极斗法)|^战(?!斗|场|乱|事|火|功|意)[^\s·]{1,16}$|战斗|一战|交手|对决|死战|恶战|硬仗|决战|之战|搏杀|斗一场|力战|傀战|硬战|实战|交锋|迎战|比试/;
const RISK = /有风险|凶险|(?<![无零低没])风险|失手|未必|吉凶难料|九死|危险|极险|赌命|代价未知|代价重|有代价|万劫|可能遇到/;
const LIFE = /折寿|损寿|减寿|寿元$|赌寿|少活/;
const CN_COST = /^(?:花费?|付|耗)?\s*([一二两三四五六七八九十百千万]+)\s*(灵石|贡献)$/;
const NEED = /^需\s*([^\s·，,；;]{1,18})$/;
const ROOT = /^([^\s·]{1,2}灵根)$/;
const EXCLUSIVE = /^([^\s·]{2,6})专属$/;

// 主动挑选类（孵哪只灵兽）、门规以及金仙宿命机制转型说明，原样保留
const KEEP_WHOLE = /^(?:得伴生灵兽|门规：|宿命(?:升华|归元|落幕)\s*·)/;

// 功利收益、数值涨跌与「零风险/稳赚」结果剧透黑名单
const SPOILER_RE = /得财|发财|大财|横财|取酬|报酬|重赏|厚赏|重谢|厚谢|赏赐|赠礼|稳赚|大赚|血赚|稳获|稳得|稳拿|白拿|必得|必成|零风险|无风险|低风险|无险|无伤|无损|无耗|稳妥|安全|全身而退|满载而归|保命|暴涨|大涨|大进|大增|猛涨|双升|齐升|翻倍|减半|大减|顿消|全消|清空|获利|得益|好处|便宜|捡漏|机缘|重宝|至宝|灵石|丹药|法宝|仙丹|神兵|秘籍|功法|灵材|奇珍|修为|寿元|气运|名声|声望|贡献|善缘|功德|心魔|道心|悟性|根骨|神识|魅力|法则|称号|道果|紫气|星核|解锁|开启|点亮|触发|直通|错失|损失|受损|大跌|名动|震动|名震/;
const VAGUE_FILLER_RE = /^(?:和平|普通|保守|中立|常规|默认|忍|贪|谦|逃)$/;

function pick(seg) {
  const out = [];
  const s = seg.trim();
  if (!s) return out;
  const ex = s.match(EXCLUSIVE);
  if (ex) return [`${ex[1]}专属`];
  if (FIGHT.test(s)) return [/越阶/.test(s) ? '越阶斗法' : '斗法', ...(RISK.test(s) ? ['有风险'] : [])];
  const t = s.match(TIME);
  if (t) out.push(`${t[1] === '二' ? '两' : t[1]}${t[2]}`);
  const n = s.match(NUM_COST);
  if (n) out.push(n[2] === '灵力' ? `耗 ${n[1]} 灵力` : `花费 ${n[1]} ${n[2]}`);
  const ck = s.match(CHECK) || (() => { const m = s.match(new RegExp(`^需?\\s*(${ATTR})\\s*(\\d+)$`)); return m && [m[0], m[1], `≥ ${m[2]}`]; })();
  if (ck) out.push(/检定/.test(ck[2]) ? `${ck[1].replace(/\s+/g, '')}检定` : `${ck[1]} ${ck[2].replace(/\s+/g, ' ')}`);
  const nr = !ck && (s.match(NEED_REALM) || (!n && s.match(NEED)));
  if (nr && !SPOILER_RE.test(nr[1])) out.push(`需${nr[1].replace(/以上$/, '')}`);
  const cn = s.match(CN_COST);
  if (cn) out.push(`花费${cn[1]}${cn[2]}`);
  const rt = s.match(ROOT);
  if (rt) out.push(rt[1]);
  if (/^耗(?:损)?灵力/.test(s) && !n) out.push('耗灵力');
  if (/^耗(?:损)?气血|自损气血|伤身/.test(s)) out.push('耗损气血');
  const it = !n && !nr && !ck && s.match(ITEM_COST);
  if (it && !/^[一二两三四五六七八九十半\d]+[月年]/.test(it[1])) out.push(`消耗${it[1]}`);
  if (LIFE.test(s)) out.push('折寿');
  if (/^(?:沾|背|造|损)?业力$|沾业力|背业力|造业/.test(s) && !ck) out.push('业力');
  if (RISK.test(s)) out.push('有风险');
  if (out.length === 0 && /^[\u4e00-\u9fa5]{2,6}$/.test(s) && !SPOILER_RE.test(s) && !VAGUE_FILLER_RE.test(s)) {
    out.push(s);
  }
  return out;
}

export function cleanHint(hint) {
  if (typeof hint !== 'string' || !hint) return hint;
  if (KEEP_WHOLE.test(hint)) return hint;
  const parts = hint.split(/\s*[·，,；;]\s*/).flatMap(pick);
  return [...new Set(parts)].join(' · ');
}

/** 为清洗后无门槛提示的选项生成简短中性行动姿态短签（2~6字），消除「只有最优解才有两行提示」的视觉锚定。 */
export function postureFromLabel(label) {
  const s = String(label || '').trim();
  if (/绕开|绕路|避开|退开|退走|退出|退回|离开|转身|快走|先走|独行|不管|不碰|不惹|不接|不去|算了|罢手|藏身|躲/.test(s)) return '谨慎退避';
  if (/婉拒|谢绝|推辞|拒绝|不收|不要|还给|退还|放他|放她|放走|放生|放下|让开|让出|相让/.test(s)) return '拱手相让';
  if (/认输|低头|赔礼|服软|认下|忍|交出|磕头|求饶/.test(s)) return '隐忍退让';
  if (/不说话|不吭声|沉默|闭眼|打坐|静坐|旁观|看看|只看|听完|等待|静候|不动|装作|假装/.test(s)) return '静观其变';
  if (/禀报|上报|报告|报官|告发|按门规/.test(s)) return '依规行事';
  if (/救|帮|扶|施舍|分粮|开仓|安葬|埋|立碑|护送|护着|挡在|迁走|超度/.test(s)) return '仗义出手';
  if (/盘问|追问|询问|反问|问|打听|请教|开口|搭话|聊天|交谈|讲理|辩解|念出|背出/.test(s)) return '上前探问';
  if (/查|搜|翻|探|摸|潜|溜|细看|观察|推算|推演|参悟|读/.test(s)) return '凝神查探';
  if (/喝|吃|煮茶|歇脚|借宿|睡觉|躺/.test(s)) return '驻足小憩';
  if (/收下|接过|拿|取|拾|捡|摘|采|买|换|揭榜/.test(s)) return '顺势而取';
  if (/答应|应下|同意|赴约|入宫|跟去|随行|留下来|签名|结为/.test(s)) return '坦然应下';
  return '审时度势';
}
