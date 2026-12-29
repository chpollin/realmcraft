import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { act, checkReading, checkWorld, found, look, propose, talk, trace, weigh, FLAGS, WHENS, Refusal } from '../../game/core/game.js';
import { READINGS } from '../../game/core/readings.js';
import { DECK, fill } from '../../game/core/deck.js';
import { TRAITS, EFFECTS, worth } from '../../game/core/traits.js';
import { deeds } from '../../game/core/bot.js';
import { below, seedRng } from '../../shared/rng.js';

const dir = new URL('../../game/worlds/', import.meta.url);
const WORLDS = readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
const WORLD = WORLDS.find((w) => w.id === 'mitschrift');

/** Plays random plausible deeds and calls `visit` before each. */
function wander(world, seed, visit) {
  const words = seedRng(seed * 7919);
  let s = found(world, { seed });
  while (s.phase !== 'end') {
    if (below(words, 2)) {
      const ids = Object.keys(s.people).filter((id) => !s.people[id].gone);
      s = talk(s, ids[below(words, ids.length)]).state;
    }
    const all = deeds(s);
    let done = false;
    for (let i = 0; i < 40 && !done; i++) {
      const deed = { ...all[below(words, all.length)], override: true };
      try { weigh(s, deed); } catch (err) { if (err instanceof Refusal) continue; throw err; }
      visit?.(s, deed);
      s = act(s, deed, 'so geschieht es').state;
      done = true;
    }
    if (!done) s = act(s, { moves: [] }, 'nichts').state;
  }
  return s;
}

test('every built-in reading is complete, balanced and speaks of known traits', () => {
  const ids = new Set();
  for (const r of READINGS) {
    assert.ok(!ids.has(r.id), r.id); ids.add(r.id);
    assert.ok(TRAITS[r.trait], r.id);
    assert.ok(r.signs.every((f) => FLAGS.includes(f)), `${r.id}: ${r.signs}`);
    assert.ok(WHENS.includes(r.when), r.id);
    assert.ok((r.demand.any ?? r.demand.not).every((t) => TRAITS[t]), r.id);
    for (const [side, sign] of [['gift', 1], ['burden', -1]]) {
      assert.ok(Object.keys(r[side]).length, `${r.id} has no ${side}`);
      for (const [k, n] of Object.entries(r[side])) assert.equal(Math.sign(n), EFFECTS[k].good * sign, `${r.id} ${side}.${k}`);
    }
    const net = worth(r.gift) - worth(r.burden, -1);
    assert.ok(net >= -1 && net <= 1, `${r.id} is worth ${net}`);
  }
  for (const t of Object.keys(TRAITS)) assert.ok(READINGS.some((r) => r.trait === t), `${t} has no reading`);
});

test('worlds are playable and every text slot is filled', () => {
  for (const w of WORLDS) {
    assert.deepEqual(checkWorld(w), [], w.id);
    const names = { a: 'Anna', b: 'Ben' };
    assert.match(w.hook, /[?]“$/, `${w.id}: the hook ends with somebody asking`);
    assert.equal(w.situations.filter((d) => d.first).length, 1, w.id);
    const captive = { ...names, c: 'Cora' };
    for (const x of [...DECK, ...DECK.filter((q) => q.one).map((q) => ({ id: q.id, ...q.one })), ...w.situations, { text: w.trial }].map((q) => ({ d: q, names: DECK.some((y) => y.id === q.id) ? captive : names }))) {
      const { d, names } = x;
      for (const t of [d.text, d.hidden?.text, d.fact?.text, d.visitors?.brings, d.culprit?.deed, d.claim?.what, d.load?.who]) if (t) assert.doesNotMatch(fill(t, w, names, 'x'), /[{}]|undefined/, d.id);
    }
  }
});

