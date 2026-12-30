// What not everybody at the table knows stays out of what everybody sees, and nothing a page or a file sends stops the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const folder = mkdtempSync(join(tmpdir(), 'realm-secrets-'));
process.env.REALMCRAFT_GAMES = folder;
process.env.REALMCRAFT_LLM = 'fake';
const R = await import('../../realm/core/rules.js');
const M = await import('../../realm/core/map.js');
const { createTable } = await import('../../realm/table.mjs');
const { fake } = await import('../../realm/prompts/fake.mjs');
test.after(() => rmSync(folder, { recursive: true, force: true }));

const base = fake(), asked = [], dice = [];
let next = null, end = '', met = {};
const answer = async (task, input) => { asked.push([task, input]); if (task === 'hear' && next) { const n = next; next = null; return n; } if (task === 'snare') return met; return task === 'power' ? { do: 'wait', text: 'Nichts rührt sich.' } : base.json(task, input); };
const T = createTable({ ...base, json: answer, async* stream(task, input) { if (task === 'close' && end) { asked.push([task, input]); yield end; return; } yield task === 'close' ? 'Der Morgen ist still. Asta zählt die Pfeiler und kommt auf vier.' : JSON.stringify(await answer(task, input)); } }, { seed: () => 7, die: () => dice.shift() });
const last = async (lines) => { let t = ''; for await (const x of lines) t += x; return JSON.parse(t.trim().split('\n').at(-1)); };
const inputOf = (task) => JSON.stringify(asked.filter(([t]) => t === task).at(-1)[1]);
async function world() { const { key } = T.build({ words: 'Eine Brücke' }); let m; do { await new Promise((r) => { setTimeout(r, 2); }); m = T.made({ key }); } while (m.state === 'writing'); return m.world.id; }
async function game(people) { const { view } = await T.begin({ id: await world(), people, aim: 'Die Brücke soll stehen.' }); return (await last(T.tell({ game: view.id }))).view.id; }
const file = (id) => join(folder, 'realm', `${id}.json`), state = (id) => JSON.parse(readFileSync(file(id), 'utf8')).state;
const edit = (id, act) => { const f = JSON.parse(readFileSync(file(id), 'utf8')); act(f.state); writeFileSync(file(id), JSON.stringify(f)); };
const deed = (more = {}) => ({ kind: 'deed', understood: 'Du tust es.', short: 'es tun', way: 'tun', target: 6, helps: [], hurts: [], gain: { text: 'Es gelingt.', ops: [] }, loss: { text: 'Es kostet.', ops: [{ do: 'store', by: -1 }] }, trace: 'Eine Tür steht offen.', ...more });
const hear = (id, words, got, who) => { next = got; return last(T.hear({ game: id, words, who })); };
const run = (id, who, ...d) => { dice.splice(0, dice.length, ...d); return T.run({ game: id, who }); };
const trap = { do: 'new', kind: 'ding', name: 'Die Falle', text: 'Ein Netz unter der dritten Planke.', force: 'Hält jeden.', price: 'Reißt.' };

test('a number far beyond the map does not stop the server', async () => {
  const { world: w } = R.readWorld(await base.json('build', {})), far = await base.json('chart', {});
  for (const p of far.places ?? []) Object.assign(p, { x: 1e6, y: -1e9 });
  const from = performance.now();
  M.readChart(w, far); M.neighbours(w);
  assert.ok(performance.now() - from < 2000);
  for (const t of Object.values(w.things)) if (t.x !== undefined) assert.ok(Math.abs(t.x) < 1e4 && Math.abs(t.y) < 1e4);
});

test('a damaged file is named, left alone, and shuts out nothing', async () => {
  const id = await world();
  writeFileSync(file('kaputt'), '{"id":"kaputt","wor'); writeFileSync(file('leer'), '{"id":"leer","world":{"title":"Leer","things":{}},"state":{"players":["x"],"things":{},"aim":{}}}');
  const got = T.start();
  assert.deepEqual(got.broken.sort(), ['kaputt.json', 'leer.json']);
  assert.ok(got.worlds.some((w) => w.id === id));
  assert.ok(await world());
  assert.ok(existsSync(file('kaputt')));
  rmSync(file('kaputt')); rmSync(file('leer'));
});

