// The leaf: everything that holds in this world and where it comes from. Beside it the deeds, the story and the rulebook.

import { el } from './dom.js';
import * as api from './api.js';
import { KIND, icon } from './icon.js';
import { quote, sentence } from './text.js';
import { tr } from './say.js';

const NAMES = { mensch: tr`Menschen`, volk: tr`Völker`, macht: tr`Mächte`, ort: tr`Orte`, gesetz: tr`Regeln`, kraft: tr`Kräfte`, ding: tr`Dinge`, vorrat: tr`Vorräte`, wissen: tr`Wissen` };
export const SORTS = ['mensch', 'gesetz', 'macht', 'kraft', 'wissen', 'volk', 'ort', 'ding', 'vorrat'];
const SIDE = { wir: tr`steht zu euch`, sie: tr`steht gegen euch`, offen: tr`steht auf keiner Seite` };

/** Strokes as on a tally: how far something has come. */
export const tally = (at, of, cls = '') => el(`span.tally${cls ? `.${cls}` : ''}`, { role: 'img', 'aria-label': tr`${at} von ${of}` }, Array.from({ length: of }, (_, i) => el(i < at ? 'i.on' : 'i')));

/** The price without the word that stands before it anyway. */
export const priceOf = (t) => t.price.replace(/^(?:(?:Sie|Er|Es) )?(?:will|verlangt),? /i, '').replace(/^(?:(?:She|He|It|They) )?(?:wants?|demands?) (?=\S)/i, '').replace(/^./, (c) => c.toUpperCase());
/** The same two signs as in a judgement: what speaks for a deed and what it costs. */
const SIGN = { force: ['+', tr`Hilft: `], price: ['−', tr`Verlangt: `] };
const signed = (key, t) => el(`p.sub.sign-${key}`, el('span.mark', { 'aria-hidden': 'true' }, SIGN[key][0]), el('span', el('span.sr', SIGN[key][1]), t));
export const legend = () => el('p.legend.wide', el('span', el('b.plus', '+'), tr` hilft bei einer Tat`), el('span', el('b.minus', '−'), tr` verlangt oder will dafür`), el('span', icon('power'), tr` hat einen Plan`));

/** One thing with its sentence, its strength and its price. */
export function entry(t, { you = '', due = 2, history = false } = {}) {
  const origin = !history || !t.from?.round ? '' : t.from.claimed ? tr`Von dir erfunden in Runde ${t.from.round}: ` : tr`Seit Runde ${t.from.round}: `;
  return el(`li.entry.${t.side || 'offen'}${t.gone ? '.gone' : ''}`, { id: t.id ? `thing-${t.id}` : undefined },
    icon(KIND[t.kind] ?? 'thing', NAMES[t.kind]), el('p', el('b', t.name), t.id && t.id === you ? el('span.soft', tr` (du)`) : null, t.side && t.side !== 'offen' ? el('span.sr', `, ${SIDE[t.side]}`) : null, t.state ? el('span.hurt', ` ${t.state}`) : null, t.notches && !t.gone ? tally(t.notches, due, 'notches') : null, ' ', sentence(t.text)),
    t.gone ? null : signed('force', sentence(t.force)), t.gone ? null : signed('price', sentence(priceOf(t))),
    t.plan ? el('p.sub.threat', el('span.mark', icon('power', tr`Plan`)), el('span', sentence(t.plan.text ?? t.plan), t.plan.of ? tally(t.plan.at, t.plan.of, 'bad') : null)) : null,
    origin && (t.from.words?.length || t.from.said) ? el('p.sub.soft', origin, t.from.words?.length ? t.from.words.map((w, i) => [i ? ' ' : '', quote(w)]) : quote(t.from.said)) : null,
    history && t.past?.length ? el('p.sub.soft', t.past.map((p) => tr`Runde ${p.round}: ${p.says}`).join(' ')) : null);
}

function sheet(view) {
  const live = view.things.filter((t) => !t.gone), gone = view.things.filter((t) => t.gone);
  const group = (name, rows) => (rows.length ? el('section', el('h2', name), el('ul.entries', { role: 'list' }, rows.map((t) => entry(t, { you: view.me?.id ?? view.actor, due: view.notchesDue, history: true })))) : null);
  return [legend(), el('p.soft', tr`Ein Strich ist eine Kerbe, beim zweiten wird der Preis fällig. Du kannst auch selbst sagen, was zählen soll.`),
    ...SORTS.map((k) => group(NAMES[k], live.filter((t) => t.kind === k))), group(tr`Nicht mehr da`, gone)];
}
const BAND = { glanz: tr`glänzend`, gelungen: tr`gelungen`, knapp: tr`knapp`, misslungen: tr`misslungen`, eins: tr`eine Eins`, sicher: tr`sicher` };
export const bandWord = (d) => (d.band === 'knapp' ? (d.take === 'both' ? tr`knapp, beides geschah` : d.take === 'none' ? tr`knapp, keines von beiden` : tr`knapp`) : BAND[d.band]);
const deeds = (view) => (view.deeds.length ? el('ol.deeds', { role: 'list' }, view.deeds.map((d) => el('li', el('span.soft', tr`Runde ${d.round} `), view.players.length > 1 ? el('b', `${d.who} `) : null, quote(d.said), el('span.soft', ` ${bandWord(d)}`)))) : el('p.soft', tr`Noch ist nichts geschehen.`));
const story = (view) => [...view.chapters.map((c, i) => [el('h2', tr`Kapitel ${i + 1}, ${c.won ? tr`gewonnen` : tr`verloren`}`), el('p.prose', c.text), c.secrets?.map((x) => el('p.soft', x))]), el('h2', tr`Zuletzt`), ...(view.told.length ? view.told.map((t) => el('p.prose', [t.happened, t.world].filter(Boolean).join('\n'))) : [el('p.soft', tr`Noch ist nichts geschehen.`)])];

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

const PAGES = { sheet: [tr`Das Blatt`, sheet], deeds: [tr`Taten`, deeds], story: [tr`Was geschehen ist`, story], rules: [tr`Regelwerk`, rules] };
/** The book with its tabs. pages: { key: [name, () => what stands on it] }. at: the thing that is looked for on the first page. */
export async function book(pages, first, { at = '' } = {}) {
  const box = document.getElementById('book');
  const turn = async (key) => {
    const body = el('div.page', { 'data-page': key }, [await pages[key][1]()].flat(9).filter(Boolean));
    box.replaceChildren(el('nav.tabs', Object.entries(pages).map(([k, [name]]) => el(k === key ? 'button.quiet.here' : 'button.quiet', { type: 'button', 'aria-current': k === key ? 'true' : undefined, onclick: () => turn(k) }, name)), el('button.quiet.close', { type: 'button', onclick: () => box.close() }, tr`schließen`)), body);
    box.scrollTop = 0;
  };
  await turn(first);
  // Whoever comes back wants to go on writing.
  box.onclose = () => document.querySelector('#say:enabled, #line textarea, #line button')?.focus();
  box.onclick = (e) => { if (e.target === box) box.close(); };
  if (!box.open) box.showModal();
  if (at) { const row = document.getElementById(`thing-${at}`); row?.scrollIntoView({ block: 'center' }); row?.classList.add('found'); }
}
export const open = (view, page = 'sheet') => book(Object.fromEntries(Object.entries(PAGES).filter(([k]) => view || k === 'rules').map(([k, [name, fill]]) => [k, [name, () => fill(view)]])), page);
