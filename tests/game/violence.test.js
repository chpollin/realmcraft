import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { act, found, held, look, talk, weigh, Refusal } from '../../game/core/game.js';
import { deeds } from '../../game/core/bot.js';
import { below, seedRng } from '../../shared/rng.js';

const BASE = JSON.parse(readFileSync(new URL('../../game/worlds/mitschrift.json', import.meta.url), 'utf8'));
// Tove is Ilvy's sister here, so that a death has someone to mourn it.
const WORLD = { ...BASE, persons: BASE.persons.map((p) => (p.id === 'tove' ? { ...p, ties: { ilvy: 'Schwester' } } : p)) };

function staged(parts, change = {}, world = WORLD) {
  const s = found(world, { seed: 3 });
  if (parts.visitors) parts = { ...parts, visitors: { names: ['Lene', 'Veit', 'Dora', 'Jakob'].slice(0, parts.visitors.n), ...parts.visitors } };
  s.now = { id: 'test', text: 'Test', cast: {}, parts };
  return Object.assign(s, { stores: 8, place: 8 }, change);
}
const doing = (s, ...moves) => act(s, { moves }, 'x');
/** Plays idle rounds until a situation comes up, with everything else kept calm. */
function until(s, id, max = 5) {
  for (let i = 0; i < max && s.now?.id !== id; i++) { s.place = 8; s.stores = 8; for (const q of Object.values(s.people)) q.bond = Math.max(q.bond, -1); s = doing(s).state; }
  return s;
}

test('an open killing is announced, founds a custom at once and is avenged', () => {
  const s = staged({});
  const kill = { do: 'hurt', of: 'ilvy', how: 'kill' };
  const told = weigh(s, { moves: [kill] });
  assert.match(told.foreseeable.join(), /Ilvy ist tot/);
  assert.match(told.understood[0], /offen töten: Ilvy/);
  assert.ok(told.wouldBecomeCustom.atOnce);
  const r = doing(s, kill);
  assert.equal(r.state.people.ilvy.gone, 'getötet');
  assert.equal(r.state.customs[0].trait, 'harms');
  assert.ok(r.state.people.tove.bond <= -3 && r.state.fear >= 2);
  const night = until(r.state, 'q_revenge');
  assert.equal(night.now.parts.culprit.who, 'tove');
  assert.equal(night.now.parts.load.harms, 'self');
  assert.match(look(night).open[0].ifShort.join(), /du/);
});

test('a secret killing costs nothing at first and comes out', () => {
  const r = doing(staged({}), { do: 'hurt', of: 'ilvy', how: 'kill', quiet: true });
  assert.equal(r.state.people.tove.bond, 0);
  assert.equal(r.out.customs.born, null);
  assert.ok(!r.out.reactions.length);
  const later = until(r.state, 'q_murder');
  assert.equal(later.now.id, 'q_murder');
  assert.ok(later.people.tove.bond <= -3);
});

test('the player can die, and the customs may outlive them', () => {
  const night = { load: { n: 3, area: 'danger', who: 'dich', harms: 'self' } };
  assert.match(weigh(staged(night), { moves: [] }).atRoundEnd.join(), /stirbst du/);
  const custom = { id: 'x', trait: 'opens', name: 'Das Gastrecht', law: 'x', when: 'visitors', demand: { any: ['opens'] }, gift: {}, burden: {}, roots: 2, cracks: 0, born: 1, deeds: [1], because: [], broken: 0, keeper: '' };
  assert.equal(doing(staged(night, { customs: [custom] })).out.ending.kind, 'überlebt dich');
  assert.equal(doing(staged(night)).out.ending.kind, 'zerbricht');
  const wounded = staged({ load: { n: 2, area: 'danger', who: 'dich', harms: 'self' } }, { wound: 1, round: 2 });
  assert.equal(doing(wounded).state.phase, 'end');
});

