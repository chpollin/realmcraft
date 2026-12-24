// A real campaign on the board: loads the player's projection, the pinned
// world package and the released campaign content, keeps the draft of the
// turn, previews every change with the kernel in the browser and stores the
// draft through the server. Server-Sent-Events bring the kernel's and the
// agents' writes (view, status, chronicle, report) back onto the board.

import { buildEnv, previewDraft, bandOf, eventBand, eventBands, SUCCESS_BANDS, sameWorld, CONTENT_FILES } from './kernel.js';
import { bandKey, LANGUAGES, signed } from './labels.js';
import { t, setWorldLabels } from '../i18n/index.js';
import { server, turnStem } from './server.js';
import { adaptView, orderRows, resourceRows, messages, issueText, describeParams, seasonOf, boardPhase, volkOf, previewDeltas, blockersOf } from './adapter.js';
import { choiceOf } from './ereignisse.js';
import { draftFor, withOrder, withoutOrder, withReplacedOrder, withoutRoll, withRoll, withMandate, withChoice, withAssign, openRolls } from './draft.js';
import { optionsFor, previewOption } from './options.js';
import { createDraftPersistence } from './draft-persistence.js';
import { createRefreshQueue } from './refresh-queue.js';
import { hashValue } from '../../../engine/core/hash.js';

const SAVE_DELAY = 250;
const RECONCILE_INTERVAL = 5000;
const LIVE_PARTS = ['view', 'draft', 'status', 'chronik', 'report'];
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Agents of status.json and sources of log entries on the origin tokens the board colours by.
const ORIGIN = { kernel: 'kern', player: 'kern', world: 'welt', rival: 'rivalen', research: 'forschung', council: 'rat', chronicler: 'chronist', image: 'chronist' };
export const originOf = (agentOrSource) => {
  const a = String(agentOrSource ?? '').replace(/^agent:/, '');
  if (ORIGIN[a]) return ORIGIN[a];
  if (a.startsWith('judge')) return 'kern';
  const head = a.split(/[-.]/)[0];
  return ORIGIN[head] ?? 'kern';
};
// Agent states of status.json on the board's state ids; their names are board labels (board.agent.<id>).
const STEP_STATE = { waiting: 'wartet', running: 'arbeitet', done: 'fertig', failed: 'gescheitert' };
const POSITIONAL = new Set(['tile', 'settlement', 'unit', 'region']);

/** Whole seconds between the step timestamps of status.json, null while one is missing. */
export function durationSeconds(startedAt, endedAt) {
  const a = Date.parse(startedAt);
  const b = Date.parse(endedAt);
  return Number.isFinite(a) && Number.isFinite(b) && b >= a ? Math.round((b - a) / 1000) : null;
}

export function formatDuration(sec) {
  if (!Number.isFinite(sec)) return '';
  if (sec < 60) return `${sec} s`;
  return sec % 60 ? `${Math.floor(sec / 60)} min ${sec % 60} s` : `${sec / 60} min`;
}

/**
 * Map positions that agent proposals left in the event log; agent entries
 * carry the proposal id in refs.
 */
export function agentEventIndex(events, positionOf) {
  const positions = new Map();
  for (const e of events ?? []) {
    if (!String(e?.source).startsWith('agent:')) continue;
    const pos = e.change && POSITIONAL.has(e.target?.kind) ? positionOf(e) : null;
    if (!pos) continue;
    for (const ref of e.refs ?? []) if (!positions.has(ref)) positions.set(ref, pos);
  }
  return { positions };
}

/**
 * Agent rows of the Weltgeschehen panel from the steps of status.json. Rivals
 * carry no content (fog of war) and judges come last. The severity of a
 * judge's finding comes from the findings status.json records under its step
 * (ui/weltgeschehen.js).
 */
