// What both versions of the browser game need from HTTP: only this computer, only this page, only the files of the page.

import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LlmError, createLlm } from './llm.mjs';
import { speaking } from './languages.mjs';
import { tr } from './public/js/say.js';

const HOST = '127.0.0.1';
const BODY = 65_536; // a long talk about a world goes along as a whole
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.bin': 'application/octet-stream', '.gz': 'application/gzip',
};
const CODE = ['.html', '.js', '.css', '.json'];
const HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin', 'Cross-Origin-Opener-Policy': 'same-origin',
};

export class Bad extends Error { constructor(status, message) { super(message); this.status = status; } }

const answer = (res, status, body) => { res.writeHead(status, { ...HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

/** Another page in the same browser must not reach the game, also not through a name that points to this computer. */
function checkOrigin(req) {
  const { port } = req.socket.address();
  const hosts = [`${HOST}:${port}`, `localhost:${port}`];
  if (!hosts.includes(req.headers.host)) throw new Bad(403, 'Diese Adresse gehört nicht zum Spiel.');
  const { origin } = req.headers;
  if (origin !== undefined && origin !== `http://${req.headers.host}`) throw new Bad(403, 'Diese Seite darf das Spiel nicht bedienen.');
  if (['cross-site', 'same-site'].includes(req.headers['sec-fetch-site']) && req.headers['sec-fetch-mode'] !== 'navigate') throw new Bad(403, 'Diese Seite darf das Spiel nicht bedienen.');
}

async function readBody(req) {
  if (!/^application\/json\s*(;|$)/i.test(req.headers['content-type'] ?? '')) throw new Bad(415, 'Erwartet wird application/json.');
  const parts = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > BODY) throw new Bad(413, tr`Das ist zu viel auf einmal.`);
    parts.push(part);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw new Bad(400, 'Die Anfrage ist kein gültiges JSON.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Bad(400, 'Die Anfrage ist kein Objekt.');
  return body;
}

/** publics: the folders of the page, the first that has the file serves it. drawings: finds the file of a drawing of the player's world. */
async function serveFile(req, res, pathname, { publics, drawings }) {
  let path;
  try { path = decodeURIComponent(pathname); } catch { throw new Bad(400, 'Die Adresse ist ungültig.'); }
  // The drawings of the player's worlds lie beside the games. Nothing else of that folder is served.
  const [, world, drawing] = path.match(/^\/drawings\/([^/]+)\/([a-z0-9]+)\.a\.bin$/) ?? [];
  if (world && /^[a-z0-9][a-z0-9-]{0,45}$/.test(world)) return sendFile(req, res, join(drawings, world, `${drawing}.a.bin`), '.bin');
  // The streets and photographs of a world that lies at a real place.
  const [, at, name, kind] = path.match(/^\/drawings\/([a-z0-9][a-z0-9-]{0,45})\/([a-z0-9]+)(\.json|\.jpg)$/) ?? [];
  if (at && (kind === '.jpg' || name === 'land')) return sendFile(req, res, join(drawings, at, name + kind), kind);
  if (path.endsWith('/')) path += 'index.html';
  // No hidden files, no drive letters or streams, nothing above the folder.
  if (/[\0\\:]|\/\./.test(path)) throw new Bad(404, 'Das gibt es hier nicht.');
  if (!TYPES[extname(path)]) throw new Bad(404, 'Das gibt es hier nicht.');
  for (const [i, folder] of publics.entries()) {
    const file = normalize(join(folder, path));
    if (!file.startsWith(folder + sep)) throw new Bad(404, 'Das gibt es hier nicht.');
    if (i === publics.length - 1 || await stat(file).then((x) => x.isFile(), () => false)) return sendFile(req, res, file, extname(file));
  }
}

async function sendFile(req, res, file, kind) {
  const type = TYPES[kind];
  const isFile = (f) => stat(f).then((x) => (x.isFile() ? x : null), () => null);
  let found = file;
  let info = await isFile(file);
  if (!info && kind === '.bin') { found = `${file}.gz`; info = await isFile(found); }
  if (!info) throw new Bad(404, 'Das gibt es hier nicht.');
  const tag = `"${info.size.toString(36)}-${Math.round(info.mtimeMs).toString(36)}"`;
  const headers = { ...HEADERS, 'Content-Type': type, 'Content-Length': info.size, ...(CODE.includes(kind) ? { 'Cache-Control': 'no-store' } : { 'Cache-Control': 'no-cache', ETag: tag }), ...(found !== file ? { 'Content-Encoding': 'gzip' } : {}) };
  if (!CODE.includes(kind) && req.headers['if-none-match'] === tag) { delete headers['Content-Length']; res.writeHead(304, headers); res.end(); return; }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  createReadStream(found).on('error', () => res.destroy()).pipe(res);
}

/** Sends a text while it is being written. What goes wrong before the first word is still a proper answer. */
async function serveText(res, text) {
  const parts = text[Symbol.asyncIterator]();
  let next = await parts.next();
  res.writeHead(200, { ...HEADERS, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  for (; !next.done && !res.destroyed; next = await parts.next()) res.write(next.value);
  if (!next.done) await parts.return?.();
  res.end();
}

/** What went wrong, as an answer. */
function fail(res, err, Refused) {
  if (err instanceof Refused) answer(res, 200, { refused: err.message, ...err.more });
  else if (err instanceof Bad) answer(res, err.status, { error: err.message });
  else if (err instanceof LlmError) answer(res, 503, { error: err.message });
  else { console.error(err); answer(res, 500, { error: tr`Im Spiel ist etwas schiefgegangen. Gespeichert ist, was davor geschah. Bitte noch einmal versuchen.` }); }
}

/** Listens on this computer only. Refused is what the rules of the game say, everything else is a failure. */
async function listen(handle, port, Refused) {
  const server = createServer((req, res) => {
    handle(req, res).catch((err) => {
      if (res.headersSent) { res.destroy(); return; }
      fail(res, err, Refused);
    });
  });
  await new Promise((ok, no) => { server.once('error', no); server.listen(port, HOST, ok); });
  return { url: `http://${HOST}:${server.address().port}/`, close: async () => { server.closeAllConnections(); await new Promise((ok) => { server.close(ok); }); } };
}

/**
 * Starts a version of the game on a port. Port 0 takes a free one, as the tests do.
 *   kit      what it asks of the LLM, see llm.mjs
 *   pages    its folders for the page, the first that has a file serves it
 *   worlds   the folder in which its worlds and their drawings lie
 *   table    (llm, { artist }) => the table, whose methods are the commands
 *   Refused  the error in which its rules say no
 *   text     commands whose answer is a text written while people read
 *   post     commands that change something
 *   get      name of a command => (query, table) => answer, or { spoken: text } for one that is written while people read
 */
export async function open({ kit, pages, worlds, table: create, Refused, text, post, get }, port) {
  const llm = await createLlm(kit);
  // Tests and machines without a browser play without drawings of their own.
  const artist = process.env.REALMCRAFT_LLM === 'fake' ? null : await import('./artist.mjs').then((m) => m.createArtist(llm, worlds), (err) => { console.error(`no drawings for new worlds: ${err.message}`); return null; });
  const table = create(llm, { artist });
  const files = { publics: pages.map((p) => fileURLToPath(p)), drawings: worlds };

  async function handle(req, res) {
    checkOrigin(req);
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (!url.pathname.startsWith('/api/')) {
      if (!['GET', 'HEAD'].includes(req.method)) throw new Bad(405, 'Das geht hier nicht.');
      return serveFile(req, res, url.pathname, files);
    }
    const command = url.pathname.match(/^\/api\/([a-z]+)$/)?.[1];
    const known = req.method === 'POST' ? text.includes(command) || post.includes(command) : req.method === 'GET' && Object.hasOwn(get, command);
    if (!known) throw new Bad(404, 'Diesen Befehl gibt es nicht.');
    const input = req.method === 'POST' ? await readBody(req) : Object.fromEntries(url.searchParams);
    // What is asked for in a game is answered in the language of its world, anything else in that of the page.
    return speaking(table.bookFor?.({ language: req.headers['x-language'], id: input.id, game: input.game }), async () => {
      try {
        if (req.method === 'POST' && text.includes(command)) return await serveText(res, table[command](input));
        const got = await (req.method === 'POST' ? table[command](input) : get[command](input, table));
        return got?.spoken ? await serveText(res, got.spoken) : answer(res, 200, got);
      } catch (err) { if (res.headersSent) throw err; fail(res, err, Refused); }
    });
  }

  const { url, close } = await listen(handle, port, Refused);
  return { url, close: async () => { llm.close(); await artist?.close(); await close(); }, llm, artist };
}

/** Runs a game from the command line until somebody ends it. */
export async function runServer(serve, port) {
  try {
    const game = await serve({ port });
    console.log(`RealmCraft: ${game.url}\n${game.llm.status().ready ? 'Open this address in a browser.' : 'No AI harness was found on this computer. The game needs Claude Code, Codex or another one, installed and signed in.'}\nStop with Ctrl+C.`);
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, async () => { game.llm.close(); await game.artist?.close(); process.exit(0); });
    process.on('exit', () => game.llm.close());
  } catch (err) {
    console.error(err.code === 'EADDRINUSE' ? `Port ${port} is in use. Is the game running already? Otherwise set REALMCRAFT_PLAY_PORT.` : err);
    process.exitCode = 1;
  }
}
