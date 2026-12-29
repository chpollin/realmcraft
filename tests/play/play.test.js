import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const GAMES = mkdtempSync(join(tmpdir(), 'realmcraft-play-'));
Object.assign(process.env, { REALMCRAFT_GAMES: GAMES, REALMCRAFT_LLM: 'fake' });
const { serve } = await import('../../play/server.mjs');
const { START, createTable, checkStrokes, moveStyle, named, rowsOf, tidy } = await import('../../play/table.mjs');
const { parseAnswer, promptOf } = await import('../../shared/llm.mjs');
const { KIT } = await import('../../play/kit.mjs');
const { fake } = await import('../../play/prompts/fake.mjs');

let server;
before(async () => { server = await serve({ port: 0 }); });
after(async () => { await server.close(); rmSync(GAMES, { recursive: true, force: true }); });

const world = JSON.parse(readFileSync(new URL('../../game/worlds/glocke.json', import.meta.url), 'utf8'));
const stateOf = (id) => JSON.parse(readFileSync(join(GAMES, `${id}.json`), 'utf8')).state;
const post = async (command, body) => { const r = await fetch(`${server.url}api/${command}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
const get = async (path) => (await fetch(server.url + path)).json();
const tell = async (id) => (await fetch(`${server.url}api/tell?id=${id}`)).text();
const THREE = { world: 'glocke', players: ['kuna', 'velten', 'gela'], key: 'kuna', rounds: 3, creed: 'Niemand soll hungern.' };

/** Everything the rules keep from the table: secrets, goals, what one person alone knows or has been told. */
function hiddenOf(id) {
  const s = stateOf(id);
  if (s.phase === 'end') return [];
  const open = new Set((s.table?.levers ?? s.levers).map((l) => l.text));
  const aloud = JSON.stringify([s.history.map((h) => h.changes), s.now.text]);
  const minds = Object.values(s.players ?? {}).flatMap((p) => [p.goal.text, ...p.news, ...(p.mind ? [...p.mind.levers.map((l) => l.text), ...p.mind.secrets.map((x) => x.text)] : [])]);
  return [...new Set([...world.persons.map((p) => p.secret), ...minds, s.now.hidden?.text, s.now.fact?.text])].filter((t) => t && !open.has(t) && !aloud.includes(t));
}
function assertSilent(id, said, where) { for (const t of hiddenOf(id)) assert.ok(!JSON.stringify(said).includes(JSON.stringify(t).slice(1, -1)), `${where} gives away: ${t}`); }

/** Plays until the end and collects what everybody at the screen could see. */
async function playOut(id, nights, onRound = () => {}) {
  let { view } = await get(`api/game?id=${id}`);
  for (let i = 0; view.phase !== 'end' && i < 12; i++) {
    for (const p of view.players) if (p.canTakeOver?.length) ({ view } = await post('takeover', { game: id, player: p.id, as: p.canTakeOver[0].id }));
    const said = await post('say', { game: id, text: view.scene.open.some((o) => o.part === 'load') && view.stores.now > 1 ? 'Wir geben einen Sack' : 'nichts' });
    let deed = said;
    if (said.kind !== 'weighed') deed = await post('say', { game: id, text: 'nichts' });
    assert.equal(deed.kind, 'weighed');
    let r = await post('do', { game: id, token: deed.token });
    assertSilent(id, [said, deed, r], 'the open deed');
    if (!view.solo) {
      for (const p of r.view.players.filter((x) => !x.gone)) {
        const { me } = await post('alone', { game: id, player: p.id });
        assert.equal(me.canSecret, true);
        const night = await post('say', { game: id, player: p.id, text: nights[p.id] ?? 'nichts' });
        r = await post('seal', { game: id, player: p.id, token: night.token });
        assert.ok(!r.refused, r.refused);
        assertSilent(id, r, 'seal');
      }
    }
    ({ view } = r);
    const told = await tell(r.tell);
    assert.ok(told.length > 20);
    assertSilent(id, [told, await get(`api/style?game=${id}`), await get(`api/game?id=${id}`)], 'what is told');
    assert.equal((await get(`api/game?id=${id}`)).view.last.told, told);
    await onRound(r);
  }
  return view;
}

test('three players play a whole game, and no answer for all gives a secret away', async () => {
  const { view } = await post('new', THREE);
  assert.deepEqual([view.phase, view.step, view.solo, view.key.name, view.players.length], ['play', 'open', false, 'Kuna', 3]);
  assertSilent(view.game, view, 'the first view');
  assert.equal(view.you, undefined);
  const aloud = await post('say', { game: view.game, text: 'Ich rede mit Trine' });
  assert.deepEqual([aloud.kind, aloud.who.name], ['reply', 'Trine']);
  assertSilent(view.game, [aloud, await tell(aloud.tell)], 'an answer at the table');
  const talk = await post('say', { game: view.game, text: 'Ich rede mit Trine', player: 'velten' });
  assert.deepEqual([talk.kind, talk.talksLeft], ['talk', 0]);
  assert.ok((await tell(talk.tell)).includes('Trine'));
  const more = await post('say', { game: view.game, text: 'Ich rede mit Trine', player: 'velten', with: 'trine' });
  assert.deepEqual([more.kind, more.learned], ['talk', []], 'a talk goes on without costing another');
  assert.ok((await post('say', { game: view.game, text: 'Ich rede mit Jost', player: 'velten' })).refused);
  assertSilent(view.game, await get(`api/game?id=${view.game}`), 'the view after a private talk');

  const end = await playOut(view.game, { gela: 'Ich nehme etwas vom Vorrat', velten: 'Ich wache beim Vorrat' });
  assert.equal(end.phase, 'end');
  assert.equal(end.ending.goals.length >= 3, true);
  assert.equal(end.ending.way.length, end.last.round);
  assert.equal(end.ending.way[0].said, 'Wir geben einen Sack');
  const last = await tell(end.ending.tell);
  assert.ok(last.length > 20);
  assert.equal(await tell(end.ending.tell), last, 'a telling can be read again');
});

test('what the LLM receives for all is public, and what it receives for one is that person’s', async () => {
  const llm = fake();
  const asked = [];
  const table = createTable({ ...llm, json: (task, input) => { asked.push([task, input]); return llm.json(task, input); }, stream: (task, input) => { asked.push([task, input]); return llm.stream(task, input); } });
  const { game } = (await table.new(THREE)).view;
  const check = () => { for (const [task, input] of asked.splice(0)) if (!input.you && !input.alone && task !== 'ending') assertSilent(game, input, `the call ${task}`); };
  for (let i = 0; i < 3 && table.view(game).phase !== 'end'; i++) {
    const here = (id) => !table.view(game).people.find((p) => p.id === id).gone;
    if (here('gela') && here('jost')) await table.say({ game, player: 'gela', text: 'Ich rede mit Jost' });
    await table.say({ game, text: 'Was sagt ihr dazu?' });
    check();
    const { token } = await table.say({ game, text: 'nichts' });
    table.do({ game, token });
    for (const id of ['kuna', 'velten', 'gela']) {
      if (!here(id)) continue;
      const night = await table.say({ game, player: id, text: id === 'gela' ? 'Ich nehme etwas vom Vorrat' : 'nichts' });
      const mine = asked.at(-1)[1];
      assert.equal(mine.you.id, id);
      for (const p of world.persons) if (p.id !== id) assert.ok(!JSON.stringify(mine).includes(p.secret), `${id} is asked with the secret of ${p.id}`);
      table.seal({ game, player: id, token: night.token });
    }
    await table.style(game);
    const round = asked.find(([task]) => task === 'round')[1];
    assert.ok(!JSON.stringify(round).includes('passt zu'), 'the teller does not know whom a trace fits');
    check();
  }
});

test('one person plays a whole game', async () => {
  const { view } = await post('new', { world: 'mitschrift', rounds: 3, creed: 'Niemand soll frieren.' });
  assert.deepEqual([view.solo, view.key, view.players.length], [true, null, 0]);
  assert.equal(view.you.talksLeft, 2);
  assert.deepEqual(stateOf(view.game).creed.traits, ['feeds_need']);
  const talk = await post('say', { game: view.game, text: `Ich rede mit ${view.people[0].name}` });
  assert.equal(talk.kind, 'talk');
  const end = await playOut(view.game, {});
  assert.deepEqual([end.phase, end.ending.goals.length], ['end', 0]);
  assert.ok((await post('say', { game: view.game, text: 'nichts' })).refused);
});

test('a game goes on after the server was started again, also between two private turns', async () => {
  const { view } = await post('new', THREE);
  const { token } = await post('say', { game: view.game, text: 'nichts' });
  await post('do', { game: view.game, token });
  await post('seal', { game: view.game, player: 'velten' });
  const first = await get(`api/game?id=${view.game}`);
  await server.close();
  server = await serve({ port: 0 });
  assert.deepEqual(await get(`api/game?id=${view.game}`), first);
  assert.deepEqual([first.view.step, first.view.waitingFor, first.view.declared.said], ['secret', ['kuna', 'gela'], 'nichts']);
  const listed = (await get('api/start')).games.find((g) => g.id === view.game);
  assert.deepEqual([listed.players, listed.of], [['Kuna', 'Velten', 'Gela'], 3]);
  await post('seal', { game: view.game, player: 'kuna' });
  const r = await post('seal', { game: view.game, player: 'gela' });
  const told = await tell(r.tell);
  await server.close();
  server = await serve({ port: 0 });
  assert.equal(await tell(r.tell), told, 'the telling of a round is kept');
});

test('a token carries out one weighed deed once and not after a change', async () => {
  const { view: { game } } = await post('new', { world: 'glocke', rounds: 3, creed: 'Ruhe.' });
  const one = await post('say', { game, text: 'Wir geben einen Sack' });
  const two = await post('say', { game, text: 'Wir geben zwei Säcke' });
  assert.ok((await post('do', { game, token: one.token })).refused, 'another deed was weighed since');
  await post('say', { game, text: 'Ich rede mit Gela' });
  assert.ok((await post('do', { game, token: two.token })).refused, 'somebody was asked since');
  const three = await post('say', { game, text: 'Wir geben zwei Säcke' });
  const [a, b] = await Promise.all([post('do', { game, token: three.token }), post('do', { game, token: three.token })]);
  assert.equal([a, b].filter((r) => r.refused).length, 1, 'a second click does nothing');
  assert.equal(stateOf(game).history.length, 1);
  assert.ok((await post('do', { game, token: 'erfunden' })).refused);
});

test('the token of one player is of no use to another', async () => {
  const { view: { game } } = await post('new', THREE);
  await post('do', { game, token: (await post('say', { game, text: 'nichts' })).token });
  const { token } = await post('say', { game, player: 'gela', text: 'Ich nehme etwas vom Vorrat' });
  assert.ok((await post('seal', { game, player: 'velten', token })).refused);
  assert.ok((await post('do', { game, token })).refused);
  assert.ok(!(await post('seal', { game, player: 'gela', token })).refused);
  assert.ok((await post('say', { game, player: 'gela', text: 'nichts' })).refused, 'whoever is finished is finished');
});

test('a no is a sentence without names of the rules', async () => {
  const { view: { game } } = await post('new', THREE);
  const no = [
    await post('say', { game, text: '' }), await post('say', { game, text: 'x'.repeat(700) }), await post('say', { game, text: 'Wir haben einen gefangen, bestraft ihn' }), await post('say', { game, text: 'Kuna gewährt das' }),
    await post('say', { game, player: 'gela', text: 'Ich nehme etwas vom Vorrat' }), await post('say', { game, player: 'jost', text: 'nichts' }), await post('alone', { game, player: 'trine' }), await post('seal', { game, player: 'gela' }),
    await post('takeover', { game, player: 'gela', as: 'jost' }), await post('new', { ...THREE, players: ['kuna'] }), await post('new', { ...THREE, key: 'trine' }), await post('new', { ...THREE, world: 'nirgends' }), await post('new', { ...THREE, creed: ' ' }), await post('say', { game: '../savegame', text: 'nichts' }), await post('do', {}),
  ];
  for (const [i, r] of no.entries()) {
    assert.equal(r.status, 200, `${i}`);
    if (i === 2) continue;
    assert.equal(typeof r.refused, 'string', `${i}: ${JSON.stringify(r)}`);
    assert.doesNotMatch(r.refused, /\b(takeover|punish|grant|culprit|claim|moves|weigh|trine,)\b|_/, r.refused);
  }
  assert.equal((await post('say', { game, text: 'unverständlich' })).kind, 'unclear');
  assert.equal((await post('say', { game, text: 'Ich rede mit Velten' })).kind, 'unclear', 'nobody speaks for a person somebody plays');
});

test('an answer to a question keeps the sentence that was asked about', async () => {
  const { game } = (await post('new', { ...THREE, players: [] })).view;
  assert.equal((await post('say', { game, text: 'unverständlich' })).kind, 'unclear');
  const { token } = await post('say', { game, text: 'genau, nichts' });
  await post('do', { game, token });
  assert.equal(stateOf(game).history[0].said, 'unverständlich. genau, nichts');
  assert.equal((await post('say', { game, text: 'unverständlich' })).kind, 'unclear');
  await post('do', { game, token: (await post('say', { game, text: 'nichts' })).token });
  assert.equal(stateOf(game).history[1].said, 'nichts', 'a new sentence stands alone');
});

test('the LLM may repair moves once', async () => {
  const llm = fake();
  let calls = 0;
  const table = createTable({ ...llm, json: async (task, input) => (task !== 'deed' ? llm.json(task, input) : ++calls === 1 ? { kind: 'deed', moves: [{ do: 'punish', how: 'work' }] } : (assert.ok(input.refused), { kind: 'deed', moves: [], understood: 'Es bleibt, wie es ist. {moves: w1}' })) });
  const { game } = (await table.new(THREE)).view;
  const said = await table.say({ game, text: 'Bestraft ihn' });
  assert.equal(calls, 2);
  assert.equal(said.understood, 'Nichts tun.', 'a sentence with names of the rules is replaced');
  calls = 0;
  const stubborn = createTable({ ...llm, json: async () => { calls++; return { kind: 'deed', moves: [{ do: 'punish', how: 'work' }] }; } });
  await assert.rejects(stubborn.say({ game, text: 'Bestraft ihn' }), (err) => !/punish|culprit/.test(err.message));
  assert.equal(calls, 2);
});

test('the game goes on when nothing can be told', async () => {
  const llm = fake();
  const table = createTable({ ...llm, json: async (task, input) => { if (task !== 'deed') throw new Error('away'); return llm.json(task, input); }, async* stream() { throw new Error('away'); } });
  const quiet = console.error;
  console.error = () => {};
  try {
    const { game } = (await table.new({ world: 'glocke', rounds: 3, creed: 'Brot.' })).view;
    const r = table.do({ game, token: (await table.say({ game, text: 'Wir geben zwei Säcke' })).token });
    let told = '';
    for await (const part of table.tell(r.tell)) told += part;
    assert.match(told, /Vorrat −2/);
    assert.ok((await table.style(game)).style.paper);
  } finally { console.error = quiet; }
});

/** A plain request, because fetch does not let a test lie about its host. */
const raw = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, no) => {
  const { port } = new URL(server.url);
  const req = request({ host: '127.0.0.1', port, path, method, headers }, (res) => { let t = ''; res.on('data', (d) => { t += d; }); res.on('end', () => ok({ status: res.statusCode, headers: res.headers, body: t })); });
  req.on('error', no);
  req.end(body);
});

test('only the own page on this computer reaches the game', async () => {
  const { host } = new URL(server.url);
  const json = { 'Content-Type': 'application/json' };
  assert.equal((await raw('/api/start', { headers: { Host: 'evil.example' } })).status, 403);
  assert.equal((await raw('/api/start', { headers: { Host: host, Origin: 'http://evil.example' } })).status, 403);
  assert.equal((await raw('/api/start', { headers: { Host: host, 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  assert.equal((await raw('/api/start', { headers: { Host: host, Origin: `http://${host}` } })).status, 200);
  assert.equal((await raw('/api/new', { method: 'POST', headers: { Host: host, 'Content-Type': 'text/plain' }, body: '{}' })).status, 415);
  assert.equal((await raw('/api/new', { method: 'POST', headers: { Host: host, ...json }, body: '{' })).status, 400);
  assert.equal((await raw('/api/new', { method: 'POST', headers: { Host: host, ...json }, body: JSON.stringify({ creed: 'x'.repeat(20_000) }) })).status, 413);
  assert.equal((await raw('/api/new', { headers: { Host: host } })).status, 404);
  for (const path of ['/../server.mjs', '/%2e%2e/server.mjs', '/..%2f..%2fpackage.json', '/..%5c..%5cpackage.json', '/js/../../README.md', '/C:/Windows/win.ini', '/.env', '/%00', '/%E0%A4%A']) {
    const r = await raw(path, { headers: { Host: host } });
    assert.ok([400, 404].includes(r.status), `${path}: ${r.status}`);
  }
  const { headers } = await raw('/api/start', { headers: { Host: host } });
  assert.match(headers['content-security-policy'], /default-src 'none'/);
  assert.equal(headers['x-content-type-options'], 'nosniff');
  assert.equal((await raw('/api/tell?id=../../package', { headers: { Host: host } })).status, 404);
});

