// The existing harness writes the private workshop through its Node helper.
// The browser creates a session and reads it; no provider or chat service runs.
import { createWorkshop, readWorkshop, workshopPrompt } from '../engine/harness/workshop.js';
import { ferryManifest } from '../engine/harness/ferry.js';
import { previewAction } from '../engine/harness/scene-rules.js';
import { parseCli, runCli } from './kernel.mjs';
import { CAMPAIGN_ROOT } from './config.mjs';
import { readPostJson, sendIssues, sendJson, serverIssue } from './http.mjs';

function failed(res, error) {
  return sendIssues(res, error.status ?? 500, error.issues ?? [serverIssue('server.cli', 'Workshop could not be read or prepared')]);
}
export async function handleWorkshopCreate(req, res) {
  const body = await readPostJson(req, res, { maxBody: 1024 });
  if (!body) return;
  try {
    const workshop = createWorkshop(CAMPAIGN_ROOT, body);
    return sendJson(res, 200, { ok: true, workshop, prompt: workshopPrompt(CAMPAIGN_ROOT, workshop), manuscriptPrompt: workshopPrompt(CAMPAIGN_ROOT, workshop, 'manuscript') });
  } catch (error) { return failed(res, error); }
}
export function handleWorkshopGet(req, res, [id]) {
  try {
    const workshop = readWorkshop(CAMPAIGN_ROOT, id);
    return sendJson(res, 200, { ok: true, workshop, prompt: workshopPrompt(CAMPAIGN_ROOT, workshop) });
  } catch (error) { return failed(res, error); }
}

export async function handleWorkshopScene(req, res, [id]) {
  try {
    const workshop = readWorkshop(CAMPAIGN_ROOT, id);
    if (workshop.state !== 'started') return sendJson(res, 200, { scene: null });
    const campaign = workshop.start.campaign;
    const result = parseCli(await runCli(campaign, ['scene', 'read', '--campaign', campaign, '--json']));
    if (!result || result.exit !== 0) return sendIssues(res, 409, [serverIssue('server.cli', 'Scene unavailable')]);
    const scene = result.scene;
    if (!scene?.rules?.length && !scene?.ferry && !scene?.theatre) return sendJson(res, 200, { scene });
    const latest = new Map(scene.rules.map(rule => [rule.id, rule]));
    const types = new Set([...latest.values()].map(rule => rule.actionType));
    const instruments = scene.ferry ? [{ kind: 'ferry', ...ferryManifest(scene.ferry) }] : [];
    if (scene.theatre) instruments.push({ kind: 'theatre', ...scene.theatre });
    for (const type of types) {
      const preview = previewAction(scene, { type });
      for (const budget of preview.budgets ?? []) instruments.push({ kind: 'budget', action: type, ...budget });
      for (const { id } of preview.ruleVersions) {
        const fact = latest.get(id).requiresFact;
        if (fact) instruments.push({ kind: 'evidence', action: type, id, fact, confirmed: !preview.missingFacts.includes(fact) });
      }
    }
    return sendJson(res, 200, { scene, instruments });
  } catch (error) { return failed(res, error); }
}
