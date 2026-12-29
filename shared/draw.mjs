// Computes the scenes of the drawings and keeps them in shared/public/drawing/cache/.
//   node shared/draw.mjs                 all scenes that are missing or older than their source
//   node shared/draw.mjs --all           all scenes
//   node shared/draw.mjs gela tor        only these
// The server draws the worlds of the player with createDraftsman().
// Needs an installed Chrome with a graphics card.
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { scenes } from './public/drawing/geometry/scenes.js';

const FOLDER = new URL('public/drawing/', import.meta.url);
const CACHE = new URL('cache/', FOLDER);
const [WIDTH, HEIGHT] = [1600, 900];
const AT_ONCE = 2; // the computer stays usable
// Vulkan prepares a scene in seconds, Direct3D needs up to two minutes for the same.
const BACKENDS = ['vulkan', 'd3d11'];
const IDLE = 4 * 60_000;
const LARGEST = 64 * 1024 * 1024;
const NAME = /^[a-z0-9]+$/;
// These build the worlds of the player. The bundled scenes do not depend on them.
const FOR_PLAYERS = ['heads.js', 'kit.js', 'looks.js', 'own.js'];

const PAGE = `<!doctype html><meta charset="utf-8"><title>drawing</title><script type="module">
import { compute } from '/geometry/engine.js';
window.draw = async (scene, ticket) => {
  try {
    const answer = await fetch('/save/' + ticket, { method: 'POST', body: await compute(scene, ${WIDTH}, ${HEIGHT}) });
    return answer.ok ? null : 'not saved';
  } catch (error) { return error.message; }
};
</script>`;

/** Serves the engine to the computing page and takes the result. A result is only taken with the ticket of a job that is waiting for it, so no other page can bring one. */
async function serve() {
  const waiting = new Map();
  const server = createServer(async (request, response) => {
    const path = request.url.split('?')[0];
    try {
      if (request.method === 'POST') {
        const ticket = path.replace('/save/', ''), take = waiting.get(ticket);
        if (!take) { response.statusCode = 403; return response.end(); }
        waiting.delete(ticket);
        const parts = [];
        let size = 0;
        for await (const part of request) { size += part.length; if (size > LARGEST) throw new Error('too large'); parts.push(part); }
        take(Buffer.concat(parts));
        response.end();
      } else if (path === '/') {
        response.setHeader('content-type', 'text/html');
        response.end(PAGE);
      } else if (/^\/geometry\/[a-z]+\.js$/.test(path)) {
        response.setHeader('content-type', 'text/javascript');
        response.end(await readFile(new URL(`.${path}`, FOLDER)));
      } else {
        response.statusCode = 404;
        response.end();
      }
    } catch (error) {
      response.statusCode = 500;
      response.end(error.message);
    }
  });
  await new Promise((done, failed) => { server.once('error', failed); server.listen(0, '127.0.0.1', done); });
  return { waiting, port: server.address().port, close: () => { server.close(); server.closeAllConnections(); } };
}

async function launch(backend) {
  const { chromium } = await import('@playwright/test');
  return chromium.launch({ channel: 'chrome', args: [`--use-angle=${backend}`, '--ignore-gpu-blocklist', '--enable-gpu'] });
}