test('rows are few, different and lead with what matters most', () => {
  const rows = rowsOf({
    foreseeable: ['Vorrat −2: gegeben an die in Not', 'Es reicht für den Verwundeten', 'Gela ist tot, getötet', 'Du gibst aus dem Eigenen', '„Die Tafel“ hat einen Riss', 'Es reicht nicht: 1 von 3', 'Velten geht'],
    atRoundEnd: ['Vorrat −1: was hereinkommt und was alle verbrauchen'], unsure: ['Ob Jost wirklich geht, weißt du nicht. Das Absehbare gilt nur, wenn es so ist.', 'Was jemand von euch heimlich dazu tut oder dagegen, weiß noch niemand.'],
    breaks: [{ name: 'Die Tafel', law: 'Alles steht an der Wand.', broken: false }], wouldBecomeCustom: { name: 'Die Reihe', law: 'Es wird gelost, und du stehst auf der Liste.', gives: ['a'], costs: ['b'] },
    wouldOpenReadings: ['wegsehen', 'befehlen'], keeps: [], effort: { needed: 3, given: 1 }, strength: { spent: 3, of: 3 }, vote: null, reactions: [{ person: 'Kuna', mood: 'eher dagegen', because: ['verachtet: Gewalt antun'] }],
  }, { name: 'Kuna', strain: 2 });
  assert.equal(rows.length, 6);
  assert.equal(new Set(rows.map((r) => r.text)).size, 6);
  assert.deepEqual(rows.slice(0, 3), [
    { k: '-', text: 'Gela ist tot, getötet' }, { k: '-', text: '„Die Tafel“ bekommt einen Riss', note: 'Alles steht an der Wand.' },
    { k: '', text: 'Daraus wird ein Gesetz: Es wird gelost, und du stehst auf der Liste', note: '„Die Reihe“ bindet von da an alle. Das bringt: a. Das kostet: b.' },
  ]);
});

