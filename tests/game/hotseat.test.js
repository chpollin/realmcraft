import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { act, checkWorld, folk, found, living, look, seal, takeOver, talk, weigh, NIGHT, Refusal } from '../../game/core/game.js';
import { deeds } from '../../game/core/bot.js';
import { below, seedRng } from '../../shared/rng.js';

const GAMES = mkdtempSync(join(tmpdir(), 'realmcraft-hotseat-'));
process.env.REALMCRAFT_GAMES = GAMES;
const { run } = await import('../../game/session.js');
after(() => rmSync(GAMES, { recursive: true, force: true }));

const world = (name = 'glocke') => JSON.parse(readFileSync(new URL(`../../game/worlds/${name}.json`, import.meta.url), 'utf8'));
const ORDER = ['kuna', 'velten', 'ehrn', 'gela', 'jost', 'trine'];

/** A quiet scene in which nothing is open but what a test puts there. */
function table(players = ['kuna', 'velten', 'gela'], { parts = {}, seed = 3, rounds = 10, key = 'kuna', world: w = world(), ...change } = {}) {
  const s = found(w, { seed, players, key, rounds });
  s.now = { id: 'test', text: 'Test', cast: {}, parts, to: s.key };
  s.queue = [];
  return Object.assign(s, { stores: 8, place: 8 }, change);
}
/** Plays one round: the open moves and what each does alone. Returns the last answer. */
function round(state, moves, alone = {}, keys = {}) {
  let r = act(state, { moves, override: true }, 'So geschieht es.');
  const first = r.state;
  for (const id of living(first)) r = seal(r.state, id, { deed: alone[id] ?? null, key: keys[id] });
  assert.ok(r.out.done, 'the round is over when all have finished');
  return r;
}
const secretsOf = (s, id) => (s.me === id && s.alone ? s.secrets : s.players[id].mind.secrets).map((x) => x.text);
const refused = (f) => { try { return f(); } catch (err) { if (err instanceof Refusal) return null; throw err; } };

/** A whole random game. `watch` sees every state together with the last answer for all. */
function play({ seed, name = 'glocke', players, rounds, watch = () => {} }) {
  const r = seedRng(seed);
  const pick = (l) => l[below(r, l.length)];
  const w = world(name);
  const ids = w.persons.map((p) => p.id);
  players ??= ids.filter((_, i) => (i + seed) % 3 !== 0).slice(0, 2 + (seed % 3));
  let s = found(w, { seed, players, rounds: rounds ?? 3 + (seed % 3) });
  let out = {};
  while (s.phase !== 'end') {
    for (const id of Object.keys(s.players)) if (s.people[id].gone && folk(s).length) s = takeOver(s, id, folk(s)[0]).state;
    watch(s, out);
    let deed = { moves: [] };
    for (let i = 0; i < 20; i++) { const d = { ...pick(deeds(s)), override: true }; if (refused(() => weigh(s, d))) { deed = d; break; } }
    s = act(s, deed, 'So geschieht es.').state;
    for (const id of living(s)) {
      s = refused(() => talk(s, pick(ids), id))?.state ?? s;
      watch(s, {});
      const view = look(s, id);
      const known = ['fact', ...view.levers.map((l) => l.id), ...(view.yourSecrets ?? []).map((x) => x.id)];
      let secret = null;
      for (let i = 0; i < 8 && !secret; i++) { const d = { do: pick(Object.keys(NIGHT)), of: pick([...ids, 'stores']), n: 1, how: pick(['beat', 'kill']), with: pick([undefined, ...known]) }; if (refused(() => weigh(s, d, id))) secret = d; }
      const before = s;
      ({ state: s, out } = seal(s, id, { deed: secret, key: pick([undefined, ...living(s)]) }));
      watch(s, out, before);
    }
  }
  watch(s, out);
  return s;
}

