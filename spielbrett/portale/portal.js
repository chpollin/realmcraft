import { visit, bind, refreshVisit, visitTitle, visitPassage, portalDocument, readPortalDocument } from './visits.js';
import { showInstrument, instrumentNotes } from './instruments.js';
import { startPrompt } from './start-prompt.js';
import { founding, importDocument } from './founding.js';
import { realms } from './stories.js';
import { playstyles } from './playstyles.js';
const find = selector => document.querySelector(selector);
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

function opening(realm, focus) {
  if (realm === creation) {
    founding(find('h1'), find('#scene'), find('#actions'), local ? prepareWorkshop : null);
    if (focus) find('h1').focus();
    return;
  }
  find('#scene').hidden = false;
  const key = 'realmcraft.portal.opening.' + realm.id;
  let draft = drafts.get(key) ?? { intention: '', workshop: null };
  try {
    const restored = JSON.parse(sessionStorage.getItem(key));
    if (restored && typeof restored.intention === 'string') draft = restored;
  } catch {}
  function persist() {
    drafts.set(key, draft);
    try { sessionStorage.setItem(key, JSON.stringify(draft)); } catch {}
  }
  const existing = visit(realm.id);
  if (draft.workshop && !existing.workshop && !existing.portable) bind(realm.id, draft.workshop);
  draft.workshop = visit(realm.id).workshop ?? null;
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
    const content = portalDocument(realm, visit(realm.id), input.value);
    const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = realm.id + '.md';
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
      if (local && !visit(realm.id).portable) {
        draft.workshop = visit(realm.id).workshop ?? draft.workshop;
        try {
          const workshop = await prepareWorkshop(draft,persist,Boolean(visit(realm.id).workshop),realm.id);
          bind(realm.id, draft.workshop);
          campaign = workshop.campaign;
          instructions = campaign
            ? 'Continue the recorded campaign ' + workshop.campaign + ' bound to workshop ' + draft.workshop + '. Read the current scene before planning the next move.'
            : workshop.manuscriptPrompt;
          updateWorkshopLink();
        } catch { /* The portable opening is available offline. */ }
      }
      const reachable = !local || await refreshVisit(realm.id);
      const record = visit(realm.id);
      const resume = Boolean(campaign || record.scene || record.portable);
      const context = resume ? { portal: realm.id } : {
        realm: realm.name, premise: realm.teaser, situation: realm.scene, dimensions: realm.profile, storyThreads: realm.threads
      };
      if (!resume) {
        if (realm.template) context.template = realm.template;
        const inspected = instrumentNotes(realm.id);
        if (inspected.length) context.inspectedDetails = inspected;
      }
      if (resume) {
        if (record.scene) context.recordedScene = record.scene;
        else if (record.portable) context.document = record.portable;
        if (campaign) context.campaign = campaign;
        if (!reachable) context.sync = 'Cached snapshot. Verify history against the bound workshop before recording a turn.';
      }
      context.documentFormat = 'Keep the first line <!-- RealmCraft portal: ' + realm.id +
        ' --> in the portable Markdown. Maintain a section headed "## Latest consequence" with the newest resolved outcome. Leave it empty before the first resolution.';
      if (input.value.trim() && !recordedSubmission(record.scene)) {
        context.playerIntention = input.value;
        draft.submitted = input.value;
        draft.afterTurn = record.scene?.turns.length ?? 0;
        persist();
      }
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
    } catch {
      status.textContent = 'The local workshop could not be reached. Your intention is still here.';
    } finally {
      input.readOnly = false;
      copy.disabled = false;
    }
  });
  copy.title = 'Copy the game prompt to paste into your AI harness chat';
  input.oninput = () => {
    draft.intention = input.value;
    if (realm.template && !visit(realm.id).scene && !visit(realm.id).portable) download.hidden = !input.value.trim();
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
    const record = visit(realm.id);
    workshopLink.hidden = !local || !record.workshop || Boolean(record.scene || record.portable);
    if (!workshopLink.hidden) workshopLink.href = '../?workshop=' + encodeURIComponent(record.workshop) +
      '&returnRealm=' + encodeURIComponent(realm.id);
  }
  actions.append(status,output,workshopLink,download,notice);
  let shownScene;
  function renderVisit(reachable) {
    if (!actions.contains(composer)) return;
    updateWorkshopLink();
    const record = visit(realm.id);
    const returning = Boolean(record.portable || record.scene);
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
    download.hidden = realm.template ? !returning && !input.value.trim() : !(returning || draft.workshop || draft.submitted || !local);
    if (reachable !== undefined) notice.textContent = reachable ? '' : 'Live scene unavailable. Showing the last known position.';
  }
  renderVisit();
  redrawVisit = renderVisit;
  if (focus) find('h1').focus();
}


function enter(index) {
  lastPortal = index;
  location.hash = realms[index].id;
}

