import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCHEMAS } from '../../../engine/schemas/index.js';
import { validate } from '../../../engine/content/schema.js';
import { stateHash, open, emptyDraft } from '../../../engine/core/turn.js';
import { buildJudgeTask, buildTasks } from '../../../engine/harness/tasks.js';
import { ingestProposal } from '../../../engine/harness/ingest.js';
import { makeEnv } from '../../../engine/core/env.js';
import { resolveRef } from '../../../engine/content/library.js';
import { agentEntwicklung, freshCampaign, hochland, proposalFor, taskOf, withPractice } from '../../fixtures/engine/k1/harness.js';

const { env, library } = hochland();
const base = freshCampaign(env);
const player = base.campaign.player;
const ai = Object.keys(base.peoples).find((id) => id !== player);
const state = withPractice(base, player);
const tasks = buildTasks(state, env, { library });
const fixture = (name) => JSON.parse(readFileSync(new URL(`../../fixtures/engine/${name}`, import.meta.url), 'utf8'));
const research = taskOf(tasks, 'research', player);
const chronicler = taskOf(tasks, 'chronicler');
const entwicklungProposal = (id = 'karawanenpfad', over = {}) => proposalFor(research, [{ type: 'entwicklung', data: agentEntwicklung(env, research.respondAs.proposalId, id) }], over);
const ingest = (s, p, task, extra = {}) => ingestProposal(s, env, p, { task, library, ...extra });
const overBudget = (proposalId) => {
  const over = fixture('entwicklung/donnerkeil-over-budget.json');
  return { type: 'entwicklung', data: { ...over, origin: { ...over.origin, source: 'agent', proposal: proposalId } } };
};

