// The commands of this version's server.

import { call, get, read, request } from './net.js';

export { Failed, Refused } from './net.js';

export const start = () => get('start');
export const world = (words, id, talk) => call('world', { words, ...(id ? { id } : {}), ...(talk ? { talk } : {}) });
export const worldNow = (id) => get('world', { id });
export const begin = (setup) => call('new', setup);
export const game = (id) => get('game', { id });
export const alone = (game, player) => call('alone', { game, player });
export const say = (words) => call('say', words);
export const act = (game, token) => call('do', { game, token });
export const seal = (choice) => call('seal', choice);
export const takeover = (game, player, as) => call('takeover', { game, player, as });
export const style = (game) => get('style', { game });
export const tell = (id, onText) => read(request(`tell?${new URLSearchParams({ id })}`), onText);
