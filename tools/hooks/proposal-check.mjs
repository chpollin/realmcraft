// PostToolUse check of the game harness (knowledge/agents-harness.md). When a tool has
// written campaigns/<cid>/agents/proposals/<proposalId>.json, the proposal is
// validated with validateProposal against its task, the campaign state and
// the world package. Ingest runs that validator first and then the kernel
// checks the hook never runs (orders preview, candidate limits, destiny offer
// preconditions, features on a tile), so a pass here is not an ingest verdict. On failure the hook exits
// 2 and names the issues on stderr, which Claude Code hands back to the
// writing agent so it corrects the file in the same run. On success it marks
// the proposal items as pending in status.json and hands the budget per item
// and the warnings back as additional context; the verdict that counts is
// the one ingest records. Both outputs carry the budget breakdown, because
// the agents have no shell for `node engine/cli.mjs validate`.
//
// Every other event exits 0 without output.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { campaignRel, canonPath, findTask, itemTitle, proposalOf, readHookInput, readJsonFile, rootDir, stepIdOf } from '../harness/lib.mjs';

const MAX_LISTED = 12;
const PROPOSAL_TOOLS = new Set(['Write', 'Edit', 'MultiEdit']);

const input = await readHookInput();
const target = input?.tool_input?.file_path;
// The same root-bound reading of the path as guard-state, so the check runs on exactly the proposal writes the guard admits.
const root = input && PROPOSAL_TOOLS.has(input.tool_name) && typeof target === 'string' && target ? canonPath(rootDir(input)) : null;
const loc = root ? campaignRel(canonPath(target, input.cwd), root) : null;
const pid = proposalOf(loc);
if (!pid) process.exit(0);
const dir = `${root}/campaigns/${loc.cid}`;

function fail(lines) {
  process.stderr.write(`${[`RealmCraft: proposal ${pid} is not valid. Correct ${loc.rest} and write it again.`, ...lines].join('\n')}\n`);
  process.exit(2);
}

const file = `${dir}/${loc.rest}`;
let proposal;
try {
  proposal = JSON.parse(readFileSync(file, 'utf8'));
} catch (err) {
  fail([`- the file is not valid JSON: ${err.message}`]);
}

const task = findTask(dir, pid);
if (!task) fail([`- no task under agents/tasks/ names respondAs.proposalId "${pid}"; write exactly the path given in your task`]);

const { validateProposal } = await import('../../engine/content/validate.js');
const { createLibrary } = await import('../../engine/content/library.js');
const state = readJsonFile(`${dir}/state.json`, null);
// The world package as the CLI pins it: world.lock.json names its folder
// (relative to the root or absolute), else welten/<id> under the root, else
// the repository's welten/ (the CLI's own fallback).
const lock = readJsonFile(`${dir}/world.lock.json`, null);
const worldId = lock?.id ?? state?.campaign?.world?.id;
const worldDirs = [
  lock?.worldDir && (/^([a-zA-Z]:)?[\\/]/.test(lock.worldDir) ? lock.worldDir : `${root}/${lock.worldDir}`),
  worldId && `${root}/welten/${worldId}`,
  worldId && fileURLToPath(new URL(`../../welten/${worldId}`, import.meta.url)),
].filter(Boolean);
const world = (name) => {
  for (const d of worldDirs) {
    const v = readJsonFile(`${d}/${name}.json`, null);
    if (v) return v;
  }
  return undefined;
};
const ctx = {
  state: state ?? undefined,
  task,
  library: readJsonFile(`${dir}/library.json`, null) ?? createLibrary(),
  regeln: world('regeln'),
  welt: world('welt'),
};
// The validator reads state.peoples for owner checks; drop a missing state
// instead of passing null.
if (!ctx.state) delete ctx.state;
let result;
try {
  result = validateProposal(proposal, ctx);
} catch (err) {
  // A validator crash is a kernel bug, not the agent's fault; ingest decides.
  process.stderr.write(`RealmCraft: pre-check of ${pid} crashed (${err.message}); ingest will decide.\n`);
  process.exit(0);
}

