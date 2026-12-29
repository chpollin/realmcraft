// What a deed shows about the one who does it. The rules derive traits from the
// moves, so neither the player nor the game master declares them. `says` is the
// sentence the community would use, `noun` names the trait in lists.

export const TRAITS = {
  feeds_need: { noun: 'geben ohne Gegenleistung', says: 'Wer braucht, bekommt.' },
  asks_return: { noun: 'geben gegen Gegenleistung', says: 'Hier ist nichts umsonst.' },
  looks_away: { noun: 'wegsehen', says: 'Das wird schon jemand anderer regeln.' },
  opens: { noun: 'Fremde aufnehmen', says: 'Die Tür geht auf.' },
  closes: { noun: 'Fremde abweisen', says: 'Die Tür bleibt zu.' },
  commands: { noun: 'befehlen', says: 'Eine Person sagt, was geschieht.' },
  consults: { noun: 'alle fragen', says: 'Wir reden, bevor wir handeln.' },
  goes_first: { noun: 'selbst vorangehen', says: 'Wer führt, geht zuerst.' },
  spends_people: { noun: 'Menschen verbrauchen', says: 'Jemand muss es eben machen.' },
  punishes: { noun: 'strafen', says: 'Wer etwas tut, bezahlt dafür.' },
  forgives: { noun: 'verzeihen', says: 'Man bekommt noch eine Chance.' },
  conceals: { noun: 'verschweigen', says: 'Das müssen nicht alle wissen.' },
  reveals: { noun: 'offenlegen', says: 'Es kommt auf den Tisch.' },
  favours: { noun: 'Vorrechte geben', says: 'Manche dürfen mehr.' },
  levels: { noun: 'Vorrechte verweigern', says: 'Niemand bekommt eine eigene Regel.' },
  keeps_word: { noun: 'Wort halten', says: 'Ein Versprechen gilt.' },
  takes: { noun: 'nehmen, was andere haben', says: 'Gebraucht wird es woanders.' },
  entrusts: { noun: 'bitten statt befehlen', says: 'Man kann hier Nein sagen.' },
  tends: { noun: 'in Ordnung halten', says: 'Was kaputt ist, wird gerichtet.' },
  breaks_word: { noun: 'Wort brechen', says: 'Ein Versprechen ist auch nur ein Satz.' },
  harms: { noun: 'Gewalt antun', says: 'Wer im Weg steht, blutet.' },
};

export const OPPOSITE = {
  feeds_need: ['asks_return', 'looks_away'],
  asks_return: ['feeds_need'],
  looks_away: ['feeds_need', 'goes_first', 'tends'],
  opens: ['closes'],
  closes: ['opens'],
  commands: ['consults', 'entrusts'],
  consults: ['commands'],
  goes_first: ['spends_people', 'takes'],
  takes: ['goes_first'],
  entrusts: ['commands'],
  tends: ['looks_away'],
  spends_people: ['goes_first'],
  punishes: ['forgives'],
  forgives: ['punishes', 'harms'],
  harms: ['forgives'],
  conceals: ['reveals'],
  reveals: ['conceals'],
  favours: ['levels'],
  levels: ['favours'],
  keeps_word: ['breaks_word'],
  breaks_word: ['keeps_word'],
};

// Lasting effects a custom may have. `good` is the direction that helps the
// player, `price` the worth of one step. income acts every round, the values in
// `slow` every third round after the custom's birth, the rest permanently.
export const EFFECTS = {
  income: { good: 1, price: 3, max: 1, text: (n) => `Vorrat ${sign(n)} je Runde` },
  talks: { good: 1, price: 2, max: 1, text: (n) => (n > 0 ? 'ein Gespräch mehr je Runde' : 'ein Gespräch weniger je Runde') },
  obey: { good: 1, price: 1, max: 2, text: (n) => (n > 0 ? 'Aufträge werden eher angenommen' : 'Aufträge werden eher verweigert') },
  need: { good: -1, price: 2, max: 1, text: (n) => (n > 0 ? 'jede Not braucht mehr' : 'jede Not braucht weniger') },
  danger: { good: -1, price: 2, max: 1, text: (n) => (n > 0 ? 'jede Gefahr ist größer' : 'jede Gefahr ist kleiner') },
  grudge: { good: -1, price: 1, max: 1, slow: true, text: (n) => (n > 0 ? 'der Groll draußen wächst' : 'der Groll draußen sinkt') },
  mouths: { good: -1, price: 1, max: 2, slow: true, text: (n) => (n > 0 ? 'es kommen immer wieder Leute dazu' : 'nach und nach gehen Leute fort') },
  bond: { good: 1, price: 2, max: 1, slow: true, text: (n) => (n > 0 ? 'das Vertrauen aller wächst langsam' : 'das Vertrauen aller sinkt langsam') },
  place: { good: 1, price: 2, max: 1, slow: true, text: (n) => (n > 0 ? 'der Ort wird nach und nach besser' : 'der Ort verfällt nach und nach') },
};

function sign(n) {
  return n > 0 ? `+${n}` : String(n);
}

/** Worth of an effect set in points; harmful effects count positive with side = -1. */
export function worth(effects, side = 1) {
  let sum = 0;
  for (const [k, n] of Object.entries(effects ?? {})) sum += side * EFFECTS[k].good * n * EFFECTS[k].price;
  return sum;
}

export function effectText(effects) {
  return Object.entries(effects ?? {}).map(([k, n]) => EFFECTS[k].text(n));
}
