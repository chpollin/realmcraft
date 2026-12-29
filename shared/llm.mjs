// The LLM is reached through an AI harness of the person who starts the server (harness.mjs). Every call is
// a process of its own without tools, settings or memory, so nothing of one call
// is known to the next. Starting one takes seconds, therefore a few wait ready
// with their system prompt and read the request from standard input.

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AsyncResource } from 'node:async_hooks';
import { chosen } from './harness.mjs';
import { inTheirs } from './languages.mjs';
import { zeros } from './public/js/readable.js';
import { language, tr } from './public/js/say.js';

/** The call failed for good. The message is for the people at the screen. */
export class LlmError extends Error {}

// People wait for these. The model thinks before it writes and cannot be kept
// from it, but a low effort and a request for haste halve the time to the first word.
const HASTE = '\n\nSchreib die Antwort sofort hin, ohne vorher zu überlegen, zu entwerfen oder zu prüfen.';
// Making a world takes five at once, and people play meanwhile.
const PARALLEL = 9;
// A call that has written nothing for this long is given up.
const SILENCE = 30_000;
const SILENCE_LARGE = 75_000;
const LONGEST = 90_000;
// A harness that answers in one piece is given this time in any case.
const PATIENCE = 180_000;
const LONGEST_LARGE = 240_000;
const OLD = 15 * 60_000;

/** folders: where prompts are looked for, the first that has one gives it. parts: what stands for {{NAME}}. */
export const promptOf = (task, { folders, parts }) => readFileSync(folders.map((f) => new URL(`${task}.md`, f)).find(existsSync), 'utf8').replace(/\{\{([A-Z]+)\}\}/g, (_, k) => parts[k]).trim();

/** The JSON object in an answer, also when it stands in a fence. */
export function parseAnswer(t) {
  const value = JSON.parse(zeros(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)));
  if (!value || typeof value !== 'object') throw new Error('no object');
  return value;
}

/**
 * kit: what a version of the game asks for.
 *   folders, parts   its prompts and the parts they share
 *   tasks            the names of its prompts
 *   large            tasks that may think for long
 *   unhurried        tasks whose first word nobody waits for
 *   fakes            the module with fixed answers for tests
 */