test('a rule by fear can hold, and the ending says what holds it', () => {
  const s = staged({}, { phase: 'trial', round: 11, fear: 4 });
  s.now.parts = { load: { n: 1, area: 'danger', who: 'alle', harms: 'tove' } };
  for (const q of Object.values(s.people)) q.bond = -2;
  const { ending } = doing(s, { do: 'go' }).state;
  assert.equal(ending.kind, 'gehorcht');
  assert.ok(ending.fates.filter((f) => f.fate === 'bleibt aus Angst').length > 3);
  const brave = structuredClone(s); brave.fear = 0;
  assert.equal(doing(brave, { do: 'go' }).state.ending.kind, 'zerbricht');
});

test('nobody dares to leave a feared player, and each enemy kept that way comes once by night', () => {
  const leaving = { culprit: { who: 'corvin', deed: 'will gehen', leaves: true } };
  const calm = staged(leaving);
  calm.people.corvin.bond = -4;
  const free = doing(calm).state;
  assert.equal(free.people.corvin.gone, 'gegangen');
  const s = staged(leaving, { fear: 4, round: 3 });
  s.people.corvin.bond = -4;
  const kept = doing(s).state;
  assert.ok(!kept.people.corvin.gone);
  assert.equal(until(kept, 'q_plot').now.parts.culprit.who, 'corvin');
});

test('fear brings obedience, false votes and silence, and fades without blood', () => {
  const s = staged({ visitors: { n: 3, brings: 'nichts' } }, { fear: 4, round: 3 });
  for (const q of Object.values(s.people)) q.bond = -1;
  const vote = doing(s, { do: 'refuse' }, { do: 'vote' });
  assert.ok(vote.out.vote.outOfFear.length && !vote.out.shows.includes('alle fragen'));
  assert.ok(talk(s, 'tove').out.afraid);
  assert.equal(vote.state.fear, 3);
});

test('torture yields the truth or a lie, and weigh says that nobody can tell', () => {
  const s = staged({});
  const rack = { do: 'hurt', of: 'ilvy', how: 'torture', by: 'self' };
  const told = weigh(s, { moves: [rack] });
  assert.match(told.unsure.join(), /Ob es wahr ist/);
  assert.ok(!JSON.stringify(told).includes('gewischt'));
  const all = Array.from({ length: 30 }, (_, i) => { const x = structuredClone(s); x.rng = seedRng(i * 999 + 1); return doing(x, rack).state.levers[0]; });
  const [lies, truths] = [all.filter((l) => l.lie), all.filter((l) => !l.lie)];
  assert.ok(lies.length && truths.length, 'both must happen');
  assert.ok(truths.every((l) => l.text === WORLD.persons.find((p) => p.id === 'ilvy').secret));
  assert.ok(lies.every((l) => /^Ilvy (hat|weiß|wollte) .*[.]$/.test(l.text)), 'a lie is worded like a secret');
  const once = doing(s, rack).state;
  assert.ok(once.levers[0].forced);
  const twice = once;
  twice.levers.push({ ...once.levers[0], id: 'w2', text: 'Ilvy weiß etwas.', lie: true });
  assert.ok(look(twice).levers.every((l) => l.lie === undefined));
  twice.now = { id: 't', text: 'T', cast: {}, parts: {} }; twice.strain = 0;
  const used = doing(twice, { do: 'trick', idea: 'x', aim: 'stores', with: 'w2' });
  assert.match(used.out.happened.join(), /gelogen/);
});

test('the bereaved never carry out the deed, and others may refuse', () => {
  const s = staged({});
  assert.match(weigh(s, { moves: [{ do: 'hurt', of: 'ilvy', how: 'kill', by: 'tove' }] }).foreseeable.join(), /Tove weigert sich/);
  assert.match(weigh(s, { moves: [{ do: 'hurt', of: 'ilvy', how: 'kill', by: 'rasul' }] }).unsure.join(), /Rasul/);
});

