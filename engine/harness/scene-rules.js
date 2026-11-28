import { canonEqual, RESERVED_KEYS } from '../core/canon.js';

const commonFields = ['id', 'version', 'actionType', 'examples'];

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
  const budget = rule != null && Object.hasOwn(rule, 'maxUses');
  const keys = [...commonFields, budget ? 'maxUses' : 'requiresFact'];
  fields(rule, receipt ? [...keys, 'effectiveRevision'] : keys);
  for (const id of [rule.id, rule.actionType]) sceneIdentifier(id);
  requireCondition(Number.isSafeInteger(rule.version) && rule.version > 0, 'Invalid rule version');
  if (budget) {
    requireCondition(Number.isSafeInteger(rule.maxUses) && rule.maxUses >= 1 && rule.maxUses <= 1024,
      'Budget limit must be an integer between 1 and 1024');
    fields(rule.examples, ['available', 'exhausted']);
    for (const used of Object.values(rule.examples)) {
      requireCondition(Number.isSafeInteger(used) && used >= 0 && used <= rule.maxUses, 'Invalid budget example');
    }
    return;
  }
  sceneIdentifier(rule.requiresFact);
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

function spendingOf(state) {
  const spent = new Map();
  // Only successful scene turns carry receipts. Rules introduced later cannot charge earlier turns.
  for (const turn of state.turns ?? []) {
    for (const id of turn.spentBudgets ?? []) spent.set(id, (spent.get(id) ?? 0) + 1);
  }
  return spent;
}

function evaluate(active, facts, type, spending) {
  const budgets = [];
  const missing = new Set();
  const ruleVersions = [];
  for (const rule of active.values()) {
    if (rule.actionType !== type) continue;
    ruleVersions.push({ id: rule.id, version: rule.version });
    if (Object.hasOwn(rule, 'maxUses')) {
      const spent = spending.get(rule.id) ?? 0;
      requireCondition(spent <= rule.maxUses, 'Budget limit is below recorded spending');
      budgets.push({ id: rule.id, limit: rule.maxUses, spent, remaining: rule.maxUses - spent });
    } else if (!facts.includes(rule.requiresFact)) missing.add(rule.requiresFact);
  }
  const allowed = missing.size === 0 && budgets.every(budget => budget.remaining > 0);
  const result = { allowed, missingFacts: [...missing], ruleVersions };
  if (budgets.length) result.budgets = budgets;
  return result;
}

export function previewAction(state, action) {
  fields(action, ['type']);
  sceneIdentifier(action.type);
  return evaluate(activeRules(state), state.facts, action.type, spendingOf(state));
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
  const previous = active.get(proposal.id);
  const isBudget = Object.hasOwn(proposal, 'maxUses');
  requireCondition(!previous || Object.hasOwn(previous, 'maxUses') === isBudget, 'Cannot change rule kind');
  active.set(proposal.id, proposal);
  if (isBudget) {
    requireCondition((spendingOf(state).get(proposal.id) ?? 0) <= proposal.maxUses, 'Budget limit is below recorded spending');
    const facts = [...active.values()].filter(rule => rule.actionType === proposal.actionType && rule.requiresFact)
      .map(rule => rule.requiresFact);
    const example = used => evaluate(active, facts, proposal.actionType, new Map([[proposal.id, used]]));
    requireCondition(example(proposal.examples.available).allowed && !example(proposal.examples.exhausted).allowed,
      'Budget examples must demonstrate an available and an exhausted action');
  } else {
    // Other gates still apply; the counterexample must fail on this fact alone.
    const open = evaluate(active, proposal.examples.open, proposal.actionType, new Map());
    const proven = evaluate(active, proposal.examples.proven, proposal.actionType, new Map());
    requireCondition(open.missingFacts.length === 1 && open.missingFacts[0] === proposal.requiresFact
      && proven.allowed, 'Rule examples do not demonstrate the proposed requirement');
  }
  const receipt = { ...structuredClone(proposal), effectiveRevision: state.revision + 1 };
  return { state: { ...state, revision: receipt.effectiveRevision, rules: [...history, receipt] }, receipt };
}