describe('ingestProposal, research', () => {
  const res = ingest(state, entwicklungProposal(), research);

  it('stores the Entwicklung as candidate and in the library, with one revision step', () => {
    assert.equal(res.verdict, 'accepted', JSON.stringify(res.issues));
    assert.deepEqual(res.state.peoples[player].developments.candidates, [{ ref: 'karawanenpfad@1', offeredAt: 0, expiresAt: 4, origin: 'agent' }]);
    assert.ok(res.library.entries.some((e) => e.ref === 'karawanenpfad@1'));
    assert.equal(res.state.rev, state.rev + 1);
    assert.equal(res.state.ingested[research.respondAs.proposalId], res.hash);
    assert.deepEqual(validate(SCHEMAS.campaign, res.state), []);
  });

  it('logs every change with the agent as source and the proposal id in refs', () => {
    assert.ok(res.events.some((e) => e.change));
    for (const e of res.events) {
      assert.equal(e.source, 'agent:research');
      assert.ok(e.refs.includes(research.respondAs.proposalId));
      assert.equal(e.step, 'ingest');
    }
    assert.ok(res.state.chronicle.some((e) => e.kind === 'ingest.candidate'));
  });

  it('is idempotent: the same proposal again changes nothing', () => {
    const again = ingest(res.state, entwicklungProposal(), research, { library: res.library });
    assert.equal(again.verdict, 'duplicate');
    assert.equal(again.state, res.state);
    assert.equal(again.library, res.library);
  });

  it('reports a conflict for the same id with other content and leaves the state alone', () => {
    const other = entwicklungProposal();
    other.items[0].data.name = 'Anderer Pfad';
    const r = ingest(res.state, other, research, { library: res.library });
    assert.equal(r.verdict, 'rejected');
    assert.ok(r.issues.some((i) => i.code === 'conflict'));
    assert.equal(stateHash(r.state), stateHash(res.state));
  });

  it('rejects a stale basedOnRev with the stale code and no change', () => {
    const r = ingest(state, entwicklungProposal('karawanenpfad', { basedOnRev: research.rev + 1 }), research);
    assert.equal(r.verdict, 'rejected');
    assert.ok(r.items.every((i) => i.issues.some((x) => x.code === 'stale')));
    assert.equal(r.state, state);
  });

  it('accepts the valid items of a partial proposal and drops the over-budget one', () => {
    const p = entwicklungProposal();
    p.items.push(overBudget(p.proposalId));
    const r = ingest(state, p, research);
    assert.equal(r.verdict, 'partial');
    assert.deepEqual(r.items.map((i) => i.verdict), ['accepted', 'rejected']);
    assert.ok(!r.library.entries.some((e) => e.ref.startsWith('donnerkeil')));
    assert.equal(r.state.peoples[player].developments.candidates.length, 1);
  });

  it('leaves no library residue when a destiny offer is refused in a partial proposal', () => {
    const { env: envH, library: libH, holder } = hochland();
    const t = taskOf(buildTasks(state, envH, { library: libH }), 'research', player);
    const destiny = { ...structuredClone(envH.content.bestimmungen[0]), id: 'abgewiesenes-ziel' };
    const p = proposalFor(t, [
      { type: 'entwicklung', data: agentEntwicklung(envH, t.respondAs.proposalId, 'karawanenpfad') },
      { type: 'bestimmung', data: destiny },
    ]);
    holder.library = libH;
    const r = ingestProposal(state, envH, p, { task: t, library: libH, holder });
    assert.equal(r.verdict, 'partial');
    assert.deepEqual(r.items.map((i) => i.verdict), ['accepted', 'rejected']);
    assert.ok(r.items[1].issues.some((i) => i.params?.reason === 'practice-touches-destiny'));
    assert.ok(r.library.entries.some((e) => e.ref === 'karawanenpfad@1'));
    assert.ok(!r.library.entries.some((e) => e.ref.startsWith('abgewiesenes-ziel')));
    assert.equal(holder.library, r.library);
  });

  it('rejects a proposal without any accepted item and keeps state and library', () => {
    const r = ingest(state, proposalFor(research, [overBudget(research.respondAs.proposalId)]), research);
    assert.equal(r.verdict, 'rejected');
    assert.equal(r.state, state);
    assert.equal(r.library, library);
  });

  it('spends the breakthrough token a candidate names and marks its origin', () => {
    const tok = structuredClone(state);
    tok.peoples[player].tokens = [{ id: 'tok-t0-1', kind: 'breakthrough', tags: ['weg'], turn: 0, source: 'natural 10' }];
    const p = entwicklungProposal();
    p.items[0].data.origin.token = 'tok-t0-1';
    const r = ingest(tok, p, research);
    assert.equal(r.verdict, 'accepted', JSON.stringify(r.issues));
    assert.equal(r.state.peoples[player].developments.candidates[0].origin, 'breakthrough');
    assert.deepEqual(r.state.peoples[player].tokens, []);
  });

  const withCandidates = (n) => {
    const full = structuredClone(state);
    full.peoples[player].developments.candidates = Array.from({ length: n }, (_, i) => ({ ref: `x${i}pfad@1`, offeredAt: 0, expiresAt: 4, origin: 'pool' }));
    return full;
  };

  it('keeps at most the world\'s open candidates', () => {
    const r = ingest(withCandidates(env.regeln.tuning.limits.openCandidates), entwicklungProposal(), research);
    assert.equal(r.verdict, 'rejected');
    assert.ok(r.issues.some((i) => i.code === 'limit'));
  });

  it('takes the cap from the world, so a world with eight open candidates admits a seventh', () => {
    const pack = (f) => JSON.parse(readFileSync(new URL(`../../../welten/hochland/${f}`, import.meta.url), 'utf8'));
    const regeln = pack('regeln.json');
    regeln.tuning.limits.openCandidates = 8;
    const content = Object.fromEntries(['entwicklungen', 'ereignisse', 'bestimmungen'].map((k) => [k, pack(`content/${k}.json`)]));
    const wide = makeEnv({ welt: pack('welt.json'), regeln, labels: pack('labels.json'), content, resolve: (ref) => resolveRef(library, ref) });
    const full = withCandidates(6);
    const task = taskOf(buildTasks(full, wide, { library }), 'research', player);
    assert.equal(task.limits.openPool, 8);
    const r = ingestProposal(full, wide, proposalFor(task, [{ type: 'entwicklung', data: agentEntwicklung(wide, task.respondAs.proposalId, 'karawanenpfad') }]), { task, library });
    assert.equal(r.verdict, 'accepted', JSON.stringify(r.issues));
    assert.equal(r.state.peoples[player].developments.candidates.length, 7);
  });
});