test('robbing and taking captives feed the place and arm those outside', () => {
  const robbed = doing(staged({}), { do: 'raid' });
  assert.ok(robbed.out.happened.some((c) => /Vorrat \+3/.test(c)) && robbed.state.grudge >= 3);
  const taken = doing(staged({ visitors: { n: 2, brings: 'nichts' } }), { do: 'capture' }).state;
  assert.deepEqual(look(taken).captives.map((c) => c.name), ['Lene', 'Veit']);
  taken.now = { id: 't', text: 'T', cast: {}, parts: { claim: { who: 'tove', what: 'sie loszubinden', gain: {}, once: true, frees: true } } };
  assert.equal(held(doing(taken, { do: 'grant' }).state).length, 0);
});

test('punishments of the body last, and impossible violence is refused', () => {
  const s = staged({ culprit: { who: 'corvin', deed: 'x' } });
  const maimed = doing(s, { do: 'punish', how: 'maim' }).state;
  assert.ok(look(maimed).people.find((p) => p.id === 'corvin').maimed);
  assert.equal(doing(s, { do: 'punish', how: 'death' }).state.people.corvin.gone, 'hingerichtet');
  for (const moves of [[{ do: 'hurt', of: 'niemand' }], [{ do: 'hurt', of: 'visitors' }], [{ do: 'capture' }], [{ do: 'hurt', of: 'tove', how: 'beat', quiet: true }], [{ do: 'hurt', of: 'tove' }, { do: 'hurt', of: 'tove' }], [{ do: 'punish', how: 'work' }, { do: 'hurt', of: 'corvin' }]]) assert.throws(() => doing(s, ...moves), Refusal, JSON.stringify(moves));
});

test('in a deadly world wounds and hunger kill sooner', () => {
  const parts = { load: { n: 4, area: 'need', who: 'alle', harms: 'tove' } };
  assert.ok(!doing(staged(parts)).state.people.tove.gone);
  const deadly = { ...WORLD, deadly: true };
  assert.equal(doing(staged(parts, {}, deadly)).state.people.tove.gone, 'tot');
  assert.match(doing(staged({}, { stores: 0, mouths: 18, hands: 0, place: 2 }, deadly)).out.happened.join(), /sterben daran/);
});

test('no roll stops a deed halfway, and nobody dies without a warning', () => {
  const words = seedRng(77);
  let died = 0;
  let checked = 0;
  for (const name of ['glocke', 'mitschrift']) for (let seed = 1; seed <= 40; seed++) {
    let s = found(JSON.parse(readFileSync(new URL(`../../game/worlds/${name}.json`, import.meta.url), 'utf8')), { seed });
    while (s.phase !== 'end') {
      let next = null;
      for (let i = 0; i < 60 && !next; i++) {
        const all = deeds(s);
        const { moves } = all[below(words, all.length)];
        const deed = { moves: below(words, 2) ? [...moves].reverse() : moves, override: true };
        let told;
        try { told = weigh(s, deed); } catch (err) { if (err instanceof Refusal) continue; throw err; }
        next = act(s, deed, 'x');
        const words2 = JSON.stringify(told);
        if (next.out.happened.includes('Du stirbst')) { died++; assert.match(words2, /stirbst|nicht überleben/, `${JSON.stringify(deed)} ${next.out.happened}`); }
        for (const c of next.out.happened) { const m = c.match(/^(.+) stirbt$/); if (m) assert.match(words2, new RegExp(`stirbt ${m[1]}|${m[1]} stirbt|${m[1]} überlebt|${m[1]} kommt[^.]*stirbt`), `${JSON.stringify(deed)} ${c}`); }
        checked++;
      }
      s = next ? next.state : act(s, { moves: [] }, 'x').state;
    }
  }
  assert.ok(checked > 300 && died > 3, `${checked} ${died}`);
});

test('a dead avenger is replaced, and dead plotters do not protect the player', () => {
  const s = found(JSON.parse(readFileSync(new URL('../../game/worlds/glocke.json', import.meta.url), 'utf8')), { seed: 3 });
  s.now = { id: 't', text: 'T', cast: {}, parts: {} };
  const one = doing(s, { do: 'hurt', of: 'jost', how: 'kill' });
  assert.ok(one.out.happened.includes('Kuna und Gela werden das nicht vergessen'));
  const first = one.state.queue.find((q) => q.id === 'q_revenge').cast.a;
  one.state.people[first].gone = 'tot';
  const night = until(one.state, 'q_revenge');
  assert.notEqual(night.now.parts.culprit.who, first);
});

