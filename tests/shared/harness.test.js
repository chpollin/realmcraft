// How the harnesses are found, called and read, without starting one.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { chosen } from '../../shared/harness.mjs';
import { createLlm } from '../../shared/llm.mjs';

const NAMES = ['REALMCRAFT_HARNESS', 'REALMCRAFT_COMMAND', 'REALMCRAFT_LLM'], before = Object.fromEntries(NAMES.map((n) => [n, process.env[n]]));
afterEach(() => { for (const n of NAMES) if (before[n] === undefined) delete process.env[n]; else process.env[n] = before[n]; });
const folder = () => mkdtempSync(join(tmpdir(), 'realmcraft-harness-'));

test('Codex gets the prompt as a file, may use nothing and is read in one piece', () => {
  process.env.REALMCRAFT_HARNESS = 'codex';
  const h = chosen(), dir = folder(), args = h.args({ prompt: 'Du leitest.', quick: true, dir });
  assert.equal(readFileSync(join(dir, 'instructions.md'), 'utf8'), 'Du leitest.');
  assert.ok(args.includes('read-only') && args.includes('features.shell_tool=false'));
  assert.deepEqual(h.read('{"type":"item.completed","item":{"type":"agent_message","text":"{}"}}'), { text: '{}' });
  assert.deepEqual(h.read('{"type":"turn.failed","error":{"message":"usage limit"}}'), { failed: 'usage limit' });
  assert.deepEqual(h.read('no JSON'), {});
});

test('a prompt of any length starts a program, because it never is an argument', () => {
  for (const name of ['claude', 'codex']) {
    process.env.REALMCRAFT_HARNESS = name;
    const dir = folder(), prompt = 'Regel. '.repeat(10_000), args = chosen().args({ prompt, quick: true, dir });
    assert.ok(args.join(' ').length < 8000, name); assert.ok(args.some((a) => a.includes('instructions.md')), name);
    assert.equal(readFileSync(join(dir, 'instructions.md'), 'utf8'), prompt);
  }
});

test('a name nobody knows is refused and not replaced by another harness', () => {
  process.env.REALMCRAFT_HARNESS = 'constructor';
  assert.throws(() => chosen(), /REALMCRAFT_COMMAND/);
});

test('any program that reads and writes text can lead', async () => {
  const dir = folder(), program = join(dir, 'echo.mjs');
  writeFileSync(join(dir, 'ask.md'), 'Antworte.');
  writeFileSync(program, "let t='';for await(const d of process.stdin)t+=d;console.log(JSON.stringify({ asked: t.startsWith('Antworte.'), got: t.includes('\"words\":\"Tür\"') }));");
  delete process.env.REALMCRAFT_LLM;
  process.env.REALMCRAFT_COMMAND = JSON.stringify([process.execPath, program]);
  const llm = await createLlm({ tasks: ['ask'], large: [], unhurried: [], folders: [new URL(`file:///${dir.replaceAll('\\', '/').replace(/^\//, '')}/`)], parts: {} });
  assert.deepEqual(await llm.json('ask', { words: 'Tür' }), { asked: true, got: true });
  llm.close();
});
