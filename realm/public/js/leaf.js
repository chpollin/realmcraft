// The leaf: everything that holds in this world and where it comes from. Beside it the deeds, the story and the rulebook.

import { el } from './dom.js';
import * as api from './api.js';
import { KIND, icon } from './icon.js';
import { quote, sentence } from './text.js';
import { tr } from './say.js';
import { token } from './tokens.js';

const NAMES = { mensch: tr`Menschen`, volk: tr`Völker`, macht: tr`Mächte`, ort: tr`Orte`, gesetz: tr`Regeln`, kraft: tr`Kräfte`, ding: tr`Dinge`, vorrat: tr`Vorräte`, wissen: tr`Wissen` };
const SORTS = ['mensch', 'volk', 'macht', 'gesetz', 'kraft', 'ort', 'ding', 'vorrat', 'wissen'];
const SIDE = { wir: tr`steht zu euch`, sie: tr`steht gegen euch`, offen: tr`steht auf keiner Seite` };

/** Strokes as on a tally: how far something has come. */
export const tally = (at, of, cls = '') => el(`span.tally${cls ? `.${cls}` : ''}`, { role: 'img', 'aria-label': tr`${at} von ${of}` }, Array.from({ length: of }, (_, i) => el(i < at ? 'i.on' : 'i')));

/** The price without the word that stands before it anyway. */
export const priceOf = (t) => t.price.replace(/^(?:(?:Sie|Er|Es) )?(?:will|verlangt),? /i, '').replace(/^(?:(?:She|He|It|They) )?(?:wants?|demands?) (?=\S)/i, '').replace(/^./, (c) => c.toUpperCase());
/** What speaks for a deed and what it costs, in the words that fit a person or a thing. */
const LABEL = (t) => (['mensch', 'volk', 'macht'].includes(t.kind) ? [tr`kann`, tr`will`] : [tr`hilft`, tr`verlangt`]);
const fact = (sign, name, ...c) => el(`div.fact.is-${sign}`, icon(sign), el('dt', name), el('dd', ...c));
const state = (t) => (t.gone ? '.gone' : '') + (t.cracks || t.state ? '.hurt' : '');

