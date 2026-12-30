// Stands in for the LLM in tests and while the page is built. It reads a few words, always answers the same and starts nothing.

const thing = (id, kind, name, text, force, price, side = 'offen', more = {}) => ({ id, kind, name, text, force, price, side, ...more });
const WORLD = {
  title: 'Die Salzbrücke', look: { medium: 'wash', tint: [.4, .6, .7] }, about: 'Eine Brücke aus Salz über einer Schlucht. Dreißig Leute wohnen darauf, und jeder Regen nimmt ein Stück davon mit.', stakes: 'Asta zählt die Pfeiler. „Drei halten noch, und der Herbst kommt.“', tone: 'hart, mit trockenem Witz', you: 'du',
  aims: ['Ich will, dass die Brücke den Winter übersteht.', 'Ich will die andere Seite beherrschen.', 'Ich will die Brücke einreißen.'], signs: { place: 'die Brücke', stores: 'das Salz', outsiders: 'die von drüben' },
  things: [
    thing('du', 'mensch', 'Runa', 'Runa hält den Schlüssel zum Zollhaus.', 'Sie kennt jeden Stein der Brücke.', 'Sie will nie wieder um Erlaubnis bitten.', 'wir', { pronoun: 'sie' }),
    thing('asta', 'mensch', 'Asta', 'Asta zählt die Pfeiler und schläft kaum.', 'Sie rechnet schneller als jeder andere.', 'Sie will, dass jemand auf sie hört.', 'wir', { pronoun: 'sie', voice: 'knapp, in Zahlen' }),
    thing('bero', 'mensch', 'Bero', 'Bero war einmal drüben und spricht nicht darüber.', 'Er kennt die Wege nach drüben.', 'Er will zu seiner Schwester zurück.', 'offen', { pronoun: 'er' }),
    thing('cilla', 'mensch', 'Cilla', 'Cilla kocht für alle und hört alles.', 'Sie weiß, was geredet wird.', 'Sie will ein Haus auf festem Boden.', 'wir', { pronoun: 'sie' }),
    thing('dorn', 'mensch', 'Dorn', 'Dorn hat den letzten Dieb von der Brücke gestoßen.', 'Er ist stark und zögert nicht.', 'Er will, dass man ihn fürchtet.', 'offen', { pronoun: 'er' }),
    thing('zoll', 'gesetz', 'Der Zoll', 'Wer über die Brücke geht, zahlt mit Salz.', 'Es bringt Salz von allen, die kommen.', 'Wer nichts hat, bleibt draußen.', 'offen', { binds: true }),
    thing('salz', 'vorrat', 'Das Salz', 'Zwölf Säcke liegen im Zollhaus.', 'Damit lässt sich die Brücke flicken oder jemand bezahlen.', 'Wer es ausgibt, hat im Winter keines.', 'wir'),
    thing('drueben', 'macht', 'Die von drüben', 'Sie bauen auf der anderen Seite einen Damm.', 'Sie sind viele und haben Zeit.', 'Sie brauchen Holz.', 'sie', { plan: { text: 'Das Wasser steht so hoch, dass die Brücke schmilzt.' } }),
    thing('regen', 'macht', 'Der Regen', 'Er kommt jedes Jahr früher.', 'Er löst, was aus Salz ist.', 'Er braucht Wolken aus dem Süden.', 'sie', { plan: { text: 'Der mittlere Pfeiler ist weg.' } }),
  ],
};

const DEPTH = { things: [thing('schwester', 'wissen', 'Schwester', 'Beros Schwester baut den Damm. Bero weiß es.', 'Wer sie gewinnt, hält den Damm an.', 'Sie verlangt Bero zurück.', 'offen')] };
const OPEN = { scene: { title: 'Der dritte Pfeiler', text: 'Asta legt die Hand auf den Pfeiler, und sie wird nass. Dorn sagt: „Jemand muss hinunter.“ Bero sieht zur anderen Seite. „Wer geht?“, fragt Asta dich.', near: ['asta', 'dorn', 'bero', 'salz'], where: 'outside' } };

