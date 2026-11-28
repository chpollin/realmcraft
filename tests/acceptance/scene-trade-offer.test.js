import test from 'node:test';
import assert from 'node:assert/strict';
import { Campaign, dice, expectExit, makeRoot, removeRoot } from './lib/harness.js';
import { createModuleCampaign } from '../fixtures/spielbrett/build-module.mjs';

test('only an explicit scene offer reaches the real trade ledger, once, after seasonal resolution', t => {
  const root = makeRoot('scene-offer');
  t.after(() => removeRoot(root));
  createModuleCampaign(root, 'scene-trade', { eventRoll: 6 });
  const c = new Campaign(root, 'scene-trade');
  const seasonTurn = c.state().turn;

  function scene(op, packet, rev) {
    return c.run('scene', op, c.input(op, packet), '--expect-rev', String(rev));
  }
  const start = expectExit(scene('start', { title: 'The pass', situation: 'The delegates meet.' }, 0), [0]).json.scene;
  const sentence = 'Offer the Talbund one measure of material for one of salt each season.';
  const move = { type: 'discuss-trade', intention: sentence, outcome: 'The council discusses the offer.', observations: [] };
  const discuss = expectExit(scene('turn', move, start.revision), [0]).json.scene;
  const terms = { sceneTurn: discuss.revision, seasonTurn, partner: 'talbund', give: { material: 1 }, get: { salz: 1 }, seasons: 1 };
  expectExit(scene('trade-offer', terms, discuss.revision), [2]);
  const explicit = expectExit(scene('turn', { ...move, type: 'offer-trade', outcome: 'The delegate instructs the council to offer these terms.' }, discuss.revision), [0]).json.scene;
  terms.sceneTurn = explicit.revision;
  const trade = changes => scene('trade-offer', { ...terms, ...changes }, explicit.revision);
  const original = c.storedDraft();
  const bad = trade({ partner: 'unknown-partner' });
  assert.notEqual(bad.code, 0);
  assert.deepEqual(c.storedDraft(), original);
  const first = expectExit(trade(), [0]).json;
  const drafted = c.storedDraft();
  const order = drafted.orders.find(o => o.id === first.orderId);
  assert.equal(order.type, 'trade.offer');
  assert.equal(order.intent, sentence);
  assert.deepEqual(order.params, { partner: 'talbund', give: { material: 1 }, get: { salz: 1 }, seasons: 1 });
  assert.equal(expectExit(trade(), [0]).json.status, 'drafted');
  expectExit(trade({ seasons: 3 }), [2]);
  assert.deepEqual(c.storedDraft(), drafted);
  assert.equal(c.state().modules.handel.offers.length, 0);
  const slot = expectExit(c.run('save', '--name', 'Offer drafted'), [0]).json.save.slot;

  const replacement = { ...drafted, orders: drafted.orders.filter(o => o.id !== order.id) };
  delete replacement.sceneOffers;
  expectExit(c.submit(replacement), [0, 3]);
  assert.equal(expectExit(trade(), [0]).json.status, 'withdrawn');
  assert.ok(c.storedDraft().orders.every(o => o.id !== order.id));

  expectExit(c.run('load', '--slot', slot), [0]);
  assert.equal(expectExit(trade(), [0]).json.status, 'drafted');
  c.playTurn({ makeDraft: () => c.storedDraft(), next: dice(31), stopAt: 'agents' });
  const offers = c.state().modules.handel.offers.filter(o => o.from === c.player && o.to === terms.partner);
  assert.equal(offers.length, 1);
  assert.deepEqual(offers[0].give, terms.give);
  assert.equal(c.state().modules.handel.contracts.length, 0);
  const task = expectExit(c.run('tasks'), [0]).json.tasks.find(t => t.agent === 'rival' && t.people === terms.partner);
  assert.ok(task);
  const acceptance = {
    ...c.emptyDraft(c.state(), [{ id: 'accept-pass-offer', type: 'trade.accept', params: {offer: offers[0].id} }]),
    people: task.people, turn: task.context.draftTurn, baseRev: task.rev,
  };
  const proposal = { format: 'realmcraft-proposal', version: 1, proposalId: task.respondAs.proposalId,
    agent: task.agent, campaign: task.campaign, turn: task.turn, basedOnRev: task.rev, people: task.people,
    items: [{ type: 'orders', data: acceptance }] };
  c.writeProposal(proposal);
  const ingested = expectExit(c.run('ingest'), [0]);
  assert.equal(ingested.json.proposals.find(p => p.proposalId === proposal.proposalId)?.verdict, 'accepted');
  expectExit(c.open(), [0]);
  expectExit(trade({ seasonTurn: c.state().turn }), [2]);
  const agreed = c.playTurn({ next: dice(31) });
  const [contract] = agreed.after.modules.handel.contracts;
  assert.ok(contract);
  assert.equal(contract.from, contract.until);
  assert.equal(agreed.after.modules.handel.offers.some(o => o.id === offers[0].id), false);
  assert.equal(c.roundLog(agreed.turn).events.some(e => e.kind === 'trade.delivery'), false);
  const delivered = c.playTurn({ next: dice(31) });
  const events = c.roundLog(delivered.turn).events;
  const deltas = events.filter(e => e.kind === 'trade.delivery' && e.refs.includes(contract.id));
  assert.deepEqual(deltas.map(e => [e.target.id, e.change.field, e.change.delta]), [
    [c.player, 'resources.material', -1], [terms.partner, 'resources.material', 1],
    [terms.partner, 'resources.salz', -1], [c.player, 'resources.salz', 1],
  ]);
  for (const e of deltas) {
    const res = e.change.field.slice('resources.'.length);
    const sameStock = events.filter(item => item.target.id === e.target.id && item.change?.field === e.change.field);
    const otherDelta = sameStock.filter(item => item !== e).reduce((n, item) => n + (item.change.delta ?? (item.change.after - item.change.before)), 0);
    assert.equal(delivered.after.peoples[e.target.id].resources[res] - delivered.before.peoples[e.target.id].resources[res],
      e.change.delta + otherDelta);
  }
  const expired = c.playTurn({ next: dice(31) });
  assert.ok(expired.after.modules.handel.contracts.every(item => item.id !== contract.id));
  assert.equal(c.roundLog(expired.turn).events.some(e => e.kind === 'trade.delivery' && e.refs.includes(contract.id)), false);
});
