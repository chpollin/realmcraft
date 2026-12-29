// A new world is thought up in a talk. The LLM adds one piece and asks one question at a time,
// and what is settled stands on a sheet beside it. Nothing is made before somebody says so.

import { el } from './dom.js';
import * as stage from './stage.js';
import { Failed, talk } from './net.js';
import { asks, said as bubble } from './lines.js';
import { icon } from './icon.js';
import { start } from './text.js';
import { readable } from './readable.js';
import { show } from './picture.js';
import { tr } from './say.js';

const SHEET = [['ort', tr`Ort`, 'place', tr`wo es ist`], ['du', tr`Du`, 'you', tr`wer du bist`], ['voelker', tr`Völker`, 'people', tr`wer hier lebt`], ['knapp', tr`Knapp`, 'scarce', tr`was knapp ist`], ['regeln', tr`Regeln`, 'law', tr`was hier gilt`], ['glaube', tr`Glaube`, 'faith', tr`woran man glaubt`], ['ton', tr`Ton`, 'tone', tr`wie hart, wie heiter`]];
const YOURS = tr`Entscheide du.`;
/** So many questions are asked. Whoever likes can go on after them, and nobody has to answer any. */
const QUESTIONS = 3;
const KEPT = 'realmcraft.talk';

/** A talk survives a closed page, because it may have taken a while. */
export const kept = () => { try { const t = JSON.parse(localStorage.getItem(KEPT)); return Array.isArray(t?.turns) && t.turns.length ? t : null; } catch { return null; } };
const keep = (t) => { try { localStorage.setItem(KEPT, JSON.stringify(t)); } catch { /* it lives as long as the page */ } };
export const forget = () => { try { localStorage.removeItem(KEPT); } catch { /* nothing was kept */ } };

const string = (v) => (typeof v === 'string' ? v : '');
/** What the notes were before a turn, so that a step can be taken back. */
const notesAt = (turns) => Object.assign({}, ...turns.map((t) => t.notes ?? {}));

