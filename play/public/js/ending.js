// The end in three steps: what became of the community, who got what they wanted and what came out, and the way there.

import { el } from './dom.js';
import * as stage from './stage.js';
import { said, text, row } from './lines.js';
import { Voice } from './voice.js';
import { resources } from './resources.js';
import { show } from './picture.js';
import { quote, sentence } from './text.js';

export async function ending(view) {
  const e = view.ending;
  show({ world: view.world.id, drawn: view.world.drawn, where: view.scene?.where, situation: view.scene?.id ?? '', step: 'end', person: '', phase: 'end', round: view.round, style: view.style, words: `${e.creed} ${e.way.map((w) => sentence(w.said)).join(' ')} ` });
  const voice = e.tell ? new Voice(e.tell) : null;
  const steps = [
    () => { stage.title(sentence(e.title)); stage.lines(voice ? el('p', voice.node()) : null, e.why.map((t) => text(t, 'soft'))); },
    () => stage.lines(el(e.goals.length || e.comesOut.length ? 'div.both.wide' : 'div.wide',
      el('div', e.goals.map((g) => el('p', el('span.who', g.name), g.goal, el('b', g.reached ? ' Erreicht.' : ' Nicht erreicht.'))), e.comesOut.length ? [el('p.soft', 'Was jetzt herauskommt'), e.comesOut.map((t) => row({ k: '-', text: t }))] : null),
      el('div', e.fates.every((f) => f.text === 'bleibt') ? el('p', 'Alle sind geblieben.') : e.fates.map((f) => el('p', el('span.who', f.name), f.text))))),
    () => stage.lines(text(`Am Anfang stand: ${quote(e.creed)}`, 'loud'), e.way.map((w) => el('p', el('span.who', w.round > view.of ? 'Prüfung' : `Runde ${w.round}`), w.by ? el('span', `${w.by} `) : null, el('span.soft', quote(w.said))))),
  ];
  for (let i = 0; ; i++) {
    const last = i === steps.length - 1;
    stage.clear();
    stage.mode('end');
    stage.where(`${view.world.title}, das Ende`);
    if (i === 0) stage.strip(resources(view, null));
    steps[i]();
    await stage.go(last ? 'ein neues Spiel' : 'weiter');
    if (last) return;
  }
}