const place = (id, x, y, name, of, more = {}) => ({ id, x, y, name, text: `${name} liegt an der Brücke.`, force: 'Wer dort steht, sieht weit.', price: 'Es zieht.', of, ground: 'fels', ...more });
const CHART = {
  places: [place('zollhaus', 45, 50, 'Das Zollhaus', 'wir', { ground: 'haus', sits: 'hall', store: true, gives: 'Salz' }), place('pfeiler', 58, 58, 'Der dritte Pfeiler', 'wir', { ground: 'salz' }), place('markt', 45, 68, 'Der Markt', '', { ground: 'dorf' }), place('grube', 32, 60, 'Die Salzgrube', '', { ground: 'salz', store: true, gives: 'Salz' }), place('damm', 74, 42, 'Der Damm', 'drueben', { ground: 'wasser' }), place('ufer', 68, 72, 'Das andere Ufer', 'drueben', { ground: 'moor' }), place('wolken', 34, 32, 'Das Wolkentor', 'regen', { ground: 'wasser' }), place('steg', 60, 34, 'Der Steg', '', { store: true, gives: 'Salz' }), place('treppe', 22, 44, 'Die Treppe', '', {})],
  rumours: [['dunkle', 'Das dunkle Loch', 12, 62, true], ['licht', 'Das ferne Licht', 80, 22, false], ['tief', 'Der tiefe Ton', 48, 90, true], ['rauch', 'Der alte Rauch', 90, 60, true], ['weiss', 'Das weiße Feld', 20, 18, false], ['glocke', 'Eine Glocke', 55, 12, true]].map(([, as, x, y, right], i) => ({ x, y, as, by: 'Cilla', text: 'Da geht keiner hin.', right, found: { ...place('', 0, 0, `Fund ${i + 1}`, '', { ground: 'krater' }), id: undefined, x: undefined, y: undefined } })),
  groups: [{ name: 'Die Salzbrecher', text: 'Zwölf Leute mit Hacken.', force: 'Sie brechen alles auf.', price: 'Sie wollen Brot.', side: 'wir', at: 'pfeiler' }, { name: 'Die Dammwache', text: 'Vier Leute mit Stangen.', force: 'Sie lassen niemanden durch.', price: 'Sie frieren.', side: 'sie', of: 'drueben', at: 'damm' }],
  at: { du: 'zollhaus', asta: 'pfeiler', bero: 'markt', cilla: 'zollhaus', dorn: 'markt', salz: 'zollhaus', drueben: 'damm', regen: 'wolken' }, of: {},
  ways: { drueben: ['damm', 'steg', 'zollhaus', 'pfeiler'], regen: ['wolken', 'zollhaus', 'markt', 'pfeiler'] },
};
const power = ({ step }) => ({ do: 'step', to: step?.id ?? '', text: 'Sie kommen näher.' });
const SIGNS = ['Der dritte Pfeiler steht fest.', 'Das Salz reicht bis zum Frühling.', 'Die Salzgrube gehört euch.', 'Ihr wisst, woher der Riss kommt.', 'Die Brücke steht, und der Winter ist vorbei.'];
const signs = ({ wish, before }) => ({
  truths: [{ id: 'riss', name: 'Der Riss', text: 'Dorn hat den Riss mit einem Meißel geschlagen, damit alle auf ihn hören. Der Meißel liegt unter seinem Bett.', force: 'Wer es weiß, hat Dorn in der Hand.', price: 'Dorn wird es leugnen.' }],
  signs: SIGNS.map((text, i) => ({ text: before?.[i]?.impossible ? 'Die Treppe gehört euch.' : wish && i === 1 ? wish : text, ...(before?.[i]?.impossible ? { when: { do: 'hold', id: 'treppe' } } : i === 2 ? { when: { do: 'hold', id: 'grube' } } : i === 3 ? { when: { do: 'know', id: 'riss' } } : {}) })),
});
const parry = ({ words }) => ({ by: /springe/.test(words) ? 2 : /nichts/.test(words) ? 0 : 1, why: 'Du bist schneller, als er denkt.' });

