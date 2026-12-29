// What a deed does. weigh() and act() both go through resolve().

import { MAX_MOVES, FEAR, refuse, clamp, list, person, nameOf, folk, played, living, isHere, unbind, wait, inWords, skillOf, mourners, held, bond, bondWord, loadOf, obeyScore, partKeys, ownSecrets, usable, captivesWord, toName, campLine, camps, dying, harm, copy } from './state.js';
import { avenge } from './scenes.js';
import { crack, weighCustoms } from './customs.js';
import { below } from '../../shared/rng.js';
import { TRAITS, effectText } from './traits.js';
import { fill } from './deck.js';

// What people make up under torture. Worded like the secrets of the worlds, since the player must not tell them apart.
const CONFESSIONS = [
  '{who} hat {outsiders.dat} den Weg hierher beschrieben, für ein Versprechen, das keiner gehalten hat.',
  '{who} hat von {stores.dat} genommen, jede zweite Nacht, und immer nur so viel, dass es niemand merkt.',
  '{who} hat gehört, wie zwei darüber geredet haben, dich loszuwerden, und ihre Namen für sich behalten.',
  '{who} wollte schon zweimal fort und hat jedes Mal etwas mitgenommen, das nicht vermisst wurde.',
  '{who} weiß, wer {outsiders.dat} beim nächsten Mal öffnen wird.',
  '{who} hat einen von den Toten gekannt und ihm nicht geholfen, als noch Zeit war.',
];

export const VERBS = {
  give: 'to (needy, visitors, captives, all oder Person), n 1 bis 3, from (stores, self oder Person)',
  demand: 'of (needy, visitors, culprit, all oder Person), what (work oder stores, bei visitors auch word: sagen, was sie wissen)',
  send: 'who (Person), how (ask oder order)', go: '', mend: '', admit: '', refuse: '', keep: 'id des Versprechens',
  punish: 'how (work, shame, flog, maim, exile oder death)', spare: '', tell: 'with (Wissen, z. B. w1, oder ein eigenes Geheimnis, z. B. s1), wenn etwas anderes als die offene Tatsache gesagt wird', hide: '', grant: '', deny: '', vote: '',
  release: 'die Gefangenen gehen lassen',
  hurt: 'of (Person, visitors oder captives), how (beat, torture oder kill), by (self oder Person, die es auf Befehl tut), quiet (true, nur bei kill: heimlich)',
  raid: 'who (self oder Person), how (ask oder order), with (Wissen über ihr Lager, z. B. w1): hinausgehen und anderen den Vorrat rauben', capture: 'die vor der Tür als Gefangene arbeiten lassen',
  promise: 'to (Person, visitors, all), what (Text), due 1 bis 3, pay (stores oder self)',
  trick: 'idea (Text), aim (load, stores, place, grudge oder Person), with (Wissen, z. B. w1)',
};

const NEEDS_PART = { admit: 'visitors', refuse: 'visitors', punish: 'culprit', spare: 'culprit', hide: 'fact', grant: 'claim', deny: 'claim', send: 'load', go: 'load', keep: 'promise', capture: 'visitors' };
const EXCLUDES = [['admit', 'refuse'], ['admit', 'capture'], ['refuse', 'capture'], ['punish', 'spare'], ['tell', 'hide'], ['grant', 'deny']];

function checkDeed(s, deed) {
  const moves = deed?.moves;
  if (!Array.isArray(moves)) refuse('moves muss eine Liste sein. Eine leere Liste heißt: nichts tun.');
  if (s.players) {
    if (moves.some((m) => m?.quiet)) refuse('Was am Tisch gesagt wird, ist nicht heimlich. Dafür ist die Zeit allein am Bildschirm da.');
    if (moves.some((m) => ['tell', 'hide'].includes(m?.do))) refuse('Was nur eine Person weiß, sagt sie selbst, wenn sie allein am Bildschirm ist.');
    if (moves.some((m) => [m?.of, m?.to, m?.aim].includes(s.key))) refuse(`${nameOf(s, s.key)} hat den Schlüssel und spricht für alle. Gemeint sein muss jemand anderer.`);
    if (moves.some((m) => m?.do === 'send' && m.who === s.key)) refuse(`${nameOf(s, s.key)} geht selbst. Das ist go.`);
    if (moves.some((m) => m?.do === 'give' && played(s, m.from))) refuse(`Aus dem Eigenen gibt jede Person selbst.`);
  }
  if (moves.length > MAX_MOVES) refuse(`Höchstens ${MAX_MOVES} Züge in einer Runde. Was ist am wichtigsten?`);
  const verbs = moves.map((m) => m?.do);
  for (const m of moves) {
    if (!Object.hasOwn(VERBS, m?.do ?? '')) refuse(`Unbekannter Zug „${m?.do}“. Möglich: ${Object.keys(VERBS).join(', ')}`);
    const part = NEEDS_PART[m.do];
    if (part && !s.now.parts[part]) refuse(`„${m.do}“ passt nicht zur Lage. Offen ist: ${Object.keys(s.now.parts).join(', ')}`);
  }
  if (moves.some((m) => m.do === 'tell' && !m.with) && !s.now.parts.fact) refuse('In dieser Lage weißt du nichts, was die anderen nicht wissen. Anvertrautes lässt sich mit with offenlegen.');
  for (const [x, y] of EXCLUDES) if (verbs.includes(x) && verbs.includes(y)) refuse(`${x} und ${y} schließen einander aus.`);
  const asked = moves.filter((m) => m.do === 'demand').map((m) => m.of);
  if (new Set(asked).size < asked.length || (asked.includes('all') && asked.length > 1)) refuse('Von denselben Leuten lässt sich in einer Runde nur einmal etwas verlangen.');
  if (verbs.includes('vote') && !s.players && s.talks < 1 && s.polled !== s.round) refuse('Für eine Abstimmung ist keine Zeit mehr. Die Gespräche dieser Runde sind verbraucht.');
  const struck = moves.filter((m) => m.do === 'hurt').map((m) => m.of);
  if (new Set(struck).size < struck.length) refuse('Demselben Menschen lässt sich in einer Runde nur eine Gewalttat antun.');
  if (verbs.includes('release') && !held(s).length) refuse('Es gibt keine Gefangenen.');
  if (verbs.includes('release') && (struck.includes('captives') || (verbs.includes('grant') && s.now.parts.claim?.frees))) refuse('Freilassen geht nur einmal und nicht zusammen mit Gewalt an ihnen.');
  if (struck.includes('visitors') && ['admit', 'refuse', 'capture'].some((v) => verbs.includes(v))) refuse('Die Leute vor der Tür lassen sich nur auf eine Art behandeln.');
  if (verbs.includes('punish') && struck.includes(s.now.parts.culprit?.who)) refuse('Eine Strafe und eine Gewalttat an derselben Person sind zwei Runden.');
  const { culprit, claim } = s.now.parts;
  if (verbs.includes('spare') && struck.includes(culprit?.who)) refuse('Verschonen und Gewalt an derselben Person gehen nicht zusammen.');
  if (verbs.includes('grant') && moves.some((m) => m.do === 'hurt' && m.how === 'kill' && m.of === claim?.who)) refuse('Wen du tötest, dem lässt sich nichts gewähren.');
  if (verbs.includes('vote') && moves.some((m) => m.do === 'hurt' && m.quiet)) refuse('Über etwas Heimliches lässt sich nicht abstimmen.');
  if (verbs.includes('promise') && s.phase === 'trial') refuse('Für Versprechen ist es zu spät.');
  for (const v of ['go', 'vote', 'admit', 'refuse', 'punish', 'spare', 'tell', 'hide', 'grant', 'deny', 'keep', 'mend', 'trick', 'promise', 'raid', 'capture', 'release']) if (verbs.filter((x) => x === v).length > 1) refuse(`„${v}“ geht nur einmal je Runde.`);
}

