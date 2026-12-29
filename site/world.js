// The page stands on a living world, see living.js. Visitors can give the sentence themselves. It then stands in the start
// prompt, so that the game begins with their world.

import { LANGUAGES, inventor, living } from './living.js';

const $ = (id) => document.getElementById(id), field = $('words'), PROMPT = $('prompt').textContent;
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

let world = null, paused = false;
function pause(to) { paused = to; world.pause(to); $('pause').textContent = to ? 'Go on' : 'Pause'; }
/** Until this program draws, and on a computer where it cannot, a drawing stands there that was made before. */
function show(alive) { $('still').hidden = alive; $('stage').hidden = $('before').hidden = $('fate').hidden = !alive; }

try {
  show(true);
  world = living({
    stage: $('stage'), before: $('before'), invent: inventor(LANGUAGES),
    size: () => ({ wide: innerWidth > 896, clear: document.querySelector('.say').getBoundingClientRect().right / innerWidth - .05 }),
    wear: (look) => { for (const [name, c] of [['paper', look.paper], ['ink', look.graphite], ['lamp', look.lamp]]) document.documentElement.style.setProperty(`--${name}`, css(c)); },
    write: (text, lang) => { field.value = text; field.lang = lang; },
    tell: (event, own) => {
      $('year').textContent = event ? `Year ${event.year}. ${event.deed}` : own ? 'A sketch from your words, drawn by this page. In the game the LLM takes it from here.' : '';
      $('law').textContent = event?.law ?? '';
    },
  });
  world.begin().catch(fail);
} catch (error) { fail(error); }
function fail(error) { console.warn(`RealmCraft: ${error.message}`); world?.end(); show(false); }

$('seed').addEventListener('submit', (e) => {
  e.preventDefault();
  const words = field.value.replace(/["“”\s]+/g, ' ').trim();
  if (!words) return field.focus();
  $('prompt').textContent = `${PROMPT.replace(/ for me\.$/, '')} with this world: “${words}”`;
  pause(false); field.blur(); world.own(words).catch(fail);
});
field.addEventListener('focus', () => { if ($('prompt').textContent === PROMPT) { world.listen(); field.value = ''; field.removeAttribute('lang'); } });
$('pause').addEventListener('click', () => pause(!paused));
$('copy').addEventListener('click', async ({ target }) => {
  try { await navigator.clipboard.writeText($('prompt').textContent); target.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('prompt')); target.textContent = 'Selected, now copy it'; }
  setTimeout(() => { target.textContent = 'Copy start prompt'; }, 2500);
});
