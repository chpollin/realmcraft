// Laws in force, the people and what everyone knows, on demand and in one place. Alone, what only this person knows stands first.

import { el } from './dom.js';
import { quote, list, sentence, together, upper, bare, inWorld } from './text.js';
import { sign } from './picture.js';
import { remembered } from './memory.js';

const dialog = document.getElementById('book');
export const close = () => { if (dialog.open) dialog.close(); };
dialog.addEventListener('close', () => dialog.replaceChildren());
dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });

export function open(view, me = null) {
  const part = (title, items, none) => el('section', el('h2', title), items.length ? el('ul', { role: 'list' }, items) : none ? el('p.soft', none) : null);
  const plain = (t) => el('li', t);
  const private_ = me ? [part(`Was nur ${me.name} weiß`, [...(me.yourSecrets ?? []), me.onlyYouKnow, ...(me.known ?? []).filter((t) => !view.known.includes(t))].filter(Boolean).map(plain), 'Nichts, was die anderen nicht auch wüssten.')] : [];
  dialog.replaceChildren(
    el('button.quiet.close', { type: 'button', autofocus: true, onclick: close }, 'Zuklappen'),
    el('div.pages',
      el('div', private_, part('Gesetze', view.customs.map((c) => law(view, c)), `Noch gilt nichts. Was sich wiederholt, wird zum Gesetz, auch für ${view.solo ? 'dich' : 'euch'}.`),
        view.last?.told || view.last?.happened?.length ? part('Zuletzt', [plain(view.last.told || view.last.happened.map(sentence).join(' '))]) : null,
        me ? null : part('Wie man es liest', signsOf(view).map(plain))),
      el('div', part('Leute', view.people.map((p) => someone(p, me))), view.captives?.length ? part('Gefangene', view.captives.map((c) => plain(c.name))) : null,
        view.world.peoples?.length ? part('Völker', view.world.peoples.map((p) => el('li', el('b', p.name), ' ', p.is))) : null,
        view.world.lore?.length ? part('Was man glaubt', view.world.lore.map(plain)) : null,
        part('Was alle wissen', view.known.map(plain), 'Noch nichts, was nicht vor Augen liegt.'))),
  );
  dialog.showModal();
  dialog.scrollTop = 0;
}

/** What the small drawings and signs of the page stand for. */
function signsOf(view) {
  return [
    view.solo ? null : 'Wer den Schlüssel hat, sagt, was offen geschieht. Danach ist jede Person einmal allein am Bildschirm und sagt auch, wer ihn als Nächstes haben soll.',
    'Mit + steht, was hilft, mit − was kostet oder schadet, mit ? was noch offen ist.',
    `${bare(view.stores.name)}: davon leben alle. Steht bei ${bare(view.place.name)} eine 0, ist der Ort verloren.`,
    'Kraft kostet, was jemand selbst tut. In einer Runde ohne Anstrengung kommt ein Strich zurück.',
  ].filter(Boolean);
}

function law(view, c) {
  const drawn = view.signs?.find((s) => s.custom === c.id);
  return el('li.law', drawn ? sign(drawn.strokes, view.style) : el('span'), el('div',
    el('p', el('b', c.law), c.cracks ? el('span.soft', ' Einmal gebrochen.') : null),
    el('p.soft.origin', origin(view, c)),
    c.demands ? el('p', sentence(upper(c.demands))) : null,
    el('p', [together(c.gives) && `Bringt: ${sentence(inWorld(together(c.gives)))}`, together(c.costs) && `Kostet: ${sentence(inWorld(together(c.costs)))}`, c.keeper && `${c.keeper} wacht darüber.`].filter(Boolean).join(' '))));
}

/** The rounds a law comes from, with the words of the deed as far as this page has heard them. */
export function origin(view, c) {
  const words = c.from.map((r) => ({ r, said: remembered(view.game, r) }));
  if (!words.length) return 'Gilt seit dem ersten Tag';
  if (words.every((w) => !w.said)) return `Aus Runde ${list(c.from.map(String))}`;
  return words.map((w) => `${w.r > view.of ? 'Die Prüfung' : `Runde ${w.r}`}${w.said ? `: ${quote(w.said)}` : ''}`).join('\n');
}

function someone(p, me) {
  const mood = me?.people?.find((x) => x.id === p.id)?.mood ?? p.mood;
  return el('li', el('b', p.name), p.player ? ', wird gespielt. ' : '. ', sentence(upper(p.is)),
    el('span.soft', ' ', [p.gone && sentence(upper(p.gone)), !p.gone && mood && sentence(upper(mood)), p.hurt && !p.gone && 'Verletzt.', p.ties?.length && sentence(list(p.ties))].filter(Boolean).join(' ')));
}
