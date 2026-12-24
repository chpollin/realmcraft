// Kernel and validator defects the fuzz sweeps found, each reduced to its
// smallest reproduction and kept as a regression test after the fix.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { apply, createCampaign, emptyDraft, open, preview } from '../../../engine/core/turn.js';
import { validateCampaign, validateProposal } from '../../../engine/content/validate.js';
import { ingestProposal } from '../../../engine/harness/ingest.js';
import { addPeople, createContext } from '../../../engine/core/log.js';
import { registry } from '../../../engine/core/orders.js';
import { key, parseKey, spiral } from '../../../engine/world/index.js';
import { hochland } from '../../fixtures/engine/k1/harness.js';

const { env, library, holder } = hochland();

const sum = (m) => Object.values(m ?? {}).reduce((a, b) => a + b, 0);

function planning(seed = 7) {
  return structuredClone(open(createCampaign(env, { id: 'fuzz', seed }).state, env).state);
}

function withRolls(state, draft, value = 5) {
  const probes = preview(state, env, draft, { as: draft.people }).probes.filter((x) => x.roller === 'player');
  return { ...draft, rolls: Object.fromEntries(probes.map((x) => [x.id, { value, fingerprint: x.fingerprint }])) };
}

const proposalWith = (items, state = null) => ({
  format: 'realmcraft-proposal', version: 1, proposalId: 'research.fuzz.T0', agent: 'research', campaign: 'fuzz', turn: 0, basedOnRev: state?.rev ?? 1, people: 'bergnomaden', items,
});

describe('fuzz findings', () => {
  it('validateProposal rejects a null item instead of throwing', () => {
    let res;
    assert.doesNotThrow(() => { res = validateProposal(proposalWith([null]), {}); });
    assert.equal(res.ok, false);
    assert.equal(res.items[0].verdict, 'rejected');
    assert.ok(res.items[0].issues.length > 0);
  });

  it('ingest rejects non-object items in every phase instead of throwing', () => {
    const created = createCampaign(env, { id: 'fuzz', seed: 7 }).state;
    for (const state of [created, open(created, env).state]) {
      for (const items of [[null], [null, null], ['x'], [[]], [5]]) {
        let res;
        assert.doesNotThrow(() => { res = ingestProposal(state, env, { ...proposalWith(items, state), campaign: 'fuzz' }, { library, holder }); }, `${state.phase} ${JSON.stringify(items)}`);
        assert.equal(res.ok, false);
        assert.equal(res.verdict, 'rejected');
        assert.ok(res.items.every((i) => i.verdict === 'rejected'));
      }
    }
  });

  it('a famine leaves no more clans assigned than the people has', () => {
    const state = planning();
    const pid = state.campaign.player;
    const p = state.peoples[pid];
    p.resources.nahrung = 0;
    p.resources.herden = 0;
    const draft = withRolls(state, { ...emptyDraft(state, pid), assign: { research: p.population.core } });
    const res = apply(state, env, { [pid]: draft });
    assert.ok(res.ok);
    const after = res.state.peoples[pid].population;
    assert.ok(after.core < p.population.core, 'the famine takes a clan');
    assert.ok(sum(after.assigned) <= after.core);
    assert.deepEqual(validateCampaign(res.state).issues, []);
    // The next season plans on the trimmed labour without a labour error.
    const next = open(res.state, env).state;
    assert.ok(!preview(next, env, emptyDraft(next, pid), { as: pid }).issues.some((i) => i.code === 'labour'));
  });

  it('a loss of clans trims activities first and food last', () => {
    const state = planning();
    const pid = state.campaign.player;
    state.peoples[pid].population.core = 5;
    state.peoples[pid].population.assigned = { nahrung: 2, material: 1, hueten: 1, research: 1 };
    const tc = createContext(state, env);
    addPeople(tc, pid, 'population.core', -3, 'test loss', { min: 0, max: 99 });
    assert.deepEqual(tc.state.peoples[pid].population.assigned, { nahrung: 2 });
    addPeople(tc, pid, 'population.core', -1, 'test loss', { min: 0, max: 99 });
    assert.deepEqual(tc.state.peoples[pid].population.assigned, { nahrung: 1 });
    assert.ok(tc.log.some((e) => e.kind === 'population.assign'), 'the trim is logged');
  });

  it('a state saved with more clans assigned than it has is trimmed at the next transition', () => {
    const state = structuredClone(createCampaign(env, { id: 'fuzz', seed: 7 }).state);
    const pid = state.campaign.player;
    const p = state.peoples[pid];
    p.population.assigned = { nahrung: p.population.core + 2 };
    assert.ok(validateCampaign(state).issues.some((i) => i.code === 'labour'));
    const res = open(state, env);
    assert.ok(res.ok);
    assert.deepEqual(res.state.peoples[pid].population.assigned, { nahrung: p.population.core });
    assert.ok(!validateCampaign(res.state).issues.some((i) => i.code === 'labour'));
  });

  it('a failed exploration reveals the target and its neighbours, a setback nothing', () => {
    const state = planning();
    const pid = state.campaign.player;
    const known = state.map.known[pid];
    const home = parseKey(state.map.settlements.find((s) => s.people === pid).tile);
    const tile = spiral(home, 4).map((h) => key(h.q, h.r)).find((k) => !Object.hasOwn(known, k));
    assert.ok(tile, 'an unknown tile lies in range');
    const run = (band, nearMiss = true) => {
      const tc = createContext(structuredClone(state), env);
      tc.scratch.nearMiss = nearMiss;
      registry().explore.def.resolve(tc, { pid }, { id: 'o1', params: { tile } }, null, { success: false, band });
      return { log: tc.log.filter((e) => e.kind === 'map.explore'), known: tc.state.map.known[pid] };
    };
    const failure = run('failure');
    assert.equal(failure.log.length, 1);
    assert.ok(Object.hasOwn(failure.known, tile));
    for (const [band, nearMiss] of [['setback', true], ['crit_fail', true], ['failure', false]]) {
      const r = run(band, nearMiss);
      assert.equal(r.log.length, 0, band);
      assert.deepEqual(r.known, known, band);
    }
  });

  it('a build order skips with a notice when another people took the settlement earlier in the season', () => {
    const state = planning();
    const pid = state.campaign.player;
    const rival = Object.keys(state.peoples).find((p) => p !== pid);
    const home = state.map.settlements.find((s) => s.people === pid).id;
    const order = { id: 'o1', params: { development: 'x@1', settlement: home } };
    const run = (edit, buildGuard = true) => {
      const tc = createContext(structuredClone(state), env);
      tc.scratch.buildGuard = buildGuard;
      edit(tc.state);
      registry().build.def.resolve(tc, { pid }, order, null, { success: true, band: 'success' });
      return { log: tc.log, settlement: tc.state.map.settlements.find((x) => x.id === home) };
    };
    const taken = (st) => { st.map.settlements.find((x) => x.id === home).people = rival; };
    const gone = (st) => { st.map.settlements = st.map.settlements.filter((x) => x.id !== home); };
    for (const edit of [taken, gone]) {
      const { log, settlement } = run(edit);
      assert.ok(log.some((e) => e.kind === 'build.skipped'));
      assert.deepEqual(settlement?.buildings ?? [], []);
    }
    assert.equal(run(() => {}).settlement.buildings.length, 1, 'a settlement still held is built on');
    assert.equal(run(taken, false).settlement.buildings.length, 1, 'an entry of an earlier kernel replays as it was written');
  });
});