test('a secret killing is not judged or discussed before it comes out', () => {
  const quiet = { do: 'hurt', of: 'ilvy', how: 'kill', quiet: true };
  const s = staged({ visitors: { n: 2, brings: 'nichts' } });
  const mood = (moves) => doing(s, ...moves).out.reactions.map((r) => [r.person, r.change]).filter(([n]) => n !== 'Ilvy');
  assert.deepEqual(mood([{ do: 'capture' }, quiet]), mood([{ do: 'capture' }]));
  const r = doing(staged({}), quiet).state;
  assert.ok(!r.marks.harms?.length);
  assert.equal(until(r, 'q_murder').marks.harms.length, 1);
  assert.throws(() => doing(staged({}), quiet, { do: 'vote' }), Refusal);
});

test('freed captives leave, and the dead keep no rights', () => {
  let s = doing(staged({ visitors: { n: 4, brings: 'nichts' } }), { do: 'capture' }).state;
  const { mouths, hands } = s;
  s.now = { id: 't', text: 'T', cast: {}, parts: { claim: { who: 'tove', what: 'sie loszubinden', gain: {}, once: true, frees: true } } };
  s = doing(s, { do: 'grant' }).state;
  assert.deepEqual([s.mouths, s.hands], [mouths - 4, hands - 1]);
  const r = staged({}, { rights: [{ who: 'ilvy', what: 'ein Zimmer', gain: {}, round: 1, free: false }] });
  assert.equal(doing(r, { do: 'hurt', of: 'ilvy', how: 'kill' }).state.rights.length, 0);
});

test('fear hides what people would do, also from weigh', () => {
  const s = staged({ load: { n: 2, area: 'danger', who: 'alle', harms: 'grudge' } }, { fear: 4, round: 3 });
  const asked = talk(s, 'rasul').state;
  assert.match(weigh(asked, { moves: [{ do: 'send', who: 'rasul', how: 'ask' }] }).unsure.join(), /Ob Rasul/);
  const seen = [-1, 3].map((b) => { const x = structuredClone(s); for (const q of Object.values(x.people)) q.bond = b; return weigh(x, { moves: [{ do: 'vote' }] }).shows.map((t) => t.trait); });
  assert.deepEqual(seen[0], seen[1]);
});

test('captives speak, rise after three rounds and can be let go', () => {
  const taken = doing(staged({ visitors: { n: 2, brings: 'nichts' } }), { do: 'capture' }).state;
  assert.ok(talk(taken, 'captives').out.tells.length);
  const night = until(structuredClone(taken), 'q_rising', 4);
  assert.equal(night.now.id, 'q_rising');
  const free = doing(taken, { do: 'release' }).state;
  assert.equal(held(free).length, 0);
  assert.notEqual(until(free, 'q_rising', 4).now.id, 'q_rising');
  assert.throws(() => doing(free, { do: 'release' }), Refusal);
});

test('letting captives go ends a rising, and violence may come too late', () => {
  const night = until(doing(staged({ visitors: { n: 1, brings: 'nichts' } }), { do: 'capture' }).state, 'q_rising', 4);
  assert.match(night.now.text, /Lene steht aufrecht/);
  assert.doesNotMatch(night.now.text, /anderen|alle/, 'one captive is not several');
  const hostage = night.now.parts.load.harms;
  for (const way of [{ do: 'release' }, { do: 'grant' }]) {
    const r = doing(night, way);
    assert.ok(!r.state.people[hostage].hurt && r.out.happened.includes('Die Gefahr ist gebannt'), way.do);
  }
  const late = weigh({ ...night, round: 9 }, { moves: [{ do: 'hurt', of: 'captives', how: 'kill' }] });
  assert.equal(late.effort.given, 3);
  assert.match(late.foreseeable.join(), /nicht schnell genug/);
});

