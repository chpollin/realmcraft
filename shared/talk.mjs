// The talk in which a world is thought up, as the page sends it.

const TURNS = 24;
const NOTES = ['name', 'ort', 'du', 'voelker', 'knapp', 'regeln', 'glaube', 'ton'];
const plainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const listOf = (v) => (Array.isArray(v) ? v : []);

/** What was said about a world that is not made yet. It comes from the page each time, so nothing has to be kept here. */
export function talkOf({ turns, notes }) {
  const short = (v, most) => (typeof v === 'string' ? v.trim().slice(0, most) : '');
  return {
    turns: listOf(turns).filter(plainObject).slice(-TURNS).map((t) => ({ said: short(t.said, 4000), ...(short(t.piece, 600) ? { piece: short(t.piece, 600), ask: short(t.ask, 300) } : {}) })).filter((t) => t.said),
    notes: Object.fromEntries(NOTES.map((k) => [k, short(plainObject(notes) ? notes[k] : '', 200)]).filter(([, v]) => v)),
  };
}
