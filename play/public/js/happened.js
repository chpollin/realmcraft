// After a deed: the facts at once, the telling as it is written, then new laws one by one, and who goes on as somebody else.

import { el } from './dom.js';
import * as stage from './stage.js';
import * as api from './api.js';
import { said, text, row } from './lines.js';
import { Voice } from './voice.js';
import { resources } from './resources.js';
import { sentence, together, upper } from './text.js';
import { sign, show, restyle } from './picture.js';
import { origin } from './book.js';
import { remember } from './memory.js';

/** Shows the result and returns the view to go on with. */
export async function happened({ result: r, view, tell }, was) {
  remember(view);
  const lost = Math.max(0, was.stores.now - view.stores.now);
  const style = api.style(view.game).then((s) => { Object.assign(view, s); }, () => {});
  stage.clear();
  stage.mode('happened');
  stage.where(`was geschah, ${was.phase === 'trial' ? 'in der Prüfung' : `Runde ${r.round}`}`);
  show({ world: view.world.id, drawn: view.world.drawn, where: was.scene.where, situation: was.scene.id, step: /in der Nacht genommen/.test(r.happened.join()) && was.phase !== 'trial' ? 'stores' : 'night', person: '', phase: was.phase, round: r.round, style: was.style, words: `${was.scene.text} ${sentence(r.said)} ` });
  const voice = tell ? new Voice(tell) : null;
  stage.lines(el('div.both.wide',
    el('div', said(was.solo ? 'Du' : was.key?.name ?? '', r.said), voice ? el('p', voice.node()) : null, r.omen ? text(r.omen, 'loud') : null),
    el('div.facts',
      brief(r.happened.filter((t) => !r.broken.some((n) => t.includes(n) && /zerbroch/.test(t)))).map((t) => fact(t, r.deaths)),
      r.clues.map((c) => row({ k: '?', text: sentence(c.text), note: c.says?.replace(/^Die Spur passt/, 'Das passt') })),
      r.reactions.map((t) => row({ text: t })),
      r.broken.map((n) => row({ k: '-', text: n, note: 'gebrochen', broken: true })))));
  stage.strip(resources(view, null, lost));
  await stage.go('weiter');
  for (const law of r.born) {
    const c = view.customs.find((x) => x.name === law.name || x.law === law.law);
    // The sign is drawn while the telling is read. The law waits for it only for a moment.
    if (!view.signs?.some((s) => s.custom === c?.id)) await Promise.race([style, new Promise((d) => { setTimeout(d, 1500); })]);
    await arises(law, c, view);
  }
  style.then(() => { if (view.phase !== 'end' && view.style) restyle(view.style); });
  return view;
}

/** One row for all that left the stores and one for all that came in, each with its reasons. */
function brief(facts) {
  const sums = {}, rest = [];
  for (const t of facts) {
    const [, sign, n, why] = t.match(/^Vorrat ([−+])(\d+)(?:: (.*))?$/) ?? [];
    if (!sign) { rest.push(t); continue; }
    if (!sums[sign]) rest.push(sums[sign] = { sign, n: 0, why: [] });
    sums[sign].n += Number(n);
    if (why) sums[sign].why.push([why, n]);
  }
  return rest.map((x) => (typeof x === 'string' ? x : `Vorrat ${x.sign}${x.n}${x.why.length ? `: ${x.why.map(([w, n]) => (x.why.length > 1 ? `${n} ${w}` : w)).join(', ')}` : ''}`));
}

/** The rules name each change with its sign. A death counts as a loss without one. */
function fact(t, deaths) {
  const k = /−\d|Schaden|stirbt|sterben|verletzt|krank/.test(t) || deaths.some((n) => t.includes(n) && /tot|tötet|erschl/.test(t)) ? '-' : /\+\d/.test(t) ? '+' : '';
  return row({ k, text: t });
}

async function arises(law, c, view) {
  stage.clear();
  stage.mode('law');
  show({ world: view.world.id, drawn: view.world.drawn, where: view.scene?.where, situation: '', step: 'gate', person: '', phase: view.phase, round: view.round, style: view.style, words: `${law.law} ` });
  stage.where('ein neues Gesetz');
  const slot = el('div'), put = () => { const s = view.signs?.find((x) => x.custom === c?.id); if (s) slot.replaceChildren(sign(s.strokes, view.style)); return Boolean(s); };
  if (!put()) api.style(view.game).then((s) => { Object.assign(view, s); put(); }, () => {});
  stage.lines(el('div.law', slot, el('p.text', law.law), law.appears ? el('p', law.appears) : null, c ? el('p.soft.origin', origin(view, c)) : null),
    row({ k: '+', text: c?.demands ? sentence(upper(c.demands)) : law.name, note: `gilt auch für ${view.solo ? 'dich' : 'euch'}` }),
    together(c?.gives) ? row({ k: '+', text: sentence(upper(together(c.gives))) }) : null,
    together(c?.costs) ? row({ k: '-', text: sentence(upper(together(c.costs))) }) : null);
  await stage.go('weiter');
}

/** Whoever has lost their person goes on as somebody nobody plays. Returns the view after it. */
export async function replace(view) {
  for (const p of view.players.filter((x) => x.gone && x.canTakeOver?.length)) {
    let as = '', notice = '';
    for (;;) {
      stage.clear();
      stage.mode('takeover');
      stage.where('');
      stage.title(`${p.name} ist nicht mehr da.`);
      stage.notice(notice);
      const go = el('button.go', { type: 'button', onclick: () => as && stage.reply({ go: true }) }, el('span.prompt', { 'aria-hidden': 'true' }, '>'), el('span.label-text', 'Eine Person wählen'), el('span.caret', { 'aria-hidden': 'true' }));
      stage.lines(text(`Wer ${p.name} gespielt hat, spielt weiter als jemand anderer. Das alte Ziel zählt noch.`),
        el('div.people.wide', { role: 'radiogroup', 'aria-label': 'Wer es sein soll' }, p.canTakeOver.map((x) => el('label.pick', el('input', { type: 'radio', name: 'as', value: x.id, onchange: () => { as = x.id; go.querySelector('.label-text').textContent = `Weiter als ${x.name}`; } }), el('span.box', { 'aria-hidden': 'true' }), el('span', x.name), el('span.soft', x.is)))));
      document.getElementById('line').replaceChildren(go);
      document.querySelector('.people input')?.focus();
      await stage.expect();
      try { view = (await api.takeover(view.game, p.id, as)).view; break; } catch (e) { notice = e.message; }
    }
  }
  return view;
}
