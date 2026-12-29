import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const GAMES = mkdtempSync(join(tmpdir(), 'realmcraft-'));
process.env.REALMCRAFT_GAMES = GAMES;
const { run } = await import('../../game/session.js');
after(() => rmSync(GAMES, { recursive: true, force: true }));

test('a game is founded, weighed, played and traced through the shared commands', () => {
  assert.ok(run('worlds').worlds.length >= 2);
  assert.match(run('look').refused, /noch kein Spiel/);
  const g = run('found', { world: 'mitschrift', seed: 4, creed: 'Niemand soll frieren.', creedTraits: ['feeds_need'] });
  assert.equal(g.game, 'mitschrift');
  assert.equal(run('found', { world: 'mitschrift', seed: 4 }).game, 'mitschrift-2');
  const moves = [];
  assert.match(run('act', { game: g.game, moves, said: 'x' }).refused, /noch nicht abgewogen/);
  assert.ok(run('weigh', { game: g.game, moves }).shows);
  assert.match(run('act', { game: g.game, moves }).refused, /said fehlt/);
  assert.equal(run('act', { game: g.game, moves, said: 'Ich warte.' }).done, true);
  assert.equal(run('record', { game: g.game, round: 1, text: 'Nichts geschah.' }).recorded, 1);
  assert.equal(run('chronicle', { game: g.game }).rounds[0].told, 'Nichts geschah.');
  assert.match(run('trace', { game: g.game, custom: 'x' }).refused, /gibt es nicht/);
  assert.ok(readdirSync(GAMES).every((f) => f.endsWith('.json')), 'locks or temporary files left behind');
});

test('names cannot leave the games folder', () => {
  for (const game of ['../package', 'a/b', '..', 'C:x']) assert.match(run('look', { game }).refused, /Spielkennung/);
  assert.match(run('constructor').refused, /Unbekannter Befehl/);
});

test('the template of an own world explains itself', () => {
  const t = run('worlds', { template: true });
  assert.ok(t.traits.opens && t.world.persons);
  assert.match(run('found', { world: t.world }).refused, /noch nicht spielbar/);
});

test('the command line reads JSON from standard input', () => {
  const r = spawnSync(process.execPath, ['game/cli.mjs', 'look', '-'], { cwd: ROOT, input: '{"game":"mitschrift-2"}', encoding: 'utf8', env: { ...process.env } });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).game, 'mitschrift-2');
  assert.equal(spawnSync(process.execPath, ['game/cli.mjs', 'look', '{'], { cwd: ROOT }).status, 2);
  assert.match(spawnSync(process.execPath, ['game/cli.mjs', 'guide'], { cwd: ROOT, encoding: 'utf8' }).stdout, /RealmCraft leiten/);
});

test('the MCP server answers over stdio', async () => {
  const child = spawn(process.execPath, ['game/mcp.mjs'], { cwd: ROOT, env: { ...process.env } });
  const waiting = new Map();
  let buffer = '';
  child.stdout.on('data', (d) => {
    buffer += d;
    for (let i = buffer.indexOf('\n'); i >= 0; i = buffer.indexOf('\n')) {
      const m = JSON.parse(buffer.slice(0, i));
      buffer = buffer.slice(i + 1);
      waiting.get(m.id)?.(m);
    }
  });
  const send = (m) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
  const ask = (id, method, params) => new Promise((ok, no) => { waiting.set(id, ok); setTimeout(() => no(new Error(`no answer to ${method}`)), 15000).unref(); send({ id, method, params }); });
  try {
    const hello = await ask(1, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
    assert.match(hello.result.instructions, /RealmCraft leiten[\s\S]*## Referenz[\s\S]*"effects"/);
    send({ method: 'notifications/initialized' });
    const { result: { tools } } = await ask(2, 'tools/list', {});
    assert.deepEqual(tools.map((t) => t.name).sort(), ['act', 'chronicle', 'found', 'look', 'propose', 'record', 'talk', 'trace', 'weigh', 'worlds']);
    const w = await ask(3, 'tools/call', { name: 'weigh', arguments: { game: 'mitschrift-2', moves: [{ do: 'mend' }] } });
    assert.ok(JSON.parse(w.result.content[0].text).shows, w.result.content[0].text);
    const bad = await ask(4, 'tools/call', { name: 'act', arguments: { game: 'mitschrift-2', moves: [], said: 'x' } });
    assert.equal(bad.result.isError, true);
  } finally {
    child.kill();
  }
});
