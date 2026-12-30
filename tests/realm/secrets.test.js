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
const { applyOps } = await import('../../realm/core/things.js');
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
    assert.ok(law.text.endsWith(line.says)); assert.equal(Boolean(T.view({ game: id }).view.board.powers.find((p) => p.id === 'regen').rests), rests);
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

const night = async (id, words, got) => { await run(id); await hear(id, words, got, 'asta'); await run(id, 'asta', 7); await last(T.tell({ game: id })); };

test('a price tells nothing of secret damage, and paying it leaves the damage hidden', async () => {
  const id = await game(['du', 'asta']); edit(id, (s) => { const from = { round: 1, chapter: 1 }; s.things.ring = { id: 'ring', kind: 'ding', name: 'Der Ring', text: 'Er glänzt.', force: 'Öffnet.', price: 'Will Öl.', side: 'wir', notches: 2, cracks: 0, known: true, from, at: s.things.du.at }; });
  await night(id, 'Ich verbiege den Ring.', deed({ gain: { text: 'Er ist krumm.', ops: [{ do: 'crack', id: 'ring' }] } }));
  edit(id, (s) => { s.demand = { id: 'ring', text: 'Öl.', says: ['Vorrat −1'], cost: [{ do: 'store', by: -1 }] }; s.store.n = 5; });
  assert.equal(state(id).things.ring.cracks, 1); assert.doesNotMatch(T.view({ game: id }).view.demand.refused, /zweite/);
  edit(id, (s) => { applyOps(s, [{ do: 'settle', id: 'ring' }], { round: 2, chapter: 1, said: '' }); });
  const ring = T.view({ game: id }).view.things.find((t) => t.id === 'ring');
  assert.deepEqual([ring.cracks, ring.notches, Boolean(state(id).things.ring.veil)], [0, 0, true]);
});

test('what is written down after a round never quotes a secret order', async () => {
  const id = await game(['du', 'asta']); await night(id, 'Ich schleiche zum Brunnen.', deed());
  const s = structuredClone(state(id)); s.deeds.at(-1).round = s.round;
  const r = R.nextRound(s, { happened: 'Es wird Tag.', world: '', new: [{ kind: 'gesetz', name: 'Handel am Becken', text: 'Wer handelt, zahlt.', force: 'Hilft.', price: 'Kostet.', side: 'offen' }], scene: { text: 'Alle warten.' } });
  assert.equal(r.born.length, 1); assert.doesNotMatch(s.things[r.born[0]].from.said, /schleiche/);
});

test('a secret order says beforehand what everybody will see, and no order moves another player', async () => {
  const id = await game(['du', 'asta']), s = state(id), other = s.players.find((p) => p !== R.actor(s));
  const no = await hear(id, 'Los.', deed({ understood: `${s.things[other].name} geht zum Haus.` }));
  assert.equal(no.done.kind, 'no'); assert.equal(no.view.orders.length, 0);
  await run(id);
  const { view } = await hear(id, 'Ich nehme das heimlich.', deed({ gain: { text: 'Es gehört uns.', ops: [{ do: 'take', id: s.things.du.at, by: '' }] } }), 'asta');
  assert.ok(view.orders[0].gain.says.some((x) => /bleibt nicht geheim/.test(x.says)), JSON.stringify(view.orders[0].gain.says));
});

test('an answer does not deny what is found with it', async () => {
  const id = await game(['du', 'asta']); await night(id, 'Ich lege ein Netz.', deed({ gain: { text: 'Das Netz liegt.', ops: [trap] } }));
  if (state(id).phase !== 'scene') return assert.fail(state(id).phase);
  const s = state(id), me = R.actor(s); if (me === 'asta') { await run(id); await run(id, 'du'); await last(T.tell({ game: id })); }
  met = { hurts: [], finds: 'falle' }; const { done } = await hear(id, 'Ist unter der dritten Planke etwas?', { kind: 'look', says: 'Alles fest.' }); met = {};
  assert.doesNotMatch(done.says, /fest/); assert.match(done.learned[0].says, /Falle/);
});