describe('ingestProposal, text and phases', () => {
  const narrative = (text, over = {}) => proposalFor(chronicler, [{ type: 'narrative', refs: [], text }], over);

  it('rejects a narrative that carries a value field', () => {
    const raw = fixture('proposal-invalid-narrative-value.json');
    const p = { ...raw, campaign: chronicler.campaign, turn: chronicler.turn, basedOnRev: chronicler.rev, proposalId: chronicler.respondAs.proposalId };
    const r = ingest(state, p, chronicler);
    assert.equal(r.verdict, 'rejected');
    assert.ok(r.issues.some((i) => /narrative_values|schema/.test(i.code)));
    assert.equal(r.state, state);
  });

  it('writes a narrative to the chronicle file without a state change beyond the bookkeeping', () => {
    const r = ingest(state, narrative('Der Rauch steht still über dem Kamm.'), chronicler);
    assert.equal(r.verdict, 'accepted');
    assert.deepEqual(r.texts, [{ path: 'narrative/chronik/T0000.md', text: 'Der Rauch steht still über dem Kamm.\n' }]);
    assert.equal(r.state.rev, state.rev + 1);
    assert.deepEqual(r.state.peoples, state.peoples);
  });

  it('still admits text after a revision change of the same turn', () => {
    const later = { ...state, rev: state.rev + 3 };
    assert.equal(ingest(later, narrative('Ein späterer Absatz.'), chronicler).verdict, 'accepted');
  });

  it('defers a proposal whose items the phase does not admit', () => {
    const planning = open(state, env).state;
    const r = ingest(planning, entwicklungProposal(), research);
    assert.equal(r.verdict, 'deferred');
    assert.ok(r.issues.some((i) => i.code === 'phase'));
    assert.equal(r.state, planning);
    assert.equal(ingest(planning, narrative('Text im Plan.'), chronicler).verdict, 'accepted');
  });

  it('prunes ingested ids older than eight turns', () => {
    const old = { ...state, turn: 20, ingested: { 'chronicler.T3': 'a'.repeat(16), 'chronicler.T15': 'b'.repeat(16) } };
    const task = { ...chronicler, turn: 20, respondAs: { proposalId: 'chronicler.T20', path: 'agents/proposals/chronicler.T20.json' } };
    const r = ingest(old, proposalFor(task, [{ type: 'narrative', refs: [], text: 'Neu.' }]), task);
    assert.deepEqual(Object.keys(r.state.ingested).sort(), ['chronicler.T15', 'chronicler.T20']);
  });
});