// Agent duties the kernel does not enforce at ingest, held here so the agent
// corrects them while it still runs: a research proposal names the path of
// every achievement (knowledge/plan-m1.md, "Path of an achievement"), and the
// refs of a chronicle, a voice or a stance name entries the kernel resolved
// and the people saw, so prose cannot rest on an event that did not happen.
const REF_ITEMS = new Set(['narrative', 'voice', 'stance']);
function dutyIssues() {
  const out = [];
  const items = Array.isArray(proposal?.items) ? proposal.items : [];
  if (proposal?.agent === 'research' && ctx.regeln?.pfade) {
    items.forEach((item, i) => {
      if (item?.type === 'entwicklung' && item.data && typeof item.data === 'object' && typeof item.data.pfad !== 'string') {
        out.push({ code: 'pfad_missing', path: `/items/${i}/data/pfad`, message: `every achievement names its path, one of ${ctx.regeln.pfade.paths.map((p) => p.id).join(', ')}`, where: `item ${i}` });
      }
    });
  }
  const seer = proposal?.people ?? state?.campaign?.player;
  if (Array.isArray(state?.chronicle) && seer) {
    const seen = new Set(state.chronicle.filter((e) => Array.isArray(e.visibleTo) && (e.visibleTo.includes(seer) || e.visibleTo.includes('all'))).map((e) => e.id));
    items.forEach((item, i) => {
      if (!REF_ITEMS.has(item?.type) || !Array.isArray(item.refs)) return;
      item.refs.forEach((r, j) => {
        if (!seen.has(r)) out.push({ code: 'dangling_ref', path: `/items/${i}/refs/${j}`, message: `"${r}" is no event the kernel resolved for ${seer}; cite ids from context.resolved or the events file of your task`, where: `item ${i}` });
      });
    });
  }
  return out;
}

const errors = [
  ...result.issues.filter((i) => i.severity !== 'warning').map((i) => ({ ...i, where: '' })),
  ...result.items.flatMap((it) => it.issues.filter((i) => i.severity !== 'warning').map((i) => ({ ...i, where: `item ${it.index}` }))),
  ...(result.duplicate ? [] : dutyIssues()),
];

async function note(fn) {
  // status.json is a view: a failure to record must never block the agent.
  try {
    const status = await import('../../engine/harness/status.js');
    const cur = readJsonFile(`${dir}/status.json`, null);
    if (cur && cur.campaign !== loc.cid) return;
    if (!cur) status.initTurnStatus(dir, task.turn, { campaign: loc.cid, phase: state?.phase ?? 'agents' });
    fn(status);
  } catch {
    // lock timeout or schema mismatch of the view; ignore
  }
}

// The budget breakdown the agents used to fetch with `node engine/cli.mjs
// validate`, handed back with the verdict.
const budgetLines = result.items
  .filter((it) => it.budget)
  .map((it) => {
    const item = proposal.items?.[it.index];
    // Event cards carry their band in the tier slot of the budget line.
    const level = item?.type === 'event' ? 'band' : 'tier';
    return `- item ${it.index} ${item?.type ?? ''}: effect ${it.budget.effect}, price ${it.budget.price}, net ${it.budget.net}, ${level} ${it.budget.tier}`;
  });
const warnings = [
  ...result.issues.filter((i) => i.severity === 'warning'),
  ...result.items.flatMap((it) => it.issues.filter((i) => i.severity === 'warning').map((i) => ({ ...i, path: `item ${it.index} ${i.path || '/'}` }))),
].slice(0, MAX_LISTED).map((i) => `- ${i.path || '/'} [${i.code}] ${i.message}`);

const stepId = stepIdOf(task);
if (errors.length) {
  await note((s) => s.updateStep(dir, { id: stepId, agent: task.agent, state: 'running', summary: `Vorprüfung: ${errors.length} Fehler, Agent korrigiert` }));
  const lines = errors.slice(0, MAX_LISTED).map((i) => `- ${i.where ? `${i.where} ` : ''}${i.path || '/'} [${i.code}] ${i.message}`);
  if (errors.length > MAX_LISTED) lines.push(`- … and ${errors.length - MAX_LISTED} more`);
  if (budgetLines.length) lines.push('Budget per item:', ...budgetLines);
  fail(lines);
}

if (!result.duplicate) {
  await note((s) => {
    proposal.items.forEach((item, i) => {
      s.recordVerdict(dir, stepId, {
        proposalId: pid,
        kind: item.type,
        title: itemTitle(item),
        verdict: 'pending',
        budget: result.items[i]?.budget ?? null,
        reason: null,
      });
    });
    s.updateStep(dir, { id: stepId, agent: task.agent, state: 'done', summary: 'Vorschlag liegt vor, Vorprüfung bestanden' });
  });
}
const context = [`RealmCraft: proposal ${pid} passed the validator${result.duplicate ? ' (unchanged duplicate)' : ''}; ingest still runs the kernel checks (orders preview, candidate limits, tile features).`];
if (budgetLines.length) context.push('Budget per item:', ...budgetLines);
if (warnings.length) context.push('Warnings:', ...warnings);
process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: context.join('\n') } })}\n`);
process.exit(0);
