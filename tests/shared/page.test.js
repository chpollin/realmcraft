// What the page derives by itself: the colours of a style, the signs and the sounds of a place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { colours } from '../../shared/public/js/look.js';
import { KIND } from '../../shared/public/js/icon.js';
import { KINDS } from '../../realm/core/things.js';

test('a loss is red on every paper, also where the accent of the world is green', () => {
  for (const paper of [[.957, .943, .91], [.16, .18, .17], [.03, .07, .1], [.78, .77, .7]]) {
    const [r, g, b] = colours({ paper, accent: [.68, .85, .2] }).loss;
    assert.ok(r > g + .15 && r > b + .15, `${paper} gives ${[r, g, b]}`);
  }
});

test('every kind of thing on the leaf has a sign', () => {
  for (const kind of Object.keys(KINDS)) assert.ok(KIND[kind], kind);
});

test('the words of a scene decide what is heard, at most two layers and never nothing', async () => {
  globalThis.addEventListener = () => {}; globalThis.document = { addEventListener() {} };
  const { LAYERS, layersFor } = await import('../../shared/public/js/sound.js');
  assert.deepEqual(layersFor('Im Moor steht braunes Wasser am Steg.'), ['water', 'wood']);
  assert.deepEqual(layersFor('Ein Zimmer.'), ['wind']);
  for (const name of layersFor('Feuer, Wasser, Wald, Sturm und eine Kuppel')) assert.ok(LAYERS[name], name);
  assert.equal(layersFor('Feuer, Wasser, Wald, Sturm und eine Kuppel').length, 2);
});

test('every sign a page names is drawn', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const drawn = new Set([...readFileSync(new URL('../../shared/public/js/icon.js', import.meta.url), 'utf8').matchAll(/^ {2}(\w+): '/gm)].map((m) => m[1])), missing = [];
  for (const folder of ['../../shared/public/js/', '../../realm/public/js/']) for (const f of readdirSync(new URL(folder, import.meta.url)).filter((x) => x.endsWith('.js'))) {
    for (const [, name] of readFileSync(new URL(folder + f, import.meta.url), 'utf8').matchAll(/(?:\bsign: |\bicon\()'(\w+)'/g)) if (!drawn.has(name)) missing.push(`${f}: ${name}`);
  }
  assert.ok(drawn.size > 20); assert.deepEqual(missing, []);
});
