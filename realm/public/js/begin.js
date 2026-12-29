// Before the game: a world out of a talk or one that is there already, then who plays and what they want.

import { el } from './dom.js';
import * as stage from './stage.js';
import * as api from './api.js';
import { list } from './text.js';
import { show } from './picture.js';
import { converse, forget, kept } from './invent.js';
import { asks } from './lines.js';
import { SORTS, entry, legend } from './leaf.js';
import { language, tr } from './say.js';
import { wear } from './look.js';

// The colours of the first page go along until the new world has a style of its own.
let worn;
const backdrop = (id, world, pale) => show({ world: id ?? '', drawn: world?.drawn, blank: !world?.drawn?.includes('world'), step: 'world', pale, style: world?.style ?? worn, words: `${world?.about || tr`Was für eine Welt soll es sein?`} ` });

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
      const said = await converse({ turns: a.turns, notice: from?.failed, style: worn });
      if (!said.talk) { notice = said.failed ?? ''; draft = said.said ?? ''; break; }
      a = { turns: said.turns };
      from = await build({ ask: { words: said.turns[0].said, talk: said.talk }, title: said.talk.notes.name });
      if (from.view) forget();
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
async function first({ games, worlds, earlier, llm, languages }, notice, draft) {
  const begun = kept(), stands = [document.createElement('canvas'), document.createElement('canvas')], sketched = [];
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
  stage.notice(notice || (llm.ready ? '' : llm.note));

  const hint = tr`Eine Stadt auf dem Rücken einer Schildkröte. Wer lügt, verliert seinen Namen.`, answer = () => stage.ask({ draft, hint, label: tr`Was für eine Welt soll es sein?`, most: 4000 });
  let waiting = answer(), alive = null, later = 0;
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
      size: () => ({ wide: innerWidth > 800, clear: document.getElementById('line').getBoundingClientRect().right / innerWidth - .06, lift: cards.length ? .13 : .03 }),
      write: (text) => { field.placeholder = text; },
    });
    const sketch = () => { if (field.value.trim()) alive.own(field.value.trim()).catch(console.warn); else alive.begin().catch(console.warn); };
    field.addEventListener('input', () => { clearTimeout(later); alive.listen(); later = setTimeout(sketch, 900); });
    (async () => {
      const drawing = await import('../drawing/index.js');
      for (const { canvas, words, style = PLAIN, own: made } of sketched) {
        await new Promise((r) => { setTimeout(r, 30); });
        if (!alive) return;
        if (made) { drawing.adopt(made.id, { names: made.drawn, base: `/drawings/${encodeURIComponent(made.id)}/` }); canvas.width = 480; canvas.height = 300; if (await drawing.paint(canvas, drawing.picture({ world: made.id, step: 'world' }), { style, words: `${words} ` })) continue; }
        alive?.picture(canvas, words, style);
      }
      if (alive) sketch();
    })().catch((e) => console.warn('Die Bilder der Welten fehlen.', e));
  } catch (e) { console.warn('Die Welt der ersten Seite fehlt.', e); alive?.end(); alive = null; for (const c of stands) c.remove(); backdrop('', null, .4); }
  try {
    for (;;) {
      const a = await waiting;
      if (!('text' in a)) return a;
      if (a.text.trim()) return { turns: [{ said: a.text.trim() }] };
      waiting = stage.expect();
    }
  } finally {
    clearTimeout(later); alive?.end(); alive = null;
    for (const c of stands) if (c.isConnected) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: 'forwards' }).finished.then(() => c.remove());
  }
}

const PARTS = [['place', tr`Der Ort`], ['people', tr`Leute`], ['powers', tr`Was ihnen droht`], ['rest', tr`Was hier gilt und da ist`]];
const inPart = (part, t) => (part === 'people' ? t.kind === 'mensch' : part === 'powers' ? Boolean(t.plan) : t.kind !== 'mensch' && !t.plan);
const has = (w, part) => (part === 'place' ? Boolean(w.about) : w.things.some((t) => inPart(part, t)));

/** The aims were written for one person. For several only those are left that still make sense. */
const aimsFor = (w, count, people) => (count === 1 ? w.aims : language().tag === 'en' ? w.aims.map((x) => x.replace(/^I want/, 'We want')).filter((x) => /^We\b/.test(x) && !/\b(?:I|me|my|mine|myself)\b/.test(x)) : language().tag !== 'de' ? [] : w.aims.map((x) => x.replace(/^Ich will/, 'Wir wollen')).filter((x) => /^Wir/.test(x) && !/\b(?:ich|mich|mir|mein\w*)\b/i.test(x) && !people.some((id) => x.includes(w.things.find((t) => t.id === id).name.split(' ')[0]))));

