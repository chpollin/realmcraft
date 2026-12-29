import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const GAMES = mkdtempSync(join(tmpdir(), 'realmcraft-worlds-'));
Object.assign(process.env, { REALMCRAFT_GAMES: GAMES, REALMCRAFT_LLM: 'fake' });
const { serve } = await import('../../play/server.mjs');
const { mend, readable, shown } = await import('../../play/worlds.mjs');
const { checkWorld } = await import('../../game/core/world.js');

let server;
before(async () => { server = await serve({ port: 0 }); });
after(async () => { await server.close(); rmSync(GAMES, { recursive: true, force: true }); });

const post = async (command, body) => (await fetch(`${server.url}api/${command}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
const get = async (path) => (await fetch(server.url + path)).json();
async function made(words, id) {
  const answer = await post('world', { words, id });
  assert.ok(answer.id, JSON.stringify(answer));
  for (let i = 0; i < 100; i++) { const w = await get(`api/world?id=${answer.id}`); if (w.state !== 'writing') return w; await new Promise((r) => setTimeout(r, 20)); }
  throw new Error('still writing');
}

test('a sentence of the player becomes a world that can be played', async () => {
  const w = await made('Ein Turm aus Salz. Wer lügt, verliert seinen Namen');
  assert.equal(w.state, 'ready');
  assert.match(w.world.opening, /^Ein Turm aus Salz/);
  assert.equal(w.world.laws[0].law, 'Wer lügt, verliert seinen Namen.');
  assert.match(w.world.laws[0].how, /^Wenn jemand etwas getan hat, zählt nur: strafen\.$/);
  assert.equal(w.world.mouths, 18);
  assert.ok(!JSON.stringify(w).includes('Geheimnis'), 'no secret reaches the page');
  const { view } = await post('new', { world: w.id, players: [], rounds: 3, creed: 'Hier wird geteilt.' });
  assert.equal(view.world.id, w.id);
  assert.equal(view.scene.id, 'l_salz');
  assert.equal(view.scene.where, 'inside');
  assert.equal(view.stores.sign, 'jar');
  assert.equal(view.place.sign, '');
  assert.equal(view.customs[0].law, 'Wer lügt, verliert seinen Namen.');
  assert.deepEqual(view.customs[0].from, []);
  assert.ok((await get('api/start')).own.some((x) => x.id === w.id));
});

test('a world is thought up in a talk, and what was said there goes into it', async () => {
  const say = async (body) => { const r = await fetch(`${server.url}api/talk`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.headers.get('content-type').startsWith('text/plain') ? readable(await r.text()) : r.json(); };
  const first = await say({ turns: [{ said: 'Ein Turm aus Salz' }], notes: {} });
  assert.match(first.piece, /^Ein Turm aus Salz/);
  assert.equal(first.ways.length, 3);
  const turns = [{ said: 'Ein Turm aus Salz', piece: first.piece, ask: first.ask }, { said: first.ways[0] }];
  const second = await say({ turns, notes: { ...first.notes, fremd: 'zählt nicht' } });
  assert.equal(second.notes.du, 'Ich halte die Waage.');
  assert.ok((await say({ turns: [] })).refused);
  assert.ok((await say({ turns: turns.slice(0, 1) })).refused, 'nothing new was said');
  const { id } = await post('world', { words: 'Ein Turm aus Salz', talk: { turns, notes: { ...first.notes, fremd: 'zählt nicht' } } });
  for (let i = 0; i < 100 && (await get(`api/world?id=${id}`)).state === 'writing'; i++) await new Promise((r) => setTimeout(r, 20));
  const file = JSON.parse(readFileSync(join(GAMES, 'worlds', `${id}.json`), 'utf8'));
  assert.deepEqual(file.talk.notes, { name: 'Die Probe', ort: 'ein Turm' });
  assert.equal(file.talk.turns.length, 2);
});

test('further words change the world and leave the rest as it is', async () => {
  const first = await made('Ein stiller Hafen');
  const second = await made('Es gibt noch ein Volk von Tauchern', first.id);
  assert.equal(second.id, first.id);
  assert.equal(second.world.opening, first.world.opening);
  assert.equal(second.world.peoples[0].is, 'Es gibt noch ein Volk von Tauchern');
  assert.deepEqual(second.world.persons.map((p) => p.name), first.world.persons.map((p) => p.name));
  const { words, world } = JSON.parse(readFileSync(join(GAMES, 'worlds', `${first.id}.json`), 'utf8'));
  assert.deepEqual(words, ['Ein stiller Hafen', 'Es gibt noch ein Volk von Tauchern']);
  assert.deepEqual(checkWorld(world), []);
});

test('a rule the game cannot compute stays in the world as a belief, and the player hears of it', async () => {
  const w = await made('Hier wird nie laut geredet');
  assert.equal(w.state, 'ready');
  assert.deepEqual(w.world.laws.map((x) => x.law), ['Wer lügt, verliert seinen Namen.']);
  assert.deepEqual(w.world.lore, ['Der Wind spricht.', 'Hier wird nie laut geredet']);
  assert.match(w.note, /„Hier wird nie laut geredet“ kann das Spiel nicht als Gesetz berechnen/);
});

test('a world without a scene before the game gets one', async () => {
  const w = await made('Ein stummes Tal');
  assert.match(w.world.hook, /Was soll das hier werden\?“$/);
});

test('two worlds from the same words are two worlds, and none takes the name of a ready one', async () => {
  const [a, b, c] = [await made('Mitschrift'), await made('Eine Brücke aus Glas'), await made('Eine Brücke aus Glas')];
  assert.notEqual(a.id, 'mitschrift');
  assert.notEqual(b.id, c.id);
});

test('nothing outside the drawings of a world is served, and unknown worlds are refused', async () => {
  for (const path of ['drawings/../worlds/x.a.bin', 'drawings/%2e%2e/x.a.bin', 'drawings/x/..%2fx.json', 'drawings/x/x.json']) assert.equal((await fetch(server.url + path)).status, 404, path);
  assert.match((await get('api/world?id=../x')).refused, /nicht mehr/);
  assert.ok((await post('world', { words: '  ' })).refused);
  assert.ok((await post('world', { words: 'x', id: 'nirgends' })).refused);
  assert.ok(readdirSync(join(GAMES, 'worlds')).every((f) => f.endsWith('.json')));
});

test('a text that is still being written is read as far as it goes', () => {
  assert.deepEqual(readable('```json\n{"title": "Der Tu'), { title: 'Der Tu' });
  assert.deepEqual(readable('{"title": "A, B", "laws": [{"law": "Wer „lügt“, geht."}, {"na'), { title: 'A, B', laws: [{ law: 'Wer „lügt“, geht.' }] });
  assert.deepEqual(readable('{"a": 1} und noch etwas'), { a: 1 });
  assert.deepEqual(readable('kein JSON'), {});
});

test('what the player said about a law stays, and its weight is put right', () => {
  const w = mend({ persons: [{ id: 'a', name: 'A', goal: { text: 'x', when: [{ stores: 3 }, { hidden: true }] } }], laws: [{ name: 'n', law: 'Geteilt wird immer.', when: 'need', demand: { any: ['feeds_need'] }, gift: { bond: 9 }, burden: {} }] }, 'x');
  assert.equal(w.laws[0].law, 'Geteilt wird immer.');
  assert.deepEqual([w.laws[0].gift, w.laws[0].burden], [{ bond: 1 }, { need: 1 }]);
  assert.deepEqual(w.persons[0].goal.when, { stores: 3, hidden: true });
  assert.deepEqual(shown({}).laws, []);
});
