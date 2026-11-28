// Keyboard and screen-reader equivalent of the canvas: every known unit and
// place as a button that selects it and moves the map to it.

import { el } from '../dom.js';
import { icon } from '../icons.js';
import { peopleName, tileInfo } from '../data/adapter.js';
import { t } from '../i18n/index.js';

export function renderOrtsliste(api) {
  const { model } = api;
  const nav = document.getElementById('ortsliste');
  const units = model.units.filter((u) => model.known[`${u.q},${u.r}`]);
  const places = model.places.filter((p) => model.known[`${p.q},${p.r}`]);
  const item = (o, kind, meta) => el('li', {},
    el('button', {
      class: 'ort-btn',
      type: 'button',
      onclick: () => {
        api.select({ kind, id: o.id, q: o.q, r: o.r }, { fly: true });
        nav.classList.remove('is-open');
        document.querySelector('#zoom [aria-controls="ortsliste"]').setAttribute('aria-pressed', 'false');
        document.getElementById('kontext-titel')?.focus();
      },
    }, icon(o.art, { size: 18 }), o.name, el('span', { class: 'meta', text: meta })));
  const owner = o => o.volk === 'spieler' ? t('board.list.own') : peopleName(model, o.volk);
  const camps = units.filter(u => u.objekt === 'settlement');
  const troops = units.filter(u => u.objekt === 'unit');
  nav.replaceChildren(
    el('h2', { text: t('board.list.places') }),
    el('ul', { role: 'list' },
      ...camps.map(camp => item(camp, 'unit', owner(camp))),
      ...places.map(place => item(place, 'place', tileInfo(model, place.q, place.r).regionName))),
    el('h2', { text: t('board.list.units') }),
    troops.length ? el('ul', { role: 'list' }, ...troops.map(unit => item(unit, 'unit', owner(unit))))
      : el('p', { class: 'meta', text: t('board.list.no-units') }),
  );
}
