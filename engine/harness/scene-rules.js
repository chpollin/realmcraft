import { canonEqual, RESERVED_KEYS } from '../core/canon.js';

const proposalFields = ['id', 'version', 'actionType', 'requiresFact', 'examples'];

function requireCondition(condition, message) {
  if (!condition) throw new TypeError(message);
}

function fields(value, allowed) {
  requireCondition(value && Object.getPrototypeOf(value) === Object.prototype
    && Object.keys(value).length === allowed.length
    && allowed.every(key => Object.hasOwn(value, key)), 'Invalid scene rule fields');
}

export function sceneIdentifier(id) {
  requireCondition(typeof id === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id)
    && id.length <= 64 && !RESERVED_KEYS.has(id), 'Invalid scene identifier');
  return id;
}

export function checkSceneFacts(facts) {
  requireCondition(Array.isArray(facts) && facts.length <= 1024, 'Invalid scene facts');
  for (const fact of facts) sceneIdentifier(fact);
  requireCondition(new Set(facts).size === facts.length, 'Duplicate scene fact');
}

function checkRule(rule, receipt = false) {
  fields(rule, receipt ? [...proposalFields, 'effectiveRevision'] : proposalFields);
  for (const id of [rule.id, rule.actionType, rule.requiresFact]) sceneIdentifier(id);
  requireCondition(Number.isSafeInteger(rule.version) && rule.version > 0, 'Invalid rule version');
  fields(rule.examples, ['open', 'proven']);
  checkSceneFacts(rule.examples.open);
  checkSceneFacts(rule.examples.proven);
}

function activeRules(state) {
  requireCondition(state && Number.isSafeInteger(state.revision) && state.revision >= 0,
    'Invalid scene revision');
  checkSceneFacts(state.facts);
  const history = state.rules === undefined ? [] : state.rules;
  requireCondition(Array.isArray(history) && history.length <= 256, 'Invalid rule history');
  const active = new Map();
  let previousRevision = 0;
  for (const rule of history) {
    checkRule(rule, true);
    requireCondition(Number.isSafeInteger(rule.effectiveRevision)
      && rule.effectiveRevision > previousRevision && rule.effectiveRevision <= state.revision,
      'Invalid rule activation revision');
    requireCondition(rule.version === (active.get(rule.id)?.version ?? 0) + 1,
      'Invalid rule version sequence');
    active.set(rule.id, rule);
    previousRevision = rule.effectiveRevision;
  }
  return active;
}

function evaluate(active, facts, type) {
  const missing = new Set();
  const ruleVersions = [];
  for (const rule of active.values()) {
    if (rule.actionType !== type) continue;
    ruleVersions.push({ id: rule.id, version: rule.version });
    if (!facts.includes(rule.requiresFact)) missing.add(rule.requiresFact);
  }
  return { allowed: missing.size === 0, missingFacts: [...missing], ruleVersions };
}

export function previewAction(state, action) {
  fields(action, ['type']);
  sceneIdentifier(action.type);
  return evaluate(activeRules(state), state.facts, action.type);
}

export function activateRule(state, proposal) {
  checkRule(proposal);
  const active = activeRules(state);
  const history = state.rules ?? [];
  const prior = history.find(rule => rule.id === proposal.id && rule.version === proposal.version);
  if (prior) {
    const { effectiveRevision, ...definition } = prior;
    requireCondition(canonEqual(definition, proposal), 'Rule version already bound to another proposal');
    return { state, receipt: prior };
  }
  requireCondition(proposal.version === (active.get(proposal.id)?.version ?? 0) + 1, 'Expected next rule version');
  requireCondition(history.length < 256 && Number.isSafeInteger(state.revision + 1), 'Rule history exhausted');
  // The open example must fail because of this fact, even when other rules cover the action.
  active.set(proposal.id, proposal);
  const open = evaluate(active, proposal.examples.open, proposal.actionType);
  const proven = evaluate(active, proposal.examples.proven, proposal.actionType);
  requireCondition(open.missingFacts.length === 1 && open.missingFacts[0] === proposal.requiresFact
    && proven.allowed, 'Rule examples do not demonstrate the proposed requirement');
  const receipt = { ...structuredClone(proposal), effectiveRevision: state.revision + 1 };
  return { state: { ...state, revision: receipt.effectiveRevision, rules: [...history, receipt] }, receipt };
}
