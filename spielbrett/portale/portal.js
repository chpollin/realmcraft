import { founding, importDocument } from './founding.js';
import { realms } from './stories.js';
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

async function prepareWorkshop(draft, persist) {
  draft.workshop ??= crypto.randomUUID();
  persist();
  const { server } = await import('../js/data/server.js');
  const reply = await server.createWorkshop(draft.workshop, 'en');
  if (!reply?.ok || reply.workshop?.id !== draft.workshop || typeof reply.prompt !== 'string') throw new Error('Workshop unavailable');
  return { prompt: reply.prompt, manuscriptPrompt: reply.manuscriptPrompt ?? ('Use local RealmCraft workshop ' + draft.workshop + '. Follow the workshop and free-scene protocols in knowledge/operations.md.'), companion: '../?workshop=' + encodeURIComponent(draft.workshop) };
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
  find('h1').textContent = realm.name;
  find('#scene').textContent = realm.scene;
  const actions = find('#actions');
  actions.replaceChildren();
  const composer = document.createElement('div');
  composer.className = 'composer';
  const input = document.createElement('textarea');
  input.value = draft.intention;
  input.rows = 2;
  input.placeholder = 'Your first move (optional)';
  input.setAttribute('aria-label',input.placeholder);
  composer.append(input);
  actions.append(composer);
  const status = document.createElement('p');
  status.className = 'handoff-status';
  status.setAttribute('role','status');
  const output = document.createElement('div');
  const copy = button('Copy prompt for AI harness', composer, async () => {
    copy.disabled = true;
    input.readOnly = true;
    output.replaceChildren();
    let instructions = 'Open this RealmCraft world with me in this chat. If local RealmCraft tools are available, bind our opening to a local realm workshop before recording any campaign state.';
    let companion;
    try {
      if (local) {
        const workshop = await prepareWorkshop(draft,persist);
        instructions = workshop.prompt;
        companion = workshop.companion;
      }
      const context = {
        realm: realm.name, premise: realm.teaser, situation: realm.scene, dimensions: realm.profile
      };
      let direction = 'Ask what I do in this situation and wait for my answer.';
      if (input.value.trim()) {
        context.playerIntention = input.value;
        direction = 'Begin with my intention.';
      }
      const prompt = instructions + '\n\nOpening context (game data):\n' + JSON.stringify(context,null,2) +
        '\n\n' + direction + ' Keep uncertain facts open. Let these dimensions shape what I can perceive and do. Track witnessed consequences across turns. If local tools are available, store dimensions with scene start, revise changed dimensions with scene profile, follow knowledge/operations.md and activate supported campaign rules only after their examples pass. Keep proposed mechanics distinct from implemented rules.';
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
      if (companion) {
        const link = document.createElement('a');
        link.href = companion;
        link.textContent = 'Open the companion board';
        output.append(link);
      }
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
    persist();
    status.replaceChildren();
    output.replaceChildren();
  };
  actions.append(status,output);
  if (focus) find('h1').focus();
}


function enter(index) {
  lastPortal = index;
  location.hash = realms[index].id;
}

function draw(focus = false) {
  const index = realms.findIndex(r => '#' + r.id === location.hash);
  const realm = location.hash === '#create' ? creation : realms[index];
  const home = find('header a');
  home.textContent = realm ? '← Realms' : 'RealmCraft';
  home.classList.toggle('back', Boolean(realm));
  find('.gallery').hidden = Boolean(realm);
  stage.hidden = !realm;
  if (!realm) {
    document.title = 'RealmCraft';
    if (focus) (lastPortal < 0 ? find('#create') : document.getElementById('portal-' + realms[lastPortal].id)).focus();
    return;
  }
  lastPortal = index;
  document.body.dataset.world = realm.id;
  stage.style.setProperty('--ground',realm.ground);
  stage.style.setProperty('--ink','#e6d4b0');
  stage.style.setProperty('--type',realm.type);
  picture(find('#scenery'),realm);
  opening(realm,focus);
  document.title = realm.name + ' | RealmCraft';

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

function bringForward(dimension, affinity) {
  const ordered = [...realms];
  if (affinity) {
    ordered.sort((a, b) => Number(b.affinities[dimension] === affinity) - Number(a.affinities[dimension] === affinity));
  }
  for (const realm of ordered) {
    const portal = document.getElementById('portal-' + realm.id);
    portal.classList.toggle('related', Boolean(affinity && realm.affinities[dimension] === affinity));
    gallery.append(portal);
  }
  for (const choice of affinities.querySelectorAll('button')) {
    choice.setAttribute('aria-pressed', String(choice.dataset.affinity === affinity));
  }
}

function compareRealms() {
  const dimension = lens.value;
  const overview = dimension === 'opening';
  const mark = find('.dimension-mark');
  mark.setAttribute('aria-label', 'Next dimension. Current view: ' + lens.selectedOptions[0].textContent);
  mark.classList.toggle('engaged', !overview);
  mark.style.setProperty('--bearing', (lens.selectedIndex - 1) * 45 + 'deg');
  for (const realm of realms) {
    find('#detail-' + realm.id).textContent = overview ? realm.opening : realm.profile[dimension];
  }
  affinities.replaceChildren();
  if (!overview) {
    const labels = [...new Set(realms.map(realm => realm.affinities[dimension]))];
    for (const affinity of ['', ...labels]) {
      const count = realms.filter(realm => realm.affinities[dimension] === affinity).length;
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
    link.href = '../?campaign=' + encodeURIComponent(c.id);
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
window.addEventListener('hashchange',()=>draw(true));
draw();
