// Small helpers for sentences. Those for the first version of the game know German only.

import { tr } from './say.js';

export const list = (names, and = tr`und`) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}`);
export const quote = (s) => (/^[„“"»«「]/.test(s) ? s : tr`„${s}“`);
/** One sentence from a text or from a list of effects. */
export const together = (v) => list([v].flat().filter(Boolean));
export const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const sentence = (s) => (/[.!?…“”"»。！？]$/.test(s) ? s : `${s}.`);
/** The beginning of a long text, never cut within a word. */
export const start = (s, most) => (s.length > most ? `${s.slice(0, most).replace(/\s+\S*$/, '')} …` : s);
export const bare = (noun) => upper(noun.replace(/^(der|die|das)\s+/i, ''));

/** Cuts a text into steps of whole sentences. The last sentence of a hook is a question and stays with what leads to it. */
export function beats(text, size = 230) {
  const out = [];
  for (const s of text.trim().split(/(?<=[.!?][“"]?)\s+(?=[A-ZÄÖÜ„"])/)) {
    if (out.length && (out.at(-1).length + s.length < size)) out[out.length - 1] += ` ${s}`;
    else out.push(s);
  }
  return out;
}

let stores = 'Vorrat';
/** What the rules count as „Vorrat“ is called on the page as the running world calls it. */
export const callStores = (noun) => { stores = noun ? bare(noun) : 'Vorrat'; };
export const inWorld = (t) => t.replace(/\bVorrat(?= [+−-]\d)/g, stores).replace(/(\d) vom Vorrat\b/g, `$1 ${stores}`);

export const agrees = (s, final) => (s === '' && !final) || /^(ja|jo|ok|okay|genau|passt|gut|einverstanden|(ja,? )?so machen wir(’s|'s| es| das)?|(ja,? )?machen wir( so| das| es)?)[.!]*$/i.test(s);
export const declines = (s) => /^(nein|ne|nee|doch nicht|lieber nicht|lass(en wir)? (es|das)|nicht)[.!]*$/i.test(s);
