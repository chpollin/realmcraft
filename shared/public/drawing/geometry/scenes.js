// All scenes by name. Each has a camera, people and things. The engine computes what the pencil draws.
import { churchyard } from './churchyard.js';
import { city } from './city.js';
import { general } from './general.js';
import { landscape } from './landscape.js';
import { portraits } from './portraits.js';
import { ship } from './ship.js';

export const scenes = { ...portraits, ...churchyard, ...general, ...landscape, ...ship, ...city };
