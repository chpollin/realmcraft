// Serves this folder on this computer only: node serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' }, port = Number(process.argv[2]) || 4338;
createServer(async (q, r) => { const path = q.url.split('?')[0], file = path === '/' ? '/index.html' : path; if (!TYPE[extname(file)] || !/^(\/[a-z]+)+\.[a-z]+$/.test(file)) { r.statusCode = 404; return r.end(); } try { const data = await readFile(new URL(`.${file}`, import.meta.url)); r.setHeader('content-type', TYPE[extname(file)]); r.end(data); } catch { r.statusCode = 404; r.end(); } }).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
