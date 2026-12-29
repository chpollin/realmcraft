// The page is a world that keeps beginning. A sentence is typed, the drawing grows out of its words, the town lives
// through a hundred years, and each law it makes changes the technique and the colours of the whole page. Visitors can
// give the sentence themselves. It then stands in the start prompt, so that the game begins with their world.

import { createPencil } from './pencil.js';
import { YEARS, moving, world } from './land.js';

const $ = (id) => document.getElementById(id), root = document.documentElement;
const hero = $('hero'), stage = $('stage'), before = $('before'), field = $('words'), year = $('year'), law = $('law');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PROMPT = $('prompt').textContent;
const TYPE = 24, PACE = 3.1, FRAME = 66; // milliseconds a letter, years a second, milliseconds a picture
const pick = (list) => list[Math.floor(Math.random() * list.length)], between = (a, b) => a + Math.random() * (b - a);
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

/** The worlds that begin by themselves. Every sentence is put together anew. */
const SENTENCES = [
  { lang: 'en', join: (a, b, c) => `${a} ${b}, where ${c}.`,
    mark: { tower: ['A lighthouse', 'A watchtower without a door'], dome: ['A dome', 'An observatory'], castle: ['A castle', 'A fortress of three sisters'], church: ['A monastery', 'A theatre of the dead'], stairs: ['A temple', 'A tomb larger than its town'], stones: ['A ring of stones', 'A court of giants'], blocks: ['A city of machines', 'A company town'] },
    land: { island: ['on an island', 'on the last island'], ice: ['under the glacier', 'in the ice'], desert: ['in the salt desert', 'on Mars'], crater: ['in a crater', 'around a pit'], coast: ['by a black sea', 'on a drowned coast'], valley: ['in a river valley', 'above two rivers'], peak: ['below the mountain', 'at the end of the pass'] },
    odd: ['people pay with secrets', 'the dead still vote', 'nobody may own a door', 'every winter is sold in advance', 'air is money', 'three families have not spoken for forty years', 'whoever lies loses their name', 'the bells ring by themselves', 'debts are inherited and names are not', 'something below keeps knocking'] },
  { lang: 'de', join: (a, b, c) => `${a} ${b}, wo ${c}.`,
    mark: { tower: ['Ein Leuchtturm'], castle: ['Eine Burg'], church: ['Ein Kloster'], blocks: ['Eine Stadt aus Maschinen'], stones: ['Ein Steinkreis'] },
    land: { island: ['auf einer Insel'], ice: ['im Eis'], crater: ['im Krater'], valley: ['im Flusstal'], peak: ['unter dem Berg'] },
    odd: ['man mit Geheimnissen bezahlt', 'die Toten mitstimmen', 'niemand eine Tür besitzen darf', 'Schulden vererbt werden und Namen nicht'] },
  { lang: 'fr', join: (a, b, c) => `${a} ${b}, où ${c}.`,
    mark: { tower: ['Un phare'], castle: ['Un château'], church: ['Une abbaye'], dome: ['Un observatoire'] },
    land: { island: ['sur une île'], desert: ['dans le désert'], coast: ['au bord de la mer'], peak: ['sous la montagne'] },
    odd: ['les morts votent encore', 'l’on paie avec des secrets', 'personne ne possède de porte'] },
];
let last = {};
function invent() {
  // The first world is English like the page. Later ones show that a world may be told in any language.
  const s = !last.land || Math.random() < .72 ? SENTENCES[0] : pick(SENTENCES.slice(1));
  let land, mark;
  do { land = pick(Object.keys(s.land)); mark = pick(Object.keys(s.mark)); } while (land === last.land || mark === last.mark);
  last = { land, mark };
  return { ...last, lang: s.lang, sentence: s.join(pick(s.mark[mark]), pick(s.land[land]), pick(s.odd)) };
}

// Looks. The colours are drawn by lot within limits that keep the text readable.
const LIGHT = ['pencil', 'pen', 'woodcut', 'wash', 'print'], DARK = ['glow', 'charcoal', 'glow', 'plan'];
const colour = (h, s, l) => { const f = (n) => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
let look = null, hue = between(0, 360);
function newLook(night) {
  const medium = pick((night ? DARK : LIGHT).filter((m) => m !== look?.medium));
  hue = (hue + between(65, 200)) % 360;
  const fire = between(16, 38);
  return { medium, night, wild: between(.1, .35), density: between(.9, 1.15), stain: between(0, .2), pressure: .92, wash: { wash: .9, print: .8, woodcut: .55, pen: .3 }[medium] ?? .55, tokens: .9,
    paper: night ? colour(hue, .5, .055) : colour(hue, .45, .915), graphite: night ? colour(hue + between(-30, 30), .7, .78) : colour(hue + between(-25, 25), .6, .17),
    tint: night ? colour(hue + 15, .6, .27) : colour(hue + between(-20, 20), .5, .62), accent: colour(fire, .95, .5), lamp: colour(fire, .95, .58) };
}
function wear(next) {
  look = next;
  for (const [name, c] of [['paper', look.paper], ['ink', look.graphite], ['lamp', look.lamp]]) root.style.setProperty(`--${name}`, css(c));
}

let pencil, scene, now = null, time = 0, grow = 0, turn = 0, paused = false, visible = true, sway = 0, lean = 0, leaned = 0, wide = true;
function view() {
  const angle = sway + leaned, flood = Math.min(1, Math.max(0, (time - now.flood) / 6));
  const slow = [-.55, .55, .62], sun = look.night ? [.5, .62, .6] : slow;
  return { world: now, CAM: [Math.sin(angle) * 8.4, 3.7, Math.cos(angle) * 8.4], TGT: [0, .3, 0], SUN: sun, FOV: wide ? 1.55 : 1.9, T: time, SEA: now.level + .13 * flood, GROW: grow, NIGHT: look.night ? 1 : 0, SNOWY: now.snowy ? 1 : 0,
    VIEW: wide ? [.19 * stage.width / stage.height, -.02] : [0, -.03], CLEAR: wide ? [clear, 0] : [0, .02] };
}
let clear = 0;
function draw() { if (now) pencil.draw(stage, 'world', scene, look, `${now.sentence} `); }

/** The picture as it was fades, while the new one is already there. */
function turnPage(night) {
  const g = before.getContext('2d');
  before.width = stage.width; before.height = stage.height; g.drawImage(stage, 0, 0);
  wear(newLook(night)); draw();
  if (!calm) before.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1300, easing: 'ease-in-out' });
}