test('no view for all and no view of another player shows what one player alone knows', () => {
  const hush = 'GEHEIM';
  /** Everything that belongs to one player alone, replaced by something recognisable. */
  const spoil = (s, id) => {
    const t = structuredClone(s);
    const p = t.players[id];
    p.own = 77; p.news = [hush]; p.goal = { text: hush, when: {} };
    if (t.seals[id]) t.seals[id] = { deed: { do: 'steal', of: hush }, key: t.key };
    if (t.now?.fact?.who === id) t.now.fact.text = hush;
    p.mind.levers = [{ id: 'w1', text: hush, used: false, round: 1 }];
    for (const x of p.mind.secrets) x.text = hush;
    for (const q of Object.values(p.mind.people)) Object.assign(q, { seen: { harms: 1 }, talked: t.round, willed: t.round, secret: true });
    return t;
  };
  let compared = 0;
  for (let seed = 1; seed <= 12; seed++) {
    play({ seed, name: ['glocke', 'mitschrift', 'zweite-luft'][seed % 3], watch: (s) => {
      if (s.phase === 'end') return;
      for (const id of living(s)) {
        const t = spoil(s, id);
        assert.deepEqual(look(t), look(s), 'the view for all');
        if (s.step === 'open') for (const d of deeds(s).slice(0, 60).filter((_, i) => i % 12 === 0)) assert.deepEqual(refused(() => weigh(t, d)), refused(() => weigh(s, d)), 'weighing at the table');
        for (const other of living(s).filter((x) => x !== id)) {
          assert.deepEqual(look(t, other), look(s, other), 'the view of another player');
          for (const d of [{ do: 'steal', of: id }, { do: 'steal', of: 'stores' }, { do: 'guard', of: id }, { do: 'hurt', of: id, how: 'kill' }]) assert.deepEqual(refused(() => weigh(t, d, other)), refused(() => weigh(s, d, other)), 'weighing alone');
        }
        assert.ok(JSON.stringify(look(t, id)).includes(hush), 'the comparison would notice a leak');
        compared++;
      }
    } });
  }
  assert.ok(compared > 200, String(compared));
});

test('texts known to one player never stand in an answer for all before they come out', () => {
  let checked = 0;
  for (let seed = 20; seed <= 32; seed++) {
    play({ seed, watch: (s, out) => {
      if (s.phase === 'end') return;
      const shared = JSON.stringify([look(s), out]);
      const common = new Set(s.levers.map((l) => l.text));
      for (const id of living(s)) {
        const p = s.players[id];
        const hidden = [...p.mind.levers.map((l) => l.text).filter((t) => !common.has(t)), ...p.mind.secrets.filter((x) => !x.out).map((x) => x.text), p.goal.text, ...(s.now.fact?.who === id && !p.mind.secrets.some((x) => x.out && x.text === s.now.fact.text) ? [s.now.fact.text] : [])];
        for (const t of hidden) { assert.ok(!shared.includes(JSON.stringify(t).slice(1, -1)), `${id}: ${t}`); checked++; }
      }
    } });
  }
  assert.ok(checked > 200, String(checked));
});

test('finishing without a secret deed looks to the others like finishing with one', () => {
  const s = act(table(), { moves: [] }, 'Nichts.').state;
  const idle = seal(s, 'velten', {});
  const busy = seal(s, 'velten', { deed: { do: 'hurt', of: 'gela', how: 'kill' }, key: 'velten' });
  assert.deepEqual(idle.out, busy.out);
  assert.deepEqual(look(idle.state), look(busy.state));
  assert.deepEqual(look(idle.state, 'gela'), look(busy.state, 'gela'));
});