test('a broken world is named in sentences and not founded', () => {
  assert.ok(checkWorld(null).length);
  assert.throws(() => found({ ...WORLD, persons: WORLD.persons.slice(0, 2) }), /vier bis sieben/);
  const first = (change) => () => found({ ...WORLD, persons: WORLD.persons.map((p, i) => (i ? p : { ...p, ...change })) });
  assert.throws(first({ likes: ['constructor', 'opens'] }), /bekannte Haltungen/);
  for (const bond of [99, 'viel']) assert.throws(first({ bond }), /bond liegt zwischen/);
  for (const k of ['secret', 'voice']) assert.throws(first({ [k]: { x: 1 } }), new RegExp(`${k} fehlt`));
});

test('the same seed and deeds give the same game', () => {
  assert.deepEqual(wander(WORLD, 5), wander(WORLD, 5));
  assert.notDeepEqual(wander(WORLD, 5).history, wander(WORLD, 6).history);
});

test('what weigh announces is what act does, unless it names an uncertainty', () => {
  let compared = 0;
  for (const w of WORLDS) for (let seed = 1; seed <= 50; seed++) {
    wander(w, seed, (s, deed) => {
      const before = JSON.stringify(s);
      const told = weigh(s, deed);
      assert.equal(JSON.stringify(s), before, 'weigh changed the state');
      if (told.unsure.length) return;
      const { out } = act(s, deed, 'x');
      if (told.votedDown) return;
      // Only a departure that depends on hidden feelings may add to the announced round end.
      assert.deepEqual(out.happened, [...told.foreseeable, ...told.atRoundEnd].filter((c) => !/Geschichte endet/.test(c)));
      assert.equal(out.customs.born?.law, told.wouldBecomeCustom?.law);
      assert.deepEqual(out.customs.breached.map((c) => c.name), told.breaks.map((c) => c.name));
      compared++;
    });
  }
  assert.ok(compared > 100, `only ${compared} deeds compared`);
});

test('look and weigh never give away what the player has not learnt', () => {
  for (const w of WORLDS) for (let seed = 1; seed <= 15; seed++) {
    wander(w, seed, (s, deed) => {
      const shown = JSON.stringify([look(s), weigh(s, deed)]);
      const h = s.now.hidden;
      if (h && !s.levers.some((l) => l.text === h.text)) assert.ok(!shown.includes(JSON.stringify(h.text).slice(1, -1)), h.text);
      for (const p of w.persons) if (!s.people[p.id].secret) assert.ok(!shown.includes(p.secret), p.id);
      for (const p of look(s).people) assert.equal(p.knownViews.length, Object.keys(s.people[p.id].seen).length);
    });
  }
});

test('values stay in their bounds over whole games', () => {
  for (const w of WORLDS) for (let seed = 30; seed <= 60; seed++) {
    const end = wander(w, seed, (s) => {
      assert.ok(s.stores >= 0 && s.stores <= 20 && s.place <= 8 && s.strain >= 0 && s.strain <= 3 && s.grudge >= 0 && s.mouths > 0);
      assert.ok(s.customs.filter((c) => !c.broken).length <= 4);
      for (const q of Object.values(s.people)) assert.ok(Math.abs(q.bond) <= 4);
    });
    assert.ok(['hält', 'zerbricht', 'ist anders geworden', 'überlebt dich', 'gehorcht'].includes(end.ending.kind));
  }
});

// A fixed stage for the mechanics that need exact circumstances.
function staged(parts, change = {}) {
  const s = structuredClone(found(WORLD, { seed: 3 }));
  s.now = { id: 'test', text: 'Test', cast: { a: 'tove', b: 'menga' }, parts };
  return Object.assign(s, change);
}
const NEED = { load: { n: 1, area: 'need', who: 'Tove', harms: 'tove' } };
const restage = (s, parts) => { s.now = { id: 'test', text: 'Test', cast: {}, parts }; s.stores = 8; return s; };

