// A world as a map. Names, sentences, laws, powers and steps come from a trial game played by an AI agent.
// Provinces marked with `made`, all in `far`, groups with their strength, and the orders are invented for this draft.

export const WORLDS = {
  mars: {
    title: 'Kuppel Tharsis Drei', round: 'Runde 3', time: 'Woche 3 im Staubwinter', wild: .2,
    style: { paper: [.94, .92, .885], graphite: [.13, .13, .15], accent: [.62, .25, .06] },
    aim: { text: 'Niemand bezahlt mehr für Luft', at: 0, of: 5 },
    stores: [{ name: 'Atemgutschrift', icon: 'store', n: 2, by: '−1' }, { name: 'Schleusenschlüssel', icon: 'thing', n: 1, by: '0' }, { name: 'Rote Haushalte', icon: 'people', n: 7, by: '+1' }],
    laws: ['Das Erbrecht der Schuld', 'Das Schleusengebot', 'Die Rotsperre', 'Das Feuerverbot'],
    sides: { wir: { name: 'Rote Haushalte', colour: [.78, .3, .12] }, bank: { name: 'Die Atembank', colour: [.2, .33, .55] }, winter: { name: 'Der Staubwinter', colour: [.7, .52, .22] }, staub: { name: 'Staubwanderer', colour: [.3, .5, .4] }, frei: { name: 'niemand', colour: [.55, .53, .5] } },
    places: [
      { id: 'rot', name: 'Rote Reihe', x: 330, y: 350, ground: 'haus', side: 'wir', gives: 'Leute', made: 1 }, { id: 'schleuse', name: 'Außenschleuse', x: 165, y: 440, ground: 'rohr', side: 'wir', sits: 'lock', made: 1 },
      { id: 'pumpe', name: 'Pumpenraum', x: 350, y: 190, ground: 'rohr', side: 'bank', gives: 'Luft', made: 1 }, { id: 'markt', name: 'Kuppelmarkt', x: 510, y: 460, ground: 'haus', side: 'frei', made: 1 },
      { id: 'bank', name: 'Atembank', x: 690, y: 300, ground: 'leer', side: 'bank', sits: 'bank', gives: 'Schuldbücher' }, { id: 'rat', name: 'Ratssaal', x: 520, y: 275, ground: 'leer', side: 'bank', sits: 'hall', gives: 'Gesetze', made: 1 },
      { id: 'beete', name: 'Gewächshäuser', x: 560, y: 120, ground: 'beet', side: 'frei', gives: 'Luft und Essen' }, { id: 'zelte', name: 'Zelte an der Wand', x: 250, y: 580, ground: 'sand', side: 'staub', sits: 'tent', made: 1 },
      { id: 'werft', name: 'Alte Werft', x: 480, y: 605, ground: 'fels', side: 'staub', gives: 'Schrott', made: 1 }, { id: 'krater', name: 'Kraterfeld', x: 730, y: 590, ground: 'krater', side: 'winter', made: 1 },
      { id: 'mast', name: 'Funkmast', x: 860, y: 430, ground: 'fels', side: 'bank', sits: 'mast', made: 1 }, { id: 'sturm', name: 'Sturmebene', x: 950, y: 270, ground: 'sand', side: 'winter', made: 1 }, { id: 'eis', name: 'Eisgrube', x: 800, y: 125, ground: 'krater', side: 'winter', gives: 'Wasser', made: 1 },
    ],
    // What lies around the known land. heard.right says whether the rumour is true.
    far: [
      { id: 'tunnel', name: 'Erster Tunnel', x: 140, y: 225, ground: 'rohr', side: 'frei', know: 1, gives: 'alte Leitungen', heard: { as: 'Der alte Gang', by: 'Dmitri', text: 'Er ist zugemauert, aber dahinter ist noch Luft.', right: 1 }, found: 'Die Leitungen stehen unter Druck. Niemand bezahlt dafür.' },
      { id: 'spiegel', name: 'Spiegelfeld', x: 370, y: 65, ground: 'beet', side: 'bank', know: 1, gives: 'Licht', heard: { as: 'Ein helles Feld', by: 'Adaeze', text: 'Von dort kommt mein Licht.', right: 1 }, found: 'Die Bank dreht jeden dritten Spiegel weg.' },
      { id: 'erste', name: 'Kuppel Tharsis Eins', x: 660, y: 30, ground: 'haus', side: 'frei', know: 1, sits: 'hall', heard: { as: 'Die tote Kuppel', by: 'Ines', text: 'Dort lebt seit dreißig Jahren niemand.', right: 0 }, found: 'In vier Fenstern brennt Licht.' },
      { id: 'depot', name: 'Eisdepot', x: 925, y: 110, ground: 'krater', side: 'winter', gives: 'Wasser', heard: { as: 'Blaues Eis', by: 'Stanislaw', text: 'Es reicht für alle.', right: 1 }, found: 'Es reicht für hundert Jahre, wenn man es holen kann.' },
      { id: 'funk', name: 'Zweiter Sender', x: 1085, y: 330, ground: 'fels', side: 'frei', know: 1, sits: 'mast', heard: { as: 'Eine Stimme', by: 'Stanislaw', text: 'Im Rauschen sagt jemand immer dasselbe.', right: 1 }, found: 'Ein Band läuft. Es nennt die Namen der Abgeschalteten.' },
      { id: 'rover', name: 'Roverfriedhof', x: 960, y: 560, ground: 'sand', side: 'staub', know: 1, gives: 'Räder', heard: { as: 'Dunkle Flecken', by: 'Pilar', text: 'Da liegt nur Schrott.', right: 0 }, found: 'Drei Rover fahren noch.' },
      { id: 'grab', name: 'Namenlose Reihe', x: 575, y: 710, ground: 'leer', side: 'frei', know: 1, heard: { as: 'Flache Steine', by: 'Tobias', text: 'Frag nicht danach.', right: 1 }, found: 'Unter jedem Stein liegt eine leere Atemkarte.' },
      { id: 'brunnen', name: 'Wandererbrunnen', x: 310, y: 705, ground: 'fels', side: 'staub', gives: 'Wasser', heard: { as: 'Feuchter Sand', by: 'Pilar', text: 'Das geht euch nichts an.', right: 1 }, found: 'Die Wanderer haben Wasser und verkaufen es der Bank.' },
      { id: 'narbe', name: 'Lange Narbe', x: 20, y: 580, ground: 'krater', side: 'frei', heard: { as: 'Ein Riss im Boden', by: 'Juno', text: 'Man sieht den Grund nicht.', right: 1 }, found: 'Unten ist es wärmer.' },
      { id: 'stadt', name: 'Kuppel der Eigner', x: 800, y: -80, ground: 'haus', side: 'bank', sits: 'bank', heard: { as: 'Lichter im Norden', by: 'Ines', text: 'Dort wohnt, wem die Bank gehört.', right: 1 }, found: 'Dort atmet man, ohne zu zahlen.' },
      { id: 'auge', name: 'Auge des Winters', x: 1210, y: 150, ground: 'sand', side: 'winter', heard: { as: 'Eine Wand aus Staub', by: 'Stanislaw', text: 'Sie kommt nicht näher.', right: 0 }, found: 'Sie kommt jeden Tag einen Schritt näher.' },
    ],
    units: [
      { id: 'juno', name: 'Juno', at: 'schleuse', side: 'wir', face: 1, you: 1, hurt: 1 }, { id: 'dmitri', name: 'Dmitri', at: 'pumpe', side: 'frei', face: 1 }, { id: 'adaeze', name: 'Adaeze', at: 'beete', side: 'frei', face: 1 }, { id: 'pilar', name: 'Pilar', at: 'zelte', side: 'staub', face: 1 },
      { id: 'ines', name: 'Ines', at: 'rat', side: 'bank', face: 1 }, { id: 'stanislaw', name: 'Stanislaw', at: 'mast', side: 'frei', face: 1 }, { id: 'tobias', name: 'Tobias', at: 'markt', side: 'bank', face: 1 },
      { id: 'rote', name: 'Schuldner', at: 'rot', side: 'wir', n: 3 }, { id: 'wache', name: 'Wache', at: 'bank', side: 'bank', n: 4 }, { id: 'staubzug', name: 'Wanderer', at: 'werft', side: 'staub', n: 2 },
    ],
    powers: [
      { side: 'bank', at: 4, of: 6, plan: 'Alle Roten sind abgeschaltet, und die Bank besitzt jede Schleuse.', way: ['bank', 'rat', 'rot', 'schleuse'] },
      { side: 'winter', at: 0, of: 6, plan: 'Die Beete sterben, die Luft reicht für die Hälfte.', way: ['sturm', 'eis', 'beete'] },
    ],
    orders: [{ unit: 'juno', to: 'zelte', text: 'Biete Pilar den Schlüssel, wenn ihre Leute die Schleuse halten.', chance: 7 }, { unit: 'rote', to: 'pumpe', text: 'Besetzt den Pumpenraum, ohne die Wache zu wecken.', chance: 3 }],
    news: [{ at: 'rat', text: 'Der Rat berät über Juno' }],
    beyond: 'draußen steht der staub so dicht dass die sonne ein fleck ist und wer ohne guthaben ist atmet was die anderen übrig lassen ',
  },
};
