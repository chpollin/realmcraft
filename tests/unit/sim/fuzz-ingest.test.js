import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCampaign } from '../../../engine/content/validate.js';
import { open } from '../../../engine/core/turn.js';
import { ingestProposal } from '../../../engine/harness/ingest.js';
import { buildTasks } from '../../../engine/harness/tasks.js';
import { agentEntwicklung, freshCampaign, hochland, proposalFor, taskOf, withPractice } from '../../fixtures/engine/k1/harness.js';
import { mutate, rand, runs, SEED } from './lib/gen.js';

test('seeded research and chronicle proposals preserve state at ingest and retry', () => {
  const { env, holder, library } = hochland();
  const fresh = freshCampaign(env);
  const state = withPractice(fresh, fresh.campaign.player);
  const planning = open(state, env).state;
  const tasks = buildTasks(state, env, { library });
  const research = taskOf(tasks, 'research', state.campaign.player);
  const chronicler = taskOf(tasks, 'chronicler');
  const variants = [
    [research, proposalFor(research, [{ type: 'entwicklung', data: agentEntwicklung(env, research.respondAs.proposalId) }])],
    [chronicler, proposalFor(chronicler, [{ type: 'narrative', refs: [state.chronicle[0].id], text: state.chronicle[0].reason }])],
  ];
  for (let i = 0; i < runs(32); i++) {
    const random = rand('ingest', i);
    const [task, valid] = variants[i % 2];
    const source = i % 4 < 2 ? state : planning;
    const input = i % 8 < 4 ? valid : mutate(random, valid);
    const message = `FUZZ_SEED=${SEED}, case ${i}, phase ${source.phase}`;
    const before = structuredClone({ source, input, library });
    const ingest = () => {
      holder.library = library;
      return ingestProposal(source, env, input, { task, library, holder });
    };
    const result = ingest();
    assert.deepEqual(ingest(), result, message);
    assert.deepEqual({ source, input, library }, before, message);
    if (input === valid) {
      const expected = source.phase === 'planning' && task.agent === 'research' ? 'deferred' : 'accepted';
      assert.equal(result.verdict, expected, message);
    }
    if (!result.ok) {
      assert.equal(result.state, source, message);
      assert.equal(result.library, library, message);
      assert.deepEqual(result.events, [], message);
      assert.deepEqual(result.texts, [], message);
      assert.deepEqual(result.drafts, {}, message);
      continue;
    }
    assert.equal(result.state.rev, source.rev + 1, message);
    assert.deepEqual(validateCampaign(result.state).issues.filter(issue => issue.severity === 'error'), [], message);
    const replay = ingestProposal(result.state, env, input, { task, library: result.library, holder });
    assert.equal(replay.verdict, 'duplicate', message);
    assert.equal(replay.state, result.state, message);
    assert.equal(replay.library, result.library, message);
  }
});
