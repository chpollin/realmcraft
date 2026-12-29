// In a file of its own, because it plays whole games and runs beside the others.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { found } from '../../game/core/game.js';
import { playOut, STYLES } from '../../game/core/bot.js';

const WORLD = JSON.parse(readFileSync(new URL('../../game/worlds/mitschrift.json', import.meta.url), 'utf8'));

test('doing nothing always fails, and attitudes lead to different customs', () => {
  const laws = {};
  for (const style of ['idle', 'open', 'hard', 'circle']) {
    laws[style] = new Set();
    for (let seed = 1; seed <= 3; seed++) {
      const s = playOut(found(WORLD, { seed }), style);
      if (style === 'idle') assert.equal(s.ending.kind, 'zerbricht');
      for (const c of s.customs) laws[style].add(c.id);
    }
  }
  assert.ok([...laws.hard].some((x) => !laws.open.has(x)));
  assert.ok(laws.circle.has('kreis') && !laws.hard.has('kreis'));
  assert.equal(Object.keys(STYLES).length, 8);
});