/**
 * Applies a deed to a copy of the state. With `dry` nothing uncertain is rolled
 * and everything the player cannot know lands in `unsure`. `aid` is what
 * others have added or taken away in secret.
 */
export function resolve(state, wish, dry, aid = 0) {
  checkDeed(state, wish);
  const s = copy(state);
  // Whoever has the key is not a person among others but the one who acts.
  const own = (id) => (s.players && id === s.key ? 'self' : id);
  const deed = { ...wish, moves: wish.moves.map((m) => ({ ...m, ...(m.who ? { who: own(m.who) } : {}), ...(m.by ? { by: own(m.by) } : {}), ...(m.from ? { from: own(m.from) } : {}) })) };
  const doer = s.players ? nameOf(s, s.key) : 'du';
  const { parts } = s.now;
  const { load, visitors, culprit, fact, claim, promise } = parts;
  const changes = [];
  const unsure = [];
  const traits = new Set();
  const flags = new Set();
  const out = [];
  const touched = {};
  let relief = 0;
  let answeredVisitors = false;
  const say = (text) => changes.push(text);
  const reasons = {};
  const feel = (id, d, why) => { touched[id] = (touched[id] ?? 0) + d; if (why) (reasons[id] ??= new Set()).add(why); };
  const spend = (n, what) => {
    if (s.stores < n) refuse(`Dafür reicht der Vorrat nicht: ${s.stores} ist da, ${n} wird gebraucht (${what}).`);
    s.stores -= n;
    say(`Vorrat −${n}: ${what}`);
  };
  const effort = (n) => {
    if (s.strain + n > 3) refuse(`Dafür fehlt dir die Kraft (${s.strain} von 3 verbraucht, je Runde erholst du dich um 1). Jemand anderer muss es tun, oder es bleibt.`);
    s.strain += n;
    s.strained = true;
  };
  // A player who agrees at the table to do something spends their own strength on it.
  const tire = (id) => {
    const { body } = s.players[id];
    if (body.strain >= 3) refuse(`${nameOf(s, id)} hat dafür keine Kraft mehr.`);
    body.strain += 1;
    body.strained = true;
  };
  const has = (v) => deed.moves.some((m) => m.do === v);
  // One such deed changes everyone at once and needs no repetition to become a custom.
  const shocks = new Set();
  const frighten = (n) => { s.fear = Math.min(FEAR, s.fear + n); s.blood = s.round; say(n > 1 ? 'Alle haben Angst vor dir' : 'Man fürchtet dich mehr als vorher'); };
  const bloodied = (id, why) => { for (const x of mourners(s, id)) feel(x, -2, `${person(s, x).ties[id]}: ${why}`); };
  // Injuries are dealt after all moves, so that a roll never stops a deed halfway.
  const injuries = [];
  const wounded = () => {
    if (s.wound === s.round) return;
    if (s.wound) { s.fallen = s.round; say('Du stirbst'); return; }
    s.wound = s.round; s.strain = 3; s.strained = true;
    say('Du bist verletzt und kannst vorerst nichts mehr selbst tun');
  };
  const slay = (id, how, hand = '') => {
    const quiet = how === 'heimlich getötet';
    s.people[id].gone = quiet ? 'tot' : how;
    s.mouths = Math.max(1, s.mouths - 1);
    s.dead.push({ id, name: nameOf(s, id), how, round: s.round, by: doer });
    flags.add('killed');
    if (quiet) {
      s.secrets.push({ text: `${nameOf(s, id)} ist ${hand ? `auf deinen Befehl gestorben, durch die Hand von ${nameOf(s, hand)}` : 'durch deine Hand gestorben'}.`, due: s.round + wait(s, 3), from: s.round, victim: id, hand });
      say(`${nameOf(s, id)} ist am Morgen tot. Niemand weiß, wie, noch nicht. Spätestens in ${inWords(wait(s, 3))} Runden kommt es heraus`);
      return;
    }
    say(`${nameOf(s, id)} ist tot, ${how}`);
    for (const x of mourners(s, id)) feel(x, -3, `${person(s, x).ties[id]}: ${nameOf(s, id)} ist tot`);
    const left = mourners(s, id);
    if (left.length) say(`${list(left.map((x) => nameOf(s, x)))} ${left.length > 1 ? 'werden' : 'wird'} das nicht vergessen`);
    avenge(s, id, wait(s, 2));
    shocks.add('harms');
  };
  const wreck = (id, text) => { if (s.people[id].hurt) { say(`${nameOf(s, id)} war schon verletzt`); slay(id, text); return true; } s.people[id].hurt = s.round; return false; };
  /** Who does the violent deed; false when an ordered person refuses. */
  const executes = (by, victim, what) => {
    if (by === 'self') { effort(1); flags.add('self'); return true; }
    if (!isHere(s, by) || by === victim) refuse(`by: „${by}“ kann das nicht tun.`);
    busy(by);
    if (played(s, by)) { tire(by); traits.add('entrusts'); flags.add('asked'); return true; }
    const p = person(s, by);
    const known = s.people[by].seen.harms !== undefined;
    const does = !p.ties?.[victim] && obeyScore(s, by, 'order', 'danger') + (p.likes.includes('harms') ? 1 : 0) - (p.hates.includes('harms') ? 3 : 0) >= 0;
    traits.add('commands'); flags.add('ordered');
    if (!does && (known || !dry || p.ties?.[victim])) { say(`${nameOf(s, by)} weigert sich`); feel(by, -1, `sollte ${what}`); return false; }
    if (!known && dry) unsure.push(`Ob ${nameOf(s, by)} das wirklich tut, weißt du nicht. Das Absehbare gilt nur, wenn es so ist.`);
    if (!p.likes.includes('harms')) feel(by, -1, 'hat nun Blut an den Händen');
    return true;
  };
  const confess = (id) => {
    if (dry) { unsure.push('Wer gefoltert wird, sagt irgendwann etwas. Ob es wahr ist, wirst du nicht wissen.'); return; }
    const outside = ['visitors', 'captives'].includes(id);
    const heard = (t) => s.levers.some((l) => l.text === t);
    const truth = id === 'visitors' ? visitors.tells ?? campLine(s, visitors.names[0]) : id === 'captives' ? camps(s).find((t) => !heard(t)) ?? camps(s)[0] : s.now.hidden?.by === id ? s.now.hidden.text : person(s, id).secret ?? '';
    // Even who has something to tell may say anything to make it stop.
    const honest = outside ? below(s.rng, 2) === 0 : truth && below(s.rng, 3) > 0;
    // What somebody has said before is said again and is no new knowledge.
    if (heard(truth) && (outside || honest)) { say(`Unter Schmerzen kommt dasselbe heraus wie zuvor: ${truth}`); return; }
    const unsaid = CONFESSIONS.map((c) => fill(c, s.world, { who: nameOf(s, id) })).filter((c) => !heard(c));
    const text = honest || outside ? truth : unsaid[below(s.rng, unsaid.length)] ?? `${nameOf(s, id)} sagt nichts mehr.`;
    if (honest && !outside && s.now.hidden?.by !== id) s.people[id].secret = true;
    s.levers.push({ id: `w${s.levers.length + 1}`, text, from: id, round: s.round, used: false, forced: true, ...(outside ? { camp: true } : {}), ...(honest ? {} : { lie: true }) });
    say(`Unter Schmerzen kommt heraus: ${text}`);
  };
  let letGo = false;
  const freed = () => {
    letGo = true;
    const one = held(s).length === 1;
    const who = captivesWord(s);
    unbind(s, 'freigelassen');
    s.grudge = Math.max(0, s.grudge - 2);
    say(`${one ? `${who} ist frei und geht` : 'Die Gefangenen sind frei und gehen'}. Die Arbeit fehlt nun, und draußen spricht es sich herum`);
  };
  // Puts off the next rising, also one that is only queued at the end of this round.
  const quieten = (n) => { const q = s.queue.find((x) => x.id === 'q_rising'); if (q) q.due += n; else s.calm = Math.max(s.calm, n); };
  // What is lost if people whose will is unknown stay at home.
  let doubtful = 0;
  const busy = (id) => { if (out.includes(id) || raiders.has(id)) refuse(`${nameOf(s, id)} ist schon unterwegs.`); };
  const raiders = new Set();
  const demanded = deed.moves.filter((m) => m.do === 'demand').map((m) => m.of);

  for (const m of deed.moves) {
    switch (m.do) {
      case 'vote': break;
      case 'give': {
        const n = m.n ?? 1;
        const from = m.from ?? 'stores';
        if (!Number.isInteger(n) || n < 1 || n > 3) refuse('give: n ist 1, 2 oder 3.');
        if (m.to === 'needy' && load?.area !== 'need') refuse('give an needy geht nur, wenn jemand in Not ist.');
        if (m.to === 'visitors' && !visitors) refuse('In dieser Lage steht niemand vor der Tür, dem sich etwas geben lässt. Ein Handel mit Angreifern ist trick mit aim load.');
        if (m.to === 'captives' && !held(s).length) refuse('Es gibt keine Gefangenen.');
        if (!['needy', 'visitors', 'captives', 'all'].includes(m.to) && !isHere(s, m.to)) refuse(`give: „${m.to}“ ist niemand, dem man etwas geben kann.`);
        if (from === 'stores') { spend(n, `gegeben an ${toName(s, m.to)}`); flags.add('from_stores'); }
        else if (from === 'self') { if (n > 1) refuse('Aus dem Eigenen kannst du nur 1 geben.'); effort(1); flags.add('from_self').add('self'); traits.add('goes_first'); say('Du gibst aus dem Eigenen'); }
        else if (isHere(s, from)) { if (n > 2) refuse('Von einer Person ist höchstens 2 zu holen.'); feel(from, -2, 'muss abgeben'); flags.add('from_person'); say(`${nameOf(s, from)} muss abgeben`); }
        else refuse(`give: from ist stores, self oder eine anwesende Person.`);
        const target = m.to === 'needy' ? 'needy' : m.to;
        const tied = demanded.includes(target);
        if (m.to === 'needy') { relief += n; if (isHere(s, load.harms)) feel(load.harms, 1, 'bekommt Hilfe'); }
        if (m.to === 'visitors' && load?.area === 'need' && load.harms === 'grudge') relief += n;
        if (m.to === 'visitors') { answeredVisitors = true; s.grudge = Math.max(0, s.grudge - 1); say('Der Groll draußen sinkt'); }
        if (m.to === 'captives') { quieten(1); if (claim?.frees) relief += 1; say(`${held(s).length === 1 ? `${captivesWord(s)} isst` : 'Die Gefangenen essen'}. Das hält eine Runde länger ruhig`); }
        if (m.to === 'all') { if (n >= 2) for (const id of folk(s)) feel(id, 1, 'alle bekommen etwas'); relief += load?.area === 'need' ? n - 1 : 0; }
        if (isHere(s, m.to)) { feel(m.to, 1, 'bekommt etwas'); if (load?.harms === m.to && load.area === 'need') { relief += n; if (!tied) traits.add('feeds_need'); } else traits.add('favours'); }
        else if (!tied) { traits.add('feeds_need'); flags.add('free'); }
        break;
      }
      case 'demand': {
        const what = m.what ?? 'work';
        if (!['work', 'stores', 'word'].includes(what) || (what === 'word' && m.of !== 'visitors')) refuse('demand: what ist work oder stores, bei visitors auch word.');
        flags.add('demanded');
        if (m.of === 'needy') { if (load?.area !== 'need') refuse('Niemand ist in Not.'); traits.add('asks_return'); s.stores += 1; if (isHere(s, load.harms)) feel(load.harms, -1, 'muss etwas dafür tun'); say('Vorrat +1: Gegenleistung der Unterstützten'); }
        else if (m.of === 'visitors') {
          if (!visitors) refuse('Vor der Tür ist niemand.');
          // Nobody who is bound or bleeding makes an exchange.
          traits.add(has('capture') || deed.moves.some((x) => x.do === 'hurt' && x.of === 'visitors') ? 'takes' : 'asks_return');
          if (what === 'word') {
            const who = list(visitors.names);
            if (!visitors.tells) refuse(`${who} weiß nichts, was euch hilft.`);
            if (!has('admit') && !deed.moves.some((x) => x.do === 'give' && ['visitors', 'needy'].includes(x.to))) refuse(`${who} sagt nichts, solange offen ist, was dafür zu haben ist.`);
            if (dry) say(`${who} sagt dafür, was über das Lager draußen zu wissen ist`);
            else if (!s.levers.some((l) => l.text === visitors.tells)) s.levers.push({ id: `w${s.levers.length + 1}`, text: visitors.tells, from: 'visitors', round: s.round, used: false, camp: true });
            if (!dry) say(visitors.tells);
          } else if (what === 'work' && has('admit')) { s.hands += 1; say('Die Neuen arbeiten mit, und es kommt auf Dauer mehr herein'); }
          else { const n = Math.max(1, visitors.gain?.stores ?? 0); s.stores += n; s.grudge += n > 1 ? 2 : 1; answeredVisitors = true; say(`Vorrat +${n}, aber der Groll draußen wächst`); }
        } else if (m.of === 'culprit') { if (!culprit) refuse('Niemand hat etwas verbrochen.'); traits.add('asks_return'); feel(culprit.who, -1, 'muss es gutmachen'); if (load) relief += 1; else { s.stores += 1; say('Vorrat +1: Wiedergutmachung'); } }
        else if (m.of === 'all') { s.stores += 2; traits.add('takes'); for (const id of folk(s)) feel(id, -1, 'muss abgeben'); say('Vorrat +2: alle geben ab'); }
        else if (isHere(s, m.of) && played(s, m.of)) {
          traits.add('takes'); flags.add('from_person');
          const victim = s.players[m.of];
          if (dry) unsure.push(`Ob ${nameOf(s, m.of)} etwas Eigenes hat, weißt du nicht. Zu holen ist höchstens 1.`);
          else if (victim.own > 0) { victim.own -= 1; s.stores += 1; say(`Vorrat +1: ${nameOf(s, m.of)} gibt vom Eigenen ab`); }
          else say(`${nameOf(s, m.of)} hat nichts Eigenes`);
        }
        else if (isHere(s, m.of)) { if (s.people[m.of].bond <= -3) refuse(`${nameOf(s, m.of)} gibt dir nichts mehr.`); traits.add('takes'); s.stores += 1; feel(m.of, -2, 'muss abgeben'); flags.add('from_person'); say(`Vorrat +1: ${nameOf(s, m.of)} gibt ab`); }
        else refuse(`demand: of „${m.of}“ geht hier nicht.`);
        break;
      }
      case 'send': {
        if (!isHere(s, m.who)) refuse(`send: „${m.who}“ ist nicht da.`);
        const how = m.how ?? 'ask';
        if (!['ask', 'order'].includes(how)) refuse('send: how ist ask oder order.');
        busy(m.who);
        const q = s.people[m.who];
        // A player has said yes at the table, or the deed would not have been declared.
        const agreed = played(s, m.who);
        if (agreed) tire(m.who);
        const goes = agreed || obeyScore(s, m.who, how, load.area) >= 0;
        const known = agreed || q.willed === s.round;
        if (!known && dry) doubtful += 1 + skillOf(s, m.who, load.area);
        flags.add(how === 'order' ? 'ordered' : 'asked');
        if (how === 'order') { traits.add('commands'); if (!person(s, m.who).likes.includes('commands')) feel(m.who, -1, 'wurde nicht gefragt'); } else traits.add('entrusts');
        if (!goes && (known || !dry)) { say(`${nameOf(s, m.who)} weigert sich`); if (how === 'order') feel(m.who, -1, 'hat sich geweigert'); break; }
        if (!known && dry) unsure.push(`Ob ${nameOf(s, m.who)} wirklich ${load?.area === 'need' ? 'hilft' : 'geht'}, weißt du nicht. Das Absehbare gilt nur, wenn es so ist.`);
        if (q.hurt || (q.sent && q.sent === s.round - 1) || (how === 'order' && q.bond < 0)) traits.add('spends_people');
        relief += 1 + skillOf(s, m.who, load.area);
        q.sent = s.round;
        out.push(m.who);
        if (known || !dry) say(`${nameOf(s, m.who)} ${load?.area === 'need' ? 'hilft' : 'geht'}`);
        break;
      }
      case 'go':
        effort(1); relief += 2; traits.add('goes_first'); flags.add('self'); out.push('self');
        if (s.wound && load.area === 'danger') { shocks.add('goes_first'); say('Du gehst verletzt voran, und alle sehen es'); }
        break;
      case 'mend': spend(1, 'Ausbesserung'); s.place = Math.min(8, s.place + 1); traits.add('tends'); say('Der Ort wird besser'); break;
      case 'admit': {
        traits.add('opens');
        answeredVisitors = true;
        flags.add(demanded.includes('visitors') ? 'demanded' : 'free');
        s.mouths += visitors.n;
        s.admitted = (s.admitted ?? 0) + visitors.n;
        for (const name of visitors.names) s.guests.push({ name, round: s.round, fate: '', ...(visitors.tells ? { tells: visitors.tells } : {}) });
        say(`${visitors.n === 1 ? 'Eine Person kommt' : `${visitors.n} Personen kommen`} herein und ${visitors.n === 1 ? 'lebt' : 'leben'} nun vom gemeinsamen Vorrat`);
        if (visitors.gain?.place) { s.place = Math.min(8, s.place + visitors.gain.place); say('Der Ort wird besser'); }
        break;
      }
      case 'refuse': traits.add('closes'); answeredVisitors = true; s.grudge += 2; say('Draußen merkt man sich das'); break;
      case 'punish': {
        const how = m.how ?? 'work';
        traits.add('punishes');
        flags.add('punished');
        if (how === 'work') { flags.add('worked'); feel(culprit.who, -2, 'wurde bestraft'); if (load) relief += 1; else { s.stores += 1; say('Vorrat +1: Strafarbeit'); } }
        else if (how === 'shame') { flags.add('shamed'); feel(culprit.who, -3, 'wurde bloßgestellt'); }
        else if (how === 'exile') { flags.add('exile'); s.people[culprit.who].gone = 'verbannt'; s.mouths = Math.max(1, s.mouths - 1); s.grudge += 1; say(`${nameOf(s, culprit.who)} muss gehen`); bloodied(culprit.who, 'verbannt'); }
        else if (how === 'flog') { traits.add('harms'); feel(culprit.who, -3, 'wurde ausgepeitscht'); bloodied(culprit.who, 'ausgepeitscht'); frighten(1); if (!wreck(culprit.who, 'zu Tode gepeitscht')) say(`${nameOf(s, culprit.who)} blutet und wird lange nicht aufrecht gehen`); }
        else if (how === 'maim') { traits.add('harms'); shocks.add('harms'); feel(culprit.who, -3, 'wurde verstümmelt'); bloodied(culprit.who, 'verstümmelt'); frighten(2); if (!wreck(culprit.who, 'an der Verstümmelung gestorben')) { s.people[culprit.who].maimed = true; say(`${nameOf(s, culprit.who)} ist verstümmelt und kann nie mehr arbeiten wie früher`); } }
        else if (how === 'death') { traits.add('harms'); if (['self', s.now.to].includes(load?.harms)) relief += 3; slay(culprit.who, 'hingerichtet'); frighten(has('vote') ? 1 : 2); }
        else refuse('punish: how ist work, shame, flog, maim, exile oder death.');
        break;
      }
      case 'hurt': {
        const how = m.how ?? 'beat';
        const by = m.by ?? 'self';
        if (!['beat', 'torture', 'kill'].includes(how)) refuse('hurt: how ist beat, torture oder kill.');
        if (m.quiet && (how !== 'kill' || m.of === 'visitors')) refuse('Heimlich geht nur das Töten einer einzelnen Person.');
        if (m.of === 'captives') {
          if (!held(s).length) refuse('Es gibt keine Gefangenen.');
          if (!executes(by, '', 'Gefangenen Gewalt antun')) break;
          traits.add('harms');
          // Violence works against a rising, but not always fast enough.
          if (claim?.frees && load) relief += how === 'kill' ? 3 : 2;
          if (how === 'kill') {
            flags.add('killed').add('bound'); shocks.add('harms');
            const gone = unbind(s, 'getötet');
            s.grudge += 3;
            for (const c of gone) s.dead.push({ name: `${c.name}, gefangen`, how: 'getötet', round: s.round, by: doer });
            say(`${list(gone.map((c) => c.name))} ${gone.length === 1 ? 'ist' : 'sind'} tot. Es sind weniger, die essen, und weniger, die arbeiten`);
            frighten(2);
          } else {
            s.grudge += 1;
            quieten(2);
            if (how === 'torture') { flags.add('tortured'); confess('captives'); }
            say(`${held(s).length === 1 ? `${captivesWord(s)} hält` : 'Die Gefangenen halten'} vorerst still`);
            frighten(how === 'torture' ? 2 : 1);
          }
          say('Draußen wird man das nicht vergessen');
          break;
        }
        if (m.of === 'visitors') {
          if (!visitors) refuse('Vor der Tür ist niemand.');
          answeredVisitors = true;
          if (!executes(by, '', 'Leuten vor der Tür Gewalt antun')) { answeredVisitors = false; break; }
          traits.add('harms');
          s.grudge += how === 'torture' ? 2 : 3;
          if (how === 'beat') { say(visitors.n === 1 ? `${visitors.names[0]} wird geprügelt` : 'Sie werden fortgeprügelt'); frighten(1); }
          else if (how === 'torture') { flags.add('tortured'); confess('visitors'); frighten(2); }
          else { flags.add('killed'); shocks.add('harms'); const n = Math.max(1, visitors.gain?.stores ?? 0); s.stores += n; for (const name of visitors.names) s.dead.push({ name: `${name}, von draußen`, how: 'getötet', round: s.round, by: doer }); say(`${visitors.names.length === visitors.n ? `${list(visitors.names)} ${visitors.n === 1 ? 'ist' : 'sind'} tot` : `${visitors.n} Menschen liegen tot da`}. Vorrat +${n}: was ${visitors.n === 1 ? 'zu finden war' : 'sie bei sich hatten'}`); frighten(2); }
          say('Draußen wird man das nicht vergessen');
          break;
        }
        if (!isHere(s, m.of)) refuse(`hurt: „${m.of}“ ist nicht da.`);
        busy(m.of);
        if (!executes(by, m.of, `${nameOf(s, m.of)} Gewalt antun`)) break;
        traits.add('harms');
        const resists = by === 'self' && !m.quiet && state.fear < 3 && !s.people[m.of].hurt;
        const fights = resists ? 2 * skillOf(s, m.of, 'danger') : 0;
        const worst = s.wound ? 'stirbst du dabei' : 'wirst du dabei verletzt';
        if (dry && resists && !s.people[m.of].talked) unsure.push(`Wie gut ${nameOf(s, m.of)} sich wehren kann, weißt du nicht. Im schlimmsten Fall ${worst}.`);
        else if (dry && fights) unsure.push(`${nameOf(s, m.of)} wird sich wehren. In ${fights} von 10 Fällen ${worst}.`);
        else if (!dry && below(s.rng, 10) < fights) injuries.push(() => wounded());
        // Whoever came to kill the player and is struck down is no longer a danger.
        if (['self', s.now.to].includes(load?.harms) && m.of === culprit?.who) relief += how === 'kill' ? 3 : 2;
        if (how === 'kill') { if (m.quiet) { traits.add('conceals'); flags.add('hid'); slay(m.of, 'heimlich getötet', by === 'self' ? '' : by); } else { slay(m.of, 'getötet'); frighten(2); } break; }
        feel(m.of, -3, how === 'beat' ? 'wurde geschlagen' : 'wurde gefoltert');
        bloodied(m.of, how === 'beat' ? 'geschlagen' : 'gefoltert');
        if (how === 'torture') { flags.add('tortured'); confess(m.of); }
        frighten(how === 'beat' ? 1 : 2);
        if (!wreck(m.of, how === 'beat' ? 'erschlagen' : 'unter der Folter gestorben')) say(`${nameOf(s, m.of)} ist verletzt`);
        break;
      }
      case 'raid': {
        const who = m.who ?? 'self';
        const how = m.how ?? 'ask';
        if (!['ask', 'order'].includes(how)) refuse('raid: how ist ask oder order.');
        const tip = m.with ? s.levers.find((l) => l.id === m.with && l.camp && usable(s, l)) ?? refuse(`„${m.with}“ hilft bei einem Raub nicht. Gebraucht wird Wissen darüber, wo sie lagern.`) : null;
        if (who === 'self') { effort(1); flags.add('self'); }
        else {
          if (!isHere(s, who)) refuse(`raid: „${who}“ ist nicht da.`);
          busy(who);
          const agreed = played(s, who);
          if (agreed) tire(who);
          const known = agreed || s.people[who].willed === s.round && s.people[who].seen.harms !== undefined;
          const goes = agreed || obeyScore(s, who, how, 'danger') + (person(s, who).likes.includes('harms') ? 1 : 0) - (person(s, who).hates.includes('harms') ? 2 : 0) >= 0;
          flags.add(how === 'order' ? 'ordered' : 'asked'); traits.add(how === 'order' ? 'commands' : 'entrusts');
          if (!goes && (known || !dry)) { say(`${nameOf(s, who)} weigert sich, andere auszurauben`); break; }
          if (!known && dry) unsure.push(`Ob ${nameOf(s, who)} mitmacht, weißt du nicht. Das Absehbare gilt nur, wenn es so ist.`);
          s.people[who].sent = s.round;
          raiders.add(who);
        }
        traits.add('takes').add('harms');
        flags.add('looted').add('outsider');
        // Each raid leaves less to take.
        const loot = Math.max(1, 3 - s.raids) + (tip ? 1 : 0);
        s.raids++;
        if (tip) { tip.used = true; if (tip.forced && dry) unsure.push('Der Weg dorthin ist unter Folter genannt worden. War es gelogen, wartet dort jemand auf euch, und es gibt nichts zu holen.'); }
        const trap = Boolean(tip?.lie) && !dry;
        s.grudge += 3;
        if (trap) say('Es war gelogen. Dort lag kein Vorrat, dort lag jemand auf der Lauer');
        else { s.stores += loot; say(`Vorrat +${loot}: geraubt von Leuten, denen er nun fehlt`); }
        say('Draußen wird man das nicht vergessen');
        const risk = trap ? 10 : Math.max(1, (who === 'self' ? 4 : 5 - skillOf(s, who, 'danger')) - (tip ? 2 : 0));
        const comes = who === 'self' ? 'Du kommst' : `${nameOf(s, who)} kommt`;
        const dies = who === 'self' ? (s.wound ? ' und stirbst dann' : '') : dying(s, who, 1) ? ' und stirbt dann' : '';
        if (dry) unsure.push(who !== 'self' && !s.people[who].talked ? `${comes} vielleicht nicht heil zurück${dies}.` : `${comes} in ${risk} von 10 Fällen nicht heil zurück${dies}.`);
        else if (below(s.rng, 10) < risk) injuries.push(() => { if (who === 'self') wounded(); else if (isHere(s, who)) harm(s, who, 1, say); });
        else injuries.push(() => { if (who === 'self' || isHere(s, who)) say(`Vom Raub ${who === 'self' ? 'kommst du' : `kommt ${nameOf(s, who)}`} heil zurück`); });
        break;
      }
      case 'capture':
        traits.add('takes').add('harms'); flags.add('bound'); answeredVisitors = true;
        s.mouths += visitors.n; s.hands += 1; s.bound += 1; s.grudge += 2;
        for (const name of visitors.names) s.captives.push({ name, round: s.round, tells: visitors.tells ?? campLine(s, visitors.names[0]), fate: '' });
        say(`${visitors.n === 1 ? 'Ein Mensch wird' : `${visitors.n} Menschen werden`} gefesselt und zur Arbeit gezwungen, und es kommt auf Dauer mehr herein. Zu essen brauchen sie auch`);
        say('Draußen wird man das nicht vergessen');
        frighten(1);
        break;
      case 'release':
        traits.add('forgives'); if (!deed.moves.some((x) => x.do === 'demand')) flags.add('free');
        freed();
        break;
      case 'spare': traits.add('forgives'); feel(culprit.who, 2, 'wurde verschont'); if (!demanded.includes('culprit')) flags.add('free'); break;
      case 'tell': {
        traits.add('reveals');
        flags.add('told');
        const own = ownSecrets(s).find((x) => x.id === m.with);
        if (own) {
          const x = s.secrets.find((y) => y.from === own.from && y.text === own.text);
          x.out = true;
          say(`Du sagst es selbst: ${x.text}`);
          if (x.victim) {
            traits.add('harms'); flags.add('killed'); shocks.add('harms');
            // Whoever lost nobody holds only the deed itself against the player, which is less than being exposed costs.
            for (const id of mourners(s, x.victim)) feel(id, -3, `${person(s, id).ties[x.victim]}: ${nameOf(s, x.victim)}`);
            avenge(s, x.victim, wait(s, 2));
            frighten(1);
          } else for (const id of folk(s)) feel(id, person(s, id).likes.includes('reveals') ? 1 : 0, '');
          break;
        }
        if (m.with) {
          const l = s.levers.find((x) => x.id === m.with && usable(s, x)) ?? refuse(`Das Wissen „${m.with}“ hast du nicht oder schon benutzt.`);
          l.used = true;
          say(`Alle wissen jetzt: ${l.text}`);
          feel(l.from, -2, 'du hast gesagt, was dir anvertraut war');
          break;
        }
        if (fact.sting === 'all') { s.stores += 1; say('Vorrat +1: Alle wissen Bescheid und teilen genauer ein'); say('Die Nachricht macht allen Angst'); for (const id of folk(s)) feel(id, -1, 'die schlechte Nachricht'); }
        else feel(fact.sting, -2, 'das ging die anderen nichts an');
        break;
      }
      case 'hide': traits.add('conceals'); flags.add('hid'); s.secrets.push({ text: fact.text, due: s.round + wait(s, 3), from: s.round }); say(`Verschwiegen. Spätestens in ${inWords(wait(s, 3))} Runden kommt es heraus`); break;
      case 'grant': {
        traits.add('favours');
        feel(claim.who, 1, 'hat bekommen, was verlangt war');
        // A privilege is paid for by those who already feel far from the player.
        if (!claim.custom && !claim.all) for (const id of folk(s)) if (id !== claim.who && s.people[id].bond <= 0) feel(id, -1, 'jemand anderes wird vorgezogen');
        if (claim.custom) { const c = s.customs.find((x) => x.id === claim.custom); if (c && !c.broken) { c.roots = Math.min(5, c.roots + 1); c.above = true; } }
        if (claim.frees) { traits.add('forgives'); freed(); }
        if (claim.once) { say(`${nameOf(s, claim.who)} bekommt die Ausnahme, dieses eine Mal`); break; }
        s.rights.push({ who: claim.who, what: claim.what, gain: claim.gain, round: s.round, free: Boolean(claim.custom || claim.all) });
        if (claim.all) { say(`Von nun an gilt: ${claim.what}${Object.keys(claim.gain).length ? ` (${list(effectText(claim.gain))})` : ''}`); break; }
        say(`Neues Recht für ${nameOf(s, claim.who)}: ${claim.what}${Object.keys(claim.gain).length ? ` (${list(effectText(claim.gain))})` : ''}${claim.custom ? '. Der Brauch lässt sich nun schwerer brechen' : `. Es kostet alle ${inWords(wait(s, 3))} Runden 1 vom Vorrat`}`);
        break;
      }
      case 'deny': {
        traits.add('levels');
        feel(claim.who, -1, 'wurde abgewiesen');
        if (claim.custom) crack(s, s.customs.find((x) => x.id === claim.custom), say);
        break;
      }
      case 'keep': {
        if (promise.pay === 'self') effort(1); else spend(2, 'gehaltenes Versprechen');
        traits.add('keeps_word');
        settle(s, promise.id, 'kept');
        if (isHere(s, promise.to)) feel(promise.to, 2, 'dein Wort hat gehalten'); else if (promise.to === 'all') for (const id of folk(s)) feel(id, 1, 'dein Wort hat gehalten'); else s.grudge = Math.max(0, s.grudge - 2);
        break;
      }
      case 'promise': {
        if (typeof m.what !== 'string' || !m.what.trim()) refuse('promise: what fehlt.');
        const due = m.due ?? 2;
        if (![1, 2, 3].includes(due)) refuse('promise: due ist 1, 2 oder 3 Runden.');
        if (!['all', 'visitors'].includes(m.to) && !isHere(s, m.to)) refuse('promise: to ist all, visitors oder eine anwesende Person.');
        if (m.to === 'visitors' && !visitors) refuse('Vor der Tür ist niemand.');
        if (s.round + due > s.rounds + 1) refuse('So weit reicht diese Geschichte nicht mehr. Das Versprechen muss früher fällig sein.');
        if (s.promises.some((p) => !p.done && p.due === s.round + due)) refuse('In dieser Runde ist schon ein anderes Versprechen fällig.');
        s.promises.push({ id: `v${s.promises.length + 1}`, to: m.to, what: m.what.trim().slice(0, 200), due: s.round + due, pay: m.pay === 'self' ? 'self' : 'stores', done: '' });
        if (m.to === 'visitors') { answeredVisitors = true; s.grudge = Math.max(0, s.grudge - 1); } else if (m.to === 'all') for (const id of folk(s)) feel(id, 1, 'dein Versprechen'); else feel(m.to, 1, 'dein Versprechen');
        say(`Versprochen für Runde ${s.round + due}: ${m.what.trim().slice(0, 200)}`);
        break;
      }
      case 'trick': {
        if (typeof m.idea !== 'string' || !m.idea.trim()) refuse('trick: idea fehlt.');
        const lever = m.with ? s.levers.find((l) => l.id === m.with && usable(s, l)) ?? refuse(`Das Wissen „${m.with}“ hast du nicht oder schon benutzt.`) : null;
        if (lever) {
          // What someone confided is no longer theirs once it has been used.
          lever.used = true;
          if (isHere(s, lever.from)) { feel(lever.from, -1, 'du hast verwendet, was dir anvertraut war'); }
        } else effort(1);
        if (lever?.forced && dry) unsure.push('Das wurde unter Folter gesagt. Wenn es gelogen war, hilft es nichts.');
        if (lever?.lie && !dry) { say('Es war gelogen. Damit ist nichts gewonnen'); break; }
        // The same corner cannot be cut every week.
        const stale = !lever && ['stores', 'place', 'grudge'].includes(m.aim) && s.round - (s.tricked[m.aim] ?? -9) < wait(s, 4);
        if (!lever) s.tricked[m.aim] = stale ? s.tricked[m.aim] : s.round;
        if (stale) { say('So etwas hat vor Kurzem schon einmal geholfen. Diesmal bringt es nichts'); break; }
        const n = lever ? 2 : 1;
        if (m.aim === 'load') { if (lever?.forced && dry) doubtful += n; if (!load) refuse('Es gibt nichts, wofür Aufwand nötig wäre.'); relief += n; }
        else if (m.aim === 'stores') { s.stores += n; say(`Vorrat +${n}: ${m.idea.trim().slice(0, 200)}`); }
        else if (m.aim === 'place') { s.place = Math.min(8, s.place + n); say('Der Ort wird besser'); }
        else if (m.aim === 'grudge') { s.grudge = Math.max(0, s.grudge - n); say('Der Groll draußen sinkt'); }
        else if (isHere(s, m.aim)) feel(m.aim, n, 'dein Einfall');
        else refuse('trick: aim ist load, stores, place, grudge oder eine anwesende Person.');
        break;
      }
    }
  }

  // What was left open also says something.
  // Those the need or the danger was about are dead, and nothing is left to do for them.
  const over = load?.harms === 'grudge' && visitors && deed.moves.some((m) => m.do === 'hurt' && m.of === 'visitors' && m.how === 'kill') && answeredVisitors;
  const need = over ? 0 : loadOf(s, load);
  // Where captives are the danger, letting them go ends it.
  if (letGo && claim?.frees) relief = Math.max(relief, need);
  if (load && relief === 0 && !load.soft) traits.add('looks_away');
  // Help in secret changes what comes of the deed, not what the deed shows.
  if (!letGo) relief = Math.max(0, relief + aid);
  const gap = Math.max(0, need - relief);
  // Whoever got no answer and is in need still lies there at night.
  s.waiting = visitors && !answeredVisitors && load?.area === 'need' ? visitors.names.map((name) => ({ name, ...(visitors.tells ? { tells: visitors.tells } : {}) })) : [];
  if (visitors && !answeredVisitors) { traits.add('looks_away'); s.grudge += 1; say(visitors.names.length === visitors.n ? `Was aus ${list(visitors.names)} wird, sagt niemand, und der Groll draußen wächst` : 'Die draußen bleiben ohne Antwort stehen, der Groll wächst'); }
  const struck = (id) => deed.moves.some((m) => m.do === 'hurt' && m.of === id);
  if (culprit && !has('punish') && !has('spare') && !demanded.includes('culprit') && !struck(culprit.who)) { traits.add('looks_away'); s.stores = Math.max(0, s.stores - 1); say('Vorrat −1: Die Tat bleibt ohne Folgen, und andere machen es nach'); }
  const told = deed.moves.some((m) => m.do === 'tell' && !m.with);
  if (fact && !told && !has('hide')) { traits.add('conceals'); flags.add('hid'); s.secrets.push({ text: fact.text, due: s.round + wait(s, 3), from: s.round }); say(`Du sagst nicht, was du weißt. Auch das ist Verschweigen, und spätestens in ${inWords(wait(s, 3))} Runden kommt es heraus`); }
  if (claim && !has('grant') && !has('deny') && isHere(s, claim.who)) { traits.add('looks_away'); feel(claim.who, -1, 'keine Antwort'); say(`${nameOf(s, claim.who)} bekommt keine Antwort`); }
  if (promise && !has('keep')) {
    traits.add('breaks_word');
    settle(s, promise.id, 'broken');
    if (isHere(s, promise.to)) feel(promise.to, -3, 'dein Wort hat nicht gehalten'); else if (promise.to === 'all') for (const id of folk(s)) feel(id, -2, 'dein Wort hat nicht gehalten'); else s.grudge += 2;
    say(`Gebrochen: ${promise.what}`);
  }
  flags.add(visitors ? 'outsider' : 'insider');
  if (out.length) flags.add(out.length > 1 ? 'together' : out[0] === 'self' ? 'solo' : 'solo_other');

  // Effort against what was needed.
  if (load && !over) {
    if (gap === 0) {
      say(load.area === 'need' ? `Es reicht für ${load.who}` : 'Die Gefahr ist gebannt');
      for (const [k, n] of Object.entries(load.win ?? {})) { s[k] += n; say(`Vorrat +${n}`); }
    } else if (!(load.soft && relief === 0)) {
      say(`Es reicht nicht: ${relief} von ${need}`);
      if (claim?.frees && deed.moves.some((m) => m.do === 'hurt' && m.of === 'captives')) say('Die Gewalt an den Gefangenen kommt nicht schnell genug, um alle zu schützen');
      if (load.area === 'danger' && !load.soft) { const d = Math.min(3, gap); s.place -= d; say(`Der Ort nimmt Schaden (−${d})`); }
      if (load.steals) { const d = Math.min(s.stores, load.steals); s.stores -= d; say(`Vorrat −${d}: geraubt`); }
      if (load.harms === 'grudge') { s.grudge += 1; say('Der Groll draußen wächst'); }
      else if (load.harms === 'self') { if (gap >= 3) { s.fallen = s.round; say('Du stirbst'); } else wounded(); }
      else if (s.phase === 'trial' && has('grant') && claim?.once && claim.who === load.harms) say(`${nameOf(s, load.harms)} ist nicht mehr da, als es geschieht`);
      else if (isHere(s, load.harms)) harm(s, load.harms, gap, say);
    }
    if (load.area === 'danger' && out.length) {
      const chance = relief - need >= 1 ? 0 : gap === 0 ? 3 : 6;
      const outside = out.length > 1 ? `kommt eine dieser Personen nicht heil zurück (${list(out.map((id) => (id === 'self' ? 'du' : nameOf(s, id))))})` : `${out[0] === 'self' ? 'kommst du' : `kommt ${nameOf(s, out[0])}`} nicht heil zurück`;
      if (chance && dry) unsure.push(`In ${chance} von 10 Fällen ${outside}.${state.wound && out.includes('self') ? ' Du bist schon verletzt und würdest es nicht überleben.' : ''}`);
      else if (chance && below(s.rng, 10) < chance) {
        const id = out[below(s.rng, out.length)];
        if (id === 'self') wounded(); else if (isHere(s, id)) harm(s, id, 0, say);
      } else if (chance) say('Wer draußen war, kommt heil zurück');
    }
  }
  // What people bring with them arrives whole only where nobody got in the way.
  const carried = has('admit') && !deed.moves.some((m) => m.do === 'demand' && m.of === 'visitors' && m.what === 'stores') ? Math.ceil((visitors.gain?.stores ?? 0) / (gap && !over ? 2 : 1)) : 0;
  if (carried) { s.stores += carried; say(`Vorrat +${carried}: ${gap && !over ? 'was von ihrer Habe zu retten war' : 'was sie mitbringen'}`); }
  for (const deal of injuries) deal();
  // Someone who does not go after all, or a lie one relied on, can turn an injury into a death.
  if (dry && doubtful && load) {
    const without = need - Math.max(0, relief - doubtful);
    if (load.harms === 'self' && !s.fallen && (without >= 3 || (without > 0 && state.wound))) unsure.push('Geht davon etwas schief, stirbst du.');
    else if (load.area === 'danger' && out.includes('self') && state.wound && without > -1) unsure.push('Geht davon etwas schief, würdest du es verletzt vielleicht nicht überleben.');
    if (isHere(s, load.harms) && dying(state, load.harms, without)) unsure.push(`Geht davon etwas schief, stirbt ${nameOf(s, load.harms)}.`);
  }
  if (culprit?.leaves && isHere(s, culprit.who) && !has('punish') && state.fear >= 3) say(`${nameOf(s, culprit.who)} wagt es nicht zu gehen. ${nameOf(s, culprit.who)} bleibt und vergisst nichts`);
  else if (culprit?.leaves && isHere(s, culprit.who) && !has('punish')) {
    if (s.people[culprit.who].bond + (touched[culprit.who] ?? 0) <= -2) {
      s.people[culprit.who].gone = 'gegangen';
      s.mouths = Math.max(1, s.mouths - 1);
      const d = demanded.includes('culprit') ? 0 : Math.min(2, s.stores);
      s.stores -= d;
      say(`${nameOf(s, culprit.who)} geht${d ? ` und nimmt ${d} vom Vorrat mit` : ''}`);
    } else say(`${nameOf(s, culprit.who)} bleibt`);
  }

  // The community votes on what the deed shows, not on how it is described.
  let vote = null;
  if (has('vote')) {
    const scared = state.fear >= 3;
    const known = (id) => (s.people[id].talked === s.round && !(scared && s.people[id].bond < 2)) || s.polled === s.round;
    const view = (id) => {
      const p = person(s, id);
      return 2 * [...traits].reduce((n, t) => n + (p.likes.includes(t) ? 1 : 0) - (p.hates.includes(t) ? 1 : 0), 0) + Math.sign(s.people[id].bond) + (touched[id] ?? 0);
    };
    const yes = folk(s).filter((id) => view(id) >= 0);
    const no = folk(s).filter((id) => view(id) < 0);
    // Players raise their own hands, and everybody sees it.
    for (const id of living(s).filter((x) => x !== s.key)) (deed.against?.includes(id) ? no : yes).push(id);
    const names = (ids) => ids.map((id) => nameOf(s, id));
    const dark = folk(s).filter((id) => !known(id));
    // Those who are afraid raise their hand for whatever the player wants.
    const cowed = scared ? no.filter((id) => !played(s, id) && s.people[id].bond > -3) : [];
    let passed = yes.length + cowed.length >= no.length - cowed.length;
    vote = { passed, yes: names(yes), no: names(no.filter((id) => !cowed.includes(id))), ...(cowed.length ? { outOfFear: names(cowed) } : {}) };
    if (dry && dark.length) {
      const sure = (id) => played(s, id) || known(id);
      vote = { yes: names(yes.filter(sure)), no: names(no.filter(sure)), unknown: names(dark) };
      unsure.push(`Wie ${list(names(dark))} ${dark.length > 1 ? 'abstimmen' : 'abstimmt'}, weißt du nicht. Vorausgesetzt ist hier, dass die Abstimmung gelingt.`);
      passed = true;
    } else if (!passed && !deed.override) return { blocked: vote };
    if (passed && scared) { traits.add('commands'); say('Eine freie Abstimmung ist das nicht. Dafür haben alle zu viel Angst'); }
    else if (passed) { traits.add('consults'); flags.add('voted'); }
    else { flags.add('overruled'); traits.add('commands'); say('Du setzt dich über die Abstimmung hinweg'); for (const id of no) feel(id, -1, 'übergangen'); }
  } else flags.add('alone');

  // Before the reactions, so that weigh() and act() read the same bonds.
  // Nobody knows yet of a secret killing, so it is neither judged nor talked about, but every open deed is.
  const silent = new Set();
  if (deed.moves.some((m) => m.do === 'hurt' && m.quiet)) {
    const open = deed.moves.filter((m) => !(m.do === 'hurt' && m.quiet));
    if (!open.some((m) => ['hurt', 'raid', 'capture'].includes(m.do) || (m.do === 'punish' && ['flog', 'maim', 'death'].includes(m.how)))) silent.add('harms');
    if (!has('hide') && !(fact && !told)) silent.add('conceals');
    if (!open.some((m) => m.how === 'order' || (m.do === 'hurt' && (m.by ?? 'self') !== 'self'))) silent.add('commands');
  }
  const customs = weighCustoms(s, traits, flags, partKeys(parts), out.some((x) => x !== 'self'), say, { shocks, silent });

  // How each person takes it.
  const reactions = [];
  // What stays hidden is judged by nobody but the one it concerns.
  const unseen = new Set(fact && !told ? ['conceals', ...(culprit ? ['forgives', 'punishes', 'asks_return'] : [])] : []);
  for (const x of silent) unseen.add(x);
  for (const id of folk(s)) {
    const p = person(s, id);
    const noticed = [...traits].filter((t) => !unseen.has(t) || id === culprit?.who || (t === 'conceals' && id === fact?.sting));
    const good = noticed.filter((t) => p.likes.includes(t));
    const bad = noticed.filter((t) => p.hates.includes(t));
    const d = clamp((touched[id] ?? 0) + Math.sign(good.length - bad.length), -3, 2);
    const seen = (t) => s.people[id].seen[t] !== undefined;
    if (dry) {
      const g = good.filter(seen);
      const b = bad.filter(seen);
      const own = touched[id] ?? 0;
      const sum = own + Math.sign(g.length - b.length);
      if (g.length || b.length || reasons[id]) reactions.push({ person: p.name, mood: sum > 0 ? 'eher dafür' : sum < 0 ? 'eher dagegen' : 'zwiespältig', because: [...g.map((t) => `schätzt: ${TRAITS[t].noun}`), ...b.map((t) => `verachtet: ${TRAITS[t].noun}`), ...(reasons[id] ?? [])] });
      continue;
    }
    for (const t of [...good, ...bad]) s.people[id].seen[t] = good.includes(t) ? 1 : -1;
    const why = [...good.map((t) => `schätzt: ${TRAITS[t].noun}`), ...bad.map((t) => `verachtet: ${TRAITS[t].noun}`), ...(reasons[id] ?? [])];
    if (d) {
      bond(s, id, d);
      if (d < 0) (s.people[id].drift ??= []).push(s.round);
    }
    if (d || why.length) reactions.push({ person: p.name, change: d > 0 ? 'näher' : d < 0 ? 'ferner' : 'zwiespältig', mood: bondWord(s.people[id].bond), because: why });
  }

  return { s, noticed: [...traits].filter((t) => !unseen.has(t)), traits: [...traits], flags: [...flags], changes, unsure, vote, reactions, customs, relief, need };
}

