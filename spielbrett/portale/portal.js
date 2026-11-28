import { realms } from './stories.js';
const find = selector => document.querySelector(selector);
const archive = find('dialog');
const stage = find('.stage');
const local = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const fallback = new Map();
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

function saved(realm) {
  const key = 'realmcraft.probeszene.' + realm.id;
  let choice = fallback.get(key);
  try { choice = localStorage.getItem(key) ?? choice; } catch {}
  return choice === '0' || choice === '1' ? Number(choice) : null;
}

function remember(realm, choice) {
  const key = 'realmcraft.probeszene.' + realm.id;
  if (choice === null) fallback.delete(key);
  else fallback.set(key, String(choice));
  try {
    if (choice === null) localStorage.removeItem(key);
    else localStorage.setItem(key, String(choice));
  } catch {}
  draw(true);
}

function enter(index) {
  lastPortal = index;
  location.hash = realms[index].id;
}

function draw(focus = false) {
  const index = realms.findIndex(r => '#' + r.id === location.hash);
  const realm = realms[index];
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
  document.title = realm.name + ' | RealmCraft';
  find('h1').textContent = realm.name;
  const choice = saved(realm);
  find('#scene').textContent = choice === null ? realm.scene : realm.choices[choice][1];
  const actions = find('#actions');
  actions.replaceChildren();
  if (choice === null) realm.choices.forEach(([label],i) => button(label,actions,()=>remember(realm,i)));
  else button('Replay this encounter',actions,()=>remember(realm,null));
  if (focus) find('h1').focus();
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
find('#leave').onclick = ()=>{ location.hash = 'realms'; };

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