test('a sign that is no longer true is taken back aloud', async () => {
  const id = await game(), s = state(id), i = s.aim.signs.findIndex((g) => !g.when); s.aim.signs[i].done = true;
  R.nextRound(s, { happened: 'Das Salz ist weg.', lapsed: [i + 1], scene: { text: 'Alle warten.' } });
  assert.equal(s.aim.signs[i].done, false); assert.match(s.told.at(-1).happened, /^Das Salz ist weg\. Ein Zeichen geht verloren/);
});

test('attacking a power breaks the agreement with it, and it leaves the place it has promised to spare', async () => {
  const id = await game(); edit(id, (s) => { s.things.regen.at = s.things.du.at; s.things[s.things.du.at].side = 'wir'; });
  const { view } = await hear(id, 'Schließ Frieden.', deed({ pact: 'regen', rests: true, spares: ['wir'], gain: { text: 'Er hält still.', ops: [] } }));
  assert.ok(view.orders[0].gain.says.some((x) => x.op === 'move')); await run(id, undefined, 7);
  assert.notEqual(state(id).things.regen.at, state(id).things.du.at);
  edit(id, (s) => { s.phase = 'scene'; s.orders = []; });
  const again = await hear(id, 'Schlag ihn zurück.', deed({ gain: { text: 'Er weicht.', ops: [{ do: 'crack', id: 'regen' }] } }));
  assert.equal(again.view.orders[0].against.filter((x) => x.breaks).length, 1);
});

test('whoever the first scene names stands there, and an agreement keeps its last sentence whatever is written about it', async () => {
  const id = await game(), s = state(id), at = Object.values(s.things).find((t) => t.kind === 'ort' && t.known && t.id !== s.things.du.at).id, runa = Object.values(s.things).find((t) => t.kind === 'mensch' && !t.player && t.known);
  R.open(s, { scene: { text: `${runa.name.split(' ')[0]} wartet auf dich.`, at } });
  assert.deepEqual([s.things.du.at, s.things[runa.id].at], [at, at]);
  // A group has a name of several words, with signs in it that mean something in a pattern.
  s.things.wache = { ...s.things[runa.id], id: 'wache', kind: 'volk', name: 'Die Leute (vom Berg) auf den Dächern', at: 'markt' };
  assert.doesNotThrow(() => R.open(s, { scene: { text: 'Die Leute auf den Dächern warten.', at } }));
  s.things.friede = { id: 'friede', kind: 'gesetz', name: 'Friede', text: 'Er ruht.', force: 'Hält.', price: 'Will Ruhe.', side: 'wir', notches: 0, cracks: 0, known: true, binds: true, with: 'regen', still: true, from: { round: 1, chapter: 1 } };
  R.nextChapter(s, { passed: 'Zeit.', about: 'Es ist still.', ops: [{ do: 'change', id: 'friede', text: 'Die Kinder kennen ihn nur noch als Lied.' }], scene: { text: 'Du stehst da.' } }, { aim: 'Weiter.' });
  assert.match(s.things.friede.text, /^Die Kinder kennen ihn nur noch als Lied\. Solange die Abmachung gilt, ruht der Plan/);
});

test('who damaged something in secret does not give it away with an open order, and a place under protection is not announced as a goal', async () => {
  const id = await game(['du', 'asta']); edit(id, (s) => { const from = { round: 1, chapter: 1 }; s.things.ring = { id: 'ring', kind: 'ding', name: 'Der Ring', text: 'Er glänzt.', force: 'Öffnet.', price: 'Will Öl.', side: 'wir', notches: 0, cracks: 0, known: true, from, at: s.things.du.at }; });
  await night(id, 'Ich verbiege den Ring.', deed({ gain: { text: 'Er ist krumm.', ops: [{ do: 'crack', id: 'ring' }] } }));
  edit(id, (s) => { s.phase = 'scene'; s.orders = []; s.demand = null; s.things.ring.veil.by = [s.players[0]]; });
  const { view } = await hear(id, 'Ich öffne das Tor.', deed({ hurts: [{ id: 'ring', by: 1, why: 'Er ist verbogen.' }] }));
  const row = view.orders.at(-1).against.find((x) => x.name === 'Etwas, das nicht alle wissen');
  assert.ok(row); assert.doesNotMatch(JSON.stringify(view), /verbogen/);
  const power = view.board.powers.find((p) => p.next); assert.ok(power);
  edit(id, (s) => { s.things.pakt = { id: 'pakt', kind: 'gesetz', name: 'Pakt', text: 'Schonung.', force: 'Hält.', price: 'Will Ruhe.', side: 'wir', notches: 0, cracks: 0, known: true, binds: true, with: power.id, still: false, spares: [power.next], from: { round: 1, chapter: 1 } }; });
  assert.equal(T.view({ game: id }).view.board.powers.find((p) => p.id === power.id).next, undefined);
});