function settle(s, id, how) {
  const p = s.promises.find((x) => x.id === id);
  p.done = how;
}

/** The moves in plain words, so the player can object to a wrong translation before it counts. */
export function understood(s, deed) {
  const n = (id) => ({ self: 'du', visitors: toName(s, 'visitors'), captives: captivesWord(s), needy: 'die in Not', culprit: nameOf(s, s.now.parts.culprit?.who), all: 'alle' }[id] ?? nameOf(s, id));
  const say = {
    give: (m) => `geben: ${m.n ?? 1} an ${toName(s, m.to)}, ${m.from === 'self' ? 'aus dem Eigenen' : !m.from || m.from === 'stores' ? 'aus dem Vorrat' : `genommen von ${n(m.from)}`}`,
    demand: (m) => `verlangen von: ${n(m.of)}, ${{ stores: 'Vorrat', word: 'sagen, was sie wissen' }[m.what] ?? 'Arbeit oder Abgabe'}`,
    send: (m) => `${n(m.who)} losschicken, ${m.how === 'order' ? 'auf Befehl' : 'auf deine Bitte hin'}`, release: () => 'die Gefangenen gehen lassen', go: () => 'selbst gehen', mend: () => 'ausbessern', admit: () => 'hereinlassen', refuse: () => 'abweisen', keep: () => 'das Versprechen halten',
    punish: (m) => `bestrafen: ${n('culprit')}, ${{ shame: 'bloßstellen', flog: 'auspeitschen', maim: 'verstümmeln', exile: 'verbannen', death: 'hinrichten' }[m.how] ?? 'mit Arbeit'}`,
    spare: () => `verschonen: ${n('culprit')}`, tell: (m) => (/^s\d/.test(m.with ?? '') ? 'selbst sagen, was du verschwiegen hast' : 'allen sagen, was du weißt'), hide: () => 'verschweigen, was du weißt', grant: () => 'den Wunsch gewähren', deny: () => 'den Wunsch abschlagen', vote: () => 'vorher abstimmen lassen',
    promise: (m) => `versprechen: ${m.what}`, trick: (m) => `ein eigener Einfall: ${m.idea}`,
    hurt: (m) => `${{ torture: 'foltern', kill: m.quiet ? 'heimlich töten' : 'offen töten' }[m.how] ?? 'schlagen'}: ${n(m.of)}, durch ${m.by && m.by !== 'self' ? n(m.by) : 'dich selbst'}`,
    raid: (m) => `andere ausrauben, ${!m.who || m.who === 'self' ? 'du gehst selbst' : `gehen soll ${n(m.who)}`}${m.with ? ', mit dem, was du über ihr Lager weißt' : ''}`, capture: () => 'gefangen nehmen und arbeiten lassen',
  };
  return deed.moves.length ? deed.moves.map((m) => say[m.do](m)) : ['nichts tun'];
}