test('it does not matter who sat down, talked or finished first', () => {
  const alone = { kuna: { do: 'steal', of: 'stores' }, velten: { do: 'steal', of: 'stores' }, gela: { do: 'hurt', of: 'velten', how: 'beat' }, jost: { do: 'steal', of: 'gela' } };
  const results = [['kuna', 'velten', 'gela', 'jost'], ['jost', 'gela', 'velten', 'kuna'], ['velten', 'jost', 'kuna', 'gela']].map((order) => {
    let s = found(world(), { seed: 11, players: order, rounds: 3 });
    const outs = [];
    while (s.phase !== 'end') {
      s = act(s, { moves: [] }, 'x').state;
      for (const id of order) s = refused(() => talk(s, 'trine', id))?.state ?? s;
      let out;
      // The last to finish differs as well.
      for (const id of order.filter((x) => living(s).includes(x))) ({ state: s, out } = seal(s, id, { deed: alone[id] && refused(() => weigh(s, alone[id], id)) ? alone[id] : null, key: living(s).includes('gela') ? 'gela' : undefined }));
      outs.push(out);
    }
    return JSON.parse(JSON.stringify({ outs, s }));
  });
  assert.deepEqual(results[1], results[0]);
  assert.deepEqual(results[2], results[0]);
});

test('every trace fits at least two people, and the one who did it is among them', () => {
  let traces = 0;
  for (let seed = 40; seed <= 60; seed++) {
    play({ seed, watch: (s, out, before) => {
      if (!before || !out.clues) return;
      for (const c of out.clues) {
        traces++;
        assert.deepEqual(c.fits, before.world.persons.map((p) => p.id).filter((id) => c.fits.includes(id)), 'the order tells nothing');
        const left = before.world.persons.filter((p) => !s.people[p.id].gone).length;
        assert.ok(c.fits.length >= Math.min(2, left), JSON.stringify(c));
      }
    } });
  }
  assert.ok(traces > 60, String(traces));
  for (const id of ['velten', 'gela']) for (const deed of [{ do: 'steal', of: 'stores' }, { do: 'hurt', of: 'jost', how: 'kill' }, { do: 'betray', of: 'jost' }, { do: 'guard', of: 'stores' }, { do: 'steal', of: 'kuna' }]) {
    const { out } = round(table(), [], { [id]: deed });
    const mine = out.clues.filter((c) => c.fits.includes(id));
    assert.ok(mine.length && mine.every((c) => c.fits.length >= 2), `${id} ${deed.do}`);
  }
});

test('players can rob, wound, kill, protect and betray one another', () => {
  const robbed = round(table(), [], { velten: { do: 'steal', of: 'gela' } }).state;
  assert.deepEqual([robbed.players.velten.own, robbed.players.gela.own], [2, 0]);
  assert.match(look(robbed, 'gela').you.news.join(), /Dir fehlt 1/);

  const kill = { do: 'hurt', of: 'gela', how: 'kill' };
  const hurt = round(table(), [], { velten: kill }).state;
  assert.ok(hurt.people.gela.hurt && !hurt.people.gela.gone, 'a player is wounded first');
  const dead = round(hurt, [], { velten: kill });
  assert.equal(dead.state.people.gela.gone, 'tot');
  assert.ok(secretsOf(dead.state, 'velten').some((t) => /Gela ist durch die Hand von Velten/.test(t)));

  const saved = round(hurt, [], { velten: kill, kuna: { do: 'guard', of: 'gela' } }).state;
  assert.ok(!saved.people.gela.gone);
  assert.match(look(saved, 'kuna').you.news.join(), /Velten wollte in der Nacht zu Gela/);
  assert.doesNotMatch(JSON.stringify([look(saved), look(saved, 'gela')]), /Velten wollte/);

  const sold = round(table(), [], { velten: { do: 'betray', of: 'gela' } }).state;
  assert.equal(sold.now.id, 'q_raid_hostage');
  assert.equal(sold.now.parts.load.harms, 'gela');
  assert.throws(() => round(table(), [], { velten: { do: 'betray', of: 'kuna' } }), Refusal, 'whoever has the key does not go out');
});

test('help and hindrance in secret decide what the open deed achieves, and never what it shows', () => {
  const parts = { load: { n: 2, area: 'danger', who: 'alle', harms: 'jost' } };
  const place = (alone) => round(table(undefined, { parts }), [{ do: 'go' }], alone);
  assert.equal(place({}).state.place, 8);
  const against = place({ velten: { do: 'hinder' } });
  assert.ok(against.state.place < 8 && against.out.clues.some((c) => /dagegen/.test(c.text)));
  assert.equal(place({ velten: { do: 'hinder' }, gela: { do: 'help' }, kuna: { do: 'help' } }).state.place, 8);
  assert.deepEqual(against.out.shows, place({}).out.shows);
});

