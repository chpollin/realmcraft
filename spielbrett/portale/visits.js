import { documentHeader, composeDocument, parseDocument, readWorkshopScene } from './scene-document.js';
const prefix = 'realmcraft.portal.visit.';
const unsaved = new Map();
const pending = new Map();

// Existing visits keep their original key. Each further playthrough has its own
// record so a write from another tab cannot replace its siblings.
const selected = new Map();
function recordKey(id, game) {
  return id + (game === 'legacy-' + id ? '' : '.' + game);
}

function read(key) {
  if (unsaved.has(key)) return unsaved.get(key);
  try { return JSON.parse(localStorage.getItem(prefix + key)); } catch { return null; }
}

function store(key, data) {
  localStorage.setItem(prefix + key, JSON.stringify(data));
  unsaved.delete(key);
}

function save(key, data) {
  try { store(key, data); } catch { unsaved.set(key, data); }
}

export function games(id) {
  const keys = new Set(unsaved.keys());
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) keys.add(key.slice(prefix.length));
    }
  } catch {}
  const rows = [];
  for (const key of keys) {
    if (key !== id && !key.startsWith(id + '.')) continue;
    const record = read(key);
    if (record) rows.push({ ...record, game: record.game || 'legacy-' + id });
  }
  return rows.sort((a,b) => (a.created || 0) - (b.created || 0) || a.game.localeCompare(b.game));
}

export function selectGame(id, game) {
  selected.set(id, game);
  try { sessionStorage.setItem('realmcraft.portal.selected.' + id, game); } catch {}
}

export function currentGame(id) {
  let game = selected.get(id);
  if (!game) {
    try { game = sessionStorage.getItem('realmcraft.portal.selected.' + id); } catch {}
  }
  if (game && read(recordKey(id, game))) return game;
  return games(id).at(-1)?.game;
}

export function newGame(id) {
  const game = crypto.randomUUID();
  save(recordKey(id, game), { game, workshopKey: crypto.randomUUID(), created: Date.now() });
  selectGame(id, game);
  return game;
}

export function enterGame(id) {
  const requested = new URLSearchParams(location.search).get('workshop');
  const linked = requested && games(id).find(row => row.workshop === requested);
  if (linked) { selectGame(id, linked.game); return linked.game; }
  let old;
  try { old = JSON.parse(sessionStorage.getItem('realmcraft.portal.opening.' + id)); } catch {}
  if (requested) {
    // A return URL identifies one workshop. Opening a different game just
    // because it is selected in this tab would show an unrelated history.
    const legacy = read(id);
    if (old?.workshop !== requested || legacy?.portable || (legacy?.workshop && legacy.workshop !== requested)) return null;
  }
  let game = requested ? null : currentGame(id);
  if (!game) {
    if (old?.workshop || old?.intention) {
      game = 'legacy-' + id;
      save(id, { ...read(id), game, workshop: old.workshop, label: old.intention });
    } else return newGame(id);
  }
  selectGame(id, game);
  return game;
}

export function visit(id, game = currentGame(id)) {
  return game ? { ...read(recordKey(id, game)), game } : {};
}

export function markOpened(id, game, label) {
  const record = visit(id, game);
  if (!record.opened || (!record.label && label.trim())) {
    save(recordKey(id, game), { ...record, opened: true, label: record.label || label.trim() });
  }
}

export function bind(id, game, workshop) {
  const record = visit(id, game);
  if (!record.workshop && !record.portable) save(recordKey(id, game), { ...record, workshop });
}

export function refreshVisit(id, game = currentGame(id)) {
  const before = visit(id, game);
  if (!before.workshop) return Promise.resolve(true);
  const key = recordKey(id, game);
  if (pending.has(key)) return pending.get(key);
  const work = (async () => {
    try {
      const { scene, instruments } = await readWorkshopScene(before.workshop);
      const current = visit(id, game);
      // A save restore can legitimately lower the revision. Discard an in-flight
      // read only if another tab changed our starting snapshot in the meantime.
      if (JSON.stringify(current) === JSON.stringify(before) && (JSON.stringify(current.scene ?? null) !== JSON.stringify(scene) || JSON.stringify(current.instruments ?? []) !== JSON.stringify(instruments))) {
        save(key, { ...current, scene, instruments });
      }
      return true;
    } catch { return false; }
  })().finally(() => pending.delete(key));
  pending.set(key, work);
  return work;
}

export function visitTitle(realm, record) {
  return record.scene?.title || (record.portable && parseDocument(record.portable).title) || realm.name;
}

export function visitPassage(realm, record) {
  if (record.portable) {
    const document = parseDocument(record.portable);
    return document.consequence || document.opening || 'Continue from your Realm Document.';
  }
  return record.scene?.turns.at(-1)?.outcome || record.scene?.situation || realm.scene;
}

function sourceIdentity(id, record) {
  const source = record.source || (record.portable && parseDocument(record.portable).game);
  if (source && source !== 'legacy-' + id) return source;
  return record.documentGame || (record.game !== 'legacy-' + id ? record.game : undefined);
}

export function documentIdentity(id, record) {
  const known = sourceIdentity(id, record);
  if (known || !record.game) return known;
  // The original one-game-per-portal storage key is the same in every browser.
  // Give that record its own export identity, without changing its storage key.
  const current = visit(id, record.game);
  if (current.documentGame) return current.documentGame;
  const documentGame = crypto.randomUUID();
  try { store(recordKey(id, current.game), { ...current, documentGame }); }
  catch { throw new Error('Browser storage is unavailable. The game identity could not be saved.'); }
  return documentGame;
}

export function portalDocument(realm, record, openingNote = '') {
  if (record.portable) return record.portable;
  return composeDocument({
    header: documentHeader(realm.id, documentIdentity(realm.id, record)),
    title: visitTitle(realm, record), opening: record.scene?.situation || realm.scene, scene: record.scene,
    note: !record.scene ? openingNote : '', latest: true
  });
}

export function readPortalDocument(text, realms) {
  const document = parseDocument(text);
  if (!document.portal) return null;
  const realm = realms.find(r => r.id === document.portal);
  if (!realm) throw new Error('This document names an unknown portal.');
  const rows = games(realm.id);
  const same = rows.find(row => row.portable === text);
  if (same) { selectGame(realm.id, same.game); return realm; }
  // A local campaign retains its binding and exact saves. Portable copies keep
  // the source identity separately so an updated manuscript finds its own copy.
  const source = document.game === 'legacy-' + realm.id ? undefined : document.game;
  const match = source && rows.find(row => row.portable && sourceIdentity(realm.id, row) === source);
  if (match && !window.confirm('Replace the portable copy of this game with the selected version?')) return false;
  const game = match?.game || crypto.randomUUID();
  const record = { ...match, game, created: match?.created ?? Date.now(), portable: text, source: source || game };
  try { store(recordKey(realm.id, game), record); }
  catch { throw new Error('The document could not be saved in this browser. Your previous game is still selected.'); }
  selectGame(realm.id, game);
  return realm;
}
