// Render only the player's recorded scene. The portable document travels independently of its workshop.
export function companyCallEntry({ phase, preparation, performance }) {
  if (phase === 'opening') return 'Opening night. The last page is missing. The company has one afternoon together before Salt Hall.';
  if (phase === 'afternoon') return 'One afternoon remains. Use it to rehearse the dragon’s cue with the lead or to repair the stage lift.';
  const work = {
    rehearsal: 'The dragon and the lead rehearsed their cue. The lift still sticks.',
    repair: 'The crew repaired the lift. The dragon and the lead had no rehearsal.'
  }[preparation];
  if (!work) return '';
  if (phase === 'guest') {
    const prepared = preparation === 'rehearsal' ? 'improvise together' : 'stage an entrance through the floor';
    return 'Salt Hall. ' + work + ' The company can ' + prepared + ' or play a plain finale on the boards.';
  }
  const finish = {
    improvisation: 'The dragon and the lead improvised the finale.',
    lift: 'The company used the lift for the entrance.',
    plain: 'The company played the finale on the boards.'
  }[performance];
  return phase === 'complete' && finish ? 'The guest show has ended. ' + work + ' ' + finish : '';
}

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
  if (scene.theatre) {
    parts.push('## Company call book', companyCallEntry(scene.theatre),
      'Tour rules. Opening night is followed by one afternoon call and one guest show. Rehearsal gives the actors their shared cue for improvisation. Repair makes an entrance through the floor possible. Either takes the whole call. A plain finale is always available at the guest show.');
  }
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

export function documentHeader(portal, game) {
  const marker = '<!-- RealmCraft portal: ' + portal + ' -->';
  return game ? marker + '\n<!-- RealmCraft game: ' + game + ' -->' : marker;
}

export function parseDocument(text) {
  const marker = /^\uFEFF?<!-- RealmCraft portal: ([a-z0-9-]+) -->\r?(?:\n|$)/.exec(text);
  const body = marker ? text.slice(marker[0].length) : text;
  const identity = /^<!-- RealmCraft game: ([a-z0-9-]{1,80}) -->\r?(?:\n|$)/.exec(body);
  const prose = identity ? body.slice(identity[0].length) : body;
  const heading = /^#[ \t]+([^\r\n]+)/m.exec(prose);
  const last = [...prose.matchAll(/^## Latest consequence\s*$/gm)].at(-1);
  return {
    portal: marker?.[1], game: identity?.[1],
    title: heading?.[1].trim(),
    opening: prose.replace(/^#[ \t]+[^\r\n]*\s*/m, '').trim().split(/^## /m)[0].trim().split(/\r?\n\s*\r?\n/)[0],
    consequence: last && prose.slice(last.index + last[0].length).split(/^## /m)[0].trim()
  };
}

export function composeDocument({ header, title, opening, scene, note, latest = false }) {
  const parts = [header, title && '# ' + title, opening].filter(Boolean);
  if (scene?.situation && scene.situation !== opening) parts.push(scene.situation);
  if (note?.trim()) parts.push('## Opening note (unresolved)', note);
  parts.push(...sceneSections(scene));
  if (latest) parts.push('## Latest consequence', scene?.turns.at(-1)?.outcome || '');
  return parts.join('\n\n');
}

export async function readWorkshopScene(id) {
  const reply = await fetch('/api/realms/workshops/' + encodeURIComponent(id) + '/scene', { cache: 'no-store' });
  if (!reply.ok) throw new Error('Live scene unavailable.');
  const { scene, instruments = [] } = await reply.json();
  if (scene !== null && !(scene?.format === 'realmcraft-free-scene' && Array.isArray(scene.turns))) {
    throw new Error('Invalid scene.');
  }
  if (!Array.isArray(instruments)) throw new Error('Invalid instruments.');
  return { scene, instruments };
}
