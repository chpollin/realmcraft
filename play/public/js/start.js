// Before the game: make a world out of words or continue in one, then the people, the key and the length.

import { el } from './dom.js';
import * as stage from './stage.js';
import * as api from './api.js';
import { bare, beats, list, quote, sentence, start as begin, together, upper } from './text.js';
import { show } from './picture.js';
import { persist } from './course.js';
import { converse, forget, kept } from './invent.js';

const LENGTH = [[3, 'kurz, 3 Runden'], [6, 'mittel, 6 Runden'], [10, 'lang, 10 Runden']];
const COUNT = [[1, 'eine Person'], [2, 'zwei'], [3, 'drei'], [4, 'vier']];

/** The world while it is still only a faint outline. */
export const outline = (world, pale = .5, step = 'start') => show({ world: world.id, drawn: world.drawn, blank: Boolean(world.drawn && !world.drawn.includes('world')), situation: '', step, person: '', phase: 'start', round: 0, pale, words: `${world.opening || world.words || 'Was für eine Welt soll es sein?'} ` });

/** Returns { game } to continue or { world, players, key, rounds } to begin. */
export async function choose(start) {
  let begun = null, notice = '';
  for (;;) {
    const a = await invent(start, begun, notice);
    begun = null; notice = '';
    if (a.game) return { game: a.game };
    let world = a.world;
    if (!world) {
      let make = a.make, turns = a.turns;
      if (turns) {
        const said = await converse({ turns, notice: a.notice });
        if (!said.talk) { if (said.failed) { begun = said.said; notice = said.failed; } start = await api.start().catch(() => start); continue; }
        turns = said.turns;
        make = { words: turns[0].said, talk: said.talk };
      }
      let made = await build(make);
      // The talk is not lost when nothing comes of it.
      while (made.failed && turns) {
        const said = await converse({ turns, notice: made.failed });
        if (!said.talk) { made = {}; break; }
        turns = said.turns;
        made = await build({ words: turns[0].said, talk: said.talk });
      }
      if (made.world) forget();
      if (made.failed) notice = made.failed;
      if (!made.world) { start = await api.start().catch(() => start); continue; }
      world = made.world;
    }
    const setup = await people(world);
    if (setup) return setup;
    start = await api.start().catch(() => start);
  }
}

/** The first page. A world begins with what somebody says about it. */
async function invent({ worlds, own, games, llm }, draft, notice) {
  const open = games.filter((g) => g.phase !== 'end'), begun = kept();
  stage.clear();
  stage.mode('start');
  stage.where('');
  stage.title('');
  const entry = (title, note, value) => el('li', el('button.world', { type: 'button', onclick: () => stage.reply(value) }, el('b', title), el('span.soft', note)));
  stage.lines(
    open.length ? [el('p.soft', 'Weiterspielen'), el('ul.worlds.games.wide', { role: 'list' }, open.map((g) => entry(g.title, `Runde ${g.round} von ${g.of}${g.players.length > 1 ? `, mit ${list(g.players)}` : ''}`, { game: g.id })))] : null,
    begun ? [el('p.soft', 'Weiter erfinden'), el('ul.worlds.games.wide', { role: 'list' }, entry(begun.turns.map((t) => t.notes?.name).filter(Boolean).at(-1) ?? 'eine Welt ohne Namen', begin(begun.turns[0].said, 90), { turns: begun.turns }))] : null,
    own.length ? [el('p.soft', 'Ein neues Spiel in einer deiner Welten'), el('ul.worlds.games.wide', { role: 'list' }, own.map((w) => entry(w.title, w.pitch, { make: { id: w.id } })))] : null,
    el('p.told', open.length || own.length ? 'Oder eine neue Welt. Was für eine soll es sein?' : 'Was für eine Welt soll es sein?'),
    el('p.soft', 'Schreib, was dir einfällt: ein Ort, Völker, Regeln, woran sie glauben, was knapp ist. Die Spielleitung fragt nach, ihr erfindet sie zusammen, und du sagst, wann es losgeht.'),
  );
  outline({ id: '', opening: '' }, .4);
  stage.foot(el('span', 'Zum Ausprobieren gibt es fertige: ', worlds.map((w) => [stage.quiet(w.title, { world: w }), ' '])));
  let words = draft ?? '';
  stage.notice(notice || (llm?.ready === false ? llm.note : ''));
  for (;;) {
    const a = await stage.ask({ draft: words, hint: 'Eine Stadt auf dem Rücken einer Schildkröte. Wer lügt, verliert seinen Namen.', label: 'Was für eine Welt soll es sein?', most: 4000 });
    if (!('text' in a)) return a;
    words = a.text.trim();
    if (words) return { turns: [{ said: words }] };
  }
}

