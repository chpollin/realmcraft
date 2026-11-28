import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaign, expectExit, removeRoot } from './lib/harness.js';

test('the afternoon preparation survives restore and determines the guest performance', t => {
  const campaign = createCampaign({ label: 'travelling-theatre', id: 'dragon-company' });
  t.after(() => removeRoot(campaign.root));
  campaign.toPlanning();
  function scene(op, packet, revision, code = 0) {
    const args = ['scene', op];
    if (packet) args.push(campaign.input(op, packet));
    if (revision !== undefined) args.push('--expect-rev', String(revision));
    return expectExit(campaign.run(...args), [code], op);
  }
  const read = () => scene('read').json.scene;
  const preview = type => scene('preview', { type }).json.preview;
  const turn = (type, rev, intention, outcome, code = 0) =>
    scene('turn', { type, intention, outcome, observations: [] }, rev, code);
  const rule = { kind: 'theatre', id: 'travelling-theatre', version: 1 };
  scene('start', { title: 'The Dragon Has Your Voice', situation: 'The dragon waits for a line.' }, 0);
  assert.equal(preview('theatre-opening').allowed, false);
  scene('activate', rule, 1);
  assert.equal(preview('theatre-repair').allowed, false);
  turn('ask-dragon', 2, 'Can you hear me?', 'The dragon nods.');
  assert.equal(read().theatre.phase, 'opening');
  const first = turn('theatre-opening', 3, 'I leave the line blank.', 'The dragon speaks unaided.').json.scene;
  assert.equal(first.theatre.phase, 'afternoon');
  const slot = expectExit(campaign.run('save', '--name', 'The empty afternoon'), [0]).json.save.slot;

  for (const branch of [
    { prepare: 'theatre-rehearse', act: 'theatre-improvise', locked: 'theatre-lift', result: 'improvisation',
      plan: 'Rehearse the handoff between the actor and the dragon.', change: 'Both performers know the cue.' },
    { prepare: 'theatre-repair', act: 'theatre-lift', locked: 'theatre-improvise', result: 'lift',
      plan: 'Repair the travelling lift and test its brake.', change: 'The lift is ready for the guest stage.' },
  ]) {
    expectExit(campaign.run('load', '--slot', slot), [0]);
    assert.deepEqual(read(), first);
    const plan = preview(branch.prepare);
    assert.equal(plan.allowed, true);
    assert.deepEqual(read(), first);
    const guest = turn(branch.prepare, first.revision, branch.plan, branch.change).json.scene;
    assert.deepEqual(guest.theatre, plan.theatre);
    assert.equal(preview('theatre-plain').allowed, true);
    assert.equal(preview(branch.prepare).allowed, false);
    assert.equal(preview(branch.locked).allowed, false);
    assert.ok(turn(branch.locked, guest.revision, 'Try the other technique.', 'It would work.', 2).issues.length);
    assert.deepEqual(read(), guest);
    const end = turn(branch.act, guest.revision, 'Perform the prepared scene.', 'The troupe takes its bow.').json.scene;
    assert.equal(end.theatre.phase, 'complete');
    assert.equal(end.theatre.performance, branch.result);
    assert.deepEqual(end.turns.at(-1).ruleVersions, [{ id: rule.id, version: 1 }]);
    assert.deepEqual(scene('activate', rule, end.revision).json.scene, end);
    assert.equal(preview(branch.act).allowed, false);
  }
});