test('hunger stands before all other costs', () => {
  const rows = rowsOf({ foreseeable: ['Vorrat −2: gegeben an die in Not', 'Du gibst aus dem Eigenen'], atRoundEnd: ['Es reicht nicht für alle', 'Zwei sterben daran'], unsure: [], breaks: [], keeps: [], effort: { needed: 0, given: 0 }, strength: { spent: 0, of: 3 }, vote: null, reactions: [] }, { name: 'Gela', strain: 0 });
  assert.equal(rows[0].text, 'Zwei sterben, weil es nicht für alle reicht');
  assert.equal(rows.filter((r) => /reicht nicht für alle/.test(r.text)).length, 0);
});

test('in the words of the rules the one who acts has a name', () => {
  assert.equal(named('Du bist verletzt und kannst vorerst nichts mehr selbst tun', 'Kuna'), 'Kuna ist verletzt und kann vorerst nichts mehr selbst tun');
  assert.equal(named('In 3 von 10 Fällen kommst du nicht heil zurück. Du bist schon verletzt und würdest es nicht überleben.', 'Kuna'), 'In 3 von 10 Fällen kommt Kuna nicht heil zurück. Kuna ist schon verletzt und würde es nicht überleben.');
  assert.equal(named('Du setzt dich über die Abstimmung hinweg', 'Kuna'), 'Kuna setzt sich über die Abstimmung hinweg');
  assert.equal(named('Für Velten heißt das: Alle vertrauen dir weniger als vorher', 'Gela'), 'Für Velten heißt das: Alle vertrauen Velten weniger als vorher');
  assert.equal(named('Du stirbst', ''), 'Du stirbst');
  assert.equal(named('Alle reden davon: Du warst es.', 'Kuna'), 'Alle reden davon: Du warst es.');
});

