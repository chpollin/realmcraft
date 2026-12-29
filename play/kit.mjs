// What this version of the game asks the LLM for.

import { readFileSync } from 'node:fs';
import { REFERENCE } from '../game/session.js';
import { NIGHT } from '../game/core/game.js';
import { EFFECTS } from '../game/core/traits.js';
import { GOALS } from '../game/core/goals.js';

const lines = (o) => Object.entries(o).map(([k, v]) => `- ${k}${v ? `: ${v}` : ''}`).join('\n');

export const KIT = {
  folders: [new URL('./prompts/', import.meta.url), new URL('../shared/prompts/', import.meta.url)],
  fakes: new URL('./prompts/fake.mjs', import.meta.url),
  tasks: ['deed', 'night', 'creed', 'person', 'round', 'ending', 'change', 'talk', 'world', 'scenes', 'place', 'looks'],
  large: ['world', 'scenes', 'place', 'looks'],
  unhurried: ['ending', 'change', 'scenes', 'place', 'looks'],
  parts: {
    VERBS: lines(REFERENCE.verbs), NIGHT: lines(NIGHT), TRAITS: lines(REFERENCE.traits), SIGNS: REFERENCE.flags.join(', '), WHENS: REFERENCE.whens.filter((w) => !['any', 'promise'].includes(w)).join(', '),
    EFFECTS: Object.entries(EFFECTS).map(([k, e]) => `- ${k}: gut ist ${e.good > 0 ? '+' : '−'}, höchstens ${e.max}, Gewicht ${e.price}`).join('\n'),
    GOALS: Object.entries(GOALS).map(([k, g]) => `- ${k}: ${g.form}`).join('\n'),
    get STYLE() { return readFileSync(new URL('./prompts/style.md', import.meta.url), 'utf8').trim(); },
  },
};