/** A world comes into being and is read at the pace of the reader. It ends with what the player wants. Returns { view }, { failed } or { back }. */
async function build({ ask, id, title = '' }) {
  let now = null, part = 'place', drawn = '', count = 1, people = [], stop = false, aiming = false;
  const read = new Set();
  const next = () => PARTS.find(([k]) => k !== part && !read.has(k) && has(now.world, k));
  const turn = (k) => { read.add(part); part = k; draw(); };
  const WAIT = tr`Die Spielleitung baut deine Welt. Was dasteht, kannst du schon lesen`;
  stage.clear(); stage.mode('build'); stage.where(tr`eine neue Welt`); stage.title(title); stage.hold(WAIT);
  const draw = () => {
    const w = now.world;
    if (part === 'aim') return;
    const key = JSON.stringify([part, part === 'place' ? [w.about, w.stakes] : w.things.filter((t) => inPart(part, t)), w.title, PARTS.map(([k]) => has(w, k))]);
    if (key === drawn) return;
    drawn = key;
    stage.title(part === 'place' ? w.title || title : ''); stage.where(part === 'place' ? tr`eine neue Welt` : w.title);
    stage.lines(part === 'place' ? [el('p.told', w.about), el('p.told', w.stakes)] : [legend(), el('ul.entries', { role: 'list' }, w.things.filter((t) => inPart(part, t)).sort((a, b) => SORTS.indexOf(a.kind) - SORTS.indexOf(b.kind)).map((t) => entry(t, { you: w.you })))]);
    for (const n of document.querySelectorAll('#lines > *')) n.classList.add('still');
    tabs();
  };
  const tabs = () => {
    const w = now.world;
    stage.strip(el('nav.parts', { 'aria-label': tr`Teile der Welt` }, PARTS.filter(([k]) => has(w, k)).map(([k, name]) => el(k === part ? 'button.quiet.here' : 'button.quiet', { type: 'button', 'aria-current': k === part ? 'true' : undefined, onclick: () => { turn(k); document.querySelector('#line textarea')?.focus(); } }, name)), aiming ? el(part === 'aim' ? 'button.quiet.here' : 'button.quiet', { type: 'button', onclick: () => stage.reply({ text: '' }) }, count > 1 ? tr`Euer Ziel` : tr`Dein Ziel`) : null));
  };
  const look = async () => { const got = await api.get('made', key ? { key } : { id }); const w = got.world; now = got; if (w) draw(); return got; };
  let key = '';
  try {
    if (ask) ({ key } = await api.post('build', ask));
    let waiting = null, all = false;
    while ((await look()).state === 'writing') {
      backdrop('', now.world, .3);
      if (next() && !waiting) { waiting = stage.go(tr`weiter lesen`); waiting.then(() => { waiting = null; if (all) return; const n = next(); if (n) turn(n[0]); if (now.state === 'writing' && !next()) stage.hold(WAIT); }); }
      await new Promise((r) => { setTimeout(r, 400); });
    }
    // From here on another question waits for the same key.
    all = true;
  } catch (e) { return { failed: e.message }; }
  if (now.state === 'failed') return { failed: now.error };
  id = now.world.id; key = '';
  const paint = () => backdrop(id, now.world, now.world.drawn.includes('world') ? 0 : .3);
  paint();
  // Drawings are made while people read, and they appear as they are done.
  (async () => { for (let i = 0; !stop && i < 90; i++) { await new Promise((r) => { setTimeout(r, 2500); }); const n = now.world.drawn.length; const got = await api.get('made', { id }).catch(() => null); if (!stop && got && got.world.drawn.length !== n) { now = got; paint(); } } })();
  try {
    let notice = '', draft = '';
    for (;;) {
      const n = next();
      stage.notice(notice); notice = '';
      if (n || !aiming) {
        stage.foot(el('span'), stage.quiet(tr`eine andere Welt`, { back: true }));
        const a = await stage.go(tr`weiter zu „${n?.[1] ?? tr`Dein Ziel`}“`);
        if (a.back) return { back: true };
        const m = next(); if (m) turn(m[0]); else aiming = true;
        continue;
      }
      // Everything is read. Now the player says what they want.
      if (part !== 'aim') { read.add(part); draw(); } part = 'aim'; drawn = ''; tabs(); stage.title(''); stage.where(now.world.title);
      const w = now.world, aims = aimsFor(w, count, people), cast = w.things.filter((t) => t.kind === 'mensch');
      stage.lines(el('p.told', count === 1 ? [tr`Du bist `, el('b', cast.find((t) => t.id === w.you).name), '. ', cast.find((t) => t.id === w.you).text] : tr`Wer spielt? Wählt eure Leute.`),
        count > 1 ? el('div.people', cast.map((p) => el('label.pick', el('input', { type: 'checkbox', value: p.id, checked: people.includes(p.id), onchange: (e) => { people = people.filter((x) => x !== p.id); if (e.target.checked) people = [...people.slice(0, count - 1), p.id]; stage.reply({ chosen: true }); } }), el('span.box', { 'aria-hidden': 'true' }), el('span', p.name), el('span.soft', p.text)))) : null,
        asks(count === 1 ? tr`Was willst du hier erreichen?` : tr`Was wollt ihr gemeinsam erreichen?`, aims.map((x) => ({ text: x, value: { text: x } })), stage.reply));
      stage.foot(el('span', tr`Es spielt `, stage.choice('count', tr`Wie viele spielen`, [[1, tr`eine Person`], [2, tr`zwei`], [3, tr`drei`], [4, tr`vier`]], count, (k) => { count = k; stage.reply({ count: k }); })), stage.quiet(tr`eine andere Welt`, { back: true }));
      const a = await stage.ask({ draft, hint: aims.length ? tr`1 bis ${aims.length} oder ein eigenes Ziel, so kühn du willst` : tr`Ein Satz, so kühn ihr wollt`, label: tr`Was willst du erreichen?` });
      draft = '';
      if (a.back) return { back: true };
      if (a.chosen) { draft = stage.typed(); continue; }
      if (a.count) { people = people.slice(0, count); draft = stage.typed(); continue; }
      const words = a.text?.trim() ?? '', aim = /^[1-3]$/.test(words) ? aims[words - 1] : words;
      if (!aim) continue;
      if (count > 1 && people.length !== count) { notice = tr`Es fehlt noch, wer spielt. Wählt ${count} Leute.`; draft = words; continue; }
      stage.hold(now.world.map ? tr`Es geht los` : tr`Die Spielleitung zeichnet noch die Karte`);
      try { return await api.post('begin', { id, aim, ...(count > 1 ? { people } : {}) }); } catch (e) { notice = e.message; draft = words; }
    }
  } finally { stop = true; }
}
