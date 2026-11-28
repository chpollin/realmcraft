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

const visit = { type: 'visit-site' };
const allowance = { id: 'field-visits', version: 1, actionType: visit.type, maxUses: 1,
  examples: { available: 0, exhausted: 1 } };

test('budget activation executes both examples and rejects invalid limits, kinds and samples', () => {
  for (const bad of [{ maxUses: -1 }, { maxUses: 0 }, { maxUses: 0.5 }, { maxUses: 1025 },
    { examples: { available: -1, exhausted: 1 } }, { examples: { available: 0, exhausted: 0 } },
    { examples: { available: 1, exhausted: 1 } }, { requiresFact: 'extra' }]) {
    assert.throws(() => activateRule(scene, { ...allowance, ...bad }));
  }
  const activated = activateRule(scene, allowance).state;
  assert.throws(() => activateRule(activated, { ...rule, id: allowance.id, version: 2 }), /kind/);
});

test('revisions retain earlier spending and cannot put a budget into debt', () => {
  const first = activateRule(scene, { ...allowance, maxUses: 2, examples: {available: 0, exhausted: 2} }).state;
  const spent = { ...first, revision: first.revision + 2, turns: [
    { spentBudgets: [allowance.id] }, { spentBudgets: [allowance.id] },
  ] };
  assert.throws(() => activateRule(spent, { ...allowance, version: 2 }), /below recorded/);
  const raised = activateRule(spent, { ...allowance, version: 2, maxUses: 3, examples: {available: 2, exhausted: 3} }).state;
  assert.deepEqual(previewAction(raised, visit).budgets, [{id: allowance.id, limit: 3, spent: 2, remaining: 1}]);
  assert.equal(previewAction(spent, visit).allowed, false);
  assert.equal(previewAction(spent, {type:'ask-driver'}).allowed, true);
});
