// The game speaks the language of its players: the books are complete, and a world keeps the language it was thought up in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const folder = mkdtempSync(join(tmpdir(), 'realm-lang-'));
process.env.REALMCRAFT_GAMES = folder;
process.env.REALMCRAFT_LLM = 'fake';
const { LANGUAGES } = await import('../../realm/table.mjs');
const { inTheirs, marked, speaking } = await import('../../shared/languages.mjs');
const { tr } = await import('../../shared/public/js/say.js');
const { serve } = await import('../../realm/server.mjs');

let server;
test.before(async () => { server = await serve({ port: 0, seed: () => 7 }); });
test.after(async () => { await server.close(); rmSync(folder, { recursive: true, force: true }); });
const get = (path, language = 'de') => fetch(`${server.url}api/${path}`, { headers: { 'x-language': language } }).then((r) => r.json());
const post = (path, body, language = 'de') => fetch(`${server.url}api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-language': language }, body: JSON.stringify(body) }).then((r) => r.json());

test('the sentences are found in the code, also one within another', () => {
  assert.deepEqual(marked('const a = tr`Eins ${b ? tr`zwei ${"}"}` : `nein`} drei`; str`vier`;'), ['zwei {0}', 'Eins {0} drei']);
  assert.ok(LANGUAGES.keys.length > 400);
});
test('the English book is complete, has nothing left over and keeps every place for a name or number', () => {
  const raw = JSON.parse(readFileSync(new URL('../../realm/languages/en.json', import.meta.url), 'utf8')).words, en = LANGUAGES.find('en-GB');
  assert.deepEqual(LANGUAGES.keys.filter((k) => !en.words[k]), [], 'write these sentences into realm/languages/en.json');
  assert.deepEqual(Object.keys(raw).filter((k) => !LANGUAGES.keys.includes(k)), [], 'these are no longer in the code');
  const numbers = (t) => t.split(/^## /m).map((c) => (c.match(/\d+/g) ?? []).sort().join());
  assert.deepEqual(numbers(en.rules), numbers(readFileSync(new URL('../../realm/rules.md', import.meta.url), 'utf8')), 'both rulebooks have the same chapters and numbers');
});
test('no German sentence for players is left unmarked in the pages', () => {
  const dir = new URL('../../realm/public/js/', import.meta.url);
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/'([^'`\n]*[äöüß][^'`\n]*)'/g)) assert.equal(m[1], 'glänzt', f);
});
test('Claude is told the language, and German stays as it was', () => {
  const prompt = 'Du antwortest auf Deutsch.';
  assert.equal(inTheirs(prompt), prompt);
  speaking(LANGUAGES.find('en'), () => { assert.match(inTheirs(prompt), /^Du antwortest in der Sprache English\.[\s\S]*Every text a player will read is written in English/); assert.equal(tr`Runde ${3}`, 'Round 3'); });
  assert.equal(tr`Runde ${3}`, 'Runde 3');
});
test('a world and its games keep their language, whatever the page speaks', async () => {
  const { key } = await post('build', { words: 'A bridge of salt' }, 'en');
  let m;
  do m = await get(`made?key=${key}`, 'en'); while (m.state === 'writing');
  const { view } = await post('begin', { id: m.world.id, aim: 'The bridge shall stand.' }, 'de');
  assert.equal((await get(`words?game=${view.id}&language=de`)).tag, 'en');
  assert.equal((await post('hear', { game: view.id, words: '' }, 'de')).refused ?? 'x', (await post('hear', { game: view.id, words: '' }, 'en')).refused ?? 'x');
  assert.match((await get('rules', 'en')).text, /^# The rulebook/);
  assert.equal((await post('build', { words: '' }, 'en')).refused, 'What kind of world shall it be? One sentence is enough.');
});
test('a language nobody has used yet is written once, and what Claude leaves out is said in English', async () => {
  let asked = 0;
  const llm = { json: async (_, input) => { asked++; if (!input.chapter && !input.sentences) return { terms: { Regelwerk: 'Les règles' } }; if (input.chapter) return { chapter: input.chapter.startsWith('## 2') ? 'kaputt' : input.chapter.replace(/^## (\d+)\..*/, '## $1. Oui') }; return { name: 'Français', tag: 'fr', sentences: Object.fromEntries(Object.entries(input.sentences).map(([k, s]) => [k, s.german === 'Karte' ? '' : s.german === '{0} von 10' ? 'sur dix' : `fr ${s.german}`])) }; } };
  const [book, same] = await Promise.all([LANGUAGES.make('Französisch', llm), LANGUAGES.make('Französisch', llm)]);
  assert.equal(book, same);
  assert.deepEqual([book.name, book.tag, book.words.Karte, book.words['{0} von 10'], book.words.Leute], ['Français', 'fr', 'Map', '{0} in 10', 'fr Leute']);
  assert.match(book.rules, /^# Les règles[\s\S]*## 1\. Oui[\s\S]*## 2\. Everything that matters/);
  const before = asked;
  for (const wish of ['Französisch', 'fr-CA', 'Français']) assert.equal((await LANGUAGES.make(wish, llm)).id, book.id);
  assert.equal(asked, before);
  assert.deepEqual(LANGUAGES.listed().map((l) => l.id), ['de', 'en', 'französisch'].map((x) => x.normalize('NFKD').replace(/\p{M}/gu, '')));
});
