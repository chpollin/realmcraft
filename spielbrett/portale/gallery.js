import { visit, visitTitle, visitPassage } from './visits.js';
import { matchesAffinity, affinityGroups, affinityPassage } from './playstyles.js';

export function mountGallery({ realms, enter, button, picture }) {
  const find = selector => document.querySelector(selector);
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

  function galleryPassage(realm) {
    return affinityPassage(realm, lens.value, currentAffinity) ?? overviewPassage(realm);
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
      const labels = affinityGroups(realms, dimension);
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
  return { updateCaption };
}
