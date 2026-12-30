// Before the game: a world out of a talk or one that is there already, then who plays and what they want.

import { el } from './dom.js';
import * as stage from './stage.js';
import * as api from './api.js';
import { show } from './picture.js';
import { converse, forget, kept } from './invent.js';
import { icon } from './icon.js';
import { book, gallery } from './leaf.js';
import { token } from './tokens.js';
import { language, tr } from './say.js';
import { wear } from './look.js';

// The colours of the first page go along until the new world has a style of its own.
let worn;
// The world of the first page stays and changes with what is said, until the world that was made has a drawing.
let alive = null, stands = [];
function leave() {
  alive?.end(); alive = null;
  for (const c of stands) if (c.isConnected) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: 'forwards' }).finished.then(() => c.remove());
  stands = [];
}
function backdrop(id, world, pale) {
  if (alive && !world?.drawn?.includes('world')) { if (world?.style) alive.dress(world.style); return; }
  leave();
  show({ world: id ?? '', drawn: world?.drawn, blank: !world?.drawn?.includes('world'), step: 'world', pale, style: world?.style ?? worn, words: `${world?.about || tr`Was für eine Welt soll es sein?`} ` });
}

/** Returns the id of a game to go on with or the view of a new one. */
export async function choose() {
  // The website hands over the sentence somebody has written there. It waits in the line until they send it.
  let notice = '', draft = (new URLSearchParams(location.search).get('world') ?? '').slice(0, 4000);
  for (;;) {
    let a = await first(await api.start(), notice, draft);
    notice = ''; draft = '';
    if (a.game && !a.flat && !a.older) return { game: a.game };
    if (a.flat || a.older) {
      stage.clear(); stage.mode('wait'); stage.title(a.title); stage.hold(a.flat ? tr`Die Spielleitung zeichnet die Karte zu deinem Spiel. Das dauert etwa eine Minute` : tr`Einen Augenblick`);
      try { return await api.post('carry', { id: a.game }); } catch (e) { notice = e.message; continue; }
    }
    let from = a.id ? { id: a.id } : a.old ? { ask: { old: a.old }, title: a.title } : null;
    while (!from || from.failed) {
      const said = await converse({ turns: a.turns, notice: from?.failed, style: worn, where: () => stage.way(1), paint: (words) => { if (!alive) return null; alive.fit(); alive.grow(words).catch(console.warn); return true; } });
      if (!said.talk) { notice = said.failed ?? ''; draft = said.said ?? ''; break; }
      a = { turns: said.turns };
      from = await build({ ask: { words: said.turns[0].said, talk: said.talk }, title: said.talk.notes.name });
      if (from.back) break;
    }
    if (!from || from.failed || from.back) continue;
    const made = from.view ? from : await build(from);
    if (made.view) return made;
    notice = made.failed ?? '';
  }
}

// A world that is still being talked about has no style yet.
const PLAIN = { medium: 'pencil', paper: [.957, .943, .91], graphite: [.17, .17, .185], accent: [.7, .17, .1], tint: [.7, .68, .62], tokens: .6 };

/**
 * The first page: a world that keeps beginning, the line for a new one, and the own worlds as pictures below it. What is
 * written in the line becomes the world on the stage. Without a graphics card the page is paper.
 */