/** Who took the photograph a drawing was made from, and under which licence. */
export const credit = (view, id) => { const p = view?.land?.photos?.[id]; return p && /^https:\/\//.test(p.from) ? el('p.credit', el('a', { href: p.from, target: '_blank', rel: 'noopener noreferrer' }, tr`Gezeichnet nach einem Foto: ${p.by}`)) : null; };

/** One thing alone, large and with everything there is to know. picture(name, cut, again) gives its drawing. */
function alone(t, { you = '', due = 2, picture = () => '', things = [], view = null } = {}) {
  const [can, wants] = LABEL(t), src = picture(t.id, t.kind === 'ort' ? 'land' : 'bust'), at = t.at && things.find((x) => x.id === t.at);
  const said = t.from?.round ? (t.from.words?.length ? t.from.words : [t.from.said]).filter(Boolean) : [];
  return el(`article.alone.${t.side || 'offen'}${state(t)}`, { id: `thing-${t.id}`, 'aria-live': 'polite' }, src ? el(`img.${t.kind === 'ort' ? 'land' : 'bust'}`, { src, alt: '' }) : el('span.blank', icon(KIND[t.kind] ?? 'thing')), src ? credit(view, t.id) : null,
    el('h2', t.name, t.id === you ? el('span.soft', tr` (du)`) : null), el('p', sentence(t.text)),
    el('dl', t.state ? fact('crack', tr`Zustand`, t.state) : null, at ? fact('place', tr`Ort`, at.name) : null,
      t.gone ? null : fact('force', can, sentence(t.force)), t.gone ? null : fact('goal', wants, sentence(priceOf(t))),
      t.plan ? fact('power', tr`Plan`, sentence(t.plan.text ?? t.plan), t.plan.of ? tally(t.plan.at, t.plan.of, 'bad') : null) : null,
      t.notches && !t.gone ? fact('deeds', tr`Kerben`, tally(t.notches, due, 'notches'), t.notches >= due ? tr`Der Preis ist fällig.` : tr`Noch eine, und der Preis wird fällig.`) : null),
    said.length || t.past?.length ? el('details', el('summary', tr`Woher das kommt`), said.length ? el('p', el('b', t.from.claimed ? tr`Von dir erfunden in Runde ${t.from.round}: ` : tr`Seit Runde ${t.from.round}: `), said.map((w, i) => [i ? ' ' : '', quote(w)])) : null, t.past?.map((p) => el('p', el('b', tr`Runde ${p.round}: `), p.says))) : null);
}

/** Many things at a glance as faces and signs, and beside them the one that was chosen. */
export function gallery(things, { at = '', view = null, ...more } = {}) {
  const side = el('div.beside'), list = el('div.shelves'), kinds = SORTS.map((k) => [k, things.filter((t) => t.kind === k && !t.gone)]), gone = things.filter((t) => t.gone);
  let now = things.find((t) => t.id === at) ?? kinds.find(([, l]) => l.length)?.[1][0] ?? gone[0];
  const picture = (name, cut) => (view && things.find((t) => t.id === name)?.kind.match(/^(?:mensch|ort)$/) ? token(view, name, cut, () => { if (list.isConnected) paint(); }) : '');
  const show = () => { side.replaceChildren(alone(now, { ...more, picture, things, view })); for (const b of list.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.of === now.id)); };
  const tile = (t) => {
    const src = t.kind === 'mensch' ? picture(t.id, 'face') : '';
    return el(`button.tile.${t.side || 'offen'}${state(t)}${t.kind === 'mensch' ? '.person' : ''}`, { type: 'button', 'data-of': t.id, title: t.name, onclick: () => { now = t; show(); } }, el('span.pic', src ? el('img', { src, alt: '' }) : icon(KIND[t.kind] ?? 'thing'), t.state && !t.gone ? icon('crack', t.state) : null), el('span.name', t.kind === 'mensch' ? t.name.split(/[ ,]/)[0] : t.name, t.side && t.side !== 'offen' ? el('span.sr', `, ${SIDE[t.side]}`) : null), t.notches && !t.gone ? tally(t.notches, more.due ?? 2, 'notches') : null);
  };
  const shelf = (name, l) => (l.length ? el('section', el('h3', name), el('div.tiles', l.map(tile))) : null);
  function paint() {
    const kept = list.contains(document.activeElement) ? document.activeElement.dataset.of : '';
    list.replaceChildren(...[...kinds.map(([k, l]) => shelf(NAMES[k], l)), shelf(tr`Nicht mehr da`, gone)].filter(Boolean)); show();
    if (kept) list.querySelector(`[data-of="${CSS.escape(kept)}"]`)?.focus();
  }
  paint();
  return el('div.gallery', list, side);
}
const sheet = (view) => gallery(view.things, { view, at: view.me?.id ?? view.actor, you: view.me?.id ?? view.actor, due: view.notchesDue });
const BAND = { glanz: tr`glänzend`, gelungen: tr`gelungen`, knapp: tr`knapp`, misslungen: tr`misslungen`, eins: tr`eine Eins`, sicher: tr`sicher` };
export const bandWord = (d) => (d.band === 'knapp' ? (d.take === 'both' ? tr`knapp, beides geschah` : d.take === 'none' ? tr`knapp, keines von beiden` : tr`knapp`) : BAND[d.band]);
const nothing = () => el('p.soft', tr`Noch ist nichts geschehen.`);
/** The deeds, the last round first. The sign and its colour say how each ended. */
const LUCK = { glanz: 'star', gelungen: 'yes', sicher: 'yes', knapp: 'fork', misslungen: 'gone', eins: 'crack' };
function deeds(view) {
  const rounds = [...new Set(view.deeds.map((d) => d.round))].reverse();
  return rounds.length ? rounds.map((r) => el('section.round', el('h2', tr`Runde ${r}`), el('ol.deeds', { role: 'list' }, view.deeds.filter((d) => d.round === r).map((d) => el(`li.${d.band}`, icon(LUCK[d.band] ?? 'die'), el('div', el('b', d.who), el('p', d.short || quote(d.said))), el('span.end', bandWord(d))))))) : nothing();
}
/** Headings at the left, and at the right only what stands under the one that was chosen. pages: [name, nodes] */
function chapters(pages, first = 0) {
  const side = el('div.beside.prose'), nav = el('nav.shelves', pages.map(([name], i) => el('button.line', { type: 'button', onclick: () => turn(i) }, name)));
  const turn = (i) => { side.replaceChildren(el('h2', pages[i][0]), ...pages[i][1]); side.scrollTop = 0; [...nav.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i))); };
  turn(first);
  return el('div.gallery.texts', nav, side);
}
const story = (view) => {
  // The rounds of this chapter one by one. An earlier chapter is told as a whole.
  const last = view.told.filter((t) => t.chapter === view.chapter).map((t) => [tr`Runde ${t.round}`, [t.happened, t.world].filter(Boolean).map((x) => el('p', x))]).filter(([, body]) => body.length).reverse();
  return last.length || view.chapters.length ? chapters([...last, ...view.chapters.map((c, i) => [tr`Kapitel ${i + 1}, ${c.won ? tr`gewonnen` : tr`verloren`}`, [el('p', c.text), ...(c.secrets ?? []).map((x) => el('p.soft', x))]]).reverse()]) : nothing();
};