describe('ingestProposal, world and rival', () => {
  it('stores a feature with since and source', () => {
    const world = taskOf(buildTasks(state, env, { library, phase: 'resolving' }), 'world');
    const raw = fixture('proposal-world-feature.json');
    const r = ingest(state, proposalFor(world, raw.items), world);
    assert.equal(r.verdict, 'accepted', JSON.stringify(r.issues));
    assert.deepEqual(r.state.map.features['-9,-7'], { ...raw.items[0].data, since: 0, source: 'agent:world' });
    assert.deepEqual(validate(SCHEMAS.campaign, r.state), []);
    const next = { ...world, turn: 0, respondAs: { proposalId: 'world.T0', path: 'agents/proposals/world.T0.json' } };
    const second = ingest({ ...r.state, ingested: {} }, proposalFor(next, raw.items), next);
    assert.equal(second.verdict, 'rejected', 'a tile holds one feature');
  });

  it('refuses a feature on a tile a people knows and a feature of kind road, except in the replay of older entries', () => {
    const world = taskOf(buildTasks(state, env, { library, phase: 'resolving' }), 'world');
    const reasons = (r) => r.items.flatMap((i) => i.issues).map((i) => i.params?.reason);
    const onKnown = structuredClone(fixture('proposal-world-feature.json').items);
    onKnown[0].tile = Object.keys(state.map.known[player]).find((k) => !state.map.features[k] && !state.map.settlements.some((s) => s.tile === k));
    const road = structuredClone(fixture('proposal-world-feature.json').items);
    road[0].data.kind = 'weg';
    for (const [items, reason] of [[onKnown, 'tile-known'], [road, 'feature-is-road']]) {
      const now = ingest(state, proposalFor(world, items), world);
      assert.equal(now.verdict, 'rejected');
      assert.ok(reasons(now).includes(reason), JSON.stringify(now.items));
      assert.equal(ingest(state, proposalFor(world, items), world, { placement: false }).verdict, 'accepted', reason);
    }
  });

  it('adds an event card to the pool and assigns it to a matching open draw while resolving', () => {
    const card = structuredClone(env.content.ereignisse[0]);
    card.id = 'wetterumschwung';
    card.if = null;
    const resolving = { ...structuredClone(state), phase: 'resolving', eventDraws: { [player]: { turn: 0, roll: 4, band: card.band, roller: 'player', card: null } } };
    const world = taskOf(buildTasks(resolving, env, { library }), 'world');
    const r = ingest(resolving, proposalFor(world, [{ type: 'event', data: card }]), world);
    assert.equal(r.verdict, 'accepted', JSON.stringify(r.issues));
    assert.ok(r.state.eventPool.includes('wetterumschwung@1'));
    assert.equal(r.state.eventDraws[player].card, 'wetterumschwung@1');
  });

  it('turns an orders item into a sealed draft for an AI people', () => {
    const rival = taskOf(tasks, 'rival', ai);
    const draft = emptyDraft(state, ai);
    const r = ingest(state, proposalFor(rival, [{ type: 'orders', data: draft }]), rival);
    assert.equal(r.verdict, 'accepted', JSON.stringify(r.issues));
    assert.equal(r.drafts[ai].sealed, true);
    assert.equal(r.drafts[ai].people, ai);
    assert.deepEqual(r.state.peoples, state.peoples, 'orders change no state');
    const bad = proposalFor(rival, [{ type: 'orders', data: { ...draft, orders: [{ id: 'o1', type: 'no-such-order', params: {} }] } }]);
    assert.equal(ingest(state, bad, rival).verdict, 'rejected');
    const foreign = proposalFor(rival, [{ type: 'orders', data: emptyDraft(state, player) }]);
    assert.equal(ingest(state, foreign, rival).verdict, 'rejected');
  });
});

