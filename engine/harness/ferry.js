import { canonEqual } from '../core/canon.js';
import { sceneIdentifier } from './scene-rules.js';

const operations = new Set(['ferry-book', 'ferry-release', 'ferry-water', 'ferry-cross']);

function fields(value, required) {
  if (!value || Object.getPrototypeOf(value) !== Object.prototype ||
      Object.keys(value).length !== required.length || !required.every(key => Object.hasOwn(value, key))) {
    throw new TypeError('Invalid ferry rule fields');
  }
}

function quantity(value) {
  if (!Number.isSafeInteger(value) || value < 1 || value > 1024) throw new TypeError('Ferry units must be an integer from 1 to 1024');
  return value;
}

function waterLevel(value) {
  if (value !== 'normal' && value !== 'low') throw new TypeError('Unknown ferry water level');
  return value;
}

export function ferryAction(packet) {
  if (!operations.has(packet.type)) return null;
  if (packet.type === 'ferry-water') return { type:packet.type, water:waterLevel(packet.water) };
  if (packet.type === 'ferry-cross') return { type:packet.type };
  return { type:packet.type, lot:sceneIdentifier(packet.lot), units:quantity(packet.units) };
}

export function ferryManifest(ferry) {
  const capacity = ferry.capacity[ferry.water];
  const booked = ferry.lots.reduce((sum, lot) => sum + lot.booked, 0);
  return {
    water:ferry.water, capacity, booked, remaining:Math.max(0, capacity - booked),
    overbooked:Math.max(0, booked - capacity), crossings:ferry.crossings,
    lots:ferry.lots.map(lot => ({ ...lot, available:lot.units - lot.delivered - lot.booked })),
  };
}

// One decision handles both the free preview and the later locked turn.
export function ferryDecision(ferry, action) {
  if (!ferry) return { reason:'Ferry manifest has not been established' };
  const manifest = ferryManifest(ferry);
  if (action.type === 'ferry-water') return { next:{ ...ferry, water:action.water } };
  if (action.type === 'ferry-cross') {
    if (manifest.overbooked) return { reason:'Booked cargo exceeds capacity at the current water level' };
    if (!manifest.booked) return { reason:'No cargo booked for this crossing' };
    return { next:{ ...ferry, crossings:ferry.crossings + 1, lots:ferry.lots.map(lot => ({
      ...lot, delivered:lot.delivered + lot.booked, booked:0,
    })) } };
  }
  const lot = manifest.lots.find(item => item.id === action.lot);
  if (!lot) return { reason:'Unknown ferry lot' };
  const booking = action.type === 'ferry-book';
  if (booking && action.units > manifest.remaining) return { reason:'Insufficient cargo space at the current water level' };
  if (booking && action.units > lot.available) return { reason:'Insufficient unbooked units in the lot' };
  if (!booking && action.units > lot.booked) return { reason:'Cannot release more units than booked' };
  return { next:{ ...ferry, lots:ferry.lots.map(item => item.id === lot.id
    ? { ...item, booked:item.booked + (booking ? action.units : -action.units) } : item) } };
}

export function activateFerry(state, proposal) {
  fields(proposal, ['kind','id','version','capacity','water','lots']);
  sceneIdentifier(proposal.id);
  if (proposal.kind !== 'ferry' || proposal.version !== 1) throw new TypeError('Unsupported ferry rule version');
  fields(proposal.capacity, ['normal','low']);
  const normal = quantity(proposal.capacity.normal);
  const low = quantity(proposal.capacity.low);
  if (low >= normal) throw new TypeError('Low water must reduce ferry capacity');
  waterLevel(proposal.water);
  if (!Array.isArray(proposal.lots) || !proposal.lots.length || proposal.lots.length > 64) throw new TypeError('Expected ferry lots');
  const ids = new Set();
  for (const lot of proposal.lots) {
    fields(lot, ['id','label','units']);
    sceneIdentifier(lot.id);
    if (ids.has(lot.id)) throw new TypeError('Duplicate ferry lot');
    ids.add(lot.id);
    if (typeof lot.label !== 'string' || !lot.label.trim() || lot.label.length > 160) throw new TypeError('Invalid ferry lot label');
    quantity(lot.units);
  }
  if (state.ferry) {
    const active = state.ferry;
    const original = {kind:'ferry',id:active.id,version:active.version,water:active.initialWater,capacity:active.capacity,
      lots:active.lots.map(({ id,label,units }) => ({ id,label,units }))};
    if (!canonEqual(proposal, original)) throw new Error('This scene already has a different ferry manifest');
    return state;
  }
  if (state.rules?.some(rule => rule.id === proposal.id)) throw new Error('Ferry rule id already in use');
  const ferry = { id:proposal.id, version:1, effectiveRevision:state.revision + 1, capacity:{normal,low},
    initialWater:proposal.water, water:proposal.water, crossings:0, lots:proposal.lots.map(lot => ({ ...lot, booked:0, delivered:0 })) };
  // Use synthetic cargo in a disposable calibration; activation must leave the real cargo unbooked.
  const dryRun = { ...ferry, water:'normal', lots:[{ id:'sample', label:'Sample', units:normal, booked:0, delivered:0 }] };
  const load = { type:'ferry-book', lot:'sample', units:normal };
  if (!ferryDecision(dryRun, load).next || !ferryDecision({ ...dryRun, water:'low' }, load).reason) {
    throw new Error('Ferry calibration failed at normal or low water');
  }
  return { ...state, revision:ferry.effectiveRevision, ferry };
}
