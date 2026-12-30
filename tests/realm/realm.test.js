// The open rulebook: what is announced happens and nothing else, prices are paid, and secrets stay secret.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const folder = mkdtempSync(join(tmpdir(), 'realm-'));
process.env.REALMCRAFT_GAMES = folder;
process.env.REALMCRAFT_LLM = 'fake';
const R = await import('../../realm/core/rules.js');
const M = await import('../../realm/core/map.js');
const { applyOps, banner, counted, readOps, sayOp, seenBy, unveil } = await import('../../realm/core/things.js');
const { fake } = await import('../../realm/prompts/fake.mjs');
const { KIT, createTable } = await import('../../realm/table.mjs');
const { seedRng } = await import('../../shared/rng.js');
const { parseAnswer, promptOf } = await import('../../shared/llm.mjs');
const { moveStyle, styleFor } = await import('../../shared/style.mjs');
const { serve } = await import('../../realm/server.mjs');
const raw = await fake().json('build', {}), below = await fake().json('depth', {}), land = await fake().json('chart', {}), marks = await fake().json('signs', {});
const game = (seed = 1, people) => { const { world } = R.readWorld(raw); M.readChart(world, land); R.deepen(world, below); const s = R.begin(world, { seed, people }); R.setAim(s, 'Die Brücke soll stehen.'); assert.deepEqual(R.readSigns(s, marks), []); return s; };
/** Which signs of the aim are there. */
const there = (s) => R.signsOf(s).flatMap((g, i) => (g.done ? [i + 1] : []));
const deed = (more = {}) => ({ understood: 'Du flickst.', way: 'flicken', target: 6, helps: [{ id: 'asta', by: 2 }, { id: 'salz', by: 1 }], hurts: [{ id: 'regen', by: 1 }], gain: { text: 'Es hält.', ops: [{ do: 'aim', sign: 1, by: 1 }] }, loss: { text: 'Dorn fällt.', ops: [{ do: 'crack', id: 'dorn', as: 'hinkt' }] }, ...more });

