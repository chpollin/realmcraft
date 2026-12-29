// One card in the middle of the map, for the moments in which something has to be decided or read before it goes on.

import { el } from './dom.js';
import { icon } from './icon.js';
import { tr } from './say.js';

const box = document.getElementById('event');
let answer = null;
box.addEventListener('cancel', (e) => { e.preventDefault(); if (box.dataset.loose) answer?.(box.dataset.loose === 'stay' ? { value: true } : { back: true }); });
// A browser may close a card at the second Escape whatever the page says. What has to be answered comes back.
box.addEventListener('close', () => { if (answer && !box.open) box.showModal(); });

/** Shows a card. lines: what stands in it. hold: the LLM still writes, and nothing can be done. */
export function show({ sign, title, lines = [], hold = '', cls = '' }, ...more) {
  box.className = cls;
  box.setAttribute('aria-label', title);
  box.replaceChildren(el('h2', { tabIndex: -1 }, sign ? icon(sign) : null, title), el('div.lines', [lines].flat(9).filter(Boolean)), ...more, hold ? el('p.hold', { role: 'status' }, hold) : '');
  if (!box.open) box.showModal();
}
/** Nothing of a card stays in the page, because the next one at the screen may be somebody else. */
export function close() { answer = null; if (box.open) box.close(); box.replaceChildren(); }

/**
 * Asks and waits. ways: [{ strong, text, value }] to choose from. field: a line to write in, with its hint and draft.
 * go: the word on the button. loose: whether one may leave without an answer, and the word for it. calm: leaving is the harmless answer, so Enter means it. stay: Escape goes on instead of leaving.
 * Returns { value }, { text } or { back }.
 */
export function ask({ ways = [], field, go = tr`weiter`, loose = '', calm = false, stay = false, ...card }) {
  return new Promise((ok) => {
    answer = (a) => { answer = null; ok(a); };
    const since = performance.now(), cover = card.cls === 'cover';
    const input = field ? el('textarea', { rows: field.rows ?? 1, maxLength: 1200, value: field.draft ?? '', placeholder: field.hint ?? '', 'aria-label': field.label }) : null;
    const form = el('form', input, el('div.go', loose ? el('button.back', { type: 'button', onclick: () => answer?.({ back: true }) }, loose) : null, ways.length && !field ? null : el('button.on', { type: 'submit' }, icon('play'), el('span', go))));
    form.addEventListener('submit', (e) => { e.preventDefault(); if (!input) { if (performance.now() - since > (cover ? 600 : 300)) answer?.({ value: true }); } else if (input.value.trim()) answer?.({ text: input.value.trim() }); });
    input?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!e.repeat) form.requestSubmit(); } });
    show(card, ways.length ? el('ol.choices', { role: 'list' }, ways.map((w) => el('li', el('button', { type: 'button', onclick: () => answer?.({ value: w.value }) }, w.strong ? el('b', `${w.strong} `) : null, w.text)))) : '', form);
    // What is only read can be put away with Escape as well.
    if (loose) box.dataset.loose = stay ? 'stay' : 'back'; else if (!field && !ways.length && !cover) box.dataset.loose = 'stay'; else delete box.dataset.loose;
    // An empty line cannot be sent, and the button shows it.
    if (input) { const on = form.querySelector('.on'), look = () => { on.disabled = !input.value.trim(); }; input.addEventListener('input', look); look(); }
    // A key that is still held from before must not answer.
    // Where the screen is handed over no button has the focus, or a second Enter would show the next person's secret.
    const first = input ?? (ways.length || cover ? box.querySelector('h2') : form.querySelector(calm ? '.back' : '.on'));
    first?.addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
    first?.focus({ preventScroll: true }); box.scrollTop = 0;
  });
}
