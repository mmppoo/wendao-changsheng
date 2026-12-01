/** 内容校验：所有 id / goto / 条件 / 物品 / 成就 / 敌人 引用必须落地。 */
import { ALL_EVENTS, STORY_TRIGGERS, LEGACY_TERMS, LEGACY_EVENT_IDS } from '../src/data/events/index.js';
import { ACHIEVEMENTS } from '../src/data/achievements.js';
import { ENDINGS } from '../src/data/endings.js';
import { ITEM_BY_ID, ALCHEMY_RECIPES } from '../src/data/items.js';
import { ENEMY_BY_ID } from '../src/data/enemies.js';
import { ROOTS } from '../src/data/roots.js';
import { ORIGINS } from '../src/data/origins.js';
import { GOLDEN_FINGERS } from '../src/data/golden_fingers.js';
import { EXPEDITION_ZONES, EXPEDITION_PATROL_EVENTS, EXPEDITION_SHOP } from '../src/data/expeditions.js';
import { MULTIVERSE_PRODIGIES } from '../src/data/multiverse_board.js';
import {
  FACESLAP_SCENARIOS, BACKING_FACTIONS, ORIGIN_COUNTERS, GF_COUNTERS,
} from '../src/data/faceSlapScenarios.js';
import { SECTS } from '../src/data/sects.js';
import { REGIONS, REGION_BY_ID } from '../src/data/regions.js';
import { LAW_BY_ID, REALMS } from '../src/data/realms.js';
import { SECT_LIBRARIES, SECT_TREASURY, SECT_MISSIONS, SECT_PROMOTION_TRIALS } from '../src/data/sectContent.js';
import { WORLD_TECHNIQUES, ALL_TECHNIQUES, WORLD_TECH_BY_ID } from '../src/data/techniques.js';
import { NPCS } from '../src/data/npcs.js';
import { parseExpression } from '../src/engine/expr.js';

const errors = [];
const warns = [];
const ids = new Set();
const achIds = new Set(ACHIEVEMENTS.map((a) => a.id));
const endingIds = new Set(ENDINGS.map((e) => e.id));

for (const ev of ALL_EVENTS) {
  if (ids.has(ev.id)) errors.push(`重复 id: ${ev.id}`);
  ids.add(ev.id);
}

const validPools = new Set(['wild', 'world', 'sect', 'inner', 'story', 'branch', 'history']);
const checkExpr = (src, where) => {
  if (!src || typeof src !== 'string') return;
  try { parseExpression(src); } catch (e) { errors.push(`${where} 条件语法错误: ${src} → ${e.message}`); }
};

const VALID_EFFECT_KEYS = new Set(['stonesPct', 'caveLevel', 'expLossPct', 'lethal', 
  'exp', 'expPct', 'stones', 'hp', 'hpPct', 'hpStd', 'mp', 'mpPct', 'mpStd', 'lawExp', 'lawId', 'attrs',
  'lifespan', 'reputation', 'contribution', 'karma', 'demon', 'pet', 'artifactLevel', 'injury', 'heal',
  'items', 'removeItems', 'techniques', 'title', 'flag', 'counter', 'breakBonus',
  'shield', 'escape', 'buff', 'relation', 'sect', 'realmSet', 'layerSet', 'time', 'achievements',
  'world', 'worldFlag', 'rewrite',
]);

function checkEffects(effects, where) {
  if (!effects) return;
  for (const k of Object.keys(effects)) {
    if (!VALID_EFFECT_KEYS.has(k)) errors.push(`${where} 未知 effect 字段: ${k}`);
  }
  for (const id of effects.items || []) {
    const key = typeof id === 'string' ? id : id.id;
    if (!ITEM_BY_ID[key]) errors.push(`${where} 物品不存在: ${key}`);
  }
  for (const id of effects.removeItems || []) {
    const key = typeof id === 'string' ? id : id.id;
    if (!ITEM_BY_ID[key]) errors.push(`${where} 移除物品不存在: ${key}`);
  }
  for (const id of effects.achievements || []) {
    if (!achIds.has(id)) errors.push(`${where} 成就不存在: ${id}`);
  }
  if (effects.achievement && !achIds.has(effects.achievement)) {
    errors.push(`${where} 成就字段写错（应为 achievements 数组）: ${effects.achievement}`);
  }
  if (effects.counters) warns.push(`${where} effects.counters 不是有效字段（应为 counter）`);
  if (effects.sect && !SECTS.some((s) => s.id === effects.sect)) errors.push(`${where} 宗门不存在: ${effects.sect}`);
  if (effects.realmSet != null && (effects.realmSet < 0 || effects.realmSet >= REALMS.length)) errors.push(`${where} 境界越界`);
  for (const t of effects.techniques || []) if (!t.id || !t.name) errors.push(`${where} 功法缺字段`);
}

