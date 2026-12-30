// Every number a player can read in realm/rules.md is what the program computes. Whoever changes one here changes the rulebook first.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.REALMCRAFT_LLM = 'fake';
const R = await import('../../realm/core/rules.js');
const M = await import('../../realm/core/map.js');
const { applyOps } = await import('../../realm/core/things.js');
const { fake } = await import('../../realm/prompts/fake.mjs');
const { seedRng } = await import('../../shared/rng.js');
const [raw, below, land, marks] = await Promise.all(['build', 'depth', 'chart', 'signs'].map((task) => fake().json(task, {})));
const game = (people) => { const { world } = R.readWorld(raw); M.readChart(world, land); R.deepen(world, below); const s = R.begin(world, { seed: 1, people }); R.setAim(s, 'Die Brücke soll stehen.'); assert.deepEqual(R.readSigns(s, marks), []); s.phase = 'scene'; return s; };
const none = { text: '', ops: [{ do: 'store', by: 1 }] };
const judge = (s, more = {}, how = {}) => R.judge(s, { understood: 'Du flickst.', way: '', target: 6, helps: [], hurts: [], gain: none, loss: { text: '', ops: [{ do: 'store', by: -1 }] }, ...more }, { said: 'x', unit: 'du', ...how });
const by = (n, ...ids) => ids.map((id) => ({ id, by: n }));
const crack = (id) => ({ text: '', ops: [{ do: 'crack', id }] });
const years = (s, more = {}) => R.nextChapter(s, { ops: [], plans: [], scene: { text: 'Jahre später.' }, ...more }, { aim: 'Weiter.', said: '' });
/** What a power needs for a move, and what became of it when it works out. */
function moved(s, id, plot) {
  for (let seed = 0; ; seed++) { const c = structuredClone(s); c.rng = seedRng(seed); c.plot = { round: c.round, moves: { [id]: R.readPlot(c, id, plot(c)) } }; const m = R.powersMove(c).find((x) => x.id === id); if (m.won) return { m, c }; }
}

test('4. Nearby is easy, one place further costs 1, everything beyond costs 2', () => {
  const s = game();
  assert.deepEqual(['treppe', 'grube', 'markt', 'pfeiler', 'ufer'].map((to) => [M.wayTo(s, 'treppe', to).length, M.farther(s, 'treppe', to)]), [[0, 0], [1, 0], [2, 1], [3, 2], [4, 2]]);
});

test('4. Three orders in a round, and whoever has changed sides carries none out', () => {
  const s = game(); s.things.bero.side = 'wir';
  for (const unit of ['du', 'asta', 'cilla']) R.order(s, s.orders, judge(s, {}, { unit }));
  assert.throws(() => R.order(s, s.orders, judge(s, {}, { unit: 'bero' })), /Drei Befehle/);
  R.stake(s, 'asta', 1);
  const before = s.store.n; s.things.asta.side = 'sie';
  const { deed } = R.roll(s, s.orders[1], 10);
  assert.deepEqual([deed.band, deed.changes.length, s.store.n], ['entfallen', 0, before], 'nothing happens and the stake is kept');
});

test('5. Difficulty lies between 3 and 9, three count on a side, and help and hindrance change it by 4 at most', () => {
  const s = game();
  assert.deepEqual([judge(s, { target: 1 }).target, judge(s, { target: 40 }).target], [3, 9]);
  assert.equal(judge(s, { target: 9, helps: by(1, 'asta', 'cilla', 'salzbrecher', 'bero') }).need, 6, 'the fourth does not count');
  assert.equal(judge(s, { target: 9, helps: by(2, 'asta', 'cilla', 'salzbrecher') }).need, 5, '6 easier counts as 4');
  assert.equal(judge(s, { target: 3, hurts: by(2, 'bero', 'dorn', 'drueben') }).need, 7, '6 harder counts as 4');
  assert.equal(judge(s, { target: 9, helps: by(9, 'asta') }).need, 7, 'one thing counts 2 at most');
});

test('5. The die: from the number on it works, 4 above or a 10 is brilliant, 1 or 2 below is close, a 1 is worst', () => {
  const band = (target, n) => { const s = game(), { deed, open } = R.roll(s, judge(s, { target }), n); return open ? 'knapp' : deed.band; };
  assert.deepEqual([1, 2, 3, 4, 5, 8, 9].map((n) => band(5, n)), ['eins', 'misslungen', 'knapp', 'knapp', 'gelungen', 'gelungen', 'glanz']);
  assert.equal(band(9, 10), 'glanz');
});

