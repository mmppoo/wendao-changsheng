import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine/game.js';
import { migrateStateInPlace, recomputeDerived } from '../src/engine/state.js';
import { compileCondition, buildContext } from '../src/engine/expr.js';
import { ALL_EVENTS } from '../src/data/events/index.js';
import { ENDING_BY_ID } from '../src/data/endings.js';
import { chooseEnding } from '../src/engine/meta.js';

const EV = Object.fromEntries(ALL_EVENTS.map((e) => [e.id, e]));
const cond = (src, state) => compileCondition(src)(buildContext(state));

function freshGame(gender = '男') {
  const g = new Game();
  g.newRun({ seed: 11, name: '测', gender, originId: 'farmer', rootId: 'shuangling' });
  g.state.scene = { id: 'hub', result: null };
  return g;
}

test('v9.8.1 老存档：版本更新把寿元算短时，读档后按原寿元保留', () => {
  const g = freshGame();
  const c = g.state.char;
  c.realm = 2; c.layer = 0; recomputeDerived(c);
  const real = c.lifespan;
  // 模拟旧版本存下的更长寿元（例如 9.7.1 结丹基础寿元 520）
  c.lifespan = real + 60 * 12;
  c.age = c.lifespan - 50 * 12;
  const saved = JSON.parse(JSON.stringify(g.state));
  migrateStateInPlace(saved);
  assert.equal(saved.char.lifespan, real + 60 * 12, '读档后寿元应与存档时一致');
  assert.ok(saved.char.lifespan - saved.char.age >= 50 * 12 - 1);
});

test('v9.8.1 道侣性别：男道侣不会触发把道侣写成「她」的剧情', () => {
  const g = freshGame('女');
  g.state.flags['道侣'] = true;
  g.state.char.spouseNpcId = 'npc_lin';
  for (const id of ['ev_e_lover_illness', 'ev_e_eve_ascension', 'ev_e_last_herb', 'ev_e_affection']) {
    assert.equal(cond(EV[id].require, g.state), false, `${id} 不应对男道侣触发`);
  }
  const g2 = freshGame('男');
  g2.state.flags['道侣'] = true;
  g2.state.char.spouseNpcId = 'npc_su';
  assert.equal(cond(EV.ev_e_lover_illness.require, g2.state), true, '女道侣仍应触发');
});

test('v9.8.1 同性不能经老剧情结为道侣', () => {
  const g = freshGame('女');
  const ch = EV.ev_love_meet.choices.find((x) => x.label.includes('结为道侣'));
  assert.equal(cond(ch.require, g.state), false);
  const g2 = freshGame('男');
  assert.equal(cond(ch.require, g2.state), true);
});

test('v9.8.1 两个新结局在真仙阶段能被选中（不被宗门证道结局盖过）', () => {
  const pool = ['e_ascend', 'e_sanxiu_ascend', 'e_qingyun_ascend', 'e_red_dust_immortal', 'e_mother_reborn'].map((id) => ENDING_BY_ID[id]);
  const pick = chooseEnding({ unlockedEndings: [] }, pool).ending;
  assert.equal(pick.id, 'e_red_dust_immortal');
  const pick2 = chooseEnding({ unlockedEndings: ['e_red_dust_immortal'] }, pool).ending;
  assert.equal(pick2.id, 'e_mother_reborn');
  assert.ok(ENDING_BY_ID.e_red_dust_immortal.priority >= 100 && ENDING_BY_ID.e_mother_reborn.priority >= 100, '兵解时只收 priority >= 100 的证道结局');
});

test('v9.8.1 宿命终战打输不发成就，并允许日后再战', () => {
  const mother = EV.fate_mother_rebirth.choices.find((x) => x.combat)?.combat;
  assert.equal(mother.lose.effects.flag['story:fate_mother_rebirth'], false);
  const jade = EV.fate_jade_showdown.choices.find((x) => x.combat)?.combat;
  assert.equal(jade.lose.effects.flag?.斩灭写牌人, undefined);
  assert.equal(jade.lose.effects.flag['story:fate_jade_showdown'], false);
});

test('v9.8.1 坊市纨绔剧情不出现「炉鼎」字样，且筑基后才触发', () => {
  const ev = EV.gw_f_arrogant_scion;
  assert.ok(ev.minRealm >= 1);
  assert.ok(!JSON.stringify(ev).includes('炉鼎'));
});
