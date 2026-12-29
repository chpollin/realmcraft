// The leaf: everything that holds in this world and where it comes from. Beside it the deeds, the story and the rulebook.

import { el } from './dom.js';
import * as api from './api.js';
import { KIND, icon } from './icon.js';
import { quote, sentence } from './text.js';

const NAMES = { mensch: 'Menschen', volk: 'Völker', macht: 'Mächte', ort: 'Orte', gesetz: 'Regeln', kraft: 'Kräfte', ding: 'Dinge', vorrat: 'Vorräte', wissen: 'Wissen' };
export const SORTS = ['mensch', 'gesetz', 'macht', 'kraft', 'wissen', 'volk', 'ort', 'ding', 'vorrat'];
const SIDE = { wir: 'steht zu euch', sie: 'steht gegen euch', offen: 'steht auf keiner Seite' };

/** Strokes as on a tally: how far something has come. */
export const tally = (at, of, cls = '') => el(`span.tally${cls ? `.${cls}` : ''}`, { role: 'img', 'aria-label': `${at} von ${of}` }, Array.from({ length: of }, (_, i) => el(i < at ? 'i.on' : 'i')));

/** The price without the word that stands before it anyway. */
export const priceOf = (t) => t.price.replace(/^(?:(?:Sie|Er|Es) )?(?:will|verlangt),? /i, '').replace(/^./, (c) => c.toUpperCase());
/** The same two signs as in a judgement: what speaks for a deed and what it costs. */
const SIGN = { force: ['+', 'Hilft: '], price: ['−', 'Verlangt: '] };
const signed = (key, t) => el(`p.sub.sign-${key}`, el('span.mark', { 'aria-hidden': 'true' }, SIGN[key][0]), el('span', el('span.sr', SIGN[key][1]), t));
export const legend = () => el('p.legend.wide', el('span', el('b.plus', '+'), ' hilft bei einer Tat'), el('span', el('b.minus', '−'), ' verlangt oder will dafür'), el('span', icon('power'), ' hat einen Plan'));

/** One thing with its sentence, its strength and its price. */
export function entry(t, { you = '', due = 2, history = false } = {}) {
  const origin = !history || !t.from?.round ? '' : t.from.claimed ? `Von dir erfunden in Runde ${t.from.round}: ` : `Seit Runde ${t.from.round}: `;
  return el(`li.entry.${t.side || 'offen'}${t.gone ? '.gone' : ''}`, { id: t.id ? `thing-${t.id}` : undefined },
    icon(KIND[t.kind] ?? 'thing', NAMES[t.kind]), el('p', el('b', t.name), t.id && t.id === you || t.player ? el('span.soft', ' (du)') : null, t.side && t.side !== 'offen' ? el('span.sr', `, ${SIDE[t.side]}`) : null, t.state ? el('span.hurt', ` ${t.state}`) : null, t.notches && !t.gone ? tally(t.notches, due, 'notches') : null, ' ', sentence(t.text)),
    t.gone ? null : signed('force', sentence(t.force)), t.gone ? null : signed('price', sentence(priceOf(t))),
    t.plan ? el('p.sub.threat', el('span.mark', icon('power', 'Plan')), el('span', sentence(t.plan.text ?? t.plan), t.plan.of ? tally(t.plan.at, t.plan.of, 'bad') : null)) : null,
    origin ? el('p.sub.soft', origin, t.from.words?.length ? t.from.words.map((w, i) => [i ? ' ' : '', quote(w)]) : quote(t.from.said)) : null,
    history && t.past?.length ? el('p.sub.soft', t.past.map((p) => `Runde ${p.round}: ${p.says}`).join(' ')) : null);
}

function sheet(view) {
  const live = view.things.filter((t) => !t.gone), gone = view.things.filter((t) => t.gone);
  const group = (name, rows) => (rows.length ? el('section', el('h2', name), el('ul.entries', { role: 'list' }, rows.map((t) => entry(t, { due: view.notchesDue, history: true })))) : null);
  return [legend(), el('p.soft', 'Ein Strich ist eine Kerbe, beim zweiten wird der Preis fällig. Du kannst auch selbst sagen, was zählen soll.'),
    ...SORTS.map((k) => group(NAMES[k], live.filter((t) => t.kind === k))), group('Nicht mehr da', gone)];
}
const BAND = { glanz: 'glänzend', gelungen: 'gelungen', knapp: 'knapp', misslungen: 'misslungen', eins: 'eine Eins', sicher: 'sicher' };
export const bandWord = (d) => (d.band === 'knapp' ? (d.take === 'both' ? 'knapp, beides geschah' : d.take === 'none' ? 'knapp, verzichtet' : 'knapp') : BAND[d.band]);
const deeds = (view) => (view.deeds.length ? el('ol.deeds', { role: 'list' }, view.deeds.map((d) => el('li', el('span.soft', `Runde ${d.round} `), view.players.length > 1 ? el('b', `${d.who} `) : null, quote(d.said), el('span.soft', ` ${bandWord(d)}`)))) : el('p.soft', 'Noch ist nichts geschehen.'));
const story = (view) => [...view.chapters.map((c, i) => [el('h2', `Kapitel ${i + 1}, ${c.won ? 'gewonnen' : 'verloren'}`), el('p.prose', c.text)]), el('h2', 'Zuletzt'), ...(view.told.length ? view.told.map((t) => el('p.prose', [t.happened, t.world].filter(Boolean).join('\n'))) : [el('p.soft', 'Noch ist nichts geschehen.')])];

/** The rulebook is plain Markdown with headings, paragraphs and lists. */
async function rules() {
  const { text } = await api.get('rules'), out = [];
  let rows = null;
  for (const l of text.split('\n')) {
    const item = l.match(/^(?:-|\d+\.) (.*)/);
    if (!item) rows = null;
    if (item) { if (!rows) out.push(rows = el('ul.bullets')); rows.append(el('li', item[1])); } else if (/^#+ /.test(l)) out.push(el(/^# /.test(l) ? 'h1' : 'h2', l.replace(/^#+ /, ''))); else if (l.trim()) out.push(el('p', l));
  }
  return out;
}

const PAGES = { sheet: ['Das Blatt', sheet], deeds: ['Taten', deeds], story: ['Was geschehen ist', story], rules: ['Regelwerk', rules] };
export async function open(view, page = 'sheet', at = '') {
  const box = document.getElementById('book');
  const turn = async (key) => {
    const body = el('div.page', { 'data-page': key }), kept = [await PAGES[key][1](view)].flat(9).filter(Boolean);
    body.append(...kept);
    box.replaceChildren(el('nav.tabs', Object.entries(PAGES).filter(([k]) => view || k === 'rules').map(([k, [name]]) => el(k === key ? 'button.quiet.here' : 'button.quiet', { type: 'button', 'aria-current': k === key ? 'true' : undefined, onclick: () => turn(k) }, name)), el('button.quiet.close', { type: 'button', onclick: () => box.close() }, 'schließen')), body);
    box.scrollTop = 0;
  };
  await turn(page);
  // Whoever comes back wants to go on writing.
  box.onclose = () => document.querySelector('#say:enabled, #line textarea, #line button')?.focus();
  box.onclick = (e) => { if (e.target === box) box.close(); };
  if (!box.open) box.showModal();
  if (at) { const row = document.getElementById(`thing-${at}`); row?.scrollIntoView({ block: 'center' }); row?.classList.add('found'); }
}
