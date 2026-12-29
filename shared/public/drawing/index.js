// The drawings of the running game.
//
//   picture({ world, situation, step, person, phase, round })  names the drawing for a moment
//   paint(canvas, name, { style, words })                      draws it, words being the text it grows out of
//   prepare(name)                                              loads a drawing before it is needed
//   sign(context, strokes, { x, y, size, ink })                draws the small sign of a custom
//   adopt(world, { names, base })                              a world of the player with drawings of its own
//
// `person` alone asks for a portrait. `step` is one of
//   start, world, end      the drawn world
//   stores, gate, cover    the stores, the place where the customs stand, the page between two players
//   night, result          what happened: an attack if the situation was one, a quiet morning otherwise
// and anything else shows the situation. `where` says where a situation of an adopted world happens. For somebody who died, paint takes `style.erase: true`.

import { DEFAULT, createPencil, sheet, unpack } from './pencil.js';

const PEOPLE = {
  glocke: ['kuna', 'velten', 'ehrn', 'gela', 'jost', 'trine'],
  'zweite-luft': ['ansa', 'lio', 'halvard', 'bo', 'nadir', 'jun'],
  mitschrift: ['ilvy', 'corvin', 'menga', 'tove', 'rasul', 'ondine'],
};

// Where a world has a place of its own, it is shown. Every other world takes the first entry.
const PLACES = {
  glocke: { world: 'blatt', later: 'muehle', stores: 'gruft', gate: 'tor', cover: 'tuer', attack: 'ueberfall', quiet: 'morgen', trial: 'feuer' },
  'zweite-luft': { world: 'schiff', later: 'rumpf', stores: 'luft', gate: 'schiff', cover: 'schiff', attack: 'schiff', quiet: 'luft', trial: 'rumpf' },
  mitschrift: { world: 'halle', later: 'halle', stores: 'halle', gate: 'halle', cover: 'halle', attack: 'halle', quiet: 'halle', trial: 'halle' },
};
const ELSEWHERE = { world: 'tisch', later: 'tisch', stores: 'tisch', gate: 'tuer', cover: 'tuer', attack: 'tuer', quiet: 'bett', trial: 'tuer' };

const OWN = {
  glocke: {
    g_rider: 'beinhaus', g_well: 'brunnen', g_levy: 'abgabe', g_pot: 'topf', g_tower: 'turm', g_hand_over: 'auslieferung',
    g_cart: 'karren', g_old_ones: 'alte', g_bell_name: 'glockenstein', trial: 'feuer',
  },
  'zweite-luft': {
    z_knock: 'schiff', z_warm_wall: 'rumpf', z_extra_bottle: 'luft', z_old_order: 'ansa', z_sleepwalkers: 'rumpf', z_other_half: 'schiff', trial: 'rumpf',
  },
  mitschrift: {
    m_first_glass: 'kranke', m_wiped_word: 'halle', m_antenna: 'corvin', m_same_voice: 'ondine', m_written_child: 'halle', m_second_book: 'menga', trial: 'halle',
  },
};

// Scenes of game/core/deck.js, which any world can use.
const COMMON = {
  half_ration: 'kranke', night_work: 'tuer', missing_share: 'tisch', three_at_door: 'tuer', child_and_tool: 'tuer', bad_number: 'tisch', empty_shelf: 'tisch',
  minerule: 'tisch', closed_room: 'bett', two_wounded: 'kranke', sleeping_guard: 'wache', long_way: 'tuer', old_debt: 'tuer', line_forms: 'tuer',
  price_of_help: 'kranke', someone_knocks_long: 'tuer', too_many_beds: 'bett', nobody_moves: 'tisch', long_talk: 'tisch', nobody_saw: 'tisch',
  again_the_same: 'tisch', wall_of_words: 'tisch', empty_corner: 'tisch', look_at_you: 'tuer', in_your_name: 'tisch', nobody_speaks: 'tisch',
  the_bound: 'gefangene', q_murder: 'tote', q_rising: 'gefangene', q_rising_door: 'gefangene', q_rising_still: 'gefangene', q_revenge: 'bett',
  q_plot: 'tuer', q_plot_cup: 'tisch', q_revenge_open: 'tuer', q_exposed: 'tisch', q_keeper: 'tuer', q_break: 'tuer', q_break_idle: 'tisch',
  q_break_lock: 'tuer', q_raid: 'tuer', q_raid_fire: 'tuer', q_raid_hostage: 'tuer',
};
// Where the churchyard or another world has a better place for a common scene than the general one.
const INSTEAD = {
  glocke: {
    bad_number: 'gruft', empty_shelf: 'gruft', missing_share: 'gruft', q_break_lock: 'gruft', q_keeper: 'tor',
    q_raid: 'ueberfall', q_raid_fire: 'ueberfall', q_raid_hostage: 'auslieferung',
  },
  mitschrift: { wall_of_words: 'halle', q_exposed: 'halle', q_keeper: 'halle', nobody_saw: 'halle' },
};
// What a world shows in place of a general scene that would not fit its time.
const TRANSLATED = {
  'zweite-luft': { tisch: 'luft', tuer: 'schiff', bett: 'rumpf', wache: 'schiff', kranke: 'luft' },
  mitschrift: { tuer: 'halle', wache: 'halle' },
};
const ATTACKS = new Set(['q_raid', 'q_raid_fire', 'q_raid_hostage']);

// A world of the player has up to three places, world, inside and outside, and its people.
const adopted = new Map();
const AT_THE_DOOR = new Set(['tuer', 'wache']);

