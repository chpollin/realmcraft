// Small signs drawn in one line. Each stands for one thing everywhere, and its name is on it for whoever cannot see it.

import { svg } from './dom.js';

const SHAPE = {
  you: 'M12 4a3.6 3.6 0 1 0 .1 0M4.5 20.5c.6-4.6 3.4-7 7.5-7s6.9 2.4 7.5 7',
  world: 'M2.5 19.5 9 8l4 7 2.5-4 6 8.5zM17.5 3.6a2.2 2.2 0 1 0 .1 0',
  place: 'M12 21c-4-5-6.2-8.3-6.2-11.5a6.2 6.2 0 0 1 12.4 0C18.2 12.7 16 16 12 21zM12 7.5a2 2 0 1 0 .1 0',
  people: 'M8.5 5a3 3 0 1 0 .1 0M2.5 19.5c.4-4 2.6-6.2 6-6.2s5.6 2.2 6 6.2M16 5.6a2.6 2.6 0 1 1 .4 5.1M17 13.6c2.6.3 4.2 2.3 4.5 5.9',
  scarce: 'M6 3.5h12M6 20.5h12M7.5 3.5c0 5 3 6.5 4.5 8.5 1.5-2 4.5-3.5 4.5-8.5M7.5 20.5c0-5 3-6.5 4.5-8.5 1.5 2 4.5 3.5 4.5 8.5M9.5 18.5h5',
  law: 'M12 3.5v17M7.5 20.5h9M4.5 6.5 12 5l7.5 1.5M4.5 6.5 2 13.5h5zM19.5 6.5 17 13.5h5zM2 13.5c.6 2.2 4.4 2.2 5 0M17 13.5c.6 2.2 4.4 2.2 5 0',
  faith: 'M2.5 12C5 7.8 8.3 5.7 12 5.7s7 2.1 9.5 6.3c-2.5 4.2-5.8 6.3-9.5 6.3S5 16.2 2.5 12zM12 9a3 3 0 1 0 .1 0',
  tone: 'M4.5 4.5c5 1.5 10 1.5 15 0 .5 8-2 13.5-7.5 16-5.5-2.5-8-8-7.5-16zM8 10c1-.8 2-.8 3 0M13 10c1-.8 2-.8 3 0M9 15.5c2-1.5 4-1.5 6 0',
  power: 'M6 21V3.5M6 4.5c4-2 8 2 13 0l-2.5 4L19 13c-5 2-9-2-13 0',
  thing: 'M4 8.5 12 4.5l8 4v8l-8 4-8-4zM4 8.5l8 4 8-4M12 12.5v8',
  store: 'M8.5 7.5C4 11 3 20.5 7 20.5h10c4 0 3-9.5-1.5-13zM8.5 7.5 7 3.5c3 1.2 7 1.2 10 0l-1.5 4M8.5 7.5h7',
  knowing: 'M12 6.5C9.5 4.7 6.5 4.3 3 4.7v14c3.5-.4 6.5 0 9 1.8 2.5-1.8 5.5-2.2 9-1.8v-14c-3.5-.4-6.5 0-9 1.8zM12 6.5v14',
  force: 'M13.5 2.5 5 13.5h6.5L10 21.5l9-11.5h-6.5z',
  goal: 'M12 3.5a8.5 8.5 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0M12 12h.01',
  leaf: 'M5.5 3.5h9l4 4v13h-13zM14.5 3.5v4h4M8.5 11.5h7M8.5 15.5h7',
  deeds: 'M5 4.5v15M9 4.5v15M13 4.5v15M17 4.5v15M2.5 16 19.5 8',
  die: 'M4.5 4.5h15v15h-15zM8.7 8.7h.01M15.3 8.7h.01M12 12h.01M8.7 15.3h.01M15.3 15.3h.01',
  crack: 'M12 21C5.5 16.5 3 13 3 9.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2C21 13 18.5 16.5 12 21zM12 7l-2 4 3.5 2-2 4',
  gone: 'M6 6l12 12M18 6 6 18',
  yes: 'M4.5 12.5 10 18 19.5 6.5',
  fork: 'M12 20.5v-7M12 13.5C12 9 5.5 10 5.5 4M12 13.5C12 9 18.5 10 18.5 4M3 6.5 5.5 4 8 6.5M16 6.5 18.5 4 21 6.5',
  star: 'M12 3.5l2.5 5.6 6 .6-4.5 4 1.3 6L12 16.6l-5.3 3.1 1.3-6-4.5-4 6-.6z',
  settle: 'M5 4.5v15M10 4.5v15M15 4.5v15M2.5 19.5 19.5 4.5',
  play: 'M7 4.5 19 12 7 19.5z',
  back: 'M9 5 4 10l5 5M4 10h10c4 0 6 2.3 6 5s-2 4.5-5 4.5',
  again: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 3.5v4.5H15',
  sound: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9c1.5 1.8 1.5 4.2 0 6M18.3 6.5c3 3.4 3 7.6 0 11',
  short: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9c1.5 1.8 1.5 4.2 0 6',
  silent: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5',
};

/** The sign for a kind of thing on the leaf. */
export const KIND = { mensch: 'you', volk: 'people', macht: 'power', ort: 'place', gesetz: 'law', kraft: 'force', ding: 'thing', vorrat: 'store', wissen: 'knowing' };

/** A sign. name: what it means, where no word beside it says so. */
export const icon = (key, name = '') => {
  const node = svg('svg', { viewBox: '0 0 24 24', class: `icon is-${key}`, ...(name ? { role: 'img', 'aria-label': name } : { 'aria-hidden': 'true' }) }, svg('path', { d: SHAPE[key] }));
  if (name) { const t = svg('title'); t.textContent = name; node.prepend(t); }
  return node;
};