/** Talks until the world is to be made. Returns { talk } or {} for another beginning. */
export async function converse({ turns, notice = '', style, where = () => stage.where(tr`eine neue Welt`), paint = null }) {
  let draft = '', more = false;
  stage.clear();
  stage.mode('talk');
  where();
  const said = el('div'), piece = el('p.told'), open = el('div');
  const name = el('h2'), sheet = el('dl'), missing = el('ul.missing', { role: 'list' });
  stage.lines(el('div.talk', el('div.now', el('div', said, piece), open), el('aside.leaf', { 'aria-label': tr`Was schon feststeht` }, name, sheet, missing)));

  const fill = (t, notes, fresh = {}) => {
    said.replaceChildren(el('div', { title: t.said }, bubble('Du', start(t.said, 140))));
    piece.textContent = string(t.piece).replace(/[*#]+/g, '');
    name.textContent = string(notes.name) || tr`noch ohne Namen`;
    name.classList.toggle('soft', !notes.name);
    sheet.replaceChildren(...SHEET.filter(([key]) => notes[key]).map(([key, label, sign]) => el(fresh[key] ? 'div.new' : 'div', el('dt', icon(sign, label)),
      el('dd', el('button', { type: 'button', title: tr`${label} ändern`, onclick: () => stage.write(`${label}: ${notes[key]}`) }, notes[key])))));
    // What is still open is only a sign with a few words. A click begins the sentence.
    missing.hidden = SHEET.every(([key]) => notes[key]);
    missing.replaceChildren(SHEET.every(([key]) => notes[key]) ? '' : el('li.soft', tr`Noch offen, wird sonst erfunden`), ...SHEET.filter(([key]) => !notes[key]).map(([, label, sign, open]) => el('li', el('button', { type: 'button', title: tr`noch offen, selbst bestimmen`, onclick: () => stage.write(`${label}: `) }, icon(sign), open))));
  };
  // The question comes together with its answers, so that nothing moves while it is read.
  const choices = (question, list) => open.replaceChildren(asks(question, [...list.map((w) => ({ text: w, value: { text: w } })), { text: tr`Die Spielleitung entscheidet`, sign: 'die', value: { text: YOURS } }], stage.reply, '', turns.length > QUESTIONS ? tr`Noch eine Frage` : tr`Frage ${turns.length} von ${QUESTIONS}`));
  const paper = () => paint?.(turns.map((t) => t.said === YOURS ? t.piece ?? '' : t.said).join(' ')) ?? show({ world: '', blank: true, situation: '', step: 'start', person: '', phase: 'start', round: 0, pale: .3, style, words: `${turns.map((t) => `${t.said} ${t.piece ?? ''}`).join(' ')} ` });

  for (;;) {
    let last = turns.at(-1);
    if (!last.piece) {
      const before = notesAt(turns.slice(0, -1));
      let got = {}, text = '';
      open.replaceChildren();
      fill(last, before);
      paper();
      stage.notice(); stage.strip(); stage.foot();
      stage.hold(turns.length > 1 ? tr`Die Spielleitung denkt weiter` : tr`Die Spielleitung denkt sich hinein`);
      stage.writing(true);
      try {
        await talk({ turns: turns.map((t) => ({ said: t.said, piece: t.piece, ask: t.ask })), notes: before }, (part) => {
          text += part;
          got = readable(text);
          const notes = got.notes && typeof got.notes === 'object' ? got.notes : {};
          fill({ ...last, piece: got.piece }, { ...before, ...notes }, notes);
        });
        if (!string(got.piece)) throw new Failed(tr`Die Spielleitung hat nicht zu Ende gesprochen. Versuch es noch einmal.`);
      } catch (e) {
        stage.writing(false);
        notice = e.message;
        draft = last.said;
        turns = turns.slice(0, -1);
        more = turns.length > QUESTIONS;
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
    const enough = turns.length > QUESTIONS && !more;
    if (enough) open.replaceChildren(el('section.enough', el('p.asked', tr`Drei Fragen sind beantwortet. Das genügt für eine Welt.`), el('p.soft', tr`Die Spielleitung macht daraus Menschen, Gegner, Regeln und eine Karte.`), stage.make(tr`Welt bauen`, { make: true }))); else choices(string(last.ask), last.ways ?? []);
    stage.notice(notice); notice = '';
    stage.strip(enough ? stage.quiet(tr`noch eine Frage beantworten`, { more: true }) : stage.quiet(tr`Fragen überspringen und die Welt gleich bauen`, { make: true }, { sign: 'play' }),
      el('span.steps', turns.length > 1 ? stage.quiet(tr`zurück`, { undo: true }, { sign: 'back' }) : null, stage.quiet(tr`neu anfangen`, { back: true }, { sign: 'again' })));
    stage.foot();
    // The button that leads on must not lie below the edge of the window.
    if (enough) open.scrollIntoView({ block: 'end' });
    const a = enough ? await stage.wordless() : await stage.ask({ draft, hint: tr`Oder antworte mit eigenen Worten`, label: last.ask || tr`Wie geht es weiter?`, most: 4000 });
    draft = '';
    if (a.more || a.write) { more = true; draft = a.write ?? ''; continue; }
    more = false;
    if (a.back) { forget(); return {}; }
    if (a.make) return { talk: { turns: turns.map((t) => ({ said: t.said, piece: t.piece, ask: t.ask })), notes }, turns };
    if (a.undo) { draft = turns.at(-1).said; turns = turns.slice(0, -1); more = turns.length > QUESTIONS; keep({ turns }); continue; }
    const words = string(a.text).trim();
    if (!words) continue;
    const picked = /^[1-4]$/.test(words) ? [...(last.ways ?? []), YOURS][words - 1] : words;
    if (picked) turns = [...turns, { said: picked }];
  }
}
