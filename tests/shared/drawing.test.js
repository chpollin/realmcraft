// The drawings of the worlds a player invents: nothing the LLM writes reaches the shader as text,
// something can be drawn of almost everything, and a missing drawing gives way to the next best.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { KIT, LOOK, PLACES, WORDS, checkLook, checkPlace, placeScene, portraitScene } from '../../shared/public/drawing/geometry/own.js';
import { PICTURES, adopt, picture } from '../../shared/public/drawing/index.js';
import { createDraftsman } from '../../shared/draw.mjs';

const prompt = (name) => readFileSync(new URL(`../../shared/prompts/${name}.md`, import.meta.url), 'utf8');
const TORTOISE = {
  view: 'far', ground: 'sand', sky: 'sun', light: 'left', main: 'tier',
  things: [
    { id: 'tier', shape: 'tortoise', at: [0, 0], size: [60, 26, 40] },
    { shape: 'house', on: 'tier', at: [-4, 4], size: 6, turn: 20 }, { shape: 'tower', form: 'cone', on: 'tier', at: [0, -2], size: 13 },
    { shape: 'figure', at: [34, 14], repeat: { as: 'row', count: 5, to: [46, 18] } }, { shape: 'pipe', form: 'rope', at: [10, 12, 14], to: [12, 0, 20], size: 0.6 },
    { shape: 'mountain', at: [-50, -70], faint: true },
  ],
};
const ROOM = {
  view: 'room', ground: 'boards', light: 'fire', room: { walls: 'stone', roof: 'beams', window: 'round' },
  things: [{ id: 'tisch', shape: 'table', at: [0, 0] }, { shape: 'lamp', form: 'candle', on: 'tisch', at: [0.1, 0], size: 0.3 }, { shape: 'shelf', at: [-1.6, -1.3] }],
  people: [{ at: [-1.1, -0.1], pose: 'sit', turn: 50, hair: 'wild' }, { at: [1, -0.2], turn: -40, holds: 'lantern', hat: 'turban' }],
};
const LOOKS = [{ age: 61, body: 'gown', cloth: 'dark', hair: 'braids', mood: 'stern', holds: 'keys' }, { age: 9, body: 'coat', hair: 'wild', mood: 'curious', traits: ['antlers', 'scales'], hat: 'wreath' }];

const EVIL = '0.); } void main() { discard; } //';
/** Everything of a scene that goes into the shader or beside it. */
const written = (scene) => JSON.stringify(scene);
const sound = (scene) => {
  const text = written(scene);
  assert.doesNotMatch(text, /NaN|Infinity|undefined|\[object|discard|null/);
  assert.doesNotMatch(scene.glsl, /[^\x20-\x7e\n\t]/);
  for (const v of [...scene.cam, ...scene.target, scene.fov, scene.far, ...scene.main, ...scene.lightUv]) assert.ok(Number.isFinite(v));
  assert.ok(scene.glsl.length < 200_000);
  const open = scene.glsl.split('{').length, close = scene.glsl.split('}').length;
  assert.equal(open, close);
  return scene;
};

test('sample worlds pass and become scenes', () => {
  assert.deepEqual(PLACES, ['world', 'inside', 'outside']);
  for (const spec of [TORTOISE, ROOM]) { assert.deepEqual(checkPlace(spec), []); sound(placeScene(spec)); }
  for (const look of LOOKS) { assert.deepEqual(checkLook(look), []); sound(portraitScene(look)); }
  assert.equal(placeScene(ROOM).people.length, 2);
  assert.equal(placeScene({ ...ROOM, ground: 'water' }).people.length, 2, 'people can also stand in water');
});

test('what stands on something stands above the ground', () => {
  const rows = (shape) => placeScene(TORTOISE).glsl.match(new RegExp(`D_${shape}\\[\\d+\\] = vec4\\[\\d+\\]\\((.*)\\);`))[1].match(/vec4\([^)]*\)/g).map((v) => v.slice(5, -1).split(',').map(Number));
  const [, tortoise] = rows('tortoise'), [, house, size] = rows('house');
  assert.ok(house[1] > tortoise[1] + size[1], 'the house stands on the back of the animal');
});

