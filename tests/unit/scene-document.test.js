import test from 'node:test';
import assert from 'node:assert/strict';
import { activateRule, previewAction } from '../../engine/harness/scene-rules.js';
import { composeDocument, sceneSections } from '../../spielbrett/portale/scene-document.js';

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

test('a portable theatre game records the preparation, remaining choices and completed plain finale', () => {
  function documentAt(phase, preparation, performance = null) {
    return composeDocument({ title: 'The Dragon Has Your Voice', scene: {
      turns: [], theatre: { phase, preparation, performance }
    } });
  }
  assert.match(documentAt('afternoon', null), /One afternoon remains/);
  assert.match(documentAt('guest', 'rehearsal'), /lift still sticks.*improvise together or play a plain finale/);
  assert.match(documentAt('guest', 'repair'), /had no rehearsal.*entrance through the floor or play a plain finale/);
  for (const [preparation, record] of [['repair', 'crew repaired the lift'], ['rehearsal', 'rehearsed their cue']]) {
    const completed = documentAt('complete', preparation, 'plain');
    assert.ok(completed.includes(record));
    assert.match(completed, /guest show has ended.*played the finale on the boards/);
  }
});