export function shapeSteps(steps, { t, peopleName = () => null, positions = new Map() }) {
  const rows = (steps ?? []).map((step) => {
    const judge = step.agent.startsWith('judge');
    const rival = step.agent === 'rival';
    const people = step.id.split('-').slice(1).join('-');
    const who = !judge && people && people !== 'all' ? peopleName(people) : null;
    const proposals = rival ? [] : step.proposals ?? [];
    return {
      id: originOf(step.agent),
      step: step.id,
      agent: step.agent,
      role: judge ? 'judge' : rival ? 'rival' : 'agent',
      name: `${t(`agent.${step.agent}`, step.agent)}${who ? `, ${who}` : ''}`,
      status: STEP_STATE[step.state] ?? step.state,
      taetigkeit: rival ? '' : step.summary ?? '',
      dauer: step.state === 'done' ? durationSeconds(step.startedAt, step.endedAt) : null,
      angenommen: proposals.filter((p) => p.verdict === 'accepted').length,
      abgelehnt: proposals.filter((p) => p.verdict === 'rejected').length,
      results: proposals.map((p) => {
        const cls = p.verdict === 'accepted' ? 'angenommen' : p.verdict === 'rejected' ? 'abgelehnt' : 'info';
        return {
          cls,
          icon: p.kind === 'finding' ? 'warnung' : cls === 'angenommen' ? 'ja' : cls === 'abgelehnt' ? 'nein' : 'dauer',
          titel: p.title,
          proposalId: p.proposalId,
          kind: p.kind,
          // Items of one proposal share its id, so only an accepted item points at the place the change took.
          pos: cls === 'angenommen' ? positions.get(p.proposalId) ?? null : null,
          budget: p.budget ? t.fmt('board.world.budget-short', { net: p.budget.net, tier: p.budget.tier }) : null,
          grund: p.reason ?? t(`verdict.${p.verdict}`, p.verdict),
          info: [t(`verdict.${p.verdict}`, p.verdict), p.budget ? t.fmt('board.world.budget-detail', { effect: p.budget.effect, price: p.budget.price }) : null].filter(Boolean).join(', '),
          detail: p.reason ?? null,
        };
      }),
    };
  });
  return [...rows.filter((r) => r.role !== 'judge'), ...rows.filter((r) => r.role === 'judge')];
}

/** Campaign to open: ?campaign=<cid>, else the most recently updated one that is still playing. */
export function pickCampaign(index, wanted) {
  const rows = index?.campaigns ?? [];
  if (wanted) return rows.find((r) => r.id === wanted) ?? null;
  const playing = rows.filter((r) => r.status === 'playing');
  return [...(playing.length ? playing : rows)].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0] ?? null;
}

/**
 * Label files of a world package: labels.json in the package's own language
 * and labels.<lang>.json for each other board language the package carries.
 * A missing or unreadable translation only means its keys fall back.
 */
export async function worldLabelFiles(worldId) {
  const base = await server.pack(worldId, 'labels.json');
  const own = base?.locale ?? 'de';
  const more = await Promise.all(LANGUAGES.filter((l) => l !== own)
    .map((l) => server.pack(worldId, `labels.${l}.json`, { optional: true }).catch(() => null)));
  return [base, ...more.filter((f) => f?.labels && typeof f.locale === 'string')];
}

async function loadPack(worldId) {
  const [welt, regeln, labelFiles, ...content] = await Promise.all([
    server.pack(worldId, 'welt.json'), server.pack(worldId, 'regeln.json'), worldLabelFiles(worldId),
    ...CONTENT_FILES.map((f) => server.pack(worldId, `content/${f}.json`)),
  ]);
  return { welt, regeln, labels: labelFiles[0], labelFiles, ...Object.fromEntries(CONTENT_FILES.map((f, i) => [f, content[i]])) };
}