function checkOutcome(outcome, where) {
  if (!outcome) return;
  checkEffects(outcome.effects, where);
  if (outcome.goto && !ids.has(outcome.goto)) errors.push(`${where} goto 目标不存在: ${outcome.goto}`);
  if (outcome.ending && !endingIds.has(outcome.ending)) errors.push(`${where} 结局不存在: ${outcome.ending}`);
  if (outcome.combat) {
    const eid = typeof outcome.combat === 'string' ? outcome.combat : outcome.combat.enemy;
    if (!ENEMY_BY_ID[eid]) errors.push(`${where} 敌人不存在: ${eid}`);
  }
}

for (const ev of ALL_EVENTS) {
  const where = `[${ev.id}]`;
  if (!ev.pool || !validPools.has(ev.pool)) errors.push(`${where} pool 非法: ${ev.pool}`);
  if (!ev.text) errors.push(`${where} 缺 text`);
  if (!Array.isArray(ev.choices) || ev.choices.length === 0) errors.push(`${where} 缺 choices`);
  if (ev.require) checkExpr(ev.require, where);
  checkEffects(ev.onEnter, where);
  for (const [i, ch] of (ev.choices || []).entries()) {
    const w = `${where} choice#${i}(${ch.label})`;
    if (!ch.label) errors.push(`${w} 缺 label`);
    if (ch.require) checkExpr(ch.require, w);
    if (ch.hideIf) checkExpr(ch.hideIf, w);
    if (ch.cost?.item && !ITEM_BY_ID[ch.cost.item]) errors.push(`${w} cost.item 不存在: ${ch.cost.item}`);
    checkEffects(ch.effects, w);
    if (ch.roll) {
      for (const key of ['success', 'fail']) checkOutcome(ch.roll[key], `${w}.roll.${key}`);
      if (ch.roll.expr) checkExpr(ch.roll.expr, w);
    }
    checkOutcome(ch.outcome, `${w}.outcome`);
    if (ch.combat) {
      const eid = typeof ch.combat === 'string' ? ch.combat : ch.combat.enemy;
      if (!ENEMY_BY_ID[eid]) errors.push(`${w} combat.enemy 不存在: ${eid}`);
      if (typeof ch.combat === 'object') {
        checkOutcome(ch.combat.win, `${w}.combat.win`);
        checkOutcome(ch.combat.lose, `${w}.combat.lose`);
      }
    }
    if (!ch.outcome && !ch.roll && !ch.combat && !ch.action) errors.push(`${w} 没有任何结果`);
  }
}

