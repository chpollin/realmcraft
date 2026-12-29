// In which language the program speaks. Its sentences stand in the code in German, each marked with the tag tr, and a book gives
// them in another language. The code works on the server and in the page. shared/languages.mjs finds or makes the books.

export const GERMAN = { id: 'de', tag: 'de', name: 'Deutsch', words: {} };
let now = () => GERMAN;
/** The server answers for games in several languages at once, so it says for each request which one is meant. */
export const speakBy = (find) => { now = find; };
/** { id, tag, name, words } */
export const language = () => now() ?? GERMAN;

/** The key of a sentence: its German text with {0}, {1} and so on for what is put in. */
export const keyOf = (strings) => strings.reduce((all, s, i) => `${all}{${i - 1}}${s}`);
export const fill = (text, values) => text.replace(/\{(\d+)\}/g, (_, i) => values[i] ?? '');
/** Says a sentence in the language of the players. What a book does not have stays German. */
export function tr(strings, ...values) { const key = keyOf(strings); return fill(language().words[key] ?? key, values); }

// A page that wants it asks for its book before anything else runs. A game speaks the language in which its world was thought up.
const root = globalThis.document?.documentElement, CHOSEN = 'realmcraft.language';
export const choose = (id) => { try { localStorage.setItem(CHOSEN, id); } catch { /* asked again next time */ } };
if (root && 'words' in root.dataset) {
  let wish = '';
  // What somebody has chosen here counts first, then what the harness says in the address, then the browser.
  try { wish = localStorage.getItem(CHOSEN) ?? ''; } catch { /* the browser says it */ }
  try {
    const book = await (await fetch(`/api/words?${new URLSearchParams({ language: wish || new URLSearchParams(location.search).get('language') || navigator.language, game: root.dataset.words === 'game' ? decodeURIComponent(location.hash.slice(1)) : '' })}`, { cache: 'no-store' })).json();
    if (book.words) { now = () => book; root.lang = book.tag; }
  } catch { /* German, as the page is written */ }
  for (const node of document.querySelectorAll('[aria-label]')) node.setAttribute('aria-label', language().words[node.getAttribute('aria-label')] ?? node.getAttribute('aria-label'));
}
