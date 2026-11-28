import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES } from '../../engine/core/rules.js';
import { buildTasks } from '../../engine/harness/tasks.js';
import { key, parseKey, spiral } from '../../engine/world/index.js';
import { freshCampaign, hochland } from '../fixtures/engine/k1/harness.js';

test('rival exploration suggests the frontier and drops targets whose surroundings are known', () => {
  const { env, library } = hochland();
  const state = freshCampaign(env);
  const pid = Object.keys(state.peoples).find(id => state.peoples[id].controller === 'ai');
  const home = state.map.settlements.find(settlement => settlement.people === pid);
  const origin = parseKey(home.tile);
  const known = (radius) => Object.fromEntries(spiral(origin, radius).map(({ q, r }) => [key(q, r), 'seen']));
  const guide = () => buildTasks(state, env, { library })
    .find(({ task }) => task.agent === 'rival' && task.people === pid).task.context.orders
    .find(order => order.type === 'explore');

  state.map.known[pid] = known(RULES.exploreRange);
  const first = guide();
  assert.equal(first.targets.length, 6);
  assert.notEqual(first.example.params.tile, home.tile);
  const gains = first.targets.map(({ tile }) => spiral(parseKey(tile), RULES.exploreRadius)
    .filter(({ q, r }) => !Object.hasOwn(state.map.known[pid], key(q, r))).length);
  assert.ok(gains.every((gain, index) => gain > 0 && (index === 0 || gains[index - 1] >= gain)));

  state.map.known[pid] = known(RULES.exploreRange + RULES.exploreRadius);
  const after = guide();
  assert.deepEqual(after.targets, []);
  assert.equal(after.example, null);
});