describe('ingestProposal, council and judges', () => {
  it('fills an open seat with the kernel loyalty and revises a goal', () => {
    const seated = structuredClone(state);
    seated.peoples[player].modules.kern.seats = [{ role: 'schamane', favor: [], oppose: [], since: 0 }];
    const council = taskOf(buildTasks(seated, env, { library }), 'council', player);
    const member = seated.peoples[player].council[0];
    const goal = { text: 'Das Volk soll den Winter überstehen.', favor: ['winter'], oppose: [] };
    const p = proposalFor(council, [
      { type: 'person', seat: 'schamane', data: { id: 'neue-seherin', name: 'Neue Seherin', role: 'schamane', goal, age: 30, lifeStage: 'ruestig', appearance: 'Grau gekleidet' } },
      { type: 'goal', member: member.id, goal },
    ]);
    const r = ingest(seated, p, council);
    assert.equal(r.verdict, 'accepted', JSON.stringify(r.issues));
    const added = r.state.peoples[player].council.find((m) => m.id === 'neue-seherin');
    assert.deepEqual([added.loyalty, added.hollow, added.leader], [env.regeln.tuning.newMemberLoyalty, false, false]);
    assert.deepEqual(r.state.peoples[player].modules.kern.seats, []);
    assert.deepEqual(r.state.peoples[player].council.find((m) => m.id === member.id).goal, goal);
    assert.deepEqual(validate(SCHEMAS.campaign, r.state), []);
    const noSeat = ingest(state, p, council);
    assert.deepEqual(noSeat.items.map((i) => i.verdict), ['rejected', 'accepted']);
  });

  it('defers a judge file with a correction in planning, consent included, and takes it in agents', () => {
    const judge = buildJudgeTask(state, env, 'judge-balance').task;
    const p = proposalFor(judge, [
      { type: 'finding', id: 'nahrung-zu-hoch', severity: 'warn', for: ['research'], refs: ['T0-e1'], text: 'Die Nahrung steigt zu schnell.' },
      { type: 'correction', finding: 'nahrung-zu-hoch', needsConsent: true, people: player, item: { type: 'effects', effects: [{ op: 'resource.delta', res: 'nahrung', amount: -1 }] } },
    ]);
    const early = ingest({ ...state, phase: 'planning' }, p, judge, { consent: [p.proposalId] });
    assert.equal(early.verdict, 'deferred');
    assert.equal(early.issues[0].params.reason, 'item-barred');
    assert.equal(ingest(state, p, judge, { consent: [p.proposalId] }).verdict, 'accepted');
  });

  it('refuses explicit region and tile ids in cards, developments and corrections, except in the replay of older entries', () => {
    const judge = buildJudgeTask(state, env, 'judge-balance').task;
    const world = taskOf(buildTasks(state, env, { library, phase: 'resolving' }), 'world');
    const refused = (r) => r.items.flatMap((i) => i.issues).filter((i) => i.params?.reason === 'explicit-id').map((i) => i.path);
    const spawn = (tile) => ({ op: 'unit.spawn', type: 'pulverwall@1', tile });
    const seize = (region) => ({ op: 'region.control', region, people: '$self' });
    const tile = state.map.settlements.find((s) => s.people === ai).tile;

    const card = { ...structuredClone(library.entries.find((e) => e.type === 'ereignis').data), id: 'fremde-weide', effects: [seize('0:0:0'), spawn(tile)] };
    assert.deepEqual(refused(ingest(state, proposalFor(world, [{ type: 'event', data: card }]), world)), ['/items/0/data/effects/0/region', '/items/0/data/effects/1/tile']);

    const dev = agentEntwicklung(env, research.respondAs.proposalId, 'karawanenpfad');
    const devWith = (once) => proposalFor(research, [{ type: 'entwicklung', data: { ...dev, onAcquire: [once] } }]);
    assert.deepEqual(refused(ingest(state, devWith(seize('0:0:0')), research)), ['/items/0/data/onAcquire/0/region']);
    assert.deepEqual(refused(ingest(state, devWith(seize('$target')), research)), []);
    assert.deepEqual(refused(ingest(state, devWith(seize('0:0:0')), research, { relativeIds: false })), []);

    const fix = (t) => proposalFor(judge, [
      { type: 'finding', id: 'ohne-wehr', severity: 'warn', for: ['research'], refs: ['T0-e1'], text: 'Das Volk steht ohne Wehr da.' },
      { type: 'correction', finding: 'ohne-wehr', needsConsent: true, people: player, item: { type: 'effects', effects: [spawn(t)] } },
    ]);
    const agree = { consent: [judge.respondAs.proposalId] };
    assert.deepEqual(refused(ingest(state, fix(tile), judge, agree)), ['/items/1/item/effects/0/tile']);
    assert.equal(ingest(state, fix('$home'), judge, agree).verdict, 'accepted');
    assert.equal(ingest(state, fix(tile), judge, { ...agree, relativeIds: false }).verdict, 'accepted');
  });

  it('asks for consent even when the judge does not, except in the replay of older entries', () => {
    const judge = buildJudgeTask(state, env, 'judge-balance').task;
    const p = proposalFor(judge, [
      { type: 'finding', id: 'nahrung-zu-hoch', severity: 'warn', for: ['research'], refs: ['T0-e1'], text: 'Die Nahrung steigt zu schnell.' },
      { type: 'correction', finding: 'nahrung-zu-hoch', needsConsent: false, people: player, item: { type: 'effects', effects: [{ op: 'resource.delta', res: 'nahrung', amount: -1 }] } },
    ]);
    const now = ingest(state, p, judge);
    assert.equal(now.verdict, 'partial');
    assert.ok(now.items[1].issues.some((i) => i.code === 'consent.required'));
    assert.equal(ingest(state, p, judge, { consent: [p.proposalId] }).verdict, 'accepted');
    const old = ingest(state, p, judge, { askAlways: false });
    assert.equal(old.verdict, 'accepted');
    assert.ok(!old.events.some((e) => e.kind === 'ingest.consent'));
  });

  it('logs a finding and applies a correction only with consent', () => {
    const judge = buildJudgeTask(state, env, 'judge-balance').task;
    const items = [
      { type: 'finding', id: 'nahrung-zu-hoch', severity: 'warn', for: ['research'], refs: ['T0-e1'], text: 'Die Nahrung steigt zu schnell.' },
      { type: 'correction', finding: 'nahrung-zu-hoch', needsConsent: true, people: player, item: { type: 'effects', effects: [{ op: 'resource.delta', res: 'nahrung', amount: -1 }] } },
    ];
    const p = proposalFor(judge, items);
    const without = ingest(state, p, judge);
    assert.equal(without.verdict, 'partial', JSON.stringify(without.issues));
    assert.deepEqual(without.items.map((i) => i.verdict), ['accepted', 'rejected']);
    assert.ok(without.items[1].issues.some((i) => i.code === 'consent.required'));
    assert.equal(without.state.peoples[player].resources.nahrung, state.peoples[player].resources.nahrung);
    const consented = ingest(state, p, judge, { consent: [p.proposalId] });
    assert.equal(consented.verdict, 'accepted', JSON.stringify(consented.issues));
    assert.equal(consented.state.peoples[player].resources.nahrung, state.peoples[player].resources.nahrung - 1);
    const sources = new Set(consented.events.map((e) => e.source));
    assert.ok(sources.has('player') && sources.has('agent:judge-balance'));
  });
});

