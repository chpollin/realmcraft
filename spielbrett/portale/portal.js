import {server} from '../js/data/server.js';
import {realms} from './stories.js';
const get = selector => document.querySelector(selector);
let current = realms[0];
let group = 0;
const archive = get('dialog');
const records = new Map();
function readChoice(id) {
  try { return localStorage.getItem('realmcraft.probeszene.' + id) ?? records.get(id); }
  catch { return records.get(id); }
}
function playChoice(index) {
  const value = String(index);
  records.set(current.id,value);
  try {localStorage.setItem('realmcraft.probeszene.'+current.id,value);} catch {}
  render(true);
}
function button(text,act,parent) {
  const b=document.createElement('button');
  b.type='button';b.className='action';b.textContent=text;b.onclick=act;
  parent.append(b);return b;
}
function render(focus=false) {
  const active = realms.find(r=>location.hash==='#'+r.id);
  if(active) current=active;
  const idx=realms.indexOf(current);
  group=Math.floor(idx/3);
  document.body.classList.toggle('entered',Boolean(active));
  document.body.dataset.world=current.id;
  const [ground,ink,type,cut]=current.palette;
  for(const [name,value] of Object.entries({ground,ink,type,cut})) document.body.style.setProperty('--'+name,value);
  get('.pager').hidden=Boolean(active);
  get('.folio').textContent=(group+1)+' / '+Math.ceil(realms.length/3);
  document.querySelectorAll('.portal').forEach((p,i)=>{
    p.hidden=active?i!==idx:Math.floor(i/3)!==group;
    p.setAttribute('aria-pressed',String(idx===i));
  });
  const saved=readChoice(current.id);
  const chosen=current.choices[saved];
  get('h1').textContent=current.name;
  get('#location').textContent=active ? current.book+' / '+current.time : current.time;
  get('#scene').textContent=active ? chosen?.[1] ?? current.scene : current.teaser;
  const actions=get('#actions');actions.replaceChildren();
  if(active) {
    if(chosen) {
      button('Anderen Verlauf erkunden',()=>{
        records.delete(current.id);
        try {localStorage.removeItem('realmcraft.probeszene.'+current.id);} catch {}
        render(true);
      },actions);
    } else current.choices.forEach(([label],i)=>button(label,()=>playChoice(i),actions));
    button('Zur Realm-Auswahl',()=>{location.hash='auswahl';},actions);
  } else {
    button(chosen?'Geschichte wieder öffnen':'Probeszene betreten →',()=>{location.hash=current.id;},actions);
    const a=document.createElement('a');a.href='../';a.className='action';a.textContent='Zur Spielverwaltung';actions.append(a);
  }
  if(focus) get('h1').focus();
}
realms.forEach((r,i)=>{
 const p=button('',()=>{current=r;render();},get('.portals'));p.className='portal';p.dataset.id=r.id;
 const art=document.createElement('span');art.className='window';art.setAttribute('aria-hidden','true');
 if(i<3) art.style.setProperty('--position',i*50+'%');
 else {
   art.style.backgroundImage=r.pattern;art.style.backgroundSize='auto';
   art.style.backgroundColor=r.palette[0];art.style.color=r.palette[1];
   art.style.borderRadius=r.palette[3];art.dataset.symbol=r.palette[4];
 }
 const label=document.createElement('strong');label.textContent=r.name;p.append(art,label);
});
function page(delta){const groups=Math.ceil(realms.length/3);current=realms[((group+delta+groups)%groups)*3];render();}
get('#prev').onclick=()=>page(-1);get('#next').onclick=()=>page(1);
let campaigns=[];
let availability='';
function search(){
 const q=get('#query').value.trim().toLocaleLowerCase('de');
 const list=get('.matches');list.replaceChildren();
 for(const realm of realms.filter(r=>[r.name,r.time,r.teaser,r.instrument].join(' ').toLocaleLowerCase('de').includes(q))){
   button(realm.name,()=>{archive.close();current=realm;if(location.hash && location.hash!=='#auswahl')location.hash='auswahl';else render(true);},list);
 }
 for(const c of campaigns){
   const title=(c.people?.name??c.id)+' — '+(c.status==='ended'?'Partie beendet':'Jahr '+(c.year??'–'));
   if(!(title+' '+c.id+' '+c.world).toLocaleLowerCase('de').includes(q))continue;
   const a=document.createElement('a');a.className='action';a.href='../?campaign='+encodeURIComponent(c.id);a.textContent=title;list.append(a);
 }
 if(!list.childElementCount)list.textContent='Kein passendes Portal gefunden.';
 get('#archive-status').textContent=availability;
}
async function update(){
 try{campaigns=await server.campaigns();availability='';}
 catch{availability='Gespeicherte Kampagnen sind gerade nicht erreichbar.';}
 if(archive.open)search();
}
get('#open').onclick=()=>{archive.showModal();get('#query').focus();search();update();};
get('#query').oninput=search;
archive.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();archive.close();}});
archive.addEventListener('close',()=>get('#open').focus());
window.addEventListener('focus',()=>{if(archive.open)update();});
window.addEventListener('hashchange',()=>render(true));
render();