test('somebody invented in secret can be spoken to', async () => {
  const id = await game(['du', 'asta']); await run(id);
  await hear(id, 'Es gibt eine Mila im Keller.', { kind: 'claim', thing: { kind: 'mensch', name: 'Mila', text: 'Mila wohnt im Keller.', force: 'Sie hört alles.', price: 'Sie will Brot.', side: 'wir' }, says: 'Ja.' }, 'asta');
  next = { kind: 'talk', who: 'mila', says: 'Viel.' };
  assert.equal((await last(T.hear({ game: id, words: 'Was hörst du?', who: 'asta', to: 'mila' }))).error, undefined);
});

test('what was prepared in secret is in no shared text, and it still stands in the way of others', async () => {
  const id = await game(['du', 'asta']); await run(id);
  await hear(id, 'Ich lege heimlich ein Netz für Runa.', deed({ gain: { text: 'Das Netz liegt.', ops: [trap] } }), 'asta'); await run(id, 'asta', 7); const from = asked.length;
  await last(T.tell({ game: id }));
  await run(id); await run(id, 'du'); await last(T.tell({ game: id }));
  met = { hurts: ['falle', 'salz'], finds: '' };
  const { view } = await hear(id, 'Geh hinunter.', deed()); met = {};
  assert.deepEqual(asked.filter(([t]) => t === 'snare').at(-1)[1].snares.map((x) => x.id), ['falle']);
  // From here to the die nothing but the call that watches over it has heard of it, and the card says only that there is something.
  assert.deepEqual([...new Set(asked.slice(from).filter(([, input]) => /Falle|Netz/.test(JSON.stringify(input))).map(([t]) => t))], ['snare']);
  assert.equal(view.orders[0].against.length, 1); assert.doesNotMatch(JSON.stringify(view), /Falle|Netz/);
  await run(id, undefined, 9);
  assert.equal(T.view({ game: id }).view.things.find((t) => t.id === 'falle').from.said, '');
});

test('a secret of the world that one of several knows is not given to the telling or the opening', async () => {
  const id = await game(['du', 'asta']), hidden = Object.values(state(id).things).filter((t) => !t.known && t.kind !== 'ort' && !t.gone).map((t) => t.name);
  assert.ok(hidden.length);
  const names = JSON.parse(inputOf('open')).things.map((t) => t.name);
  assert.ok(!hidden.some((n) => names.includes(n)));
});

test('the plan on the leaf is the plan on the map while somebody has moved it in secret', async () => {
  const id = await game(['du', 'asta', 'cilla']); edit(id, (s) => { s.things.regen.plan.at = 3; }); await run(id);
  await hear(id, 'Ich halte den Regen auf.', deed({ gain: { text: 'Er lässt nach.', ops: [{ do: 'step', id: 'regen', by: -1 }] } }), 'asta'); await run(id, 'asta', 7);
  const { view } = T.view({ game: id, who: 'cilla' });
  assert.equal(view.things.find((t) => t.id === 'regen').plan.at, view.board.powers.find((p) => p.id === 'regen').at);
});

test('whoever is attacked does not read what only the attacker has learned', async () => {
  const id = await game(['du', 'asta']); await run(id);
  await hear(id, 'Verletz Runa.', deed({ hurts: [{ id: 'schwester', by: 1, why: 'geheim' }], gain: { text: 'Es trifft.', ops: [{ do: 'crack', id: 'du' }] }, felt: 'Schritte.' }), 'asta'); await run(id, 'asta');
  dice.splice(0, dice.length, 2);
  const { deed: seen } = (await T.parry({ game: id, words: '' })).steps.find((s) => s.private);
  assert.ok(!seen.changes.some((c) => c.op === 'learn'));
});

test('an open order names nothing after the die that it did not name before', async () => {
  const id = await game(['du', 'asta']); await run(id);
  await hear(id, 'Es gibt einen Dolch in meinem Ärmel.', { kind: 'claim', thing: { kind: 'ding', name: 'Der Dolch', text: 'Ein Dolch im Ärmel.', force: 'Sticht.', price: 'Rostet.' }, says: 'Ja.' }, 'asta'); await run(id, 'asta'); await last(T.tell({ game: id }));
  await hear(id, 'Ich gehe vor.', deed({ helps: [{ id: 'dolch', by: 2, why: 'Der Dolch.' }] }));
  assert.doesNotMatch(JSON.stringify((await run(id, undefined, 5)).steps), /Dolch/);
});