describe('ingestProposal, machine-readable refusals', () => {
  const issuesOf = (r) => [...r.issues, ...r.items.flatMap((i) => i.issues)];
  const find = (r, reason) => issuesOf(r).find((i) => i.params?.reason === reason);

  it('names a reserved name in the proposal', () => {
    const r = ingest(state, proposalFor(chronicler, [{ type: 'narrative', refs: [], text: 'constructor' }]), chronicler);
    assert.equal(r.verdict, 'rejected');
    const i = find(r, 'reserved-name');
    assert.equal(i.code, 'format');
    assert.equal(i.path, '/items/0/text');
    assert.deepEqual(i.params, { reason: 'reserved-name' });
  });

  it('names phase, item type and agent of a barred item', () => {
    const planning = open(state, env).state;
    const r = ingest(planning, entwicklungProposal(), research);
    assert.deepEqual(find(r, 'item-barred').params, { reason: 'item-barred', phase: 'planning', type: 'entwicklung', agent: 'research' });
    assert.equal(find(r, 'item-barred').code, 'phase');
  });

  it('names the ref and the people of a candidate that is offered already', () => {
    const offered = structuredClone(state);
    offered.peoples[player].developments.candidates = [{ ref: 'karawanenpfad@1', offeredAt: 0, expiresAt: 4, origin: 'pool' }];
    const i = find(ingest(offered, entwicklungProposal(), research), 'already-known');
    assert.equal(i.code, 'duplicate');
    assert.deepEqual(i.params, { reason: 'already-known', ref: 'karawanenpfad@1', people: player });
  });

  it('names a library conflict of a second card with the same id', () => {
    const card = structuredClone(env.content.ereignisse[0]);
    card.id = 'doppelkarte';
    card.if = null;
    const resolving = { ...structuredClone(state), phase: 'resolving' };
    const world = taskOf(buildTasks(resolving, env, { library }), 'world');
    const r = ingest(resolving, proposalFor(world, [{ type: 'event', data: card }, { type: 'event', data: { ...structuredClone(card), name: 'Anders' } }]), world);
    assert.equal(r.verdict, 'partial');
    const i = find(r, 'library-duplicate');
    assert.equal(i.code, 'duplicate');
    assert.deepEqual(i.params, { reason: 'library-duplicate' });
  });

  it('names the tile of a second feature', () => {
    const world = taskOf(buildTasks(state, env, { library, phase: 'resolving' }), 'world');
    const raw = fixture('proposal-world-feature.json');
    const first = ingest(state, proposalFor(world, raw.items), world);
    const next = { ...world, turn: 0, respondAs: { proposalId: 'world.T0', path: 'agents/proposals/world.T0.json' } };
    const i = find(ingest({ ...first.state, ingested: {} }, proposalFor(next, raw.items), next), 'tile-has-feature');
    assert.equal(i.code, 'duplicate');
    assert.deepEqual(i.params, { reason: 'tile-has-feature', tile: '-9,-7' });
  });

  it('names the people and the seat of a person without an open seat', () => {
    const council = taskOf(buildTasks(state, env, { library }), 'council', player);
    const goal = { text: 'Das Volk soll den Winter überstehen.', favor: ['winter'], oppose: [] };
    const person = { id: 'neue-seherin', name: 'Neue Seherin', role: 'schamane', goal, age: 30, lifeStage: 'ruestig', appearance: 'Grau gekleidet' };
    const i = find(ingest(state, proposalFor(council, [{ type: 'person', seat: 'schamane', data: person }]), council), 'no-open-seat');
    assert.equal(i.code, 'target');
    assert.deepEqual(i.params, { reason: 'no-open-seat', people: player, seat: 'schamane' });
  });

  it('names the finding of a correction that waits for consent', () => {
    const judge = buildJudgeTask(state, env, 'judge-balance').task;
    const p = proposalFor(judge, [
      { type: 'finding', id: 'nahrung-zu-hoch', severity: 'warn', for: ['research'], refs: ['T0-e1'], text: 'Die Nahrung steigt zu schnell.' },
      { type: 'correction', finding: 'nahrung-zu-hoch', needsConsent: true, people: player, item: { type: 'effects', effects: [{ op: 'resource.delta', res: 'nahrung', amount: -1 }] } },
    ]);
    const i = issuesOf(ingest(state, p, judge)).find((x) => x.code === 'consent.required');
    assert.deepEqual(i.params, { finding: 'nahrung-zu-hoch' });
  });

  it('names the refusal of orders for a people that is not an AI people', () => {
    // A task would reject the foreign people first, so the kernel rule shows in a replay without one.
    const rival = taskOf(tasks, 'rival', ai);
    const r = ingest(state, proposalFor(rival, [{ type: 'orders', data: emptyDraft(state, player) }], { people: player }), null, { fog: false });
    assert.equal(r.verdict, 'rejected');
    const i = find(r, 'orders-ai-only');
    assert.equal(i.code, 'target');
    assert.equal(i.path, '/items/0');
  });
});
