// What players do in secret, one deed each per round. All of it is resolved at
// once and in a fixed order, so it does not matter who sat alone first:
//   1  help and hindrance count towards the open deed
//   2  the open deed. Whoever dies or leaves by it does nothing at night
//   3  violence, all of it on the state before the night
//   4  thefts, by lot where there is too little, and what is given back
//   5  betrayal, captives set free
//   6  what is spread or said openly, and what is kept quiet
//   7  time passes, 8 the key may change hands, 9 the next scene (game.js)
// Within a step the order of the world's persons decides. A secret deed costs
// no strength, because strain is visible and would tell that there was one.

import { refuse, person, nameOf, played, living, folk, isHere, held, usable, ownSecrets, strangers, bond, mourners, unbind, wait, inWords, list, copy, FEAR } from './state.js';
import { sit, stand, publish } from './seats.js';
import { avenge } from './scenes.js';
import { weighCustoms } from './customs.js';
import { below } from '../../shared/rng.js';

export const NIGHT = {
  help: 'mithelfen, damit gelingt, was ansteht. with (eigenes Wissen, z. B. w1) hilft doppelt',
  hinder: 'dafür sorgen, dass es eher misslingt',
  guard: 'of (Person, jemand von draußen beim Namen oder stores): dort wachen und erfahren, wer kommt',
  steal: 'of (stores oder eine Person, die jemand spielt), n 1 oder 2 (ohne n: 2)',
  fetch: 'of (Person, die etwas versteckt hat und von der du es weißt, auch du selbst): holen, was dort liegt',
  give: 'n 1 bis 3: vom Eigenen heimlich in den Vorrat',
  hurt: 'of (Person oder jemand von draußen beim Namen), how (beat oder kill)',
  betray: 'of (Person): denen draußen verraten, wann sie zu greifen ist',
  free: 'die Gefangenen gehen lassen',
  whisper: 'with (Wissen, z. B. w1, oder fact): verbreiten, ohne dass jemand weiß, von wem',
  tell: 'with (fact, secret für das Geheimnis der eigenen Person oder etwas Getanes, z. B. s1): allen offen sagen',
};

/** Everybody from outside who may lie within reach tonight. Whether they are still there shows only after the open deed. */
const reachable = (s) => [...new Set([...(s.now.parts.visitors?.names ?? []), ...strangers(s).map((g) => g.name)])];

const HELP = 1;
const KNOWING = 2;
const HINDER = 2;
const LOOT = 2;

/** What somebody has hidden, if this player knows of it. `s` is open at the player's seat. */
export const stashes = (s, who) => s.world.persons.filter((p) => p.hoard && (p.id === who || p.hoard.knownBy?.includes(who) || [...s.levers, ...(s.table?.levers ?? [])].some((l) => l.text === p.secret)))
  .map((p) => ({ of: p.id, name: p.name, where: p.hoard.where, left: s.hoards[p.id] }));

