/**
 * 「偷懒老玩家」策略：照 TapTap 玩家实测心得走——
 * 先找故人刷好感学独门功法、攒灵石就升洞府聚灵阵、装上最好的功法，然后一路闭关/修炼，
 * 能冲关就冲，元婴后循环十载深度悟道。用来衡量「挂机能走多远」。
 */
import { canBreakthrough, bottleneckStatus } from '../src/engine/state.js';
import { policy as basePolicy } from './bot.mjs';

export function lazyPolicy(g) {
  const s = g.state;
  const c = s.char;
  const list = g.choices().filter((ch) => !ch.disabled);
  const by = (kw) => list.find((ch) => ch.label.includes(kw));
  const byId = (id) => list.find((ch) => ch.id === id);
  if (s.scene.result) return { index: 0 };
  s.flags.__lazy = s.flags.__lazy || { npcVisits: 0 };
  const L = s.flags.__lazy;

  if (s.scene.id === 'npcHub') {
    L.hubVisits = (L.hubVisits || 0) + 1;
    if (L.npcVisits > 40 || c.realm >= 3 || L.hubVisits % 4 === 0) return byId('back_hub') || by('回主界') || list[list.length - 1];
    const meet = list.find((ch) => ch.id.startsWith('meet_'));
    if (meet) return meet;
    const npcs = list.filter((ch) => ch.id.startsWith('npc_'));
    if (npcs.length) return npcs[(s.turn || 0) % npcs.length];
    return list[list.length - 1];
  }
  if (s.scene.id === 'npcDetail') {
    L.npcVisits += 1;
    L.streak = (L.streak || 0) + 1;
    if (byId('npc_teach')) { L.streak = 0; return byId('npc_teach'); }
    if (L.npcVisits > 40 || L.streak > 8) { L.streak = 0; return byId('back_npc') || list[list.length - 1]; }
    return byId('npc_coop') || byId('npc_chat') || byId('back_npc') || list[list.length - 1];
  }
  if (s.scene.id === 'techEquip') {
    // 装满最好的功法（列表靠前的一般是推荐项）
    const equip = list.find((ch) => /装上|换上|启用/.test(ch.label));
    return equip || by('返回') || list[list.length - 1];
  }
  if (s.scene.id === 'cave') {
    if (canBreakthrough(c) && bottleneckStatus(s).ok && byId('cave_breakthrough')) return byId('cave_breakthrough');
    if (byId('upgrade_cave')) return byId('upgrade_cave');
    if ((s.turn % 13 === 0) && byId('tech_equip')) return byId('tech_equip');
    if (c.demon >= 30 && byId('settle')) return byId('settle');
    if (byId('comprehend_deep') && canBreakthrough(c) && !bottleneckStatus(s).ok) return byId('comprehend_deep');
    if (byId('seclusion')) return byId('seclusion');
    if (byId('comprehend_deep')) return byId('comprehend_deep');
    return byId('cultivate') || list[0];
  }
  if (s.scene.id === 'hub') {
    if (canBreakthrough(c) && bottleneckStatus(s).ok && by('冲击境界')) return by('冲击境界');
    if (!c.sectId && byId('find_sect')) return byId('find_sect');
    if (c.realm < 3 && L.npcVisits <= 40 && (s.turn % 3 === 0) && byId('open_npc')) return byId('open_npc');
    if (s.turn % 9 === 0 && byId('open_region')) return byId('open_region');
    return byId('open_cave') || byId('seclusion') || list[0];
  }
  return basePolicy(g);
}
