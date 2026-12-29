// Chooses the language of the game. One that nobody has used on this computer is translated by the LLM first.

import { el } from './dom.js';
import * as api from './api.js';
import { choose, language, tr } from './say.js';

export function open(languages) {
  const box = document.getElementById('book'), note = el('p.soft', { role: 'status' });
  const field = el('input', { maxLength: 40, 'aria-label': tr`Eine andere Sprache`, placeholder: tr`Französisch, Türkisch, Plattdeutsch` });
  async function take(name, hold) {
    for (const x of box.querySelectorAll('button, input')) x.disabled = true;
    note.textContent = hold;
    try { choose((await api.post('speak', { language: name })).id); location.reload(); } catch (e) { note.textContent = e.message; for (const x of box.querySelectorAll('button, input')) x.disabled = false; }
  }
  const form = el('form.tongue', field, el('button.quiet', { type: 'submit' }, tr`übersetzen`));
  form.addEventListener('submit', (e) => { e.preventDefault(); if (field.value.trim()) take(field.value.trim(), tr`Die Spielleitung übersetzt das Spiel. Das dauert ein paar Minuten und geschieht nur einmal.`); });
  box.replaceChildren(el('nav.tabs', el('button.quiet.close', { type: 'button', onclick: () => box.close() }, tr`schließen`)), el('div.page', el('h1', tr`Sprache`),
    el('ul.tongues', { role: 'list' }, languages.map((x) => el('li', el(x.id === language().id ? 'button.quiet.here' : 'button.quiet', { type: 'button', lang: x.tag, 'aria-current': x.id === language().id ? 'true' : undefined, onclick: () => take(x.id, tr`Einen Augenblick`) }, x.name)))),
    el('p', tr`Jede andere Sprache übersetzt die Spielleitung selbst. Ein Spiel, das schon begonnen hat, bleibt in seiner Sprache.`), form, note));
  box.onclose = () => document.querySelector('#line textarea')?.focus();
  box.onclick = (e) => { if (e.target === box) box.close(); };
  box.showModal();
}