async function first({ games, worlds, earlier, broken = [], llm, languages }, notice, draft) {
  leave();
  const begun = kept(), sketched = [];
  stands = [document.createElement('canvas'), document.createElement('canvas')];
  const mine = stands;
  stage.clear(); stage.mode('start'); stage.where('');
  /** what: the words the sketch is made from, where the world has no drawing of its own yet. */
  const card = ({ title, about = '', drawn, style, id }, does, value, note = '') => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    sketched.push({ canvas, words: `${title}. ${about}`, style, own: drawn?.includes('world') ? { id, drawn } : null });
    return el('li', el('button.card', { type: 'button', title: note || null, onclick: () => stage.reply(value) }, canvas, el('b', title), el('span.soft', does)));
  };
  const cards = [
    ...games.map((g) => card(g, tr`Runde ${g.round}`, { game: g.id, flat: g.flat, older: g.older, title: g.title }, g.flat ? tr`Geht als Kopie auf der Karte weiter. ` : g.older ? tr`Geht als Kopie mit den heutigen Regeln weiter. ` : '')),
    ...(begun ? [card({ title: begun.turns.map((t) => t.notes?.name).filter(Boolean).at(-1) ?? tr`eine Welt ohne Namen`, about: begun.turns[0].said }, tr`Weiter erfinden`, { turns: begun.turns })] : []),
    ...worlds.filter((w) => !w.playing || !games.some((g) => g.id === w.id)).map((w) => card(w, tr`Neues Spiel`, { id: w.id })),
    ...earlier.map((w) => card(w, tr`Neues Spiel`, { old: w.id, title: w.title })),
  ];
  stage.lines(el('p.name', 'RealmCraft'), el('h1.ask', tr`Was für eine Welt soll es sein?`));
  if (cards.length) stage.strip(el('ul.cards', { role: 'list', 'aria-label': tr`Deine Welten` }, cards));
  stage.foot(stage.quiet(tr`Regelwerk`, async () => (await import('./leaf.js')).open(null, 'rules'), { sign: 'law' }), stage.quiet(language().name, async () => (await import('./tongue.js')).open(languages), { sign: 'world', title: tr`Sprache wählen` }));
  stage.notice(notice || (!llm.ready ? llm.note : broken.length ? tr`Diese Dateien lassen sich nicht lesen und fehlen hier. Sie liegen unverändert im Ordner der Spiele: ${broken.join(', ')}` : ''));

  const hint = tr`Eine Stadt auf dem Rücken einer Schildkröte. Wer lügt, verliert seinen Namen.`, answer = () => stage.ask({ draft, hint, label: tr`Was für eine Welt soll es sein?`, most: 4000 });
  let waiting = answer(), later = 0, here = true;
  const field = document.querySelector('#line textarea');
  try {
    const { LANGUAGES, inventor, living } = await import('../drawing/living.js');
    document.getElementById('drawing').append(...stands);
    for (const c of stands) c.className = 'living';
    const tag = language().tag, own = LANGUAGES.includes(tag);
    alive = living({
      stage: stands[0], before: stands[1], wear: (look) => { worn = look; wear(look); },
      // In a language without sentences of its own the example in the line is told in ever new pictures.
      invent: own ? inventor([tag]) : () => ({ sentence: hint, lang: tag }),
      size: () => (document.body.dataset.mode !== 'start' ? { wide: innerWidth > 800, clear: 0, lift: .17, side: -.05 } : { wide: innerWidth > 800, clear: document.getElementById('line').getBoundingClientRect().right / innerWidth - .06, lift: cards.length ? .13 : .03 }),
      write: (text) => { field.placeholder = text; },
    });
    const sketch = () => { if (field.value.trim()) alive.own(field.value.trim()).catch(console.warn); else alive.begin().catch(console.warn); };
    field.addEventListener('input', () => { clearTimeout(later); alive.listen(); later = setTimeout(sketch, 900); });
    (async () => {
      const drawing = await import('../drawing/index.js');
      for (const { canvas, words, style = PLAIN, own: made } of sketched) {
        await new Promise((r) => { setTimeout(r, 30); });
        if (!here) return;
        if (made) { drawing.adopt(made.id, { names: made.drawn, base: `/drawings/${encodeURIComponent(made.id)}/` }); canvas.width = 480; canvas.height = 300; if (await drawing.paint(canvas, drawing.picture({ world: made.id, step: 'world' }), { style, words: `${words} ` })) continue; }
        alive?.picture(canvas, words, style);
      }
      if (here && alive) sketch();
    })().catch((e) => console.warn('Die Bilder der Welten fehlen.', e));
  } catch (e) { console.warn('Die Welt der ersten Seite fehlt.', e); alive?.end(); alive = null; for (const c of mine) c.remove(); backdrop('', null, .4); }
  try {
    for (;;) {
      const a = await waiting;
      if (!('text' in a)) { if (!a.turns) leave(); return a; }
      if (a.text.trim()) return { turns: [{ said: a.text.trim() }] };
      waiting = stage.expect();
    }
  } finally {
    here = false; clearTimeout(later);
  }
}

const PARTS = [['people', tr`Leute`, 'you'], ['powers', tr`Mächte`, 'power'], ['rest', tr`Regeln, Orte und Dinge`, 'law']];
const inPart = (part, t) => (part === 'people' ? t.kind === 'mensch' : part === 'powers' ? Boolean(t.plan) : t.kind !== 'mensch' && !t.plan);

/** Everything in a world, for those who want to read more before they begin. */
const leaf = (w, part, at = '') => book(Object.fromEntries(PARTS.map(([k, name, sign]) => [k, [name, () => gallery(w.things.filter((t) => inPart(k, t)), { at, you: w.you, view: { id: w.id, drawn: w.drawn, style: w.style, land: w.land } }), sign]])), part);

