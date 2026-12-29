// The website is complete, and its worlds follow from their sentence.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { YEARS, world } from '../../shared/public/drawing/land.js';

const root = new URL('../../', import.meta.url), text = (f) => readFileSync(new URL(f, root), 'utf8');

test('every file the page asks for is there, and the start prompt leads to START.md', () => {
  const page = text('site/index.html');
  for (const [, file] of page.matchAll(/(?:src|href)="([^":#]+)"/g)) assert.ok(file === 'LICENSE' || existsSync(new URL(`site/${file}`, root)), file);
  assert.match(page, /id="prompt">[^<]*github\.com\/chpollin\/realmcraft[^<]*START\.md/);
  assert.ok(existsSync(new URL('START.md', root)));
  // The drawing program lies elsewhere, so the workflow has to bring it.
  assert.match(text('.github/workflows/pages.yml'), /cp site\/\* shared\/public\/drawing\/\{pencil,land,living\}\.js/);
});

test('a sentence decides the land, always in the same way, and each world makes laws', () => {
  const a = world('Ein Leuchtturm auf einer Insel, wo die Toten mitstimmen.'), b = world('Ein Leuchtturm auf einer Insel, wo die Toten mitstimmen.');
  assert.deepEqual([a.land, a.mark, a.events], ['island', 'tower', b.events]);
  assert.deepEqual(a.built, b.built);
  for (const s of ['', '一座会走路的城市', 'A dome on Mars.']) {
    const w = world(s);
    assert.ok(w.events.length > 1 && w.events.every((e) => e.year < YEARS && e.deed && e.law), s);
    assert.ok(w.built.some((v, i) => i % 4 === 1 && v < 999), `${s} has no town`);
    assert.ok(w.ground.every(Number.isFinite) && w.built.every(Number.isFinite), s);
  }
});