/** In the order in which the LLM writes them. */
const PARTS = [['place', 'Der Ort'], ['peoples', 'Völker'], ['laws', 'Gesetze'], ['lore', 'Was man glaubt'], ['persons', 'Leute']];
const filled = (w, part) => (part === 'place' ? Boolean(w.opening) : w[part]?.length > 0);
/** What stands in a part, for the eye and for the question whether it has changed. */
const contents = (w, part) => (part === 'place' ? [w.title, w.opening, w.stakes, w.needs, w.mouths, w.role, w.hook] : w[part]);

/** One part of a world. Whatever the last words have changed stands out. */
function sheet(w, part, old) {
  const fresh = (key, item) => old && !(old[key] ?? []).some((x) => JSON.stringify(x) === JSON.stringify(item));
  const entry = (key, item, name, ...more) => el(fresh(key, item) ? 'li.fresh' : 'li', el('b', name), more);
  if (part === 'place') return [
    el(old && old.opening !== w.opening ? 'p.told.fresh' : 'p.told', w.opening),
    w.stakes ? el('p.told', w.stakes) : w.mouths && w.needs ? el('p.told', `${w.mouths} Leute leben hier. Ohne ${w.needs.stores} und ${w.needs.place} überleben sie nicht.`) : null,
  ];
  if (part === 'laws') return [el('ul.sheet', { role: 'list' }, w.laws.map((x) => entry('laws', x, x.law, x.how ? el('span.soft', ` ${x.how} Das bringt: ${sentence(together(x.gives))} Das kostet: ${sentence(together(x.costs))}`.replaceAll('Vorrat', bare(w.scarce))) : null))), el('p.soft', 'Diese gelten ab dem ersten Tag, und man kann sie brechen. Weitere entstehen aus dem, was ihr tut.')];
  if (part === 'lore') return [el('ul.sheet', { role: 'list' }, w.lore.map((x) => el(fresh('lore', x) ? 'li.fresh' : 'li', x))), el('p.soft', 'Daran hält sich, wer hier erzählt. Die Regeln rechnen nicht damit.')];
  return [el(part === 'persons' ? 'ul.sheet.two' : 'ul.sheet', { role: 'list' }, w[part].map((x) => entry(part, x, x.name, ` ${upper(x.is ?? '')}`, x.people ? el('span.soft', ` (${x.people})`) : null)))];
}

