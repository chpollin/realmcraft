// One set of commands for every harness: the MCP server and the command line
// both call run(). Games are single JSON files under games/, written only here.

import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES, Refusal, act, checkWorld, found, look, propose, record, seal, takeOver, talk, trace, weigh, VERBS, FLAGS, WHENS } from './core/game.js';
import { GAMES } from '../shared/games.mjs';
import { GOALS } from './core/goals.js';
import { TRAITS, EFFECTS } from './core/traits.js';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ID = /^[a-z0-9][a-z0-9-]{0,60}$/;

/** The instructions with every name the commands accept, the same for both entrances. */
export const guide = () => `${readFileSync(join(HERE, 'guide.md'), 'utf8')}\n## Referenz\n\nBefehle: ${COMMAND_NAMES.filter((n) => !TABLE_ONLY.includes(n)).join(', ')}\n\n${JSON.stringify(REFERENCE, null, 1)}`;

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

function worlds() {
  const files = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => readJson(join(dir, f))) : []);
  // Beside the ready ones stand those the player has made in the browser.
  return [...files(join(HERE, 'worlds')), ...files(join(GAMES, 'worlds')).map((f) => f.world)];
}

function pathOf(id) {
  if (!ID.test(id)) throw new Refusal('Eine Spielkennung besteht aus Kleinbuchstaben, Ziffern und Bindestrichen.');
  return join(GAMES, `${id}.json`);
}

function games() {
  if (!existsSync(GAMES)) return [];
  return readdirSync(GAMES).filter((f) => f.endsWith('.json')).map((f) => ({ id: f.slice(0, -5), at: statSync(join(GAMES, f)).mtimeMs })).sort((a, b) => b.at - a.at);
}

function load(id) {
  const chosen = id ?? games()[0]?.id ?? (() => { throw new Refusal('Es gibt noch kein Spiel. Mit found beginnen.'); })();
  const path = pathOf(chosen);
  if (!existsSync(path)) throw new Refusal(`Das Spiel „${chosen}“ gibt es nicht. Vorhanden: ${games().map((g) => g.id).join(', ') || 'keines'}`);
  let file;
  try { file = readJson(path); } catch { throw new Refusal(`Die Datei des Spiels „${chosen}“ ist beschädigt. Vorhanden: ${games().map((g) => g.id).join(', ')}`); }
  if (file.state.rules !== RULES) throw new Refusal(`Dieses Spiel wurde nach anderen Regeln begonnen (Fassung ${file.state.rules}, jetzt ${RULES}).`);
  return { id: chosen, file };
}

