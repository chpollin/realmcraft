// What an order is worth, before and after the roll: what counts, which number means what, and what is at stake.

import { el } from './dom.js';
import { row } from './lines.js';
import { icon } from './icon.js';
import * as sound from './sound.js';
import { die } from './effects.js';
import { bandWord } from './leaf.js';
import { bandOf } from './bands.js';
import { tr } from './say.js';

const ZONE = { eins: 'misslingt', misslungen: 'misslingt', knapp: 'knapp', gelungen: 'gelingt', glanz: 'glänzt' };

/** Ten cells, one for each number of the die. */
export const ruler = (need, roll) => el('div.ruler', { role: 'img', 'aria-label': tr`Zehnseitiger Würfel. Es gelingt ab ${need}.${roll ? tr` Gewürfelt: ${roll}.` : ''}` },
  el('ol', { role: 'list' }, Array.from({ length: 10 }, (_, i) => el(`li.${ZONE[bandOf(i + 1, need)]}${roll === i + 1 ? '.here' : ''}`, String(i + 1)))));

/** The mark runs along the cells and stops at the number that was rolled. */
export async function run(roll) {
  const cells = [...document.querySelectorAll('.ruler li')];
  if (!cells.length || !roll) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const thrown = die();
  for (let i = 0; !calm && i < 10 + roll; i++) {
    for (const [j, c] of cells.entries()) c.classList.toggle('run', j === i % 10);
    sound.tick(); thrown.turn(i % 10 + 1);
    await new Promise((r) => { setTimeout(r, 30 + (i * i) / 2.5); });
  }
  for (const [j, c] of cells.entries()) { c.classList.remove('run'); c.classList.toggle('here', j === roll - 1); }
  const zone = ['misslingt', 'knapp', 'gelingt', 'glänzt'].find((z) => cells[roll - 1].classList.contains(z));
  sound.landed(zone);
  await thrown.lands(roll, zone);
}

/** What a change is, as a sign. */
const SIGN = { crack: 'crack', end: 'gone', step: 'power', aim: 'goal', new: 'leaf', change: 'leaf', turn: 'people', learn: 'knowing', settle: 'settle', notch: 'deeds', take: 'place', move: 'place', store: 'store' };
const turned = (c, k) => row({ k, sign: SIGN[c.op], text: c.says });
/** What was decided, in rows. */
export const changes = (list) => list.map((c) => turned(c, c.op === 'notch' || c.idle ? '' : c.op === 'learn' ? '?' : c.bad ? '-' : '+'));
export const outcome = (d) => el('p.outcome', d.roll ? el('span.number', String(d.roll)) : null, el('b', bandWord(d)));

const rowsOf = (g, k) => g.says.map((x) => turned(x, x.idle ? '' : x.op === 'learn' ? '?' : x.bad ? '-' : k === '-' && !['new', 'change', 'turn'].includes(x.op) ? '+' : k));
/** What an order can bring or cost, at a glance. What needs a sentence to be understood keeps it. */
const glance = (g) => el('ul.glance', { role: 'list' }, g.says.map((x) => (x.brief && !x.idle ? el('li', icon(SIGN[x.op] ?? 'leaf'), el('span', el('b', x.brief[0]), x.brief[1] ? ` ${x.brief[1]}` : '')) : el('li', icon(SIGN[x.op] ?? 'leaf'), el('span', x.says)))));
const side = (cls, sign, title, g, more) => el(`section.side.${cls}`, el('h3', icon(sign), title), glance(g), more);
const full = (sign, title, g, k) => el('section', el('h3', icon(sign), title), g.text ? el('p', g.text) : null, rowsOf(g, k));
/** What the two numbers just below mean. */
const close = (w) => { const which = w.need === 3 ? '2' : tr`${w.need - 2} und ${w.need - 1}`; return w.hits || w.guard !== undefined ? tr`Bei ${which} bleiben Gewinn und Verlust aus.` : tr`Bei ${which} geschieht beides, oder du verzichtest auf beides.`; };
/** The chance and what it is made of, then what the order can bring and what it can cost. */
export function judged(w, between = null, { open = false, toggle } = {}) {
  const reason = (name, by, why) => el(`li${by < 0 ? '.less' : ''}`, el('b', `${by < 0 ? '−' : '+'}${Math.abs(by)}`), el('span', name, why ? el('small', why) : null));
  return [
    w.certain ? el('p.sure', icon('yes'), tr`Das gelingt sicher und kostet seinen Preis.`) : [el('p.chance', icon('die'), el('b', tr`${w.chance} von 10`), el('span', tr`gelingt ab ${w.need}`)), ruler(w.need, w.roll), between],
    side('win', 'yes', w.certain ? tr`Es bringt` : tr`Gelingt es`, w.gain), side('lose', w.certain ? 'store' : 'gone', w.certain ? tr`Es kostet` : tr`Misslingt es`, w.loss, w.certain ? null : el('p.fact.soft', icon('power'), tr`Bei 1 rückt eine Macht vor`)), w.against.filter((x) => x.breaks).map((x) => el('p.fact.less', icon('law'), tr`Du brichst „${x.name}“. Das gibt der Regel einen Riss, auch wenn es gelingt.`)), w.against.filter((x) => !x.id).map((x) => el('p.fact.less', icon('knowing'), tr`${x.name}, steht dem im Weg.`)), w.hits ? el('p.loud', tr`${w.hits} sagt vor dem Wurf, wie er oder sie sich wehrt. Das macht es um 0 bis 2 schwerer.`) : null,
    w.owed ? el('p.loud', w.owed) : null,
    w.rule && w.second ? el('p.loud', icon('law'), ' ', tr`Daraus wird eine Regel, die auch dich bindet, wenn in dieser Runde nicht schon vorher eine entsteht.`) : w.rule ? el('p.loud', icon('law'), ' ', w.rule === 'habit' ? tr`Zum dritten Mal „${w.way}“. Daraus wird eine Regel, die auch dich bindet.` : tr`Davon wird jeder hören. Daraus wird eine Regel, die auch dich bindet.`) : null,
    el('details.why', { open, ontoggle: (e) => { const n = e.currentTarget; toggle?.(n.open); if (n.open) n.scrollIntoView({ block: 'start' }); } }, el('summary', icon('knowing'), tr`Genauer`), el('p', w.understood),
      full('yes', w.certain ? tr`Es bringt` : tr`Gelingt es`, w.gain, '+'), full(w.certain ? 'store' : 'gone', w.certain ? tr`Es kostet` : tr`Misslingt es`, w.loss, '-'), !w.certain && w.need > 2 ? el('p.soft', close(w)) : null, w.certain ? null : el('p.soft', w.need + 4 < 10 ? tr`Ab ${w.need + 4} gelingt es glänzend, und niemand bekommt eine Kerbe.` : tr`Bei 10 gelingt es glänzend, und niemand bekommt eine Kerbe.`),
      w.certain ? null : el('h3', icon('die'), tr`Warum es ab ${w.need} gelingt`), w.certain ? null : el('ul.reasons', { role: 'list', 'aria-label': tr`Was zählt` }, el('li', el('b', String(w.target)), el('span', tr`So schwer ist es`, w.why ? el('small', w.why) : null)), w.helps.map((x) => reason(x.name, x.by, x.why)), w.against.map((x) => reason(x.name, -x.by, x.why)), w.far ? reason(tr`Der Weg`, -w.far, tr`Es liegt nicht nebenan.`) : null, w.guard ? reason(tr`Die Abwehr`, -w.guard, w.guarded) : null, w.stake ? reason(tr`Was ihr dazugebt`, w.stake, '') : null)),
  ];
}