let server;
const dice = []; // what the next orders roll
test.before(async () => { server = await serve({ port: 0, seed: () => 7, die: () => dice.shift() }); });
test.after(async () => { await server.close(); rmSync(folder, { recursive: true, force: true }); });
const get = (path) => fetch(`${server.url}api/${path}`).then((r) => r.json());
const post = (path, body) => fetch(`${server.url}api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const send = (path, body) => post(path, body).then((r) => r.json());
const last = async (path, body) => (await (await post(path, body)).text()).trim().split('\n').map(JSON.parse).at(-1);
/** Begins a game as the page does it. The world is there, and only then its map. */
async function newGame(people) {
  const { key } = await send('build', { words: 'Eine Brücke aus Salz' });
  let m;
  do m = await get(`made?key=${key}`); while (m.state === 'writing');
  const { view } = await send('begin', { id: m.world.id, people, aim: 'Die Brücke soll den Winter überstehen.' });
  assert.equal(view.phase, 'open');
  assert.deepEqual([m.world.style.medium, view.style.medium], ['wash', 'wash'], 'the game looks as its world did');
  return (await last('tell', { game: view.id })).view;
}
const order = (v, words, more = {}) => last('hear', { game: v.id, words, ...more });
/** Carries out the orders with these numbers on the die. */
const run = (v, rolls = [], more = {}) => { dice.splice(0, dice.length, ...rolls); return send('run', { game: v.id, ...more }); };
/** What the powers want is decided before the players act, here by hand. */
const plotted = (s, moves = {}) => { s.plot = { round: s.round, moves }; return s; };
/** Only this power is left with a plan that counts here. */
const only = (s, id) => { for (const p of R.powers(s)) if (p.id !== id) p.side = 'offen'; return plotted(s); };
const luck = (s, want) => { for (let i = 0; ; i++) { s.rng = seedRng(i); const c = structuredClone(s); if (want(c)) return s; } };

test('a world without a price, people or two powers goes back', () => {
  assert.deepEqual(R.readWorld(raw).problems, []);
  assert.ok(R.readWorld({ ...raw, things: raw.things.map((t) => ({ ...t, plan: undefined, price: t.id === 'salz' ? '' : t.price })) }).problems.length >= 2);
});

test('the number to reach follows from difficulty, help, hindrance, the way and the stake, within limits', () => {
  const s = game(), v = R.judge(s, deed(), { said: 'x' });
  assert.deepEqual([v.sum, v.far, v.need], [1, 0, 5], 'what is counted does not help as well');
  assert.equal(R.judge(s, deed({ target: 30, helps: [] }), { said: 'x' }).need, 10);
  assert.equal(R.judge(s, deed({ target: 1 }), { said: 'x' }).need, 2);
  assert.equal(R.judge(s, deed({ helps: [{ id: 'asta', by: 9 }, { id: 'asta', by: 2 }, { id: 'nichts', by: 2 }, { id: '__proto__', by: 2 }] }), { said: 'x' }).helps.length, 1);
  const far = R.judge(s, deed(), { said: 'x', to: 'ufer' });
  assert.equal(far.far, Math.min(2, M.wayTo(s, 'zollhaus', 'ufer').length - 1)); assert.equal(far.need, 5 + far.far);
  const o = R.order(s, s.orders, v);
  assert.equal(R.stake(s, 'du', 9).need, 3); assert.equal(o.stake, 2);
  R.roll(s, o, 9); assert.equal(s.store.n, 1, 'what was staked is gone');
});

test('three orders in a round, one for each, and only for those who stand with the players', () => {
  const s = game(), give = (unit) => R.order(s, s.orders, R.judge(s, deed(), { said: 'x', unit }));
  for (const u of ['du', 'asta', 'cilla', 'asta']) give(u);
  assert.deepEqual(s.orders.map((o) => o.unit), ['du', 'asta', 'cilla'], 'a new order takes the place of the old one');
  const group = R.things(s).find((t) => t.kind === 'volk' && t.side === 'wir');
  assert.throws(() => give(group.id), R.No);
  for (const u of ['bero', 'drueben', 'salz', 'zoll']) assert.throws(() => R.judge(s, deed(), { said: 'x', unit: u }), R.No, u);
  s.orders.length = 2; give(group.id);
  R.stake(s, 'du', 2); assert.equal(R.stake(s, 'asta', 2).stake, 1, 'nothing is staked twice');
});

test('whoever succeeds stands there afterwards, whoever fails is back', () => {
  for (const [n, at] of [[9, 'pfeiler'], [2, 'zollhaus']]) { const s = game(); R.roll(s, R.judge(s, deed(), { said: 'x', to: 'pfeiler' }), n); assert.equal(s.things.du.at, at); }
  const s = game(), v = R.judge(s, deed(), { said: 'x', unit: 'asta' });
  s.things.asta.gone = 'ist tot';
  const { deed: d } = R.roll(s, v, 9); assert.deepEqual([d.band, d.changes.length, there(s)], ['entfallen', 0, []]);
});

test('a rumour can be wrong, the way there can fail, and what is there is found in any case', () => {
  const s = game(), tales = M.places(s).filter(M.rumoured);
  assert.ok(tales.length >= 1);
  for (const t of tales.slice(0, 4)) {
    const v = R.judge(s, deed({ certain: true, gain: { text: 'Du bist da.', ops: [{ do: 'take', id: t.id, by: 'wir' }, { do: 'new', kind: 'mensch', name: 'Der Wirt', text: 'a', force: 'b', price: 'c' }] } }), { said: 'Sieh nach.', to: t.id });
    assert.equal(v.certain, false); assert.deepEqual(v.gain.ops.map((o) => o.do), ['take'], 'nobody can promise what is there');
    const { deed: d } = R.roll(s, v, 2);
    assert.ok(t.known); assert.equal(d.right, t.heard.right); assert.match(d.changes[0].says, t.heard.right ? /stimmt/ : /war falsch/);
    s.things.du.cracks = 0; s.things.dorn.cracks = 0;
  }
});

test('what the player does not know never helps, and in the way it has no name', () => {
  const s = game(), v = R.judge(s, deed({ helps: [{ id: 'schwester', by: 2 }], hurts: [{ id: 'schwester', by: 1, why: 'die Schwester' }], gain: { text: '', ops: [{ do: 'crack', id: 'schwester' }, { do: 'learn', id: 'schwester' }] } }), { said: 'x' });
  assert.equal(v.helps.length, 0); assert.equal(v.against[0].unseen, true); assert.equal(v.against[0].why, '');
  assert.deepEqual(v.gain.ops.map((o) => o.do), ['learn']);
  assert.doesNotMatch(sayOp(s, v.gain.ops[0], true), /Damm|Schwester/);
});

test('taking both, a step on and a step back cancel out', () => {
  const s = game(); s.things.regen.plan.at = 2;
  const v = R.judge(s, deed({ gain: { text: 'x', ops: [{ do: 'step', id: 'regen', by: -1 }] }, loss: { text: 'x', ops: [{ do: 'step', id: 'regen', by: 1 }, { do: 'crack', id: 'dorn' }] } }), { said: 'x' });
  const { deed: d } = R.settle(s, { ...v, band: 'knapp', roll: 3 }, 'both');
  assert.equal(s.things.regen.plan.at, 2); assert.ok(!d.changes.some((c) => c.op === 'step')); assert.ok(d.changes.some((c) => c.op === 'crack'));
});

test('a power that has not begun is not thrown back, and a broken rule is announced', () => {
  const s = game(), p = R.powers(s)[0], law = R.things(s).find((t) => t.binds);
  const back = deed({ breaks: [law.id], gain: { text: 'x', ops: [{ do: 'step', id: p.id, by: -1 }] } });
  assert.equal(R.judge(s, back, { said: 'x' }).gain.ops.length, 0);
  p.plan.at = 2;
  const v = R.judge(s, back, { said: 'x' });
  assert.equal(v.gain.ops.length, 1); assert.match(v.against.find((a) => a.breaks).why, /bekommt einen Riss/);
});

test('the telling can bring the leaf up to date, but not a rule and nothing hidden', () => {
  const s = game(), law = R.things(s).find((t) => t.binds), was = law.text, hidden = R.things(s).find((t) => !t.known);
  R.nextRound(s, { happened: 'x', scene: { text: 'y' }, now: [{ id: 'dorn', text: 'hat den Brief nicht mehr' }, { id: law.id, text: 'weg' }] }, {});
  assert.equal(s.things.dorn.text, 'hat den Brief nicht mehr'); assert.equal(law.text, was);
  R.nextRound(s, { happened: 'x', scene: { text: 'y' }, now: [{ id: hidden.id, text: 'weg' }] }, {});
  assert.notEqual(hidden.text, 'weg');
});

test('one deed in a chapter can shake everybody, not two', () => {
  const s = game(), shake = () => R.judge(s, deed({ way: `w${s.deeds.length}`, shakes: true, helps: [] }), { said: 'x' });
  const v = shake(); assert.equal(v.rule, 'shakes');
  R.roll(s, v, 9);
  assert.equal(shake().rule, undefined);
  s.chapter++;
  assert.equal(shake().rule, 'shakes');
});

test('every deed has something to lose', () => {
  const s = game(), v = R.judge(s, deed({ loss: { text: 'nichts', ops: [{ do: 'step', id: 'regen', by: -1 }] } }), { said: 'x' });
  assert.ok(v.loss.ops.some((o) => o.do === 'step' && o.by > 0));
});

test('each number of the die leads where the rulebook says', () => {
  const at = (n) => { const s = game(); return [s, R.roll(s, R.judge(s, deed(), { said: 'x' }), n)]; };
  const bands = [1, 2, 3, 4, 5, 8, 9, 10].map((n) => { const [, r] = at(n); return (r.deed ?? r.open).band; });
  assert.deepEqual(bands, ['eins', 'misslungen', 'knapp', 'knapp', 'gelungen', 'gelungen', 'glanz', 'glanz']);
  const [hard, { deed: lost }] = at(2); assert.equal(lost.take, 'loss'); assert.deepEqual(there(hard), []); assert.equal(hard.things.dorn.cracks, 1);
  const [won] = at(5); assert.deepEqual(there(won), [1]); assert.equal(won.things.asta.notches, 1); assert.equal(won.things.dorn.cracks, 0);
  const [bright] = at(10); assert.equal(bright.things.asta.notches, 0);
  const [bad] = at(1); assert.deepEqual(there(bad), []); assert.equal(bad.things.dorn.cracks, 1); assert.equal(Math.max(bad.things.regen.plan.at, bad.things.drueben.plan.at), 1);
  const [s, { open }] = at(3); assert.equal(s.deeds.length, 0); R.settle(s, open, 'both'); assert.deepEqual(there(s), [1]); assert.equal(s.things.dorn.cracks, 1);
  const [t, { open: let_go }] = at(4); R.settle(t, let_go, 'none'); assert.deepEqual([there(t), t.things.dorn.cracks], [[], 0]);
});

test('several signs can be reached in a round and in any order', () => {
  const s = game(), go = (sign) => R.roll(s, R.judge(s, deed({ helps: [], way: `w${s.deeds.length}`, gain: { text: 'x', ops: [{ do: 'aim', sign, by: 1 }] } }), { said: 'x' }), 9).deed.changes.filter((c) => c.op === 'aim');
  go(2); go(1); assert.deepEqual(there(s), [1, 2]);
  go(5); assert.deepEqual(there(s), [1, 2, 5]);
  assert.equal(go(1).length, 0, 'what is there is not reached again');
  assert.equal(go(3).length, 0, 'what the program counts is not in the hands of the LLM');
  const at = { round: 1, chapter: 1, said: '' };
  assert.match(applyOps(s, readOps(s, [{ do: 'take', id: 'grube', by: 'wir' }]), at).at(-1).says, /^Ein Zeichen: Die Salzgrube gehört euch/);
  assert.equal(applyOps(s, readOps(s, [{ do: 'take', id: 'grube', by: 'drueben' }]), at).at(-1).bad, true); assert.deepEqual(there(s), [1, 2, 5], 'what was true can be lost again'); assert.equal(R.chapterOf(s), '');
  applyOps(s, readOps(s, [{ do: 'take', id: 'grube', by: 'wir' }]), at); R.learn(s, [R.things(s).find((t) => t.truth).id], { said: 'x' });
  assert.deepEqual([there(s), R.chapterOf(s), R.holding(s), R.lastHold(s)], [[1, 2, 3, 4, 5], '', true, 3], 'a chapter is not won in one round');
  s.round = 3; assert.deepEqual([R.chapterOf(s), R.holding(s)], ['won', false]);
  s.began = 3; assert.deepEqual([R.chapterOf(s), R.lastHold(s)], ['', 5], 'the next chapter has its own beginning');
});

test('signs are checked: five of them, none that is true already, and what is hidden is written out before the first order', () => {
  const s = game(), truth = R.things(s).find((t) => t.truth);
  assert.equal(truth.known, false); assert.match(truth.text, /Meißel liegt unter/);
  assert.ok(R.readSigns(structuredClone(s), { signs: marks.signs.slice(1) }).some((p) => /genau 5/.test(p)));
  assert.ok(R.readSigns(structuredClone(s), { signs: marks.signs.map((g, i) => (i ? g : { text: 'Das Zollhaus gehört euch.', when: { do: 'hold', id: 'zollhaus' } })) }).some((p) => /schon wahr/.test(p)));
  const odd = structuredClone(s);
  assert.ok(R.readSigns(odd, { signs: marks.signs.map((g, i) => (i ? g : { text: 'Der Brunnen ist voll.', when: { do: 'hold', id: 'treppe' } })) }).some((p) => /sagt etwas anderes/.test(p)), 'what is counted is what the sentence says');
  assert.equal(R.signsOf(odd)[0].when, undefined);
  assert.equal(R.loose(s), true); R.readSigns(s, marks); assert.equal(R.things(s).filter((t) => t.truth).length, 1, 'an earlier draft leaves nothing behind');
  R.roll(s, R.judge(s, deed(), { said: 'x' }), 2); assert.equal(R.loose(s), false);
  applyOps(s, [{ do: 'end', id: R.things(s).find((t) => t.truth).id }], { round: 1 });
  assert.deepEqual([R.signsOf(s)[3].lost, R.loose(s)], [true, true], 'what became impossible is replaced');
  R.readSigns(s, { signs: marks.signs.map((g) => ({ text: `Neu: ${g.text}` })) });
  assert.deepEqual(R.signsOf(s).map((g) => /^Neu/.test(g.text)), [false, false, false, true, false]);
});

test('a power is thrown back only by an order against it, and further if it succeeds brilliantly', () => {
  for (const [n, left] of [[7, 2], [10, 1]]) {
    const s = game(); s.things.regen.plan.at = 3; s.things.drueben.plan.at = 5;
    R.roll(s, R.judge(s, deed({ helps: [], gain: { text: 'x', ops: [{ do: 'step', id: 'regen', by: -1 }] } }), { said: 'x' }), n);
    assert.deepEqual([s.things.regen.plan.at, s.things.drueben.plan.at], [left, 5]);
  }
});

test('players can wound and not kill each other, and whoever is attacked makes it harder', () => {
  const s = game(1, ['du', 'cilla']), hit = (op = {}) => R.judge(s, deed({ helps: [], way: `w${s.deeds.length}`, gain: { text: 'Cilla ist tot.', ops: [{ do: 'end', id: 'cilla', ...op }] } }), { said: 'x', who: 'du' });
  const v = hit(); assert.equal(R.victim(s, v), 'cilla'); assert.deepEqual(v.gain.ops, [{ do: 'crack', id: 'cilla' }]); assert.doesNotMatch(v.gain.text, /tot/);
  assert.equal(R.parry(v, { by: 7, why: 'Sie duckt sich.' }).need, hit().need + 2);
  assert.deepEqual([R.roll(s, v, v.need - 1).deed.take, s.things.cilla.cracks], ['none', 0], 'a near miss is a miss');
  R.roll(s, R.parry(hit(), {}), 9); assert.equal(s.things.cilla.cracks, 1);
  assert.throws(() => hit(), /schon verwundet/);
  const late = { ...v, band: 'gelungen', roll: 9 }; R.settle(s, late, 'gain'); assert.ok(!s.things.cilla.gone, 'also when the order is older than the wound');
});

test('what was changed in secret looks to the others as before and stands in their way when they need it', () => {
  const s = game(1, ['du', 'cilla']), at = { round: 1, chapter: 1, said: '' };
  s.things.seil = { ...s.things.zoll, id: 'seil', kind: 'ding', name: 'Das Seil', text: 'Es hält zehn Leute.', binds: undefined, at: 'pfeiler' };
  applyOps(s, readOps(s, [{ do: 'change', id: 'seil', text: 'Es ist angeschnitten.' }]), at, 'cilla', true);
  assert.deepEqual(['du', 'cilla'].map((who) => seenBy(s.things.seil, who).text), ['Es hält zehn Leute.', 'Es ist angeschnitten.']);
  const v = R.judge(s, deed({ helps: [{ id: 'seil', by: 2 }], hurts: [] }), { said: 'x' });
  assert.deepEqual([v.sum, v.against[0].unseen], [0, true]);
  const { deed: d } = R.roll(s, v, 9); assert.ok(d.changes.some((c) => c.op === 'learn' && /angeschnitten/.test(c.says))); assert.equal(s.things.seil.veil, undefined);
  applyOps(s, readOps(s, [{ do: 'crack', id: 'asta' }]), at, 'cilla', true); assert.equal(s.things.asta.veil, undefined, 'a wound is seen');
});

test('a power that changes sides stops, and so does what others of it had decided', () => {
  const set = () => { const s = game(), guard = R.things(s).find((t) => t.name === 'Die Dammwache'); s.things.drueben.plan.at = 2; return [s, guard]; };
  const turn = (s, id, side = 'wir') => applyOps(s, readOps(s, [{ do: 'turn', id, side }]), { round: 1 });
  let [s, guard] = set();
  plotted(s, { drueben: R.readPlot(plotted(s), 'drueben', { do: 'take', to: 'steg', who: guard.id, text: 'Sie kommen.' }) });
  const [told] = turn(s, 'drueben');
  assert.match(told.says, /Dazu gehört: .*Der Damm/); assert.deepEqual(R.powers(s).map((p) => p.id), ['regen']);
  assert.deepEqual([s.things.damm.side, s.things.ufer.side, guard.side, banner(s.things.drueben)], ['wir', 'wir', 'wir', 'wir']);
  assert.ok(R.canSend(s, s.things.drueben, 'du')); assert.deepEqual(R.powersMove(s).map((m) => m.id), ['regen']); assert.equal(banner(s.things.steg), '');
  turn(s, 'drueben', 'sie'); assert.equal(R.powers(s).find((p) => p.id === 'drueben').plan.at, 2, 'whoever turns back goes on');
  // Only a group of it has left.
  for (const [who, text] of [['', 'Die Dammwache zieht zum Steg.'], ['guard', 'Vier Stangen am Steg.']]) {
    [s, guard] = set(); const at = guard.at;
    plotted(s); s.plot.moves.drueben = R.readPlot(s, 'drueben', { do: 'take', to: 'steg', who: who && guard.id, text });
    turn(s, guard.id); const m = R.powersMove(s).find((x) => x.id === 'drueben');
    assert.deepEqual([m.do, m.text, guard.at, guard.cracks], ['wait', '', at, 0]);
  }
  [s, guard] = set(); plotted(s); s.plot.moves.drueben = R.readPlot(s, 'drueben', { who: guard.id, text: 'x' });
  turn(s, guard.id); assert.deepEqual(R.powersMove(s).filter((m) => m.id === 'drueben').map((m) => [m.do, m.who]), [['step', 'drueben']]);
  [s] = set(); applyOps(s, readOps(s, [{ do: 'end', id: 'drueben' }]), { round: 1 }); assert.equal(banner(s.things.damm), '', 'what a broken power held belongs to nobody');
});

test('a power at the beginning of its plan is not thrown back in the report either', () => {
  const s = game(); s.things.regen.plan.at = 1;
  assert.equal(applyOps(s, [{ do: 'step', id: 'regen', by: -1 }, { do: 'step', id: 'regen', by: -1 }], { round: 1 }).length, 1);
});

test('the second notch makes the price due, and whoever does not pay breaks something', () => {
  const s = game();
  for (const n of [5, 5]) R.roll(s, R.judge(s, deed({ way: `w${n}${s.deeds.length}` }), { said: 'x' }), n);
  assert.equal(R.dueOf(s).notches, 2);
  assert.equal(R.judge(s, deed(), { said: 'x' }).helps.length, 0);
  R.nextRound(s, { happened: 'h', scene: { text: 's' }, demand: { text: '„Hör auf mich“', cost: [{ do: 'aim', sign: 2, by: 1 }] } }, { moved: null });
  assert.ok(s.demand.cost.some((o) => (o.do === 'step' && o.by > 0) || o.by < 0), 'a price that helps is none');
  const id = s.demand.id; R.answerDemand(s, false, 'nein');
  assert.equal(s.things[id].cracks, 1); assert.equal(s.things[id].notches, 0);
});

test('another price of the same weight counts, and so does a deed that settles it', () => {
  const asked = () => { const s = game(3); s.things.salz.notches = 2; s.demand = R.readDemand(s, { text: 'Gib mir Dorn.', cost: [{ do: 'end', id: 'dorn' }] }); return s; };
  let s = asked();
  R.answerDemand(s, true, 'Nimm mein Haus.', [{ do: 'crack', id: 'asta' }]);
  assert.deepEqual([s.things.dorn.gone, s.things.asta.cracks, s.things.salz.cracks, s.things.salz.notches], [undefined, 1, 0, 0]);
  s = asked();
  for (const nothing of [[{ do: 'aim', sign: 2, by: 1 }], []]) assert.equal(R.answerDemand(s, true, 'Nimm mein Lächeln.', nothing), null);
  assert.ok(s.demand && !s.things.dorn.gone && s.things.salz.notches === 2, 'an offer that costs nothing is not taken, and the old price is not taken either');
  R.answerDemand(s, true, 'Ich schwöre es.', [{ do: 'new', kind: 'gesetz', name: 'Der Schwur', text: 'Runa singt nie wieder.', force: 'f', price: 'p', side: 'wir' }]);
  assert.ok(s.things.schwur.binds && !s.things.dorn.gone && !s.demand, 'an oath that binds is a price');
  s = asked();
  s = asked();
  const v = R.judge(s, deed({ settles: true, helps: [] }), { said: 'Ich handle.' });
  R.settle(s, { ...v, roll: 8, band: 'gelungen' }, 'gain');
  assert.deepEqual([s.demand, s.things.salz.notches, s.things.salz.cracks], [null, 0, 0]);
  s = asked();
  R.settle(s, { ...R.judge(s, deed({ settles: true, helps: [] }), { said: 'Ich handle.' }), roll: 2, band: 'misslungen' }, 'loss');
  assert.ok(s.demand, 'a deal that failed pays nothing');
});

test('the third deed of a kind becomes a rule, and acting against it is hard and breaks it', () => {
  const s = game(), go = () => R.roll(s, R.judge(s, deed({ helps: [] }), { said: 'ich flicke' }), 9).deed;
  assert.equal(go().rule, undefined); assert.equal(go().rule, undefined); assert.equal(go().rule, 'habit');
  const { born } = R.nextRound(s, { happened: 'h', scene: { text: 's' }, rule: { name: 'Das Seil', text: 'Niemand geht allein.', force: 'f', price: 'p' } }, { moved: null, rule: { way: 'flicken', why: 'dreimal', words: ['a'] } });
  assert.equal(s.things[born[0]].binds, true);
  const v = R.judge(s, deed({ breaks: [born[0]] }), { said: 'allein' });
  assert.equal(v.against[0].by, 2); assert.equal(v.rule, undefined, 'the count begins again');
  R.roll(s, v, 9); assert.equal(s.things[born[0]].cracks, 1);
  R.roll(s, R.judge(s, deed({ breaks: [born[0]] }), { said: 'allein' }), 9); assert.ok(s.things[born[0]].gone);
});

test('inventing costs a notch, happens once a round and makes nobody win', () => {
  const s = game(), t = R.claim(s, { kind: 'ort', name: 'Der Gang', text: 'Er führt hinüber.', force: 'f', price: 'p', plan: { text: 'Sieg' } }, { said: 'unter der Brücke' });
  assert.equal(t.notches, 1); assert.equal(t.plan, undefined);
  assert.throws(() => R.claim(s, { name: 'b', text: 'b', force: 'b', price: 'b' }, { said: 'y' }), R.No);
});

test('a power goes its way over the map, and its last step ends the chapter', () => {
  const s = game();
  let n = 0;
  while (!R.chapterOf(s)) { assert.ok(n++ < 60); s.round++; R.plot(s); R.powersMove(s); }
  assert.equal(R.chapterOf(s), 'lost');
  const before = Object.keys(s.things).length;
  R.nextChapter(s, { ops: [], plans: [{ id: 'dorn', plan: 'Dorn herrscht.' }], scene: { text: 's' } }, { aim: 'neu', said: 'ein Jahr' });
  assert.equal(R.chapterOf(s), ''); assert.equal(s.things.dorn.plan.at, 0); assert.equal(Object.keys(s.things).length, before);
  assert.ok(s.things.dorn.plan.way.every((id) => M.places(s).some((p) => p.id === id)));
});

test('an open station is taken without a roll, and whoever stands on it makes it harder', () => {
  const s = only(game(), 'drueben'), [m] = R.powersMove(s);
  assert.deepEqual([m.do, m.to, m.won, m.roll, s.things.drueben.plan.at, banner(s.things.steg)], ['step', 'steg', true, undefined, 1, 'drueben']);
  assert.equal(R.guard(s, 'markt'), 0); assert.equal(R.guard(s, 'pfeiler'), 8, 'Asta and the salt breakers'); assert.equal(R.guard(s, 'zollhaus'), 8);
  s.things.bero.side = 'wir'; s.things.bero.at = 'zollhaus'; assert.equal(R.guard(s, 'zollhaus'), 9, 'never more than a 9');
});

test('a power that cannot take a place stays, and one that can hurts somebody there', () => {
  const set = () => { const s = only(game(), 'regen'); s.things.regen.plan.way = ['wolken', 'zollhaus']; return s; };
  let s = luck(set(), (c) => !R.powersMove(c).find((m) => m.id === 'regen').won);
  R.powersMove(s); assert.deepEqual([s.things.regen.plan.at, s.things.zollhaus.side, s.things.regen.at], [0, 'wir', 'wolken']);
  s = luck(set(), (c) => R.powersMove(c).find((m) => m.id === 'regen').won);
  R.powersMove(s); assert.deepEqual([s.things.regen.plan.at, banner(s.things.zollhaus)], [1, 'regen']);
  assert.equal(['du', 'cilla'].reduce((n, id) => n + s.things[id].cracks, 0), 1);
});

test('every power works on its plan in every round', () => {
  const s = plotted(game()); s.things.zollhaus.side = 'offen';
  assert.deepEqual(R.powersMove(s).map((m) => m.do), ['step', 'step']);
});

test('several powers never hit the same person twice in a round', () => {
  for (let seed = 0; seed < 40; seed++) {
    const s = plotted(game(seed)); for (const p of ['drueben', 'regen']) s.plot.moves[p] = { who: p, do: 'strike', to: s.things.du.at, whom: 'du', text: 'x' };
    const all = R.powersMove(s); assert.ok(all.flatMap((m) => m.changes).filter((c) => c.id === 'du').length <= 1); assert.ok(!s.things.du.gone);
  }
});

test('what a power wants is checked: only what it can reach, and otherwise the step that is due', () => {
  const s = plotted(game());
  assert.equal(R.readPlot(s, 'drueben', { do: 'take', to: 'treppe', text: 'x' }).do, 'step');
  assert.equal(R.readPlot(s, 'drueben', { do: 'take', to: 'steg' }).do, 'take');
  assert.equal(R.readPlot(s, 'drueben', { do: 'strike', to: 'dorn', text: 'Sie treffen Dorn.' }).text, '', 'Dorn stands with nobody');
  assert.equal(R.readPlot(s, 'drueben', { do: 'take', to: 'steg', who: 'asta' }).who, 'drueben');
  assert.equal(R.readPlot(s, 'regen', { do: 'wait' }).do, 'step');
});

test('the places of the players bring what is scarce, and land that is broken twice is waste', () => {
  const s = game();
  assert.equal(R.income(s), 1);
  R.nextRound(s, { happened: 'x', scene: { text: 'y' } }); assert.equal(s.store.n, 4);
  applyOps(s, readOps(s, [{ do: 'end', id: 'zollhaus' }]), { round: 1 });
  assert.deepEqual([s.things.zollhaus.gone, s.things.zollhaus.waste, banner(s.things.zollhaus), R.income(s)], [undefined, true, '', 0]);
  assert.equal(readOps(s, [{ do: 'take', id: 'zollhaus', by: 'wir' }]).length, 0);
  applyOps(s, readOps(s, [{ do: 'heal', id: 'zollhaus' }]), { round: 1 }); assert.equal(s.things.zollhaus.waste, undefined);
});

test('a map has land for everybody, and a chart with nothing on it is refused in words', () => {
  const { world } = R.readWorld(raw);
  assert.deepEqual(M.readChart(structuredClone(world), land), []);
  assert.ok(M.readChart(structuredClone(world), {}).length >= 4);
  const s = game(), points = M.places(s);
  for (const p of points) for (const q of points) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > M.NEAREST * .9, `${p.id} ${q.id}`);
  for (const t of R.things(s)) if (['mensch', 'volk', 'macht'].includes(t.kind)) assert.ok(s.things[t.at], t.id);
  for (const p of points.filter((x) => x.known)) assert.ok(M.wayTo(s, 'zollhaus', p.id), p.id);
});

test('a place of a power without a plan goes to the one whose way leads there', () => {
  const { world } = R.readWorld({ ...raw, things: [...raw.things, { id: 'rat', kind: 'macht', name: 'Der Rat', text: 'a', force: 'b', price: 'c', side: 'offen' }] });
  M.readChart(world, { ...land, places: land.places.map((p) => (['steg', 'treppe'].includes(p.id) ? { ...p, of: 'rat' } : p)) });
  assert.deepEqual([banner(world.things.steg), banner(world.things.treppe)], ['drueben', '']);
});

test('whoever is dead plays on as somebody else', () => {
  const s = game();
  applyOps(s, readOps(s, [{ do: 'end', id: 'du' }]), { round: 1 });
  assert.deepEqual(R.dead(s), ['du']); assert.ok(!R.heirs(s).some((t) => t.id === 'du'));
  R.takeOver(s, 'du', 'cilla'); assert.equal(R.actor(s), 'cilla');
});

test('the prompts hold the rulebook and have no empty places', () => {
  for (const t of KIT.tasks) assert.doesNotMatch(promptOf(t, KIT), /\{\{|undefined/);
  assert.match(promptOf('hear', KIT), /Bei zwei Kerben/);
});

test('every world has a style of its own that can be read and moves on', () => {
  const light = ([r, g, b]) => .3 * r + .59 * g + .11 * b, apart = (st) => Math.abs(light(st.paper) - light(st.graphite)) > .35;
  const moss = styleFor({ medium: 'wash', paper: [.9, .95, .88], graphite: [.05, .15, .1], tint: [.4, .6, .3], wash: 7 }, 'x');
  assert.deepEqual([moss.medium, moss.paper, moss.tint, moss.wash, moss.negative], ['wash', [.9, .95, .88], [.4, .6, .3], 1, 0]);
  assert.equal(styleFor({ medium: 'charcoal', paper: [.08, .08, .1], graphite: [.9, .9, .85] }).negative, 1, 'chalk on dark paper');
  for (const wish of [null, 'x', { medium: 'oil' }, { paper: [.5, .5, .5] }, { medium: 'glow', paper: [1, 1, 1] }, { medium: 'pen', graphite: [1, 1, 1] }]) assert.ok(apart(styleFor(wish, 'Welt')), JSON.stringify(wish));
  assert.ok(new Set(['Rippengrat', 'Silber und Schnee', 'Das Ankermeer', 'Griesgasse 14', 'Kuppel Tharsis Drei'].map((t) => styleFor(null, t).medium)).size > 2);
  const loose = 'Hier: {"tint":[.4, -.5,0.6],"wash":.9,"about":"Es kostet 3.50, sagt er."}';
  assert.deepEqual(parseAnswer(loose), { tint: [.4, -.5, .6], wash: .9, about: 'Es kostet 3.50, sagt er.' }, 'a number without its zero does not cost the answer');
  const once = moveStyle(moss, { medium: 'charcoal', tint: [1, 0, 0] }, 0, 2);
  assert.deepEqual([once.style.medium, once.wanted, once.style.tint[0]], ['wash', 1, .64]);
  assert.equal(moveStyle(once.style, { medium: 'charcoal' }, once.wanted, 2).style.medium, 'charcoal');
});

test('a game over HTTP: ask, invent, order, object, stake, carry out, be told', async () => {
  let v = await newGame();
  assert.equal(v.phase, 'scene'); assert.ok(!JSON.stringify(v).includes('baut den Damm')); assert.ok(!JSON.stringify(v).includes('Es war das Wasser'));
  assert.ok(!JSON.stringify(v.board.rumours).includes('Fund'), 'what is there stays with the server');
  let a = await order(v, 'Bero, was macht deine Schwester?');
  assert.equal(a.done.kind, 'talk'); assert.ok(a.view.things.some((t) => t.id === 'schwester'));
  a = await order(v, 'Unter dem Zollhaus gibt es einen Gang');
  assert.equal(a.done.kind, 'claim'); assert.ok(a.view.claimed); assert.ok(a.view.board.places.some((p) => p.name === 'Der Gang'), 'it lies on the map');
  assert.match((await order(v, 'Es gibt noch einen Gang')).error, /schon etwas erfunden/);
  a = await order(v, 'ich flicke den Pfeiler', { unit: 'du', to: 'pfeiler' });
  assert.deepEqual([a.view.orders[0].need, a.view.orders[0].to], [5, 'pfeiler']);
  a = await order(v, 'das ist doch leichter', { about: 'du' });
  assert.deepEqual([a.view.orders.length, a.view.orders[0].need, a.view.round], [1, 4, 1]);
  assert.doesNotMatch(a.view.orders[0].said, /leichter/, 'an objection is not a word spoken in the story');
  assert.match((await order(v, 'geh', { unit: 'bero' })).refused, /keinen Befehl/);
  assert.equal((await send('stake', { game: v.id, unit: 'du', n: 1 })).view.orders[0].need, 3);
  await order(v, 'halte Wache', { unit: 'asta', to: 'pfeiler' });
  assert.equal((await send('drop', { game: v.id, unit: 'asta' })).view.orders.length, 1);
  const r = await run(v, [5]);
  assert.equal(r.steps[0].deed.band, 'gelungen'); assert.equal(r.view.phase, 'tell'); assert.deepEqual(r.view.board.aim.signs.map((g) => g.done), [true, false, false, false, false]); assert.equal(r.view.board.store.n, 2);
  assert.ok(r.steps.slice(1).every((x) => x.move)); assert.ok(r.view.moved.length >= 1);
  assert.ok((await run(v)).refused);
  const lines = (await (await post('tell', { game: v.id })).text()).trim().split('\n').map(JSON.parse), t = lines.at(-1), whose = lines.filter((x) => x.part?.news).at(-1).part.news.map((n) => n.of);
  assert.deepEqual(whose, [r.steps[0].deed.unit, ...r.view.moved.map((m) => m.id)], 'each report says whose it is, because not every page has shown all of them');
  assert.equal(t.view.round, 2); assert.equal(t.view.phase, 'scene'); assert.match(t.view.told[0].happened, /Pfeiler hält/); assert.equal(t.view.board.store.n, 3);
  assert.equal(t.view.told[0].news[0].at, 'pfeiler');
  assert.equal((await get('start')).games[0].id, v.id);
});

test('what was pointed at for a talk does not decide where an order goes', async () => {
  const v = await newGame(), at = (id) => v.board.units.find((u) => u.id === id).at;
  assert.notEqual(at('bero'), 'steg');
  let a = await order(v, 'Geh zum Ort „Der Steg“ und halte ihn.', { unit: 'asta', to: 'bero' });
  assert.deepEqual([a.done.unit, a.view.orders[0].to], ['asta', 'steg']);
  a = await order(v, 'Halte ihn fest.', { unit: 'cilla', to: 'bero' }); assert.equal(a.view.orders[1].to, at('bero'), 'without a place in the words it is where he stands');
  a = await order(v, 'Asta soll ruhen.', { unit: 'du', to: 'bero' }); assert.deepEqual([a.done.unit, a.view.orders.length], ['asta', 2]); assert.match(a.done.says, /ersetzt den Befehl/);
});

test('an offer that is no price leaves the demand open and says so', async () => {
  const v = await newGame(), file = join(folder, 'realm', `${v.id}.json`), f = JSON.parse(readFileSync(file, 'utf8'));
  f.state.things.zoll.notches = 2; f.state.demand = R.readDemand(f.state, { text: 'Gib mir Dorn.', cost: [{ do: 'end', id: 'dorn' }] }); writeFileSync(file, JSON.stringify(f));
  let a = await order(v, 'Du bekommst stattdessen nichts.');
  assert.equal(a.done.kind, 'no'); assert.match(a.done.says, /Verlangt ist: Dorn ist tot/); assert.ok(a.view.demand); assert.ok(!a.view.things.find((t) => t.id === 'dorn').gone);
  a = await order(v, 'Du bekommst stattdessen Salz.');
  assert.equal(a.done.kind, 'pay'); assert.equal(a.view.board.store.n, 2); assert.ok(!a.view.demand && !a.view.things.find((t) => t.id === 'dorn').gone);
});

test('before the roll it is said which sign an order brings, also one that the program counts', async () => {
  const v = await newGame(), aims = (x) => x.gain.says.filter((r) => r.op === 'aim').map((r) => r.says);
  await order(v, 'ich flicke den Pfeiler', { unit: 'du', to: 'pfeiler' });
  const { orders } = (await order(v, 'wir besetzen sie', { unit: 'cilla', to: 'grube' })).view;
  assert.deepEqual(aims(orders[0]), ['Ein Zeichen: Der dritte Pfeiler steht fest.']);
  assert.match(aims(orders[1])[0], /nur, wenn es nicht schon vorher gelingt/); assert.equal(aims(orders[1])[1], 'Ein Zeichen: Die Salzgrube gehört euch.');
  const r = await run(v, [6, 6]);
  assert.deepEqual(r.view.board.aim.signs.map((g) => g.done), [true, false, true, false, false]);
});

test('the signs can be changed until the first order, and nobody learns from them what is hidden', async () => {
  let v = await newGame();
  assert.equal(v.board.aim.signs.length, 5); assert.equal(v.board.aim.loose, true); assert.doesNotMatch(JSON.stringify(v), /Meißel/);
  v = (await send('signs', { game: v.id, words: 'Alle haben genug zu essen.' })).view; assert.equal(v.board.aim.signs[1].text, 'Alle haben genug zu essen.');
  const a = await order(v, 'Bero, woher kommt der Riss?'); assert.equal(a.view.board.aim.signs[3].done, true); assert.match(JSON.stringify(a.done.learned), /Meißel liegt unter seinem Bett/);
  assert.match((await send('signs', { game: v.id, words: 'Leichter.' })).refused, /stehen fest, sobald/);
  v = (await send('aim', { game: v.id, aim: 'Ich will die andere Seite.' })).view; assert.deepEqual([v.board.aim.text, v.board.aim.at], ['Ich will die andere Seite.', 0]);
});

test('a telling in paragraphs is kept, and one without words is asked for again', async () => {
  const v = await newGame(); await order(v, 'ich flicke den Pfeiler'); await run(v, [6]);
  let say = {};
  const table = createTable({ ...fake(), async* stream(task, input) { let t = ''; for await (const p of fake().stream(task, input)) t += p; yield JSON.stringify({ ...JSON.parse(t), ...say }); } });
  const tell = async () => { let l; for await (const x of table.tell({ game: v.id })) l = JSON.parse(x); return l; };
  for (say of [{ happened: [] }, { happened: { text: 'x' } }, { world: [] }]) assert.match((await tell()).error, /nicht zu Ende erzählt/);
  say = { happened: ['Erst das eine.', 'Dann das andere.'], world: ['Sie kommen.', 'Es regnet.'], news: ['Nur einer'] };
  const { told } = (await tell()).view;
  assert.deepEqual([told[0].happened, told[0].world], ['Erst das eine. Dann das andere.', 'Sie kommen. Es regnet.']);
  assert.notEqual(told[0].news[0].text, 'Nur einer', 'reports that cannot be told apart are not put beside the wrong deed');
});

test('a game with a map and earlier rules goes on as a copy without a new map', async () => {
  const v = await newGame(), file = join(folder, 'realm', `${v.id}.json`), f = JSON.parse(readFileSync(file, 'utf8'));
  Object.assign(f.state, { rules: 2, aim: { text: f.state.aim.text, at: 2 }, plot: { round: 1, step: 'regen', moves: {} } }); f.state.things.drueben.side = 'wir'; const text = JSON.stringify(f); writeFileSync(file, text);
  const g = (await get('start')).games.find((x) => x.id === v.id); assert.deepEqual([g.older, g.flat], [true, undefined]);
  const { view } = await send('carry', { id: v.id });
  assert.notEqual(view.id, v.id); assert.equal(readFileSync(file, 'utf8'), text);
  assert.deepEqual(view.board.places.map((p) => [p.id, p.x]), v.board.places.map((p) => [p.id, p.x])); assert.equal(view.board.places.find((p) => p.id === 'damm').owner, 'wir'); assert.deepEqual(view.board.powers.map((p) => p.id), ['regen']);
  assert.deepEqual(view.board.aim.signs.map((g) => g.done), [true, true, false, false, false], 'the steps it had are signs now');
  await order(view, 'ich flicke den Pfeiler'); assert.equal((await run(view, [9])).view.phase, 'tell');
});

test('a near miss stops the round until somebody has chosen, also after the page was loaded again', async () => {
  const v = await newGame();
  await order(v, 'ich flicke den Pfeiler', { unit: 'du', to: 'pfeiler' }); await order(v, 'ich flicke den Pfeiler', { unit: 'cilla', to: 'pfeiler' });
  const r = await run(v, [3, 9]);
  assert.deepEqual([r.view.phase, r.steps.length, r.view.open.unit], ['run', 1, 'du']);
  assert.equal((await get(`view?game=${v.id}`)).view.open.roll, 3);
  dice.splice(0, 9, 9);
  const c = await send('choose', { game: v.id, take: true });
  assert.deepEqual(c.steps.filter((x) => x.deed).map((x) => x.deed.band), ['knapp', 'glanz']); assert.equal(c.view.phase, 'tell');
});

test('a price that nobody pays is a step of the round that can be read', async () => {
  let v = await newGame();
  for (let i = 0; !v.demand; i++) { assert.ok(i < 8); await order(v, `ich gehe hinunter ${i}`); await run(v, [6]); v = (await last('tell', { game: v.id })).view; }
  const { id } = v.demand, r = await run(v), miss = r.steps.find((x) => x.missed);
  assert.equal(miss.missed[0].id, id); assert.ok(r.view.things.find((t) => t.id === id).cracks || r.view.things.find((t) => t.id === id).gone);
});

test('who speaks in a scene has come to its place, and the own people stay where they are', () => {
  const s = game(); s.things.dorn.at = 'zoll'; s.things.asta.at = 'zoll';
  R.open(s, { scene: { text: 'Dorn steht am Pfeiler.', at: 'markt', comes: ['dorn', 'asta', 'niemand'], where: 'inside' } });
  assert.equal(s.things.dorn.at, 'markt'); assert.equal(s.things.asta.at, 'zoll');
});

test('somebody goes to look at a rumour, and the map shows what is there', async () => {
  const v = await newGame(), [tale] = v.board.rumours;
  const a = await order(v, 'Geh hin und sieh nach.', { unit: 'cilla', to: tale.id });
  assert.ok(a.view.orders[0].explores);
  const r = await run(v, [2]), found = r.view.board.places.find((p) => p.id === tale.id);
  assert.match(found.name, /^Fund/); assert.equal(r.steps[0].deed.found, tale.id);
  assert.ok(!r.view.board.rumours.some((x) => x.id === tale.id));
});

test('the page can read the rulebook, and what both versions share comes from one place', async () => {
  const { text } = await get('rules');
  assert.match(text, /^## /m);
  for (const f of ['', 'game.html', 'js/game.js', 'css/map.css', 'js/net.js', 'css/base.css', 'css/realm.css', 'drawing/pencil.js']) assert.equal((await fetch(server.url + f)).status, 200, f);
  assert.equal((await fetch(`${server.url}js/play.js`)).status, 404);
});

test('two pages that ask for the same telling both get it, and it is told once', async () => {
  const v = await newGame();
  await order(v, 'Ich flicke den Pfeiler.');
  assert.equal((await run(v, [9])).view.phase, 'tell');
  const [one, two] = await Promise.all([last('tell', { game: v.id }), last('tell', { game: v.id })]);
  assert.deepEqual([one.error, two.error, one.view.round, two.view.round], [undefined, undefined, 2, 2]);
  assert.ok(one.view.told.at(-1).happened);
});

test('a game from before the map goes on as a copy, and its file stays as it was', async () => {
  const { world } = R.readWorld(raw), clean = (t) => { const x = structuredClone(t); delete x.at; return x; }, things = Object.fromEntries(Object.values(world.things).map((t) => [t.id, clean(t)]));
  things.haus = { ...things.zoll, id: 'haus', kind: 'ort', name: 'Das alte Haus', binds: undefined };
  things.asta.cracks = 1; things.drueben.plan.at = 3;
  const deeds = [{ round: 1, chapter: 1, who: 'du', said: 'Ich warte.', understood: 'Du wartest.', way: 'warten', band: 'gelungen', take: 'gain', changes: [], text: 'x' }];
  const state = { rules: 1, title: world.title, about: world.about, stakes: '', tone: '', signs: world.signs, chapter: 1, round: 2, phase: 'verdict', weighed: { unit: 'du' }, things, players: ['du'], aim: { text: 'Bleiben.', at: 2 }, scene: { text: 'Es regnet.', title: '', near: [], where: 'inside' }, deeds, told: [], claimed: [], aside: {}, chapters: [], rng: seedRng(5), look: { style: styleFor(null, 'x'), start: styleFor(null, 'x'), wanted: 0, signs: [] }, secrets: {}, talk: [], deep: true };
  const file = join(folder, 'realm', 'alt.json'), text = JSON.stringify({ id: 'alt', made: '', words: 'x', world: { ...world, things }, look: {}, drawn: [], state });
  mkdirSync(join(folder, 'realm'), { recursive: true }); writeFileSync(file, text);
  assert.equal((await get('start')).games.find((g) => g.id === 'alt').flat, true);
  assert.ok((await fetch(`${server.url}api/view?game=alt`).then((r) => r.json())).refused);
  const { view } = await send('carry', { id: 'alt' });
  assert.notEqual(view.id, 'alt'); assert.deepEqual([view.phase, view.round, view.board.aim.at], ['scene', 2, 2]);
  assert.equal(view.board.powers.find((p) => p.id === 'drueben').at, 3); assert.equal(view.things.find((t) => t.id === 'asta').cracks, 1);
  assert.ok(view.board.places.some((p) => p.id === 'haus'), 'the places it had are on the map');
  assert.equal(readFileSync(file, 'utf8'), text);
  const { games } = await get('start'); assert.ok(!games.some((g) => g.id === 'alt')); assert.ok(games.some((g) => g.id === view.id && !g.flat));
  await order(view, 'Ich flicke den Pfeiler.'); assert.equal((await run(view, [9])).view.phase, 'tell');
});

test('a rule that comes of the last deed of a chapter stands on the leaf of the next', () => {
  const s = game(3);
  s.deeds.push({ round: 1, chapter: 1, way: 'stürmen', said: 'Wir stürmen das Haus.', rule: 'shakes', who: s.players[0] });
  const rule = R.ruleOf(s, s.deeds.at(-1));
  R.nextChapter(s, { scene: { text: 'Es ist Herbst.' }, rule: { name: 'Das offene Haus', text: 'Niemand verschließt seine Tür.' } }, { aim: 'Ich will Ruhe.', said: 'Ein Jahr', rule });
  assert.ok(R.things(s).some((t) => t.binds && t.name === 'Das offene Haus' && t.from.words[0] === 'Wir stürmen das Haus.'));
});

test('a chapter ends when the aim is reached, and years later the leaf is still there', async () => {
  let v = await newGame();
  for (let i = 0; v.phase !== 'years'; i++) {
    assert.ok(i < 30);
    if (v.demand) v = (await send('demand', { game: v.id, pays: false })).view;
    if (i === 1) await order(v, 'Asta, woher kommt der Riss?');
    await order(v, `ich besetze das ${i}`, { unit: 'cilla', to: 'grube' });
    v = (await run(v, [10])).view;
    v = (await last('tell', { game: v.id })).view;
  }
  const n = v.things.length;
  v = (await last('years', { game: v.id, words: 'Zehn Jahre vergehen.', aim: 'Dorn muss weg.' })).view;
  assert.equal(v.chapter, 2); assert.equal(v.chapters[0].won, true); assert.deepEqual([v.board.aim.text, v.board.aim.at, v.board.aim.signs.length], ['Dorn muss weg.', 1, 5], 'the pit was yours already'); assert.ok(v.things.length > n);
  assert.ok(v.things.find((t) => t.id === 'cilla').gone);
});

test('at a table of several nobody sees what another did in secret', async () => {
  let v = await newGame(['du', 'bero', 'cilla']);
  assert.ok(!v.sends.includes('bero'), 'nobody orders another player about');
  await order(v, 'ich flicke den Pfeiler');
  v = (await run(v, [6])).view;
  assert.equal(v.phase, 'alone'); assert.deepEqual(v.waiting, ['bero', 'cilla']);
  assert.ok((await run(v, [6], { who: 'du' })).refused);
  await send('secret', { game: v.id, who: 'bero', aim: 'Ich will zu meiner Schwester.' });
  await order(v, 'ich grabe in der Nacht', { who: 'bero' });
  const mine = await run(v, [5], { who: 'bero' });
  assert.equal(mine.steps[0].deed.band, 'gelungen');
  // Whoever has passed the place on has no secret view any more, also not in a window that has fallen behind.
  assert.equal((await get(`view?game=${v.id}&who=bero`)).view.me, undefined); assert.equal((await get(`view?game=${v.id}&who=du`)).view.me, undefined);
  const at = join(folder, 'realm', `${v.id}.json`), kept = readFileSync(at, 'utf8'), again = JSON.parse(kept); again.state.waiting.unshift('bero'); writeFileSync(at, JSON.stringify(again));
  const own = (await get(`view?game=${v.id}&who=bero`)).view; writeFileSync(at, kept);
  const other = JSON.stringify((await get(`view?game=${v.id}&who=cilla`)).view), all = JSON.stringify((await get(`view?game=${v.id}`)).view);
  const file = JSON.parse(readFileSync(join(folder, 'realm', `${v.id}.json`), 'utf8'));
  const marked = Object.values(file.state.things).filter((t) => (t.past ?? []).some((p) => p.by));
  assert.ok(marked.length); assert.ok(marked.some((t) => own.things.find((x) => x.id === t.id)?.past.length > t.past.filter((p) => !p.by).length), 'the one who did it sees it');
  for (const t of marked) for (const view of [other, all]) assert.equal(JSON.parse(view).things.find((x) => x.id === t.id)?.past.length ?? 0, t.known ? t.past.filter((p) => !p.by).length : 0, 'the leaf does not say what the night did');
  for (const t of [other, all]) { assert.doesNotMatch(t, /grabe in der Nacht/); assert.doesNotMatch(t, /zu meiner Schwester/); }
  v = (await send('run', { game: v.id, who: 'cilla' })).view;
  assert.equal(v.phase, 'tell');
  v = (await last('tell', { game: v.id })).view;
  assert.equal(v.actor, 'bero');
});

test('whoever is attacked at the table answers before the roll, in secret without hearing who it is', async () => {
  let v = await newGame(['du', 'bero']);
  await order(v, 'ich verletze Bero'); const [o] = (await get(`view?game=${v.id}`)).view.orders; assert.equal(o.hits, 'Bero');
  let r = await run(v); assert.equal(r.view.phase, 'parry'); assert.deepEqual([r.view.strike.whom, r.view.strike.by, r.steps.length], ['bero', 'Runa', 0]);
  assert.equal((await get(`view?game=${v.id}`)).view.phase, 'parry', 'also after the page was loaded again');
  dice.push(6); r = await send('parry', { game: v.id, words: 'Ich springe zur Seite.' });
  assert.deepEqual([r.steps[0].deed.guard, r.steps[0].deed.need, r.steps[0].deed.take, r.view.phase], [2, o.need + 2, 'none', 'alone']);
  await send('secret', { game: v.id, who: 'bero', aim: 'Ich will zurück.' });
  await order(v, 'ich töte Runa', { who: 'bero' });
  r = await run(v, [], { who: 'bero' }); assert.equal(r.view.phase, 'parry'); assert.doesNotMatch(JSON.stringify(r.view.strike), /Bero|bero/); assert.equal(r.view.strike.felt, 'Du hörst Schritte hinter dir.');
  dice.push(9); r = await send('parry', { game: v.id, words: '' });
  assert.doesNotMatch(JSON.stringify(r.steps[0].deed), /Bero|bero/); assert.equal(r.steps[0].private, 'du');
  const du = r.view.things.find((t) => t.id === 'du'); assert.deepEqual([du.cracks, du.gone, r.view.phase], [1, false, 'tell']);
  v = (await last('tell', { game: v.id })).view; assert.equal(v.actor, 'bero');
});

test('one order wounds one player once, never without asking, and no price kills another player', () => {
  const s = game(1, ['du', 'bero', 'cilla']), hit = (...ops) => ({ helps: [], hurts: [], gain: { text: 'x', ops } });
  const twice = R.judge(s, deed({ ...hit({ do: 'crack', id: 'cilla' }, { do: 'end', id: 'cilla' }), certain: true }), { said: 'x' });
  assert.equal(twice.certain, false, 'whoever is attacked is asked'); assert.equal(R.victim(s, twice), 'cilla');
  R.settle(s, { ...twice, band: 'gelungen', roll: 9 }, 'gain'); assert.deepEqual([s.things.cilla.cracks, Boolean(s.things.cilla.gone)], [1, false]);
  assert.throws(() => R.judge(game(1, ['du', 'bero', 'cilla']), deed(hit({ do: 'crack', id: 'bero' }, { do: 'crack', id: 'cilla' })), { said: 'x' }), /nur einen von euch/);
  s.things.salz.notches = 2; s.demand = R.readDemand(s, { text: 'Gib sie her.', cost: [{ do: 'end', id: 'cilla' }] });
  assert.ok(s.demand.cost.every((op) => op.id !== 'cilla')); assert.equal(R.answerDemand(s, true, 'Nehmt sie.', [{ do: 'end', id: 'cilla' }]), null);
  s.demand = { id: 'cilla', text: 'x', cost: [], says: [] }; R.answerDemand(s, false, 'Nein.'); assert.ok(!s.things.cilla.gone);
});

test('a sign beside three other consequences drops none of them', () => {
  const s = game(), v = R.judge(s, deed({ sign: 1, gain: { text: 'x', ops: [{ do: 'store', by: 1 }, { do: 'change', id: 'zoll', text: 'Wer geht, zahlt doppelt.' }, { do: 'take', id: 'grube', by: 'wir' }] } }), { said: 'x' });
  assert.deepEqual(v.gain.ops.map((o) => o.do), ['aim', 'store', 'change', 'take']);
});

test('signs come whole or not at all, and Claude can say that one it judges itself is impossible', () => {
  const s = game(), before = structuredClone([s.aim, s.things]);
  assert.ok(R.readSigns(s, { truths: [], signs: marks.signs.slice(0, 3) }).length); assert.deepEqual([s.aim, s.things], before);
  R.nextRound(s, { happened: 'x', world: 'x', scene: { text: 'x' }, impossible: [3] }); assert.ok(!R.loose(s) || !R.signsOf(s)[2].lost, 'what the program counts is not in the hands of the LLM');
  R.nextRound(s, { happened: 'x', world: 'x', scene: { text: 'x' }, impossible: [2] }); assert.equal(R.signsOf(s)[1].lost, true); assert.equal(R.loose(s), true);
});

test('what was changed in secret is not given away by an order or a demand', async () => {
  let v = await newGame(['du', 'cilla']);
  const path = join(folder, 'realm', `${v.id}.json`), file = JSON.parse(readFileSync(path, 'utf8')), s = file.state;
  applyOps(s, readOps(s, [{ do: 'change', id: 'salz', name: 'Der Sand', price: 'Er ist wertlos.' }]), { round: 1, chapter: 1, said: '' }, 'cilla', true);
  s.things.salz.notches = 2; s.demand = R.readDemand(s, {}); assert.equal(s.demand.text, 'Wer es ausgibt, hat im Winter keines.');
  writeFileSync(path, JSON.stringify(file));
  const got = await order(v, 'ich flicke mit Salz'); v = (await get(`view?game=${v.id}`)).view;
  assert.doesNotMatch(JSON.stringify([got, v]), /Der Sand|wertlos/);
});

test('a round in which everybody at the table died is told all the same', async () => {
  let v = await newGame(['du', 'cilla']);
  const path = join(folder, 'realm', `${v.id}.json`), file = JSON.parse(readFileSync(path, 'utf8'));
  for (const id of ['du', 'cilla']) file.state.things[id].gone = 'ist tot';
  Object.assign(file.state, { phase: 'tell', moved: [], missed: [] }); file.state.things.salz.notches = 2;
  writeFileSync(path, JSON.stringify(file));
  v = (await last('tell', { game: v.id })).view; assert.deepEqual(v.dead.map((d) => d.id), ['du', 'cilla']);
  for (const d of v.dead) v = (await send('takeover', { game: v.id, who: d.id, as: v.heirs[0].id })).view;
  assert.equal(v.dead, undefined); assert.equal((await run(v, [])).refused, undefined);
});

test('an old price that names the aim can be paid in the copy', async () => {
  let v = await newGame();
  const path = join(folder, 'realm', `${v.id}.json`), file = JSON.parse(readFileSync(path, 'utf8')), s = file.state;
  s.rules = 3; s.aim = { text: s.aim.text, at: 2 }; s.things.salz.notches = 2; s.demand = { id: 'salz', text: 'Zahl.', cost: [{ do: 'aim', by: -1 }], says: ['x'] };
  writeFileSync(path, JSON.stringify(file));
  v = (await send('carry', { id: v.id })).view; assert.ok(v.demand);
  const paid = await send('demand', { game: v.id, pays: true }); assert.ok(paid.changes.length); assert.equal(paid.view.demand, undefined);
});

test('the old aim stays when Claude does not finish the signs of a new one', async () => {
  const v = await newGame(), table = createTable({ ...fake(), json: async (task, input) => (task === 'signs' ? { signs: [] } : fake().json(task, input)) });
  await assert.rejects(table.aim({ game: v.id, aim: 'Ich will weg.' }), /nicht zu Ende geschrieben/);
  const now = (await get(`view?game=${v.id}`)).view; assert.deepEqual(now.board.aim, v.board.aim);
});

test('a near miss gives what it says, because the loss cannot take back what is won', () => {
  const s = game(), v = R.judge(s, deed({ gain: { text: 'Die Grube ist euer.', ops: [{ do: 'take', id: 'grube', by: 'wir' }] }, loss: { text: 'Die Grube geht an den Regen, und Dorn hinkt.', ops: [{ do: 'take', id: 'grube', by: 'regen' }, { do: 'crack', id: 'dorn', as: 'hinkt' }] } }), { said: 'x' });
  assert.deepEqual([v.gain.ops.map((o) => o.do), v.loss.ops.map((o) => o.do)], [['take'], ['crack']]);
  assert.doesNotMatch(v.loss.text, /Grube/, 'the text does not promise what no longer happens');
  R.settle(s, { ...v, band: 'knapp', roll: 4 }, 'both'); assert.equal(s.things.grube.side, 'wir');
});

test('a price names only what the players know, and it kills no wounded player in passing', () => {
  const s = game(), due = (cost) => { s.things.salz.notches = 2; return R.readDemand(s, { text: 'Gib es her.', cost }).cost; };
  assert.deepEqual(due([{ do: 'crack', id: 'du' }]).map((o) => [o.do, o.id]), [['crack', 'du']]);
  s.things.du.cracks = 1; assert.ok(due([{ do: 'crack', id: 'du' }]).every((o) => o.do !== 'crack' || o.id !== 'du'));
  const hidden = R.things(s).find((t) => !t.known); assert.ok(hidden); assert.ok(due([{ do: 'crack', id: hidden.id }]).every((o) => o.id !== hidden.id));
});

test('a notch and a last step say what they lead to', () => {
  const s = game(); assert.match(sayOp(s, { do: 'notch', id: 'salz' }, true), /bekommt eine Kerbe/);
  s.things.salz.notches = 1; assert.match(sayOp(s, { do: 'notch', id: 'salz' }, true), /^Die zweite Kerbe.*fällig/);
  assert.doesNotMatch(sayOp(s, { do: 'step', id: 'regen', by: 1 }, true), /vollendet/);
  s.things.regen.plan.at = 5; assert.match(sayOp(s, { do: 'step', id: 'regen', by: 1 }, true), /vollendet/);
});

test('an open order does not name to the table what only its player knows', async () => {
  let v = await newGame(['du', 'cilla']);
  const path = join(folder, 'realm', `${v.id}.json`), read = () => JSON.parse(readFileSync(path, 'utf8'));
  await order(v, 'ich flicke den Pfeiler'); const file = read(), o = file.state.orders[0];
  Object.assign(file.state.things, { pakt: { ...file.state.things.asta, id: 'pakt', name: 'Der stille Pakt', kind: 'wahrheit', known: false, player: undefined } });
  o.helps = [{ id: 'pakt', by: 2, why: 'Dorn verkauft nur an Runa.' }]; writeFileSync(path, JSON.stringify(file));
  const all = JSON.stringify((await get(`view?game=${v.id}`)).view); assert.doesNotMatch(all, /Der stille Pakt|nur an Runa/); assert.match(all, /Etwas, das nicht alle wissen/);
});

test('a page that is behind decides nothing', async () => {
  let v = await newGame(); const before = v.round;
  v = (await run(v, [], { round: before })).view; v = (await last('tell', { game: v.id })).view; assert.equal(v.round, before + 1);
  assert.match((await run(v, [], { round: before })).refused, /schon weiter/); assert.match((await order(v, 'ich warte', { round: before })).refused ?? (await order(v, 'ich warte', { round: before })).error, /schon weiter/); assert.equal((await get(`view?game=${v.id}`)).view.round, before + 1);
  assert.equal((await run(v, [], { round: v.round })).refused, undefined);
});

test('one rule arises in a round, and what would have been the second can still become one', () => {
  const s = game(), go = (way, shakes) => R.roll(s, R.judge(s, deed({ way, shakes, helps: [] }), { said: way }), 8).deed;
  go('graben'); go('graben'); assert.equal(go('graben').rule, 'habit'); assert.equal(go('brennen', true).rule, undefined);
  s.round++; assert.equal(go('brennen', true).rule, 'shakes', 'the one great deed of the chapter was not used up');
});

test('another aim in the middle of a chapter starts its three rounds again', () => {
  const s = game(); assert.equal(R.lastHold(s), 3);
  s.phase = 'scene'; s.round = 5; R.setAim(s, 'Etwas Leichtes.'); assert.equal(R.lastHold(s), 7);
});

test('signs, plans and the store that change in secret show themselves to the others only when everybody was alone', () => {
  const s = game(1, ['du', 'asta', 'bero'].filter((id) => game().things[id])), from = { round: 1, chapter: 1, said: '' }, p = R.powers(s)[0].id, at = s.things[p].plan.at, n = s.store.n;
  applyOps(s, [{ do: 'aim', sign: 1, by: 1 }, { do: 'step', id: p, by: 1 }, { do: 'store', by: -1 }], from, 'asta');
  assert.deepEqual([counted(s, 'asta')['sign 0'], counted(s, 'asta')[`plan ${p}`], counted(s, 'asta').store], [true, at + 1, n - 1]);
  for (const who of ['bero', undefined]) assert.deepEqual([counted(s, who)['sign 0'], counted(s, who)[`plan ${p}`], counted(s, who).store], [false, at, n]);
  assert.deepEqual(unveil(s).map((c) => c.op), ['aim', 'step', 'store']); assert.equal(counted(s)['sign 0'], true); assert.deepEqual(unveil(s), []);
});

test('a sign that is true already is asked for once more, and if it stays it counts', () => {
  for (const when of [{ do: 'hold', id: 'zollhaus' }, undefined]) {
    const s = game(), problems = R.readSigns(s, { ...marks, signs: marks.signs.map((g, i) => (i ? g : { text: 'Das Zollhaus gehört euch.', when })) });
    assert.ok(problems.some((p) => /schon wahr/.test(p))); assert.deepEqual(there(s), [1]);
  }
});

test('what a power takes is said as its deed', () => {
  const s = game(), p = R.powers(s)[0], ours = R.things(s).find((t) => banner(t) === 'wir' && t.kind === 'ort');
  assert.match(sayOp(s, { do: 'take', id: ours.id, by: p.id }), new RegExp(`^„${p.name}“ nimmt euch: ${ours.name}`));
  p.plan.at = 1; assert.match(sayOp(s, { do: 'step', id: p.id, by: -2 }), /^Einen Schritt zurück/);
});

test('what was done in secret is not given away by its trace or by how a wound looks', () => {
  const s = game(1, ['asta', 'bero']), way = (trace) => R.judge(s, deed({ trace, loss: { text: '', ops: [{ do: 'crack', id: 'cilla', as: 'halb ertrunken im Schacht' }] } }), { said: 'x', who: 'bero', secret: true, unit: 'bero' });
  assert.equal(way('Vor der Tür sind nasse Spuren.').trace, 'Vor der Tür sind nasse Spuren.'); assert.doesNotMatch(way('Cilla fehlt am Morgen.').trace, /Cilla/);
  assert.ok(way('').loss.ops.every((op) => !op.as));
});

test('nobody pays or refuses for somebody else at the table, and no price is higher than what is there', () => {
  const s = game(1, ['asta', 'bero']); s.things.bero.notches = 2;
  assert.equal(R.dueOf(s, 'asta'), null); assert.equal(R.dueOf(s, 'bero').id, 'bero');
  s.things.bero.notches = 0; s.things.salz.notches = 2; s.things.cilla.notches = 0; s.store.n = 1;
  assert.deepEqual(R.readDemand(s, { text: 'x', cost: [{ do: 'store', by: -2 }] }).cost, [{ do: 'store', by: -1 }]);
  assert.deepEqual(R.readDemand(s, { text: 'x', cost: [{ do: 'store', by: -1 }, { do: 'crack', id: 'cilla' }] }).cost.map((c) => c.do), ['crack']);
});

test('a wound says at once whether it was the last one', () => {
  const s = game(), hit = () => applyOps(s, [{ do: 'crack', id: 'cilla' }], { round: 1 })[0];
  assert.equal(hit().gone, undefined); assert.equal(hit().gone, true);
});

test('a secret step of one player does not show in the count of the next, who made one too', () => {
  const s = game(1, ['asta', 'bero']), p = R.powers(s)[0], step = (by) => applyOps(s, [{ do: 'step', id: p.id, by: 1 }], { round: 1 }, by, true), at = p.plan.at, seen = (who) => counted(s, who)[`plan ${p.id}`];
  step('asta'); assert.equal(seen('bero'), at); step('bero');
  assert.deepEqual([seen('asta'), seen('bero'), seen(), p.plan.at], [at + 1, at + 1, at, at + 2]);
});

test('whoever dies when nobody is free waits, and comes back when somebody is', async () => {
  let v = await newGame(['du', 'cilla']);
  const path = join(folder, 'realm', `${v.id}.json`), edit = (act) => { const f = JSON.parse(readFileSync(path, 'utf8')); act(f.state); Object.assign(f.state, { phase: 'tell', moved: [], missed: [] }); writeFileSync(path, JSON.stringify(f)); }, free = [];
  edit((s) => { s.things.cilla.gone = 'ist tot'; for (const t of R.heirs(s)) { free.push(t.id); t.side = 'sie'; } });
  v = (await last('tell', { game: v.id })).view; assert.deepEqual([v.benched, v.dead, v.players.length], [['Cilla'], undefined, 1]);
  edit((s) => { s.things[free[0]].side = 'offen'; });
  v = (await last('tell', { game: v.id })).view; assert.deepEqual([v.benched, v.dead.map((d) => d.id), v.heirs[0].id], [undefined, ['cilla'], free[0]]);
});

test('a notch from a secret deed is seen when everybody was alone', () => {
  const s = game(1, ['asta', 'bero']); applyOps(s, [{ do: 'notch', id: 'salz' }], { round: 1 }, 'asta', true);
  assert.equal(counted(s, 'bero')['notch salz'], 0); assert.equal(counted(s, 'asta')['notch salz'], 1); assert.deepEqual(unveil(s), []); assert.equal(counted(s, 'bero')['notch salz'], 1);
});

test('a world has a root and a hand of its own, and the number of its people is drawn by lot', () => {
  const thing = { name: 'X', text: 'Ist da.', force: 'Hilft.', price: 'Will Brot.' }, raw = { title: 'T', about: 'A.', aims: ['Ich will fort.'], root: 'Hier wiegt jedes Wort.', hand: { voice: 'Eine Fährfrau.', names: 'Nach dem Fluss.', sound: 'glass', air: ['rain', 'lava', 'cave', 'wind'] }, things: [thing] };
  const { world } = R.readWorld(raw); assert.deepEqual([world.root, world.voice, world.sound, world.air], ['Hier wiegt jedes Wort.', 'Eine Fährfrau.', 'glass', ['rain', 'cave']]);
  assert.equal('sound' in R.readWorld({ ...raw, hand: { sound: 'gold', air: 'wind' } }).world, false);
  const drawn = Array.from({ length: 60 }, (_, i) => R.shapeOf(i)), many = (k) => new Set(drawn.map((x) => x[k])).size;
  assert.ok(many('people') === 6 && many('laws') === 5 && many('powers') === 2 && many('manner') > 8); assert.deepEqual(R.shapeOf(7), R.shapeOf(7));
});

test('a price is not paid by describing anew what does not belong to the players', () => {
  const s = game(), strange = R.things(s).find((t) => t.kind === 'ort' && banner(t) !== 'wir'), ours = R.things(s).find((t) => t.side === 'wir' && t.kind !== 'mensch' && !t.player), due = R.things(s).find((t) => t.kind === 'mensch' && !t.player && t.id !== ours.id);
  const offer = (id) => { s.demand = { id: due.id, text: 'x', cost: [{ do: 'store', by: -1 }], says: [] }; return R.answerDemand(s, true, 'Nimm das.', [{ do: 'change', id, to: { text: 'Gehört nun einem anderen Zweck.' }, text: 'Gehört nun einem anderen Zweck.' }]); };
  assert.equal(offer(strange.id), null); assert.ok(offer(ours.id));
});

test('two orders of a round that both risk a first wound do not kill together', () => {
  const s = game(), risk = () => R.judge(s, deed(), { said: 'x' }), first = risk(), second = risk(), hurt = first.loss.ops.find((op) => op.do === 'crack').id;
  R.roll(s, first, 2); assert.equal(s.things[hurt].cracks, 1);
  R.roll(s, second, 2); assert.deepEqual([s.things[hurt].cracks, Boolean(s.things[hurt].gone)], [1, false]);
  R.roll(s, risk(), 2); assert.ok(s.things[hurt].gone, 'announced as the end, it is the end');
});

test('a power that has agreed rests in the same round and is told of the agreement afterwards', () => {
  const s = game(), id = R.powers(s)[0].id, at = () => s.things[id].plan.at, thing = { kind: 'gesetz', name: 'Der Handel', text: 'Wir liefern, und ihr haltet still.', force: 'Hält Ruhe.', price: 'Will Ware.' };
  const v = R.judge(s, deed({ pact: id, gain: { text: 'Man einigt sich.', ops: [{ do: 'new', thing }] } }), { said: 'x' }); assert.equal(v.pact, id);
  const law = R.judge(s, deed({ gain: { text: 'x', ops: [{ do: 'new', thing }, { do: 'step', id, by: -1 }] } }), { said: 'x' }); assert.equal(law.pact, undefined, 'a law against a power is no agreement with it');
  R.plot(s); s.plot.moves[id] = R.readPlot(s, id, { do: 'step' }); R.roll(s, v, 9);
  assert.equal(R.things(s).find((t) => t.name === 'Der Handel').with, id);
  const before = at(), move = R.powersMove(s).find((m) => m.id === id); assert.deepEqual([move.do, move.rests, at()], ['wait', true, before]);
  assert.equal(R.readPlot(s, id, { do: 'wait', text: 'Man wartet.' }).do, 'wait');
  s.round += 1; R.plot(s); const late = R.powersMove(s).find((m) => m.id === id); assert.ok(late.rests && !late.text.includes('geeinigt'), 'without an answer the agreement holds');
});

test('nothing is paid with what is not there', () => {
  const s = game(), pays = (unit, by) => R.judge(s, deed({ helps: [], gain: { text: 'x', ops: [{ do: 'store', by }] } }), { said: 'x', unit });
  s.store.n = 3; const first = R.order(s, s.orders, pays('du', -2)); R.stake(s, 'du', 2); assert.equal(first.stake, 1, 'what is promised cannot be staked as well');
  R.stake(s, 'du', 0); assert.throws(() => R.order(s, s.orders, pays('asta', -2)), R.No);
  s.store.n = 1; const { deed: d } = R.roll(s, first, 9); assert.deepEqual([d.band, d.changes.length, s.store.n], ['entfallen', 0, 1]);
});

test('a power that breaks its word ends the agreement, and one that keeps it is seen', () => {
  const s = game(), id = R.powers(s)[0].id; s.things.bund = { ...structuredClone(R.things(s).find((t) => t.kind === 'gesetz')), id: 'bund', name: 'Der Bund', with: id, cracks: 0 };
  R.plot(s); s.plot.moves[id] = R.readPlot(s, id, { do: 'wait' }); const kept = R.powersMove(s).find((m) => m.id === id); assert.ok(kept.rests && kept.text); assert.equal(s.things.bund.cracks, 0);
  s.round += 1; R.plot(s); s.plot.moves[id] = R.readPlot(s, id, { do: 'step', breaks: true, text: 'Wir brechen unser Wort.' });
  const broken = R.powersMove(s).find((m) => m.id === id); assert.ok(broken.changes.some((c) => c.op === 'end' && c.id === 'bund')); assert.equal(R.readPlot(s, id, { do: 'step', breaks: true, text: 'x' }).breaks, undefined, 'nothing left to break');
});

test('of several prices the oldest is demanded first', () => {
  const s = game(), two = R.things(s).filter((t) => t.known && !t.player && t.notches === 0).slice(0, 2);
  two.forEach((t, i) => { t.notches = 2; t.due = i ? 1 : 3; });
  assert.equal(R.dueOf(s).id, two[1].id);
});

test('a word can be broken with a blow as well, and a secret agreement stays secret', () => {
  const s = game(), p = R.powers(s)[0], id = p.id, law = structuredClone(R.things(s).find((t) => t.kind === 'gesetz'));
  s.things.bund = { ...law, id: 'bund', name: 'Der Bund', with: id, cracks: 0 };
  const near = R.reach(s, id).map((x) => s.things[x]).find((t) => (t.of ?? t.side) !== id && t.side !== 'sie'); assert.ok(near);
  R.plot(s); s.plot.moves[id] = R.readPlot(s, id, { breaks: true, do: 'take', to: near.id, text: 'Wir brechen unser Wort.' }); assert.equal(s.plot.moves[id].do, 'take');
  R.powersMove(s); assert.ok(s.things.bund.gone);
  s.round += 1; s.things.still = { ...structuredClone(law), id: 'still', name: 'Der stille Bund', with: id, cracks: 0, known: false, knownBy: ['asta'] };
  R.plot(s); s.plot.moves[id] = R.readPlot(s, id, { do: 'wait', text: 'Wir halten uns an den stillen Bund.' }); const quiet = R.powersMove(s).find((m) => m.id === id); assert.deepEqual([quiet.do, quiet.rests, quiet.text], ['wait', undefined, '']);
  s.round += 1; R.plot(s); s.plot.moves[id] = R.readPlot(s, id, { breaks: true, do: 'step', text: '' }); const loud = R.powersMove(s).find((m) => m.id === id); assert.ok(s.things.still.gone && !JSON.stringify(loud).includes('stille Bund'));
});

test('an empty store pays no price, and a stake does not eat what was promised', () => {
  const s = game(), t = R.things(s).find((x) => x.known && !x.player); s.demand = { id: t.id, text: 'x', cost: [{ do: 'store', by: -1 }], says: [] }; t.notches = 2; s.store.n = 0;
  assert.equal(R.answerDemand(s, true, 'x', [{ do: 'store', by: -1 }]), null); assert.equal(t.notches, 2);
  s.demand = null; s.store.n = 3; const v = R.order(s, s.orders, R.judge(s, deed({ helps: [], gain: { text: 'x', ops: [{ do: 'store', by: -1 }] } }), { said: 'x' })); R.stake(s, v.unit, 2); assert.equal(v.stake, 2);
  s.store.n = 2; const { deed: d } = R.roll(s, v, 10); assert.equal(d.stake, 1); assert.equal(s.store.n, 0); assert.ok(d.changes.some((c) => c.op === 'store'));
});

test('a stake that makes nothing easier is not taken, and nobody gets a third notch', () => {
  const s = game(); s.store.n = 3; const v = R.order(s, s.orders, R.judge(s, deed({ target: 3, helps: [], hurts: [] }), { said: 'x' })); v.far = 0; v.target = 2;
  assert.throws(() => R.stake(s, v.unit, 2), R.No); assert.equal(v.stake, 0); v.stake = 2; assert.ok(!R.roll(s, v, 10).deed.stake); assert.equal(s.store.n, 3);
  v.target = 3; assert.equal(R.stake(s, v.unit, 2).stake, 1);
});
