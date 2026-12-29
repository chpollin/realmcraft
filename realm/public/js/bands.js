// How a roll ends. The rules and the ruler on the page read the same line, so that no cell promises something else.

/** From this distance above the number a deed shines, and up to this distance below it both happen. */
const FAR = 4, NEAR = 2;
export const bandOf = (roll, need) => (roll === 1 ? 'eins' : roll === 10 || roll >= need + FAR ? 'glanz' : roll >= need ? 'gelungen' : roll >= need - NEAR ? 'knapp' : 'misslungen');
