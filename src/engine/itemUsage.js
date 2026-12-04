/**
 * v10.0.1 道具用途提示（玩家反馈：刚拿到的东西看不出干嘛用）。
 * 按物品的实际用处写一句白话：破境必需、炼丹材料、炼器材料、药园种子、自动佩戴的装备、服用效果。
 * 储物袋、商行、刚拿到时的提示都用这里。
 */
import { ITEM_BY_ID, ALCHEMY_RECIPES, itemEffectText } from '../data/items.js';
import { REALMS } from '../data/realms.js';

/** 祭炼本命法宝各阶段要的关键材料（game.js 也用这份）。 */
export const REFINE_KEY_MATS = [
  ['xuantie'],
  ['leimu', 'bihai_xuanbing'],
  ['jiuyou_mingjing', 'xuesha_jing', 'longxue_jing'],
  ['yuwaixinghe', 'taichu_xingsui', 'xukong_jing'],
];
const REFINE_BAND_TEXT = ['一到三阶', '四到六阶', '七到九阶', '十到十二阶'];
const GARDEN_IDS = new Set(['lingcao', 'qiannian_lingcao']);
const SLOT_NAME = { weapon: '武器', armor: '护甲', accessory: '饰物' };

/** 和 state.js 的自动佩戴同一套分法。 */
export function gearSlotOf(def) {
  const eq = def?.equip;
  if (!eq) return null;
  if (eq.slot) return eq.slot;
  const name = String(def.name || '');
  if ((eq.def || 0) > (eq.atk || 0) || /甲|袍|衣|盾|铠|裳|袈裟/.test(name)) return 'armor';
  if ((eq.atk || 0) > 0 && !/戒|佩|珠|镜|坠|镯|令|盘|印/.test(name)) return 'weapon';
  return 'accessory';
}
function gearScore(eq) {
  return (eq.atk || 0) * 1.2 + (eq.def || 0) * 1.2 + (eq.mp || 0) * 0.4 + (eq.crit || 0) * 400;
}
function gearStatText(eq) {
  const p = [];
  if (eq.atk) p.push(`攻 +${eq.atk}`);
  if (eq.def) p.push(`防 +${eq.def}`);
  if (eq.mp) p.push(`灵力 +${eq.mp}`);
  if (eq.crit) p.push(`暴击 +${eq.crit}`);
  if (eq.demon) p.push(`心魔 ${eq.demon > 0 ? '+' : ''}${eq.demon}`);
  return p.join('，');
}

let _recipesByMat = null;
function recipesByMat() {
  if (_recipesByMat) return _recipesByMat;
  _recipesByMat = new Map();
  for (const r of ALCHEMY_RECIPES) {
    for (const ing of r.ingredients || []) {
      if (!_recipesByMat.has(ing.id)) _recipesByMat.set(ing.id, []);
      const list = _recipesByMat.get(ing.id);
      if (!list.includes(r.name)) list.push(r.name);
    }
  }
  return _recipesByMat;
}
let _breakFor = null;
function breakFor() {
  if (_breakFor) return _breakFor;
  _breakFor = new Map();
  REALMS.forEach((r, i) => {
    const id = r.bottleneck?.needItem;
    if (id && REALMS[i + 1]) _breakFor.set(id, { from: r.name, to: REALMS[i + 1].name });
  });
  return _breakFor;
}

/**
 * 用途要点（数组，按重要程度排）。char 可选：传了就能说「正在佩戴 / 身上有更好的」。
 */
export function itemUsageParts(def, char = null) {
  if (!def) return [];
  const out = [];
  const bk = breakFor().get(def.id);
  if (bk) out.push(`破境专丹：${bk.from}圆满冲击${bk.to}时选「服${def.name}冲关」，成功率更高、根基更好`);
  if (def.id === 'xisui_chongzhu_dan') out.push('重铸根基用：洞府里「重铸根基」，可把道基或金丹重炼一次，成败看底蕴');
  if (def.technique) out.push(`${itemEffectText(def)}（点「参悟」学会）`);
  else if (def.use) {
    const eff = itemEffectText(def).replace(/^效果：/, '');
    const verb = def.type === '符箓' ? '激活' : '服用';
    if (eff) out.push(`点「${verb}」：${eff}`);
  }
  if (def.equip) {
    const slot = gearSlotOf(def);
    let state = '';
    if (char?.inventory) {
      let best = null;
      for (const it of char.inventory) {
        const d = ITEM_BY_ID[it?.id];
        if (!d?.equip || !(it.qty > 0) || gearSlotOf(d) !== slot) continue;
        const sc = gearScore(d.equip);
        if (!best || sc > best.sc) best = { id: d.id, name: d.name, sc };
      }
      if (best?.id === def.id) state = '，正在佩戴';
      else if (best) state = `，身上的「${best.name}」更好，这件用不上，可以卖掉`;
    }
    out.push(`${SLOT_NAME[slot]}：放在储物袋里就自动佩戴（${SLOT_NAME[slot]}只用最好的一件）· ${gearStatText(def.equip)}${state}`);
  }
  const recipes = recipesByMat().get(def.id);
  if (recipes?.length) {
    const names = recipes.slice(0, 4).join('、') + (recipes.length > 4 ? ` 等 ${recipes.length} 种` : '');
    out.push(`炼丹材料：可炼${names}（洞府 · 开炉炼丹）`);
  }
  const band = REFINE_KEY_MATS.findIndex((b) => b.includes(def.id));
  if (band >= 0) out.push(`炼器材料：本命法宝祭炼到${REFINE_BAND_TEXT[band]}时必须有它（洞府 · 炼器房）`);
  if (GARDEN_IDS.has(def.id)) out.push('也能种进药园，年份越久越值钱（洞府 · 药园）');
  if (!out.length && (def.type === '灵材' || def.type === '奇珍')) out.push('祭炼本命法宝时可折抵灵石，也可在商行卖掉');
  if (!out.length) out.push(def.type === '秘典' ? '收着的秘典，相关的事件里会用到' : '可在商行卖掉换灵石');
  return out;
}

export function itemUsageText(def, char = null) {
  return itemUsageParts(def, char).join('；');
}

/** 刚拿到时的一句话（只取最要紧的那条，去掉括号里的位置说明）。 */
export function itemUsageShort(def, char = null) {
  const first = itemUsageParts(def, char)[0] || '';
  return first.replace(/（[^）]*）/g, '').replace('放在储物袋里就', '').replace(/\s*·\s*/g, '，').slice(0, 40);
}
