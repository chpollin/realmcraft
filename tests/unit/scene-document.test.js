import test from 'node:test';
import assert from 'node:assert/strict';
import { activateRule, previewAction } from '../../engine/harness/scene-rules.js';
import { sceneSections } from '../../spielbrett/portale/scene-document.js';

test('the portable record keeps the chosen perspective, witness and remaining rule budget', () => {
  const receipt = {id:'field-visits', actionType:'visit-site', maxUses:1, version:1, examples:{available:0,exhausted:1}};
  const initial = {revision:1, facts:[], turns:[], dimensions:{role:'I lead the team.'}};
  const {state} = activateRule(initial, receipt);
  state.turns.push({intention:'Visit Site A.', outcome:'The date is confirmed.', spentBudgets:['field-visits'],
    observations:[{id:'date-confirmed', witness:'Field notebook', description:'The date is Tuesday.'}]});
  state.facts.push('date-confirmed');
  const text = sceneSections(state).join('\n\n');
  assert.match(text, /## Role\n\nI lead the team/);
  assert.match(text, /Field notebook: The date is Tuesday/);
  const remaining = previewAction(state, {type:'visit-site'}).budgets[0].remaining;
  assert.ok(text.includes(remaining + ' of 1 uses remaining'));
  assert.ok(text.includes('date-confirmed'));
});