/** Computes one scene and writes it to folder/name.a.bin.gz. Resolves to null or to the reason why not. */
async function computeOne(browser, server, { name, scene }, folder, longest) {
  const ticket = randomUUID();
  let page, data = null, timer;
  server.waiting.set(ticket, (body) => { data = body; });
  try {
    page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.port}/`);
    await page.waitForFunction(() => window.draw);
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`not ready after ${longest / 1000} s`)), longest); });
    const reason = await Promise.race([page.evaluate(([s, t]) => window.draw(s, t), [JSON.parse(JSON.stringify(scene)), ticket]), late]);
    if (reason || !data) return reason ?? 'no data';
    const file = join(folder, `${name}.a.bin.gz`), part = join(folder, `${name}.${ticket}.part`);
    await writeFile(part, await promisify(gzip)(data, { level: 9 }));
    await rename(part, file);
    return null;
  } catch (error) {
    return error.message;
  } finally {
    clearTimeout(timer);
    server.waiting.delete(ticket);
    await page?.close().catch(() => {});
  }
}

/**
 * Draws while the game runs. draw([{ name, scene }], folder) writes folder/name.a.bin.gz and resolves to
 * { done: [name], failed: [{ name, reason }] }. The browser starts with the first drawing and ends after some idle minutes.
 */
export function createDraftsman() {
  const browsers = new Map();
  const queue = [];
  let server = null, busy = 0, first = 0, rest = null, closed = false;

  const browserFor = (backend) => {
    if (!browsers.has(backend)) browsers.set(backend, launch(backend).then((b) => { b.on('disconnected', () => browsers.delete(backend)); return b; }, (error) => { browsers.delete(backend); throw error; }));
    return browsers.get(backend);
  };

  async function stop() {
    clearTimeout(rest);
    const open = [...browsers.values()], old = server;
    browsers.clear();
    server = null;
    await Promise.all(open.map((b) => b.then((x) => x.close(), () => {})));
    (await old?.catch(() => null))?.close();
  }

  async function one(job, folder) {
    if (!NAME.test(job.name)) return 'not a name for a drawing';
    let reason = 'closed';
    for (let i = first; i < BACKENDS.length && !closed; i++) {
      try {
        server ??= serve();
        reason = await computeOne(await browserFor(BACKENDS[i]), await server, job, folder, i ? 150_000 : 40_000);
      } catch (error) { reason = error.message; }
      if (!reason) { first = i; return null; } // the computer stays with what works on it
    }
    return reason;
  }

  function next() {
    while (busy < AT_ONCE && queue.length) {
      const { job, folder, ok } = queue.shift();
      clearTimeout(rest);
      busy++;
      one(job, folder).then(ok, (error) => ok(error.message)).finally(() => {
        busy--;
        if (queue.length) next();
        else if (!busy && !closed) { rest = setTimeout(stop, IDLE); rest.unref(); }
      });
    }
  }

  async function draw(jobs, folder) {
    await mkdir(folder, { recursive: true });
    const reasons = await Promise.all(jobs.map((job) => (closed ? 'closed' : new Promise((ok) => { queue.push({ job, folder, ok }); next(); }))));
    const out = { done: [], failed: [] };
    jobs.forEach(({ name }, i) => { if (reasons[i]) out.failed.push({ name, reason: reasons[i] }); else out.done.push(name); });
    return out;
  }

  async function close() {
    closed = true;
    for (const { ok } of queue.splice(0)) ok('closed');
    await stop();
  }

  return { draw, close };
}

async function wanted(words) {
  const names = words.filter((w) => !w.startsWith('-'));
  const unknown = names.filter((n) => !scenes[n]);
  if (unknown.length) throw new Error(`No scene named ${unknown.join(', ')}. There are ${Object.keys(scenes).join(', ')}.`);
  if (names.length) return names;
  if (words.includes('--all')) return Object.keys(scenes);
  const geometry = new URL('geometry/', FOLDER);
  const files = (await readdir(geometry)).filter((f) => !FOR_PLAYERS.includes(f));
  const changed = Math.max(...(await Promise.all(files.map((f) => stat(new URL(f, geometry))))).map((s) => s.mtimeMs));
  const old = await Promise.all(Object.keys(scenes).map((n) => stat(new URL(`${n}.a.bin.gz`, CACHE)).then((s) => s.mtimeMs < changed, () => true)));
  return Object.keys(scenes).filter((_, i) => old[i]);
}

async function main() {
  await mkdir(CACHE, { recursive: true });
  let left = await wanted(process.argv.slice(2));
  if (!left.length) return console.log('All drawings are up to date.');
  const server = await serve();
  try {
    for (const backend of BACKENDS) {
      const browser = await launch(backend);
      const queue = [...left];
      left = [];
      await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        while (queue.length) {
          const name = queue.shift(), start = Date.now();
          const reason = await computeOne(browser, server, { name, scene: scenes[name] }, fileURLToPath(CACHE), 280_000);
          if (reason) left.push(name);
          console.log(`${name.padEnd(16)} ${((Date.now() - start) / 1000).toFixed(1)} s${reason ? `  ${backend}: ${reason.slice(0, 900)}` : ''}`);
        }
      }));
      await browser.close();
      if (!left.length || process.argv.includes('--fast')) break;
    }
  } finally {
    server.close();
  }
  if (left.length) {
    console.error(`Not computed: ${left.join(', ')}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href.toLowerCase() === import.meta.url.toLowerCase()) await main();
