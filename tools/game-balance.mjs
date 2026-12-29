// Plays many games with simulated attitudes, one worker per world and attitude,
// and prints how they differ. `versucht` counts rounds in which the deed the
// attitude would prefer breaks one of its own customs, `gebeugt` those in which
// the custom then changed the deed.
//   node tools/game-balance.mjs [seeds]
import { readFileSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { found, act, weigh, Refusal } from '../game/core/game.js';
import { STYLES, choose } from '../game/core/bot.js';

const dir = new URL('../game/worlds/', import.meta.url);

function measure({ file, style, seeds }) {
  const world = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
  const r = { style, title: world.title, ends: {}, customs: {}, rounds: 0, stay: 0, born: 0, broken: 0, tempted: 0, bent: 0 };
  for (let seed = 1; seed <= seeds; seed++) {
    let s = found(world, { seed });
    while (s.phase !== 'end') {
      const deed = choose(s, style);
      if (style !== 'idle' && s.customs.some((c) => !c.broken)) {
        const wish = choose(s, style, true);
        let breaks = 0;
        try { breaks = weigh(s, wish).breaks.length; } catch (err) { if (!(err instanceof Refusal)) throw err; }
        if (breaks) { r.tempted++; if (JSON.stringify(wish) !== JSON.stringify(deed)) r.bent++; }
      }
      s = act(s, { ...deed, override: true }, style).state;
    }
    const e = s.ending;
    const k = e.kind === 'zerbricht' ? `zerbricht: ${e.why.split(' ').slice(0, 5).join(' ')}` : e.kind;
    r.ends[k] = (r.ends[k] ?? 0) + 1;
    r.rounds += s.history.length; r.stay += e.stay; r.born += s.customs.length; r.broken += s.customs.filter((c) => c.broken).length;
    for (const c of s.customs) r.customs[c.name] = (r.customs[c.name] ?? 0) + 1;
  }
  for (const k of ['rounds', 'stay', 'born', 'broken', 'tempted', 'bent']) r[k] = Number((r[k] / seeds).toFixed(1));
  return r;
}

if (!isMainThread) parentPort.postMessage(measure(workerData));
else {
  const seeds = Number(process.argv[2] ?? 20);
  const jobs = readdirSync(dir).flatMap((file) => Object.keys(STYLES).map((style) => ({ file, style, seeds })));
  const results = [];
  const queue = jobs.map((j, i) => [j, i]);
  // Half the cores, so the machine stays usable.
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [job, i] = next;
      results[i] = await new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: job }).on('message', ok).on('error', no));
    }
  }));
  let title = '';
  for (const r of results) {
    if (r.title !== title) console.log(`\n${title = r.title}`);
    console.log(`${r.style.padEnd(8)} Runden ${r.rounds}  bleiben ${r.stay}  Bräuche ${r.born}, zerbrochen ${r.broken}  versucht ${r.tempted}, gebeugt ${r.bent}  ${Object.entries(r.ends).map(([k, n]) => `${k} ${n}`).join(' | ')}`);
    console.log(`         ${Object.entries(r.customs).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([n, c]) => `${n} ${c}`).join(', ')}`);
  }
}
