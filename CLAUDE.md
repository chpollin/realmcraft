# CLAUDE.md, RealmCraft

RealmCraft is a game led by an LLM. The players invent a world in their own words, and ready worlds are only examples. What they do repeatedly becomes a rule that binds them too. Three versions can be played. `realm/` is the game on a map in the browser after an open rulebook, a role-playing game with the view and the orders of a strategy game ([rules](realm/rules.md), [contract](realm/README.md)), starts with `npm run realm` on port 4322 and is the version developed further. `play/` is the first browser version, which uses the rules in `game/` and starts with `npm run play` on port 4321 ([contract](play/README.md)). `game/` also holds the game in conversation. What the two browser versions have in common lies in `shared/`, and neither of them imports from the other. The knowledge base starts at [knowledge/INDEX.md](knowledge/INDEX.md). A developer reads it, then the section `## Open` of [knowledge/journal.md](knowledge/journal.md), then the document of the task. A game master reads none of them, because they reveal situations. Code, worlds and tests are the source of truth for every number, and a knowledge document that disagrees with them is corrected.

## Roles

A session in this repository is either game master or developer.

- Game master. `/spielen` starts or continues a game. Follow [game/guide.md](game/guide.md), act only through the RealmCraft tools or `node game/cli.mjs`, and do not read `games/`, `game/worlds/` or `game/core/` during play, because they hold what the player has yet to find out.
- Developer. Builds rules, worlds, entrances and views following [knowledge/architecture.md](knowledge/architecture.md) and [knowledge/lessons.md](knowledge/lessons.md), for `realm/` also its rulebook and contract, and for `game/` and `play/` [knowledge/game-rules.md](knowledge/game-rules.md). A new mechanic is first held against [knowledge/play-evidence.md](knowledge/play-evidence.md).

## Boundaries

- Never read, print or commit `.env` or any API key.
- Never write under `campaigns/` by hand, the live campaign of the owner lives there. It belongs to the earlier game and is read with `node engine/cli.mjs` in a separate checkout of commit `319056a`.
- `games/` holds private games of the owner. Only the commands write there. Tests and trials set `REALMCRAFT_GAMES` to a temporary folder.
- `savegame.json` is an untracked file of the owner, and `schwarzkaemme/` and `design/` hold the owner's material. They stay untouched.
- The LLM narrates and proposes, the rules decide. No value is taken from the narration.
- A change to what a started game would compute raises the `RULES` number of its version, in `realm/core/rules.js` or `game/core/game.js`. The owner has a started game in `realm/`, from before the map. A game with another number is never changed there. `carry` in `realm/table.mjs` makes a copy that follows the present rules, and it has to be extended with such a change. No game of the owner in `game/` or `play/` was found on 28 December 2026.
- A rule of `realm/` is changed in `realm/rules.md` first, because players and LLM read that text, and then in `realm/core/`.
- Tests and development servers never use the owner's ports 4321, 4322, 4173, 4185, 4186, 4187 and 4190.
- `npm test` is green before a commit. A change to `site/` is looked at in a browser, built as `.github/workflows/pages.yml` builds it.
- Pushes, merges, tags and releases require the owner's instruction. A push to main also publishes the website.

## The earlier game

The strategy game left the repository on 28 December 2026. Its last state is commit [`319056a`](https://github.com/chpollin/realmcraft/tree/319056a). What is left are the hooks in `tools/hooks/` with their helpers in `tools/harness/`, which guard the owner's `campaigns/` and stay as they are.
