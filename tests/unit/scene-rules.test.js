import test from 'node:test';
import assert from 'node:assert/strict';
import { activateRule, previewAction } from '../../engine/harness/scene-rules.js';

const scene = { revision: 3, facts: ['driver-offered'] };
const action = { type: 'confirm-crossing' };
const rule = {
  id: 'crossing-evidence', version: 1, actionType: action.type,
  requiresFact: 'site-checked', examples: { open: ['driver-offered'], proven: ['site-checked'] },
};

test('a proposed gate uses established facts and preserves the original scene', () => {
  const { state, receipt } = activateRule(scene, rule);
  assert.equal(receipt.effectiveRevision, 4);
  assert.equal(previewAction(scene, action).allowed, true);
  assert.deepEqual(previewAction(state, action), {
    allowed: false, missingFacts: ['site-checked'], ruleVersions: [{ id: rule.id, version: 1 }],
  });
  assert.equal(previewAction({ ...state, facts: ['site-checked'] }, action).allowed, true);
  assert.equal(previewAction(state, { type: 'ask-driver' }).allowed, true);
  assert.deepEqual(activateRule(state, structuredClone(rule)), { state, receipt });
});

test('new versions bind later decisions and survive a save roundtrip', () => {
  const old = activateRule(scene, rule).state;
  const proposal = { ...rule, version: 2, requiresFact: 'ramp-checked',
    examples: { open: ['site-checked'], proven: ['ramp-checked'] } };
  const current = JSON.parse(JSON.stringify(activateRule(old, proposal).state));
  assert.equal(current.revision, 5);
  assert.deepEqual(previewAction(current, action).missingFacts, ['ramp-checked']);
  assert.deepEqual(previewAction(old, action).missingFacts, ['site-checked']);
  assert.strictEqual(activateRule(current, rule).state, current);
  assert.throws(() => activateRule(current, { ...proposal, version: 1 }), /already bound/);
  assert.throws(() => activateRule(current, { ...proposal, version: 4 }), /next rule version/);
});

test('counterexample and positive example must pass their respective checks under all active rules', () => {
  const old = activateRule(scene, rule).state;
  const addition = { ...rule, id: 'dispatch-approval', requiresFact: 'dispatch-agreed' };
  assert.throws(() => activateRule(old, addition), /examples/);
  assert.throws(() => activateRule(scene, { ...rule, examples: { open: ['site-checked'], proven: ['site-checked'] } }), /examples/);
  const valid = { ...addition, examples: { open: ['site-checked'], proven: ['site-checked', 'dispatch-agreed'] } };
  assert.equal(activateRule(old, valid).state.rules.length, 2);
  assert.equal(old.rules.length, 1);
});

test('malformed input and history refuse activation or preview without side effects', () => {
  for (const malformed of [{ ...rule, code: 'ignored' }, { ...rule, id: 'constructor' },
    { ...rule, version: 0 }, { ...rule, requiresFact: 'bad fact' }, { ...rule, examples: { open: [], proven: [null] } }]) {
    assert.throws(() => activateRule(scene, malformed));
  }
  const old = activateRule(scene, rule).state;
  assert.throws(() => previewAction({ ...old, revision: 3 }, action), /revision/);
  assert.throws(() => previewAction(old, { ...action, facts: ['site-checked'] }), /fields/);
  assert.deepEqual(scene, { revision: 3, facts: ['driver-offered'] });
});
