import test from 'node:test';
import assert from 'node:assert/strict';
import { startPrompt } from '../../spielbrett/portale/start-prompt.js';
import { portalDocument } from '../../spielbrett/portale/visits.js';

const crew = { template: { roleQuestion: 'Which side of the ridge are you on?', roles: ['Watch', 'Harvest crew'] } };
const invitation = context => startPrompt({ entry: 'portal', context });

test('an empty template asks for perspective; a supplied intention can establish it', () => {
  assert.match(invitation(crew), /Ask the template’s role question and wait/);
  assert.doesNotMatch(invitation(crew), /its established role/);
  const playerIntention = 'I work in the fields. I ask the tower for a signal.';
  const prompt = invitation({ ...crew, playerIntention });
  assert.match(prompt, /begin there without an extra role question/);
  assert.ok(prompt.includes(JSON.stringify(playerIntention)));
  assert.match(invitation({}), /its established role/);
});

test('a carried document preserves the opening note without resolving it as a turn', () => {
  const realm = { ...crew, name: 'Ridge', id: 'ridge', scene: 'The ridge tower raises a flag.' };
  const note = 'Could I work in the fields?';
  const document = portalDocument(realm, {}, note);
  assert.ok(document.includes('## Opening note (unresolved)\n\n' + note));
  assert.doesNotMatch(document, /## Turn/);
  assert.equal(portalDocument(realm, { portable: document }, 'A later draft'), document);
  const prompt = startPrompt({ entry: 'resume', context: { document } });
  assert.match(prompt, /Resume from the last recorded position/);
  assert.doesNotMatch(prompt, /Ask the template’s role question/);
});

