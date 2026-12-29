// One card in the middle of the map, for the moments in which something has to be decided or read before it goes on.

import { el } from './dom.js';
import { icon } from './icon.js';
import { tr } from './say.js';

const box = document.getElementById('event');
let answer = null;
box.addEventListener('cancel', (e) => { e.preventDefault(); if (box.dataset.loose) answer?.({ back: true }); });
// A browser may close a card at the second Escape whatever the page says. What has to be answered comes back.
box.addEventListener('close', () => { if (answer && !box.open) box.showModal(); });

/** Shows a card. lines: what stands in it. hold: the LLM still writes, and nothing can be done. */
export function show({ sign, title, lines = [], hold = '', cls = '' }, ...more) {
  box.className = cls;
  box.setAttribute('aria-label', title);
  box.replaceChildren(el('h2', { tabIndex: -1 }, sign ? icon(sign) : null, title), el('div.lines', [lines].flat(9).filter(Boolean)), ...more, hold ? el('p.hold', { role: 'status' }, hold) : '');
  if (!box.open) box.showModal();
}
export function close() { answer = null; if (box.open) box.close(); }

/**
 * Asks and waits. ways: [{ strong, text, value }] to choose from. field: a line to write in, with its hint and draft.
 * go: the word on the button. loose: whether one may leave without an answer, and the word for it. Returns { value }, { text } or { back }.
 */
export function ask({ ways = [], field, go = tr`weiter`, loose = '', ...card }) {
  return new Promise((ok) => {
    answer = (a) => { answer = null; ok(a); };
    const input = field ? el('textarea', { rows: field.rows ?? 1, maxLength: 1200, value: field.draft ?? '', placeholder: field.hint ?? '', 'aria-label': field.label }) : null;
    const form = el('form', input, el('div.go', loose ? el('button.back', { type: 'button', onclick: () => answer?.({ back: true }) }, loose) : null, ways.length && !field ? null : el('button.on', { type: 'submit' }, icon('play'), el('span', go))));
    form.addEventListener('submit', (e) => { e.preventDefault(); if (!input) answer?.({ value: true }); else if (input.value.trim()) answer?.({ text: input.value.trim() }); });
    input?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!e.repeat) form.requestSubmit(); } });
    show(card, ways.length ? el('ol.choices', { role: 'list' }, ways.map((w) => el('li', el('button', { type: 'button', onclick: () => answer?.({ value: w.value }) }, w.strong ? el('b', `${w.strong} `) : null, w.text)))) : '', form);
    if (loose) box.dataset.loose = '1'; else delete box.dataset.loose;
    // A key that is still held from before must not answer.
    const first = input ?? (ways.length ? box.querySelector('h2') : form.querySelector('.on'));
    first?.addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
    first?.focus();
  });
}