/** The aims were written for one person. For several only those are left that still make sense. */
const aimsFor = (w, count, people) => (count === 1 ? w.aims : language().tag === 'en' ? w.aims.map((x) => x.replace(/^I want/, 'We want')).filter((x) => /^We\b/.test(x) && !/\b(?:I|me|my|mine|myself)\b/.test(x)) : language().tag !== 'de' ? [] : w.aims.map((x) => x.replace(/^Ich will/, 'Wir wollen')).filter((x) => /^Wir/.test(x) && !/\b(?:ich|mich|mir|mein\w*)\b/i.test(x) && !people.some((id) => x.includes(w.things.find((t) => t.id === id).name.split(' ')[0]))));

/** The words all aims begin with, „Ich will“. They stand once above and not three times below. */
function opening(aims) { const all = aims.map((x) => x.split(' ')); return all.length > 1 && all.every((w) => w.length > 4 && w[0] === all[0][0] && w[1] === all[0][1]) ? all[0].slice(0, 2) : null; }

/** What is done and what is still being made. rows: [name, done, how many]. The first that is not done is the present one. */
const making = (title, note, rows) => {
  const at = rows.findIndex(([, done]) => !done);
  return el('section.making', el('h2', title), el('p.soft', note), el('ol', { role: 'list' }, rows.map(([name, done, n], i) => el(done ? 'li.done' : i === at ? 'li.here' : 'li', done ? icon('yes', tr`fertig`) : i === at ? icon('again', tr`in Arbeit`) : el('span.open'), el('span', name), n ? el('span.soft', String(n)) : null))));
};

