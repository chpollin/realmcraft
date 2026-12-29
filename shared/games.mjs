// Where the games and worlds of the player lie. Tests and trials name a folder of their own.

import { fileURLToPath } from 'node:url';

export const GAMES = process.env.REALMCRAFT_GAMES ?? fileURLToPath(new URL('../games', import.meta.url));