for (const a of ACHIEVEMENTS) checkExpr(a.check, `[成就 ${a.id}]`);
for (const e of ENDINGS) checkExpr(e.condition, `[结局 ${e.id}]`);
for (const t of STORY_TRIGGERS) {
  if (!ids.has(t.id)) errors.push(`剧情触发目标不存在: ${t.id}`);
  checkExpr(t.when, `[触发 ${t.id}]`);
}
for (const s of SECTS) {
  checkExpr(s.requireExpr, `[宗门 ${s.id}]`);
  if (!SECT_LIBRARIES[s.id]?.length) errors.push(`宗门 ${s.id} 缺藏经阁`);
  if (!SECT_TREASURY[s.id]?.length) errors.push(`宗门 ${s.id} 缺宗门宝库`);
  if (!SECT_MISSIONS[s.id]?.length) errors.push(`宗门 ${s.id} 缺任务堂`);
  for (const m of SECT_LIBRARIES[s.id] || []) {
    if (m.lawId && !LAW_BY_ID[m.lawId]) errors.push(`藏经阁 ${m.id} lawId 不存在: ${m.lawId}`);
  }
  for (const t of SECT_TREASURY[s.id] || []) {
    if (!ITEM_BY_ID[t.itemId]) errors.push(`宗门宝库 ${s.id} itemId 不存在: ${t.itemId}`);
  }
  for (const m of SECT_MISSIONS[s.id] || []) {
    if (m.enemy && !ENEMY_BY_ID[m.enemy]) errors.push(`宗门任务 ${m.id} enemy 不存在: ${m.enemy}`);
  }
}
for (const tr of SECT_PROMOTION_TRIALS) {
  if (tr.enemy && !ENEMY_BY_ID[tr.enemy]) errors.push(`晋升试炼 ${tr.title} enemy 不存在: ${tr.enemy}`);
}
for (const r of REGIONS) {
  for (const e of r.enemies || []) if (!ENEMY_BY_ID[e]) errors.push(`州域 ${r.id} enemy 不存在: ${e}`);
  for (const it of [...(r.marketItems || []), ...(r.exploreRewards || [])]) {
    if (!ITEM_BY_ID[it]) errors.push(`州域 ${r.id} item 不存在: ${it}`);
  }
}
for (const npc of NPCS) {
  if (!REGION_BY_ID[npc.region]) errors.push(`道友 ${npc.id} region 不存在: ${npc.region}`);
  if (npc.sparEnemy && !ENEMY_BY_ID[npc.sparEnemy]) errors.push(`道友 ${npc.id} sparEnemy 不存在: ${npc.sparEnemy}`);
  if (npc.teachTechId && !WORLD_TECH_BY_ID[npc.teachTechId]) errors.push(`道友 ${npc.id} teachTechId 不存在: ${npc.teachTechId}`);
  for (const it of npc.likeItems || []) if (!ITEM_BY_ID[it]) errors.push(`道友 ${npc.id} likeItem 不存在: ${it}`);
}
for (const wt of WORLD_TECHNIQUES) {
  if (wt.lawId && !LAW_BY_ID[wt.lawId]) errors.push(`九州功法 ${wt.id} lawId 不存在: ${wt.lawId}`);
}
for (const rec of ALCHEMY_RECIPES) {
  if (!ITEM_BY_ID[rec.outputId]) errors.push(`丹方 ${rec.id} outputId 不存在: ${rec.outputId}`);
  for (const ing of rec.ingredients || []) {
    if (!ITEM_BY_ID[ing.id]) errors.push(`丹方 ${rec.id} 药材不存在: ${ing.id}`);
  }
}

// v8.1：校验万象打脸场景库、靠山、出身与金手指应对完整性及无旧世界词汇
const fsIds = new Set();
const fsJson = JSON.stringify({ FACESLAP_SCENARIOS, BACKING_FACTIONS, ORIGIN_COUNTERS, GF_COUNTERS });
for (const term of [...LEGACY_TERMS, '金丹']) {
  if (fsJson.includes(term)) errors.push(`faceSlapScenarios 含旧世界禁用词: ${term}`);
}
for (const sc of FACESLAP_SCENARIOS) {
  if (fsIds.has(sc.id)) errors.push(`重复打脸场景 id: ${sc.id}`);
  fsIds.add(sc.id);
  if (!ENEMY_BY_ID[sc.enemyId]) errors.push(`打脸场景 ${sc.id} enemyId 不存在: ${sc.enemyId}`);
  for (const reg of sc.regions || []) {
    if (!REGION_BY_ID[reg]) errors.push(`打脸场景 ${sc.id} region 不存在: ${reg}`);
  }
  for (const k of ['hidden', 'blind', 'peer', 'bully']) {
    if (!sc.provokeLine?.[k]) errors.push(`打脸场景 ${sc.id} 缺 provokeLine.${k}`);
  }
  for (const k of ['much_higher', 'higher', 'equal']) {
    if (!sc.showWin?.[k]) errors.push(`打脸场景 ${sc.id} 缺 showWin.${k}`);
  }
}
for (const bk of BACKING_FACTIONS) {
  if (!ENEMY_BY_ID[bk.enemyId]) errors.push(`靠山势力 ${bk.id} enemyId 不存在: ${bk.enemyId}`);
}
for (const o of ORIGINS) {
  if (!ORIGIN_COUNTERS[o.id]) errors.push(`出身 ${o.id} 缺少打脸专属应对 ORIGIN_COUNTERS`);
}
for (const g of GOLDEN_FINGERS) {
  if (!GF_COUNTERS[g.id]) errors.push(`金手指 ${g.id} 缺少打脸专属应对 GF_COUNTERS`);
  if (g.lawId && !LAW_BY_ID[g.lawId]) errors.push(`金手指 ${g.id} lawId 不存在: ${g.lawId}`);
}

