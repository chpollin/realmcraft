// The tour spends one afternoon before the guest performance. Ordinary scene
// actions can establish facts without spending that afternoon.
const cues = new Map([
  ['theatre-opening', { phase: 'opening', next: { phase: 'afternoon' } }],
  ['theatre-rehearse', { phase: 'afternoon', next: { phase: 'guest', preparation: 'rehearsal' } }],
  ['theatre-repair', { phase: 'afternoon', next: { phase: 'guest', preparation: 'repair' } }],
  ['theatre-improvise', { phase: 'guest', needs: 'rehearsal', next: { phase: 'complete', performance: 'improvisation' } }],
  ['theatre-lift', { phase: 'guest', needs: 'repair', next: { phase: 'complete', performance: 'lift' } }],
  ['theatre-plain', { phase: 'guest', next: { phase: 'complete', performance: 'plain' } }],
]);

export function theatreDecision(theatre, type) {
  const cue = cues.get(type);
  if (!cue) return null;
  if (!theatre) return { reason: 'The travelling theatre has not been established' };
  if (theatre.phase !== cue.phase) return { reason: 'This action belongs to the ' + cue.phase + ' round' };
  if (cue.needs && theatre.preparation !== cue.needs) {
    return { reason: cue.needs === 'repair' ? 'The stage lift was not repaired' : 'The company did not rehearse the dragon’s cue' };
  }
  return { next: { ...theatre, ...cue.next } };
}

export function activateTheatre(state, proposal) {
  const { id, version } = proposal;
  if (Object.keys(proposal).length !== 3 || proposal.kind !== 'theatre' || id !== 'travelling-theatre' || version !== 1) {
    throw new Error('Invalid travelling theatre rule');
  }
  if (state.theatre) return state;
  if (state.ferry?.id === id || state.rules.some(rule => rule.id === id)) throw new Error('Theatre rule id already in use');
  return { ...state, revision: state.revision + 1, theatre: { id, version, phase: 'opening', preparation: null, performance: null } };
}
