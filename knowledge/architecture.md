---
title: Architecture
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: en
created: 2026-12-28
updated: 2026-12-29
template:
  name: Architecture template
  version: 0.4
  url: https://dhcraft.org/Promptotyping/templates/architecture.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [specification, game-rules, testing]
---
# Architecture

How the game is built and where the boundaries lie.

```
realm/    the version developed further, after the open rulebook
play/     the first browser version          -> uses game/
game/     rules of play/, and the game in conversation
shared/   what both browser versions need: server, LLM, talk about a world,
          drawing, style, page helpers, random numbers, place of the games
```

`realm/` and `play/` import from `shared/` and never from each other, and `shared/` knows neither of them. Either version can therefore be removed without touching the code of the other. `realm/` can also begin with a world made in `play/`, which it reads from the player's `games/worlds/`, and a test in `tests/shared/` uses `realm/`. A version tells `shared/http.mjs` its commands and `shared/llm.mjs` its prompts and tasks.

## The game in conversation

```
player  <->  LLM in the player's harness
                 |  tools (MCP)            |  shell
             game/mcp.mjs              game/cli.mjs
                 \                         /
                    game/session.js        one set of commands, game files
                           |
                      game/core/           rules without files, network or clock
                           |
                      game/worlds/         worlds as data
```

| Part | Task |
|---|---|
| `game/core/game.js` | founding, weighing, acting and the end of a round |
| `game/core/state.js` | constants and helpers all other parts use |
| `game/core/deed.js` | what an open deed does and shows |
| `game/core/scenes.js` | choice and cast of situations, and scenes that return |
| `game/core/customs.js` | how customs arise, bind and break |
| `game/core/talk.js`, `views.js` | conversations, and what can be seen |
| `game/core/ending.js` | outcome, fates and what still comes out |
| `game/core/seats.js` | what belongs to a single player |
| `game/core/night.js` | secret deeds and the order in which they are resolved |
| `game/core/goals.js` | goals the rules can check |
| `game/core/world.js` | checks a world before it is played |
| `game/core/traits.js` | what a deed can show, and the effects a custom can have |
| `game/core/readings.js` | the built-in readings of repeated deeds |
| `game/core/deck.js` | situations every world can use |
| `game/core/bot.js` | simulated players for balance tests |
| `game/session.js` | commands, game files, the rule that weighing precedes acting |
| `game/guide.md` | instructions for the game master, delivered by both entrances |
| `play/server.mjs` | the browser game: HTTP on this computer only |
| `play/table.mjs` | turns words into commands of `game/session.js` and results into views for all and for one player |
| `play/worlds.mjs` | makes, checks, repairs and keeps the worlds of the players |
| `play/kit.mjs`, `play/prompts/`, `play/public/` | what this version asks of the LLM, its prompts and its page |
| `realm/` | see its [README](../realm/README.md) |
| `shared/http.mjs` | the server of both versions, on this computer only |
| `shared/llm.mjs` | one warm process of the harness per task, with its waiting times, retries and queue |
| `shared/harness.mjs` | how Claude Code, Codex or any other program is found, started and read. Claude Code and Codex are started without tools and settings |
| `shared/talk.mjs`, `shared/prompts/` | the talk in which a world is thought up, and the prompts for it and for the drawings |
| `shared/artist.mjs`, `shared/draw.mjs` | have a place or face described in building blocks and compute its drawing |
| `shared/style.mjs` | which style a world begins with, and how far it may move at once |
| `shared/rng.js`, `shared/games.mjs` | seeded random numbers stored in the game, and the folder of the games |
| `shared/public/` | helpers of the page, its style sheets and the drawings, the signs (`icon.js`) and the sounds computed in the browser (`sound.js`) |
| `.claude/commands/spielen.md` | starts a game in Claude Code |
| `.mcp.json` | registers the server for harnesses that read this file |

## Boundaries of `game/` and `play/`

