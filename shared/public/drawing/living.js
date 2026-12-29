// A world that keeps beginning. A sentence is written, the drawing grows out of its words, a town lives through a hundred
// years, and each law it makes changes the technique and the colours of the page. The website and the first page of the game
// both stand on it. No LLM works here: land.js reads a few words of the sentence and draws the rest by lot.

import { createPencil } from './pencil.js';
import { YEARS, moving, world } from './land.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    mark: { tower: ['Ein Leuchtturm', 'Ein Wachturm ohne Tür'], dome: ['Eine Kuppel', 'Eine Sternwarte'], castle: ['Eine Burg', 'Die Festung dreier Schwestern'], church: ['Ein Kloster', 'Ein Theater der Toten'], stairs: ['Ein Tempel', 'Ein Grab, größer als die Stadt,'], blocks: ['Eine Stadt aus Maschinen', 'Eine Stadt, die einer Firma gehört,'], stones: ['Ein Steinkreis', 'Ein Gericht der Riesen'] },
    land: { island: ['auf einer Insel', 'auf der letzten Insel'], ice: ['unter dem Gletscher', 'im Eis'], desert: ['in der Salzwüste', 'auf dem Mars'], crater: ['in einem Krater', 'am Rand der Grube'], coast: ['an einem schwarzen Meer', 'an der versunkenen Küste'], valley: ['in einem Flusstal', 'über zwei Flüssen'], peak: ['unter dem Berg', 'am Ende des Passes'] },
    odd: ['man mit Geheimnissen bezahlt', 'die Toten mitstimmen', 'niemand eine Tür besitzen darf', 'Schulden vererbt werden und Namen nicht', 'jeder Winter im Voraus verkauft wird', 'Luft das Geld ist', 'drei Familien seit vierzig Jahren schweigen', 'die Glocken von selbst läuten', 'unten etwas klopft'] },
  { lang: 'fr', join: (a, b, c) => `${a} ${b}, où ${c}.`,
    mark: { tower: ['Un phare'], castle: ['Un château'], church: ['Une abbaye'], dome: ['Un observatoire'] },
    land: { island: ['sur une île'], desert: ['dans le désert'], coast: ['au bord de la mer'], peak: ['sous la montagne'] },
    odd: ['les morts votent encore', 'l’on paie avec des secrets', 'personne ne possède de porte'] },
];
/** Puts a sentence together. languages: the tags it may be in, the first one most often. */
export function inventor(languages) {
  const known = SENTENCES.filter((s) => languages.includes(s.lang)).sort((a, b) => languages.indexOf(a.lang) - languages.indexOf(b.lang));
  let last = {};
  return () => {
    // The first world speaks the language of the page. Later ones show that a world may be told in another.
    const s = known.length < 2 || !last.land || Math.random() < .72 ? known[0] : pick(known.slice(1));
    let land, mark;
    do { land = pick(Object.keys(s.land)); mark = pick(Object.keys(s.mark)); } while (land === last.land || mark === last.mark);
    last = { land, mark };
    return { ...last, lang: s.lang, sentence: s.join(pick(s.mark[mark]), pick(s.land[land]), pick(s.odd)) };
  };
}
export const LANGUAGES = SENTENCES.map((s) => s.lang);

