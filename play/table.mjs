// The course of a game at one screen. Words of the players become commands of
// game/session.js, results become views, rows and tellings. The rules decide,
// the LLM only translates, speaks and tells, and for each call it receives what
// the person or the table it speaks to may know, nothing else.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from '../game/session.js';
import { GAMES } from '../shared/games.mjs';
import { VERBS, NIGHT, bondWord } from '../game/core/game.js';
import { applies, demandText } from '../game/core/customs.js';
import { partKeys } from '../game/core/state.js';
import { TRAITS, effectText } from '../game/core/traits.js';
import { START, checkStrokes, moveStyle } from '../shared/style.mjs';
import { createWorlds, shown } from './worlds.mjs';

/** A no of the rules or a sentence that was not understood. The page shows it to the player. */
export class Refused extends Error { constructor(message, more) { super(message); this.more = more; } }
export { START, checkStrokes, moveStyle };
const refuse = (message, more) => { throw new Refused(message, more); };

const WORLDS = fileURLToPath(new URL('../game/worlds', import.meta.url));
// A folder of its own, because session.js takes every JSON file beside the games for a game.
const SIDE = join(GAMES, 'table');
const WORDS = 600;
// A world may be told at length.
const WORLD_WORDS = 4000;
const TELLINGS = 200;
const STYLE_WAIT = 45_000;

const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} und ${names.at(-1)}`);
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const upper = (t) => t && t[0].toUpperCase() + t.slice(1);

// Words that must not reach a player.

const NAMES = new RegExp(`\\b(${[...Object.keys(VERBS), ...Object.keys(NIGHT), ...Object.keys(TRAITS), 'weigh', 'act', 'found', 'talk', 'override', 'moves', 'takeover', 'propose', 'who', 'how', 'what', 'with', 'of', 'to', 'by', 'aim', 'self', 'needy', 'visitors', 'captives', 'culprit', 'stores', 'load', 'claim', 'fact', 'due', 'players', 'rounds'].join('|')})\\b|\\b[wsv]\\d+\\b|[{}<>\`]|[a-z]_[a-z]`);
const inner = (t) => NAMES.test(t);