/**
 * Registers the drawings of a world that lie at `${base}${name}.a.bin`: world, inside, outside or the id of a person.
 * Can be called again whenever there are more. A name that was gone and comes back is a new drawing.
 */
export function adopt(world, { names = [], base }) {
  const before = adopted.get(world)?.made ?? new Map(), made = new Map();
  for (const [name, { edition }] of before) made.set(name, { edition, here: false });
  for (const name of names) {
    if (!/^[a-z0-9]+$/.test(name)) continue;
    const was = before.get(name);
    made.set(name, { edition: was ? was.edition + (was.here ? 0 : 1) : 1, here: true });
  }
  adopted.set(world, { base, made });
}

/** The name of a drawing of an adopted world, or undefined. No other world has names with a slash. */
function ownDrawing(world, ...names) {
  const made = adopted.get(world)?.made, name = names.find((n) => made?.get(n)?.here);
  return name && `${world}/${name}/${made.get(name).edition}`;
}

function placeOf({ situation, step, person, phase, where }) {
  if (['start', 'world', 'end'].includes(step)) return 'world';
  if (['stores', 'gate', 'cover'].includes(step)) return step === 'stores' ? 'inside' : 'outside';
  if (['night', 'result'].includes(step)) return ATTACKS.has(situation) || phase === 'trial' ? 'outside' : 'inside';
  if (phase === 'end') return 'world';
  if (person) return 'outside';
  if (['world', 'inside', 'outside'].includes(where)) return where;
  if (COMMON[situation]) return AT_THE_DOOR.has(COMMON[situation]) ? 'outside' : 'inside';
  return phase === 'trial' ? 'outside' : 'world';
}

/** All drawings the page can ask for, without those of adopted worlds. */
export const PICTURES = [...new Set([
  ...Object.values(PEOPLE).flat(), ...Object.values(PLACES).flatMap(Object.values), ...Object.values(ELSEWHERE),
  ...Object.values(OWN).flatMap(Object.values), ...Object.values(COMMON), ...Object.values(INSTEAD).flatMap(Object.values),
])];

export function picture({ world, situation, step, person, phase, round = 0, where } = {}) {
  const mine = ownDrawing(world, person, placeOf({ situation, step, person, phase, where }), 'world');
  if (mine) return mine;
  const places = PLACES[world] ?? ELSEWHERE;
  const drawnWorld = round >= 4 ? places.later : places.world;
  if (person && PEOPLE[world]?.includes(person)) return person;
  if (['start', 'world', 'end'].includes(step)) return step === 'start' ? places.world : drawnWorld;
  if (['stores', 'gate', 'cover'].includes(step)) return places[step];
  if (['night', 'result'].includes(step)) return ATTACKS.has(situation) || phase === 'trial' ? places.attack : places.quiet;
  if (phase === 'end') return drawnWorld;
  if (person) return places.cover;
  const own = OWN[world]?.[situation] ?? INSTEAD[world]?.[situation];
  if (own) return own;
  const common = COMMON[situation];
  return TRANSLATED[world]?.[common] ?? common ?? (phase === 'trial' ? places.trial : drawnWorld);
}

const loading = new Map();
const newest = new WeakMap(); // the last request for each canvas, so that a slower earlier one does not paint over it
let pencil = null;

async function fetchScene(name) {
  const [world, drawing] = name.split('/');
  const answer = await fetch(drawing ? `${adopted.get(world).base}${drawing}.a.bin` : new URL(`cache/${name}.a.bin`, import.meta.url));
  if (!answer.ok) throw new Error(`no computed scene ${name}`);
  let data = await answer.arrayBuffer();
  const start = new Uint8Array(data, 0, 2);
  if (start[0] === 0x1f && start[1] === 0x8b) { // a server that sends the packed file as it is
    data = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  return unpack(data);
}

export function prepare(name) {
  if (!loading.has(name)) {
    const promise = fetchScene(name).catch(() => { loading.delete(name); return null; });
    loading.set(name, promise);
    if (loading.size > 10) loading.delete(loading.keys().next().value);
  }
  return loading.get(name);
}

/** Resolves to true when the drawing stands there, to false when only the sheet with its words does. */
export async function paint(canvas, name, { style = {}, words = '' } = {}) {
  const request = {};
  newest.set(canvas, request);
  const scene = PICTURES.includes(name) || adopted.has(name.split('/')[0]) ? await prepare(name) : null;
  if (newest.get(canvas) !== request) return false;
  if (!canvas.width || !canvas.height) return false;
  for (let attempt = 0; scene && attempt < 2; attempt++) {
    try {
      if (!pencil || pencil.lost) pencil = createPencil();
      pencil.draw(canvas, name, scene, style, words);
      return true;
    } catch (error) {
      pencil = null;
      if (attempt) console.warn(`drawing: ${error.message}`);
    }
  }
  sheet(canvas, style, words);
  return false;
}

/** Strokes have coordinates between -30 and 30. `size` is the width of that square on the canvas. */
export function sign(context, strokes, { x = 0, y = 0, size = 40, ink = 'rgba(43,43,47,.85)' } = {}) {
  let seed = 77;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const scale = size / 60;
  context.save();
  context.translate(x, y);
  context.strokeStyle = ink;
  context.lineWidth = Math.max(1, 3 * scale);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const stroke of strokes ?? []) {
    for (let pass = 0; pass < 2; pass++) { // every line is drawn twice, never quite on the same place
      context.beginPath();
      stroke.forEach(([a, b], i) => context[i ? 'lineTo' : 'moveTo']((a + random() * 3) * scale, (b + random() * 3) * scale));
      context.stroke();
    }
  }
  context.restore();
}

export { DEFAULT };
