import { calendarOf } from '../core/calendar.js';
import { regionPotential } from '../core/economy.js';
import { noteChange } from '../core/log.js';

const LIMIT = 2;
const wearOf = (state) => state.modules.lebensweise?.wear ?? {};

export function pastureAt(state, env, pid, herd, camp) {
  if (env.regeln.tuning.pastureEcology !== 1 || !camp || !herd || !env.resourceIds.includes(herd)) return null;
  const people = state.peoples[pid];
  const spec = env.entwicklung(people.lebensweise)?.spec;
  if (!spec?.migrates || !spec.herdRules) return null;
  const { season, winter } = calendarOf(env.regeln, state.turn);
  const region = camp.regionId;
  const wear = wearOf(state)[region] ?? 0;
  const canGraze = !winter && people.resources[herd] > 0 &&
    regionPotential(state, env, pid, [], season).some((p) =>
      p.region === region && p.terrains.some((terrain) => spec.herdRules.pastureTerrains.includes(terrain)));
  const grazeGrowth = canGraze && wear < LIMIT ? Math.min(people.population.core, spec.herdRules.growth) : 0;
  return { version: 1, region, wear, limit: LIMIT, canGraze, grazeGrowth, restGrowth: 0 };
}

// Resolve the land after every people has assigned its herders. Unoccupied land
// recovers here even if its former owner migrated or changed its way of life.
export function resolvePastures(tc) {
  if (tc.env.regeln.tuning.pastureEcology !== 1) return;
  const before = wearOf(tc.s0);
  const grazed = tc.scratch.grazedPastures ?? new Set();
  const wear = {};
  for (const region of [...new Set([...Object.keys(before), ...grazed])].sort()) {
    const old = before[region] ?? 0;
    const next = grazed.has(region) ? Math.min(LIMIT, old + 1) : Math.max(0, old - 1);
    if (next > 0) wear[region] = next;
    if (old === next) continue;
    const owner = tc.s0.map.control[region];
    const reason = grazed.has(region) ? 'Grazing increases pasture wear' : 'The resting pasture recovers';
    const entry = noteChange(tc, 'pasture.wear', { kind: 'region', id: region }, 'wear', old, next, reason, { people: owner });
    if (!owner) entry.visibleTo = [];
  }
  if (Object.keys(wear).length) tc.state.modules.lebensweise = { wear };
  else delete tc.state.modules.lebensweise;
}

export function projectPastures(state, env, pid) {
  if (env.regeln.tuning.pastureEcology !== 1) return null;
  const own = Object.entries(wearOf(state)).filter(([region]) => state.map.control[region] === pid);
  return own.length ? { wear: Object.fromEntries(own) } : null;
}
