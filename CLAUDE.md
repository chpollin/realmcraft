# CLAUDE.md, RealmCraft

RealmCraft is a game led by an LLM. One to four people at one desktop computer invent a world in their own words, and what they do in it repeatedly becomes a rule that binds them too.

| Folder | What it is | State |
|---|---|---|
| `realm/` | the game on a map in the browser, after an open rulebook. `npm run realm`, port 4322 ([rules](realm/rules.md), [contract](realm/README.md)) | developed further |
| `play/` | the first browser version. `npm run play`, port 4321 ([contract](play/README.md)) | playable, not developed further |
| `game/` | the rules of `play/` and the game in conversation | playable, not developed further |
| `shared/` | what both browser versions need. It knows neither of them, and neither of them imports from the other | developed with `realm/` |
| `site/` | the website, published by a push to main | |
| `knowledge/` | what is known about the game | |

## Roles

- Game master. `/spielen` starts or continues a game in conversation. Follow [game/guide.md](game/guide.md), act only through the RealmCraft tools or `node game/cli.mjs`, and do not read `games/`, `game/worlds/`, `game/core/` or `knowledge/`, because they hold what the player has yet to find out.
- Developer. Everybody else.

## Before a task

Read [knowledge/INDEX.md](knowledge/INDEX.md), then `## Open` in [knowledge/journal.md](knowledge/journal.md), then the row that fits.

| Task | Read |
|---|---|
| a rule | [realm/rules.md](realm/rules.md), [specification](knowledge/specification.md), [play-evidence](knowledge/play-evidence.md) |
| a prompt or a call of the LLM | [lessons](knowledge/lessons.md), [architecture](knowledge/architecture.md) |
| a page, a drawing or a sound | [design](knowledge/design.md) |
| tests, or agents that play | [testing](knowledge/testing.md) |
| `play/` or `game/` | [game-rules](knowledge/game-rules.md), [hot-seat-concept](knowledge/hot-seat-concept.md) |

Code, worlds and tests are the source of truth. A knowledge document that disagrees with them is corrected.

## Rules of the game

1. The LLM narrates and proposes, the program decides. No value is taken from the narration.
2. Nothing follows from a roll that could not be read before it, on the page or in the rulebook.
3. What only one player knows never shows on a shared page.
4. A world follows from its root, one sentence. Voice, names, laws, drawing, colours, weather and sounds come from it and fit together. What the player says goes before all of it.
5. What an LLM would always choose alike is drawn by the program or excluded by what earlier worlds had. A prompt gives no fixed number where worlds should differ.
6. Players say what they do in their own words. No move is offered ready to click.
7. A picture or a sign comes before a sentence, and a sentence stands in one place only.
8. There are sounds and no music.

## Rules for changes

1. A rule of `realm/` is changed in `realm/rules.md` first, then in `realm/languages/en.md` with the same chapters and numbers, then in `realm/core/`.
2. A change to what a started game would compute raises `RULES` in `realm/core/rules.js` or `game/core/game.js` and extends `carry` in `realm/table.mjs`. A game with another number is never changed, only copied. The owner has a started game in `realm/` from before the map.
3. Every sentence the program shows is German with the tag `tr` and has its English form in `realm/languages/en.json`.
4. Pages are built for a desktop. A phone only has to show nothing broken. A changed page is looked at in a browser with a real world at 1280 × 800 and 1600 × 900.
5. A change to a prompt is tried with a real LLM, because the test LLM answers alike whatever the prompt says.
6. `npm test` and `npm run check` are green before a commit. A change to `site/` is built as `.github/workflows/pages.yml` builds it and looked at.
7. What was learned goes into its knowledge document in the same commit. The journal says what was decided and why, feedback of the owner goes into `design.md` as a paraphrase.

## Boundaries

- Never read, print or commit `.env` or any API key.
- `games/` holds private games of the owner. Only the commands write there. Tests and trials set `REALMCRAFT_GAMES` to a temporary folder, and no world of the owner is named in the repository.
- Never write under `campaigns/` by hand, the live campaign of the owner lives there. It belongs to the earlier strategy game, which left the repository and ends at commit [`319056a`](https://github.com/chpollin/realmcraft/tree/319056a). It is read with `node engine/cli.mjs` in a separate checkout of that commit. The hooks in `tools/hooks/` with their helpers in `tools/harness/` guard it and stay as they are.
- `savegame.json` is an untracked file of the owner, and `schwarzkaemme/` and `design/` hold the owner's material. They stay untouched.
- Tests and development servers never use the owner's ports 4321, 4322, 4173, 4185, 4186, 4187 and 4190.
- Pushes, merges, tags and releases require the owner's instruction. A push to main also publishes the website.
