// The books of the languages. German stands in the code and in the rulebook, English lies beside them, and for every
// other language the LLM writes a book once, which then stays beside the games of this computer.

import { AsyncLocalStorage } from 'node:async_hooks';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES } from './games.mjs';
import { GERMAN, keyOf, language, speakBy } from './public/js/say.js';
import { upper } from './public/js/text.js';

const MADE = join(GAMES, 'languages');
/** What the rules call things, German and English. */
const TERMS = { Spielleitung: 'game master', Regelwerk: 'rulebook', Blatt: 'sheet', Setzung: 'truth', Stärke: 'strength', Preis: 'price', Kerbe: 'notch', Riss: 'crack', Befehl: 'order', Runde: 'round', Kapitel: 'chapter', Ziel: 'aim', Zeichen: 'sign', Vorrat: 'store', 'fremde Macht': 'foreign power', Plan: 'plan', Gerücht: 'rumour', Tat: 'deed', verwüstet: 'laid waste' };
const PIECE = 45; // sentences in one request
const spoken = new AsyncLocalStorage();
speakBy(() => spoken.getStore());
/** Everything that is done in here, also what goes on afterwards, speaks this language. */
export const speaking = (book, work) => spoken.run(book, work);

/** Every sentence marked with the tag tr in a source, as its key. */
export function marked(src) {
  const out = [];
  /** Reads a template from behind its first backtick and returns where it ends. */
  function template(i, wanted) {
    const strings = [''];
    for (; src[i] !== '`'; i++) {
      if (i >= src.length) throw new Error('a sentence has no end');
      if (src[i] === '\\') { i++; strings[strings.length - 1] += src[i] === 'n' ? '\n' : src[i]; } else if (src[i] === '$' && src[i + 1] === '{') { i = code(i + 2, true); strings.push(''); } else strings[strings.length - 1] += src[i];
    }
    if (wanted) out.push(keyOf(strings));
    return i;
  }
  /** Reads code. inner: up to the brace that closes it. */
  function code(i, inner) {
    for (let depth = 0; i < src.length; i++) {
      const c = src[i];
      if (c === '`') i = template(i + 1, /(?:^|[^\w$.])tr$/.test(src.slice(Math.max(0, i - 3), i)));
      else if (inner && (c === '\'' || c === '"')) { while (src[++i] !== c) if (src[i] === '\\') i++; } else if (inner && c === '{') depth++; else if (inner && c === '}' && !depth--) return i;
    }
    return i;
  }
  code(0, false);
  return out;
}