/** A world is written before the eyes of the player and changed as often as they like. Every part stays until the reader goes on. Returns { world }, { failed } or {}. */
async function build({ words, talk, id }) {
  let part = 'place', old = null, saying = talk ? '' : words ?? '';
  let now = null, notice = '', drawn = '';
  const read = new Set(words ? [] : PARTS.map(([k]) => k));
  const unread = () => PARTS.find(([k]) => k !== part && !read.has(k) && filled(now.world, k));
  const turn = (k) => { read.add(part); part = k; draw(); };
  stage.clear();
  stage.mode('build');
  if (words) {
    stage.lines(el('p.told', talk ? 'Aus eurem Gespräch wird jetzt eine Welt mit Leuten, Gesetzen und Geheimnissen.' : quote(words)));
    stage.title(talk?.notes.name ?? '');
    stage.hold('Die Spielleitung baut deine Welt, das dauert ungefähr eine halbe Minute');
    outline({ id: '', words, drawn: [] }, .25);
    try { ({ id } = await persist(() => api.world(words, undefined, talk))); } catch (e) { return { failed: e.message }; }
  }
  const tabs = () => stage.strip(el('nav.parts', { 'aria-label': 'Teile der Welt' }, PARTS.filter(([k]) => now && filled(now.world, k)).map(([k, name]) => el(k === part ? 'button.quiet.here' : 'button.quiet', { type: 'button', 'aria-current': k === part ? 'true' : undefined, onclick: () => { turn(k); if (now.state === 'ready') document.querySelector('#line textarea')?.focus(); } }, name))));
  const draw = () => {
    const w = now.world, writing = now.state === 'writing', last = now.state === 'ready' && !unread();
    // What is read stands still while the LLM writes elsewhere.
    const key = JSON.stringify([part, contents(w, part), w.title, writing, last, now.ask, PARTS.map(([k]) => filled(w, k))]);
    if (key === drawn) return;
    drawn = key;
    stage.title(w.title ?? '');
    stage.lines(writing && saying && (old || !w.opening) ? el('p.soft', quote(begin(saying, 220))) : null, filled(w, part) ? sheet(w, part, old) : null, last && now.ask ? el('p.asked', now.ask) : null);
    for (const n of document.querySelectorAll('#lines > *')) n.classList.add('still');
    tabs();
  };
  /** Follows the writing. After a change the first part that differs comes to the front. */
  const follow = async () => {
    for (;;) {
      const next = await persist(() => api.worldNow(id));
      const moved = JSON.stringify(next) !== JSON.stringify(now);
      now = next;
      if (moved) {
        draw();
        if (now.world.opening) outline({ ...now.world, drawn: now.drawn }, now.state === 'writing' ? .3 : 0);
      }
      if (now.state !== 'writing') return;
      await new Promise((r) => { setTimeout(r, 400); });
    }
  };
  const settle = async () => {
    stage.hold(old ? 'die Welt ändert sich' : 'Die Spielleitung baut deine Welt, das dauert ungefähr eine halbe Minute');
    stage.notice();
    stage.foot();
    const written = follow();
    let done = false;
    written.finally(() => { done = true; }).catch(() => {});
    // Whoever has read a part can go on while the rest is still being written.
    while (!done && !old) {
      await Promise.race([written, new Promise((r) => { setTimeout(r, 200); })]);
      if (done || !now || !unread()) continue;
      const went = stage.go('weiter lesen');
      await went;
      if (unread()) turn(unread()[0]);
      if (now.state === 'writing') stage.hold('Die Spielleitung schreibt weiter');
    }
    await written;
    if (now.state === 'failed') return false;
    if (old) part = PARTS.map(([k]) => k).find((k) => JSON.stringify(contents(now.world, k)) !== JSON.stringify(contents(old, k))) ?? 'place';
    notice = now.error ?? now.note ?? '';
    draw();
    return true;
  };
  if (!await settle()) return { failed: now.error };
  // Drawings are made while people read, and they appear as they are done.
  let watching = true;
  (async () => {
    for (let i = 0; watching && i < 90; i++) {
      await new Promise((r) => { setTimeout(r, 2500); });
      const next = await api.worldNow(id).catch(() => null);
      if (!watching || !next || next.state !== 'ready' || now.state !== 'ready' || next.drawn.length === now.drawn.length) continue;
      now.drawn = next.drawn;
      outline({ ...now.world, drawn: now.drawn }, 0);
    }
  })();
  try {
    for (let draft = ''; ;) {
      stage.notice(notice);
      const next = unread();
      stage.foot(el('span'), stage.quiet('eine andere Welt', { back: true }));
      const a = await stage.ask({ draft, hint: next ? `Enter: weiter zu „${next[1]}“. Oder schreib, was anders sein soll.` : 'Antworte oder schreib, was anders sein soll. Enter ohne Worte: Los geht es.', label: 'Was ist anders an dieser Welt?', most: 4000 });
      if (a.back) return {};
      if (!('text' in a)) continue;
      saying = a.text.trim();
      if (!saying && unread()) { turn(unread()[0]); draft = ''; continue; }
      if (!saying) return { world: { ...now.world, drawn: now.drawn, mine: true } };
      old = structuredClone(now.world);
      for (const [k] of PARTS) read.add(k);
      try { await persist(() => api.world(saying, id)); } catch (e) { notice = e.message; draft = saying; continue; }
      now = { ...now, state: 'writing' };
      await settle();
      draft = now.error ? saying : '';
    }
  } finally { watching = false; }
}

