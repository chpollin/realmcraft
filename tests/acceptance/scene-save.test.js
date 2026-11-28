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

test('a single research visit can be spent at either site and restored by a named save', t => {
  const campaign = createCampaign({ label: 'visit-budget', id: 'single-visit' });
  t.after(() => removeRoot(campaign.root));
  campaign.toPlanning();
  function command(operation, packet, revision, code = 0) {
    const args = ['scene', operation, campaign.input(operation, packet)];
    if (revision !== undefined) args.push('--expect-rev', String(revision));
    return expectExit(campaign.run(...args), [code], operation);
  }
  const remaining = () => command('preview', { type: 'visit-site' }).json.preview.budgets[0].remaining;
  const action = (type, intention) => ({ type, intention, outcome: 'The encounter took place.', observations: [] });
  const visit = site => action('visit-site', 'Visit the ' + site);
  const start = command('start', { title: 'City records', situation: 'Only one site visit is possible today.' }, 0).json.scene;
  const rule = { id: 'field-visits', actionType: 'visit-site', maxUses: 1, version: 1,
    examples: { available: 0, exhausted: 1 } };
  const active = command('activate', rule, start.revision).json.scene;
  const call = command('turn', action('call-office', 'Call the clerk'), active.revision).json.scene;
  const slot = expectExit(campaign.run('save', '--name', 'One visit left'), [0], 'save').json.save.slot;
  assert.equal(remaining(), 1);
  command('turn', { ...visit('archive'), observations: null }, call.revision, 2);
  assert.equal(remaining(), 1);
  const archive = command('turn', visit('archive'), call.revision).json.scene;
  assert.deepEqual(archive.turns.at(-1).spentBudgets, ['field-visits']);
  assert.equal(remaining(), 0);
  assert.match(command('turn', visit('depot'), archive.revision, 2).issues[0].message, /budget exhausted: field-visits/);
  assert.equal(remaining(), 0);
  const load = expectExit(campaign.run('load', '--slot', slot), [0], 'load').json;
  assert.equal(remaining(), 1);
  const depot = command('turn', visit('depot'), call.revision).json.scene;
  assert.equal(depot.turns.at(-1).intention, 'Visit the depot');
  assert.equal(remaining(), 0);
  expectExit(campaign.run('load', '--slot', load.autosave), [0], 'load original visit');
  assert.deepEqual(expectExit(campaign.run('scene','read'), [0], 'read').json.scene, archive);
});