- The rules decide, the LLM narrates. No command accepts a value for a stock, a bond or a custom. Two exceptions are checked against limits, namely the start values and laws of an own world and the effects of a proposed reading.
- Views contain only what the player can know. Secrets of people and hidden sides of a situation leave the core through talking or under torture, or when somebody publishes them. For a world the leading LLM built in conversation this protects nothing. For a world made in the browser it does, because a separate call wrote it and the page shows it without its secrets ([OR-9](specification.md#open-requirements)). The LLM must not read the game files or the worlds during play, which the guide asks for and nothing enforces.
- Worlds and proposals written by an LLM are untrusted data and are checked field by field before use.
- Worlds made in the browser lie in `games/worlds/` and are offered by the command line and the MCP server too.
- Game files lie in `games/`, outside version control, because they are private. A game's name may contain only lower-case letters, digits and hyphens, so it cannot point elsewhere.
- A game file is written to a temporary file and renamed. A lock keeps two windows from changing one game at the same moment.
- With several players the private part of each lies in `state.players` and is laid open only by `sit()` in `seats.js`. At rest the state shows the holder's strain and trust and the knowledge everyone shares. `look` without a player is the view for all.
- With several players `act` only declares the open deed. `secret` ends one player's private moment, and the last one resolves the round. What a player weighed alone is stored apart and appears in no other view.
- There is no login between players. The file of a game contains all secrets in plain text, and the page covers the screen between two private turns.
- Games for several players run through `session.js`, the browser game and the command line. The MCP server offers the game for one player.

## The game after the open rulebook

The world is a list of things with one sentence each, and the rules know only their notches, cracks, sides, plans, places and whether they are known, besides one counted store and the signs of the aim. This makes any world playable, from a village to an empire, because nothing in the code presupposes a certain kind of community. The LLM weighs a deed by naming things from the list, proposes what is gained and lost as operations, and the code counts, limits and applies them. An operation that is not on the list, names something unknown or weighs too much is left out or sent back.

What the LLM may set are the difficulty, up to three things on each side with one or two points, whether a deed is certain, breaks a rule or shakes everyone, and what is gained and at stake. `judge()` in `core/rules.js` holds each of these to its limits, never lets something unknown help, and puts a loss where none was named. The player reads the result before the roll and can object.

A game is one file in `games/realm/` with the world as it was made (`world`), its style (`look`), the drawings that exist (`drawn`) and the game itself (`state`). Of the state the most important fields are `things`, the leaf, `orders` what is given in this round, `aside` the talk, orders and near miss of each player who is alone, `strikes` the attacks that wait for a defence, `plot` what the powers have decided, `demand` the price asked for, `deeds` and `told` what happened, and `secrets` the hidden aims. `begin` in `core/rules.js` and in `table.mjs` sets the others. `unseen` keeps what signs, plans, notches and the store were before a secret deed, and what each player added, until everybody was alone. `benched` names the players whose person died while nobody was free, and `facts` in the last entry of `told` keeps the results of the round for a page that is loaded anew. Whoever adds or changes a field looks at `carry` too. The state goes through these phases, and a command that does not fit the phase is refused.

```
aim  ->  open  ->  scene  ->  run  ->  alone  ->  tell  ->  scene
                   orders     carried   the others   the round is told
                              out       in secret
run stops at a near miss until the player has decided
parry: an attack on another player waits for the defence, during run or after alone
tell is close when a plan or the aim is complete  ->  years  ->  scene of the next chapter, or over
```

With one player `alone` is skipped. Several orders can be weighed at once. Everything else happens one at a time in each game, which `table.mjs` keeps in memory, so two servers on one folder would not notice each other. The file is read again before each change, because drawings arrive while people play.

The page keeps nothing the server does not have. Loaded again, it shows what was still to be read, namely how a chapter ended with its secrets, or what happened last. What it asks for goes to the server one after the other, so that a round waits for a stake that was just added.

A map is a list of places with a point each. `public/js/land.js` keeps the points apart and makes provinces and neighbours of them. Both the server, through `core/map.js`, and the page use this one file, so what is a neighbour in the rules has a common border on the screen. The LLM names places, owners, ways and rumours (`prompts/chart.md`), and the program repairs what cannot be, such as a way that jumps or an owner who does not exist.

Besides the drawings, five kinds of calls run in the background while people read or think, namely the depths of a world, its map, the signs of an aim, the next moves of the powers and the change of the drawing style. A round waits for the moves for a short time and goes on without them if they fail.

A world is built in two calls. The first gives what players see and is shown while it is written. The second adds what is hidden and runs while people read, and the first telling waits for it. The style is chosen in the first, so the page takes on the colours of the world within the first seconds.

The rulebook is one file, `realm/rules.md`. The prompts contain it in German in every case, and the page shows it in the language of the game. Its English form lies in `realm/languages/en.md`, and a test holds the chapters of both and the numbers written as digits against each other. A limit written as a word can drift unnoticed.

The LLM receives what the players do not know, marked as unknown, when it weighs a deed, tells the first scene, a round or the years, and proposes signs. What one player made or did in secret goes to the weighing and, after the chapter, to the years, and is left out of the telling and the signs. Only the prompt keeps the LLM from naming what is hidden. The program masks the names and effects in the rows of a judgement. The free sentences of the LLM, such as what an order means and what it brings, pass unchecked. This differs from `play/`, where each call receives only what the table or the one person may know.

`REALMCRAFT_PLAY_PORT` sets the port of a server for both browser versions, `REALMCRAFT_GAMES` the folder of the games and `REALMCRAFT_LLM=fake` the fixed answers. Work on the code uses all three, so that it never meets the owner's games. In PowerShell:

```powershell
$env:REALMCRAFT_LLM='fake'; $env:REALMCRAFT_GAMES="$env:TEMP\realmcraft"; $env:REALMCRAFT_PLAY_PORT='4399'; npm run realm
```

Without the first variable the same server asks a real LLM.

### Languages

Every sentence `realm/` shows to players stands in the code in German and is marked with the tag `tr` from `shared/public/js/say.js`. The German text with `{0}` for what is put in is its key in a book. `shared/languages.mjs` collects the keys from the sources, finds the book of a language, and has the LLM write one that is missing (`shared/prompts/translate.md`), first the terms of the rules and then all sentences and chapters at once. A translation that loses a place for a name is asked for once more and then said in English. The books that come with the game lie in `realm/languages/`, the others in `games/languages/`.

A world records the language it was invented in, and its games stay in it. The server sets the language for each request, and work that goes on in the background inherits it. The prompts are German in every case. `inTheirs` names the language of the players in them, while keys and fixed values such as „wir“ stay. Two checks read words and therefore know German and English only, namely whether a sign says what the program counts for it, and which sounds a place has. For other languages the first trusts the LLM, and the second falls back to wind.

A new sentence in `realm/` or `shared/` gets the tag and a line in `realm/languages/en.json`. A test names what is missing. A changed rule is changed in both rulebooks. Books that the LLM has written on somebody's computer are completed when the language is chosen again, and their rulebook is then written anew. If only the rulebook has changed, it stays old (upgrade: keep a mark of the German text beside it).

## The first browser version

[play/README.md](../play/README.md) is the contract between server and page and the document of record for its commands and views. Four decisions shape it. The first holds for `realm/` too, and of the third only that no session stays open. Calls in `realm/` receive the last tellings and the text of the chapters, and what is hidden is kept back by the prompt alone, as described above.

- The page talks to a server on the same computer, and the server starts the harness of the person who started it. No key exists in the page or the repository. `REALMCRAFT_HARNESS` chooses between Claude Code and Codex, `REALMCRAFT_COMMAND` names any other program and goes before it, and `REALMCRAFT_MODEL` sets the model. Without it Claude Code uses `sonnet` and Codex its own default. One model serves all tasks. A program named by a command gets up to three minutes for an answer, four for a large task, and has to end with code 0 (`shared/llm.mjs`). It runs with whatever tools it was given, so an agentic program should be named with its tools switched off. Codex sends its answers in one piece, so its players see a text only when it is complete.
- Each task of the LLM has a system prompt of its own and receives only what the table or the one person may know. Its answer is checked as data. Moves the rules refuse go back to it once with the reason, and after that the player reads a sentence saying what does not work.
- No session of the LLM stays open through a game. In a small comparison on one computer an open session answered no sooner than a process that waited ready, and an LLM has no memory beyond the text it is given in either case. The server therefore gives each call what everybody has been told so far. An open session would also have heard the secrets of all players, and with this arrangement none can slip from one player's talk into another's.
- Facts of a round are shown at once and the telling follows as it is written, so a slow or failing LLM never stops a game. Without an LLM the page tells the facts themselves.

A world of the players begins as a talk (`shared/public/js/invent.js`, prompt `talk`), in both versions. The page keeps the talk and sends all of it with each turn, so the server stores nothing before a world is built, a step can be taken back, and a reload loses nothing. The building then happens in the background. How `play/` builds a world stands in its [README](../play/README.md#how-a-world-is-built).

For its drawings the LLM never writes code. It describes a place or a face in building blocks, `geometry/own.js` checks every value, and `shared/draw.mjs` computes the scene in a browser without a window.

The geometry of the bundled drawings is computed once by `npm run draw` into a folder that is not versioned. A fresh clone has to run it before a ready world is played in `play/`. The drawings of invented worlds are computed when the world is made.

## Determinism

The rules use integers and a random generator whose state is part of the game. In `game/` and `play/` the same seed and the same deeds yield the same game, whatever the order in which players finish. In `realm/` the same holds for the dice alone, because the LLM judges each deed anew. A game records the version of the rules it was started with, and in `game/` and `play/` a game of another version is refused instead of being continued wrongly. In `realm/` such a game is not changed either, and `carry` in `realm/table.mjs` makes a copy that follows the present rules.

## The website

The folder `site/` is one static page in English with a start prompt, one paragraph and pictures. Its stage is the living world described below. A visitor can write the sentence, which then stands in the start prompt. The harness follows `START.md` and opens the game with `?world=`, where the sentence waits in the input line, and with `?language=`, which counts before the language of the browser and after a choice made on the page. The workflow copies the programs of the drawing beside the page, and `site/world.js` holds only what belongs to the page itself. The game cannot run there, because it starts a harness on the computer of whoever plays.

### The living world

The website and the first page of `realm/` share it. In `shared/public/drawing/`, `land.js` decides from a sentence what the land is like, what stands on it and what happens in a hundred years, and a shader renders any year of it as distance, light and material. `pencil.js`, the drawing program of the game, turns that into a drawing in one of its techniques. `living.js` leads through the years, and every law changes technique and colours of the page.

No LLM takes part, so these worlds are sketches from a few key words and from lot. `land.js` knows the key words in several European languages, and `living.js` invents sentences of its own in fewer (`LANGUAGES`). A sentence whose words are not known still gives a world, which then comes from lot. Languages for which `living.js` has no sentences show one example in ever new styles. The events and laws of a hundred years exist in English and are shown on the website only. The sketch is not the drawing the game makes of a built world, and it has no part in the rules.

On the first page of the game the sentence in the line becomes the world on the stage while it is written. The colours of this sketch go along into the talk, until the built world brings a style of its own. `living.js` also sketches the picture of a saved world that has no drawing. Without WebGL 2 the website shows a finished drawing and the game a sheet of paper.

## The hooks

`.claude/settings.json` still starts the scripts in `tools/hooks/`, which use `tools/harness/`. `guard-state.mjs` keeps agents from writing into the owner's `campaigns/`, which lie on the owner's computer outside version control. The other two served the agents of the earlier game, whose engine is gone.
