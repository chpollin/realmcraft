import { visit, visitTitle, visitPassage } from './visits.js';
import { matchesAffinity, affinityGroups, affinityPassage } from './playstyles.js';

export function mountGallery({ realms, enter, button, picture }) {
  const find = selector => document.querySelector(selector);
  const gallery = find('.portals');
  realms.forEach((realm,i) => {
    const portal = button('',gallery,()=>enter(i));
    portal.className = 'portal';
    portal.id = 'portal-' + realm.id;
    const art = document.createElement('span');
    art.className = 'art';
    art.setAttribute('aria-hidden','true');
    picture(art,realm);
    const title = document.createElement('strong');
    const detail = document.createElement('span');
    detail.className = 'portal-detail';
    detail.id = 'detail-' + realm.id;
    portal.setAttribute('aria-describedby',detail.id);
    const caption = document.createElement('span');
    caption.className = 'caption';
    caption.append(title,detail);
    portal.append(art,caption);
  });

  const lens = find('#lens');
  const affinities = find('#affinities');
  let currentAffinity = '';

  function bringForward(dimension, affinity) {
    currentAffinity = affinity;
    const ordered = [...realms];
    if (affinity) {
      ordered.sort((a, b) => Number(matchesAffinity(b, dimension, affinity)) - Number(matchesAffinity(a, dimension, affinity)));
    }
    for (const realm of ordered) {
      const portal = document.getElementById('portal-' + realm.id);
      portal.classList.toggle('related', Boolean(affinity && matchesAffinity(realm, dimension, affinity)));
      updateCaption(realm, portal);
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

  function updateCaption(realm, portal = document.getElementById('portal-' + realm.id)) {
    const record = visit(realm.id);
    const label = visitTitle(realm, record);
    const passage = affinityPassage(realm, lens.value, currentAffinity)
      ?? (record.scene || record.portable ? visitPassage(realm, record) : realm.opening);
    portal.querySelector('strong').textContent = label;
    portal.setAttribute('aria-label', label);
    portal.querySelector('.portal-detail').textContent = passage;
  }
  return { updateCaption };
}
