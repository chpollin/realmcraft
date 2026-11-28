const prefix = 'realmcraft.portal.visit.';
const unsaved = new Map();
const pending = new Map();

export function visit(id) {
  if (unsaved.has(id)) return unsaved.get(id);
  try { return JSON.parse(localStorage.getItem(prefix + id)) || {}; }
  catch { return {}; }
}

function save(id, data) {
  try {
    localStorage.setItem(prefix + id, JSON.stringify(data));
    unsaved.delete(id);
  } catch { unsaved.set(id, data); }
}

export function bind(id, workshop) {
  const record = visit(id);
  if (!record.workshop && !record.portable) save(id, { ...record, workshop });
}

export function refreshVisit(id) {
  const before = visit(id);
  if (!before.workshop) return Promise.resolve(true);
  if (pending.has(id)) return pending.get(id);
  const work = (async () => {
    try {
      const reply = await fetch('/api/realms/workshops/' + encodeURIComponent(before.workshop) + '/scene', { cache: 'no-store' });
      if (!reply.ok) return false;
      const { scene, instruments = [] } = await reply.json();
      if (scene !== null && !(scene?.format === 'realmcraft-free-scene' && Array.isArray(scene.turns))) return false;
      if (!Array.isArray(instruments)) return false;
      const current = visit(id);
      // A save restore can legitimately lower the revision. Discard an in-flight
      // read only if another tab changed our starting snapshot in the meantime.
      if (JSON.stringify(current) === JSON.stringify(before) && (JSON.stringify(current.scene ?? null) !== JSON.stringify(scene) || JSON.stringify(current.instruments ?? []) !== JSON.stringify(instruments))) {
        save(id, { ...current, scene, instruments });
      }
      return true;
    } catch { return false; }
  })().finally(() => pending.delete(id));
  pending.set(id, work);
  return work;
}

export function consequence(record) {
  if (record.portable) {
    const heading = /^## Latest consequence\s*$/gm;
    const last = [...record.portable.matchAll(heading)].at(-1);
    return last ? record.portable.slice(last.index + last[0].length).split(/^## /m)[0].trim() : '';
  }
  return record.scene?.turns.at(-1)?.outcome || '';
}

export function visitTitle(realm, record) {
  if (record.scene) return record.scene.title;
  if (record.portable) return /^#[ \t]+([^\r\n]+)/m.exec(record.portable)?.[1]?.trim() || 'Realm Document';
  return realm.name;
}

export function visitPassage(realm, record) {
  const outcome = consequence(record);
  if (outcome) return outcome;
  if (record.scene) return record.scene.situation;
  if (record.portable) {
    const opening = record.portable.replace(/^.*?-->\s*/s, '').replace(/^#[ \t]+[^\r\n]*\s*/m, '');
    return opening.split(/^## /m)[0].trim().split(/\r?\n\s*\r?\n/)[0] || 'Continue from your Realm Document.';
  }
  return realm.scene;
}

export function portalDocument(realm, record, openingNote = '') {
  if (record.portable) return record.portable;
  const scene = record.scene;
  const parts = ['<!-- RealmCraft portal: ' + realm.id + ' -->', '# ' + visitTitle(realm, record), scene?.situation || realm.scene];
  if (!scene && realm.template && openingNote.trim()) {
    parts.push('## Opening note (unresolved)', openingNote);
  }
  for (const [i, turn] of (scene?.turns ?? []).entries()) {
    parts.push('## Turn ' + (i + 1), turn.intention, turn.outcome);
    for (const item of turn.observations) parts.push(item.witness + ': ' + item.description);
  }
  if (scene?.rules.length) parts.push('## Rules recorded in the source campaign', JSON.stringify(scene.rules, null, 2));
  if (scene?.dimensions) parts.push('## Realm dimensions', JSON.stringify(scene.dimensions, null, 2));
  parts.push('## Latest consequence', consequence(record));
  return parts.join('\n\n');
}

export function readPortalDocument(text, realms) {
  const marker = /^\uFEFF?<!-- RealmCraft portal: ([a-z0-9-]+) -->\r?(?:\n|$)/.exec(text);
  if (!marker) return null;
  const realm = realms.find(r => r.id === marker[1]);
  if (!realm) throw new Error('This document names an unknown portal.');
  const current = visit(realm.id);
  if (current.portable === text) return realm;
  if (current.workshop) throw new Error('This portal uses a local workshop. Restore its campaign save on the companion board.');
  if (current.portable && !window.confirm('Replace this portal’s saved document with the selected version?')) return false;
  save(realm.id, { portable: text });
  return realm;
}