/** Checks a secret deed at the seat of the one who wants to do it. */
export function checkNight(s, m) {
  if (!Object.hasOwn(NIGHT, m?.do ?? '')) refuse(`Unbekannte heimliche Tat „${m?.do}“. Möglich: ${Object.keys(NIGHT).join(', ')}`);
  const lever = () => s.levers.find((l) => l.id === m.with && usable(s, l)) ?? refuse(`Das Wissen „${m.with}“ hast du nicht oder schon benutzt.`);
  const other = () => { if (!isHere(s, m.of) || m.of === s.me) refuse(`${m.do}: of ist eine andere anwesende Person.`); };
  if (['help', 'hinder'].includes(m.do) && !s.now.parts.load) refuse('In dieser Lage gibt es nichts, was gelingen oder misslingen könnte.');
  if (m.do === 'help' && m.with) lever();
  if (m.do === 'guard' && m.of !== 'stores' && !reachable(s).includes(m.of)) other();
  if (m.do === 'steal' && m.n !== undefined && ![1, LOOT].includes(m.n)) refuse(`Mehr als ${LOOT} kann in einer Nacht niemand unbemerkt wegbringen.`);
  if (m.do === 'fetch') { const x = stashes(s, s.me).find((y) => y.of === m.of) ?? refuse('Von einem Versteck dort weißt du nichts.'); if (!x.left) refuse(`Dort liegt nichts mehr, ${x.where}.`); }
  if (m.do === 'steal' && m.of !== 'stores') { other(); if (!played(s, m.of)) refuse(`${nameOf(s, m.of)} hat nichts Eigenes, nur den Anteil am Vorrat.`); }
  if (m.do === 'give') { if (![1, 2, 3].includes(m.n)) refuse('give: n ist 1, 2 oder 3.'); if (s.players[s.me].own < m.n) refuse(`So viel Eigenes hast du nicht: ${s.players[s.me].own}.`); }
  if (m.do === 'hurt') { if (!reachable(s).includes(m.of)) other(); if (!['beat', 'kill'].includes(m.how)) refuse('hurt: how ist beat oder kill.'); }
  if (m.do === 'betray') {
    other();
    if (s.phase === 'trial' || s.round >= s.rounds) refuse('Dafür ist es zu spät. Sie kämen erst, wenn alles entschieden ist.');
    if (m.of === s.key) refuse(`${nameOf(s, m.of)} hat den Schlüssel und geht nicht hinaus. So ist diese Person nicht zu greifen.`);
  }
  if (m.do === 'free' && !held(s).length) refuse('Es gibt keine Gefangenen.');
  if (m.do === 'whisper' && !(m.with === 'fact' && s.now.fact?.who === s.me)) { const { text } = lever(); if (s.table.levers.some((l) => l.text === text)) refuse('Das wissen schon alle.'); }
  if (m.do === 'tell' && m.with === 'secret') { const t = person(s, s.me).secret ?? refuse('Du hast nichts, das nur du von dir weißt.'); if (s.table.levers.some((l) => l.text === t)) refuse('Das wissen schon alle.'); }
  else if (m.do === 'tell' && !(m.with === 'fact' && s.now.fact?.who === s.me) && !ownSecrets(s).some((x) => x.id === m.with)) refuse('tell: with ist fact, secret oder eines deiner eigenen Geheimnisse, z. B. s1.');
}