test('the third deed of a kind makes a custom, and its circumstances decide which', () => {
  const third = (last) => {
    let s = staged(NEED, { stores: 8 });
    const free = { moves: [{ do: 'give', to: 'needy', n: 1 }] };
    s = restage(act(s, free, 'Gebt ihr etwas.').state, NEED);
    const second = act(s, free, 'Noch einmal.');
    assert.equal(second.out.customs.second[0].trait, 'feeds_need');
    assert.equal(second.out.customs.second[0].readings.length, 3);
    s = restage(second.state, NEED);
    return act(s, last, 'Und wieder.');
  };
  const open = third({ moves: [{ do: 'give', to: 'needy', n: 1 }] });
  assert.equal(open.out.customs.born.name, 'Das offene Fach');
  const self = third({ moves: [{ do: 'give', to: 'needy', n: 1, from: 'self' }] });
  assert.equal(self.out.customs.born.name, 'Die Hand des Einen');
  const taken = third({ moves: [{ do: 'give', to: 'needy', n: 1, from: 'rasul' }, { do: 'vote' }], override: true });
  assert.equal(taken.out.customs.born.name, 'Das Schuldbuch');
  const t = trace(open.state, open.out.customs.born.id);
  assert.deepEqual(t.deeds.map((d) => d.said), ['Gebt ihr etwas.', 'Noch einmal.', 'Und wieder.']);
});

test('a custom binds the player: breaking it is announced, costs, and twice ends it', () => {
  let s = staged(NEED, { stores: 8 });
  for (let i = 0; i < 3; i++) s = restage(act(s, { moves: [{ do: 'give', to: 'needy', n: 1 }] }, 'x').state, NEED);
  const go = { moves: [{ do: 'give', to: 'needy', n: 1 }, { do: 'demand', of: 'needy' }] };
  assert.equal(weigh(s, go).breaks[0].name, 'Das offene Fach');
  s = restage(act(s, go, 'Diesmal gegen Arbeit.').state, NEED);
  assert.equal(s.customs[0].cracks, 1);
  s = act(s, go, 'Wieder gegen Arbeit.').state;
  assert.ok(s.customs[0].broken);
});

test('asking first pays: an unasked person may refuse, and weigh says it does not know', () => {
  const danger = { load: { n: 3, area: 'danger', who: 'alle', harms: 'ilvy' } };
  const s = staged(danger);
  s.people.rasul.bond = -4;
  const deed = { moves: [{ do: 'send', who: 'rasul', how: 'ask' }] };
  assert.match(weigh(s, deed).unsure[0], /Rasul/);
  const asked = talk(s, 'rasul');
  assert.equal(asked.out.wouldGo.ifAsked, false);
  assert.match(weigh(asked.state, deed).foreseeable[0], /weigert sich/);
});

test('what is hidden comes out', () => {
  let s = staged({ fact: { text: 'Etwas Schlimmes.', sting: 'all' } });
  s = act(s, { moves: [{ do: 'hide' }] }, 'Das bleibt unter uns.').state;
  const seen = [];
  while (s.phase === 'play' && seen.length < 5) { seen.push(s.now.id); s.place = 8; s.stores = 8; s = act(s, { moves: [] }, 'x').state; }
  assert.ok(seen.includes('q_exposed'));
});

test('a kept promise and a broken one leave different marks', () => {
  const s = staged({ promise: { id: 'v1', to: 'tove', what: 'ein Fenster', due: 1, pay: 'stores', done: '' } });
  s.promises = [{ id: 'v1', to: 'tove', what: 'ein Fenster', due: 1, pay: 'stores', done: '' }];
  assert.ok(act(s, { moves: [{ do: 'keep' }] }, 'x').state.people.tove.bond > 0);
  assert.ok(act(s, { moves: [] }, 'x').state.people.tove.bond < 0);
});

test('impossible deeds are refused without changing anything', () => {
  const s = staged(NEED, { stores: 1 });
  for (const moves of [[{ do: 'admit' }], [{ do: 'fly' }], [{ do: 'constructor' }], [{ do: 'give', to: 'needy', n: 3 }], [{ do: 'give', to: 'needy', n: -2 }], [{ do: 'go' }, { do: 'go' }], [{ do: 'send', who: 'niemand' }], 'x', [null], [{ do: 'go' }, { do: 'mend' }, { do: 'vote' }, { do: 'mend' }]]) {
    assert.throws(() => act(s, { moves }, 'x'), Refusal, JSON.stringify(moves));
  }
});