test('the drawing changes in steps, stays legible and turns dark only when asked twice', () => {
  const start = { ...START, negative: 0 };
  const wild = moveStyle(start, { wild: 99, pressure: 'x', paper: [0, 0, 0], bottom: 5 });
  assert.ok(wild.style.wild > start.wild && wild.style.wild < .5);
  assert.equal(wild.style.pressure, start.pressure);
  assert.ok(wild.style.paper[0] > .85);
  assert.equal('bottom' in wild.style, false);
  let now = { style: start, wanted: 0 };
  for (let i = 0; i < 20; i++) now = moveStyle(now.style, { paper: [.3, .3, .3], graphite: [.5, .5, .5] });
  assert.ok(now.style.paper[1] - now.style.graphite[1] > .3);
  const dark = { negative: 1, paper: [.08, .11, .12], graphite: [.86, .9, .85] };
  const once = moveStyle(start, dark, 0);
  assert.deepEqual([once.style.negative, once.wanted, once.style.paper], [0, 1, start.paper]);
  const twice = moveStyle(once.style, dark, once.wanted);
  assert.deepEqual([twice.style.negative, twice.style.paper], [1, dark.paper]);
  const { negative, ...plain } = start;
  assert.deepEqual(moveStyle(plain, dark, 1).style, plain, 'a drawing that cannot be dark stays light');
  assert.equal(moveStyle(start, null).style, start);
  assert.equal('medium' in moveStyle(start, { medium: 'pen', wash: 1 }, 1).style, false, 'the first version stays with its pencil');
  assert.equal(checkStrokes([[[0, 0]], 'x', [[1, 'a']]]), null);
  assert.deepEqual(checkStrokes([[[-99, 0], [5.555, 40]]]), [[[-30, 0], [5.6, 30]]]);
});

test('text of the LLM is set in German type, and prompts are complete', () => {
  assert.equal(tidy('**Gela** sagt: "Nein" – und geht.'), 'Gela sagt: „Nein“, und geht.');
  assert.deepEqual(parseAnswer('```json\n{"kind":"talk"}\n```'), { kind: 'talk' });
  assert.throws(() => parseAnswer('nein'));
  for (const f of readdirSync(new URL('../../play/prompts/', import.meta.url)).filter((x) => x.endsWith('.md'))) {
    const t = promptOf(f.slice(0, -3), KIT);
    assert.doesNotMatch(t, /\{\{|undefined/, f);
    assert.ok(t.length < 20_000, 'fits on a command line of Windows');
  }
});