/** The rulebook is plain Markdown with headings, paragraphs and lists. */
async function rules() {
  const { text } = await api.get('rules'), out = [[tr`Kurz gesagt`, []]];
  let rows = null;
  for (const l of text.split('\n')) {
    const item = l.match(/^(?:-|\d+\.) (.*)/), body = out.at(-1)[1];
    if (!item) rows = null;
    if (item) { if (!rows) body.push(rows = el('ul.bullets')); rows.append(el('li', item[1])); } else if (/^## /.test(l)) out.push([l.slice(3), []]); else if (/^### /.test(l)) body.push(el('h3', l.slice(4))); else if (l.trim() && !/^# /.test(l)) body.push(el('p', l));
  }
  return chapters(out.filter(([, body]) => body.length));
}

const PAGES = { sheet: [tr`Das Blatt`, sheet, 'leaf'], deeds: [tr`Taten`, deeds, 'deeds'], story: [tr`Was geschehen ist`, story, 'knowing'], rules: [tr`Regelwerk`, rules, 'law'] };
/** The book with its tabs. pages: { key: [name, () => what stands on it, sign] } */
export async function book(pages, first) {
  const box = document.getElementById('book');
  const turn = async (key) => {
    const body = el('div.page', { 'data-page': key }, [await pages[key][1]()].flat(9).filter(Boolean));
    box.replaceChildren(el('nav.tabs', Object.entries(pages).map(([k, [name, , sign]]) => el('button.tab', { type: 'button', 'aria-current': k === key ? 'true' : undefined, onclick: () => turn(k) }, icon(sign), el('span', name))), el('button.tab.close', { type: 'button', title: tr`schließen`, onclick: () => box.close() }, icon('gone', tr`schließen`))), body);
  };
  await turn(first);
  // Whoever comes back wants to go on writing.
  box.onclose = () => document.querySelector('#say:enabled, #line textarea, #line button')?.focus();
  box.onclick = (e) => { if (e.target === box) box.close(); };
  if (!box.open) box.showModal();
}
export const open = (view, page = 'sheet') => book(Object.fromEntries(Object.entries(PAGES).filter(([k]) => view || k === 'rules').map(([k, [name, fill, sign]]) => [k, [name, () => fill(view), sign]])), page);