export async function createLlm(kit) {
  const { tasks: TASKS, large: LARGE, unhurried: UNHURRIED, fakes } = kit;
  if (process.env.REALMCRAFT_LLM === 'fake') { const { fake } = await import(fakes); return fake(); }
  const harness = chosen(), { exe } = harness;
  const prompts = Object.fromEntries(TASKS.map((t) => [t, promptOf(t, kit)]));
  // A process that waits ready knows its prompt already, so there is one for each task in each language.
  const slot = (task) => `${language().id} ${task}`, promptFor = (task) => (task === 'translate' ? prompts[task] : inTheirs(prompts[task])) + (UNHURRIED.includes(task) ? '' : HASTE);
  // An empty folder, so that no instructions of a project are read.
  const cwd = mkdtempSync(join(tmpdir(), 'realmcraft-llm-'));
  const idle = new Map();
  const all = new Set();
  const queue = [];
  let busy = 0;
  let lastUse = 0;
  let closed = false;
  // What is wrong, said in the language of whoever asks.
  let trouble = exe ? null : () => tr`Auf diesem Computer wurde kein AI Harness gefunden. Das Spiel braucht Claude Code, Codex oder einen anderen, der in REALMCRAFT_COMMAND steht.`;

  function launch(task) {
    const quick = !UNHURRIED.includes(task), prompt = promptFor(task);
    const child = spawn(exe, harness.args({ prompt, quick, dir: mkdtempSync(join(cwd, 'call-')) }), { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, ...harness.env } });
    const p = { child, prompt, born: Date.now(), dead: false }, mine = slot(task);
    all.add(p);
    const gone = () => { p.dead = true; all.delete(p); if (idle.get(mine) === p) idle.delete(mine); };
    child.on('error', gone);
    child.on('exit', gone);
    child.stdin.on('error', () => {});
    return p;
  }

  /** Keeps one process ready for each of these tasks. */
  function warm(tasks) {
    if (!exe || closed) return;
    for (const task of tasks) if (!idle.has(slot(task))) idle.set(slot(task), Object.assign(launch(task), { again: AsyncResource.bind(() => warm([task])) }));
  }

  const watch = setInterval(() => {
    for (const [key, p] of idle) if (Date.now() - p.born > OLD) { idle.delete(key); p.child.kill(); if (Date.now() - lastUse < OLD) p.again(); }
  }, 60_000);
  watch.unref();

  function take(task) {
    const p = idle.get(slot(task));
    idle.delete(slot(task));
    // One that was ready before is wanted again.
    if (p) setTimeout(() => warm([task]), 200).unref();
    return p && !p.dead ? p : launch(task);
  }

  /** One request. Text comes as it is written, and the process ends with the last word. */
  async function* attempt(task, input) {
    const p = take(task);
    const parts = [];
    let wake = () => {};
    let over = null;
    const finish = (err) => { over ??= { err }; wake(); };
    let silence;
    const heard = () => { clearTimeout(silence); silence = harness.silent ? undefined : setTimeout(() => finish(new Error('silence')), LARGE.includes(task) ? SILENCE_LARGE : SILENCE); };
    const longest = setTimeout(() => finish(new Error('too long')), LARGE.includes(task) ? LONGEST_LARGE : harness.silent ? PATIENCE : LONGEST);
    let rest = '';
    p.child.stdout.setEncoding('utf8');
    const digest = ({ text, thinks, done, failed }) => {
      // In a large task a long time of thinking is no silence.
      if (text) { heard(); parts.push(text); wake(); } else if (thinks && LARGE.includes(task)) heard();
      if (failed) finish(new Error(failed)); else if (done) finish();
    };
    p.child.stdout.on('data', (d) => {
      if (harness.plain) return digest(harness.read(d));
      rest += d;
      const rows = rest.split('\n');
      rest = rows.pop();
      for (const row of rows) digest(harness.read(row));
    });
    p.child.on('error', finish);
    p.child.on('close', (code) => finish(harness.plain && code === 0 ? undefined : new Error('the process ended')));
    heard();
    p.child.stdin.end(`${harness.input(JSON.stringify(input), p.prompt)}\n`);
    try {
      for (;;) {
        if (parts.length) yield parts.splice(0).join('');
        else if (over) { if (over.err) throw over.err; return; }
        else await new Promise((ok) => { wake = ok; });
      }
    } finally {
      clearTimeout(silence);
      clearTimeout(longest);
      p.child.kill();
    }
  }

  function explain(err) {
    if (/log ?in|api key|auth|credential|401/i.test(err.message)) trouble = () => tr`${harness.name} ist nicht angemeldet. In einem Terminal „${harness.login}“ ausführen und sich anmelden, dann geht es hier weiter.`;
    else if (/limit|429|quota/i.test(err.message)) trouble = () => tr`${harness.name} antwortet gerade nicht, weil das Kontingent erreicht ist. Das Spiel ist gespeichert und lässt sich später fortsetzen.`;
    else return new LlmError(tr`Die Spielleitung hat nicht geantwortet. Das Spiel ist gespeichert. Bitte noch einmal versuchen.`);
    return new LlmError(trouble());
  }

  async function* stream(task, input) {
    if (!exe || closed) throw new LlmError(trouble?.() ?? tr`Das Spiel wird gerade beendet.`);
    lastUse = Date.now();
    if (busy >= PARALLEL) await new Promise((ok) => { queue.push(ok); }); else busy++;
    try {
      for (let again = false; ; again = true) {
        let begun = false;
        try {
          for await (const part of attempt(task, input)) { begun = true; yield part; }
          if (!begun) throw new Error('empty answer');
          trouble = null;
          return;
        } catch (err) {
          // What has been shown is not written a second time.
          if (begun || again || closed) throw explain(err);
        }
      }
    } finally { const next = queue.shift(); if (next) next(); else busy--; }
  }

  async function json(task, input) {
    for (let again = false; ; again = true) {
      let t = '';
      for await (const part of stream(task, input)) t += part;
      try { return parseAnswer(t); } catch { if (again) throw new LlmError(tr`Das war nicht zu verstehen. Bitte noch einmal mit anderen Worten sagen.`); }
    }
  }

  function close() {
    if (closed) return;
    closed = true;
    clearInterval(watch);
    for (const p of all) p.child.kill();
    // On Windows the folder stays in use until the processes are gone. An empty one that is left does no harm.
    try { rmSync(cwd, { recursive: true, force: true }); } catch { /* left to the system */ }
  }

  const status = () => ({ ready: !trouble, note: trouble?.() ?? tr`${harness.name} leitet das Spiel.` });
  return { json, stream, warm, close, status };
}
