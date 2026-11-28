// Render only the player's recorded scene. The portable document travels independently of its workshop.
export function sceneSections(scene) {
  if (!scene) return [];
  const parts = [];
  for (const [key, description] of Object.entries(scene.dimensions ?? {})) {
    parts.push('## ' + key[0].toUpperCase() + key.slice(1), description);
  }
  const spent = new Map();
  for (const [index, turn] of scene.turns.entries()) {
    parts.push('## Turn ' + (index + 1), turn.intention, turn.outcome);
    for (const item of turn.observations) parts.push(item.witness + ': ' + item.description);
    for (const id of turn.spentBudgets ?? []) spent.set(id, (spent.get(id) ?? 0) + 1);
  }
  const active = new Map((scene.rules ?? []).map(rule => [rule.id, rule]));
  if (active.size) {
    parts.push('## Rules recorded in the source campaign');
    for (const rule of active.values()) {
      const condition = rule.maxUses === undefined ? 'requires ' + rule.requiresFact
        : (rule.maxUses - (spent.get(rule.id) ?? 0)) + ' of ' + rule.maxUses + ' uses remaining';
      parts.push(rule.id + ' v' + rule.version + ': ' + rule.actionType + ', ' + condition + '.');
    }
  }
  if (scene.rules?.length) parts.push('## Source rule history', JSON.stringify(scene.rules, null, 2));
  if (scene.facts?.length) parts.push('## Established facts', scene.facts.join(', '));
  if (scene.ferry) {
    const ferry = scene.ferry;
    parts.push('## Ferry log', 'Water: ' + ferry.water + '. Capacity: ' + ferry.capacity[ferry.water] +
      ' units. Completed crossings: ' + ferry.crossings + '.',
      'Load limits: ' + ferry.capacity.normal + ' at normal water, ' + ferry.capacity.low + ' at low water.');
    for (const lot of ferry.lots) parts.push(lot.label + ' (' + lot.id + '): ' + lot.units +
      ' units in total, ' + lot.booked + ' booked, ' + lot.delivered + ' delivered.');
  }
  return parts;
}