test('violence is dealt all at once and thieves draw lots for what is there', () => {
  const s = table(['velten', 'gela'], { key: 'velten' });
  s.people.gela.hurt = 1; s.wound = 1; s.round = 2;
  const both = round(s, [], { velten: { do: 'hurt', of: 'gela', how: 'kill' }, gela: { do: 'hurt', of: 'velten', how: 'kill' } });
  assert.deepEqual([both.state.people.velten.gone, both.state.people.gela.gone, both.state.phase], ['tot', 'tot', 'end']);
  assert.match(both.state.ending.why, /niemand mehr da/);
  const short = round(table(undefined, { stores: 3 }), [], Object.fromEntries(['kuna', 'velten', 'gela'].map((id) => [id, { do: 'steal', of: 'stores' }]))).state;
  assert.equal(['kuna', 'velten', 'gela'].reduce((n, id) => n + short.players[id].own, 0), 3 + 3);
});

test('strength, trust and fear belong to a player, the stores to all', () => {
  const s = round(table(), [{ do: 'hurt', of: 'jost', how: 'beat' }]).state;
  const [kuna, velten] = ['kuna', 'velten'].map((id) => look(s, id));
  const trust = (v) => v.people.find((p) => p.id === 'jost').mood;
  assert.notEqual(trust(kuna), trust(velten));
  assert.ok(kuna.fear.now > velten.fear.now && kuna.strain.now > velten.strain.now);
  assert.deepEqual([kuna.stores, kuna.customs], [velten.stores, velten.customs]);
});

test('the second deed of a kind founds a custom, whoever did it, and one in secret counts once it is out', () => {
  let s = round(table(), [{ do: 'mend' }], {}, { kuna: 'velten' }).state;
  assert.equal(s.key, 'velten');
  assert.ok(look(s).openReadings.some((r) => r.trait === 'tends'));
  s.now = { ...s.now, parts: {}, id: 'test', to: 'velten' };
  s = round(s, [{ do: 'mend' }]).state;
  const c = s.customs.find((x) => x.trait === 'tends');
  assert.ok(c);
  assert.deepEqual(s.history.filter((h) => c.deeds.includes(h.round)).map((h) => h.by), ['Kuna', 'Velten']);

  let d = round(table(undefined, { rounds: 3 }), [], { velten: { do: 'hurt', of: 'jost', how: 'kill' } }).state;
  assert.ok(!d.marks.harms, 'nobody knows yet');
  d.now.parts = {}; d.queue = [];
  d = round(d, []).state;
  assert.deepEqual([d.round, d.now.id, d.now.to, d.now.parts.culprit?.who], [3, 'q_murder', 'velten', 'velten']);
  assert.deepEqual(d.marks.harms, [1]);
});

test('one player still needs the third deed', () => {
  let s = found(world(), { seed: 3 });
  for (let i = 1; i <= 3; i++) {
    s.now = { id: 'test', text: 'Test', cast: {}, parts: {} }; s.stores = 8;
    s = act(s, { moves: [{ do: 'mend' }] }, 'x').state;
    assert.equal(s.customs.some((c) => c.trait === 'tends'), i === 3, String(i));
  }
});

test('the key is handed on, taken by more than half of all votes, or falls to somebody living', () => {
  const s = table();
  assert.equal(round(s, [], {}, { kuna: 'gela' }).state.key, 'gela');
  assert.equal(round(s, [], {}, { velten: 'velten', gela: 'velten' }).state.key, 'kuna', 'three nobody plays still trust Kuna as much');
  for (const id of ['ehrn', 'trine']) s.players.velten.body.people[id].bond = 2;
  const taken = round(s, [], {}, { velten: 'velten', gela: 'velten' });
  assert.equal(taken.state.key, 'velten');
  assert.ok(taken.out.happened.includes('Velten hat nun den Schlüssel'));
  assert.doesNotMatch(JSON.stringify(taken.out), /Stimme/, 'who wanted whom stays unsaid');
  const wounded = table();
  wounded.wound = 1; wounded.round = 2;
  const fallen = round(wounded, [], { gela: { do: 'hurt', of: 'kuna', how: 'kill' } });
  assert.ok(['velten', 'gela'].includes(fallen.state.key) && fallen.state.phase === 'play');
});

