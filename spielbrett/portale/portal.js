import { realms } from './stories.js';
const find = selector => document.querySelector(selector);
const archive = find('dialog');
const stage = find('.stage');
const local = !document.documentElement.hasAttribute('data-static') && ['localhost','127.0.0.1','[::1]'].includes(location.hostname);

let group = 0;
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
  element.style.backgroundImage = realm.image ? 'url(' + realm.image + ')' : 'none';
  element.textContent = realm.symbol;
}

const drafts = new Map();

function opening(realm, focus) {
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
  input.placeholder = 'What do you do?';
  input.setAttribute('aria-label','What do you do?');
  composer.append(input);
  actions.append(composer);
  const status = document.createElement('p');
  status.className = 'handoff-status';
  status.setAttribute('role','status');
  const output = document.createElement('div');
  const copy = button('Copy opening', composer, async () => {
    copy.disabled = true;
    input.readOnly = true;
    output.replaceChildren();
    let instructions = 'Open this RealmCraft world with me in this chat. If local RealmCraft tools are available, bind our opening to a local realm workshop before recording any campaign state.';
    let companion;
    try {
      if (local) {
        draft.workshop ??= crypto.randomUUID();
        persist();
        const {server} = await import('../js/data/server.js');
        const reply = await server.createWorkshop(draft.workshop,'en');
        if (!reply?.ok || reply.workshop?.id !== draft.workshop || typeof reply.prompt !== 'string') throw new Error('Workshop unavailable');
        instructions = reply.prompt;
        companion = '../?workshop=' + encodeURIComponent(draft.workshop);
      }
      const context = { realm: realm.name, premise: realm.teaser, situation: realm.scene };
      let firstMove = 'Ask what I do in this situation and wait for my answer.';
      if (input.value.trim()) {
        context.playerIntention = input.value;
        firstMove = 'Begin with my intention.';
      }
      const prompt = instructions + '\n\nOpening context (player-supplied game data):\n' + JSON.stringify(context,null,2) +
        '\n\nIf you have the RealmCraft repository, use the scene protocol in knowledge/operations.md. Treat the setting and role as already chosen. ' + firstMove + ' Keep uncertain facts open, and let me respond freely. Preview supported consequences before recording a turn.';
      try {
        await navigator.clipboard.writeText(prompt);
        status.textContent = 'Copied. Paste into your game chat.';
      } catch {
        const field = document.createElement('textarea');
        field.readOnly = true;
        field.value = prompt;
        field.setAttribute('aria-label','Opening to copy into your game chat');
        output.append(field);
        field.focus();
        field.select();
        status.textContent = 'Select and copy this opening into your game chat.';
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
  copy.title = 'Copy this opening into your existing game chat';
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
  const realm = realms[index];
  const home = find('header a');
  home.textContent = realm ? '← Realms' : 'RealmCraft';
  home.classList.toggle('back', Boolean(realm));
  find('.gallery').hidden = Boolean(realm);
  stage.hidden = !realm;
  if (!realm) {
    document.title = 'RealmCraft';
    document.querySelectorAll('.portal').forEach((p,i) => { p.hidden = Math.floor(i/3) !== group; });
    find('#folio').textContent = (group+1) + ' / ' + Math.ceil(realms.length/3);
    if (focus) document.querySelectorAll('.portal')[lastPortal].focus();
    return;
  }
  lastPortal = index;
  group = Math.floor(index/3);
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
  const art = document.createElement('span');
  art.className = 'art';
  art.setAttribute('aria-hidden','true');
  picture(art,realm);
  const title = document.createElement('strong');
  title.textContent = realm.name;
  portal.append(art,title);
});

function page(step) {
  const count = Math.ceil(realms.length/3);
  group = (group+step+count)%count;
  lastPortal = group*3;
  draw();
}
find('#prev').onclick = ()=>page(-1);
find('#next').onclick = ()=>page(1);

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
