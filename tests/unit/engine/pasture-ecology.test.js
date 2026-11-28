import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectFor } from '../../../engine/core/project.js';
import { moduleData } from '../../../spielbrett/js/data/options.js';
import { testEnv } from '../../fixtures/engine/k1/pack.js';
import { PLAYER, PARTNER, atTurn, contextOf, forget, rolledDraft, runGlobal, runHook, season, startState } from '../../fixtures/engine/k1/modules.js';

const legacy = testEnv();
const env = testEnv({ regeln: { ...legacy.regeln, tuning: { ...legacy.regeln.tuning, pastureEcology: 1 } } });
const pasture = (state, world = env) => moduleData(projectFor(state, world, PLAYER), world).lebensweise.pasture;

test('grazing, exhaustion and rest resolve through planning, sealing and the regional projection', () => {
  const start = forget(startState(env), PLAYER, 'sippenrat@1');
  const region = pasture(start).region;
  assert.equal(pasture(start).grazeGrowth, 1);
  const cycle = (s, tending) => season(s, env, { [PLAYER]: rolledDraft(s, env, PLAYER, [],
    { extra: { assign: { hueten: tending, nahrung: s.peoples[PLAYER].population.core - tending } } }) });
  const first = cycle(start, 1);
  assert.equal(pasture(first.state).wear, 1);
  const exhausted = cycle(first.state, 1);
  assert.equal(pasture(exhausted.state).wear, 2);
  assert.equal(pasture(exhausted.state).grazeGrowth, 0);
  assert.equal(pasture(exhausted.state).canGraze, true);
  const blocked = cycle(exhausted.state, 1);
  assert.equal(pasture(blocked.state).wear, 2);
  assert.ok(!blocked.events.some(e => e.target.id === PLAYER && e.reason === 'The herd grows on the camp pasture'));
  const resting = cycle(exhausted.state, 0);
  assert.equal(pasture(resting.state).wear, 1);
  assert.ok(resting.events.some(e => e.kind === 'pasture.wear' && e.target.id === region && e.change.after === 1));
  const thaw = cycle(JSON.parse(JSON.stringify(resting.state)), 1);
  assert.equal(pasture(thaw.state).wear, 0, 'winter rests the pasture even if a herder remains assigned');
  assert.equal(pasture(thaw.state).grazeGrowth, 1);
  assert.equal(projectFor(first.state, env, PARTNER).modules.lebensweise, undefined);
  assert.ok(!projectFor(first.state, env, PARTNER).chronicle.some(e => e.kind === 'pasture.wear' && e.target.id === region));
});

test('wear belongs to the land and recovery also reaches abandoned land', () => {
  const state = startState(env);
  const region = pasture(state).region;
  state.modules.lebensweise = { wear: { [region]: 2 } };
  state.map.control[region] = PARTNER;
  assert.equal(projectFor(state, env, PARTNER).modules.lebensweise.wear[region], 2);
  assert.equal(projectFor(state, env, PLAYER).modules.lebensweise, undefined);
  delete state.map.control[region];
  const tc = contextOf(state, env);
  runGlobal(tc);
  assert.equal(tc.state.modules.lebensweise.wear[region], 1);
  assert.deepEqual(tc.log.find(e => e.kind === 'pasture.wear').visibleTo, []);
});

test('empty herds cannot reproduce, and unsupported worlds retain their old herd growth', () => {
  const empty = startState(env);
  empty.peoples[PLAYER].resources.herden = 0;
  empty.peoples[PLAYER].population.assigned = { hueten: 1 };
  assert.equal(pasture(empty).canGraze, false);
  const tc = contextOf(empty, env);
  runHook(tc, 'resolve', PLAYER);
  runGlobal(tc);
  assert.equal(tc.state.peoples[PLAYER].resources.herden, 0);
  assert.equal(tc.state.modules.lebensweise, undefined);

  const old = atTurn(startState(legacy), 0);
  assert.equal(pasture(old, legacy), undefined);
  const unmodified = contextOf(old, legacy);
  runHook(unmodified, 'resolve', PLAYER);
  runGlobal(unmodified);
  assert.equal(unmodified.state.peoples[PLAYER].resources.herden, old.peoples[PLAYER].resources.herden + 1);
  assert.equal(unmodified.state.modules.lebensweise, undefined);
});