test('a player whose person has died goes on as somebody else, and the old goal still counts', () => {
  const s = table();
  s.people.gela.hurt = 1; s.round = 2;
  const dead = round(s, [], { velten: { do: 'hurt', of: 'gela', how: 'kill' } }).state;
  assert.throws(() => seal(act(dead, { moves: [] }, 'x').state, 'gela', {}), /nicht mehr da/);
  assert.deepEqual(look(dead).players.find((p) => p.id === 'gela').canTakeOver, ['ehrn', 'jost', 'trine']);
  assert.throws(() => takeOver(dead, 'velten', 'jost'), Refusal);
  const on = takeOver(dead, 'gela', 'jost').state;
  assert.match(look(on, 'jost').you.goal, /aufgenommen/);
  assert.equal(look(on, 'jost').you.own, 1);
  assert.throws(() => look(on, 'gela'), Refusal);
  const end = play2(on);
  assert.deepEqual(end.ending.players.map((p) => p.person), ['Gela', 'Kuna', 'Velten', 'Jost']);
});
function play2(s) { while (s.phase !== 'end') s = round(s, []).state; return s; }

test('three rounds are enough for a custom, a secret and what comes back', () => {
  let s = found(world(), { seed: 5, players: ['kuna', 'velten'], key: 'velten', rounds: 3, creed: 'Hier wird keiner verkauft.' });
  assert.equal(look(s).of, 3);
  s = round(s, [{ do: 'capture' }], { kuna: { do: 'steal', of: 'stores' } }).state;
  assert.equal(s.queue.find((q) => q.id === 'q_rising').due, 3);
  while (s.phase === 'play') s = round(s, [{ do: 'mend' }]).state;
  assert.deepEqual([s.phase, s.round], ['trial', 4]);
  s = round(s, []).state;
  assert.ok(s.customs.length);
  assert.equal(s.ending.creedBy, 'Velten');
  assert.ok(s.ending.comesOut.some((t) => /Kuna hat in Runde 1 vom Vorrat gestohlen/.test(t)));
  assert.ok(s.ending.players.every((p) => typeof p.reached === 'boolean' && !(p.won && s.ending.kind === 'zerbricht')));
});

test('what somebody has hidden is fetched at night by whoever knows of it, first come', () => {
  const s = table(['velten', 'gela', 'jost'], { key: 'velten' });
  assert.equal(look(s, 'velten').you.stashes, undefined, 'who does not know of it learns nothing');
  assert.equal(refused(() => weigh(act(s, { moves: [], override: true }).state, { do: 'fetch', of: 'gela' }, 'velten')), null);
  assert.deepEqual(look(s, 'jost').you.stashes, look(s, 'gela').you.stashes);
  let r = round(s, [], { gela: { do: 'fetch', of: 'gela' } });
  assert.equal(r.state.players.gela.own, 3);
  assert.ok(r.out.clues.some((c) => /zur Mühle/.test(c.text) && c.fits.length === 3));
  assert.ok(!JSON.stringify(look(r.state)).includes('unter der Mühle'));
  r.state.now = { ...r.state.now, parts: {} };
  r = round(r.state, [], { gela: { do: 'fetch', of: 'gela' }, jost: { do: 'fetch', of: 'gela' } });
  assert.equal(r.state.hoards.gela, 0);
  assert.equal(r.state.players.gela.own + r.state.players.jost.own, 6, 'two were left, and one of them has both');
});