function hear({ words, things, aim, demand, weighed, unit, to }) {
  const t = words.toLowerCase(), there = things.find((x) => x.kind === 'ort' && t.includes(x.name.toLowerCase())), other = things.find((x) => x.kind === 'mensch' && x.played && t.includes(x.name.toLowerCase())), sign = aim.signs.find((g) => !g.there && !g.counted)?.sign, cracks = other && /verletz|töte/.test(t), who = things.find((x) => x.kind === 'mensch' && !x.played && t.includes(x.name.toLowerCase()));
  if (/\?$/.test(t)) return who ? { kind: 'talk', who: who.id, learn: /schwester/.test(t) ? 'schwester' : /riss/.test(t) ? things.find((x) => x.unseen && x.name === 'Der Riss')?.id : undefined, says: /schwester/.test(t) ? '„Sie baut den Damm“, sagt er.' : '„Das wird sich zeigen.“' } : { kind: 'look', says: 'Es tropft.' };
  if (/^es gibt|^unter/.test(t)) return /tot|gewonnen/.test(t) ? { kind: 'claim', no: 'Das ist noch nicht entschieden.' } : { kind: 'claim', thing: thing('x', 'ort', 'Der Gang', words, 'Man kommt ungesehen hinüber.', 'Er stürzt ein, wenn man ihn zu oft benutzt.', 'wir'), says: 'Unter dem Zollhaus klingt es hohl.' };
  if (demand && /statt/.test(t)) return { kind: 'pay', instead: true, cost: /nichts/.test(t) ? [] : [{ do: 'store', by: -1 }], says: '„Gut“, sagt er.' };
  if (demand && /zahl/.test(t)) return { kind: 'pay', says: 'Es ist bezahlt.' };
  if (/mein ziel/.test(t)) return { kind: 'aim', aim: words };
  return {
    kind: 'deed', unit: who?.side === 'wir' ? who.id : unit?.id ?? 'du', to: there?.id ?? to?.id, short: words.split(' ').slice(0, 4).join(' '), understood: `Du tust das: ${words}`, way: /flick/.test(t) ? 'flicken' : /stoß|töte|verletz/.test(t) ? 'gewalt' : 'etwas anderes', certain: /gemütlich/.test(t), target: weighed ? 5 : 6, why: 'Der Stein ist nass.', helps: [{ id: 'asta', by: 2, why: 'sie weiß, wo es hält' }, ...(/salz/.test(t) || weighed ? [{ id: 'salz', by: 1, why: 'es füllt die Risse' }] : [])], hurts: [{ id: 'regen', by: 1, why: 'es regnet' }, ...(/bero/.test(t) ? [{ id: 'schwester', by: 1, why: 'geheim' }] : [])], breaks: /ohne zoll/.test(t) ? ['zoll'] : [],
    gain: { text: 'Der Pfeiler hält.', ops: cracks ? [{ do: /töte/.test(t) ? 'end' : 'crack', id: other.id, as: 'blutet am Arm' }] : [...(sign ? [{ do: 'aim', sign, by: 1 }] : []), ...(/besetz/.test(t) && to ? [{ do: 'take', id: to.id, by: 'wir' }] : []), { do: 'new', ...thing('p', 'ort', 'Der geflickte Pfeiler', 'Der dritte Pfeiler steht wieder.', 'Er trägt, was darauf kommt.', 'Er frisst Salz.', 'wir') }] }, loss: { text: 'Dorn rutscht ab.', ops: [{ do: 'crack', id: 'dorn', as: 'hat einen gebrochenen Arm' }] },
    shakes: /stoß|töte/.test(t), ...(cracks ? { felt: 'Du hörst Schritte hinter dir.' } : {}), trace: 'Am Morgen fehlt ein Seil.', says: weighed ? 'Das Salz zählt mit.' : '',
  };
}
const tell = ({ deeds, moves, rule, due }) => ({
  news: [...deeds.map((d) => `${d.by}: ${d.result}`), ...moves.map((m) => `${m.power}: ${m.result}`)], happened: deeds.map((d) => `${d.true} Man hört es bis zum Zollhaus.`).join('\n') || 'Es bleibt still.', ...(rule ? { rule: { name: 'Das nasse Seil', text: 'Wer hinuntergeht, geht nie allein.', force: 'Zwei halten, was einer verliert.', price: 'Es fehlen immer zwei.' } } : {}),
  world: moves.map((m) => `${m.power}: ${m.seen}`).join(' '), rumours: deeds.some((d) => d.found) ? [{ as: `Ein Klopfen ${deeds[0].to}`, by: 'Bero', text: 'Hinter dem Stein klopft es.', near: 'markt', right: false, found: { name: `Leere Kammer ${deeds[0].to}`, text: 'Es war das Wasser.', force: 'Man kann sich verstecken.', price: 'Sie ist feucht.', ground: 'fels' } }] : [], scene: { title: 'Am Morgen', text: 'Cilla steht in der Tür. „Er will mit dir reden“, sagt sie.', near: ['cilla', 'bero'], where: 'cilla' }, ...(due ? { demand: { text: `„${due.price}“`, cost: [{ do: 'step', id: 'regen', by: 1 }] } } : {}),
});
const years = ({ words }) => ({ passed: `${words} Die Brücke ist breiter geworden.`, about: 'Eine breite Brücke aus Salz und Holz.', ops: [{ do: 'end', id: 'cilla', as: 'ist alt geworden und gestorben' }, { do: 'new', ...thing('k', 'mensch', 'Ketil', 'Ketil ist auf der Brücke geboren.', 'Er hat keine Angst vor Wasser.', 'Er will weg.', 'offen') }], plans: [{ id: 'dorn', plan: 'Dorn hält das Zollhaus.' }], scene: { title: 'Der Zollstreik', text: 'Dorn hat das Zollhaus abgesperrt. „Komm doch“, ruft er.', near: ['dorn'], where: 'dorn' } });
const change = ({ style, sign }) => ({ style: { ...style, wild: .3 }, ...(sign ? { sign: [[[-12, 0], [12, 0]], [[0, -12], [0, 12]]] } : {}) });

const JSON_TASKS = { snare: () => ({ hurts: [], finds: '' }), build: () => WORLD, depth: () => DEPTH, chart: () => CHART, land: () => ({ form: 'land', real: null }), power, open: () => OPEN, signs, hear, parry, tell, years, change, talk: ({ turns }) => ({ piece: `${turns.at(-1).said}. Man hört es knarren.`, notes: { name: 'Die Salzbrücke', ort: 'eine Brücke' }, ask: 'Wer wohnt hier?', ways: ['Diebe', 'Salzbrecher', 'Niemand mehr'] }) };
const answer = (task, input) => (task === 'close' ? 'Der Morgen ist still. Asta zählt die Pfeiler und kommt auf vier.' : JSON.stringify(JSON_TASKS[task](input)));

export const fake = () => ({
  status: () => ({ ready: true, note: 'Es spielt die Attrappe, nicht die Spielleitung.' }),
  json: async (task, input) => JSON.parse(answer(task, input)),
  async* stream(task, input) { yield* answer(task, input).match(/[^]{1,300}/g); },
  close() {},
});
