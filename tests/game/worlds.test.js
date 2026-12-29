import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkWorld, found, look, weigh, act } from '../../game/core/game.js';
import { deeds, playOut } from '../../game/core/bot.js';

const base = JSON.parse(readFileSync(new URL('../../game/worlds/mitschrift.json', import.meta.url), 'utf8'));
const LAW = { name: 'Der Rest', law: 'Wer Hilfe braucht, bekommt sie, und niemand rechnet nach.', when: 'need', demand: { any: ['feeds_need'] }, gift: { bond: 1 }, burden: { need: 1 } };
const withLaws = (laws, more = {}) => ({ ...base, laws, ...more });
const start = (world, seed = 1) => found(world, { seed, creed: 'Hier wird geteilt.', creedTraits: [], rounds: 6 });

test('a law of the world is in force from the first round and says so', () => {
  const s = start(withLaws([LAW]));
  assert.deepEqual(s.customs.map((c) => [c.law, c.born, c.roots, c.broken]), [[LAW.law, 0, 2, 0]]);
  assert.equal(look(s).customs[0].law, LAW.law);
  assert.deepEqual(look(s).customs[0].from, []);
});

test('a law of the world is kept and breached like one that has grown', () => {
  let kept = 0, breached = 0;
  for (let seed = 1; seed <= 12 && !(kept && breached); seed++) {
    const s = start(withLaws([LAW]), seed);
    if (!s.now.parts.load || s.now.parts.load.area !== 'need') continue;
    for (const d of deeds(s)) {
      let w;
      try { w = weigh(s, d); } catch { continue; }
      const { state } = act(s, { ...d, override: true }, 'x');
      const h = state.history.at(-1).customs;
      if (w.breaks.length) { assert.equal(h.breached.length, 1); assert.ok(state.customs[0].cracks || state.customs[0].broken); breached++; } else if (h.kept.length) kept++;
    }
  }
  assert.ok(kept && breached, `kept ${kept}, breached ${breached}`);
});

test('worlds with laws, peoples and beliefs can be played to the end', () => {
  const world = withLaws([LAW, { name: 'Kein Blut', law: 'Niemand schlägt.', when: 'culprit', demand: { not: ['harms'] }, gift: { bond: 1 }, burden: { danger: 1 }, keeper: base.persons[0].id }], { peoples: [{ name: 'Die Oberen', is: 'Sie wohnen oben.' }], lore: ['Die Wände hören zu.'] });
  assert.deepEqual(checkWorld(world), []);
  for (const style of ['open', 'hard', 'tyrant']) assert.equal(playOut(start(world), style).phase, 'end');
});

test('whoever leads a game hears of its peoples and beliefs in every round', () => {
  const s = look(start({ ...base, peoples: [{ name: 'die Alten', is: 'Sie waren zuerst da.' }], lore: ['Der Wind spricht.'] }));
  assert.equal(s.lore[0], 'Der Wind spricht.');
  assert.equal(s.peoples[0].name, 'die Alten');
});

test('what a world may not say about its laws and peoples is named', () => {
  const says = (world, re) => assert.ok(checkWorld(world).some((t) => re.test(t)), `${re} in ${checkWorld(world)}`);
  says(withLaws([{ ...LAW, gift: { bond: 1, talks: 1 } }]), /laws\.0/);
  says(withLaws([{ ...LAW, demand: { any: ['flies'] } }]), /laws\.0/);
  says(withLaws([{ ...LAW, keeper: 'niemand' }]), /keeper/);
  says(withLaws([LAW, LAW, LAW, LAW]), /laws ist eine Liste/);
  says({ ...base, laws: 'keine' }, /laws ist eine Liste/);
  says({ ...base, peoples: [{ name: 'A' }] }, /peoples\.0\.is/);
  says({ ...base, persons: base.persons.map((p, i) => (i ? p : { ...p, people: 'Die Oberen' })) }, /people/);
  says({ ...base, lore: [7] }, /lore\.0/);
});
