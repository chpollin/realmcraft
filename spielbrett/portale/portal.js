import { visit, bind, games, currentGame, selectGame, enterGame, newGame, markOpened, refreshVisit, visitTitle, visitPassage, documentIdentity, portalDocument, readPortalDocument } from './visits.js';
import { showInstrument, openingPerceptions } from './instruments.js';
import { startPrompt } from './start-prompt.js';
import { founding, importDocument } from './founding.js';
import { openingReader } from './opening-reader.js';
import { realms } from './stories.js';
import { mountGallery } from './gallery.js';
import { documentHeader } from './scene-document.js';
const find = selector => document.querySelector(selector);
const narration = openingReader(find('#narration'));
const archive = find('dialog');
const stage = find('.stage');
const local = !document.documentElement.hasAttribute('data-static') && ['localhost','127.0.0.1','[::1]'].includes(location.hostname);

let lastPortal = 0;
let campaigns = [];

function button(label, parent, onClick) {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = label;
  control.onclick = onClick;
  parent.append(control);
  return control;
}

function picture(element, realm) {
  element.dataset.shape = realm.id;
  element.style.backgroundColor = realm.ground;
  element.style.backgroundImage = realm.image ? 'url(' + realm.image + ')' : '';

}

const creation = { id: 'create', name: 'Create a realm', scene: 'What is happening in your world, and who are you in it?', ground: '#2f3842', type: 'Georgia' };
const drafts = new Map();

async function prepareWorkshop(draft, persist, existing = false, origin = 'create') {
  draft.workshop ??= crypto.randomUUID();
  persist();
  const { server } = await import('../js/data/server.js');
  const reply = existing ? await server.workshop(draft.workshop) : await server.createWorkshop(draft.workshop, 'en');
  if (!reply?.ok || reply.workshop?.id !== draft.workshop || typeof reply.prompt !== 'string') throw new Error('Workshop unavailable');
  const mark = 'realmcraft.portal.origin.' + draft.workshop;
  try { sessionStorage.setItem(mark, origin); } catch {}
  try { localStorage.setItem(mark, origin); } catch {}
  return { campaign: reply.workshop.start?.campaign, prompt: reply.prompt, manuscriptPrompt: reply.manuscriptPrompt ?? ('Use local RealmCraft workshop ' + draft.workshop + '. Follow the workshop and free-scene protocols in knowledge/operations.md.') };
}

function clearWorkshopQuery() {
  const url = new URL(location.href);
  url.searchParams.delete('workshop');
  history.replaceState(null, '', url);
}

