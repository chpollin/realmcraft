// A new world is thought up in a talk. Claude adds one piece and asks one question at a time,
// and what is settled stands on a sheet beside it. Nothing is made before somebody says so.

import { el } from './dom.js';
import * as stage from './stage.js';
import { Failed, talk } from './net.js';
import { asks, said as bubble } from './lines.js';
import { icon } from './icon.js';
import { start } from './text.js';
import { readable } from './readable.js';
import { show } from './picture.js';

const SHEET = [['ort', 'Ort', 'place', 'wo es ist'], ['du', 'Du', 'you', 'wer du bist'], ['voelker', 'Völker', 'people', 'wer hier lebt'], ['knapp', 'Knapp', 'scarce', 'was knapp ist'], ['regeln', 'Regeln', 'law', 'was hier gilt'], ['glaube', 'Glaube', 'faith', 'woran man glaubt'], ['ton', 'Ton', 'tone', 'wie hart, wie heiter']];
const YOURS = 'Entscheide du.';
const KEPT = 'realmcraft.talk';

/** A talk survives a closed page, because it may have taken a while. */
export const kept = () => { try { const t = JSON.parse(localStorage.getItem(KEPT)); return Array.isArray(t?.turns) && t.turns.length ? t : null; } catch { return null; } };
const keep = (t) => { try { localStorage.setItem(KEPT, JSON.stringify(t)); } catch { /* it lives as long as the page */ } };
export const forget = () => { try { localStorage.removeItem(KEPT); } catch { /* nothing was kept */ } };

const string = (v) => (typeof v === 'string' ? v : '');
/** What the notes were before a turn, so that a step can be taken back. */
const notesAt = (turns) => Object.assign({}, ...turns.map((t) => t.notes ?? {}));

/** Talks until the world is to be made. Returns { talk } or {} for another beginning. */
export async function converse({ turns, notice = '' }) {
  let draft = '';
  stage.clear();
  stage.mode('talk');
  stage.where('eine neue Welt');
  const said = el('div'), piece = el('p.told'), open = el('div');
  const name = el('h2'), sheet = el('dl'), missing = el('ul.missing', { role: 'list' });
  stage.lines(el('div.talk', el('div.now', el('div', said, piece), open), el('aside.leaf', { 'aria-label': 'Was schon feststeht' }, name, sheet, missing)));

  const fill = (t, notes, fresh = {}) => {
    said.replaceChildren(el('div', { title: t.said }, bubble('Du', start(t.said, 140))));
    piece.textContent = string(t.piece);
    name.textContent = string(notes.name) || 'noch ohne Namen';
    name.classList.toggle('soft', !notes.name);
    sheet.replaceChildren(...SHEET.filter(([key]) => notes[key]).map(([key, label, sign]) => el(fresh[key] ? 'div.new' : 'div', el('dt', icon(sign, label)),
      el('dd', el('button', { type: 'button', title: `${label} ändern`, onclick: () => stage.write(`${label}: ${notes[key]}`) }, notes[key])))));
    // What is still open is only a sign with a few words. A click begins the sentence.
    missing.replaceChildren(...SHEET.filter(([key]) => !notes[key]).map(([, label, sign, open]) => el('li', el('button', { type: 'button', title: 'noch offen, selbst bestimmen', onclick: () => stage.write(`${label}: `) }, icon(sign), open))));
  };
  // The question comes together with its answers, so that nothing moves while it is read.
  const choices = (question, list) => open.replaceChildren(asks(question, [...list.map((w) => ({ text: w, value: { text: w } })), { text: 'Claude entscheidet', sign: 'die', value: { text: YOURS } }], stage.reply));
  const paper = () => show({ world: '', blank: true, situation: '', step: 'start', person: '', phase: 'start', round: 0, pale: .3, words: `${turns.map((t) => `${t.said} ${t.piece ?? ''}`).join(' ')} ` });

  for (;;) {
    let last = turns.at(-1);
    if (!last.piece) {
      const before = notesAt(turns.slice(0, -1));
      let got = {}, text = '';
      open.replaceChildren();
      fill(last, before);
      paper();
      stage.notice(); stage.strip(); stage.foot();
      stage.hold(turns.length > 1 ? 'Claude denkt weiter' : 'Claude denkt sich hinein');
      stage.writing(true);
      try {
        await talk({ turns: turns.map((t) => ({ said: t.said, piece: t.piece, ask: t.ask })), notes: before }, (part) => {
          text += part;
          got = readable(text);
          const notes = got.notes && typeof got.notes === 'object' ? got.notes : {};
          fill({ ...last, piece: got.piece }, { ...before, ...notes }, notes);
        });
        if (!string(got.piece)) throw new Failed('Claude hat nicht zu Ende gesprochen. Versuch es noch einmal.');
      } catch (e) {
        stage.writing(false);
        notice = e.message;
        draft = last.said;
        turns = turns.slice(0, -1);
        if (!turns.length) return { failed: notice, said: draft };
        continue;
      }
      stage.writing(false);
      const notes = Object.fromEntries(Object.entries(got.notes ?? {}).filter(([k, v]) => (k === 'name' || SHEET.some(([x]) => x === k)) && string(v)));
      last = { said: last.said, piece: got.piece, ask: string(got.ask), ways: (Array.isArray(got.ways) ? got.ways : []).filter(string).slice(0, 3), notes };
      turns = [...turns.slice(0, -1), last];
      keep({ turns });
    }
    const notes = notesAt(turns);
    fill(last, notes, last.notes);
    choices(string(last.ask), last.ways ?? []);
    stage.notice(notice); notice = '';
    stage.strip(stage.make('Welt bauen und spielen', { make: true }), el('span.soft', SHEET.some(([k]) => !notes[k]) ? 'Geht jederzeit, den Rest erfindet Claude.' : ''),
      el('span.steps', turns.length > 1 ? stage.quiet('zurück', { undo: true }, { sign: 'back' }) : null, stage.quiet('neu anfangen', { back: true }, { sign: 'again' })));
    stage.foot();
    const a = await stage.ask({ draft, hint: `1 bis ${(last.ways ?? []).length + 1} oder eigene Worte`, label: last.ask || 'Wie geht es weiter?', most: 4000 });
    draft = '';
    if (a.back) { forget(); return {}; }
    if (a.make) return { talk: { turns: turns.map((t) => ({ said: t.said, piece: t.piece, ask: t.ask })), notes }, turns };
    if (a.undo) { draft = turns.at(-1).said; turns = turns.slice(0, -1); keep({ turns }); continue; }
    const words = string(a.text).trim();
    if (!words) continue;
    const picked = /^[1-4]$/.test(words) ? [...(last.ways ?? []), YOURS][words - 1] : words;
    if (picked) turns = [...turns, { said: picked }];
  }
}