async function people(world) {
  let count = 1, rounds = 3, key = '', players = [];
  stage.clear();
  stage.mode('start');
  stage.where('ein neues Spiel');
  stage.title(world.title);
  outline(world);
  const cast = el('div.people'), keyLabel = el('span.name', 'Den Schlüssel hat'), holder = el('span'), rest = el('div.wide');
  const names = () => players.map((id) => world.persons.find((p) => p.id === id).name);
  const ready = () => count === 1 || players.length === count;
  const draw = () => {
    if (count === 1) { players = []; cast.replaceChildren(el('p.prose', world.role)); }
    else {
      const focused = document.activeElement?.value;
      cast.replaceChildren(...world.persons.map((p) => el('label.pick', el('input', { type: 'checkbox', value: p.id, checked: players.includes(p.id), onchange: (e) => toggle(p.id, e.target.checked) }), el('span.box', { 'aria-hidden': 'true' }), el('span', p.name), el('span.soft', p.is))));
      cast.querySelector(`input[value="${focused}"]`)?.focus();
    }
    if (!players.includes(key)) key = players[0] ?? '';
    keyLabel.hidden = holder.hidden = count === 1;
    holder.replaceChildren(players.length ? stage.choice('key', 'Wer den Schlüssel hat', players.map((id, i) => [id, names()[i]]), key, (k) => { key = k; }) : el('span.soft', 'wer zuerst gewählt wird'), el('span.soft', ' und sagt damit, was offen geschieht'));
    const missing = count - players.length;
    go.querySelector('.label-text').textContent = ready() ? 'Anfangen' : `Noch ${missing === 1 ? 'eine Person' : `${COUNT[missing - 1][1]} Personen`} wählen`;
    go.setAttribute('aria-disabled', String(!ready()));
  };
  // Whoever is chosen beyond the number takes the place of the one chosen last.
  const toggle = (id, on) => { players = players.filter((x) => x !== id); if (on) players = [...players.slice(0, count - 1), id]; draw(); };
  const go = el('button.go', { type: 'button', onclick: () => ready() && stage.reply({ go: true }) }, el('span.prompt', { 'aria-hidden': 'true' }, '>'), el('span.label-text'), el('span.caret', { 'aria-hidden': 'true' }));
  rest.append(el('div.setup',
    el('span.name', 'Es spielt'), stage.choice('count', 'Wie viele spielen', COUNT, count, (n) => { count = n; players = players.slice(0, n); draw(); }),
    el('span.name', 'Wer'), cast,
    keyLabel, holder,
    el('span.name', 'Es dauert'), stage.choice('rounds', 'Wie lange es dauert', LENGTH, rounds, (n) => { rounds = n; })));
  rest.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat && ready()) { e.preventDefault(); go.click(); } });
  stage.lines(rest);
  draw();
  document.getElementById('line').replaceChildren(go);
  stage.foot(el('span'), stage.quiet('eine andere Welt', { back: true }));
  document.querySelector('.setup input:checked')?.focus();
  const a = await stage.expect();
  return a.back ? null : { world, players: count === 1 ? [] : players, key: count === 1 ? '' : key, rounds };
}

/** Opening and hook, step by step. The last step ends with the question and stays while it is answered. Returns who is asked. */
export async function opening({ world, key }) {
  const speaker = world.persons.find((p) => p.id === key)?.name ?? '';
  stage.clear();
  stage.mode('opening');
  stage.where(world.title);
  stage.foot(el('span'), stage.quiet('überspringen', { skip: true }));
  let step = 0, skipped = false;
  const tellAll = async (text, size) => {
    const lines = [];
    for (const [i, t] of beats(text, size).entries()) {
      const before = lines.map((x) => el('p.prose.soft.still.told', x));
      lines.push(t);
      stage.lines(before, el('p.prose.told', t));
      outline(world, Math.max(.3, .75 - .09 * step++), i ? 'opening' : 'start');
      if (skipped) continue;
      const a = await stage.go('weiter');
      if (a.skip) skipped = true;
    }
  };
  // Whoever has just made the world has read what it is like.
  if (!world.mine) await tellAll(world.opening, 240);
  // At a table of several the scene speaks of whoever has the key by name.
  if (speaker && !world.hookTable) stage.where(`„du“ ist ${speaker}`);
  const steps = beats(speaker && world.hookTable ? world.hookTable.replaceAll('{key}', speaker) : world.hook, 240);
  skipped = false;
  const shown = [];
  for (const [i, t] of steps.entries()) {
    const last = i === steps.length - 1;
    if (!last && skipped) { shown.push(t); continue; }
    stage.lines(shown.map((x) => el('p.prose.soft.still.told', x)), el('p.prose.told', t));
    shown.push(t);
    outline(world, .3, 'hook');
    if (!last && (await stage.go('weiter')).skip) skipped = true;
  }
  stage.foot();
  return speaker;
}