// Written to a temporary file and renamed, so a crash leaves the old game whole.
// On Windows a rename onto a file another process is reading fails briefly.
function save(id, file) {
  mkdirSync(GAMES, { recursive: true });
  const path = pathOf(id);
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify({ ...file, rev: file.rev + 1 }, null, 1)}\n`);
  for (let i = 0; ; i++) {
    try { renameSync(tmp, path); return; } catch (err) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(err.code) || i >= 20) { unlinkSync(tmp); throw err; }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15);
    }
  }
}

/** Runs `change` on a game while no other process can change it. */
function withGame(id, change) {
  const first = load(id);
  const lock = `${pathOf(first.id)}.lock`;
  // A command takes milliseconds, so a lock older than ten seconds was left by a crash.
  if (existsSync(lock) && Date.now() - statSync(lock).mtimeMs > 10_000) unlinkSync(lock);
  let fd;
  try { fd = openSync(lock, 'wx'); } catch { throw new Refusal('Das Spiel wird gerade von einem anderen Fenster geändert. Gleich noch einmal versuchen.'); }
  try {
    const { file } = load(first.id);
    const { file: next, out } = change(file);
    save(first.id, next);
    return { game: first.id, ...out };
  } finally {
    closeSync(fd);
    unlinkSync(lock);
  }
}

const canon = (deed) => JSON.stringify([deed?.moves ?? null, Boolean(deed?.override), deed?.against ?? []]);
const openDeed = ({ moves, override, against }) => ({ moves, ...(override ? { override } : {}), ...(against?.length ? { against } : {}) });

// Several players share one game file. What one of them weighs alone is kept
// apart, so it neither counts for another player nor shows that it happened.
const aloneOf = (f, player) => (Object.hasOwn(f.alone ?? {}, player ?? '') ? f.alone[player] : []);

const COMMANDS = {
  worlds({ template, world } = {}) {
    if (template) return worldTemplate();
    if (world) {
      const w = worlds().find((x) => x.id === world) ?? (() => { throw new Refusal(`Diese Welt gibt es nicht. Vorhanden: ${worlds().map((x) => x.id).join(', ')}`); })();
      return { id: w.id, title: w.title, role: w.role, opening: w.opening, hook: w.hook ?? '', ...(w.hookTable ? { hookTable: w.hookTable } : {}), persons: w.persons.map((p) => ({ id: p.id, name: p.name, is: p.is, ...(p.people ? { people: p.people } : {}) })), ...(w.peoples ? { peoples: w.peoples } : {}), ...(w.laws ? { laws: w.laws.map((x) => x.law) } : {}), ...(w.lore ? { lore: w.lore } : {}), then: 'Erzähle opening und hook. Was in lore steht, gilt in jeder Erzählung. Die Antwort auf die letzte Frage geht wörtlich als creed an found.' };
    }
    return { worlds: worlds().map((w) => ({ id: w.id, title: w.title, pitch: w.pitch, role: w.role })), games: games().slice(0, 10).map((g) => { const s = readJson(pathOf(g.id)).state; return { id: g.id, title: s.world.title, round: s.round, phase: s.phase }; }), own: 'Eine eigene Welt aus einem Satz: worlds mit template: true zeigt, was sie braucht.' };
  },
  found({ world, creed, creedTraits, seed, role, rounds, players, key } = {}) {
    const w = typeof world === 'string' ? worlds().find((x) => x.id === world) ?? (() => { throw new Refusal(`Diese Welt gibt es nicht. Vorhanden: ${worlds().map((x) => x.id).join(', ')}`); })() : world;
    const problems = checkWorld(w);
    if (problems.length) throw new Refusal(`Die Welt ist noch nicht spielbar: ${problems.join('; ')}`);
    const state = found(w, { seed: seed ?? randomInt(1, 2 ** 31), creed, creedTraits, role, rounds, players, key });
    let id = w.id.slice(0, 50);
    for (let i = 2; existsSync(pathOf(id)); i++) id = `${w.id.slice(0, 50)}-${i}`;
    save(id, { rev: 0, begun: new Date().toISOString(), weighed: [], state });
    return { game: id, opening: w.opening, look: look(state) };
  },
  // Without a player this is what everybody may see, so a game can be opened again at any point.
  look({ game, player } = {}) { const g = load(game); return { game: g.id, ...look(g.file.state, player) }; },
  talk({ game, who, player }) {
    return withGame(game, (f) => {
      const r = talk(f.state, who, player);
      return { file: { ...f, state: r.state, ...(player ? { alone: { ...f.alone, [player]: [] } } : { weighed: [] }) }, out: r.out };
    });
  },
  weigh({ game, player, deed: secret, ...rest }) {
    if (player) return withGame(game, (f) => ({ out: weigh(f.state, secret, player), file: { ...f, alone: { ...f.alone, [player]: [...aloneOf(f, player), JSON.stringify(secret)].slice(-20) } } }));
    const deed = openDeed(rest);
    return withGame(game, (f) => ({ out: weigh(f.state, deed), file: { ...f, weighed: [...new Set([...f.weighed, canon(deed)])].slice(-20) } }));
  },
  act({ game, said, ...rest }) {
    const deed = openDeed(rest);
    return withGame(game, (f) => {
      // The player must have been able to hear the consequences of exactly this deed.
      if (!f.weighed.includes(canon(deed))) throw new Refusal('Diese Tat wurde seit der letzten Änderung noch nicht abgewogen. Erst weigh mit denselben moves, der spielenden Person die Folgen erzählen, dann act.');
      if (typeof said !== 'string' || !said.trim()) throw new Refusal('said fehlt: die Tat in den eigenen Worten der spielenden Person.');
      const r = act(f.state, deed, said.trim());
      return { file: { ...f, state: r.state, weighed: [], alone: {} }, out: r.out };
    });
  },
  /** One player's moment alone at the screen ends, with a deed or without one. */
  secret({ game, player, deed, key }) {
    return withGame(game, (f) => {
      if (deed && !aloneOf(f, player).includes(JSON.stringify(deed))) throw new Refusal('Diese heimliche Tat wurde noch nicht abgewogen. Erst weigh mit player und derselben deed.');
      const r = seal(f.state, player, { deed: deed ?? null, key });
      return { file: { ...f, state: r.state, alone: r.out.done ? {} : { ...f.alone, [player]: [] } }, out: r.out };
    });
  },
  takeover({ game, player, as }) { return withGame(game, (f) => { const r = takeOver(f.state, player, as); return { file: { ...f, state: r.state }, out: r.out }; }); },
  propose({ game, reading }) { return withGame(game, (f) => { const r = propose(f.state, reading); return { file: { ...f, state: r.state, weighed: [] }, out: r.out }; }); },
  trace({ game, custom }) { return trace(load(game).file.state, custom); },
  record({ game, round, text }) { return withGame(game, (f) => { const r = record(f.state, round, text); return { file: { ...f, state: r.state }, out: r.out }; }); },
  chronicle({ game } = {}) {
    const { id, file: { state: s } } = load(game);
    return { game: id, world: s.world.title, creed: s.creed.text, opening: s.opening ?? '', rounds: s.history.map((h) => ({ round: h.round, situation: h.situation, ...(h.by ? { by: h.by, clues: h.clues } : {}), said: h.said, shows: h.traits.map((t) => TRAITS[t].noun), happened: h.changes, told: h.told })), ending: s.ending };
  },
};

const COMMAND_NAMES = Object.keys(COMMANDS);
// A game master who tells the story to one person has no use for these.
const TABLE_ONLY = ['secret', 'takeover'];

/** Result of a command, or { refused } when the rules do not allow it. */
export function run(name, args = {}) {
  if (!Object.hasOwn(COMMANDS, name)) return { refused: `Unbekannter Befehl. Möglich: ${COMMAND_NAMES.join(', ')}` };
  try {
    return COMMANDS[name](args ?? {});
  } catch (err) {
    if (err instanceof Refusal) return { refused: err.message };
    throw err;
  }
}

function worldTemplate() {
  const noun = { nom: 'das Licht', acc: 'das Licht', dat: 'dem Licht' };
  return {
    howTo: 'Eine Welt aus dem Satz der spielenden Person ableiten, dieses Objekt füllen und an found als world übergeben. Vier bis sieben Personen, jede mit eigenem Interesse. Zusammen sollen ihre likes möglichst viele Züge abdecken, und zu jedem like soll jemand den Gegenzug mögen. situations ist optional, der allgemeine Vorrat an Lagen reicht aus. Wer eigene schreibt, folgt dem Beispiel und lässt weg, was in der Lage nicht vorkommt.',
    world: {
      id: 'kleinbuchstaben-und-bindestriche', title: 'nennt etwas, dem man begegnen kann', role: 'wer du bist und warum gerade du', unit: 'Name einer Runde, etwa Schicht oder Abend',
      opening: 'fünf bis acht Sätze: was man wahrnimmt, was fehlt, was seltsam ist', names: { stores: noun, place: noun, outsiders: { nom: 'die von drüben', dat: 'denen von drüben' } },
      peoples: [{ name: 'optional, bis vier Völker: Name', is: 'wie sie leben, was sie glauben, was sie von den anderen trennt' }],
      laws: [{ name: 'optional, bis drei Gesetze, die von Anfang an gelten und sich brechen lassen', law: 'der Satz, wie ihn die Leute sagen', when: 'wann es gilt, eine Lage wie in whens', demand: { any: ['eine oder zwei Haltungen, oder statt any not'] }, gift: { bond: 1 }, burden: { need: 1 }, keeper: 'optional: id' }],
      lore: ['optional, bis zehn Sätze: was in dieser Welt wahr ist und nur erzählt wird'],
      start: { stores: '3 bis 10', place: '3 bis 8', mouths: '6 bis 18' },
      hook: 'die Szene, bevor das Spiel beginnt: zwei Personen wollen Gegensätzliches, und eine fragt dich am Ende, was das hier werden soll', hookTable: 'optional, für ein Spiel zu mehreren: dieselbe Szene in der dritten Person. {key} steht für die Person mit dem Schlüssel, und am Ende steht dieselbe Frage', omen: { before: ['optional: ein bis fünf Sätze über dasselbe Zeichen. Es kündigt an, dass in der nächsten Runde jemand kommt, um zu töten'], death: 'optional: was geschieht, wenn jemand stirbt' }, deadly: 'true, wenn Wunden und Hunger schnell töten sollen', hunger: '0 bis 2: so viel Vorrat verschwindet zusätzlich je Runde',
      persons: [{ id: 'kurz', name: 'Name', pronoun: 'sie, er oder ein anderes', is: 'wer die Person ist, mit einem eigenen Detail', people: 'optional: Name eines Volkes', ties: { andere_id: 'Verhältnis, etwa Bruder' }, likes: ['zwei bis drei Haltungen'], hates: ['ein bis drei Züge'], skills: { need: '0 bis 2', danger: '0 bis 2' }, voice: 'wie sie spricht', secret: 'was sie nur bei Vertrauen erzählt', hoard: 'optional, für ein Spiel zu mehreren: { n: 1 bis 6, where: wo es liegt, etwa „unter der Mühle“, trail: welche Spur am Morgen zu sehen ist, knownBy: [ids] } für Vorrat, den secret erwähnt', goal: { text: 'optional, für ein Spiel zu mehreren: was sie am Ende erreicht haben will', when: Object.fromEntries(Object.entries(GOALS).map(([k, g]) => [k, g.form])) } }],
      situations: [{ id: 'eigene_id', first: 'true bei der einen Lage, mit der es beginnt', alone: 'true, wenn der Text verrät, was nur eine Person weiß. Dann kommt die Lage nur im Spiel für eine Person vor', weight: 3, min: 1, max: 10, cast: { a: 'id einer Person', b: 'low' }, text: 'Was geschieht, mit {a} und {b}.', load: { n: 3, area: 'need oder danger', who: 'für wen', harms: 'a' }, visitors: { n: 2, brings: 'wen oder was sie mitbringen', names: ['optional: ihre Namen'], tells: 'optional: was sie über das Lager draußen wissen' }, culprit: { who: 'a', deed: 'hat was getan' }, fact: { text: 'was nur die spielende Person weiß', sting: 'all oder a' }, claim: { who: 'b', what: 'was verlangt wird', gain: { danger: -1 } }, hidden: { by: 'b', text: 'was nur b weiß und die Lage verändert' } }],
      trialParts: { culprit: 'hat was getan (Satzteil nach dem Namen)', claim: 'was verlangt wird (Satzteil)', fact: 'was in der Prüfung nur die spielende Person weiß' },
      trial: 'die letzte Lage, mit {a} und {b} auf verschiedenen Seiten',
    },
    traits: Object.fromEntries(Object.entries(TRAITS).map(([k, v]) => [k, v.noun])),
  };
}

export const REFERENCE = { verbs: VERBS, flags: FLAGS, whens: WHENS, effects: Object.keys(EFFECTS), traits: Object.fromEntries(Object.entries(TRAITS).map(([k, v]) => [k, v.noun])) };