/** A world comes into being, and then one thing is asked: what the player wants. All of it stands on one page. Returns { view }, { failed } or { back }. */
async function build({ ask, id, title = '' }) {
  let now = null, told = '', count = 1, people = [], stop = false, key = '';
  stage.clear(); stage.mode('build'); stage.way(2); stage.title(title);
  /** At the left what this world is. */
  const tell = () => {
    const w = now.world, said = JSON.stringify([w.title, w.about, w.stakes]);
    if (said === told) return;
    told = said;
    stage.title(w.title || title);
    stage.lines(w.about ? el('p', w.about) : null, w.stakes ? el('p', w.stakes) : null);
    for (const n of document.querySelectorAll('#lines > *')) n.classList.add('still');
  };
  /** At the right how far it is. */
  const progress = () => {
    const w = now.world, n = (k) => w.things.filter((t) => inPart(k, t)).length, parts = [[tr`Der Ort`, w.about, 0], [tr`Was gerade geschieht`, w.stakes, 0], [tr`Leute`, n('people'), n('people')], [tr`Mächte, Regeln und Orte`, n('powers') + n('rest'), n('powers') + n('rest')], [tr`Drei Ziele zur Wahl`, 0, 0]];
    // A part is finished when the next one has begun.
    stage.strip(making(tr`Deine Welt entsteht`, tr`Das dauert eine halbe Minute bis ein paar Minuten. Du musst nichts tun und kannst schon lesen, was dasteht.`, parts.map(([name, , many], i) => [name, parts.slice(i + 1).some(([, begun]) => begun), many])));
  };
  /** Below those who live here, for whoever wants to know more. */
  const cast = () => {
    const w = now.world, view = { id: w.id, drawn: w.drawn, style: w.style, land: w.land };
    const face = (t) => { const src = token(view, t.id, 'face', () => { if (!stop) cast(); }); return el('button.face', { type: 'button', title: t.text, onclick: () => leaf(w, 'people', t.id) }, src ? el('img', { src, alt: '' }) : icon('you'), el('span', t.id === w.you ? tr`${t.name.split(/[ ,]/)[0]}, du` : t.name.split(/[ ,]/)[0])); };
    stage.foot(el('div.cast', w.things.filter((t) => t.kind === 'mensch').map(face), el('div.more', PARTS.slice(1).filter(([k]) => w.things.some((t) => inPart(k, t))).map(([k, name]) => stage.quiet(name, () => leaf(w, k), { sign: k === 'powers' ? 'power' : 'law' })))), stage.quiet(tr`eine andere Welt`, { back: true }, { sign: 'back' }));
  };
  const look = async () => { now = await api.get('made', key ? { key } : { id }); if (now.world) tell(); return now; };
  try {
    if (ask) ({ key } = await api.post('build', ask));
    while ((await look()).state === 'writing') {
      backdrop('', now.world, .15); progress();
      await new Promise((r) => { setTimeout(r, 400); });
    }
  } catch (e) { return { failed: e.message }; }
  if (now.state === 'failed') return { failed: now.error };
  id = now.world.id; key = '';
  // The talk has become a world, which lies among the others from now on.
  if (ask?.talk) forget();
  const paint = () => { backdrop(id, now.world, now.world.drawn.includes('world') ? 0 : .15); cast(); };
  paint();
  // Drawings are made while people read, and they appear as they are done.
  (async () => { for (let i = 0; !stop && i < 90; i++) { await new Promise((r) => { setTimeout(r, 2500); }); const n = now.world.drawn.length; const got = await api.get('made', { id }).catch(() => null); if (!stop && got && (got.world.drawn.length !== n || (got.world.land?.real && !now.world.land?.real))) { now = got; paint(); } } })();
  try {
    let notice = '', draft = '', at = '';
    for (;;) {
      stage.notice(notice); notice = '';
      const w = now.world, aims = aimsFor(w, count, people), persons = w.things.filter((t) => t.kind === 'mensch'), you = persons.find((t) => t.id === w.you);
      const start = opening(aims), src = count === 1 ? token({ id: w.id, drawn: w.drawn, style: w.style, land: w.land }, you.id, 'face', () => { if (!stop && document.querySelector('.you .pic')) document.querySelector('.you .pic').src = token({ id: w.id, drawn: w.drawn, style: w.style, land: w.land }, you.id, 'face'); }) : '';
      // „Ich, <name>, will …“ says in one line who one is and what is asked.
      const asked = count > 1 ? tr`Was wollt ihr gemeinsam erreichen?` : start && ['de', 'en'].includes(language().tag) ? `${start[0]}, ${you.name.split(',')[0]}, ${start[1]} …` : tr`${you.name}, was willst du?`;
      stage.strip(el('div.table', icon('people', tr`Wie viele spielen`), stage.choice('count', tr`Wie viele spielen`, [[1, '1'], [2, '2'], [3, '3'], [4, '4']], count, (k) => { count = k; at = document.querySelector('.table :focus-visible') ? '.table :checked' : ''; stage.reply({ count: k }); })),
        el('section.you', count === 1 ? el('img.pic', { src: src || 'data:,', alt: '' }) : null, el('h2', { title: count === 1 ? you.text : undefined }, asked), count === 1 ? null : el('div.people', { role: 'group', 'aria-label': tr`Wer spielt? Wählt ${count} Leute.` }, persons.map((p) => el('label.pick', el('input', { type: 'checkbox', value: p.id, checked: people.includes(p.id), onchange: (e) => { at = e.target.matches(':focus-visible') ? `.people input[value="${p.id}"]` : ''; people = people.filter((x) => x !== p.id); if (e.target.checked) people = [...people.slice(0, count - 1), p.id]; stage.reply({ chosen: true }); } }), el('span.box', { 'aria-hidden': 'true' }), el('span', p.name.split(/[ ,]/)[0]))))),
        el('ol.ways', { role: 'list', 'aria-label': tr`Drei Ziele zur Wahl` }, aims.map((x, i) => el('li', el('button', { type: 'button', 'aria-label': x, onclick: () => stage.reply({ text: x }) }, el('span.key', { 'aria-hidden': 'true' }, String(i + 1)), el('span', count === 1 && start ? x.split(' ').slice(2).join(' ') : x))))));
      const said = stage.ask({ draft, hint: aims.length ? tr`oder etwas ganz anderes` : tr`Ein Satz, so kühn ihr wollt`, label: tr`Was willst du erreichen?` });
      // Whoever chooses with the keyboard stays where they are.
      if (at) document.querySelector(at)?.focus();
      const a = await said;
      draft = '';
      if (a.back) return { back: true };
      if (a.chosen || a.count) { people = people.slice(0, count); draft = stage.typed(); continue; }
      const words = a.text?.trim() ?? '', aim = /^[1-3]$/.test(words) ? aims[words - 1] : words;
      if (!aim) continue;
      if (count > 1 && people.length !== count) { notice = tr`Es fehlt noch, wer spielt. Wählt ${count} Leute.`; draft = words; continue; }
      stage.way(3); stage.strip(making(tr`Gleich geht es los`, aim, [[tr`Deine Welt`, true], [tr`Dein Ziel`, true], [tr`Die Karte`, false]])); document.getElementById('line').replaceChildren();
      try { return await api.post('begin', { id, aim, ...(count > 1 ? { people } : {}) }); } catch (e) { stage.way(2); notice = e.message; draft = words; }
    }
  } finally { stop = true; }
}