test('thanks are no payment and no refusal', async () => {
  const id = await game(); edit(id, (s) => { s.things.asta.notches = 2; s.demand = R.readDemand(s, { text: 'Gib mir Salz.', cost: [{ do: 'store', by: -1 }] }, 'asta'); });
  assert.ok(state(id).demand);
  await hear(id, 'Ich danke dir herzlich.', { kind: 'refuse', instead: true, cost: [], says: 'Dank macht nicht satt.' });
  assert.ok(state(id).demand);
  assert.equal(state(id).things.asta.cracks, 0);
});

test('a price hits none of the players who is not asked', async () => {
  const id = await game(['du', 'asta']), s = state(id);
  s.things.salz.notches = 2; const other = s.players.find((p) => p !== R.actor(s));
  const d = R.readDemand(s, { text: 'Blut.', cost: [{ do: 'crack', id: other }] }, 'salz');
  assert.ok(!d.cost.some((op) => op.id === other));
});

test('a page that shows other orders carries out none, a second click begins no second game, and a secret aim needs somebody', async () => {
  const w = await world(), body = { id: w, aim: 'Die Brücke soll stehen.' };
  const [a, b] = await Promise.all([T.begin(body), T.begin(body)]);
  assert.equal(a.view.id, b.view.id);
  await last(T.tell({ game: w }));
  await hear(w, 'Flick das.', deed());
  assert.throws(() => T.secret({ game: w, aim: 'Alles für mich.' }));
  await assert.rejects(T.run({ game: w, units: [] }), /anderen Fenster/);
  assert.equal(state(w).orders.length, 1);
  dice.splice(0, dice.length, 7); await T.run({ game: w, units: state(w).orders.map((o) => o.unit) });
  assert.equal(state(w).orders.length, 0);
});

test('a chapter ends only with a telling', async () => {
  const id = await game(); edit(id, (s) => { s.things.regen.plan.at = 6; }); await run(id);
  end = '{"text":"x"}'; assert.ok((await last(T.tell({ game: id }))).error);
  assert.equal(state(id).phase, 'close');
  end = ''; assert.equal((await last(T.tell({ game: id }))).error, undefined);
});

const pact = (s, who, ops, more = {}) => R.judge(s, deed({ pact: 'regen', gain: { text: more.text ?? 'Er lässt das Dorf in Ruhe.', ops }, ...more }), { said: 'Einigt euch.', who, secret: Boolean(more.secret) });
test('an agreement takes no place of another consequence, and a second one stands on the leaf as well', async () => {
  const id = await game(['du', 'asta']), s = state(id), own = Object.values(s.things).find((t) => t.kind === 'ort' && t.known && t.side !== 'wir');
  s.things.regen.plan.at = 3;
  const three = [{ do: 'step', id: 'regen', by: -2 }, { do: 'store', by: 2 }, { do: 'take', id: own.id, by: 'wir' }], one = pact(s, 'du', three);
  assert.deepEqual(one.gain.ops.map((op) => op.do), ['step', 'store', 'take', 'new']);
  R.settle(s, { ...one, band: 'gelungen' }, 'gain');
  const two = pact(s, 'du', [{ do: 'store', by: 1 }], { text: 'Er meidet auch den Steg.' });
  R.settle(s, { ...two, band: 'gelungen' }, 'gain');
  const held = Object.values(s.things).filter((t) => t.with === 'regen');
  assert.equal(held.length, 1);
  assert.match(held[0].text, /Dorf in Ruhe.*auch den Steg/);
});
test('an open agreement is written down although somebody has a secret one with the same power', async () => {
  const s = state(await game(['du', 'asta']));
  s.things.regen.plan.at = 3;
  R.settle(s, { ...pact(s, 'asta', [], { secret: true, text: 'Er verschont Asta.' }), band: 'gelungen' }, 'gain');
  R.settle(s, { ...pact(s, 'du', []), band: 'gelungen' }, 'gain');
  const held = Object.values(s.things).filter((t) => t.with === 'regen');
  assert.deepEqual(held.map((t) => Boolean(t.known)), [false, true]);
  assert.doesNotMatch(held[1].text, /Asta/);
});
test('only a sign that wants more than the store can hold is sent back', async () => {
  const s = state(await game()), name = s.store.name.replace(/^Das /, ''), asks = (text) => { const x = structuredClone(s); x.aim.signs = []; return R.readSigns(x, { signs: [{ text }] }).some((p) => p.includes('verlangt mehr')); };
  for (const t of [`Zwölf Fässer ${name} liegen bereit.`, `Dreißig ${name} sind da.`, `12 ${name} sind da.`]) assert.ok(asks(t), t);
  for (const t of ['Das Wasser ist nicht mehr salzig.', 'Zwölf Salzbrecher stehen am Tor.', `Einzig Asta teilt das ${name} aus.`, `Drei Fässer ${name} liegen bereit.`]) assert.ok(!asks(t), t);
});
test('whoever has changed sides attacks nobody, and an order that falls out has staked nothing', async () => {
  const id = await game(['du', 'asta']), s = state(id), hit = R.judge(s, deed({ gain: { text: 'Es trifft.', ops: [{ do: 'crack', id: 'asta' }] } }), { said: 'Schlag zu.', who: 'du', unit: 'cilla' });
  hit.stake = 2; edit(id, (x) => { x.orders = [hit]; x.things[hit.unit].side = 'sie'; });
  const { steps, view } = await run(id);
  assert.notEqual(view.phase, 'parry');
  assert.equal(steps[0].deed.band, 'entfallen'); assert.ok(!steps[0].deed.stake);
});