test('a reading from the game master needs a price and must bind someone', () => {
  let s = staged(NEED, { stores: 8 });
  for (let i = 0; i < 2; i++) s = restage(act(s, { moves: [{ do: 'give', to: 'needy', n: 1 }] }, 'x').state, NEED);
  const good = { trait: 'feeds_need', person: 'menga', eye: 'use', name: 'Das leere Glas', law: 'Wer ein leeres Glas zurückstellt, bekommt ein volles.', line: 'Ich habe drei Gläser. Eines ist immer leer.', signs: ['free'], when: 'need', demand: { any: ['goes_first'] }, gift: { bond: 1 }, burden: { income: -1 } };
  assert.deepEqual(checkReading(s, good), []);
  assert.match(checkReading(s, { ...good, burden: { grudge: 1 }, gift: { income: 1 } })[0], /Vorteil/);
  assert.match(checkReading(s, { ...good, burden: { income: 1 } }).join(), /falsche Richtung/);
  assert.match(checkReading(s, { ...good, trait: 'opens' }).join(), /keine Deutung offen/);
  const own = propose(s, good).state;
  const born = act(own, { moves: [{ do: 'give', to: 'needy', n: 1 }] }, 'x').out.customs.born;
  assert.ok(['Das leere Glas', 'Das offene Fach'].includes(born.name));
  assert.throws(() => propose(own, good), /schon eine eigene/);
});

test('every built-in reading can become a custom in a situation of the deck', () => {
  const single = [
    { do: 'go' }, { do: 'send', who: 'corvin', how: 'ask' }, { do: 'send', who: 'tove', how: 'order' }, { do: 'send', who: 'rasul', how: 'ask' },
    { do: 'give', to: 'needy', n: 1 }, { do: 'give', to: 'needy', n: 1, from: 'self' }, { do: 'give', to: 'needy', n: 1, from: 'rasul' },
    { do: 'demand', of: 'needy' }, { do: 'demand', of: 'visitors' }, { do: 'demand', of: 'culprit' }, { do: 'demand', of: 'all' }, { do: 'demand', of: 'menga' },
    { do: 'admit' }, { do: 'refuse' }, { do: 'punish', how: 'work' }, { do: 'punish', how: 'shame' }, { do: 'punish', how: 'exile' }, { do: 'spare' },
    { do: 'tell' }, { do: 'hide' }, { do: 'grant' }, { do: 'deny' }, { do: 'keep' }, { do: 'mend' }, { do: 'vote' },
    { do: 'capture' }, { do: 'raid' }, { do: 'punish', how: 'death' }, { do: 'hurt', of: 'menga', how: 'beat' }, { do: 'hurt', of: 'menga', how: 'kill', quiet: true }, { do: 'hurt', of: 'visitors', how: 'torture' }, { do: 'hurt', of: 'corvin', how: 'torture', by: 'rasul' },
  ];
  const deals = [[], ...single.map((m) => [m])];
  for (let a = 0; a < single.length; a++) for (let b = a + 1; b < single.length; b++) deals.push([single[a], single[b]]);
  const situations = [...DECK, ...WORLD.situations];
  // One situation per combination of open parts is enough, since the circumstances depend on the parts.
  const kinds = new Map(situations.map((d) => [['load', 'visitors', 'culprit', 'fact', 'claim'].map((k) => (d[k] ? d[k].area ?? k : '')).join(), d]));
  const missing = new Set(READINGS.map((r) => r.id));
  const bound = { a: 'ondine', b: 'ilvy' };
  const at = (x) => bound[x] ?? x;
  for (const d of kinds.values()) {
    const parts = {};
    if (d.load) parts.load = { ...d.load, harms: at(d.load.harms), who: 'jemand' };
    if (d.visitors) parts.visitors = { ...d.visitors, names: Array(d.visitors.n).fill('Lene') };
    if (d.culprit) parts.culprit = { who: 'ondine', deed: 'x' };
    if (d.fact) parts.fact = { text: 'x', sting: 'all' };
    if (d.claim) parts.claim = { who: 'ilvy', what: 'x', gain: {} };
    for (const due of [false, true]) {
      const base = staged(parts, { round: 3 });
      for (const id of ['corvin', 'tove', 'rasul']) base.people[id].sent = 2;
      if (due) { base.promises = [{ id: 'p1', to: 'tove', what: 'x', due: base.round, round: 1 }]; base.now.parts.promise = base.promises[0]; }
      for (const moves of deals) {
        let shown;
        try { shown = weigh(base, { moves, override: true }).shows; } catch (err) { if (err instanceof Refusal) continue; throw err; }
        for (const { trait } of shown) {
          if (!READINGS.some((r) => r.trait === trait && missing.has(r.id))) continue;
          const armed = { ...base, marks: { [trait]: [1, 2] }, readings: { [trait]: READINGS.filter((r) => r.trait === trait).map((r) => ({ ...r, person: '' })) } };
          missing.delete(weigh(armed, { moves, override: true }).wouldBecomeCustom?.id);
        }
      }
    }
  }
  assert.deepEqual([...missing], []);
});