const slug = (name) => name.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40);
const holes = (t) => (t.match(/\{\d+\}/g) ?? []).sort().join();
/** A translation is of use if it has the same places for names and numbers. The space at its ends is that of the German sentence. */
const fit = (key, text) => (typeof text === 'string' && text.trim() && holes(text) === holes(key) ? key.match(/^\s*/)[0] + text.trim() + key.match(/\s*$/)[0] : undefined);
const chapters = (text) => text.split(/^(?=## )/m).slice(1);

/** sources: folders whose code and pages are read. rules: the rulebook. own: a folder with the books that come with the game, as <id>.json and <id>.md. */
export function createLanguages({ sources, rules, own }) {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? (['drawing', 'prompts'].includes(f.name) ? [] : walk(join(dir, f.name))) : [join(dir, f.name)]));
  const files = sources.flatMap((s) => walk(fileURLToPath(s)));
  const keys = [...new Set(files.flatMap((f) => { const src = /\.(m?js|html)$/.test(f) ? readFileSync(f, 'utf8') : ''; return f.endsWith('.html') ? [...src.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]) : marked(src); }))];
  const german = readFileSync(rules, 'utf8'), books = new Map([['de', { ...GERMAN, rules: german }]]);

  function load(id) {
    const [json, md] = existsSync(new URL(`${id}.json`, own)) ? [new URL(`${id}.json`, own), new URL(`${id}.md`, own)] : [join(MADE, `${id}.json`), join(MADE, `${id}.md`)];
    if (!existsSync(json)) return null;
    const book = JSON.parse(readFileSync(json, 'utf8'));
    return { ...book, id, words: Object.fromEntries(Object.entries(book.words).map(([k, v]) => [k, fit(k, v)]).filter(([, v]) => v)), rules: readFileSync(md, 'utf8') };
  }
  /** The book with this name, if there is one. Of a tag like fr-CA the first part counts. */
  function find(wish) {
    const id = slug(String(wish ?? ''));
    for (const x of [id, id.split('-')[0], ...listed().filter((b) => slug(b.name) === id || b.tag === String(wish).split('-')[0]).map((b) => b.id)]) { if (!x) continue; if (!books.has(x)) { const book = load(x); if (book) books.set(x, book); } if (books.has(x)) return books.get(x); }
    return null;
  }
  const known = () => ['de', ...readdirSync(own).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)), ...(existsSync(MADE) ? readdirSync(MADE).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [])];
  const listed = () => [...new Set(known())].map((id) => { const b = books.get(id) ?? load(id); books.set(id, b); return { id, name: b.name, tag: b.tag }; });

  const making = new Map();
  /** The LLM writes the book of a language. What it leaves out is said in English. */
  async function write(name, llm) {
    const id = slug(name), en = find('en'), old = find(id), words = { ...old?.words }, pieces = [], open = keys.filter((k) => !words[k]);
    for (let i = 0; i < open.length; i += PIECE) pieces.push(open.slice(i, i + PIECE));
    let tag = old?.tag ?? '', called = old?.name ?? '';
    // First the words of the rules, so that every piece calls the same thing by the same name.
    const first = await llm.json('translate', { language: name, terms: TERMS }).catch(() => ({})), terms = Object.fromEntries(Object.entries(TERMS).map(([k, v]) => [k, typeof first.terms?.[k] === 'string' ? first.terms[k] : v]));
    const ask = async (list) => {
      const got = await llm.json('translate', { language: name, terms, sentences: Object.fromEntries(list.map((k, i) => [`s${i}`, { german: k, ...(en?.words[k] ? { english: en.words[k] } : {}) }])) });
      tag ||= /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(got.tag) ? got.tag : ''; called ||= typeof got.name === 'string' ? got.name.trim().slice(0, 40) : '';
      list.forEach((k, i) => { const t = fit(k, (got.sentences ?? got)[`s${i}`]); if (t) words[k] = t; });
      return list.filter((k) => !words[k]);
    };
    const part = async (list) => { const left = await ask(list); if (left.length) await ask(left); };
    // A rule that the LLM does not write to its end stays readable in English.
    const rule = async (text, i) => { const got = await llm.json('translate', { language: name, terms, chapter: text, english: chapters(en.rules)[i] }).catch(() => ({})), t = typeof got.chapter === 'string' ? got.chapter.trim() : ''; return /^## \S/.test(t) ? `${t}\n\n` : chapters(en.rules)[i]; };
    const [, ...rules] = await Promise.all([Promise.all(pieces.map(part)), ...chapters(german).map(rule)]);
    if (Object.keys(words).length < keys.length / 2) throw new Error('hardly anything was translated');
    const book = { name: called || name, tag: tag || 'und', words: Object.fromEntries(keys.map((k) => [k, words[k] ?? en?.words[k]]).filter(([, v]) => v)) }, text = `# ${upper(terms.Regelwerk)}\n\n${rules.join('')}`;
    mkdirSync(MADE, { recursive: true });
    writeFileSync(join(MADE, `${id}.md`), text);
    writeFileSync(join(MADE, `${id}.json`), `${JSON.stringify(book, null, 1)}\n`);
    books.set(id, { ...book, id, rules: text });
    return books.get(id);
  }
  /** Finds the book of a language or has it written. A book from before the code had new sentences is completed. */
  async function make(name, llm) {
    const wish = String(name ?? '').trim().slice(0, 40), id = slug(wish), have = find(wish);
    if (!id) return null;
    if (have && (have.id === 'de' || keys.every((k) => have.words[k]))) return have;
    if (!making.has(id)) making.set(id, write(have?.id ?? wish, llm).finally(() => making.delete(id)));
    return making.get(id);
  }
  return { keys, find, listed, make };
}

/**
 * A prompt for players who speak another language. The prompts are written in German and give German examples, so the
 * language is named wherever they name German, and an instruction follows at the end.
 */
export function inTheirs(prompt, { id, name } = language()) {
  if (id === 'de') return prompt;
  return `${prompt.replace(/auf Deutsch/g, `in der Sprache ${name}`).replace('Natürliches Deutsch', `Natürliche Sprache (${name})`).replace('Wörtliche Rede steht in „…“.', 'Wörtliche Rede steht in den Anführungszeichen dieser Sprache.')}

## Language of the players: ${name}

The players read and write ${name}. These instructions are in German only because their author is. Every text a player will read is written in ${name}, as naturally as if everything here were written in it: names, titles, rules, descriptions, the short name of an order in \`short\`, speech, the states in \`as\`, and sentences for which German examples stand above. No German word appears in such a text, not even a pronoun such as „ihr“, and speech stands in the quotation marks of ${name}, never in German ones. The keys of the JSON, every \`id\` and the fixed values listed above for \`kind\`, \`side\`, \`do\`, \`by\`, \`of\`, \`owner\` and the like, „wir“, „sie“, „offen“ and „niemand“ included, stay exactly as they stand above.`;
}