// v9.5：校验金手指、域外征战战区/巡查/军需阁与诸天万界榜引用完整性及零旧世界禁用词
const v95Json = JSON.stringify({ GOLDEN_FINGERS, EXPEDITION_ZONES, EXPEDITION_PATROL_EVENTS, EXPEDITION_SHOP, MULTIVERSE_PRODIGIES });
for (const term of [...LEGACY_TERMS, '金丹']) {
  if (v95Json.includes(term)) errors.push(`v9.5 新增数据含旧世界禁用词: ${term}`);
}
for (const z of EXPEDITION_ZONES) {
  if (!ENEMY_BY_ID[z.bossEnemyId]) errors.push(`域外战区 ${z.id} bossEnemyId 不存在: ${z.bossEnemyId}`);
  for (const it of [...(z.clearItems || []), ...(z.dropPool || [])]) {
    if (!ITEM_BY_ID[it]) errors.push(`域外战区 ${z.id} item 不存在: ${it}`);
  }
}
for (const it of EXPEDITION_SHOP) {
  if (it.type === 'item' && !ITEM_BY_ID[it.itemId]) errors.push(`军需阁 ${it.id} itemId 不存在: ${it.itemId}`);
}
for (const p of MULTIVERSE_PRODIGIES) {
  if (!ENEMY_BY_ID[p.enemyId]) errors.push(`诸天榜第${p.rank}尊 ${p.id} enemyId 不存在: ${p.enemyId}`);
  for (const it of p.rewardItems || []) {
    if (!ITEM_BY_ID[it]) errors.push(`诸天榜第${p.rank}尊 ${p.id} rewardItem 不存在: ${it}`);
  }
}

// v8.4：校验所有活跃可达事件不会 goto 进 LEGACY_EVENT_IDS，且全部 21 宗门均有炼气外门可接的差事
const byId = new Map(ALL_EVENTS.map((e) => [e.id, e]));
const activeRoots = new Set();
for (const ev of ALL_EVENTS) {
  if (!LEGACY_EVENT_IDS.has(ev.id) && ev.pool !== 'branch' && ev.pool !== 'story') activeRoots.add(ev.id);
}
for (const t of STORY_TRIGGERS) activeRoots.add(t.id);
for (const r of REGIONS) for (const sid of r.secretRealms || []) if (!LEGACY_EVENT_IDS.has(sid)) activeRoots.add(sid);
const seenReach = new Set();
const q = [...activeRoots];
while (q.length) {
  const curId = q.shift();
  if (seenReach.has(curId)) continue;
  seenReach.add(curId);
  const ev = byId.get(curId);
  if (!ev) continue;
  for (const ch of ev.choices || []) {
    const outs = [ch.outcome, ch.roll?.success, ch.roll?.fail, ch.combat?.win, ch.combat?.lose, ch.outcome?.combat?.win, ch.outcome?.combat?.lose].filter(Boolean);
    for (const o of outs) {
      if (!o.goto) continue;
      if (LEGACY_EVENT_IDS.has(o.goto)) errors.push(`活跃事件 ${curId} 跳入了旧世界事件 ${o.goto}`);
      else q.push(o.goto);
    }
  }
}
for (const s of SECTS) {
  const entry = (SECT_MISSIONS[s.id] || []).filter((m) => m.minRank === 0 && m.minRealm === 0);
  if (!entry.length) errors.push(`宗门 ${s.id} 缺少 minRank=0,minRealm=0 的入门差事`);
}

const totalWeight = ROOTS.reduce((a, r) => a + r.weight, 0);
const pools = {};
for (const ev of ALL_EVENTS) pools[ev.pool] = (pools[ev.pool] || 0) + 1;

const report = {
  events: ALL_EVENTS.length,
  pools,
  achievements: ACHIEVEMENTS.length,
  hiddenAchievements: ACHIEVEMENTS.filter((a) => a.hidden).length,
  endings: ENDINGS.length,
  techniques: ALL_TECHNIQUES.length,
  items: Object.keys(ITEM_BY_ID).length,
  enemies: Object.keys(ENEMY_BY_ID).length,
  npcs: NPCS.length,
  roots: ROOTS.length,
  sects: SECTS.length,
  rootWeight: Math.round(totalWeight * 100) / 100,
  errors,
  warnings: warns,
};

console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
