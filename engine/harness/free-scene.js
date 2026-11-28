import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readJson, writeJsonAtomic } from './io.js';
import { activateRule, checkSceneFacts, previewAction, sceneIdentifier } from './scene-rules.js';

import { activateFerry, ferryAction, ferryDecision, ferryManifest } from './ferry.js';

import { activateTheatre, theatreDecision } from './theatre.js';

const file = 'free-scene.json';
function text(value, limit) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit) throw new Error('Missing or oversized scene text');
  return value;
}
const dimensionNames = new Set(['setting', 'role', 'perception', 'conflict', 'mechanic', 'time', 'style', 'memory']);

function dimensions(packet) {
  if (!packet || typeof packet !== 'object' || Array.isArray(packet)) throw new Error('Expected a realm profile');
  const entries = Object.entries(packet);
  if (!entries.length) throw new Error('Expected at least one realm dimension');
  for (const [name, description] of entries) {
    if (!dimensionNames.has(name)) throw new Error('Unknown realm dimension');
    text(description, 1000);
  }
  return Object.fromEntries(entries);
}

function resolveAction(state, packet) {
  const type = sceneIdentifier(packet.type);
  const action = ferryAction(packet);
  const checked = previewAction(state, {type});
  const theatre = theatreDecision(state.theatre, type);
  if (theatre) {
    if (state.theatre) checked.ruleVersions.push({ id: state.theatre.id, version: state.theatre.version });
    if (theatre.reason) {
      checked.allowed = false;
      checked.theatreIssue = theatre.reason;
    }
    if (state.theatre) checked.theatre = checked.allowed ? theatre.next : state.theatre;
    return { action: { type }, checked, theatre: theatre.next };
  }
  if (!action) return {action:{type}, checked};
  const decision = ferryDecision(state.ferry, action);
  if (state.ferry) checked.ruleVersions.push({id:state.ferry.id,version:state.ferry.version});
  if (decision.reason) {
    checked.allowed = false;
    checked.ferryIssue = decision.reason;
  }
  if (state.ferry) checked.ferry = ferryManifest(checked.allowed ? decision.next : state.ferry);
  return {action, checked, ferry:decision.next};
}

export function readScene(dir) {
  const path = join(dir,file);
  return existsSync(path) ? readJson(path) : null;
}

// Called under the same campaign lock as named saves and restores.
export function sceneCommand(dir, operation, packet, expected, seasonTurn) {
  const state = readScene(dir);
  if (operation === 'read') return {scene: state};
  if (operation === 'preview') {
    if (!state) throw new Error('Open the scene first');
    return {revision:state.revision, preview:resolveAction(state, packet).checked};
  }
  if (expected !== String(state?.revision ?? 0)) throw new Error('Scene revision changed; reread before writing');
  let next;
  if (operation === 'start') {
    if (state) throw new Error('Scene already exists');
    next = {format:'realmcraft-free-scene',version:1, revision:1, title:text(packet.title,160),
      situation:text(packet.situation,4000), facts:[], rules:[], turns:[]};
    if (packet.dimensions !== undefined) next.dimensions = dimensions(packet.dimensions);
  } else {
    if (!state) throw new Error('Open the scene first');
    if (operation === 'profile') {
      next = { ...state, revision: state.revision + 1,
        dimensions: { ...state.dimensions, ...dimensions(packet.dimensions) } };
    } else if (operation === 'activate') {
      if (state.theatre?.id === packet.id && packet.kind !== 'theatre') throw new Error('Rule id reserved by this theatre');
      if (packet.kind === 'theatre') next = activateTheatre(state, packet);
      else if (packet.kind === 'ferry') next = activateFerry(state,packet);
      else {
        if (state.ferry && packet.id === state.ferry.id) throw new Error('Rule id reserved by this ferry');
        next = activateRule(state,packet).state;
      }
    } else if (operation === 'turn') {
      const {action, checked, ferry, theatre} = resolveAction(state, packet);
      if (!checked.allowed) {
        const exhausted = (checked.budgets ?? []).filter(budget => budget.remaining === 0)
          .map(budget => 'budget exhausted: ' + budget.id);
        if (checked.theatreIssue) exhausted.push(checked.theatreIssue);
        if (checked.ferryIssue) exhausted.push(checked.ferryIssue);
        throw new Error('Action blocked: ' + [...checked.missingFacts, ...exhausted].join(', '));
      }
      if (!Array.isArray(packet.observations) || packet.observations.length > 24) throw new Error('Expected up to 24 observations');
      const observations = packet.observations.map(item=>({id:sceneIdentifier(item.id), witness:text(item.witness,160), description:text(item.description,2000)}));
      const facts = [...state.facts,...observations.map(o=>o.id)];
      checkSceneFacts(facts);
      const turn = {revision:state.revision+1, intention:text(packet.intention,4000), action,
        outcome:text(packet.outcome,4000), observations, ruleVersions:checked.ruleVersions};
      if (seasonTurn !== undefined) turn.seasonTurn = seasonTurn;
      if (checked.budgets) turn.spentBudgets = checked.budgets.map(budget => budget.id);
      next = {...state,revision:turn.revision,facts, turns:[...state.turns,turn]};
      if (theatre) next.theatre = theatre;
      if (ferry) next.ferry = ferry;
    } else throw new Error('Unknown scene operation');
  }
  writeJsonAtomic(join(dir,file),next);
  return {scene:next};
}