test('5. A brilliant order throws a power one step further back, two at most, and a 1 brings the foremost on', () => {
  const back = (n, roll) => { const s = game(); s.things.regen.plan.at = 5; R.roll(s, judge(s, { gain: { text: '', ops: [{ do: 'step', id: 'regen', by: -n }] } }), roll); return s.things.regen.plan.at; };
  assert.deepEqual([back(1, 6), back(1, 10), back(2, 10)], [4, 3, 3]);
  const s = game(); s.things.regen.plan.at = 3; R.roll(s, judge(s), 1); assert.deepEqual([s.things.regen.plan.at, s.things.drueben.plan.at], [4, 0]);
});

test('6. The store begins with 3, holds 9, and an order takes 2 at most and never gets easier than 2', () => {
  const s = game(); assert.equal(s.store.n, 3);
  R.order(s, s.orders, judge(s, { target: 9 })); assert.deepEqual([R.stake(s, 'du', 1).need, R.stake(s, 'du', 5).need], [8, 7]);
  const t = game(); R.order(t, t.orders, judge(t, { target: 3 })); assert.deepEqual([R.stake(t, 'du', 2).need, t.orders[0].stake], [2, 1]);
  applyOps(s, [{ do: 'store', by: 5 }], { round: 1 }); applyOps(s, [{ do: 'store', by: 5 }], { round: 1 }); assert.equal(s.store.n, 9);
  assert.equal(R.STORE, 9);
});

test('7. Two notches make a price due, and between two chapters they are forgotten', () => {
  const s = game(), help = () => R.roll(s, judge(s, { helps: by(1, 'asta') }), 6);
  help(); assert.equal(s.things.asta.notches, 1);
  help(); assert.equal(s.things.asta.notches, 2); assert.equal(judge(s, { helps: by(1, 'asta') }).helps.length, 0, 'it does not help any more');
  years(s); assert.equal(s.things.asta.notches, 0);
});

test('8. Something with a crack helps by 1 only', () => {
  const s = game(); s.things.asta.cracks = 1;
  assert.deepEqual(Object.fromEntries(judge(s, { helps: by(2, 'asta', 'cilla') }).helps.map((h) => [h.id, h.by])), { asta: 1, cilla: 2 });
});

test('8. Two orders of a round that each announce a first crack leave one, in gain, in loss and in a rule', () => {
  const twice = (more, roll) => { const s = game(), [a, b] = ['du', 'cilla'].map((unit) => judge(s, more, { unit })); R.roll(s, a, roll); R.roll(s, b, roll); return s.things; };
  for (const [more, roll, id] of [[{ gain: crack('dorn') }, 7, 'dorn'], [{ loss: crack('dorn') }, 2, 'dorn'], [{ breaks: ['zoll'] }, 9, 'zoll']]) { const t = twice(more, roll)[id]; assert.deepEqual([t.cracks, Boolean(t.gone)], [1, false], id); }
  // Won here and risked there is the same wound.
  const s = game(), a = judge(s, { gain: crack('dorn') }), b = judge(s, { loss: crack('dorn') }, { unit: 'cilla' }); R.roll(s, a, 7); R.roll(s, b, 2); assert.ok(!s.things.dorn.gone);
  // Both sides of one order as well.
  const o = game(), { open } = R.roll(o, judge(o, { gain: crack('dorn'), loss: crack('dorn') }), 5); R.settle(o, open, 'both'); assert.deepEqual([o.things.dorn.cracks, Boolean(o.things.dorn.gone)], [1, false]);
  const next = judge(o, { gain: crack('dorn') }); R.roll(o, next, 7); assert.ok(o.things.dorn.gone, 'announced anew, the second crack is the end');
});

test('8. Years can kill people, but nobody who is played', () => {
  const s = game(); years(s, { ops: [{ do: 'end', id: 'du' }, { do: 'end', id: 'dorn' }] });
  assert.deepEqual([Boolean(s.things.du.gone), Boolean(s.things.dorn.gone)], [false, true]);
});