test('every word in the prompts exists and every word that exists is in the prompts', () => {
  const place = prompt('place'), looks = prompt('looks');
  for (const [kind, { forms = [] }] of Object.entries(KIT)) {
    const line = place.split('\n').filter((l) => l.includes(`\`${kind}\``)).join('\n');
    assert.ok(line, `${kind} is explained`);
    for (const form of forms) assert.ok(line.includes(`\`${form}\``), `${kind} ${form} is explained`);
  }
  for (const [field, words] of Object.entries(WORDS)) for (const w of words) assert.ok(new RegExp(`[\`"]${w}[\`"]`).test(place), `${field} ${w} is explained`);
  for (const [field, words] of Object.entries(LOOK)) for (const w of words) assert.ok(looks.includes(`\`${w}\``), `${field} ${w} is explained`);
  const known = new Set([...Object.keys(KIT), ...Object.values(KIT).flatMap((k) => k.forms ?? []), ...Object.values(WORDS).flat(), ...Object.values(LOOK).flat(), ...Object.keys(LOOK)]);
  const list = place.slice(place.indexOf('## Die Bausteine'), place.indexOf('## Maße')).match(/`[a-z]+`/g).map((w) => w.slice(1, -1));
  assert.deepEqual(list.filter((w) => !known.has(w) && !['form', 'turn', 'pose', 'does', 'on', 'age'].includes(w)), []);
  for (const m of [place, looks]) assert.doesNotMatch(m, /\{\{|\u00b7/);
  const example = JSON.parse(place.slice(place.lastIndexOf('\n{')));
  assert.deepEqual(checkPlace(example), []);
  assert.deepEqual(checkLook(JSON.parse(looks.slice(looks.lastIndexOf('{"runa"'))).runa), []);
});

test('text of the LLM never reaches the shader', () => {
  const hostile = (value) => ({
    view: value, ground: value, sky: value, light: value, from: value, main: value, idea: EVIL, room: { walls: value, roof: value, window: value, size: [value, value] },
    things: [
      { shape: 'house', form: value, at: [1, 2], size: value, turn: value, tilt: value, tone: value, on: value, lift: value, id: value, many: value, faint: value, repeat: { as: value, count: value, to: value, radius: value, spread: value } },
      { shape: value, at: [0, 0] }, { shape: 'tower', at: value }, { shape: 'pipe', at: [0, 0, 0], to: value, size: value }, value,
    ],
    people: [{ at: [0, 0], pose: value, does: value, turn: value, nod: value, look: Object.fromEntries(Object.keys(LOOK).map((k) => [k, value])) }, value],
  });
  const values = [EVIL, NaN, Infinity, -Infinity, 1e308, -1e308, '__proto__', 'constructor', 'toString', { valueOf: EVIL }, [EVIL], [NaN, Infinity], [[1]], true, null, undefined, () => EVIL, 'x'.repeat(1e6)];
  for (const value of values) {
    const spec = hostile(value);
    assert.ok(checkPlace(spec).every((t) => typeof t === 'string' && t.length < 600 && !t.includes('discard')));
    for (const view of [value, 'above', 'far', 'street', 'room']) sound(placeScene({ ...spec, view }));
    const look = { age: value, ...Object.fromEntries(Object.keys(LOOK).map((k) => [k, value])) };
    assert.ok(checkLook(look).every((t) => !t.includes('discard')));
    sound(portraitScene(look));
  }
});

test('prototype keys, endless lists and nonsense do no harm', () => {
  const before = Object.keys(Object.prototype).length;
  const spec = JSON.parse('{"__proto__":{"view":"room"},"things":[{"__proto__":{"shape":"tower"},"shape":"__proto__","at":[0,0]},{"shape":"constructor","at":[1,1]},{"shape":"house","id":"__proto__","at":[0,0]},{"shape":"tree","on":"__proto__","at":[0,0]}]}');
  assert.equal(checkPlace(spec).length, 2);
  sound(placeScene(spec));
  assert.equal(Object.keys(Object.prototype).length, before);
  const many = { things: Array.from({ length: 5000 }, (_, i) => ({ shape: 'house', at: [i, 0], id: `h${i}`, on: `h${i + 1}`, repeat: { as: 'grid', count: 1e9, spread: [1e9, 1e9] } })), people: Array.from({ length: 5000 }, () => ({ at: [0, 0] })) };
  const scene = sound(placeScene(many));
  assert.ok(scene.people.length <= 5);
  assert.ok(Number(scene.glsl.match(/N_house = (\d+)/)[1]) <= 160);
  for (const nothing of [null, undefined, 7, 'x', [], {}, { things: [] }, { things: 'x' }]) {
    assert.ok(checkPlace(nothing).length > 0);
    assert.throws(() => placeScene(nothing), /nothing to draw/);
  }
  for (const nothing of [null, 7, 'x', [], {}]) { assert.ok(checkLook(nothing).length > 0); sound(portraitScene(nothing)); }
  // A circle of things that stand on each other ends.
  sound(placeScene({ things: [{ shape: 'house', id: 'a', on: 'b', at: [0, 0] }, { shape: 'house', id: 'b', on: 'a', at: [1, 0] }, { shape: 'tree', id: 'c', on: 'c', at: [2, 0] }] }));
});

test('every kind and form can be written', () => {
  for (const [shape, { forms = [undefined] }] of Object.entries(KIT)) {
    const scene = sound(placeScene({ view: 'far', things: forms.map((form, i) => ({ shape, form, at: [i * 3, 0, 0], to: [i * 3 + 2, 1, 0] })) }));
    assert.match(scene.glsl, new RegExp(`vec2 k_${shape}\\(`));
  }
});

test('a being has the head it is said to have, and an unknown head is refused', () => {
  const bodies = new Set();
  for (const head of LOOK.head) {
    const look = { head, body: 'coat', mood: 'calm', hangs: 'bell', hat: 'broad', neck: 'collar' };
    assert.deepEqual(checkLook(look), []);
    const scene = sound(portraitScene(look));
    assert.equal(scene.glsl.includes('152.'), head !== 'human', head);
    bodies.add(scene.glsl);
  }
  assert.equal(bodies.size, LOOK.head.length, 'every head is a different one');
  for (const head of ['unicorn', '__proto__', 'constructor', 'Bear', 7, EVIL]) {
    assert.equal(checkLook({ head, body: 'coat' }).length, 1);
    assert.equal(portraitScene({ head, body: 'coat' }).glsl, portraitScene({ body: 'coat' }).glsl, 'drawn as a human');
  }
  for (const traits of LOOK.traits) for (const head of ['human', 'goat', 'robot']) sound(portraitScene({ head, traits: [traits] }));
  for (const ears of LOOK.ears) for (const muzzle of LOOK.muzzle) sound(portraitScene({ head: 'mouse', ears, muzzle }));
});

test('every head is really there when it is computed', async (t) => {
  const jobs = LOOK.head.map((head) => ({ name: head, scene: portraitScene({ head, body: 'coat' }) }));
  const folder = mkdtempSync(join(tmpdir(), 'realmcraft-heads-')), draftsman = createDraftsman();
  try {
    const { failed } = await draftsman.draw(jobs, folder);
    if (failed.length === jobs.length && failed.every(({ reason }) => /launch|Executable|browser/i.test(reason))) return t.skip('no browser here');
    assert.deepEqual(failed, []);
    for (const { name } of jobs) {
      const data = gunzipSync(readFileSync(join(folder, `${name}.a.bin.gz`))), [, width, height] = new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + 12));
      const materials = 64 + width * height * 6 + 3; // depth and surface come first, the material is the fourth byte
      let seen = 0;
      for (let k = 0; k < width * height; k++) if (data[materials + 4 * k] === 152) seen++;
      if (name === 'human') assert.equal(seen, 0); else assert.ok(seen > 0.005 * width * height, `${name}: ${seen} points`);
    }
  } finally { await draftsman.close(); rmSync(folder, { recursive: true, force: true }); }
});

