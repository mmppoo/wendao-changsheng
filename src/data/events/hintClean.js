/**
 * 选项提示只说四件事：花费、耗时、检定、斗法（外加一句「有风险」）。
 * 不写会得到什么、不写敌人底细、不写谜底、不写修饰语。结果留给玩家选了之后看。
 * 做法是「白名单」：从旧提示里只摘出这几类信息，其余一律不显示。
 */
const ATTR = '(?:悟性|根骨|神识|道心|气运|魅力|身法|灵力|剑意|心性|名望|声望|业力|心魔|力量|定力|雷法|空间|阵道|丹道|光阴)';
const CHECK = new RegExp(`(${ATTR}(?:\\s*[与和/、]\\s*${ATTR})*)\\s*(检定|≥\\s*\\d+)`);
const NUM_COST = /(?:花费|耗费|耗|付|需|交)?\s*(\d+)\s*(灵石|灵力|贡献)/;
const ITEM_COST = /^(?:消耗|交出|献出|耗(?=[^尽损时费灵寿]))\s*([^\s·，,（(]{1,8}?)(?=$|[，,·\s（(]|换|得|获|以|则|助|稳|轻|满|无)/;
const NEED_REALM = /^需\s*((?:炼气|筑基|结丹|元婴|化神|炼虚|合体|大乘)[^\s·，,]{0,3}?)(?:以上)?$/;
const TIME = /^(?:耗费?|耗时|耗灵力|闭关|费时)?\s*([一二两三四五六七八九十半]{1,3}|\d{1,2})\s*(?:个)?(月|年)(?!光|华|色|轻|纪|少|老|间|前|后|来|一度)/;
const FIGHT = /^(?:斗法|强敌试炼)$|^战(?!斗)[^\s·]{1,14}$|战斗|一战|交手|对决|死战|恶战|硬仗|决战|之战|搏杀|斗一场|力战|傀战|硬战|实战|交锋/;
const RISK = /有风险|凶险|(?<![无零低没])风险|失手|未必|吉凶难料|九死|危险|极险|赌命|代价未知|代价重|有代价|万劫|可能遇到/;
const LIFE = /折寿|损寿|减寿|寿元$|赌寿|少活/;
const CN_COST = /^(?:花费?|付|耗)?\s*([一二两三四五六七八九十百千万]+)\s*(灵石|贡献)$/;
const NEED = /^需\s*([^\s·，,]{1,10})$/;
const ROOT = /^([^\s·]{1,2}灵根)$/;
const EXCLUSIVE = /^([^\s·]{2,6})专属$/;

// 主动挑选类（孵哪只灵兽）和众所周知的规矩，原样保留
const KEEP_WHOLE = /^(得伴生灵兽|门规：)/;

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
  const nr = s.match(NEED_REALM) || (!n && s.match(NEED));
  if (nr) out.push(`需${nr[1].replace(/以上$/, '')}`);
  const cn = s.match(CN_COST);
  if (cn) out.push(`花费${cn[1]}${cn[2]}`);
  const rt = s.match(ROOT);
  if (rt) out.push(rt[1]);
  if (/^耗(?:损)?灵力/.test(s) && !n) out.push('耗灵力');
  const it = !n && !nr && s.match(ITEM_COST);
  if (it && !/^[一二两三四五六七八九十半\d]+[月年]/.test(it[1])) out.push(`消耗${it[1]}`);
  const ck = s.match(CHECK) || (() => { const m = s.match(new RegExp(`需\\s*(${ATTR})\\s*(\\d+)$`)); return m && [m[0], m[1], `≥ ${m[2]}`]; })();
  if (ck) out.push(/检定/.test(ck[2]) ? `${ck[1].replace(/\s+/g, '')}检定` : `${ck[1]} ${ck[2].replace(/\s+/g, ' ')}`);
  if (LIFE.test(s)) out.push('折寿');
  if (/^(?:沾|背|造|损)?业力$|沾业力|背业力|造业/.test(s) && !ck) out.push('业力');
  if (RISK.test(s)) out.push('有风险');
  return out;
}

export function cleanHint(hint) {
  if (typeof hint !== 'string' || !hint) return hint;
  if (KEEP_WHOLE.test(hint)) return hint;
  const parts = hint.split(/\s*[·，,；;]\s*/).flatMap(pick);
  return [...new Set(parts)].join(' · ');
}