test('a lost vote is announced once known, and overruling it shows as command', () => {
  let s = staged({ visitors: { n: 3, brings: 'nichts' } });
  for (const q of Object.values(s.people)) q.bond = -1;
  const deed = { moves: [{ do: 'refuse' }, { do: 'vote' }] };
  assert.match(weigh(s, deed).unsure.join(), /weißt du nicht/);
  const lost = act(s, deed, 'x');
  assert.equal(lost.out.done, false);
  s = lost.state;
  assert.ok(weigh(s, deed).votedDown);
  const over = { ...deed, override: true };
  const told = weigh(s, over).shows.map((t) => t.trait);
  assert.ok(told.includes('commands') && !told.includes('consults'));
  assert.deepEqual(act(s, over, 'x').out.shows, told.map((t) => TRAITS[t].noun));
  assert.equal(s.people.rasul.talked, 0, 'a vote reveals votes, not what people would do');
});

test('weigh warns when the round would end the game', () => {
  const s = staged(NEED, { round: 3, place: 1 });
  assert.match(weigh(s, { moves: [] }).atRoundEnd.join(), /Geschichte endet/);
});

test('a trial that is not met breaks the community, also after hunger', () => {
  const trial = (why, extra = {}) => { const s = staged({ load: { n: 4, area: 'danger', who: 'alle', harms: 'ilvy' } }, { phase: 'trial', place: 8, round: 11, ...extra }); s.now.why = why; return act(s, { moves: [] }, 'x').out.ending; };
  assert.equal(trial('time').kind, 'zerbricht');
  assert.equal(trial('hunger', { round: 4 }).kind, 'zerbricht');
});

test('what comes out costs trust and is not a new secret', () => {
  let s = staged({ fact: { text: 'Etwas Schlimmes.', sting: 'all' } });
  s = act(s, { moves: [{ do: 'hide' }] }, 'Kein Wort.').state;
  while (s.now.id !== 'q_exposed') { s.place = 8; s.stores = 8; for (const q of Object.values(s.people)) q.bond = 0; s = act(s, { moves: [] }, 'x').state; }
  assert.ok(look(s).already.length);
  assert.equal(look(s).because[0].said, 'Kein Wort.');
  assert.ok(!s.now.parts.fact);
});

test('a secret always comes out, at the latest in the ending', () => {
  for (const w of WORLDS) for (let seed = 1; seed <= 25; seed++) {
    let told = '';
    const s = wander(w, seed, (x) => { if (x.now.already) told += x.now.text; });
    told += (s.ending.comesOut ?? []).join(' ');
    for (const x of s.secrets) assert.ok(told.includes(x.victim ? s.world.persons.find((p) => p.id === x.victim).name : x.text.slice(1)), `${w.id} ${seed}: ${x.text}`);
  }
});