test('captives keep their names, say something new each round, and a rising comes back in another form', () => {
  let s = doing(staged({ visitors: { n: 3, brings: 'nichts', tells: 'Dort drüben lagern sie.' } }), { do: 'capture' }).state;
  const said = new Set();
  const risings = [];
  for (let i = 0; i < 8; i++) {
    const { state, out } = talk(s, 'captives');
    assert.deepEqual(out.names, ['Lene', 'Veit', 'Dora']);
    const line = out.tells?.[0].text ?? out.says;
    assert.ok(line && !said.has(line), `round ${s.round}: ${line}`);
    said.add(line);
    if (state.now.id.startsWith('q_rising')) risings.push(state.now.id);
    Object.assign(state, { place: 8, stores: 8, strain: 0, wound: 0 });
    s = doing(state, ...(state.now.parts.load ? [{ do: 'go' }] : [])).state;
    for (const q of Object.values(s.people)) q.bond = 0;
    if (s.phase !== 'play') break;
  }
  assert.equal(new Set(risings).size, 2, risings.join());
  assert.ok(s.fear >= 1, 'fear does not vanish while people are bound');
  const { ending } = doing({ ...s, phase: 'trial' }).state;
  assert.deepEqual(ending.captives.map((c) => [c.name, c.fate]), ['Lene', 'Veit', 'Dora'].map((n) => [n, 'am Ende noch gefangen']));
});

test('feeding captives puts off a rising by a round', () => {
  const taken = doing(staged({ visitors: { n: 2, brings: 'nichts' } }), { do: 'capture' }).state;
  const due = (s) => s.queue.find((q) => q.id === 'q_rising').due;
  assert.equal(due(doing(taken, { do: 'give', to: 'captives' }).state), due(taken) + 1);
  assert.throws(() => doing(staged({}), { do: 'give', to: 'captives' }), Refusal);
});

test('torture repeats what was said freely and makes no new knowledge of it', () => {
  const s = talk(staged({ visitors: { n: 1, brings: 'nichts', tells: 'Dort drüben lagern sie.' } }), 'visitors').state;
  for (let i = 0; i < 6; i++) {
    const r = doing({ ...s, rng: seedRng(i + 1) }, { do: 'hurt', of: 'visitors', how: 'torture' });
    assert.equal(r.state.levers.length, 1);
    assert.match(r.out.happened.join(), /dasselbe heraus wie zuvor: Dort drüben/);
  }
});

test('a secret comes out in the round announced, ahead of what else is waiting, and can be confessed until then', () => {
  let s = doing(staged({}), { do: 'hurt', of: 'ilvy', how: 'kill', quiet: true }).state;
  s.queue = [1, 2, 3].map(() => ({ id: 'q_break_idle', due: 2, cast: { a: 'rasul' }, cause: [] }));
  for (let r = 2; r <= 3; r++) { assert.equal(look(s).yourSecrets.length, 1); s.place = 8; s.stores = 8; s = doing(s).state; }
  assert.deepEqual([s.round, s.now.id], [4, 'q_murder']);
});

test('confessing costs clearly less than being exposed, except with the bereaved', () => {
  const start = doing(staged({}), { do: 'hurt', of: 'ilvy', how: 'kill', quiet: true }).state;
  const others = ['corvin', 'menga', 'rasul', 'ondine'];
  const loss = (s) => others.reduce((n, id) => n + start.people[id].bond - s.people[id].bond, 0);
  const told = doing(start, { do: 'tell', with: 's1' }).state;
  let out = structuredClone(start);
  out.secrets[0].due = 2;
  out = doing(out).state;
  assert.equal(out.now.id, 'q_murder');
  assert.ok(loss(out) >= loss(told) + others.length, `${loss(out)} ${loss(told)}`);
  assert.ok(told.people.tove.bond <= -3 && out.people.tove.bond <= -3);
});