/** Lets step do its part for each picture until it says that it is done. Another world ends it at once. */
const run = (mine, step) => new Promise((done) => {
  let then = performance.now(), drawn = 0;
  requestAnimationFrame(function next(t) {
    if (mine !== turn) return done(false);
    const passed = Math.min(120, t - then); then = t;
    if (paused || !visible || document.hidden) return requestAnimationFrame(next);
    if (t - drawn < FRAME) { then = t - passed; return requestAnimationFrame(next); }
    drawn = t; sway += passed * .000016; leaned += (lean - leaned) * .12;
    const over = step(passed / 1000);
    draw();
    if (over) done(true); else requestAnimationFrame(next);
  });
});

/** given: { sentence, lang, land, mark } of a world that began by itself, or the words of a visitor. */
async function live(given, visitor = false) {
  const mine = ++turn;
  year.textContent = law.textContent = '';
  if (now && !calm && !await run(mine, (s) => { grow -= s / 1.6; return grow <= 0; })) return;
  if (!visitor) {
    field.lang = given.lang;
    for (let n = calm ? given.sentence.length : 1; n <= given.sentence.length; n++) { field.value = given.sentence.slice(0, n); await wait(calm ? 0 : TYPE); while (paused && mine === turn) await wait(200); if (mine !== turn) return; }
  }
  await wait(20);
  const made = world(given.sentence, given);
  if (mine !== turn) return;
  now = made; time = 0; grow = 0; sway = between(-.35, .2);
  wear(newLook(Math.random() < .5));
  if (visitor) year.textContent = 'A sketch from your words, drawn by this page. In the game the LLM takes it from here.';
  if (calm) { time = YEARS; grow = 1; draw(); const e = now.events.at(-1); year.textContent = `Year ${e.year}. ${e.deed}`; law.textContent = e.law; return; }
  const left = [...now.events];
  if (!await run(mine, (s) => { grow += s / (grow < .35 ? 6 : 4); time += s * PACE; return grow >= 1; })) return;
  grow = 1;
  if (!await run(mine, (s) => {
    time += s * PACE;
    if (left.length && time >= left[0].year) { const e = left.shift(); year.textContent = `Year ${e.year}. ${e.deed}`; law.textContent = e.law; turnPage(left.length % 2 ? !look.night : look.night); }
    return time >= YEARS + 8;
  })) return;
  // A visitor's world stays. The others make room for the next one.
  if (visitor) { await run(mine, () => false); return; }
  live(invent());
}

function size() {
  wide = innerWidth > 896;
  const box = stage.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5, 1700 / box.width);
  stage.width = Math.round(box.width * k); stage.height = Math.round(box.height * k);
  clear = document.querySelector('.say').getBoundingClientRect().right / innerWidth - .05;
  const w = Math.min(1200, stage.width);
  scene = moving(w, Math.round(w * stage.height / stage.width), view);
  if (now) draw();
}

$('seed').addEventListener('submit', (e) => {
  e.preventDefault();
  const words = field.value.replace(/["“”\s]+/g, ' ').trim();
  if (!words) return field.focus();
  $('prompt').textContent = `${PROMPT.replace(/ for me\.$/, '')} with this world: “${words}”`;
  setPaused(false); field.blur(); live({ sentence: words }, true);
});
// Whoever starts to write has the line for themselves.
field.addEventListener('focus', () => { if ($('prompt').textContent === PROMPT) { turn++; field.value = ''; field.removeAttribute('lang'); if (now) { const mine = turn; run(mine, () => false); } } });
function setPaused(to) { paused = to; $('pause').textContent = to ? 'Go on' : 'Pause'; }
$('pause').addEventListener('click', () => setPaused(!paused));
hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') lean = (e.clientX / innerWidth - .5) * -.5; });

$('copy').addEventListener('click', async ({ target }) => {
  try { await navigator.clipboard.writeText($('prompt').textContent); target.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('prompt')); target.textContent = 'Selected, now copy it'; }
  setTimeout(() => { target.textContent = 'Copy start prompt'; }, 2500);
});
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
let later;
addEventListener('resize', () => { clearTimeout(later); later = setTimeout(size, 150); });

/** Until this program draws, and on a computer where it cannot, a drawing stands there that was made before. */
function still(error) {
  console.warn(`RealmCraft: ${error.message}`);
  turn++; stage.hidden = before.hidden = $('fate').hidden = true; $('still').hidden = false;
}
try {
  pencil = createPencil(); size();
  $('still').hidden = true; $('fate').hidden = false;
  live(invent()).catch(still);
} catch (error) { still(error); }