/** What the one who does it can foresee. It rests on this player's side alone and says of others only what all can see. */
export function weighNight(state, who, m) {
  const s = copy(state);
  sit(s, who, true);
  checkNight(s, m);
  const n = nameOf(s, m.of);
  const late = `Spätestens in ${inWords(wait(s, 3))} Runden oder in der Prüfung kommt es heraus`;
  const end = 'Am Ende der Geschichte kommt es heraus';
  const trail = 'Es bleibt eine Spur, die auch zu anderen passt';
  const guarded = (x) => `Wacht jemand ${x}, misslingt es, und wer dort wacht, weiß, dass du es warst`;
  const most = (from) => (m.n === 1 ? `1 ${from} gehört dann dir` : `Höchstens ${LOOT} ${from} gehören dann dir`);
  const text = {
    help: () => [[`Der Aufwand steigt um ${m.with ? KNOWING : HELP}`, trail], []],
    hinder: () => [[`Der Aufwand sinkt um ${HINDER}`, trail], ['Ob es dann noch reicht, hängt auch davon ab, was andere tun']],
    guard: () => [[`Wer in dieser Nacht ${m.of === 'stores' ? 'an den Vorrat' : `zu ${n}`} will, scheitert, und du erfährst, wer es war`, ...(played(s, m.of) ? [`Du siehst auch, ob ${n} selbst fortgeht`] : []), trail], []],
    steal: () => (m.of === 'stores'
      ? [[most('vom Vorrat'), trail, end], [guarded('beim Vorrat'), 'Nehmen mehrere, entscheidet das Los, wer etwas bekommt']]
      : [[`${most(`vom Eigenen von ${n}`)}. ${n} merkt es`, trail, end], [`Ob ${n} etwas Eigenes hat, weißt du nicht`, guarded(`bei ${n}`)]]),
    fetch: () => { const x = stashes(s, who).find((y) => y.of === m.of); return [[x.left > LOOT ? `Von den ${x.left}, die noch ${x.where} liegen, gehören dann ${LOOT} dir` : `Was noch ${x.where} liegt, gehört dann dir: ${x.left}`, 'Es bleiben Spuren, die auch zu anderen passen', end], ['Wer sonst davon weiß, kann vor dir dort sein']]; },
    give: () => [[`Der Vorrat wächst um ${m.n}, und dir bleiben ${s.players[who].own - m.n}`, 'Alle sehen, dass mehr da ist'], ['Bestiehlt dich jemand in derselben Nacht, ist es weniger']],
    hurt: () => {
      if (reachable(s).includes(m.of)) {
        const there = strangers(s).some((g) => g.name === m.of) ? [] : [`Ist ${n} in der Nacht nicht mehr da, war es umsonst`];
        return [[m.how === 'kill' ? `${n} stirbt` : `${n} wird verletzt und sagt dir, was draußen zu wissen ist`, trail, m.how === 'kill' ? late : end], [guarded(`bei ${n}`), ...there]];
      }
      const dies = m.how === 'kill' && (!played(s, m.of) || s.people[m.of].hurt);
      const near = mourners(s, m.of);
      return [[dies ? `${n} stirbt` : s.people[m.of].hurt ? `${n} ist schon verletzt und bleibt es` : `${n} wird verletzt${m.how === 'kill' ? ' und wacht rechtzeitig auf, um nicht zu sterben' : ''}`, trail, dies ? late : end, ...(dies && near.length ? [`${list(near.map((x) => nameOf(s, x)))} ${near.length > 1 ? 'werden' : 'wird'} dir das nicht vergessen`] : [])], [guarded(`bei ${n}`)]];
    },
    betray: () => [[`In der nächsten Runde haben sie ${n}. Es geht dann um dieses Leben`, `Du bekommst ${LOOT} dafür, als Eigenes`, trail, late], [`Hat ${n} dann den Schlüssel, kommen sie trotzdem, aber zum Tor`]],
    free: () => [['Die Gefangenen sind am Morgen fort, und ihre Arbeit fehlt', 'Der Groll draußen sinkt', trail, end], []],
    whisper: () => [['Alle wissen es, und niemand weiß sicher, von wem', trail], []],
    tell: () => [['Alle wissen es, und sie wissen es von dir', ...(['fact', 'secret'].includes(m.with) ? [] : ['Das kostet weniger, als wenn es von selbst herauskommt'])], []],
  }[m.do]();
  return { understood: understoodNight(s, m), foreseeable: text[0], unsure: text[1] };
}

const understoodNight = (s, m) => (m ? {
  help: () => 'heimlich mithelfen', hinder: () => 'heimlich dagegen arbeiten',
  guard: () => (m.of === 'stores' ? 'beim Vorrat wachen' : `bei ${nameOf(s, m.of)} wachen`),
  steal: () => (m.of === 'stores' ? 'vom Vorrat stehlen' : `${nameOf(s, m.of)} bestehlen`), fetch: () => `holen, was ${s.world.persons.find((p) => p.id === m.of)?.hoard?.where ?? 'im Versteck'} liegt`, give: () => `${m.n} vom Eigenen in den Vorrat legen`,
  hurt: () => `${nameOf(s, m.of)} heimlich ${m.how === 'kill' ? 'töten' : 'schlagen'}`, betray: () => `${nameOf(s, m.of)} an ${s.world.names.outsiders.nom} verraten`,
  free: () => 'die Gefangenen gehen lassen', whisper: () => 'verbreiten, was du weißt, ohne dass es auf dich zurückfällt', tell: () => 'allen sagen, was du weißt oder getan hast',
}[m.do]() : 'nichts tun');