test('9. The third deed of a kind in one chapter is a rule, and breaking one costs 2', () => {
  const s = game(), dig = () => R.roll(s, judge(s, { way: 'graben' }), 7).deed.rule;
  assert.deepEqual([dig(), dig()], [undefined, undefined]); const before = structuredClone(s); assert.equal(dig(), 'habit');
  Object.assign(s, before); years(s); assert.equal(R.roll(s, judge(s, { way: 'graben' }), 7).deed.rule, undefined, 'a new chapter counts anew');
  const t = game(), v = judge(t, { breaks: ['zoll'] }); assert.equal(v.need, 8); R.roll(t, v, 8); assert.equal(t.things.zoll.cracks, 1);
});

test('11. A power needs 4 where you hold or stand, 2 more for each who stands there, 9 at most', () => {
  const s = game(), at = (...ids) => { for (const id of ['du', 'asta', 'cilla', 'salzbrecher']) s.things[id].at = ids.includes(id) ? 'zollhaus' : 'pfeiler'; return R.guard(s, 'zollhaus'); };
  assert.deepEqual([at(), at('du'), at('du', 'asta'), at('du', 'asta', 'cilla'), at('du', 'asta', 'cilla', 'salzbrecher')], [4, 6, 8, 9, 9]);
  assert.equal(R.guard(s, 'markt'), 0, 'what is open is taken without a roll');
});

test('11. To grasp or to strike a power needs at least a 6, to go only nothing at all', () => {
  const s = game(); s.things.asta.at = s.things.salzbrecher.at = 'zollhaus';
  assert.equal(moved(s, 'drueben', () => ({ do: 'take', to: 'steg' })).m.need, 6);
  assert.equal(moved(s, 'drueben', () => ({ do: 'take', to: 'pfeiler' })).m.need, 6, 'a place that is held and empty would need a 4');
  s.things.asta.at = 'steg'; assert.equal(moved(s, 'drueben', () => ({ do: 'strike', to: 'steg', whom: 'asta' })).m.need, 6);
  s.things.cilla.at = 'steg'; assert.equal(moved(s, 'drueben', () => ({ do: 'strike', to: 'steg', whom: 'asta' })).m.need, 8);
  assert.equal(moved(s, 'drueben', () => ({ do: 'move', to: 'steg' })).m.need, undefined);
});

test('11. A plan has six steps, falls to half between chapters rounded down, and a new one begins at the start', () => {
  assert.equal(R.PLAN, 6);
  const s = game(); s.things.regen.plan.at = 5; s.things.drueben.plan.at = 3; assert.equal(R.chapterOf(s), '');
  s.things.regen.plan.at = 6; assert.equal(R.chapterOf(s), 'lost'); s.things.regen.plan.at = 5;
  years(s, { plans: [{ id: 'dorn', plan: 'Dorn will das Zollhaus.' }] });
  assert.deepEqual(['regen', 'drueben', 'dorn'].map((id) => s.things[id].plan.at), [2, 1, 0]);
});

test('12. Five signs, and a chapter is won in its third round at the earliest', () => {
  const s = game(); assert.equal(R.signsOf(s).length, 5);
  for (const g of R.signsOf(s)) g.done = true;
  assert.deepEqual([1, 2, 3].map((round) => { s.round = round; return R.chapterOf(s); }), ['', '', 'won']);
});

test('12. A sign that asks for more than the store can hold goes back', () => {
  const s = game(), name = s.store.name, ask = (text) => R.readSigns(s, { ...marks, signs: marks.signs.map((g, i) => (i === 4 ? { text } : g)) });
  assert.match(ask(`Zwölf Fässer ${name} liegen bereit.`).join(), /höchstens 9/); assert.match(ask(`${name}: 12 davon liegen bereit.`).join(), /höchstens 9/);
  assert.deepEqual(ask(`Fünf Fässer ${name} liegen bereit.`), []);
});

test('12. After the years your own people stand where the first scene shows them, and nobody else is moved', () => {
  const s = game(); years(s, { stand: { asta: 'markt', dorn: 'steg', cilla: 'dunkleloch', du: 'nirgends' } });
  assert.deepEqual(['asta', 'dorn', 'cilla', 'du'].map((id) => s.things[id].at), ['markt', 'markt', 'zollhaus', 'zollhaus']);
});

test('14. Whoever is attacked by another player makes it harder by 0 to 2', () => {
  const s = game(['du', 'asta']); s.things.asta.at = 'zollhaus';
  const hit = () => judge(s, { gain: crack('asta') }, { who: 'du' });
  assert.deepEqual([-3, 0, 1, 2, 7].map((n) => R.parry(hit(), { by: n, why: 'x' }).need), [6, 6, 7, 8, 8]);
});