test('of three players the third is alone without the LLM knowing what the second did to the store, and ending something in secret is announced as seen', async () => {
  const id = await game(['du', 'asta', 'bero']), before = state(id).store.n; await run(id);
  const [a, b] = state(id).waiting;
  const { view } = await hear(id, 'Ich nehme etwas aus dem Vorrat.', deed({ gain: { text: 'Es fehlt etwas.', ops: [{ do: 'store', by: -2 }] } }), a);
  assert.match(JSON.stringify(view), /Das bleibt nicht geheim/);
  await run(id, a, 7);
  assert.equal(state(id).store.n, before - 2);
  await hear(id, 'Ich warte.', deed(), b);
  assert.match(inputOf('hear'), new RegExp(`: ${before} von höchstens`));
});

test('a secret agreement is found by no question, notches nobody of the power and is not named after a failed deed', async () => {
  const id = await game(['du', 'asta']);
  edit(id, (s) => { s.things.regen.plan.at = 3; s.things.bote = { ...structuredClone(s.things.salz), id: 'bote', name: 'Der Bote', of: 'regen', notches: 0, known: true }; });
  const s = state(id), order = { ...pact(s, 'asta', [], { secret: true, text: 'Er verschont Asta.' }), band: 'gelungen' };
  R.settle(s, { ...order, helps: [{ id: 'bote', by: 1 }, { id: 'salz', by: 1 }] }, 'gain');
  assert.equal(s.things.bote.notches, 0); assert.equal(s.things.salz.notches, 1);
  const bond = Object.values(s.things).find((t) => t.with === 'regen'); assert.ok(bond.hiddenBy);
  edit(id, (x) => { x.things[bond.id] = bond; });
  met = { hurts: [], finds: bond.id }; const { done } = await hear(id, 'Was hat der Regen versprochen?', { kind: 'talk', name: 'Der Regen', says: 'Er schweigt.' }, state(id).players.find((p) => p !== 'asta') === R.actor(state(id)) ? undefined : 'du'); met = {};
  assert.equal(done.says, 'Er schweigt.'); assert.equal(done.learned.length, 0);
  edit(id, (x) => { x.phase = 'tell'; x.moved = []; x.deeds.push({ ...x.deeds.at(-1), id: 'n', unit: 'asta', who: 'asta', to: x.things.asta.at, round: x.round, chapter: x.chapter, secret: true, seen: true, band: 'misslungen', changes: [], said: 'x', understood: `Asta schreibt einen Brief. ${bond.name} soll zerbrechen.`, trace: 'Wachs.' }); });
  await last(T.tell({ game: id }));
  assert.match(inputOf('tell'), /schreibt einen Brief/); assert.ok(!inputOf('tell').includes(bond.name));
});
test('whoever finds what was changed in secret reads the changed sentence', async () => {
  const id = await game(['du', 'asta']);
  edit(id, (s) => { const t = s.things.salz; t.veil = { by: ['asta'], was: { name: t.name, text: t.text, force: t.force, price: t.price, cracks: 0 } }; t.text = 'Es ist mit Sand gemischt.'; s.players = ['du', 'asta']; });
  const s = state(id), learned = R.learn(s, ['salz'], { said: 'Ist es echt?', who: 'du' });
  assert.match(learned[0].says, /Sand/); assert.equal(s.things.salz.veil, undefined);
  assert.equal(R.learn(state(id), ['salz'], { said: 'x', who: 'asta', alone: true }).length, 0);
});