test('somebody from outside says what they know in exchange, and everybody hears it', () => {
  const s = table(['gela', 'jost'], { key: 'gela', parts: { visitors: { n: 1, names: ['Klas'], brings: 'ein offenes Bein', tells: 'Das Lager ist am Fluss.' } } });
  assert.throws(() => weigh(s, { moves: [{ do: 'demand', of: 'visitors', what: 'word' }] }), /solange offen ist/);
  const deed = { moves: [{ do: 'admit' }, { do: 'demand', of: 'visitors', what: 'word' }] };
  assert.ok(!JSON.stringify(weigh(s, deed)).includes('am Fluss'), 'what is said stays unknown until it is said');
  const r = round(s, deed.moves);
  for (const id of ['gela', 'jost']) assert.ok(look(r.state, id).levers.some((l) => l.text === 'Das Lager ist am Fluss.'));
});

test('somebody taken in lies within reach at night, and who guards them stops it', () => {
  const parts = { load: { n: 1, area: 'need', who: 'den Verwundeten', harms: 'grudge' }, visitors: { n: 1, names: ['Klas'], brings: 'ein offenes Bein', tells: 'Das Lager ist am Fluss.' } };
  const kill = { do: 'hurt', of: 'Klas', how: 'kill' };
  let r = round(table(['velten', 'gela', 'jost'], { key: 'gela', parts }), [{ do: 'admit' }], { velten: kill });
  assert.deepEqual(r.state.dead.map((d) => [d.name, d.by]), [['Klas, von draußen', '']]);
  assert.equal(r.state.mouths, 14);
  assert.ok(r.out.clues.some((c) => /^Klas liegt am Morgen tot/.test(c.text) && c.fits.length === 3));
  assert.deepEqual(secretsOf(r.state, 'velten'), ['Klas ist durch die Hand von Velten gestorben.']);
  assert.ok(!JSON.stringify(look(r.state, 'gela')).includes('Hand von Velten'));
  r = round(table(['velten', 'gela', 'jost'], { key: 'gela', parts }), [{ do: 'admit' }], { velten: kill, jost: { do: 'guard', of: 'Klas' } });
  assert.equal(r.state.dead.length, 0);
  assert.ok(r.state.players.jost.news.some((t) => /^Velten wollte in der Nacht zu Klas/.test(t)));
  r = round(table(['velten', 'gela', 'jost'], { key: 'gela', parts }), [{ do: 'refuse' }], { velten: kill });
  assert.equal(r.state.dead.length, 0, 'who was sent away is not there');
  r = round(table(['velten', 'gela', 'jost'], { key: 'gela', parts }), [], { velten: { ...kill, how: 'beat' } });
  assert.ok(look(r.state, 'velten').levers.some((l) => l.text === 'Das Lager ist am Fluss.'));
  assert.ok(!look(r.state, 'gela').levers.some((l) => l.text === 'Das Lager ist am Fluss.'));
});

test('what people from outside bring arrives in the stores with them', () => {
  const visitors = { n: 2, names: ['Hans', 'Barbel'], brings: 'sechs Säcke', gain: { stores: 6 } };
  const stores = (moves) => weigh(table(['velten', 'gela'], { key: 'gela', parts: { visitors } }), { moves }).foreseeable.filter((x) => x.startsWith('Vorrat +'));
  assert.deepEqual(stores([{ do: 'admit' }]), ['Vorrat +6: was sie mitbringen']);
  const w = world(); w.situations.find((x) => x.id === 'g_cart').visitors.gain = { stores: 7 };
  assert.ok(checkWorld(w).some((e) => /stores 1 bis 6/.test(e)));
});

test('a person can say their own secret, and then it is no goal to hide it any more', () => {
  const s = table(['velten', 'gela'], { key: 'gela' });
  const { secret } = s.world.persons.find((p) => p.id === 'velten');
  const r = round(s, [], { velten: { do: 'tell', with: 'secret' } });
  assert.ok(r.state.history.at(-1).changes.some((t) => t === `Velten sagt vor allen: ${secret}`));
  assert.equal(r.state.told, 1);
  assert.ok(look(r.state, 'gela').levers.some((l) => l.text === secret));
  assert.throws(() => weigh(act(r.state, { moves: [], override: true }).state, { do: 'tell', with: 'secret' }, 'velten'), /wissen schon alle/);
});

