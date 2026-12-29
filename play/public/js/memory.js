// What was openly said in each round, so that a law can show the words it comes from. Public words only, and only until the tab closes.

const key = (game) => `realmcraft:${game}`;
const read = (game) => { try { return JSON.parse(sessionStorage.getItem(key(game))) ?? {}; } catch { return {}; } };

export const remembered = (game, round) => read(game)[round] ?? '';
export function remember(view) {
  const all = read(view.game);
  for (const r of [view.last, ...(view.scene?.because ?? [])]) if (r?.said) all[r.round] = r.said;
  try { sessionStorage.setItem(key(view.game), JSON.stringify(all)); } catch { /* without storage the laws show only their rounds */ }
}