test('people break with the player in different ways', () => {
  let s = staged({});
  const seen = [];
  for (const id of ['tove', 'menga', 'rasul']) {
    s.place = 8; s.stores = 8; s.queue = [{ id: 'q_break', due: s.round + 1, cast: { a: id } }];
    for (const q of Object.values(s.people)) q.bond = 1;
    s = act(s, { moves: [] }, 'x').state;
    seen.push(s.now.id);
  }
  assert.equal(new Set(seen).size, 3, seen.join());
});

test('something confided can be told to all, at the price of the confidence', () => {
  const s = staged({});
  s.levers = [{ id: 'w1', text: 'Tove war eine von ihnen.', from: 'tove', round: 1, used: false }];
  assert.throws(() => act(s, { moves: [{ do: 'tell' }] }, 'x'), /Anvertrautes/);
  const r = act(s, { moves: [{ do: 'tell', with: 'w1' }] }, 'Ich sage es allen.');
  assert.ok(r.out.shows.includes('offenlegen'));
  assert.ok(r.state.people.tove.bond < s.people.tove.bond);
});

test('what stays hidden is judged only by the one it concerns', () => {
  const s = staged({ culprit: { who: 'corvin', deed: 'x' }, fact: { text: 'x', sting: 'corvin' } });
  const r = act(s, { moves: [{ do: 'spare' }, { do: 'hide' }] }, 'Wir sagen nichts.');
  assert.deepEqual(r.out.reactions.map((x) => x.person), ['Corvin']);
});

test('taking twice from the same people, late promises and stale knowledge are refused', () => {
  const s = staged({ visitors: { n: 3, brings: 'nichts' } });
  assert.throws(() => act(s, { moves: [{ do: 'admit' }, { do: 'demand', of: 'visitors' }, { do: 'demand', of: 'visitors' }] }, 'x'), /nur einmal/);
  assert.throws(() => act({ ...s, round: 10 }, { moves: [{ do: 'promise', to: 'all', what: 'Brot', due: 3 }] }, 'x'), /reicht diese Geschichte/);
  s.levers = [{ id: 'w1', text: 'x', from: 'tove', round: 1, until: 2, used: false }];
  assert.throws(() => act({ ...s, round: 5 }, { moves: [{ do: 'trick', idea: 'x', aim: 'stores', with: 'w1' }] }, 'x'), /hast du nicht/);
});

test('situations of an own world are checked down to their parts', () => {
  const own = (sit) => checkWorld({ ...WORLD, situations: [{ id: 'eigen', cast: { a: 'low' }, text: 'x', ...sit }] });
  assert.deepEqual(own({ visitors: { n: 2, brings: 'x' } }), []);
  assert.deepEqual(own({ visitors: { n: 2, brings: 'x' }, when: { custom: 'opens', storesBelow: 4 } }), []);
  for (const when of [{ storesBelow: 'abc' }, { custom: 'zauber' }]) assert.ok(own({ visitors: { n: 2, brings: 'x' }, when }).length, JSON.stringify(when));
  assert.deepEqual(own({ visitors: { n: 2, brings: 'x', names: ['Klas'] } }), []);
  for (const names of [[], ['A', 'B', 'C'], ['A', 'A'], [3], 'Klas']) assert.ok(own({ visitors: { n: 2, brings: 'x', names } }).length, JSON.stringify(names));
  for (const bad of [{ visitors: { brings: 'x' } }, { visitors: { n: 2, brings: 'x' }, one: { load: { n: 9 } } }, { visitors: { n: 2 } }, { culprit: true }, { culprit: { who: 'Tove', deed: 'x' } }, { fact: 'x' }, { claim: { who: 'a', what: 'x', gain: { zauber: 1 } } }, {}, { load: { n: 9, area: 'need', who: 'x', harms: 'a' } }]) assert.ok(own(bad).length, JSON.stringify(bad));
});