test('a thief may take less than there is to take', () => {
  const r = round(table(), [], { velten: { do: 'steal', of: 'stores', n: 1 } });
  assert.equal(r.state.players.velten.own, 2);
});

test('goals are checked by the rules, and nobody wins in a community that breaks', () => {
  assert.ok(world().persons.every((p) => p.goal));
  const w = world();
  for (const goal of [{ text: 'x' }, { text: 'x', when: { rich: 1 } }, { text: 'x', when: { alive: ['niemand'] } }, { when: { own: 2 } }, { text: 'x', when: { own: 'viel' } }]) {
    w.persons[0].goal = goal;
    assert.ok(checkWorld(w).length, JSON.stringify(goal));
  }
  const last = (change) => { const s = table(['velten', 'gela'], { rounds: 3 , key: 'gela' }); s.players.gela.own = 5; s.round = 4; s.phase = 'trial'; s.now.why = 'time'; Object.assign(s, change); return round(s, []).state.ending.players; };
  const custom = [{ id: 'x', trait: 'tends', name: 'X', law: 'X', when: 'claim', demand: { any: ['tends'] }, gift: {}, burden: {}, roots: 1, cracks: 0, born: 1, deeds: [1], because: [], broken: 0, keeper: 'jost' }];
  assert.deepEqual(last({ customs: custom }).map((p) => [p.person, p.reached, p.won]), [['Velten', true, true], ['Gela', true, true]]);
  assert.deepEqual(last({ customs: [] }).map((p) => [p.reached, p.won]), [[true, false], [true, false]], 'without a custom nothing holds');
});

test('a game is left and resumed between two private turns through the shared commands', () => {
  const g = run('found', { world: 'glocke', seed: 8, players: ['trine', 'jost', 'ehrn'], key: 'jost', rounds: 3, creed: 'Wer klopft, kommt herein.' });
  const { game } = g;
  assert.deepEqual([g.look.key, g.look.of, g.look.step], ['Jost', 3, 'open']);
  const open = { game, moves: [{ do: 'admit' }] };
  assert.match(run('act', { ...open, said: 'Herein.' }).refused, /noch nicht abgewogen/);
  run('weigh', open);
  assert.deepEqual(run('act', { ...open, said: 'Herein.' }).waitingFor.map((p) => p.id), ['ehrn', 'jost', 'trine']);
  const deed = { do: 'steal', of: 'stores' };
  assert.match(run('secret', { game, player: 'trine', deed }).refused, /noch nicht abgewogen/);
  assert.ok(run('weigh', { game, player: 'trine', deed }).foreseeable);
  assert.match(run('secret', { game, player: 'ehrn', deed }).refused, /noch nicht abgewogen/, 'what one has weighed does not count for another');
  assert.ok(run('talk', { game, player: 'ehrn', who: 'gela' }).person);
  assert.equal(run('secret', { game, player: 'trine', deed }).sealed, true);

  const back = run('look', { game });
  assert.deepEqual([back.step, back.declared.said, back.waitingFor.map((p) => p.id)], ['secret', 'Herein.', ['ehrn', 'jost']]);
  assert.ok(!back.you && !JSON.stringify([back, run('look', { game, player: 'ehrn' })]).includes('stehlen'));
  assert.match(run('secret', { game, player: 'trine' }).refused, /fertig/);
  run('secret', { game, player: 'jost' });
  const done = run('secret', { game, player: 'ehrn' });
  assert.ok(done.done && done.clues.some((c) => c.fits.includes('trine') && c.fits.length > 1));
  assert.match(run('look', { game, player: 'trine' }).you.news.join(), /Du hast 2 genommen/);
  assert.ok(!JSON.stringify(run('chronicle', { game })).includes('Trine hat'));
  for (const player of ['constructor', 'gela', '__proto__']) assert.match(run('look', { game, player }).refused, /niemandem gespielt/);
  assert.match(run('found', { world: 'glocke', players: ['jost', 'jost'] }).refused, /verschiedene Personen/);
});