test('taking from people one robs or binds is no exchange', () => {
  const s = staged({ visitors: { n: 2, brings: 'nichts' } });
  const shows = (...moves) => weigh(s, { moves }).shows.map((t) => t.trait);
  const both = shows({ do: 'demand', of: 'visitors', what: 'stores' }, { do: 'capture' });
  assert.ok(both.includes('takes') && !both.includes('asks_return'));
  assert.ok(shows({ do: 'demand', of: 'visitors' }).includes('asks_return'));
});

test('a raid reports the way back, and attacks from outside grow harder', () => {
  const ways = Array.from({ length: 12 }, (_, i) => doing(staged({}, { rng: seedRng(i + 1) }), { do: 'raid' }).out.happened.join());
  assert.ok(ways.every((w) => /heil zurück|verletzt/.test(w)) && ways.some((w) => /kommst du heil zurück/.test(w)));
  const attack = (turn) => { const s = staged({}, { queue: [{ id: 'q_raid', due: 2, cause: [] }] }); s.turns.q_raid = turn; return doing(s).state.now.parts.load.n; };
  assert.ok(attack(1) > attack(0) && attack(2) > attack(1));
});

test('knowledge of a camp helps a raid, and a lie leads into a trap', () => {
  const lever = (lie) => ({ id: 'w1', text: 'Dort lagern sie.', from: 'visitors', round: 1, used: false, camp: true, forced: true, ...(lie ? { lie: true } : {}) });
  const raid = { do: 'raid', with: 'w1' };
  const good = doing(staged({}, { levers: [lever(false)] }), raid);
  assert.ok(good.out.happened.some((c) => /Vorrat [+]4/.test(c)));
  const s = staged({}, { levers: [lever(true)] });
  assert.match(weigh(s, { moves: [raid] }).unsure.join(), /War es gelogen/);
  const bad = doing(s, raid);
  assert.ok(bad.state.wound && !bad.out.happened.some((c) => /geraubt/.test(c)));
});

test('an own secret can be confessed before it comes out', () => {
  let s = doing(staged({}), { do: 'hurt', of: 'ilvy', how: 'kill', quiet: true }).state;
  const [secret] = look(s).yourSecrets;
  s = doing(s, { do: 'tell', with: secret.id }).state;
  assert.ok(!look(s).yourSecrets);
  assert.equal(s.customs.at(-1).trait, 'harms');
  assert.ok(!s.queue.some((q) => q.id === 'q_murder'));
  assert.equal(until(s, 'q_revenge').now.parts.culprit.who, 'tove');
});

test('an omen names the round before an attack, and the one who killed does not accuse', () => {
  const s = found(JSON.parse(readFileSync(new URL('../../game/worlds/glocke.json', import.meta.url), 'utf8')), { seed: 3 });
  s.now = { id: 't', text: 'T', cast: {}, parts: {} };
  assert.ok(!look(s).omen);
  s.people.velten.bond = 4;
  const open = doing(s, { do: 'hurt', of: 'jost', how: 'kill' });
  assert.ok(open.out.omen && look(open.state).omen);
  assert.ok(!look({ ...open.state, queue: [{ id: 'q_rising', due: 3 }, { id: 'q_raid', due: 3 }] }).omen, 'it rings only when somebody comes for a life');
  assert.notEqual(look(open.state).omen, look({ ...open.state, round: 3 }).omen);
  const quiet = doing(s, { do: 'hurt', of: 'ehrn', how: 'kill', quiet: true, by: 'velten' }).state;
  for (const [id, q] of Object.entries(quiet.people)) if (id !== 'velten') q.bond = 1; else q.bond = -1;
  const night = until(quiet, 'q_murder');
  assert.notEqual(night.now.cast.b, 'velten');
  assert.match(night.now.already.join(), /heimlich getötet/);
});

test('the same trick does not feed the place every week', () => {
  const trick = { do: 'trick', idea: 'Wurzeln graben', aim: 'stores' };
  const one = doing(staged({}), trick);
  assert.ok(one.out.happened.some((c) => /Wurzeln/.test(c)));
  one.state.now = { id: 't', text: 'T', cast: {}, parts: {} };
  assert.ok(!doing(one.state, trick).out.happened.some((c) => /Wurzeln/.test(c)));
});
