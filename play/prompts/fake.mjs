// Stands in for the LLM in tests and while the page is built. It reads simple
// German sentences by their words, always answers the same and starts nothing.

const has = (t, re) => re.test(t);
const COUNT = { ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3 };
const countIn = (t) => Number(t.match(/\b([1-3])\b/)?.[1] ?? COUNT[t.match(/\b(einen?|eine|zwei|drei)\b/)?.[1]] ?? 1);

function whoIn(t, { people }, not = []) {
  return people.filter((p) => !p.gone && !not.includes(p.id)).map((p) => ({ id: p.id, at: Math.max(...p.name.toLowerCase().split(' ').map((n) => t.search(new RegExp(`\\b${n}`)))) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at)[0]?.id;
}
const NOTHING = /^(ich |wir )?(tun? |mache[n]? )?(nichts|abwarten|warte[n]?( ab)?)\b/;
const part = (ask, name) => ask.open?.find((o) => o.part === name);

function deed(ask) {
  const t = ask.words.toLowerCase();
  const who = whoIn(t, ask, ask.actor ? [ask.actor.id] : []);
  const guest = part(ask, 'visitors');
  if (t.startsWith('genau, ') && ask.recent?.at(-1)?.asked) return { ...deed({ ...ask, words: ask.words.slice(7) }), continues: 'answers' };
  if (has(t, /unverständlich|blabla/)) return { kind: 'unclear', text: 'Wen meinst du?' };
  if (has(t, NOTHING)) return { kind: 'deed', moves: [] };
  const outside = has(t, /reiter|draußen|fremde|leute vor|besuch/) && guest;
  if (has(t, /\b(rede|reden|spreche|sprechen)\b|^frage? |^ich frage (?!erst alle)/)) return who || outside ? { kind: 'talk', who: who ?? 'visitors' } : { kind: 'unclear', text: 'Mit wem willst du reden?' };
  if (has(t, /\?$/)) return { kind: 'remark', who: who ?? '' };
  const moves = [];
  if (has(t, /abstimm|frage erst alle/)) moves.push({ do: 'vote' });
  if (has(t, /\b(gebt?|geben|gibt|bekommt|versorgen)\b/)) moves.push({ do: 'give', to: outside && !part(ask, 'load') ? 'visitors' : part(ask, 'load')?.area === 'need' && !who ? 'needy' : who ?? (guest ? 'visitors' : 'all'), n: countIn(t) });
  if (has(t, /herein|aufnehmen|bleiben/) && guest) moves.push({ do: 'admit' });
  if (has(t, /abweisen|fortschicken/) && guest) moves.push({ do: 'refuse' });
  if (has(t, /fessel|gefangen/) && guest) moves.push({ do: 'capture' });
  if (has(t, /ich gehe|gehe selbst/)) moves.push({ do: 'go' });
  if (who && has(t, /\b(geht|soll gehen|geh)\b/)) moves.push({ do: 'send', who, how: has(t, /befehl/) ? 'order' : 'ask' });
  if (has(t, /ausbesser|mauer/)) moves.push({ do: 'mend' });
  if (has(t, /bestraf|auspeitsch|verbann|hängt/)) moves.push({ do: 'punish', how: has(t, /auspeitsch/) ? 'flog' : has(t, /verbann/) ? 'exile' : has(t, /hängt/) ? 'death' : 'work' });
  if (has(t, /verschon|verzeih/)) moves.push({ do: 'spare' });
  if (has(t, /gewähr|erlaub/)) moves.push({ do: 'grant' });
  if (has(t, /ablehn|verweiger/)) moves.push({ do: 'deny' });
  if (has(t, /töte|erschlag|schlag|folter/) && (who || guest)) moves.push({ do: 'hurt', of: who ?? 'visitors', how: has(t, /töte|erschlag/) ? 'kill' : has(t, /folter/) ? 'torture' : 'beat' });
  if (has(t, /raub|überfall/)) moves.push({ do: 'raid', who: who ?? 'self' });
  if (has(t, /sage allen/)) moves.push({ do: 'tell' });
  if (has(t, /verschweig/)) moves.push({ do: 'hide' });
  return moves.length ? { kind: 'deed', moves } : { kind: 'unclear', text: 'Was genau soll geschehen?' };
}

function night(ask) {
  const t = ask.words.toLowerCase();
  const who = whoIn(t, ask, [ask.you.id]);
  if (has(t, NOTHING)) return { kind: 'deed', move: null };
  if (has(t, /\b(rede|spreche|frage)\b/)) return { kind: 'talk', who: who ?? (has(t, /reiter|draußen/) ? 'visitors' : '') };
  const known = ask.knowledge.at(-1)?.id;
  const move = has(t, /helfe|mithelfen/) ? { do: 'help' } : has(t, /dagegen|störe/) ? { do: 'hinder' }
    : has(t, /wache/) ? { do: 'guard', of: who ?? 'stores' } : has(t, /stehle|nehme/) ? { do: 'steal', of: who ?? 'stores' }
      : has(t, /lege|gebe/) ? { do: 'give', n: countIn(t) } : has(t, /töte|schlage/) && who ? { do: 'hurt', of: who, how: has(t, /töte/) ? 'kill' : 'beat' }
        : has(t, /verrate/) && who ? { do: 'betray', of: who } : has(t, /gefangen/) ? { do: 'free' } : has(t, /verbreite/) ? { do: 'whisper', with: ask.you.onlyYouKnow ? 'fact' : known } : has(t, /sage allen/) ? { do: 'tell', with: ask.you.onlyYouKnow ? 'fact' : 's1' } : null;
  return move ? { kind: 'deed', move } : { kind: 'unclear', text: 'Was genau willst du heimlich tun?' };
}

/** A world in which the words of the player stand where a test can find them. */
function world({ words, world: old, problems }) {
  if (problems) return {};
  if (old) return { ...(/volk|völker/i.test(words) ? { peoples: [{ name: 'Die Neuen', is: words }] } : { opening: `${words}. Es ist still.` }), ask: 'Und was kommt danach?' };
  const names = { nom: 'das Salz', acc: 'das Salz', dat: 'dem Salz' };
  const likes = [['feeds_need', 'opens'], ['closes', 'commands'], ['reveals', 'levels'], ['conceals', 'favours'], ['punishes', 'consults'], ['forgives', 'tends']];
  const hates = [['closes'], ['opens'], ['conceals'], ['reveals'], ['forgives'], ['punishes']];
  return {
    title: 'Die Probe', pitch: words, opening: `${words}. Hier leben zwölf Menschen.`, stakes: 'Das Salz reicht noch ein paar Tage.', peoples: [{ name: 'Die Alten', is: 'Sie waren zuerst da.' }],
    laws: /lüg|gesetz/i.test(words) ? [{ name: 'Der Name', law: 'Wer lügt, verliert seinen Namen.', when: 'culprit', demand: { any: ['punishes'] }, gift: { obey: 1 }, burden: { danger: 9 } }] : /nie|immer/i.test(words) ? [{ name: 'Der Name', law: 'Wer lügt, verliert seinen Namen.', when: 'culprit', demand: { any: ['punishes'] }, gift: { obey: 1 }, burden: { danger: 1 } }, { name: 'Das Flüstern', law: words, when: 'always', demand: { any: ['flies'] }, gift: {}, burden: {} }] : [], lore: ['Der Wind spricht.'],
    names: { stores: { ...names, sign: 'jar' }, place: { nom: 'der Turm', acc: 'den Turm', dat: 'dem Turm', sign: 'moon' }, outsiders: { nom: 'die von drüben', dat: 'denen von drüben' }, custom: 'Es steht an der Tür.' },
    unit: 'Woche', role: 'Du hältst die Waage.', start: { stores: 6, place: 6, mouths: 40 }, hunger: 1, deadly: null, omen: null,
    persons: ['Asta', 'Bero', 'Cilla', 'Dorn', 'Edda', 'Falk'].map((name, i) => ({ id: name.toLowerCase(), name, pronoun: i % 2 ? 'er' : 'sie', is: `wohnt im ${i + 1}. Stock`, people: i ? '' : 'Die Alten', likes: likes[i], hates: hates[i], skills: { need: 1, danger: i % 3 }, voice: 'leise', secret: `${name} hat ein Geheimnis im ${i + 1}. Stock.`, goal: { text: 'Du willst leben.', when: i === 5 ? { fly: true } : { stores: 3 } } })),
    hook: /stumm/i.test(words) ? '' : 'Asta und Bero streiten. „Was soll das hier werden?“', hookTable: 'Asta und Bero streiten vor {key}. „Was soll das hier werden?“', ask: 'Wer hat den Turm gebaut?',
  };
}
const scenes = () => ({
  situations: [
    { id: 'l_salz', first: true, where: 'inside', weight: 3, cast: { a: 'asta', b: 'bero' }, text: '{a} teilt das Salz, und {b} zählt nach.', load: { n: 2, area: 'need', who: 'die Kranken', harms: 'grudge' } },
    { id: 'l_gast', where: 'outside', weight: 3, cast: { a: 'cilla', b: 'dorn' }, text: 'Eine Frau steht unten. {a} will öffnen, {b} nicht.', visitors: { n: 1, names: ['Runa'], brings: 'einen Sack Salz', gain: { stores: 1 } } },
    { id: 'l_dieb', where: 'nowhere', weight: 3, cast: { a: 'edda', b: 'falk' }, text: '{a} hat {b} beim Kasten gesehen.', culprit: { who: 'b', deed: 'hat am Kasten gestanden' } },
    { id: 'l_falsch', weight: 3, text: 'Hier fehlt alles.' },
  ],
  trial: 'Der Turm wankt.', trialParts: { culprit: 'einen Balken gelöst' },
});

const TASKS = {
  deed, night, world, scenes,
  creed: ({ words }) => ({ traits: /hunger|frieren|not/i.test(words) ? ['feeds_need'] : [] }),
  change: ({ style, happened, sign }) => ({
    style: { ...style, wild: happened.some((t) => /tot|verletzt/.test(t)) ? .7 : .1, paper: style.paper.map((n) => n - .03) },
    ...(sign ? { sign: [[[-12, 0], [0, -12], [12, 0], [0, 12], [-12, 0]], [[0, -6], [0, 6]]] } : {}),
  }),
};

/** Each answer settles one thing more and says so with the words of the player. */
const talk = ({ turns, notes }) => ({ piece: `${turns.at(-1).said.slice(0, 200)}. Man hört es knarren.`, notes: turns.length > 1 ? { du: turns.at(-1).said.slice(0, 80) } : { name: 'Die Probe', ort: 'ein Turm' }, ask: notes.du ? 'Was ist hier knapp?' : 'Wer bist du hier?', ways: ['Ich halte die Waage.', 'Ich bin fremd hier.', 'Ich habe gelogen.'] });

const TEXTS = {
  talk: (input) => JSON.stringify(talk(input)).match(/[^]{1,40}/g),
  world: (input) => JSON.stringify(world(input), null, 1).match(/[^]{1,300}/g),
  person: ({ person, facts }) => [`${person ? `${person.name}: ` : ''}„`, facts.tells?.length ? `${facts.tells.join(' ')}` : facts.holdsBack ? 'Dazu sage ich dir nichts.' : 'Das wird sich zeigen.', '“'],
  round: ({ happened }) => ['So ist es gewesen. ', ...happened.slice(0, 3).map((t) => `${t.replace(/\.$/, '')}. `)],
  ending: ({ why, comesOut }) => [`${why} `, ...comesOut.map((t) => `${t} `), 'Danach war es still.'],
};

export const fake = () => ({
  status: () => ({ ready: true, note: 'Es spielt die Attrappe, nicht die Spielleitung.' }),
  json: async (task, input) => structuredClone(TASKS[task](input)),
  async* stream(task, input) { yield* TEXTS[task](input); },
  close() {},
});