export async function createGame(model, { cid: wanted } = {}) {
  const index = await server.index();
  const row = pickCampaign(index, wanted);
  if (!row) return null;
  const cid = row.id;
  const pid = row.player;
  const pack = await loadPack(row.world);
  setWorldLabels(pack.labelFiles);
  const listeners = new Set();
  const g = {
    cid, pid, t, pack,
    view: null, env: null, world: null, draft: null, base: null,
    app: null, status: null, statusEvents: null, chronik: [], report: null, saving: null, saveError: null, sealIssues: null, offline: false,
  };

  let live = null;
  let disposed = false;
  let viewText = null;
  const visible = () => !globalThis.document?.hidden;
  const emit = (kind, detail) => { for (const fn of listeners) fn(kind, detail); };

  async function loadView(current = () => true) {
    const view = await server.view(cid, pid);
    const text = JSON.stringify(view);
    if (!current() || text === viewText) return false;
    const content = await server.content(cid);
    if (!current()) return false;
    // A restore can reuse turn/rev. Pair the public projection by its full fingerprint.
    if (content?.viewHash !== hashValue(view)) throw new Error('view changed while loading its content');
    const env = buildEnv(pack, content.items);
    const world = env.world(view.map.seed);
    Object.assign(g, { view, env, world });
    viewText = text;
    return true;
  }

  /** Recomputes everything that depends on the draft: preview, stores, orders, council questions, messages. */
  function refresh() {
    g.base = previewDraft(g.view, g.env, g.draft);
    const { ressourcen, module } = resourceRows(g.view, g.env, t, g.base);
    model.ressourcen = ressourcen;
    model.module = module;
    model.orders = orderRows(g.view, g.env, t, g.draft, g.base, g.world);
    model.ratsfragen = councilQuestions();
    refreshMessages();
    model.slots = g.base.slots;
    model.offeneWuerfe = openRolls(g.draft, g.base);
    model.phase = boardPhase(g.view);
    model.kernPhase = g.view.phase;
  }

  function refreshMessages() {
    // Urgent ones come first, because the turn bar cuts the list off where space runs out.
    model.meldungen = [...messages(g.view, g.env, t, g.base), ...worldMessages()].sort((a, b) => Number(b.dringend ?? false) - Number(a.dringend ?? false));
  }

  const issueTexts = (issues) => [...new Set((issues ?? []).filter((i) => i.severity === 'error').map((i) => issueText(i, t)))].join(', ') || t('issue.server.cli');

  function worldMessages() {
    const out = [];
    if (!sameWorld(g.view, g.env)) out.push({ id: 'welt-abweichung', art: 'warnung', titel: t('board.msg.world-drift'), text: t('board.msg.world-drift-text') });
    if (g.saveError) out.push({ id: 'entwurf-fehler', art: 'warnung', titel: t('board.msg.draft-unsaved'), text: g.saveError });
    if (g.sealIssues) out.push({ id: 'siegel-fehler', art: 'warnung', dringend: true, titel: t('board.msg.seal-refused'), text: issueTexts(g.sealIssues) });
    if (g.offline) out.push({ id: 'verbindung', art: 'warnung', dringend: true, titel: t('board.msg.connection-lost'), text: t('board.msg.connection-lost-text') });
    if (model.zz) out.unshift({ id: 'weltgeschehen', art: 'welt', titel: t('view.weltgeschehen'), text: t('board.msg.world-events') });
    return out;
  }

  function councilQuestions() {
    const own = g.view.peoples[pid];
    const name = (id) => own.council.find((m) => m.id === id)?.name ?? id;
    const out = [];
    g.draft.orders.forEach((o) => {
      const v = g.base.votes.find((x) => x.order === o.id);
      if (!v?.required) return;
      out.push({
        kind: 'vote',
        orderId: o.id,
        titel: `${t(`order.${o.type}`, o.type)}, ${describeParams(g.view, g.env, t, o, g.world)}`,
        regel: t(`governance.${v.rule}`, v.rule ?? ''),
        passed: v.passed,
        decree: g.draft.mandate?.[o.id] === 'decree',
        override: v.override === true,
        stimmen: v.votes.map((x) => ({ id: x.member, name: name(x.member), wahl: x.vote === 'yes' ? 'ja' : 'nein', grund: x.reason })),
      });
    });
    for (const c of g.view.pendingChoices ?? []) {
      const card = g.env.ereignis(c.event);
      out.push({
        kind: 'choice',
        titel: card?.name ?? c.event,
        worum: card?.text ?? '',
        ...choiceOf(c, card, { env: g.env, t, view: g.view }, g.draft),
      });
    }
    return out;
  }

  const persistence = createDraftPersistence({
    read: () => g.draft,
    delay: SAVE_DELAY,
    async write(draft) {
      g.saving = server.saveDraft(cid, pid, draft);
      try { return await g.saving; } finally { g.saving = null; }
    },
    onResult(sent, res) {
      const errors = (res.issues ?? []).filter((i) => i.severity === 'error' && i.code !== 'roll_missing');
      g.saveError = res.stored ? null : [...new Set(errors.map((i) => issueText(i, t)))].join(', ') || t('issue.server');
      if (sent === g.draft) {
        refresh();
        emit('draft');
      }
    },
  });

  const hasUnsavedDraft = () => persistence.unsaved || Boolean(g.saveError);
  async function withDraftBarrier(operation, options) {
    live?.pause();
    const pending = persistence.withBarrier(operation, options);
    emit('draft');
    try { return await pending; } finally { emit('draft'); resumeLive(); }
  }
  const beforeUnload = (event) => {
    if (!hasUnsavedDraft()) return;
    event.preventDefault();
    event.returnValue = '';
  };
  globalThis.addEventListener?.('beforeunload', beforeUnload);

  function setDraft(next) {
    if (persistence.locked) return false;
    g.draft = next;
    g.sealIssues = null;
    refresh();
    emit('draft');
    persistence.schedule();
    return true;
  }

  // --- report, status, chronicle -------------------------------------------------

  async function loadStatus(current = () => true) {
    const status = await server.status(cid);
    if (!current()) return;
    const compatible = status && (status.turn === g.view.turn || status.turn === g.view.turn - 1);
    const events = compatible ? await server.events(cid, pid, turnStem(status.turn)) : null;
    if (!current() || sameJson(status, g.status) && sameJson(events, g.statusEvents)) return;
    g.status = status;
    g.statusEvents = events;
    g.eventIdx = agentEventIndex(events, positionOf);
    applyStatus();
  }

  function applyStatus() {
    const s = g.status;
    if (!s || s.turn !== g.view.turn && s.turn !== g.view.turn - 1) return;
    const idx = [g.reportIdx, g.eventIdx].filter(Boolean);
    const agenten = shapeSteps(s.steps, {
      t,
      peopleName: (id) => g.view.peoples[id]?.name ?? null,
      positions: new Map(idx.flatMap(i => [...i.positions])),
    });
    ensureZz();
    model.zz.agenten = [model.zz.agenten.find(a => a.role === 'kernel') ?? kernelAgent(), ...agenten];
    emit('status');
  }

  function kernelAgent() {
    return { id: 'kern', role: 'kernel', name: t('agent.kernel'), status: g.view.phase === 'resolving' ? 'arbeitet' : 'fertig', taetigkeit: '', results: [] };
  }

  /** Seasons the Zwischenzug runs between: the one resolved and the one it opens. */
  function zzSeasons() {
    const agents = g.view.phase === 'agents';
    return {
      von: seasonOf(g.env, t, agents ? Math.max(0, g.view.turn - 1) : g.view.turn),
      nach: seasonOf(g.env, t, agents ? g.view.turn : g.view.turn + 1),
    };
  }

  function ensureZz() {
    if (model.zz) return;
    model.zz = { phase: boardPhase(g.view), phaseTitel: phaseTitle(), ...zzSeasons(), agenten: [kernelAgent()] };
    // The world events message hangs on model.zz, which refresh() may have run without.
    refreshMessages();
  }

  // After sealing, the board resolves before the server's new view arrives, so the caller may name the phase.
  function phaseTitle(p = g.view.phase) {
    if (g.view.status === 'ended') return t('issue.finished');
    if (p === 'resolving') return t.fmt('board.phase.resolving', { phase: t('phase.resolving') });
    if (p === 'agents') return t.fmt('board.phase.agents', { phase: t('phase.agents') });
    return t.fmt('board.phase.planning', { phase: t('phase.planning') });
  }

  /** Round report of a resolved turn: kernel results, store changes and map highlights by origin. */
  async function loadReport(turn, current = () => true) {
    if (turn < 0) return;
    const rep = await server.report(cid, turnStem(turn));
    if (!current() || !rep || turn < g.view.turn - 1 || turn > g.view.turn || sameJson(rep, g.report)) return;
    g.report = rep;
    applyReport(rep, turn);
  }

  /** Kernel results of a report in the current language; `highlight` false relabels without flashing the map again. */
  function applyReport(rep, turn, { highlight = true } = {}) {
    ensureZz();
    const kern = model.zz.agenten.find((a) => a.role === 'kernel') ?? kernelAgent();
    kern.status = 'fertig';
    kern.taetigkeit = '';
    const res = [];
    for (const o of rep.sections?.orders ?? []) {
      const ok = o.status === 'executed' && (!o.band || SUCCESS_BANDS.includes(o.band));
      res.push({ cls: o.status === 'rejected' ? 'abgelehnt' : ok ? 'angenommen' : 'info', icon: ok ? 'ja' : 'nein', titel: t(`order.${o.type}`, o.type), grund: o.band ? t(bandKey(o.band), o.band) : t(`board.order-status.${o.status}`, o.status), info: o.band ? t(bandKey(o.band), o.band) : '' });
    }
    const verlauf = new Map();
    const highlights = [];
    const now = performance.now();
    for (const e of rep.events ?? []) {
      const ch = e.change;
      const field = ch?.field ?? '';
      if (e.target.kind === 'people' && e.target.id === pid && field.startsWith('resources.') && Number.isInteger(ch.delta)) {
        const k = field.slice('resources.'.length);
        (verlauf.get(k) ?? verlauf.set(k, []).get(k)).push({ delta: ch.delta, grund: kindText(e) });
      }
      if (!POSITIONAL.has(e.target.kind) || !ch) continue;
      const pos = positionOf(e);
      if (pos) highlights.push({ q: pos.q, r: pos.r, origin: originOf(e.source), t0: now, event: e.id });
    }
    for (const r of [...model.ressourcen, ...model.module]) r.verlauf = verlauf.get(r.key) ?? [];
    for (const [k, list] of verlauf) {
      const total = list.reduce((a, x) => a + x.delta, 0);
      if (total) res.push({ cls: 'info', icon: k, titel: t(`resource.${k}`, k), delta: total, info: list.map((x) => `${x.grund} ${signed(x.delta)}`).join(', ') });
    }
    kern.results = res;
    if (!model.zz.agenten.includes(kern)) model.zz.agenten.unshift(kern);
    // Agent results with a place on the map can now jump there.
    g.reportIdx = agentEventIndex(rep.events, positionOf);
    if (!highlight) return;
    model.highlights = highlights;
    emit('report', { turn, highlights });
    applyStatus();
  }

  function kindText(e) {
    const k = e.kind;
    if (k.startsWith('economy.harvest')) return t('board.log.harvest');
    if (k.startsWith('economy.flow')) return t('board.log.inflow');
    if (k.startsWith('economy.consumption') || k.startsWith('economy.consume')) return t('ui.verbrauch');
    if (k.startsWith('economy.upkeep')) return t('ui.unterhalt');
    if (k === 'order.cost') return t('board.log.order-cost');
    if (k.startsWith('event')) return t('board.log.event');
    return e.reason;
  }

  function positionOf(e) {
    const id = e.target.id;
    const tile = (k) => { const [q, r] = String(k).split(',').map(Number); return Number.isInteger(q) && Number.isInteger(r) ? { q, r } : null; };
    if (e.target.kind === 'tile') return tile(id);
    if (e.target.kind === 'settlement') {
      const s = g.view.map.settlements.find((x) => x.id === id);
      return s ? tile(s.tile) : null;
    }
    if (e.target.kind === 'unit') {
      for (const p of Object.values(g.view.peoples)) {
        const u = (p.units ?? []).find((x) => x.id === id);
        if (u) return tile(u.tile);
      }
      return null;
    }
    if (e.target.kind === 'region') {
      const known = Object.keys(g.view.map.known[pid] ?? {}).find((k) => { const p = tile(k); return p && g.world && regionOfTile(p) === id; });
      return known ? tile(known) : null;
    }
    return null;
  }
  const regionOfTile = (p) => g.world.tiles?.[`${p.q},${p.r}`]?.regionId ?? null;

  async function loadChronik(current = () => true) {
    const res = await server.chronik(cid);
    const entries = res?.entries ?? [];
    if (!current() || sameJson(entries, g.chronik)) return false;
    g.chronik = entries;
    return true;
  }

  // --- full rebuild on a new view --------------------------------------------------

  function rebuild({ keepDraft = true } = {}) {
    if (!keepDraft || !g.draft || g.draft.turn !== g.view.turn) {
      g.draft = draftFor(g.view, null);
      g.saveError = null;
      persistence.markClean();
    }
    const base = previewDraft(g.view, g.env, g.draft);
    Object.assign(model, adaptView({ view: g.view, env: g.env, t, world: g.world, preview: base, chronik: g.chronik }));
    model.world = g.world;
    model.pack = g.env.welt;
    model.terrains = new Map(g.env.welt.terrains.map((x) => [x.id, x]));
    model.resourceDefs = new Map(g.env.welt.resources.map((x) => [x.key, x]));
    model.regionNames = new Map();
    refresh();
  }

  try {
    for (let attempt = 0; ; attempt += 1) {
      try { await loadView(); break; } catch (error) {
        if (attempt === 2) throw error;
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }
    g.app = await server.app().catch(() => null);
    const stored = await server.draft(cid);
    g.draft = draftFor(g.view, stored?.draft ?? null);
    persistence.markClean();
    await loadChronik();
    rebuild();
    if (g.view.phase !== 'planning') await loadStatus();
    if (g.view.phase === 'agents' && g.view.turn > 0) await loadReport(g.view.turn - 1);
    else if (g.view.phase === 'planning' && g.view.turn > 0) g.report = await server.report(cid, turnStem(g.view.turn - 1)).catch(() => null);
  } catch (error) {
    globalThis.removeEventListener?.('beforeunload', beforeUnload);
    throw error;
  }

  // Live reads share one queue so a late response cannot roll back newer data.
  live = createRefreshQueue({ onFailing: (failing) => {
    g.offline = failing;
    refreshMessages();
    emit('messages');
  }, refresh: async (part, current) => {
    if (part === 'view') {
      const before = { turn: g.view.turn, phase: g.view.phase, rev: g.view.rev };
      if (!await loadView(current)) return;
      g.sealIssues = null;
      rebuild();
      if (g.view.phase !== before.phase && model.zz) {
        model.zz.phase = boardPhase(g.view);
        model.zz.phaseTitel = phaseTitle();
      }
      emit('view', { before, after: { turn: g.view.turn, phase: g.view.phase } });
      live.request('draft', 'status', 'chronik', 'report');
    } else if (part === 'draft') {
      if (hasUnsavedDraft() || persistence.locked) return;
      const stored = await server.draft(cid);
      if (!current() || hasUnsavedDraft() || persistence.locked) return;
      const next = draftFor(g.view, stored?.draft ?? null);
      if (!sameJson(next, g.draft)) {
        g.draft = next;
        g.saveError = null;
        persistence.markClean();
        refresh();
        emit('draft');
      }
    } else if (part === 'status') {
      await loadStatus(current);
    } else if (part === 'chronik') {
      const known = new Set(g.chronik.map(c => c.file));
      if (!await loadChronik(current)) return;
      model.chronik = adaptView({ view: g.view, env: g.env, t, world: g.world, preview: g.base, chronik: g.chronik }).chronik;
      for (const fresh of g.chronik.filter(c => !known.has(c.file))) emit('chronik', model.chronik.find(c => c.turn === fresh.turn));
    } else {
      const turn = part === 'report' ? (g.view.phase === 'resolving' ? g.view.turn : g.view.turn - 1) : Number(part.slice(7));
      if (Number.isInteger(turn)) await loadReport(turn, current);
    }
  } });

  function resumeLive() {
    if (disposed || !live || persistence.locked || !visible()) return;
    live.request(...LIVE_PARTS);
    live.resume();
  }
  function visibilityChanged() {
    if (visible()) resumeLive();
    else live.pause();
  }
  const unsubscribe = server.subscribe(cid, (part, data) => {
    if (part !== 'report') live.request(part);
    else {
      const match = /^log\/T(\d{4})\.json$/.exec(data.file ?? '');
      if (match) live.request('report:' + Number(match[1]));
    }
  });
  // The watcher is only a fast path. Visible pages also recover missed events.
  const reconcileTimer = setInterval(() => {
    if (!persistence.locked && visible()) live.request(...LIVE_PARTS);
  }, RECONCILE_INTERVAL);
  const pageHide = (event) => { if (event.persisted) live.pause(); else dispose(); };
  const pageShow = (event) => { if (event.persisted) resumeLive(); };
  globalThis.document?.addEventListener('visibilitychange', visibilityChanged);
  globalThis.addEventListener?.('online', resumeLive);
  globalThis.addEventListener?.('focus', resumeLive);
  globalThis.addEventListener?.('pagehide', pageHide);
  globalThis.addEventListener?.('pageshow', pageShow);
  if (!visible()) live.pause();

  function dispose() {
    if (disposed) return;
    disposed = true;
    live.stop();
    clearInterval(reconcileTimer);
    unsubscribe();
    globalThis.document?.removeEventListener('visibilitychange', visibilityChanged);
    globalThis.removeEventListener?.('online', resumeLive);
    globalThis.removeEventListener?.('focus', resumeLive);
    globalThis.removeEventListener?.('pagehide', pageHide);
    globalThis.removeEventListener?.('pageshow', pageShow);
    globalThis.removeEventListener?.('beforeunload', beforeUnload);
    listeners.clear();
  }

  // --- actions --------------------------------------------------------------------------

  const ctx = () => ({ view: g.view, env: g.env, t, draft: g.draft, base: g.base, world: g.world });
  const leadCache = { draft: null, view: null, out: {} };

  Object.assign(g, {
    dispose,
    hasUnsavedDraft,
    flushDraft: () => persistence.flush(),
    withDraftBarrier,
    onUpdate(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    optionsFor: (target) => optionsFor(ctx(), target),
    // An option that replaces another order keeps doing so through every re-preview (probe dialog).
    previewOption: (opt, extra = {}) => previewOption(ctx(), { type: opt.type, params: opt.params }, { ...(opt.extra?.replace ? { replace: opt.extra.replace } : {}), ...extra }),
    /**
     * Adds an option to the draft; with a probe the roll arrives together with
     * the order. The option is previewed again on the current draft first, so
     * an order the kernel refuses (or one that would overflow a slot) never
     * enters the draft; the refusal comes back as { grund }.
     */
    addOption(opt, { roll = null, extra = {} } = {}) {
      if (persistence.locked) return { grund: t('board.endturn.locked') };
      const { replace, ...ext } = { ...(opt.extra ?? {}), ...extra };
      const check = previewOption(ctx(), { type: opt.type, params: opt.params }, { ...ext, ...(replace ? { replace } : {}) });
      if (check.grund) return { grund: check.grund };
      const rid = check.extra.replace ?? null;
      let next = rid
        ? withReplacedOrder(g.draft, rid, { type: opt.type, params: opt.params }, ext, g.base.probes.find((p) => p.order === rid)?.id ?? null)
        : withOrder(g.draft, { type: opt.type, params: opt.params }, ext);
      if (roll) next = withRoll(next, roll.probe, roll.value, roll.fingerprint);
      setDraft(next);
      return { id: next.orders.at(-1).id };
    },
    dropRoll(probeId) { return setDraft(withoutRoll(g.draft, probeId)); },
    /**
     * Change of the probe modifier when a member leads, per member id, from the
     * kernel preview: measured on the first probe of the draft, else on
     * exploring from the home settlement. Cached per draft object.
     */
    leadEffects() {
      if (leadCache.draft === g.draft && leadCache.view === g.view) return leadCache.out;
      const out = {};
      let draft = g.draft;
      let oid = g.base.probes.find((p) => p.order && p.roller === 'player')?.order ?? null;
      const home = model.home;
      if (!oid && home && (g.base.catalogue ?? []).some((c) => c.type === 'explore' && c.available)) {
        draft = withOrder(g.draft, { type: 'explore', params: { tile: `${home.q},${home.r}` } });
        oid = draft.orders.at(-1).id;
      }
      if (oid) {
        const { [oid]: _own, ...lead } = draft.lead ?? {};
        const modOf = (d) => {
          const pv = previewDraft(g.view, g.env, d);
          if (pv.issues.some((i) => i.severity === 'error' && i.path === `/lead/${oid}`)) return null;
          return pv.probes.find((p) => p.order === oid)?.modTotal ?? null;
        };
        const none = modOf({ ...draft, lead });
        if (none !== null) {
          for (const m of g.view.peoples[pid].council) {
            const v = modOf({ ...draft, lead: { ...lead, [oid]: m.id } });
            out[m.id] = v === null ? null : v - none;
          }
        }
      }
      leadCache.draft = g.draft;
      leadCache.view = g.view;
      leadCache.out = out;
      return out;
    },
    blockers: () => blockersOf(g.view, g.env, t, g.draft, g.base, g.world),
    removeOrder(id) {
      const row = model.orders.find((o) => o.id === id);
      return setDraft(withoutOrder(g.draft, id, row?.probe ?? null));
    },
    roll(probeId, value, fingerprint) { return setDraft(withRoll(g.draft, probeId, value, fingerprint)); },
    setMandate(orderId, on) { return setDraft(withMandate(g.draft, orderId, on)); },
    setChoice(choiceId, option) { return setDraft(withChoice(g.draft, choiceId, option)); },
    setAssign(assign) { return setDraft(withAssign(g.draft, assign)); },
    /** Preview of the draft with a change, for hover previews outside the order list. */
    previewWith: (change) => previewDraft(g.view, g.env, change(g.draft)),
    /** Store changes at season end that a change of the draft would cause (D15). */
    deltasWith: (change) => previewDeltas(g.view, g.base, previewDraft(g.view, g.env, change(g.draft))),
    /** Outcome of every face of the d10 against a probe, from the kernel's band rule. */
    faces(probe) {
      return Array.from({ length: 10 }, (_, i) => {
        const n = i + 1;
        if (probe.target == null) {
          const band = eventBand(n, eventBands(g.env));
          return { n, band, label: t(`eventband.${band}`, String(band)), gut: band >= 3 };
        }
        const band = bandOf(n, probe.modTotal, probe.target);
        return { n, band, label: t(bandKey(band), band), gut: SUCCESS_BANDS.includes(band) };
      });
    },
    canSeal() {
      if (persistence.locked) return { ok: false, reason: t('board.endturn.locked') };
      if (g.view.status === 'ended') return { ok: false, reason: t('board.end.over') };
      if (g.view.phase === 'resolving') return { ok: false, reason: t('phase.resolving') };
      if (g.view.phase === 'agents') return { ok: false, reason: t('phase.agents') };
      const errors = g.base.issues.filter((i) => i.severity === 'error');
      if (errors.length) return { ok: false, reason: issueText(errors[0], t), issues: errors };
      if (model.offeneWuerfe.length) return { ok: false, reason: t.plural('board.rolls-open', model.offeneWuerfe.length), rolls: model.offeneWuerfe };
      return { ok: true };
    },
    async seal() {
      g.sealIssues = null;
      const res = await withDraftBarrier(async () => {
        const res = await server.seal(cid);
        if (res.ok) {
          model.zz = null;
          ensureZz();
          model.zz.phase = 'A';
          model.zz.phaseTitel = phaseTitle('resolving');
          model.zz.agenten = [{ ...kernelAgent(), status: 'arbeitet', taetigkeit: t('board.world.awaits-master') }];
          model.phase = 'A';
          emit('sealed', res);
        }
        return res;
      });
      if (!res.ok) g.sealIssues = res.issues ?? [];
      refreshMessages();
      emit('messages');
      return res;
    },
    peopleVolk: (id) => volkOf(g.view, id),
    /**
     * Rebuilds every text of the model in the current language: the view, the
     * Zwischenzug panel and the round report. The draft and the selection stay.
     */
    relabel() {
      rebuild();
      if (!model.zz) return;
      const sealed = model.zz.phase === 'A' && g.view.phase === 'planning';
      Object.assign(model.zz, { phaseTitel: phaseTitle(sealed ? 'resolving' : g.view.phase) }, zzSeasons());
      const kern = model.zz.agenten.find((a) => a.role === 'kernel');
      if (kern) Object.assign(kern, { name: t('agent.kernel') }, kern.status === 'arbeitet' && kern.taetigkeit ? { taetigkeit: t('board.world.awaits-master') } : {});
      if (g.report) applyReport(g.report, null, { highlight: false });
      if (g.status) applyStatus();
    },
  });
  return g;
}