let redrawVisit = null;
let stopCampaign;
let navigation = 0;
function draw(focus = false) {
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

realms.forEach((realm,i) => {
  const portal = button('',find('.portals'),()=>enter(i));
  portal.className = 'portal';
  portal.id = 'portal-' + realm.id;
  const art = document.createElement('span');
  art.className = 'art';
  art.setAttribute('aria-hidden','true');
  picture(art,realm);
  const title = document.createElement('strong');
  title.textContent = realm.name;
  const detail = document.createElement('span');
  detail.className = 'portal-detail';
  detail.textContent = realm.opening;
  detail.id = 'detail-' + realm.id;
  portal.setAttribute('aria-label',realm.name);
  portal.setAttribute('aria-describedby',detail.id);
  const caption = document.createElement('span');
  caption.className = 'caption';
  caption.append(title,detail);
  portal.append(art,caption);
});

const lens = find('#lens');
const affinities = find('#affinities');
const gallery = find('.portals');

let currentAffinity = '';

function matchesAffinity(realm, dimension, affinity) {
  if (dimension === 'playstyle') return Object.hasOwn(playstyles[affinity], realm.id);
  return realm.affinities[dimension] === affinity;
}

function galleryPassage(realm) {
  if (lens.value === 'opening') return overviewPassage(realm);
  if (lens.value === 'playstyle') return playstyles[currentAffinity]?.[realm.id] ?? overviewPassage(realm);
  return realm.profile[lens.value];
}

function bringForward(dimension, affinity) {
  currentAffinity = affinity;
  const ordered = [...realms];
  if (affinity) {
    ordered.sort((a, b) => Number(matchesAffinity(b, dimension, affinity)) - Number(matchesAffinity(a, dimension, affinity)));
  }
  for (const realm of ordered) {
    const portal = document.getElementById('portal-' + realm.id);
    portal.classList.toggle('related', Boolean(affinity && matchesAffinity(realm, dimension, affinity)));
    find('#detail-' + realm.id).textContent = galleryPassage(realm);
    gallery.append(portal);
  }
  for (const choice of affinities.querySelectorAll('button')) {
    choice.setAttribute('aria-pressed', String(choice.dataset.affinity === affinity));
  }
}

function overviewPassage(realm) {
  const record = visit(realm.id);
  return record.scene || record.portable ? visitPassage(realm, record) : realm.opening;
}

function compareRealms() {
  const dimension = lens.value;
  const overview = dimension === 'opening';
  const mark = find('.dimension-mark');
  mark.setAttribute('aria-label', 'Next dimension. Current view: ' + lens.selectedOptions[0].textContent);
  mark.classList.toggle('engaged', !overview);
  mark.style.setProperty('--bearing', (lens.selectedIndex - 1) * 360 / (lens.options.length - 1) + 'deg');
  affinities.replaceChildren();
  if (!overview) {
    const labels = dimension === 'playstyle' ? Object.keys(playstyles) : [...new Set(realms.map(realm => realm.affinities[dimension]))];
    for (const affinity of ['', ...labels]) {
      const count = affinity ? realms.filter(realm => matchesAffinity(realm, dimension, affinity)).length : 0;
      const choice = button(affinity ? affinity + ' (' + count + ')' : 'All realms', affinities,
        () => bringForward(dimension, affinity));
      choice.dataset.affinity = affinity;
    }
  }
  bringForward(dimension, '');
}
find('.dimension-mark').onclick = () => {
  lens.selectedIndex = (lens.selectedIndex + 1) % lens.options.length;
  compareRealms();
};
lens.onchange = compareRealms;
compareRealms();

function updateCaption(realm) {
  const label = visitTitle(realm, visit(realm.id));
  const portal = find('#portal-' + realm.id);
  portal.querySelector('strong').textContent = label;
  portal.setAttribute('aria-label',label);
  find('#detail-' + realm.id).textContent = galleryPassage(realm);
}
async function followVisits() {
  if (document.hidden) return;
  const selected = realms.find(realm => location.hash === '#' + realm.id);
  const visible = selected ? [selected] : (location.hash === '#create' ? [] : realms);
  await Promise.all(visible.map(async realm => {
    const reachable = !local || await refreshVisit(realm.id);
    updateCaption(realm);
    if (location.hash === '#' + realm.id) redrawVisit?.(reachable);
  }));
}
window.addEventListener('storage', event => {
  if (event.key?.startsWith('realmcraft.portal.visit.')) {
    const realm = realms.find(item => event.key === 'realmcraft.portal.visit.' + item.id);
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
      if (realm.template) {
        const key = 'realmcraft.portal.opening.' + realm.id;
        drafts.delete(key);
        try { sessionStorage.removeItem(key); } catch {}
      }
      archive.close();
      updateCaption(realm);
      if (location.hash === '#' + realm.id) draw(true);
      else location.hash = realm.id;
      return;
    }
    if (!importDocument(contents)) return;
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
  const previous = new URL(event.oldURL).hash;
  const next = new URL(event.newURL).hash;
  const galleryHash = hash => !hash || hash === '#realms';
  const render = () => {
    draw(true);
    if (!galleryHash(next)) window.scrollTo(0, 0);
  };
  if (crossing) {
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