test('whether the plan of a power rests is said before the roll, stands on the leaf and holds', async () => {
  for (const rests of [true, false]) {
    const id = await game(); edit(id, (s) => { s.things.regen.plan.at = 3; s.plot.moves = { regen: { who: 'regen', do: 'step', to: s.things.regen.at, text: '' } }; });
    const { view } = await hear(id, 'Schließ Frieden.', deed({ pact: 'regen', rests, gain: { text: 'Er verschont das Dorf.', ops: [] } })), line = view.orders[0].gain.says.at(-1);
    assert.match(line.says, rests ? /ruht der Plan/ : /hält den Plan nicht auf/); assert.equal(line.bad, !rests);
    await run(id, undefined, 7);
    const s = state(id), law = Object.values(s.things).find((t) => t.with === 'regen');
    assert.ok(law.text.endsWith(line.says));
    // A power that would only go on with its plan holds still when it has promised to. Breaking its word is said aloud.
    assert.equal(R.readPlot(s, 'regen', { do: 'step' }).do, rests ? 'wait' : 'step');
    assert.equal(R.readPlot(s, 'regen', { do: 'step', breaks: true }).do, 'step');
  }
});

test('a power leaves alone what it has promised to spare, or breaks its word aloud', async () => {
  const id = await game(); const at = state(id).things.du.at;
  const { view } = await hear(id, 'Lass uns hier in Ruhe.', deed({ pact: 'regen', rests: false, spares: [at, 'nichts'], gain: { text: 'Er verschont das Dorf.', ops: [] } }));
  assert.match(view.orders[0].gain.says.at(-1).says, /^Verschont bleibt: .*hält den Plan nicht auf/); await run(id, undefined, 7);
  for (const breaks of [false, true]) {
    const s = structuredClone(state(id)); delete s.rests; R.plot(s); s.plot.moves = { regen: { who: 'regen', do: 'strike', to: at, whom: 'du', text: 'Er kommt.', ...(breaks ? { breaks } : {}) } };
    const m = R.powersMove(s).find((x) => x.id === 'regen');
    assert.equal(m.do, breaks ? 'strike' : 'wait'); assert.equal(Boolean(m.rests), !breaks);
    assert.equal(Object.values(s.things).some((t) => t.with === 'regen' && !t.gone), !breaks);
  }
});

test('an order never leaves empty what it brings', async () => {
  const id = await game(), { view } = await hear(id, 'Halt Wache.', deed({ gain: { text: 'Du stehst bereit.', ops: [] } }));
  assert.match(view.orders[0].gain.says[0].says, /mindestens eine \d/);
});