test('an adopted world shows its own drawings and gives way where one is missing', () => {
  assert.equal(picture({ world: 'meine-welt', step: 'world' }), 'tisch');
  adopt('meine-welt', { names: ['world'], base: '/drawings/meine-welt/' });
  const world = picture({ world: 'meine-welt', step: 'start' });
  assert.ok(!PICTURES.includes(world));
  for (const where of [{ step: 'stores' }, { step: 'gate' }, { step: 'cover' }, { situation: 'neu', where: 'inside' }, { person: 'odil' }]) assert.equal(picture({ world: 'meine-welt', ...where }), world);
  adopt('meine-welt', { names: ['world', 'inside', 'outside', 'odil'], base: '/drawings/meine-welt/' });
  const at = (moment) => picture({ world: 'meine-welt', ...moment }).split('/')[1];
  assert.equal(at({ step: 'end' }), 'world');
  assert.equal(at({ step: 'stores' }), 'inside');
  assert.equal(at({ step: 'gate' }), 'outside');
  assert.equal(at({ step: 'cover' }), 'outside');
  assert.equal(at({ step: 'night', situation: 'q_raid' }), 'outside');
  assert.equal(at({ step: 'result', situation: 'empty_shelf' }), 'inside');
  assert.equal(at({ step: 'result', phase: 'trial' }), 'outside');
  assert.equal(at({ situation: 'three_at_door' }), 'outside');
  assert.equal(at({ situation: 'half_ration' }), 'inside');
  assert.equal(at({ situation: 'neu', where: 'outside' }), 'outside');
  assert.equal(at({ situation: 'neu', where: 'inside' }), 'inside');
  assert.equal(at({ situation: 'neu' }), 'world');
  assert.equal(at({ person: 'odil', situation: 'neu' }), 'odil');
  assert.equal(at({ person: 'sanne' }), 'outside');
  // The same name after a change of the world is another drawing.
  const old = picture({ world: 'meine-welt', step: 'stores' });
  adopt('meine-welt', { names: ['world'], base: '/drawings/meine-welt/' });
  adopt('meine-welt', { names: ['world', 'inside'], base: '/drawings/meine-welt/' });
  assert.notEqual(picture({ world: 'meine-welt', step: 'stores' }), old);
  assert.equal(picture({ world: 'meine-welt', step: 'world' }), world);
});

test('the worlds that come with the game keep their drawings', () => {
  assert.equal(picture({ world: 'glocke', step: 'world' }), 'blatt');
  assert.equal(picture({ world: 'glocke', person: 'gela' }), 'gela');
  assert.equal(picture({ world: 'glocke', situation: 'q_raid', where: 'inside' }), 'ueberfall');
  assert.equal(picture({ world: 'zweite-luft', situation: 'empty_shelf' }), 'luft');
  assert.equal(picture({ world: 'unbekannt', step: 'gate' }), 'tuer');
});

test('the draftsman writes only files with plain names', async () => {
  const draftsman = createDraftsman();
  const out = await draftsman.draw(['../x', 'a/b', 'A', '', 'a.b'].map((name) => ({ name, scene: {} })), new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  assert.deepEqual(out.done, []);
  assert.equal(out.failed.length, 5);
  await draftsman.close();
  assert.equal((await draftsman.draw([{ name: 'a', scene: {} }], '.')).failed[0].reason, 'closed');
});
