// The kinds of lines that stand above the input line.

import { el } from './dom.js';
import { icon } from './icon.js';
import { inWorld } from './text.js';
import { tr } from './say.js';

export const text = (t, cls = '') => el(`p.prose${cls ? `.${cls}` : ''}`, t);
/** What a player said stands in a bubble with a person before it. What is told has no frame, and a question has its answers in one. */
export const said = (who, t) => el('p.mine', icon('you', who === 'Du' ? tr`Du` : ''), el('span.bubble', who && who !== 'Du' ? el('b', `${who} `) : null, t));

/** The one place where an answer is wanted. ways: [{ text, note, sign, value }], chosen by a click or by their number. */
export const asks = (question, ways, onChoose, cls = '', note = '', lead = '') => el('section.asks.wide', { 'aria-label': tr`Du bist dran` }, el('span.sign', { 'aria-hidden': 'true' }, '?'), el('div', lead ? el('p.soft', lead) : null, question ? el('p.asked', question) : null, note ? el('p.soft', note) : null,
  el(`ol.ways${cls ? `.${cls}` : ''}`, { role: 'list' }, ways.map((w, i) => el('li', el('button', { type: 'button', onclick: () => onChoose(w.value) }, el('span.key', { 'aria-hidden': 'true' }, String(i + 1)), el('span', w.strong ? el('b', `${w.strong} `) : null, w.text), w.sign ? icon(w.sign) : null))))));

const KIND = { '': ['plain', '', ''],  '-': ['minus', '−', tr`Es kostet: `], '+': ['plus', '+', tr`Es bringt: `], '?': ['open', '?', tr`Offen: `] };
/** sign: a drawn sign in place of the plain mark, where one says more. */
export function row({ k, text: t, note, broken, sign }) {
  const [cls, mark, spoken] = KIND[k ?? ''] ?? KIND[''];
  return el(`div.row.${cls}${broken ? '.broken' : ''}${note?.length > 34 ? '.below' : ''}`, el('span.mark', { 'aria-hidden': 'true' }, sign ? icon(sign) : mark), el('span', el('span.sr', spoken), el('span.what', inWorld(t))), note ? el('span.note', note) : null);
}
/** Steps of which one is the present one. */
export const steps = (name, words, at) => el('ol.way', { role: 'list', 'aria-label': name }, words.map((w, i) => el(i < at ? 'li.past' : i === at ? 'li.here' : 'li', { 'aria-current': i === at ? 'step' : undefined }, w)));
