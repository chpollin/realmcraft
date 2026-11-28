import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sceneCommand } from '../../engine/harness/free-scene.js';
import { createCampaign, expectExit, removeRoot } from './lib/harness.js';

test('a named save restores the scene evidence, active rule, and available decision', t => {
  const campaign = createCampaign({ label: 'scene-save', id: 'city-fork' });
  t.after(() => removeRoot(campaign.root));
  campaign.toPlanning();

  function command(operation, packet, revision, code = 0) {
    const args = ['scene', operation];
    if (packet) args.push(campaign.input(operation, packet));
    if (revision !== undefined) args.push('--expect-rev', String(revision));
    return expectExit(campaign.run(...args), [code], `scene ${operation}`);
  }
  const read = () => command('read').json.scene;
  const report = { type: 'report-ramp-offer', intention: 'Report the offer to dispatch.',
    outcome: 'Dispatch received the driver’s offer.', observations: [] };
  const witness = { type: 'call-driver', intention: 'Ask the night driver about the crossing.',
    outcome: 'The driver offers to meet the first tram.',
    observations: [{ id: 'driver-offered', witness: 'Night driver', description: 'She offered to meet the first tram.' }] };
  const preview = () => command('preview', { type: report.type }).json.preview;

  command('start', { title: 'The City Fork', situation: 'The first tram leaves in six minutes.', dimensions: { role: 'Engineer', time: 'Six minutes' } }, 0);
  command('activate', { id: 'report-testimony', version: 1, actionType: report.type, requiresFact: 'driver-offered',
    examples: { open: [], proven: ['driver-offered'] } }, 1);
  const atSave = read();
  const saved = expectExit(campaign.run('save', '--name', 'Before testimony'), [0], 'save').json.save;
  assert.equal(saved.label, 'Before testimony');
  assert.equal(preview().allowed, false);
  assert.match(command('turn', report, atSave.revision, 2).issues[0].message, /blocked/i);
  assert.deepEqual(read(), atSave);

  command('profile', { dimensions: { role: 'Night dispatcher' } }, atSave.revision);
  assert.deepEqual(read().dimensions, { role: 'Night dispatcher', time: 'Six minutes' });
  const updated = read();
  command('profile', { dimensions: { role: 'Driver' } }, atSave.revision, 2);
  command('profile', { dimensions: { rules: 'Skip activation' } }, updated.revision, 2);
  assert.deepEqual(read(), updated);
  command('turn', witness, updated.revision);
  const afterWitness = read();
  assert.match(command('turn', report, atSave.revision, 2).issues[0].message, /revision/i);
  assert.deepEqual(read(), afterWitness);
  assert.equal(preview().allowed, true);
  const afterReport = command('turn', report, afterWitness.revision).json.scene;
  assert.deepEqual(afterReport.turns.at(-1).ruleVersions, [{ id: 'report-testimony', version: 1 }]);

  const restored = expectExit(campaign.run('load', '--slot', saved.slot), [0], 'restore before testimony').json;
  assert.deepEqual(read(), atSave);
  assert.deepEqual(preview().missingFacts, ['driver-offered']);
  expectExit(campaign.run('load', '--slot', restored.autosave), [0], 'restore divergent scene');
  assert.deepEqual(read(), afterReport);
  assert.equal(preview().allowed, true);
});


test('a rejected observation cannot leave a scene that the next preview cannot read', t => {
  const dir = mkdtempSync(join(tmpdir(), 'rc-scene-facts-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  let scene = sceneCommand(dir, 'start', { title: 'Archive', situation: 'The archive opens.' }, '0').scene;
  const observe = ids => sceneCommand(dir, 'turn', {
    type: 'read-log', intention: 'Read the log.', outcome: 'The entries were examined.',
    observations: ids.map(id => ({ id, witness: 'Log', description: 'A signed entry.' })),
  }, String(scene.revision)).scene;
  for (const id of ['constructor', 'signed--entry', 'log-']) {
    assert.throws(() => observe([id]), /identifier/);
    assert.equal(sceneCommand(dir, 'read').scene.revision, scene.revision);
  }
  for (let index = 0; index < 1024; index += 24) {
    const ids = Array.from({ length: Math.min(24, 1024 - index) }, (_, offset) => 'entry-' + (index + offset));
    scene = observe(ids);
  }
  assert.throws(() => observe(['one-too-many']), /facts/);
  assert.deepEqual(sceneCommand(dir, 'read').scene, scene);
  assert.equal(sceneCommand(dir, 'preview', { type: 'read-log' }).preview.allowed, true);
});
