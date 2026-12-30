// The AI harnesses that can lead the game. Each is started once for every request, without tools, settings or memory.
//   REALMCRAFT_HARNESS   claude or codex. Without it the first one found on this computer leads.
//   REALMCRAFT_COMMAND   any other program, as a JSON list like ["ollama","run","some-model"]. It reads one text and writes the answer.
//   REALMCRAFT_MODEL     the model, where the harness has several

import { existsSync, writeFileSync } from 'node:fs';
import { delimiter, isAbsolute, join } from 'node:path';

const WINDOWS = process.platform === 'win32';
/** The program itself. On Windows a .cmd file would need a shell, and no text may reach one. */
function find(name, ...inside) {
  if (isAbsolute(name)) return existsSync(name) ? name : undefined;
  for (const dir of (process.env.Path ?? process.env.PATH ?? '').split(delimiter)) {
    const exe = (WINDOWS ? [`${name}.exe`, ...inside] : [name]).map((f) => join(dir, f)).find(existsSync);
    if (exe) return exe;
  }
  return undefined;
}

// What Codex could do besides writing. A game needs none of it, and each description costs time.
const CODEX_OFF = ['shell_tool', 'unified_exec', 'apps', 'plugins', 'browser_use', 'computer_use', 'in_app_browser', 'image_generation', 'view_image', 'multi_agent', 'goals', 'hooks', 'skill_search', 'tool_suggest', 'sleep_tool', 'shell_snapshot', 'code_mode_host', 'workspace_dependencies'];
const model = () => process.env.REALMCRAFT_MODEL;
/** The prompt as a file. Windows starts no program whose arguments are longer than 32767 characters, and prompts with the rulebook come near that. */
const filed = (dir, prompt) => { const file = join(dir, 'instructions.md'); writeFileSync(file, prompt); return file; };
const parsed = (row) => { try { return JSON.parse(row); } catch { return {}; } };

/**
 * name      what people know it by
 * find      its program on this computer
 * args      { prompt, quick, dir } -> arguments. quick: somebody waits for the first word. dir: an empty folder of its own
 * input     the request as it is written to standard input
 * read      one line of its output -> { text }, { thinks }, { done } or { failed }
 * silent    it sends its answer in one piece, so silence says nothing
 * login     how one signs in
 */
const HARNESSES = {
  claude: {
    name: 'Claude Code', login: 'claude',
    find: () => find('claude', 'node_modules/@anthropic-ai/claude-code/bin/claude.exe'),
    args: ({ prompt, quick, dir }) => ['-p', '--model', model() || 'sonnet', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--system-prompt-file', filed(dir, prompt), '--input-format', 'stream-json', '--output-format', 'stream-json', '--include-partial-messages', '--verbose', ...(quick ? ['--effort', 'low'] : [])],
    env: { MAX_THINKING_TOKENS: '0' },
    input: (request) => JSON.stringify({ type: 'user', message: { role: 'user', content: request } }),
    read(row) {
      const m = parsed(row), kind = m.event?.delta?.type;
      if (kind === 'thinking_delta') return { thinks: true };
      if (kind === 'text_delta') return { text: m.event.delta.text };
      // What follows the message costs seconds and nobody reads it.
      if (m.event?.type === 'message_stop') return { done: true };
      return m.type === 'result' ? (m.is_error ? { failed: String(m.result) } : { done: true }) : {};
    },
  },
  codex: {
    name: 'Codex', login: 'codex login', silent: true,
    find: () => find('codex', ...['x64', 'arm64'].map((a) => `node_modules/@openai/codex/node_modules/@openai/codex-win32-${a}/vendor/${a === 'x64' ? 'x86_64' : 'aarch64'}-pc-windows-msvc/bin/codex.exe`)),
    args({ prompt, quick, dir }) {
      return ['exec', '--json', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config', '--ignore-rules', '-s', 'read-only', ...(model() ? ['-m', model()] : []), '-c', `model_instructions_file=${JSON.stringify(filed(dir, prompt))}`, '-c', `model_reasoning_effort="${quick ? 'low' : 'medium'}"`, ...CODEX_OFF.flatMap((f) => ['-c', `features.${f}=false`]), '-'];
    },
    input: (request) => request,
    read(row) {
      const m = parsed(row);
      if (m.type === 'item.completed' && m.item?.type === 'agent_message') return { text: m.item.text };
      if (m.type === 'turn.completed') return { done: true };
      return m.type === 'turn.failed' ? { failed: String(m.error?.message ?? 'failed') } : m.type ? { thinks: true } : {};
    },
  },
};

/** A program nobody here knows. It gets the prompt and the request as one text, and all it writes is the answer. */
function own(line) {
  const [program, ...rest] = JSON.parse(line);
  if (typeof program !== 'string' || rest.some((a) => typeof a !== 'string')) throw new Error('REALMCRAFT_COMMAND has to be a JSON list of texts, such as ["ollama","run","some-model"]');
  return { name: program, login: program, silent: true, plain: true, find: () => find(program), args: () => rest, input: (request, prompt) => `${prompt}\n\n# Input\n\n${request}`, read: (row) => ({ text: row }) };
}

/** The harness that leads: { exe, … } or, if none is there, one without exe. */
export function chosen() {
  const wish = process.env.REALMCRAFT_HARNESS;
  if (process.env.REALMCRAFT_COMMAND) { const h = own(process.env.REALMCRAFT_COMMAND); return { ...h, exe: h.find() }; }
  if (wish && !Object.hasOwn(HARNESSES, wish)) throw new Error(`REALMCRAFT_HARNESS knows ${Object.keys(HARNESSES).join(' and ')}. For any other program use REALMCRAFT_COMMAND.`);
  for (const h of wish ? [HARNESSES[wish]] : Object.values(HARNESSES)) { const exe = h.find(); if (exe) return { ...h, exe }; }
  return wish ? HARNESSES[wish] : { name: '' };
}
