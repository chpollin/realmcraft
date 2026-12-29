// The page as a stage: what stands on it at a moment, and the one line in which people answer.

import { el, svg } from './dom.js';
import { icon } from './icon.js';
import { steps } from './lines.js';
import { tr } from './say.js';

const $ = (id) => document.getElementById(id);
const part = { where: $('where'), title: $('title'), lines: $('lines'), notice: $('notice'), line: $('line'), strip: $('strip'), foot: $('foot') };
let answer = null; // resolves the question that is open at the moment

export const mode = (name) => { document.body.dataset.mode = name; };
export const where = (text) => { part.where.textContent = text; };
/** Where people are on the way from an idea to the game. at: 0 to 3. */
export const way = (at) => { part.where.replaceChildren(steps(tr`Der Weg bis zum Spiel`, [tr`Idee`, tr`Drei Fragen`, tr`Welt und Ziel`, tr`Spiel`], at)); };
/** The longest word decides how large the title can be without breaking it. */
export const title = (text) => { part.title.textContent = text; part.title.style.setProperty('--longest', Math.max(7, ...text.split(/[\s-]+/).map((w) => w.length))); };
export const notice = (text = '') => { part.notice.textContent = text; };
export const strip = (...nodes) => part.strip.replaceChildren(...nodes.flat(9).filter(Boolean));
export const foot = (...nodes) => part.foot.replaceChildren(...nodes.flat(9).filter(Boolean));

/** Replaces what stands above the input line. */
export function lines(...nodes) {
  part.lines.replaceChildren(...nodes.flat(9).filter(Boolean));
  follow();
}
export function follow() {
  const box = part.lines;
  // A world is read from its beginning, a story at its end.
  if (!['build', 'talk'].includes(document.body.dataset.mode)) box.scrollTop = box.scrollHeight;
  // A text that is too long can be scrolled with the keyboard as well.
  if (box.scrollHeight > box.clientHeight + 2) box.tabIndex = 0; else box.removeAttribute('tabindex');
}
new ResizeObserver(follow).observe(part.lines);

/** While somebody writes, only the finished text is read aloud. */
export const writing = (on) => part.lines.setAttribute('aria-busy', on ? 'true' : 'false');

/** Empties everything a person could have seen. */
export function clear() {
  lines(); title(''); notice(); strip(); foot();
  part.line.replaceChildren();
}

/** Ends the open question from elsewhere, for instance by a name in the foot line. */
export function reply(value) { const done = answer; answer = null; done?.(value); }
/** Waits for reply(), whatever on the page gives it. */
export const expect = () => new Promise((resolve) => { answer = resolve; });

export function pencil(inline = false) {
  const s = svg('svg', { viewBox: '0 0 64 16', class: inline ? 'pencil inline' : 'pencil', 'aria-hidden': 'true' });
  s.append(svg('path', { pathLength: 100, d: 'M2 13 11 3 9 13 19 3 17 13 27 3 25 13 35 3 33 13 43 3 41 13 51 3 49 13 60 4' }));
  return s;
}

/**
 * Asks for words. marked: the draft was refused, and typing takes its place. who speaks stands before the prompt sign. Resolves with { text } or with what reply() was given.
 * act: { label, sign } a button at the end of the line for what Enter does while nothing is written.
 * The field is new each time, so that neither undo nor autocomplete brings back what somebody else has typed.
 */
export function ask({ who = '', to = '', hint = '', draft = '', marked = false, label = '', most = 600, act = null }) {
  const before = el('span'), caret = el('span.caret');
  const field = el('textarea', { rows: 1, value: draft, placeholder: hint, autocomplete: 'off', spellcheck: false, maxLength: most, 'aria-label': label || `${who ? `${who}: ` : ''}${hint || tr`Was sagst du oder tust du?`}`, autocapitalize: 'sentences', enterKeyHint: 'send' });
  const form = el('form', { autocomplete: 'off' },
    el('span.prompt', { 'aria-hidden': 'true' }, who ? [el('b', who), ' '] : null, to ? `zu ${to} ` : '', '>'),
    el('div.field', field, el('div.mirror', { 'aria-hidden': 'true' }, before, caret)), pencil(),
    act ? el('button.make', { type: 'submit' }, icon(act.sign), act.label) : null);
  const place = () => {
    if (act) form.classList.toggle('worded', Boolean(field.value.trim()));
    before.textContent = field.value.slice(0, field.selectionStart);
    field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`;
  };
  field.addEventListener('input', place);
  for (const e of ['keyup', 'click', 'select', 'focus']) field.addEventListener(e, place);
  field.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!e.repeat) form.requestSubmit(); }
    else requestAnimationFrame(place);
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!field.readOnly) reply({ text: field.value }); });
  part.line.replaceChildren(form);
  field.focus(); field.setSelectionRange(marked ? 0 : draft.length, draft.length); place();
  return expect();
}

/** The words stay in the line while the world thinks, and nothing can be sent twice. */
export function busy(on = true) {
  const form = part.line.firstElementChild, field = form?.querySelector('textarea');
  form?.classList.toggle('busy', on);
  if (field) { field.readOnly = on; field.setAttribute('aria-busy', String(on)); }
}
/** Puts words into the open line, for somebody to change. */
export function write(text) {
  const field = part.line.querySelector('textarea');
  if (!field || field.readOnly) return;
  field.value = text; field.focus(); field.setSelectionRange(text.length, text.length); field.dispatchEvent(new Event('input'));
}
export const typed = () => part.line.querySelector('textarea')?.value ?? '';

/** One step on. guard: milliseconds in which a key that is still held from before does nothing. */
export function go(label, { key = 'Enter', guard = 220 } = {}) {
  const since = performance.now();
  const button = el('button.go', { type: 'button' }, el('span.prompt', { 'aria-hidden': 'true' }, '>'), el('span', label), el('span.caret', { 'aria-hidden': 'true' }), key ? el('span.key', { 'aria-hidden': 'true' }, key) : null);
  button.addEventListener('keydown', (e) => { if (e.repeat && e.key !== 'Tab') e.preventDefault(); });
  button.addEventListener('click', () => { if (performance.now() - since >= guard) reply({ go: true }); });
  part.line.replaceChildren(button);
  button.focus();
  return expect();
}

/** No line, because the answer is given elsewhere on the page. */
export const wordless = () => { part.line.replaceChildren(); return expect(); };
/** Nothing can be done for the moment. */
export function hold(text) { part.line.replaceChildren(el('p', { role: 'status' }, el('span.soft', text), pencil(true))); }

export const quiet = (label, value, { sign, ...props } = {}) => el(sign ? 'button.quiet.signed' : 'button.quiet', { type: 'button', onclick: () => (typeof value === 'function' ? value() : reply(value)), ...props }, sign ? icon(sign) : null, el('span', label));
/** The step that leads on, where there is one. */
export const make = (label, value, sign = 'play') => el('button.make', { type: 'button', onclick: () => reply(value) }, icon(sign), label);

/** A row of words of which one is chosen. */
export function choice(name, legend, options, chosen, onChoose) {
  return el('fieldset.choice', { role: 'radiogroup', 'aria-label': legend }, options.map(([value, label]) => el('label.pick', el('input', { type: 'radio', name, value, checked: value === chosen, onchange: () => onChoose(value) }), label)));
}