/** German typography for text of the LLM. A prefix that ends between two words stays a prefix of the result. */
export const tidy = (t) => t.replace(/[*#`]+/g, '').replace(/\s+[–—-]\s+/g, ', ').replace(/(^|[\s(„])"/g, '$1„').replace(/"/g, '“').replace(/”/g, '“').replace(/[ \t]+/g, ' ').replace(/,\s*,/g, ',');

/** What the rules refuse, in words a player can use. */
function sayNo(message) {
  if (/^Höchstens \d+ Züge/.test(message)) return 'Für all das reicht die Zeit nicht. Was ist am wichtigsten?';
  return inner(message) ? 'So geht das in dieser Lage nicht. Sag es anders, oder lass etwas davon weg.' : message;
}

/** The rules write for a game master. On the page the same facts stand in plainer words. */
const plainer = (t) => t
  .replace(/: gegeben an die in Not$/, ': das gebt ihr her').replace(/(−\d): was hereinkommt und was alle verbrauchen$/, '$1: was alle verbrauchen').replace(/(\+\d): was hereinkommt und was alle verbrauchen$/, '$1: was hereinkommt')
  .replace(/^Gebrochen: /, 'Versprochen und nicht gehalten: ').replace(/^(\S+(?: \S+)?) geht$/, '$1 geht mit');

/** In what the rules say, „du“ is whoever acts. At a table of several that person has a name. */
export function named(raw, holder) {
  // What has come out about somebody else speaks to that person.
  const name = raw.match(/^Für (.{1,40}?) heißt das: /)?.[1] ?? holder;
  const t = plainer(raw);
  if (!name || /^(Versprochen|Alle reden|Unter Schmerzen|Daraus ist ein Brauch)|sagt vor allen:/.test(t)) return t;
  return t
    .replace(/\bDafür fehlt dir die Kraft.*?\)/, `Dafür fehlt ${name} die Kraft, sie kommt mit der Zeit zurück`)
    .replace(/\b(weißt|wirst) du nicht\b/g, (_, v) => (v === 'weißt' ? 'weiß niemand' : 'wird niemand'))
    .replace(/\bwas du über ihr Lager weißt\b/g, 'was ihr über ihr Lager wisst')
    .replace(/\b(D|d)u setzt dich\b/g, `${name} setzt sich`)
    .replace(/\bDu bist schon verletzt und würdest\b/g, `${name} ist schon verletzt und würde`)
    .replace(/\bDu bist verletzt und kannst\b/g, `${name} ist verletzt und kann`)
    .replace(/\bstirbst dann\b/g, 'stirbt dann').replace(/\bdu wirst verletzt\b/g, `${name} wird verletzt`)
    .replace(/\b[Dd]u (bist|gibst|gehst|kommst|stirbst|hast|sagst|kannst|willst)\b/g, (_, v) => `${name} ${THIRD[v]}`)
    .replace(/\b(bist|gibst|gehst|kommst|stirbst|hast|kannst|wirst|würdest) du\b/g, (_, v) => `${THIRD[v]} ${name}`)
    .replace(/\b[Aa]uf deine Bitte hin\b/g, `auf Bitte von ${name}`).replace(/\bdurch dich selbst\b/g, `durch ${name}`)
    .replace(/\b([Dd])ein (Wort|Versprechen)\b/g, (_, d, w) => `${d === 'D' ? 'Das' : 'das'} ${w} von ${name}`).replace(/\bdein Einfall\b/g, `der Einfall von ${name}`)
    .replace(/\b[Dd]eine Wunde\b/g, `die Wunde von ${name}`)
    .replace(/\b(dir|dich)\b/g, name).replace(/\b[Dd]u\b/g, name);
}
const THIRD = { bist: 'ist', gibst: 'gibt', gehst: 'geht', kommst: 'kommt', stirbst: 'stirbt', hast: 'hat', sagst: 'sagt', kannst: 'kann', willst: 'will', wirst: 'wird', würdest: 'würde' };

// What a deed would do, in few rows.

const LOSS = /^Vorrat −|Schaden|\(−|verletzt|krank|stirb|\btot\b|abgeben|weigert|Angst|fürchtet|Groll draußen wächst|merkt man sich|nicht vergessen|ohne Antwort|sagt niemand|keine Antwort|nimmt \d|Gebrochen|übel|zur Rede|Verschwiegen|sagst nicht|verhunger|nutzt sich ab|reicht nicht|bringt es nichts|muss gehen|kein Platz|gemeinsamen Vorrat|essen mit|kommt es heraus|Arbeit fehlt|setzt sich über|setzt dich über|sinkt um|Brunnen/;
const DEATH = /stirb(t|st)\b|\bist tot\b|liegen? tot|sind tot|am Morgen tot/;

export function rowsOf(w, { name = '', strain = 0, night = false, last = false } = {}) {
  const rows = [];
  // A law is quoted as it stands, and „du“ in it is whoever reads it.
  const add = (rank, k, t, note = '', law = false) => { const x = (law ? t : named(t, name)).replace(/\.$/, ''); if (x && !rows.some((r) => r.text === x)) rows.push({ rank, k, text: x, ...(note ? { note: law ? note : named(note, name) } : {}) }); };
  const broken = (w.breaks ?? []).map((c) => c.name);
  for (const c of w.breaks ?? []) add(1, '-', c.broken ? `„${c.name}“ zerbricht daran` : `„${c.name}“ bekommt einen Riss`, c.law, true);
  const born = w.wouldBecomeCustom;
  if (born) add(2, '', `Daraus wird ein Gesetz: ${born.law}`, `„${born.name}“ bindet von da an alle. Das bringt: ${list(born.gives)}. Das kostet: ${list(born.costs)}.`, true);
  for (const t of w.atRoundEnd ?? []) {
    if (/endet$|^Damit stirb/.test(t)) add(0, '-', t);
    else if (/reicht nicht für alle/.test(t)) { if (!w.atRoundEnd.some((x) => /sterben daran/.test(x))) add(1, '-', t); } else if (/sterben daran/.test(t)) add(0, '-', t.replace(' daran', ', weil es nicht für alle reicht'));
    else if (/nutzt sich ab/.test(t)) add(7, '-', t);
  }
  const { needed, given, raisedBy } = w.effort ?? {};
  if (needed > given) add(3, '-', `Es reicht nicht: ${given} von ${needed}`, raisedBy ? `Schwerer wird es durch ${list(raisedBy.map((x) => `„${x}“`))}.` : '');
  for (const t of w.foreseeable ?? []) {
    if (/^Es reicht nicht: |^\S+( \S+)? (geht|hilft)$/.test(t) || broken.some((n) => t.startsWith(`„${n}“`))) continue;
    const plain = t.replace(/^Der Aufwand steigt um (\d)$/, 'Was ansteht, gelingt eher (+$1)').replace(/^Der Aufwand sinkt um (\d)$/, 'Was ansteht, misslingt eher (−$1)');
    if (/^Es bleib(t eine Spur|en Spuren)/.test(t)) add(7, '?', t);
    // The rules name first what a secret deed is done for.
    else if (night && t === w.foreseeable[0]) add(0, DEATH.test(t) ? '-' : '+', plain);
    else if (DEATH.test(t)) add(0, '-', plain);
    else if (/^(Es reicht für|Die Gefahr ist gebannt)/.test(t)) add(4, '+', plain);
    else add(LOSS.test(t) ? 5 : 8, LOSS.test(t) ? '-' : '+', plain);
  }
  for (const t of w.unsure ?? []) add(/heimlich dazu tut/.test(t) ? 12 : /stirb|heil|verletzt/.test(t) ? 3 : 6, '?', t.replace(/ Das Absehbare gilt nur, wenn es so ist\.$/, '').replace(/ Vorausgesetzt ist hier, dass die Abstimmung gelingt\.$/, ''));
  if (w.vote) add(6, '?', [w.vote.yes?.length ? `Dafür: ${list(w.vote.yes)}` : '', w.vote.no?.length ? `Dagegen: ${list(w.vote.no)}` : ''].filter(Boolean).join('. '));
  if (w.strength?.spent > strain) add(w.strength.spent >= 3 ? 4 : 9, '-', w.strength.spent >= 3 ? 'Danach ist keine Kraft mehr übrig' : `Das kostet Kraft, danach ${w.strength.spent === 2 ? 'bleibt 1' : `bleiben ${3 - w.strength.spent}`} von 3`);
  for (const [mood, k] of [['eher dagegen', '-'], ['eher dafür', '+'], ['zwiespältig', '?']]) {
    const who = (w.reactions ?? []).filter((r) => r.mood === mood);
    if (who.length) add(7, k, `${list(who.map((r) => r.person))} ${who.length > 1 ? 'sind' : 'ist'} ${mood}`, [...new Set(who.flatMap((r) => r.because))].slice(0, 2).join(', '));
  }
  for (const n of w.keeps ?? []) add(10, '+', `„${n}“ wird gehalten`);
  if (w.wouldOpenReadings?.length && !last) add(11, '?', `Geschieht es noch einmal, kann daraus ein Gesetz werden: ${w.wouldOpenReadings.slice(0, 2).join(' oder ')}`);
  if (w.omen) add(9, '-', w.omen);
  return rows.filter((r) => r.rank < 12).sort((a, b) => a.rank - b.rank).slice(0, 6).map(({ rank, ...r }) => r);
}

// A text that is still being written.

class Telling {
  text = '';
  done = false;
  #wake = [];
  push(part) { this.text += part; this.#ring(); }
  end() { this.done = true; this.#ring(); }
  #ring() { for (const f of this.#wake.splice(0)) f(); }
  async* [Symbol.asyncIterator]() {
    for (let at = 0; ;) {
      if (at < this.text.length) { const part = this.text.slice(at); at = this.text.length; yield part; } else if (this.done) return;
      else await new Promise((ok) => { this.#wake.push(ok); });
    }
  }
}

export function createTable(llm, { artist } = {}) {
  const made = createWorlds(llm, { artist });
  /** Deeds that were weighed and can be carried out, each for one use. */
  const tokens = new Map();
  const tellings = new Map();
  const changes = new Map();

  // Files.

  const sidePath = (id) => join(SIDE, `${id}.json`);
  const emptySide = () => ({ style: START, wanted: 0, signs: [], talks: {}, recent: {}, declared: '', end: '' });
  function readSide(id) {
    try { return { ...emptySide(), ...JSON.parse(readFileSync(sidePath(id), 'utf8')) }; } catch { return emptySide(); }
  }
  function writeSide(id, change) {
    const side = readSide(id);
    change(side);
    mkdirSync(SIDE, { recursive: true });
    writeFileSync(sidePath(id), `${JSON.stringify(side, null, 1)}\n`);
  }

  const rule = (name, args) => { const r = run(name, args); if (r.refused) refuse(sayNo(r.refused)); return r; };
  const stateOf = (id) => JSON.parse(readFileSync(join(GAMES, `${id}.json`), 'utf8')).state;
  /** What may be seen, for all or for one player, and the state the ids and counts are taken from. */
  function open(id, player) {
    if (typeof id !== 'string' || !id) refuse('Welches Spiel?');
    const look = rule('look', { game: id, ...(player ? { player } : {}) });
    return { look, s: stateOf(id) };
  }
  const nameOf = (s, id) => s.world.persons.find((p) => p.id === id)?.name ?? '';
  const holder = (s) => (s.players ? nameOf(s, s.key) : '');
  const seated = (s, id) => Boolean(s.players) && typeof id === 'string' && Object.hasOwn(s.players, id);
  const one = (s, id) => (id ? { id, name: nameOf(s, id) } : null);

  function mayPlay(s, player) {
    if (!seated(s, player)) refuse('Diese Person spielt niemand.');
    if (s.phase === 'end') refuse('Die Geschichte ist zu Ende.');
    if (s.people[player].gone) refuse(`${nameOf(s, player)} ist nicht mehr da. Such dir jemand anderen aus.`);
  }

  // Views.

  function openTexts(look, s) {
    const who = nameOf(s, s.now?.to) || '';
    const say = (t) => named(t, who);
    const texts = (look.open ?? []).map((o) => {
      switch (o.part) {
        case 'load': {
          const soft = o.ifShort[0]?.startsWith('wenn niemand');
          const harm = (soft ? o.ifShort.slice(2) : o.ifShort).map(say);
          return `${o.area === 'danger' ? 'Gefahr' : 'Hilfe'} für ${o.for}: Dafür braucht es ${o.need}.${soft ? ' Wenn niemand etwas tut, trifft es andere und nicht euch.' : ''}${harm.length ? ` Reicht es nicht, dann: ${list(harm)}.` : ''}`;
        }
        case 'visitors': { const { names, n } = s.now.parts.visitors; return `Was wird aus ${names?.length === n && n < 3 ? list(names) : n === 1 ? 'dem Menschen von draußen' : `den ${['zwei', 'drei', 'vier', 'fünf', 'sechs'][n - 2] ?? n} von draußen`}? Wer ${n === 1 ? 'diesen Menschen' : 'sie'} hereinlässt, bekommt: ${o.brings}.`; }
        case 'culprit': return `${nameOf(s, o.who)} ${o.deed}.`;
        case 'fact': return `Das weißt nur du: ${o.onlyYouKnow}`;
        case 'claim': return `${nameOf(s, o.who)} will: ${o.wants}.${o.wouldMean.length ? ` Das hieße: ${list(o.wouldMean)}.` : ''}`;
        case 'promise': return `Heute ist ein Versprechen fällig, an ${o.to}: ${o.what}. Es zu halten kostet ${say(o.cost)}.`;
        default: return '';
      }
    });
    const parts = texts.map((t, i) => ({ part: look.open[i].part, text: t }));
    return look.already?.length ? [...parts, { part: 'already', text: `${look.already.map((t) => named(t, who).replace(/\.$/, '')).join('. ')}.` }] : parts;
  }

  const lastOf = (s) => {
    const h = s.history.at(-1);
    return h && { round: h.round, ...(h.by ? { by: h.by } : {}), said: h.said, happened: h.changes.map((t) => named(t, h.by)), clues: (h.clues ?? []).map((c) => ({ text: c.text, says: c.says })), told: h.told };
  };

  function meOf(id, player) {
    const { look, s } = open(id, player);
    const you = look.you ?? {};
    return {
      ...(player ? { id: player, name: you.name, is: look.role, secret: you.secret, goal: you.goal, own: you.own, news: you.news } : { name: 'du', is: look.role }),
      ...((you.onlyYouKnow ?? s.now?.parts.fact?.text) ? { onlyYouKnow: you.onlyYouKnow ?? s.now.parts.fact.text } : {}),
      known: look.levers.map((l) => l.text), yourSecrets: (look.yourSecrets ?? []).map((x) => x.text), ...(you.stashes ? { stashes: you.stashes.map((x) => `${upper(x.where)} ${x.left === 1 ? 'liegt noch 1' : x.left ? `liegen noch ${x.left}` : 'liegt nichts mehr'}. Wer davon weiß, kann es in der Nacht holen.`) } : {}), strength: { now: 3 - look.strain.now, of: 3 }, wounded: Boolean(look.wounded), talksLeft: look.talksLeft,
      people: look.people.filter((p) => !p.player && !p.gone).map((p) => ({ id: p.id, name: p.name, mood: p.mood })),
      ...(player ? { canSecret: s.step === 'secret' && !you.done, done: Boolean(you.done) } : {}),
    };
  }

  function endingOf(id, s) {
    const e = s.ending;
    return {
      outcome: e.kind, title: `Die Gemeinschaft ${e.kind}`, why: [e.why],
      goals: (e.players ?? []).map((p) => ({ name: p.person, goal: p.goal, reached: p.reached })),
      fates: e.fates.map((f) => ({ name: f.person, text: f.fate })), comesOut: e.comesOut ?? [],
      way: e.path.map((h) => ({ round: h.round, ...(h.by ? { by: h.by } : {}), said: h.said })), creed: e.creed, tell: `${id}.end`,
    };
  }

  /** What everybody at the screen may see. With several players nothing private enters this object. */
  function view(id) {
    const { look, s } = open(id);
    const side = readSide(id);
    const end = s.phase === 'end';
    const secret = s.step === 'secret' && !end;
    const cast = Object.values(s.now?.cast ?? {});
    return {
      game: look.game ?? id, world: { id: s.world.id, title: s.world.title, unit: s.world.unit, outsiders: s.world.names.outsiders.nom, drawn: made.drawn(s.world.id), peoples: s.world.peoples ?? [], lore: s.world.lore ?? [] }, solo: !s.players,
      phase: s.phase, step: secret ? 'secret' : 'open', round: s.round, of: s.rounds,
      key: s.players ? one(s, s.key) : null, to: s.players && s.now ? one(s, s.now.to) : null,
      players: s.world.persons.filter((p) => seated(s, p.id)).map((p) => {
        const { gone } = s.people[p.id];
        const free = gone && !end ? s.world.persons.filter((x) => !seated(s, x.id) && !s.people[x.id].gone) : [];
        return { id: p.id, name: p.name, is: p.is, done: Boolean(s.seals[p.id]), ...(gone ? { gone, ...(free.length ? { canTakeOver: free.map((x) => ({ id: x.id, name: x.name, is: x.is })) } : {}) } : {}) };
      }),
      scene: {
        id: s.now?.id ?? 'end', text: s.now?.text ?? '', where: s.world.situations?.find((x) => x.id === s.now?.id)?.where ?? '', ...(look.omen ? { omen: look.omen } : {}), ...(look.because ? { because: look.because } : {}),
        // Somebody may have a part in the scene that its text does not name, and that is not for all to know.
        cast: [...new Set(cast)].filter((x) => s.now.text.includes(nameOf(s, x))), open: openTexts(look, s),
      },
      stores: { name: s.world.names.stores.nom, sign: s.world.names.stores.sign ?? '', now: s.stores, eachRound: look.stores?.eachRound ?? 0 }, place: { name: s.world.names.place.nom, sign: s.world.names.place.sign ?? '', now: s.place, of: 8 }, mouths: s.mouths, grudge: s.grudge,
      strength: { name: holder(s) || 'du', now: 3 - s.strain, of: 3 },
      people: s.world.persons.map((p) => {
        const q = s.people[p.id];
        return { id: p.id, name: p.name, is: p.is, ...(seated(s, p.id) ? { player: true } : { mood: bondWord(q.bond ?? 0) }), ...(q.gone ? { gone: q.gone } : {}), ...((p.id === s.key ? s.wound || q.hurt : q.hurt) ? { hurt: true } : {}), ...(p.ties ? { ties: Object.entries(p.ties).map(([k, v]) => `${v} (${nameOf(s, k)})`) } : {}) };
      }),
      captives: s.captives.filter((c) => !c.fate).map((c) => ({ name: c.name })), dead: s.dead.map((d) => ({ name: d.name, how: d.how, round: d.round })),
      customs: s.customs.filter((c) => !c.broken).map((c) => ({ id: c.id, name: c.name, law: c.law, demands: demandText(c), gives: effectText(c.gift), costs: effectText(c.burden), from: c.deeds, roots: c.roots, cracks: c.cracks, ...(c.keeper ? { keeper: nameOf(s, c.keeper) } : {}), appliesNow: Boolean(s.now) && applies(c, partKeys(s.now.parts), false) })),
      known: (look.levers ?? []).map((l) => l.text), promises: (look.promises ?? []).map((p) => ({ to: p.to, what: p.what, due: p.due })),
      ...(secret ? { declared: { said: s.declared.said, understood: side.declared || look.declared.moves.map((t) => named(t, holder(s))).join(', ') } } : {}),
      waitingFor: secret ? look.waitingFor.map((x) => x.id) : [],
      ...(s.history.length ? { last: lastOf(s) } : {}), ...(!s.players && !end ? { you: meOf(id) } : {}),
      style: side.style, signs: side.signs, ...(end ? { ending: endingOf(id, s) } : {}),
    };
  }

  // Tellings.

  /** Begins to write at once, so that the page finds text when it asks. Without the LLM the facts stand in. */
  function tellIt(id, task, input, instead, then) {
    const telling = new Telling();
    tellings.set(id, telling);
    while (tellings.size > TELLINGS) tellings.delete(tellings.keys().next().value);
    (async () => {
      let raw = '';
      let sent = '';
      const flush = (t) => { const next = tidy(t); if (next.startsWith(sent) && next.length > sent.length) { telling.push(next.slice(sent.length)); sent = next; } };
      try {
        for await (const part of llm.stream(task, input)) {
          raw += part;
          // Up to the last whole word, so that a dash or a quotation mark is seen with what surrounds it.
          flush(raw.slice(0, Math.max(0, raw.search(/\s\S*$/))).replace(/[\s,–—-]+$/, ''));
        }
        flush(raw.trim());
      } catch (err) { console.error(`${task}: ${err.message}`); }
      if (!telling.text) telling.push(instead);
      try { then?.(telling.text); } catch (err) { console.error(err); }
      telling.end();
    })();
    return id;
  }

  /** What is true in this world without any rule: its peoples and what they believe. */
  const lore = (w) => ({ storesAre: w.names.stores.nom, ...(w.peoples ? { peoples: w.peoples } : {}), ...(w.lore ? { beliefs: w.lore } : {}) });
  const of = (p) => (p.people ? { people: p.people } : {});

  /** What the teller of a round receives. All of it was seen by everybody at the table. */
  const roundFacts = (s, h, more = {}) => ({
    several: Boolean(s.players), world: s.world.opening, ...lore(s.world), ...earlier(s, h.round), scene: h.situation, ...(h.by ? { actor: h.by } : {}), said: h.said, happened: h.changes.map((t) => named(t, h.by)), // Whom a trace fits is left out, because a teller who knows it points at somebody.
    clues: (h.clues ?? []).map((c) => c.text),
    newCustom: h.customs.born ? { law: h.customs.born.law, appears: h.customs.born.appears ?? '', voice: h.customs.born.voice, line: h.customs.born.line } : null,
    broken: h.customs.breached.map((c) => ({ law: c.law, broken: c.broken })),
    people: s.world.persons.map((p) => ({ name: p.name, pronoun: p.pronoun, is: p.is, ...of(p), ...(seated(s, p.id) ? { played: true } : {}), ...(s.people[p.id].gone ? { gone: s.people[p.id].gone } : {}) })), ...more,
  });
  const plain = (facts) => facts.filter((t) => !/^Vorrat [+−]\d: was hereinkommt/.test(t)).slice(0, 5).map((t) => `${t.replace(/\.$/, '')}.`).join(' ') || 'Es ist nichts geschehen, was jemand hätte aufschreiben wollen.';

  const tellRound = (id, s, h, more) => tellIt(`${id}.r${h.round}`, 'round', roundFacts(s, h, more), plain(h.changes.map((t) => named(t, h.by))), (t) => run('record', { game: id, round: h.round, text: t }));

  function tellEnd(id, s) {
    const e = s.ending;
    const facts = {
      several: Boolean(s.players), opening: s.world.opening, ...lore(s.world), outcome: e.kind, why: e.why, creed: e.creed, ...(e.creedBy ? { creedBy: e.creedBy } : {}), creedShown: e.creedShown, creedReversed: e.creedReversed,
      lastRound: roundFacts(s, s.history.at(-1)).happened, fates: e.fates, players: e.players ?? [], captives: e.captives ?? [], comesOut: e.comesOut ?? [], dead: e.dead, customs: e.customs.map((c) => ({ law: c.law, broken: Boolean(c.broken) })),
      way: e.path.map((h) => ({ round: h.round, ...(h.by ? { by: h.by } : {}), said: h.said })), people: s.world.persons.map((p) => ({ name: p.name, pronoun: p.pronoun, is: p.is })),
    };
    return tellIt(`${id}.end`, 'ending', facts, `${e.why} ${(e.comesOut ?? []).join(' ')}`.trim(), (t) => writeSide(id, (x) => { x.end = t; }));
  }

  /** A text by its id. The tellings of rounds and of the end can be read again after a restart. */
  function tell(key) {
    if (typeof key !== 'string') return null;
    if (tellings.has(key)) return tellings.get(key);
    const [, id, r, n] = key.match(/^([a-z0-9][a-z0-9-]*)\.(r|end)(\d*)$/) ?? [];
    if (!id || !existsSync(join(GAMES, `${id}.json`))) return null;
    const s = stateOf(id);
    const h = r === 'r' ? s.history.find((x) => x.round === Number(n)) : null;
    const told = r === 'r' ? h?.told : s.phase === 'end' && readSide(id).end;
    if (told) { const t = new Telling(); t.push(told); t.end(); return t; }
    if (r === 'r' ? !h : s.phase !== 'end') return null;
    return tellings.get(h ? tellRound(id, s, h) : tellEnd(id, s));
  }

  // How the drawing changes.

  /** One call after a round for style, sign and reading. It knows only what everybody has seen, and its failure is silent. */
  async function change(id, before) {
    const { look, s } = open(id);
    const side = readSide(id);
    const h = s.history.at(-1);
    const bare = s.customs.filter((c) => !c.broken && !side.signs.some((x) => x.custom === c.id)).at(-1);
    const facts = {
      world: s.world.title, round: h.round, of: s.rounds, said: h.said, happened: h.changes.map((t) => named(t, h.by)), customs: look.customs?.map((c) => c.law) ?? [], fear: look.fear?.means, dead: s.dead.length, captives: look.captives?.length ?? 0, stores: s.stores, place: s.place,
      style: side.style, start: START, ...(bare ? { sign: { name: bare.name, law: bare.law } } : {}),
      ...(look.openReadings?.length ? { openReadings: look.openReadings.map((o) => ({ trait: o.trait, shown: o.shown, readings: o.readings.map((r) => ({ name: r.name, law: r.wouldBecome })) })), people: look.people.filter((p) => !p.gone && !p.player).map((p) => ({ id: p.id, name: p.name, is: p.is })), deeds: s.history.map((x) => x.said) } : {}),
    };
    const got = await llm.json('change', facts);
    writeSide(id, (x) => {
      Object.assign(x, moveStyle(x.style, got.style, x.wanted));
      const strokes = bare && checkStrokes(got.sign);
      if (strokes && !x.signs.some((y) => y.custom === bare.id)) x.signs.push({ custom: bare.id, strokes });
    });
    // A reading changes what the next deed would mean, so it comes too late once a deed has been weighed.
    const now = stateOf(id);
    if (got.reading && facts.openReadings && now.round === before.round && now.step === before.step && ![...tokens.values()].some((t) => t.game === id)) run('propose', { game: id, reading: got.reading });
  }

  async function style(id) {
    open(id);
    let timer;
    await Promise.race([changes.get(id), new Promise((ok) => { timer = setTimeout(ok, STYLE_WAIT); })]);
    clearTimeout(timer);
    const side = readSide(id);
    return { style: side.style, signs: side.signs };
  }

  // After a deed.

  function happened(id, before, out, deed) {
    const { s } = open(id);
    const h = s.history.at(-1);
    const name = h.by ?? '';
    dropTokens(id);
    writeSide(id, (x) => { x.recent = {}; x.declared = ''; });
    const reactions = out.reactions.filter((r) => r.change !== 'zwiespältig' || r.because.length).map((r) => {
      const why = r.because.map((t) => named(t, name)).join(', ');
      return `${r.person} ${r.change === 'näher' ? `steht ${name || 'dir'} näher als vorher` : r.change === 'ferner' ? `rückt von ${name || 'dir'} ab` : 'ist zwiespältig'}${why ? ` (${why})` : ''}`;
    });
    const born = s.customs.filter((c) => c.born === h.round && !before.customs.some((x) => x.id === c.id));
    const result = {
      round: h.round, said: h.said, happened: h.changes.map((t) => named(t, name)), clues: lastOf(s).clues, reactions,
      born: born.map((c) => ({ name: c.name, law: c.law, appears: s.world.names.custom ?? '' })), broken: s.customs.filter((c) => c.broken === h.round).map((c) => c.name),
      ...(out.omen ? { omen: out.omen } : {}), deaths: s.dead.slice(before.dead.length).filter((d) => d.round === h.round).map((d) => d.name),
    };
    const told = tellRound(id, s, h, { deed, reactions, ...(out.omen ? { omen: out.omen } : {}) });
    if (s.phase === 'end') tellEnd(id, s);
    else {
      const job = change(id, s).catch((err) => console.error(`change: ${err.message}`)).finally(() => { if (changes.get(id) === job) changes.delete(id); });
      changes.set(id, job);
      llm.warm?.(s.players ? ['deed', 'night', 'person', 'round'] : ['deed', 'person', 'round']);
    }
    return { result, view: view(id), tell: told };
  }

  const dropTokens = (game, player) => { for (const [k, t] of tokens) if (t.game === game && (player === undefined || t.player === player)) tokens.delete(k); };
  /** Taken out before it is used, so a second click finds nothing. */
  function takeToken(token, game, player) {
    const t = tokens.get(token);
    if (!t || t.game !== game || t.player !== player) refuse('Das gilt nicht mehr, weil sich inzwischen etwas geändert hat. Sag noch einmal, was geschehen soll.');
    tokens.delete(token);
    return t;
  }

  // Words.

  /** What the translator needs of a look, without what it could only be confused by. */
  const sceneFor = (look, s) => ({
    scene: s.now.text, ...(look.already?.length ? { already: look.already } : {}), open: look.open, stores: look.stores.now, place: look.place.now,
    people: look.people.map(({ id, name, pronoun, is, player, gone, hurt }) => ({ id, name, pronoun, is, ...(player ? { player } : {}), ...(gone ? { gone } : {}), ...(hurt ? { hurt } : {}) })),
    ...(look.guests ? { guests: look.guests.map((g) => g.name) } : {}), ...(look.captives ? { captives: look.captives.map((c) => c.name) } : {}), customs: look.customs.map((c) => c.law), knowledge: look.levers, ...(look.yourSecrets ? { yourSecrets: look.yourSecrets } : {}), ...(look.promises.length ? { promises: look.promises } : {}),
  });

  const remember = (id, seat, said, reply, asked) => writeSide(id, (x) => { x.recent[seat] = [...(x.recent[seat] ?? []), { said, reply, ...(asked ? { asked } : {}) }].slice(-4); });

  async function say({ game, text: words, player, with: partner }) {
    const said = text(words);
    if (!said) refuse('Es steht noch nichts da.');
    if (said.length > WORDS) refuse('Das ist zu lang für einen Augenblick. Sag es kürzer.');
    const { look, s } = open(game, player);
    if (s.phase === 'end') refuse('Die Geschichte ist zu Ende.');
    if (player !== undefined) { mayPlay(s, player); if (s.seals[player]) refuse(`${nameOf(s, player)} ist für diese Runde fertig.`); }
    else if (s.step === 'secret') refuse('Was heute offen geschieht, ist schon gesagt. Jetzt ist jede Person einmal allein.');
    const seat = player ?? '';
    const pending = [...tokens.values()].find((t) => t.game === game && t.player === player);
    const task = player ? 'night' : 'deed';
    const ask = {
      ...sceneFor(look, s), ...(s.history.length ? { earlier: s.history.map((h) => h.situation) } : {}), words: said, several: Boolean(s.players), ...(player ? { you: { id: player, ...look.you }, mayAct: s.step === 'secret', ...(s.step === 'secret' ? { declared: view(game).declared.understood } : {}) } : s.players ? { actor: one(s, s.key) } : {}), trial: s.phase === 'trial',
      ...(text(partner) ? { talkingTo: partner } : {}), recent: readSide(game).recent[seat] ?? [], ...(pending ? { pending: { said: pending.said, moves: pending.deed?.moves ?? pending.deed } } : {}),
    };
    let got = await llm.json(task, ask);
    const still = () => { const now = stateOf(game); if (now.round !== s.round || now.phase !== s.phase || now.step !== s.step || (player && now.seals[player])) refuse('Inzwischen ist schon etwas geschehen. Sag es noch einmal.'); };
    still();
    let answer = settle(got);
    if (answer.no) {
      got = await llm.json(task, { ...ask, tried: got.moves ?? got.move ?? null, refused: answer.no });
      still();
      answer = settle(got);
      if (answer.no) { const t = sayNo(answer.no); remember(game, seat, said, t); refuse(named(t, player ? '' : holder(s))); }
    }
    return answer;

    /** Turns what the LLM made of the words into an answer, or into { no } when the rules refuse the moves. */
    function settle(a) {
      const reply = tidy(text(a.text)).slice(0, 300);
      const shown = reply && !inner(reply) ? reply : '';
      if (a.kind === 'no' && shown) { remember(game, seat, said, shown); refuse(shown); }
      if (a.kind === 'talk' || a.kind === 'remark') return converse(game, s, player, text(a.who), said, a.kind);
      if (a.kind === 'deed') return player ? weighNight(a) : weighOpen(a);
      const question = shown || 'Wen oder was meinst du genau?';
      remember(game, seat, said, question, true);
      return { kind: 'unclear', text: question };
    }

    function weighOpen(a) {
      const moves = Array.isArray(a.moves) ? a.moves.map(bare) : [];
      for (const m of moves) for (const k of ['what', 'idea']) if (typeof m[k] === 'string' && m.do !== 'demand') m[k] = tidy(m[k]);
      const deed = { moves, ...(a.override === true ? { override: true } : {}), ...(s.players && Array.isArray(a.against) && a.against.length ? { against: a.against.filter((x) => seated(s, x)) } : {}) };
      const w = run('weigh', { game, ...deed });
      if (w.refused) return { no: w.refused };
      if (w.votedDown) {
        const t = `So geht die Abstimmung verloren. Dagegen: ${list(w.votedDown.no)}. Es ginge nur gegen den Willen der Mehrheit.`;
        remember(game, seat, said, t);
        refuse(t);
      }
      return weighed(a, w, deed, rowsOf(w, { name: holder(s), strain: s.strain, last: s.phase === 'trial' }), w.understood.map((t) => named(t, holder(s))), s.phase === 'trial');
    }

    function weighNight(a) {
      if (s.step !== 'secret') refuse('Zuerst wird am Tisch gesagt, was heute offen geschieht.');
      const deed = a.move?.do ? bare(a.move) : null;
      if (!deed) return weighed({ ...a, understood: '' }, { foreseeable: [] }, null, [], ['Du tust heute nichts Heimliches'], false);
      const w = run('weigh', { game, player, deed });
      return w.refused ? { no: w.refused } : weighed(a, w, deed, rowsOf(w, { night: true }), [w.understood], false);
    }

    function weighed(a, w, deed, rows, dry, last) {
      const names = s.world.persons.filter((p) => seated(s, p.id)).map((p) => p.name);
      const final = last || (w.atRoundEnd ?? []).some((t) => /endet$|^Damit stirb/.test(t)) || (w.foreseeable ?? []).some((t) => DEATH.test(t) && (t.startsWith('Du ') || names.some((n) => t.startsWith(n))));
      const sentence = tidy(text(a.understood)).slice(0, 400);
      const understood = sentence && !inner(sentence) ? sentence : `${upper(dry.join(', '))}.`;
      // The ending quotes these words, so an answer to a question keeps the sentence that was asked about.
      const asked = (readSide(game).recent[seat] ?? []).at(-1);
      const before = pending && a.continues === 'adds' ? pending.said : asked?.asked && a.continues === 'answers' ? asked.said : '';
      const whole = before ? `${before.replace(/[^.!?…]$/, '$&.')} ${said}` : pending && a.continues === 'confirms' ? pending.said : said;
      dropTokens(game, player);
      const token = randomUUID();
      tokens.set(token, { game, player, deed, said: whole, understood });
      remember(game, seat, said, understood);
      return { kind: 'weighed', token, understood, rows, final };
    }
  }

  /** The moves as the rules read them: an empty field of the LLM is no field. */
  const bare = (m) => Object.fromEntries(Object.entries(m ?? {}).filter(([, v]) => v !== null && v !== '' && v !== undefined));

  // Talks.

  function converse(game, s, player, said, words, kind) {
    const seat = player ?? '';
    // Whoever is called by name may be one of those from outside or in bonds.
    const who = s.now.parts.visitors?.names?.includes(said) ? 'visitors' : s.captives.some((c) => !c.fate && c.name === said) ? 'captives' : said;
    const outside = who === 'visitors' ? s.now.parts.visitors : who === 'captives' ? s.captives.some((c) => !c.fate) : null;
    const p = s.world.persons.find((x) => x.id === who);
    if (p && seated(s, who)) { const t = who === player ? 'Mit dir selbst redest du ohne Worte.' : `${p.name} sitzt mit am Tisch. Fragt am besten selbst.`; return { kind: 'unclear', text: t }; }
    if (p && s.people[who].gone) refuse(`${p.name} ist nicht mehr da.`);
    // Somebody the story has named and the rules do not count, such as a stranger who was let in.
    const extra = !p && !outside && /^\p{Lu}[\p{L} ]{1,30}$/u.test(who) && [s.now.text, ...s.history.map((h) => h.situation)].some((t) => t.includes(who)) ? who : '';
    if (kind === 'talk' && !p && !outside && !extra) return { kind: 'unclear', text: 'Mit wem willst du reden?' };
    const shared = Boolean(s.players) && !player;
    if (kind === 'remark' || shared || extra) return answerAloud(game, s, p, outside && who, words, { extra, player });

    const old = readSide(game).talks[seat]?.[who];
    let facts = old?.round === s.round ? old.facts : null;
    let learned = [];
    let { talksLeft } = open(game, player).look;
    if (!facts) {
      const r = run('talk', { game, who, ...(player ? { player } : {}) });
      if (r.refused && !/schon gesprochen/.test(r.refused)) refuse(sayNo(r.refused));
      facts = r.refused ? {} : r;
      learned = r.refused ? [] : learnedFrom(r, s.now.parts.load?.area);
      talksLeft = r.talksLeft ?? talksLeft;
      // What was weighed before may look different now.
      dropTokens(game, player);
    }
    const name = p?.name ?? list(facts.names ?? []) ?? '';
    const lines = old?.lines ?? [];
    const input = {
      person: { name, is: p?.is ?? facts.person ?? '', pronoun: p?.pronoun, voice: p?.voice ?? '', ...(p?.ties ? { ties: Object.entries(p.ties).map(([k, v]) => `${nameOf(s, k)}: ${v}`) } : {}), mood: facts.mood ?? '', ...(facts.names ? { names: facts.names } : {}) }, speaker: player ? { name: nameOf(s, player), is: s.world.persons.find((x) => x.id === player).is } : { is: s.role },
      ...toldBefore(s), scene: s.now.text, facts: talkFacts(s.now.parts.load?.area, facts), before: lines.slice(-6), words, alone: Boolean(player), people: peopleFor(s),
    };
    const id = tellIt(randomUUID(), 'person', input, facts.tells?.map((t) => t.text).join(' ') || `${name} sagt nichts dazu.`, (t) => writeSide(game, (x) => { const talk = (x.talks[seat] ??= {})[who]; talk?.lines.push({ round: s.round, asked: words, answered: t }); if (talk) talk.lines = talk.lines.slice(-8); }));
    writeSide(game, (x) => { (x.talks[seat] ??= {})[who] = { round: s.round, facts, lines }; });
    remember(game, seat, words, `(Gespräch mit ${name})`);
    return { kind: 'talk', who: { id: who, name }, tell: id, learned, talksLeft };
  }

  const hookOf = (s) => (s.players && s.world.hookTable ? s.world.hookTable.replaceAll('{key}', nameOf(s, s.creed.by)) : s.world.hook);
  /** What was told to everybody, so that nobody in the world contradicts it. */
  const earlier = (s, before) => { const told = s.history.filter((h) => h.round < before).map((h) => h.told || h.changes.map((t) => named(t, h.by)).join('. ')); return told.length ? { earlier: told } : {}; };
  const toldBefore = (s) => ({ world: s.world.opening, ...lore(s.world), ...(s.round === 1 && s.world.hook ? { evening: hookOf(s), answer: s.creed.text } : {}), leads: holder(s) || 'der Mensch am Tisch', ...(s.history.length ? earlier(s, s.history.at(-1).round) : {}), ...(s.history.length ? { lastRound: s.history.at(-1).told || lastOf(s).happened } : {}) });
  const peopleFor = (s) => s.world.persons.map((p) => ({ name: p.name, pronoun: p.pronoun, is: p.is, ...of(p), ...(s.people[p.id].gone ? { gone: s.people[p.id].gone } : {}) }));
  const talkFacts = (area, { tells, views, wouldGo, holdsBack, afraid, denounces, warns, says, noticed, onTheirMind, hurt, nothingNew }) => ({ ...(tells ? { tells: tells.map((t) => t.text) } : {}), ...(views?.length ? { views } : {}), ...(wouldGo ? { willing: willing(wouldGo, area) } : {}), ...(holdsBack ? { holdsBack } : {}), ...(afraid ? { afraid } : {}), ...(denounces ? { denounces } : {}), ...(warns ? { warns } : {}), ...(says ? { says } : {}), ...(noticed ? { noticed } : {}), ...(onTheirMind ? { onTheirMind } : {}), ...(hurt ? { hurt } : {}), ...(nothingNew ? { nothingNew: true } : {}) });

  /** Whether somebody would do what the situation asks for, as a part of a sentence. */
  function willing(go, area) {
    if (!go) return '';
    const does = area === 'danger' ? 'gehen' : 'mit anpacken';
    const able = { 'ungeschickt darin': 'wäre dabei keine große Hilfe', 'brauchbar darin': 'versteht genug davon', 'sehr gut darin': 'versteht viel davon' }[go.skill];
    return go.ifAsked ? `würde auf eine Bitte hin ${does} und ${able}` : go.ifOrdered ? `würde nur auf Befehl ${does} und ${able}` : `würde nicht ${does}, auch nicht auf Befehl`;
  }

  /** What a player now knows, in sentences. */
  function learnedFrom(r, area) {
    const go = willing(r.wouldGo, area);
    const liked = (how) => (r.views ?? []).filter((v) => v.startsWith(`ist ${how}: `)).map((v) => v.slice(`ist ${how}: `.length));
    return [
      ...(r.tells ?? []).map((t) => t.text), ...(r.warns ? [`${r.warns}.`] : []), ...(r.noticed ? [`${r.noticed}.`] : []),
      ...(liked('dafür').length || liked('dagegen').length ? [`${r.person} ist ${['dafür', 'dagegen'].filter((h) => liked(h).length).map((h) => `${h}: ${list(liked(h))}`).join('. Und ')}.`] : []),
      ...(go && !r.tells?.length ? [`${r.person} ${go}.`] : []),
      ...(r.holdsBack ? [`${r.person} verschweigt etwas zur jetzigen Lage.`] : []),
    ];
  }

  /** At the shared table people answer from what everybody knows. Nothing the rules keep hidden is in the call. */
  function answerAloud(game, s, p, outside, words, { extra = '', player } = {}) {
    const who = p ? { id: p.id, name: p.name } : outside === 'visitors' ? { id: outside, name: list(s.now.parts.visitors.names) } : outside ? { id: outside, name: list(s.captives.filter((c) => !c.fate).map((c) => c.name)) } : extra ? { id: extra, name: extra } : null;
    const seat = player ?? '';
    const key = `table:${who?.id ?? ''}`;
    const lines = readSide(game).talks[seat]?.[key]?.lines ?? [];
    const input = {
      person: p ? { name: p.name, is: p.is, ...of(p), pronoun: p.pronoun, voice: p.voice ?? '', ...(p.ties ? { ties: Object.entries(p.ties).map(([k, v]) => `${nameOf(s, k)}: ${v}`) } : {}), mood: bondWord(s.people[p.id].bond ?? 0) } : who ? { name: who.name, is: extra ? `kommt in der Geschichte vor: ${s.history.map((h) => h.situation).concat(s.now.text).filter((t) => t.includes(extra)).at(-1)}` : outside === 'visitors' ? `kommt von draußen und bringt mit: ${s.now.parts.visitors.brings}` : 'in Fesseln' } : null, speaker: player ? { name: nameOf(s, player) } : s.players ? { name: 'die am Tisch' } : { is: s.role },
      ...toldBefore(s), scene: s.now.text, facts: outside === 'visitors' && s.now.parts.visitors.tells && !(s.table?.levers ?? s.levers).some((l) => l.text === s.now.parts.visitors.tells) ? { holdsBack: 'weiß, wo die anderen lagern, und sagt es erst, wenn feststeht, was dafür zu haben ist, oder unter vier Augen' } : {}, before: lines.slice(-4), words, alone: Boolean(player), several: Boolean(s.players) && !player, people: peopleFor(s), customs: s.customs.filter((c) => !c.broken).map((c) => c.law),
    };
    const id = tellIt(randomUUID(), 'person', input, who ? `${who.name} sagt nichts dazu.` : 'Niemand sagt etwas dazu.', (t) => writeSide(game, (x) => { ((x.talks[seat] ??= {})[key] ??= { lines: [] }).lines = [...lines, { round: s.round, asked: words, answered: t }].slice(-6); }));
    remember(game, seat, words, who ? `(${who.name} antwortet)` : '(eine Antwort in der Szene)');
    return { kind: 'reply', ...(who ? { who } : {}), tell: id };
  }

  // Commands.

  function start() {
    const { games } = rule('worlds');
    llm.warm?.(['talk']);
    return {
      own: made.all(),
      worlds: readdirSync(WORLDS).filter((f) => f.endsWith('.json')).map((f) => shown(JSON.parse(readFileSync(join(WORLDS, f), 'utf8')))),
      games: games.map((g) => { const s = stateOf(g.id); return { ...g, world: s.world.id, drawn: made.drawn(s.world.id), of: s.rounds, players: s.world.persons.filter((p) => seated(s, p.id)).map((p) => p.name) }; }), llm: llm.status(),
    };
  }

  /** Makes a world from the player's own words, or changes the one with this id. */
  function world({ words, talk, id }) {
    const said = text(words);
    if (!said) refuse('Was für eine Welt soll es sein? Ein Satz genügt.');
    if (said.length > WORLD_WORDS) refuse('Das ist sehr viel auf einmal. Fang mit dem Wichtigsten an, den Rest kannst du gleich danach dazusagen.');
    if (id !== undefined && !made.has(id)) refuse('Diese Welt gibt es nicht mehr.');
    const { turns, notes } = made.talkOf(talk ?? {});
    return made.make({ words: said, ...(turns.length && !id ? { talk: { turns, notes } } : {}), id });
  }
  /** The next piece of a world that people and the LLM think up together. */
  function talk(body) {
    const input = made.talkOf(body);
    if (!input.turns.length) refuse('Was für eine Welt soll es sein? Ein Satz genügt.');
    if (input.turns.at(-1).piece) refuse('Darauf hat die Spielleitung schon geantwortet.');
    return made.talk(input);
  }
  const worldNow = (id) => made.look(id) ?? refuse('Diese Welt gibt es nicht mehr.');

  async function begin({ world, players, key, rounds, creed }) {
    const wish = text(creed);
    if (typeof world !== 'string') refuse('Welche Welt soll es sein?');
    const { persons } = rule('worlds', { world });
    const seats = Array.isArray(players) ? players : [];
    if (seats.some((id) => !persons.some((p) => p.id === id)) || new Set(seats).size < seats.length) refuse('Jede Person kann nur einmal gespielt werden, und es muss sie in dieser Welt geben.');
    if (seats.length === 1 || seats.length > 4) refuse('Es spielen eine bis vier Personen. Wer allein spielt, wählt niemanden aus.');
    if (seats.length && !seats.includes(key)) refuse('Wer hat am Anfang den Schlüssel?');
    if (![3, 6, 10].includes(rounds)) refuse('Ein Spiel hat drei, sechs oder zehn Runden.');
    if (!wish || wish.length > WORDS) refuse('Was soll das hier werden? Ein oder zwei Sätze genügen.');
    llm.warm?.(seats.length ? ['deed', 'night', 'person', 'round'] : ['deed', 'person', 'round']);
    const traits = await llm.json('creed', { words: wish }).then((a) => (Array.isArray(a.traits) ? [...new Set(a.traits)].filter((t) => Object.hasOwn(TRAITS, t)).slice(0, 3) : []), () => []);
    // The scenes of a new world may still be written while people already answer.
    const own = made.has(world) ? await made.whole(world) : null;
    const r = rule('found', { world: own ?? world, creed: wish, creedTraits: traits, rounds, ...(seats.length ? { players: seats, key } : {}) });
    // A side file may be left from an earlier game with the same id.
    writeSide(r.game, (x) => { Object.assign(x, emptySide()); });
    return { view: view(r.game) };
  }

  function alone({ game, player }) {
    mayPlay(open(game).s, player);
    llm.warm?.(['night', 'person']);
    return { me: meOf(game, player) };
  }

  function carryOut({ game, token }) {
    const { s } = open(game);
    const t = takeToken(token, game, undefined);
    const out = rule('act', { game, ...t.deed, said: t.said });
    if (out.votedDown) { dropTokens(game); refuse(`Die Abstimmung ist verloren, es ist nichts geschehen. Dagegen: ${list(out.votedDown.no)}.`, { view: view(game) }); }
    if (out.done) return happened(game, s, out, t.understood);
    dropTokens(game);
    writeSide(game, (x) => { x.declared = t.understood; });
    return { view: view(game) };
  }

  function sealIt({ game, player, token, key }) {
    const { s } = open(game);
    mayPlay(s, player);
    const deed = token ? takeToken(token, game, player).deed : null;
    if (key && !seated(s, key)) refuse('Den Schlüssel kann nur haben, wer mitspielt.');
    const { declared } = readSide(game);
    const out = rule('secret', { game, player, ...(deed ? { deed } : {}), ...(key ? { key } : {}) });
    dropTokens(game, player);
    return out.done ? happened(game, s, out, declared) : { view: view(game) };
  }

  function takeover({ game, player, as }) {
    open(game);
    rule('takeover', { game, player, as });
    dropTokens(game);
    writeSide(game, (x) => { delete x.talks[player]; delete x.recent[player]; });
    return { view: view(game) };
  }

  return { start, talk, world, worldNow, new: begin, view, alone, say, do: carryOut, seal: sealIt, takeover, tell, style };
}