// Looks. The colours are drawn by lot within limits that keep the text readable.
const LIGHT = ['pencil', 'pen', 'woodcut', 'wash', 'print'], DARK = ['glow', 'charcoal', 'glow', 'plan'];
const colour = (h, s, l) => { const f = (n) => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const lightness = ([r, g, b]) => .3 * r + .59 * g + .11 * b;
function lookOf(medium, night, hue) {
  const fire = between(16, 38);
  return { medium, night, wild: between(.1, .35), density: between(.9, 1.15), stain: between(0, .2), pressure: .92, wash: { wash: .9, print: .8, woodcut: .55, pen: .3 }[medium] ?? .55, tokens: .9,
    paper: night ? colour(hue, .5, .055) : colour(hue, .45, .915), graphite: night ? colour(hue + between(-30, 30), .7, .78) : colour(hue + between(-25, 25), .6, .17),
    tint: night ? colour(hue + 15, .6, .27) : colour(hue + between(-20, 20), .5, .62), accent: colour(fire, .95, .5), lamp: colour(fire, .95, .58) };
}

/**
 * stage and before: two canvases that lie on each other. size() gives { wide, clear, lift }: whether text stands beside
 * the drawing, up to which part of the width, and how far the drawing makes room for something below it. invent() gives the next world. wear(look) colours the page, write(text, lang)
 * shows the sentence while it is written, tell(event) says what a year brings, or nothing when a new world begins.
 * Throws where the computer cannot draw.
 */
export function living({ stage, before, size, invent, wear, write = () => {}, tell = () => {} }) {
  const pencil = createPencil();
  let look = null, hue = between(0, 360), scene, now = null, time = 0, grow = 0, turn = 0, paused = false, visible = true, sway = 0, lean = 0, leaned = 0, wide = true, clear = 0, lift = 0, side = 0;

  function newLook(night) {
    const medium = pick((night ? DARK : LIGHT).filter((m) => m !== look?.medium));
    hue = (hue + between(65, 200)) % 360;
    look = lookOf(medium, night, hue); wear(look);
  }
  const camera = (angle, night, w, year, aspect, open) => ({ world: w, TALL: w.tall, CAM: [Math.sin(angle) * 8.4, 3.7, Math.cos(angle) * 8.4], TGT: [0, .3, 0], SUN: night ? [.5, .62, .6] : [-.55, .55, .62], FOV: open ? 1.55 : 1.9, T: year, SEA: w.level + .13 * Math.min(1, Math.max(0, (year - w.flood) / 6)), NIGHT: night ? 1 : 0, SNOWY: w.snowy ? 1 : 0, GROW: 1, VIEW: [0, -.03], CLEAR: [0, 0] });
  const view = () => ({ ...camera(sway + leaned, look.night, now, time, 1, wide), GROW: grow, VIEW: wide ? [side * stage.width / stage.height, lift - .02] : [0, -.03], CLEAR: wide ? [clear, 0] : [0, .02] });
  function draw() { if (now) pencil.draw(stage, 'world', scene, look, `${now.sentence} `); }

  /** The picture as it was fades, while the new one is already there. */
  function turnPage(night) {
    before.width = stage.width; before.height = stage.height; before.getContext('2d').drawImage(stage, 0, 0);
    newLook(night); draw();
    if (!calm) before.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1300, easing: 'ease-in-out' });
  }
  /** Lets step do its part for each picture until it says that it is done. Another world ends it at once. */
  const run = (mine, step) => new Promise((done) => {
    let then = performance.now(), drawn = 0;
    requestAnimationFrame(function next(t) {
      if (mine !== turn) return done(false);
      const passed = Math.min(120, t - then);
      if (paused || !visible || document.hidden) { then = t; return requestAnimationFrame(next); }
      if (t - drawn < FRAME) return requestAnimationFrame(next);
      then = t; drawn = t; sway += passed * .000016; leaned += (lean - leaned) * .12;
      const over = step(passed / 1000);
      draw();
      if (over) done(true); else requestAnimationFrame(next);
    });
  });

  /** given: { sentence, lang, land, mark }. own: the words of a person. Their world stays, the others make room for the next one. */
  async function live(given, own = false, steady = false) {
    const mine = ++turn;
    tell(null, own);
    if (now && !calm && !await run(mine, (s) => { grow -= s / 1.2; return grow <= 0; })) return;
    if (!own) for (let n = calm ? given.sentence.length : 1; n <= given.sentence.length; n++) {
      write(given.sentence.slice(0, n), given.lang);
      do await wait(calm ? 0 : TYPE); while (paused && mine === turn);
      if (mine !== turn) return;
    }
    await wait(20);
    if (mine !== turn) return;
    now = world(given.sentence, given); time = 0; grow = 0; sway = between(-.35, .2);
    if (!steady || !look) newLook(Math.random() < .5);
    if (calm) { time = YEARS; grow = 1; draw(); tell(now.events.at(-1), own); return; }
    const left = steady ? [] : [...now.events];
    if (!await run(mine, (s) => { grow += s / (grow < .35 ? 6 : 4); time += s * PACE; return grow >= 1; })) return;
    grow = 1;
    if (!await run(mine, (s) => {
      time += s * PACE;
      if (left.length && time >= left[0].year) { tell(left.shift(), own); turnPage(left.length % 2 ? !look.night : look.night); }
      return time >= YEARS + 8;
    })) return;
    if (own) await run(mine, () => false); else live(invent()).catch(console.warn);
  }

  function fit() {
    const box = stage.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5, 1700 / box.width);
    if (!box.width || !box.height) return;
    stage.width = Math.round(box.width * k); stage.height = Math.round(box.height * k);
    ({ wide, clear, lift = 0, side = .19 } = size());
    const w = Math.min(1200, stage.width);
    scene = moving(w, Math.round(w * stage.height / stage.width), view);
    draw();
  }
  let later, still = null, small;
  const resized = () => { clearTimeout(later); later = setTimeout(fit, 150); }, moved = (e) => { if (e.pointerType === 'mouse') lean = (e.clientX / innerWidth - .5) * -.5; };
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  addEventListener('resize', resized); addEventListener('pointermove', moved); seen.observe(stage);
  fit();

  return {
    begin: () => live(invent()),
    /** The words of a person become a world. */
    own: (sentence) => live({ sentence }, true),
    /** The same while people read and answer: the colours stay, and only the world changes. */
    grow: (sentence) => live({ sentence }, true, true),
    /** The world takes on the style that was found for it. */
    dress(style) { if (JSON.stringify(style) === JSON.stringify(look)) return; look = style; wear(style); draw(); },
    fit,
    /** Whoever writes has the line for themselves. The world that stands there goes on turning. */
    listen() { const mine = ++turn; if (now) run(mine, () => false); },
    pause(to) { paused = to; },
    /** A small picture of a world, in the style its game has. */
    picture(canvas, sentence, style, year = 60) {
      const w = world(sentence), night = lightness(style.paper) < .3;
      still = camera(w.heart.x * .05 - .2, night, w, year, 1, true); still.VIEW = [0, .02];
      small ??= moving(480, 300, () => still);
      canvas.width = 480; canvas.height = 300;
      pencil.draw(canvas, 'small', small, style, `${sentence} `);
    },
    end() { turn++; clearTimeout(later); removeEventListener('resize', resized); removeEventListener('pointermove', moved); seen.disconnect(); },
  };
}