/** What help and hindrance add to the open deed. */
export const aid = (s, seals) => living(s).reduce((n, id) => {
  const m = seals[id]?.deed;
  return n + (m?.do === 'help' ? (m.with ? KNOWING : HELP) : m?.do === 'hinder' ? -HINDER : 0);
}, 0);

/** Applies the secret deeds after the open one. Returns the traces everybody finds. */
export function night(s, seals, before, say) {
  const clues = [];
  const up = living(s);
  const doing = (v, who = up) => who.filter((id) => seals[id]?.deed?.do === v);
  const deed = (id) => seals[id].deed;
  const { fact } = s.now;
  // Levers are named by their owner's numbering, so they are looked up before anything new is learned.
  const spread = Object.fromEntries(doing('whisper').filter((id) => deed(id).with !== 'fact').map((id) => [id, (s.players[id].mind).levers.find((l) => l.id === deed(id).with)]));
  stand(s);
  for (const id of up) s.players[id].news = [];
  const news = (id, text) => { if (s.players[id]) s.players[id].news.push(text); };
  const hush = (id, text, more = {}) => { const x = { text, due: s.round + wait(s, 3), from: s.round, who: id, ...more }; if (x.small) x.due = 99; if (played(s, id)) s.players[id].mind.secrets.push(x); else s.hush.push(x); };
  /** Always the one who did it, another player and somebody nobody plays, as far as they exist, so the number tells nothing. */
  const clue = (id, text, { not = '' } = {}) => {
    const draw = (ids, n) => { const left = ids.filter((x) => x !== id && x !== not); const out = []; while (out.length < n && left.length) out.push(...left.splice(below(s.rng, left.length), 1)); return out; };
    const fits = new Set([id, ...draw(living(s), played(s, id) ? 1 : 2), ...draw(folk(s), played(s, id) ? 1 : 0)]);
    if (fits.size < 2) for (const x of living(s).concat(folk(s))) if (x !== id && fits.size < 2) fits.add(x);
    const names = s.world.persons.filter((p) => fits.has(p.id));
    clues.push({ text: clues.some((c) => c.text === text) ? text.replace(/^Jemand/, 'Noch jemand') : text, fits: names.map((p) => p.id), says: names.length > 1 ? `Die Spur passt zu ${names.slice(0, -1).map((p) => p.name).join(', ')} oder ${names.at(-1).name}` : 'Es ist niemand mehr da, den man fragen könnte' });
  };

  // In a hungry place not every hand that takes something belongs to a player.
  const others = folk(s);
  const thief = s.stores > 0 && others.length && below(s.rng, 5) === 0 ? others[below(s.rng, others.length)] : '';

  const guards = {};
  for (const g of doing('guard')) (guards[deed(g).of] ??= []).push(g);
  /** Whoever watches stops the visitor and knows who it was. */
  const stopped = (place, id, where) => {
    const watch = (guards[place] ?? []).filter((g) => g !== id);
    for (const g of watch) news(g, `${nameOf(s, id)} wollte in der Nacht ${where} und ist umgekehrt`);
    if (watch.length) news(id, 'Dort hat jemand gewacht. Du bist umgekehrt, und du bist gesehen worden');
    return watch.length > 0;
  };
  for (const g of doing('guard')) {
    const { of } = deed(g);
    clue(g, 'Jemand ist in der Nacht wach gewesen und hat aufgepasst');
    if (played(s, of)) news(g, `${nameOf(s, of)} ${['steal', 'fetch', 'hurt', 'betray', 'free', 'guard'].includes(seals[of]?.deed?.do) ? 'ist in der Nacht eine Zeit lang fort gewesen' : 'ist die ganze Nacht geblieben'}`);
  }
  for (const id of doing('help', before)) clue(id, 'Jemand hat heimlich mehr getan, als abgemacht war');
  for (const id of doing('hinder', before)) { clue(id, 'Jemand hat heimlich dagegen gearbeitet'); hush(id, `${nameOf(s, id)} hat in Runde ${s.round} heimlich dagegen gearbeitet.`, { small: true }); }
  for (const id of doing('help')) if (deed(id).with) { const l = s.players[id].mind.levers.find((x) => x.id === deed(id).with); if (l) l.used = true; }

  // Violence. A player wakes up in time once and is wounded, whoever is wounded already dies.
  const hits = doing('hurt').filter((id) => {
    const { of } = deed(id);
    if (!isHere(s, of) && !strangers(s).some((g) => g.name === of)) { news(id, `${nameOf(s, of)} war nicht mehr da`); return false; }
    if (!stopped(of, id, `zu ${nameOf(s, of)}`)) return true;
    clue(id, `Jemand wollte in der Nacht zu ${nameOf(s, of)} und ist umgekehrt`);
    return false;
  });
  for (const of of s.world.persons.map((p) => p.id)) {
    const by = hits.filter((id) => deed(id).of === of);
    if (!by.length) continue;
    const q = s.people[of];
    const dies = by.some((id) => deed(id).how === 'kill') && (!played(s, of) || q.hurt);
    if (dies) {
      q.gone = 'tot';
      s.mouths = Math.max(1, s.mouths - 1);
      s.dead.push({ id: of, name: nameOf(s, of), how: 'heimlich getötet', round: s.round, by: '' });
    } else {
      if (!q.hurt) q.hurt = s.round;
      if (played(s, of)) s.players[of].body.strain = 3;
    }
    for (const id of by) {
      clue(id, dies ? `${nameOf(s, of)} liegt am Morgen tot da` : `${nameOf(s, of)} ist in der Nacht verletzt worden`, { not: of });
      const killed = dies && deed(id).how === 'kill';
      hush(id, killed ? `${nameOf(s, of)} ist durch die Hand von ${nameOf(s, id)} gestorben.` : `${nameOf(s, id)} hat ${nameOf(s, of)} in Runde ${s.round} heimlich ${deed(id).how === 'kill' ? 'töten wollen' : 'geschlagen'}.`, killed ? { victim: of, hand: '', traits: ['harms'] } : { small: true });
    }
  }

  for (const of of new Set(hits.map((id) => deed(id).of).filter((x) => !s.people[x]))) {
    const by = hits.filter((id) => deed(id).of === of);
    const g = strangers(s).find((x) => x.name === of);
    const dies = by.some((id) => deed(id).how === 'kill');
    if (dies) {
      if (s.captives.includes(g)) { s.mouths = Math.max(1, s.mouths - 1); Object.assign(g, { fate: 'heimlich getötet', until: s.round }); if (!held(s).length) { s.hands = Math.max(0, s.hands - s.bound); s.bound = 0; } } else if (s.guests.includes(g)) { s.mouths = Math.max(1, s.mouths - 1); g.fate = 'heimlich getötet'; }
      s.dead.push({ id: of, name: `${of}, von draußen`, how: 'heimlich getötet', round: s.round, by: '' });
    }
    for (const id of by) {
      clue(id, dies ? `${of} liegt am Morgen tot da` : `${of} ist in der Nacht geschlagen worden und sagt nicht, von wem`);
      if (dies && deed(id).how === 'kill') hush(id, `${of} ist durch die Hand von ${nameOf(s, id)} gestorben.`, { slain: of, traits: ['harms'] });
      else {
        hush(id, `${nameOf(s, id)} hat ${of} in Runde ${s.round} heimlich geschlagen.`, { small: true });
        const { levers } = s.players[id].mind;
        if (g.tells && !levers.some((l) => l.text === g.tells)) { levers.push({ id: `w${levers.length + 1}`, text: g.tells, from: of, round: s.round, used: false, camp: true, forced: true }); news(id, `${of} hat geredet. ${g.tells}`); } else news(id, `${of} hat nichts gesagt, was du nicht schon weißt`);
      }
    }
  }

  // Thefts, all on what lay there in the evening.
  const lots = (ids) => { const left = [...ids]; const out = []; while (left.length) out.push(...left.splice(below(s.rng, left.length), 1)); return out; };
  const take = (thieves, there, where, name) => {
    let left = there;
    for (const id of lots(thieves)) {
      const n = Math.min(seals[id]?.deed?.n ?? LOOT, left);
      left -= n;
      if (s.players[id]) s.players[id].own += n;
      news(id, n ? `Du hast ${n} genommen, ${where}` : `Es war nichts mehr da, ${where}`);
      hush(id, `${nameOf(s, id)} hat in Runde ${s.round} ${name} gestohlen.`, { small: true });
    }
    return there - left;
  };
  const atStores = [...doing('steal').filter((id) => deed(id).of === 'stores'), ...(thief ? [thief] : [])].filter((id) => {
    if (!stopped('stores', id, 'an den Vorrat')) return true;
    clue(id, 'Jemand wollte in der Nacht an den Vorrat und ist umgekehrt');
    return false;
  });
  const lost = take(atStores, s.stores, 'vom Vorrat', 'vom Vorrat');
  s.stores -= lost;
  if (lost) say(`Vorrat −${lost}: in der Nacht genommen`);
  for (const id of atStores) clue(id, 'Jemand war in der Nacht am Vorrat');
  for (const of of up) {
    const by = doing('steal').filter((id) => deed(id).of === of).filter((id) => {
      if (!stopped(of, id, `zu ${nameOf(s, of)}`)) return true;
      clue(id, `Jemand wollte in der Nacht zu ${nameOf(s, of)} und ist umgekehrt`);
      return false;
    });
    if (!by.length) continue;
    const gone = take(by, s.players[of].own, `bei ${nameOf(s, of)}`, `bei ${nameOf(s, of)}`);
    s.players[of].own -= gone;
    news(of, gone ? `Dir ${gone === 1 ? 'fehlt' : 'fehlen'} ${gone} vom Eigenen` : 'Jemand hat deine Sachen durchsucht und nichts gefunden');
    for (const id of by) clue(id, `Jemand hat in der Nacht die Sachen von ${nameOf(s, of)} durchsucht`, { not: of });
  }
  for (const [of, there] of Object.entries(s.hoards ?? {})) {
    const by = doing('fetch').filter((id) => deed(id).of === of);
    if (!by.length) continue;
    const { where, trail } = person(s, of).hoard;
    let left = there;
    for (const id of lots(by)) {
      const n = Math.min(LOOT, left);
      left -= n;
      s.players[id].own += n;
      news(id, n ? `Du hast ${n} geholt, ${where}. Dort ${left === 1 ? 'liegt noch 1' : left ? `liegen noch ${left}` : 'liegt nun nichts mehr'}` : `Es war schon jemand vor dir dort, ${where}. Es ist nichts mehr da`);
      hush(id, `${nameOf(s, id)} hat in Runde ${s.round} heimlich geholt, was ${where} lag.`, { small: true });
      clue(id, trail);
    }
    s.hoards[of] = left;
  }
  for (const id of doing('give')) {
    const n = Math.min(deed(id).n, s.players[id].own);
    s.players[id].own -= n;
    s.stores += n;
    if (n) say(`Vorrat +${n}: am Morgen liegt mehr da als am Abend`);
    clue(id, 'Jemand hat in der Nacht etwas zum Vorrat gelegt');
  }

  for (const id of doing('betray')) {
    const { of } = deed(id);
    if (!isHere(s, of)) { news(id, `${nameOf(s, of)} ist nicht mehr da. Es war umsonst`); continue; }
    s.queue.unshift({ id: 'q_raid', kind: 'q_raid_hostage', due: s.round + 1, cast: { a: of }, cause: [] });
    s.players[id].own += LOOT;
    news(id, `Sie haben dir ${LOOT} dagelassen`);
    clue(id, 'Am Morgen führt eine Spur nach draußen und wieder zurück');
    hush(id, `${nameOf(s, id)} hat ${nameOf(s, of)} nach draußen verraten.`, { traits: ['takes'] });
  }
  const freeing = doing('free');
  if (freeing.length && held(s).length) {
    const gone = unbind(s, 'heimlich freigelassen');
    s.grudge = Math.max(0, s.grudge - 2);
    say(`${gone.length === 1 ? `${gone[0].name} ist` : 'Die Gefangenen sind'} am Morgen fort. Die Fesseln sind aufgeschnitten`);
    for (const id of freeing) { clue(id, 'Jemand hat in der Nacht Fesseln aufgeschnitten'); hush(id, `${nameOf(s, id)} hat in Runde ${s.round} die Gefangenen gehen lassen.`, { small: true }); }
  }

  let known = false;
  const settleFact = () => { if (known) return; known = true; s.told += 1; if (fact.sting === 'all') { s.stores += 1; say('Vorrat +1: Alle wissen Bescheid und teilen genauer ein'); } };
  for (const id of doing('whisper')) {
    const l = spread[id];
    const text = l?.text ?? fact.text;
    if (l && publish(s, { ...l, until: l.until })) { say(`Alle reden davon: ${text}`); if (!l.lie) s.told += 1; }
    if (!l) { say(`Alle reden davon: ${text}`); settleFact(); }
    clue(id, 'Niemand weiß, wer es zuerst gesagt hat');
  }
  for (const id of doing('tell')) {
    if (deed(id).with === 'secret') {
      const text = person(s, id).secret;
      if (!publish(s, { text, from: id, round: s.round })) continue;
      s.told += 1;
      say(`${nameOf(s, id)} sagt vor allen: ${text}`);
      sit(s, id, true);
      for (const y of folk(s)) bond(s, y, person(s, y).likes.includes('reveals') ? 1 : person(s, y).hates.includes('reveals') ? -1 : 0);
      const { born } = weighCustoms(s, new Set(['reveals']), new Set(['told', 'insider']), [], false, say, {});
      if (born) say(`Daraus ist ein Brauch geworden, „${born.name}“: ${born.law}`);
      stand(s);
      continue;
    }
    sit(s, id, true);
    const x = deed(id).with === 'fact' ? null : s.secrets.find((y) => !y.out && y.text === ownSecrets(s).find((o) => o.id === deed(id).with)?.text);
    const kill = Boolean(x?.victim);
    if (x) { x.out = true; if (x.slain) for (const d of s.dead) if (d.id === x.slain) d.by = nameOf(s, id); s.told += 1; if (kill) for (const d of s.dead) if (d.id === x.victim) d.by = nameOf(s, id); } else settleFact();
    say(`${nameOf(s, id)} sagt vor allen: ${x?.text ?? fact.text}`);
    for (const y of folk(s)) bond(s, y, person(s, y).likes.includes('reveals') ? 1 : person(s, y).hates.includes('reveals') ? -1 : 0);
    if (kill) {
      for (const y of mourners(s, x.victim)) bond(s, y, -3);
      s.fear = Math.min(FEAR, s.fear + 1);
      avenge(s, x.victim, wait(s, 2));
    }
    const h = x && s.history.find((r) => r.round === x.from);
    if (h) h.cameOut = [h.cameOut, x.text].filter(Boolean).join(' ');
    const { born } = weighCustoms(s, new Set(['reveals', ...(kill ? ['harms'] : [])]), new Set(['told', 'insider', ...(kill ? ['killed'] : [])]), x ? [] : ['fact'], false, say, { shocks: new Set(kill ? ['harms'] : []) });
    if (born) say(`Daraus ist ein Brauch geworden, „${born.name}“: ${born.law}`);
    stand(s);
  }
  if (fact && !known && up.includes(fact.who) && isHere(s, fact.who)) {
    hush(fact.who, fact.text, { fact: true });
    news(fact.who, `Du hast nicht gesagt, was du weißt. Spätestens in ${inWords(wait(s, 3))} Runden kommt es heraus`);
  }
  sit(s);
  return clues;
}
