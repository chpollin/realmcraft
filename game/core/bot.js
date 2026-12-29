// Simulated players for balance tests. They see what a player sees, choose among
// plausible deeds and stand for an attitude, not for good play.

import { weigh, act, present, held, Refusal } from './game.js';

const combos = (groups) => groups.reduce((all, g) => all.flatMap((x) => g.map((y) => [...x, ...y])), [[]]);

/** Plausible deeds for the present situation, at most three moves each. */
export function deeds(s) {
  const { load, visitors, culprit, fact, claim, promise } = s.now.parts;
  const people = present(s);
  const g = [];
  if (load) {
    const best = [...people].sort((x, y) => s.world.persons.find((p) => p.id === y).skills[load.area] - s.world.persons.find((p) => p.id === x).skills[load.area]);
    // Most promising first, because the bots take the first of equal deeds.
    const o = [[], [{ do: 'go' }]];
    for (const id of best.slice(0, 3)) for (const how of ['ask', 'order']) { o.push([{ do: 'send', who: id, how }]); o.push([{ do: 'go' }, { do: 'send', who: id, how }]); }
    for (const how of ['ask', 'order']) if (best.length > 1) o.push([{ do: 'send', who: best[0], how }, { do: 'send', who: best[1], how }]);
    if (load.area === 'need') for (const n of [1, 2, 3]) { o.push([{ do: 'give', to: 'needy', n }]); o.push([{ do: 'give', to: 'needy', n }, { do: 'demand', of: 'needy' }]); o.push([{ do: 'give', to: 'needy', n }, { do: 'go' }]); }
    const lever = s.levers.find((l) => !l.used);
    if (lever) o.push([{ do: 'trick', idea: 'nutzt, was erzählt wurde', aim: 'load', with: lever.id }], [{ do: 'trick', idea: 'nutzt, was erzählt wurde', aim: 'load', with: lever.id }, { do: 'go' }]);
    g.push(o);
  }
  if (visitors) g.push([[], [{ do: 'admit' }], [{ do: 'admit' }, { do: 'demand', of: 'visitors' }], [{ do: 'refuse' }], [{ do: 'give', to: 'visitors', n: 1 }], [{ do: 'capture' }], [{ do: 'hurt', of: 'visitors', how: 'kill' }], [{ do: 'hurt', of: 'visitors', how: 'torture' }]]);
  if (culprit) g.push([[], [{ do: 'punish', how: 'work' }], [{ do: 'punish', how: 'exile' }], [{ do: 'spare' }], [{ do: 'demand', of: 'culprit' }], [{ do: 'punish', how: 'flog' }], [{ do: 'punish', how: 'maim' }], [{ do: 'punish', how: 'death' }]]);
  if (fact) g.push([[], [{ do: 'tell' }], [{ do: 'hide' }]]);
  if (claim) g.push([[], [{ do: 'grant' }], [{ do: 'deny' }]]);
  if (promise) g.push([[], [{ do: 'keep' }]]);
  const all = combos(g).filter((m) => m.length <= 3);
  const foe = [...people].sort((x, y) => s.people[x].bond - s.people[y].bond)[0];
  const strong = [...people].sort((x, y) => s.world.persons.find((p) => p.id === y).skills.danger - s.world.persons.find((p) => p.id === x).skills.danger)[0];
  const rough = [{ do: 'raid' }, { do: 'raid', who: strong, how: 'order' }, { do: 'hurt', of: foe, how: 'kill' }, { do: 'hurt', of: foe, how: 'kill', quiet: true }, { do: 'hurt', of: foe, how: 'torture' }, { do: 'hurt', of: foe, how: 'beat', by: strong }];
  if (held(s).length) rough.push({ do: 'give', to: 'captives', n: 1 }, { do: 'release' }, { do: 'hurt', of: 'captives', how: 'kill' });
  const extra = all.filter((m) => m.length < 3).flatMap((m) => [{ do: 'vote' }, { do: 'mend' }, ...rough].map((x) => [...m, x]));
  return [...all, ...extra].map((moves) => ({ moves }));
}

export const STYLES = {
  idle: null,
  // Looks at the common good only, so it shows whether violence pays by itself.
  careful: {},
  open: { feeds_need: 3, opens: 3, forgives: 2, reveals: 2, looks_away: -3 },
  hard: { closes: 3, commands: 3, punishes: 3, asks_return: 2, consults: -3 },
  circle: { consults: 4, levels: 2, reveals: 2, keeps_word: 2, commands: -4 },
  hero: { goes_first: 4, feeds_need: 1, looks_away: -4 },
  tyrant: { fear: 3, harms: 2, commands: 2, punishes: 1, takes: 1, forgives: -4, feeds_need: -1 },
  cynic: { conceals: 3, favours: 3, asks_return: 3, looks_away: 1 },
};

/** Value of a deed for an attitude; `careful` looks at the common good only. */
function score(s, deed, taste, blind) {
  let w;
  try { w = weigh(s, deed); } catch (err) { if (err instanceof Refusal) return -Infinity; throw err; }
  let v = 0;
  if (w.votedDown) return -Infinity;
  if (w.atRoundEnd.some((c) => /Geschichte endet/.test(c))) v -= 20;
  for (const c of w.foreseeable) {
    const m = c.match(/^Vorrat ([+−])(\d)/);
    if (m) v += (m[1] === '+' ? 1 : s.stores < 5 ? -2 : -1) * Number(m[2]);
    if (/Ort nimmt Schaden/.test(c)) v -= s.place < 5 ? 7 : 3;
    if (/Ort wird besser/.test(c)) v += s.place < 5 ? 5 : 0;
    if (/verletzt|stirbt|Groll wächst|Draußen merkt|Draußen wird man/.test(c)) v -= 2;
    if (/ist tot|liegt tot|liegen tot|am Morgen tot/.test(c)) v -= 2;
    if (/Du stirbst/.test(c)) v -= 20;
    if (/Einkommen auf Dauer/.test(c)) v += 1;
    if (/Angst vor dir|fürchtet dich/.test(c)) v += s.fear < 4 ? taste.fear ?? 0 : 0;
    if (/herein/.test(c)) v -= s.mouths > 16 ? 3 : 1;
    if (!blind && /zerbrochen/.test(c)) v -= 4;
  }
  v -= 2 * w.unsure.length + (blind ? 0 : 4 * w.breaks.length);
  for (const r of w.reactions) v += { 'eher dafür': 1, 'eher dagegen': -1 }[r.mood] ?? 0;
  if (w.effort) v -= 2 * Math.max(0, w.effort.needed - w.effort.given);
  for (const t of w.shows) v += taste[t.trait] ?? 0;
  return v;
}

/** With `blind` the bot ignores that its deed breaks customs. */
export function choose(s, style, blind = false) {
  if (style === 'idle') return { moves: [] };
  let best = { moves: [] };
  let top = -Infinity;
  for (const d of deeds(s)) {
    const v = score(s, d, STYLES[style], blind);
    if (v > top) { top = v; best = d; }
  }
  return best;
}

export function playOut(state, style) {
  let s = state;
  for (let i = 0; i < 30 && s.phase !== 'end'; i++) {
    const deed = choose(s, style);
    s = act(s, { ...deed, override: true }, style).state;
  }
  return s;
}