function opening(realm, focus) {
  if (realm === creation) {
    founding(find('h1'), find('#scene'), find('#actions'), local ? prepareWorkshop : null);
    if (focus) find('h1').focus();
    return;
  }
  find('#scene').hidden = false;
  const game = enterGame(realm.id);
  if (!game) {
    find('h1').textContent = realm.name;
    find('#scene').textContent = 'This workshop is not linked to a game in this browser.';
    find('#actions').replaceChildren();
    showInstrument(null, null);
    if (focus) find('h1').focus();
    return;
  }
  const key = 'realmcraft.portal.opening.' + realm.id + (game === 'legacy-' + realm.id ? '' : '.' + game);
  const recordForGame = () => visit(realm.id, game);
  const existing = recordForGame();
  const savedOpening = existing.scene || existing.portable ? '' : existing.label || '';
  let draft = drafts.get(key) ?? { intention: savedOpening, workshop: null };
  try {
    const restored = JSON.parse(sessionStorage.getItem(key));
    if (restored && typeof restored.intention === 'string') draft = restored;
  } catch {}
  function persist() {
    drafts.set(key, draft);
    try { sessionStorage.setItem(key, JSON.stringify(draft)); } catch {}
  }
  if (game === 'legacy-' + realm.id && draft.workshop && !existing.workshop && !existing.portable) bind(realm.id, game, draft.workshop);
  draft.workshop = recordForGame().workshop ?? draft.workshop;
  find('h1').textContent = realm.name;
  find('#scene').textContent = realm.scene;
  const actions = find('#actions');
  actions.replaceChildren();
  function recordedSubmission(scene) {
    return draft.submitted === input.value && Number.isInteger(draft.afterTurn) &&
      scene?.turns.slice(draft.afterTurn).some(turn => turn.intention === input.value);
  }
  const composer = document.createElement('div');
  composer.className = 'composer';
  const input = document.createElement('textarea');
  input.value = draft.intention;
  input.rows = 2;
  composer.append(input);
  actions.append(composer);
  const status = document.createElement('p');
  status.className = 'handoff-status';
  status.setAttribute('role','status');
  const output = document.createElement('div');
  const download = button('Download Realm Document', output, () => {
    let content;
    try { content = portalDocument(realm, recordForGame(), input.value); }
    catch (error) { status.textContent = error.message; return; }
    const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = realm.id + '-' + game + '.md';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const copy = button('Copy prompt for AI harness', composer, async () => {
    copy.disabled = true;
    input.readOnly = true;
    output.replaceChildren();
    let instructions = '';
    let companion;
    let campaign;
    try {
      if (local && !recordForGame().portable) {
        draft.workshop = recordForGame().workshop ?? draft.workshop ?? recordForGame().workshopKey ?? crypto.randomUUID();
        try {
          const workshop = await prepareWorkshop(draft,persist,Boolean(recordForGame().workshop),realm.id);
          bind(realm.id, game, draft.workshop);
          campaign = workshop.campaign;
          instructions = campaign
            ? 'Continue the recorded campaign ' + workshop.campaign + ' bound to workshop ' + draft.workshop + '. Read the current scene before planning the next move.'
            : workshop.manuscriptPrompt;
          updateWorkshopLink();
        } catch { /* The portable opening is available offline. */ }
      }
      const reachable = !local || await refreshVisit(realm.id, game);
      const record = recordForGame();
      const resume = Boolean(campaign || record.scene || record.portable);
      const context = resume ? { portal: realm.id } : {
        realm: realm.name, premise: realm.teaser, situation: realm.scene, dimensions: realm.profile, storyThreads: realm.threads
      };
      if (!resume) {
        if (realm.template) context.template = realm.template;
        const perceptions = openingPerceptions(realm.id);
        if (perceptions.length) context.openingPerceptions = perceptions;
      }
      if (!actions.contains(composer)) return;
      if (resume) {
        if (record.scene) context.recordedScene = record.scene;
        else if (record.portable) context.document = record.portable;
        if (campaign) context.campaign = campaign;
        if (!reachable) context.sync = 'Cached snapshot. Verify history against the bound workshop before recording a turn.';
      }
      const identity = documentIdentity(realm.id, record);
      context.documentFormat = 'Keep these opening lines in the portable Markdown:\n' + documentHeader(realm.id, identity) +
        '\nMaintain a section headed "## Latest consequence" with the newest resolved outcome. Leave it empty before the first resolution.';
      if (input.value.trim() && !recordedSubmission(record.scene)) {
        context.playerIntention = input.value;
        draft.submitted = input.value;
        draft.afterTurn = record.scene?.turns.length ?? 0;
        persist();
      }
      markOpened(realm.id, game, input.value);
      updateGames();
      const prompt = startPrompt({ entry: resume ? 'resume' : 'portal', context, workshop: instructions });
      try {
        await navigator.clipboard.writeText(prompt);
        status.textContent = 'Prompt copied. Paste it into your AI harness chat to start playing.';
      } catch {
        const field = document.createElement('textarea');
        field.readOnly = true;
        field.value = prompt;
        field.setAttribute('aria-label','Game prompt for your AI harness');
        output.append(field);
        field.focus();
        field.select();
        status.textContent = 'Copy the selected prompt, then paste it into your AI harness chat.';
      }
      if (resume && status.textContent.startsWith('Prompt copied.')) status.textContent = 'Prompt copied. Paste it into your AI harness to continue.';
    } catch (error) {
      status.textContent = error.message || 'The local workshop could not be reached. Your intention is still here.';
    } finally {
      input.readOnly = false;
      copy.disabled = false;
    }
  });
  copy.title = 'Copy the game prompt to paste into your AI harness chat';
  input.oninput = () => {
    draft.intention = input.value;
    const record = recordForGame();
    if (!record.scene && !record.portable) download.hidden = !input.value.trim();
    draft.submitted = '';
    persist();
    status.replaceChildren();
    output.replaceChildren();
  };
  const notice = document.createElement('p');
  notice.className = 'handoff-status';
  notice.setAttribute('role','status');
  const workshopLink = document.createElement('a');
  workshopLink.textContent = 'Open the companion board';
  function updateWorkshopLink() {
    const record = recordForGame();
    workshopLink.hidden = !local || !record.workshop || Boolean(record.scene || record.portable);
    if (!workshopLink.hidden) workshopLink.href = '../?workshop=' + encodeURIComponent(record.workshop) +
      '&returnRealm=' + encodeURIComponent(realm.id);
  }
  const gameControls = document.createElement('div');
  gameControls.className = 'manuscript-tools';
  const choose = document.createElement('select');
  choose.setAttribute('aria-label', 'Game in this portal');
  gameControls.append(choose);
  choose.onchange = () => {
    clearWorkshopQuery();
    selectGame(realm.id, choose.value);
    draw(true);
  };
  const another = button('New game here', gameControls, () => {
    clearWorkshopQuery();
    newGame(realm.id);
    draw(true);
    find('.composer textarea')?.focus();
  });
  let menuSignature;
  function updateGames() {
    const rows = games(realm.id);
    if (rows.length > 1) {
      const labels = rows.map((row, index) => {
        const name = row.scene?.dimensions?.role || row.label || visitTitle(realm, row);
        return [(index + 1) + '. ' + name + (row.portable ? ' (document)' : ''), row.game];
      });
      const signature = JSON.stringify(labels);
      if (signature !== menuSignature) {
        menuSignature = signature;
        choose.replaceChildren(...labels.map(([name, game]) => new Option(name, game)));
      }
      choose.value = game;
    }
    choose.hidden = rows.length < 2;
    const row = recordForGame();
    another.hidden = !(row.workshop || row.portable || row.scene || row.opened || row.label || draft.submitted);
    gameControls.hidden = choose.hidden && another.hidden;
  }
  actions.append(status,output,workshopLink,download,notice,gameControls);
  let shownScene;
  function renderVisit(reachable) {
    if (!actions.contains(composer)) return;
    updateWorkshopLink();
    updateGames();
    const record = recordForGame();
    const returning = Boolean(record.portable || record.scene);
    narration.setOpening(returning ? '' : realm.scene);
    const title = visitTitle(realm, record);
    find('h1').textContent = title;
    document.title = title + ' | RealmCraft';
    const passage = visitPassage(realm, record);
    if (find('#scene').textContent !== passage) find('#scene').textContent = passage;
    const instruments = local && record.workshop && !record.portable ? record.instruments ?? [] : [];
    const signature = JSON.stringify([returning, record.scene ?? null, instruments]);
    if (shownScene !== signature) {
      shownScene = signature;
      showInstrument(realm.id, record.scene ?? null, instruments, returning);
    }
    const hint = returning ? 'Your next move (optional)' : realm.template?.roleQuestion ?? 'Your first move (optional)';
    input.placeholder = hint;
    input.setAttribute('aria-label',hint);
    if (returning && recordedSubmission(record.scene)) {
      input.value = ''; draft.intention = ''; draft.submitted = ''; persist();
    }
    download.hidden = !(returning || input.value.trim());
    if (reachable !== undefined) notice.textContent = reachable ? '' : 'Live scene unavailable. Showing the last known position.';
  }
  renderVisit();
  redrawVisit = renderVisit;
  if (focus) find('h1').focus();
}


function enter(index) {
  clearWorkshopQuery();
  lastPortal = index;
  location.hash = realms[index].id;
}

let redrawVisit = null;
let stopCampaign;
let navigation = 0;
function draw(focus = false) {
  narration.setOpening('');
  redrawVisit = null;
  const ticket = ++navigation;
  stopCampaign?.();
  stopCampaign = null;
  const host = find('#campaign-scene');
  const id = new URLSearchParams(location.search).get('campaign');
  const inCampaign = local && location.hash === '#play' && Boolean(id);
  host.hidden = !inCampaign;
  host.replaceChildren();
  find('#manage').href = inCampaign ? '../?campaign=' + encodeURIComponent(id) + '&inspector=1' : '../?inspector=1';
  if (inCampaign) {
    const home = find('header a');
    home.textContent = '← Realms';
    home.classList.add('back');
    find('.gallery').hidden = stage.hidden = true;
    document.body.dataset.world = 'campaign';
    document.title = 'RealmCraft';
    import('./campaign.js').then(({ mountCampaign }) => {
      if (navigation === ticket) stopCampaign = mountCampaign(host, id);
    }).catch(() => { if (navigation === ticket) host.textContent = 'Could not open the local campaign.'; });
    return;
  }
  const index = realms.findIndex(r => '#' + r.id === location.hash);
  const realm = location.hash === '#create' ? creation : realms[index];
  const home = find('header a');
  home.textContent = realm ? '← Realms' : 'RealmCraft';
  home.classList.toggle('back', Boolean(realm));
  find('.gallery').hidden = Boolean(realm);
  stage.hidden = !realm;
  if (!realm || realm === creation) showInstrument(null,null);
  if (!realm) {
    document.title = 'RealmCraft';
    if (focus) (lastPortal < 0 ? find('#create') : document.getElementById('portal-' + realms[lastPortal].id)).focus();
    followVisits();
    return;
  }
  lastPortal = index;
  document.body.dataset.world = realm.id;
  stage.style.setProperty('--ground',realm.ground);
  stage.style.setProperty('--ink','#e6d4b0');
  stage.style.setProperty('--type',realm.type);
  picture(find('#scenery'),realm);
  document.title = realm.name + ' | RealmCraft';
  opening(realm,focus);
  followVisits();

}

const { updateCaption } = mountGallery({ realms, enter, button, picture });

async function followVisits() {
  if (document.hidden) return;
  const selected = realms.find(realm => location.hash === '#' + realm.id);
  const visible = selected ? [selected] : (location.hash === '#create' ? [] : realms);
  await Promise.all(visible.map(async realm => {
    const game = currentGame(realm.id);
    const reachable = !local || await refreshVisit(realm.id, game);
    if (currentGame(realm.id) !== game) return;
    updateCaption(realm);
    if (location.hash === '#' + realm.id) redrawVisit?.(reachable);
  }));
}
window.addEventListener('storage', event => {
  if (event.key?.startsWith('realmcraft.portal.visit.')) {
    const realm = realms.find(item => event.key === 'realmcraft.portal.visit.' + item.id || event.key.startsWith('realmcraft.portal.visit.' + item.id + '.'));
    if (realm) {
      updateCaption(realm);
      if (location.hash === '#' + realm.id) redrawVisit?.();
    }
  }
});
document.addEventListener('visibilitychange', followVisits);
window.addEventListener('pageshow', followVisits);
if (local) setInterval(() => {
  if (redrawVisit) followVisits();
}, 4000);
window.addEventListener('focus', followVisits);

function search() {
  const q = find('#query').value.toLowerCase().trim();
  const list = find('.matches');
  list.replaceChildren();
  realms.forEach((r,i)=>{
    if ((r.name+' '+r.teaser+' '+r.time).toLowerCase().includes(q)) {
      button(r.name,list,()=>{ archive.close(); enter(i); });
    }
  });
  for (const c of campaigns) {
    const title = c.people?.name ?? c.id;
    if (!title.toLowerCase().includes(q)) continue;
    const link = document.createElement('a');
    link.href = '?campaign=' + encodeURIComponent(c.id) + '#play';
    link.textContent = title;
    list.append(link);
  }
  if (!list.childElementCount) list.textContent = 'No matching realm.';
}
find('#open-document').onclick = () => find('#document-file').click();
find('#document-file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 4 * 1024 * 1024) throw new Error('Choose a document smaller than 4 MB.');
    const contents = await file.text();
    if (!contents.trim()) throw new Error('This document is empty.');
    const realm = readPortalDocument(contents, realms);
    if (realm === false) return;
    if (realm) {
      clearWorkshopQuery();
      archive.close();
      updateCaption(realm);
      if (location.hash === '#' + realm.id) draw(true);
      else location.hash = realm.id;
      return;
    }
    if (!importDocument(contents)) return;
    clearWorkshopQuery();
    archive.close();
    if (location.hash === '#create') draw(true);
    else location.hash = 'create';
  } catch (error) { find('#archive-status').textContent = error.message; }
};
find('#manage').hidden = !local;
find('#open').onclick = async ()=>{
  archive.showModal(); search(); find('#query').focus();
  if (!local) return;
  try {
    const response = await fetch('/api/campaigns');
    if (!response.ok) throw new Error('Campaign request failed');
    campaigns = await response.json();
    find('#archive-status').textContent = '';
  } catch { campaigns = []; find('#archive-status').textContent = 'Local campaign server unavailable.'; }
  if (archive.open) search();
};
archive.addEventListener('keydown',e=>{ if(e.key==='Escape'){e.preventDefault();archive.close();} });
find('#query').oninput = search;
// Pair the artwork only while crossing between a portal and its gallery tile.
let crossing;
window.addEventListener('hashchange', event => {
  narration.setOpening('');
  const previous = new URL(event.oldURL).hash;
  const next = new URL(event.newURL).hash;
  const galleryHash = hash => !hash || hash === '#realms';
  const render = () => {
    if (galleryHash(next)) clearWorkshopQuery();
    draw(true);
    if (!galleryHash(next)) window.scrollTo(0, 0);
  };
  if (crossing) {
    // Skipping deliberately rejects ready even though the next navigation succeeds.
    crossing.transition.ready.catch(() => {});
    crossing.transition.skipTransition();
    crossing.clear();
    crossing = null;
  }
  const id = galleryHash(previous) ? next.slice(1) : galleryHash(next) ? previous.slice(1) : '';
  const art = document.getElementById('portal-' + id)?.querySelector('.art');
  if (!art || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    render();
    return;
  }
  const scenery = find('#scenery');
  const source = galleryHash(previous) ? art : scenery;
  const destination = source === art ? scenery : art;
  const clear = () => {
    source.style.removeProperty('view-transition-name');
    destination.style.removeProperty('view-transition-name');
  };
  source.style.viewTransitionName = 'realm-art';
  const transition = document.startViewTransition(() => {
    if (crossing?.transition !== transition) return;
    source.style.removeProperty('view-transition-name');
    render();
    destination.style.viewTransitionName = 'realm-art';
  });
  crossing = { transition, clear };
  transition.finished.finally(() => {
    if (crossing?.transition !== transition) return;
    clear();
    crossing = null;
  });
});
draw();
