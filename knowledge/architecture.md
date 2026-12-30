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
updated: 2026-12-30
template:
  name: Architecture template
  version: 0.4
  url: https://dhcraft.org/Promptotyping/templates/architecture.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [specification, game-rules, testing]
---
# Architecture

How the game is built and why. The files, modules, calls and commands of `realm/` stand in its [README](../realm/README.md).

```
realm/    the version developed further, after the open rulebook
shared/   what both browser versions need
play/     the first browser version          -> uses game/
game/     rules of play/, and the game in conversation
```

`realm/` and `play/` import from `shared/` and never from each other, and `shared/` knows neither of them, so either version can be removed. Two ties remain. `realm/` can begin with a world made in `play/`, which it reads from the player's `games/worlds/`, and tests in `tests/shared/` use `realm/`.

## The game after the open rulebook

### Who decides what

The LLM judges and tells, the program counts, limits and remembers. A world is a list of things with one sentence each. The rules know only their notches, cracks, sides, plans, places and whether they are known, besides one counted store and the signs of the aim.

The LLM weighs a deed by naming things from the list and proposes gain and loss as operations. `judge()` in `core/rules.js` holds the difficulty, the number of things on each side and their weight to limits, never lets something unknown help, and puts a loss where none was named. The player reads the result before the roll and can object.

### A saved game

A game is one file in `games/realm/` with the world as it was made (`world`), its style (`look`), the drawings that exist (`drawn`) and the game itself (`state`). `begin` in `core/rules.js` and in `table.mjs` sets the fields of the state. The least obvious are these.

- `aside` holds the talk, orders and near miss of each player who is alone, `strikes` the attacks between players that wait for a defence, `plot` what the powers have decided.
- `facts` in the last entry of `told` keeps the results of the round for a page that is loaded anew.
- `with`, `still` and `spares` on an agreement name the power, whether its plan rests and whom it leaves alone. `readPlot` and `powersMove` in `core/rules.js` hold the power to it unless its move says `breaks`.
- `from.by` on a thing names the player whose secret order it came from. Its words are shown to nobody else until the chapter ends.
- `unseen` holds what signs, plans, notches and the store were before a secret deed, and what each player added, until everybody was alone.
- `benched` names players whose person died while nobody was free to go on as.

A game records the `RULES` number it was started with, and one with another number is never changed. `carry` in `table.mjs` makes a copy that follows the present rules, so whoever adds or changes a field looks at `carry` too.

The phases follow one another like this, and a command that does not fit is refused.

```
aim  ->  open  ->  scene  ->  run  ->  alone  ->  tell  ->  scene
                   orders     carried   the others   the round is told
                              out       in secret
run stops at a near miss until the player has decided
parry: an attack on another player waits for the defence, during run or after alone
tell is close when a plan or the aim is complete  ->  years  ->  scene of the next chapter, or over
```

With one player `alone` is skipped. Several orders can be weighed at once, and everything else happens one at a time. This lock lives in memory, so two servers on one folder would not notice each other. The file is read again before each change, because drawings arrive while people play. A page sends the round and, when it carries one out, whom it has orders for, and the server refuses one that has fallen behind. The view of one player is given out only while that player is alone. A file that cannot be read is named on the first page (`broken`) and left as it is.

The page keeps nothing the server does not have, and loaded again it shows what was still to be read. The same seed gives the same dice, but no game can be repeated that way, because the LLM judges each deed anew.

### What runs while people read

A world is built in two calls. The first writes what players see and is shown while it is written, root and style among its first fields, so the page soon takes on the colours of the world. The second adds what is hidden, and the first telling waits for it. Map, signs, the next moves of the powers, the change of style and the drawings also run in the background. A round waits a short time for the powers and goes on without them if they fail.

### Map

A map is a list of places with a point each. Server and page use one file, `public/js/land.js`, to make provinces and neighbours of them, so a neighbour in the rules has a common border on the screen. The LLM names places, owners, ways and rumours (`prompts/chart.md`), and the program repairs what cannot be, such as a way that jumps or an owner who does not exist.

What the map is made of is a separate, later call (`prompts/land.md`), because it needs the finished places and works the same for a world made before there were forms. It names one of six forms, and `atlas` in `land.js` makes neighbours of the same points for each. Rooms and storeys are parts of a rectangle and have doors, islands and networks have ways, the others have borders. A place that comes later divides one room and moves no other.

If the world lies at a real place, the call also names today's place for each point, and `survey.mjs` looks them up. Three decisions shape it.

- The LLM has no tools, so the program asks. It sends names of real places and nothing of the world. Nominatim allows one request in a second, which is why the lookup takes about half a minute and runs while people read.
- Real places lie too close together for names and figures. `lay` pushes them apart in small steps, which keeps their directions, and bends rivers and streets by the same shift, so that everything stays on its side of the river. The map is therefore true in its order and not in its distances.
- A place that cannot be found takes the coordinates the LLM knows, and without those the direction in which it was invented. If fewer than half are found, or there is no network, the map stays invented.

Nothing moves once somebody has given an order, since neighbours would change. Lines and photographs lie in the folder of the game (`land.json`, `<place>.jpg`), and the page only learns of photographs of places that are known. Farther across than a city side streets are fetched only where the game plays, and beyond a region only the positions are real. OpenStreetMap has coasts and no seas, so `sea` in `survey.mjs` joins the pieces of coast and closes them far outside the window. If a coast breaks off, no surface is drawn. Places one has only heard of are laid at a free spot of the rim, so that the sheet does not grow in height and its names stay legible.

### What the LLM knows of secrets

- What one player has made or changed in secret goes to that player's own calls and to one other, `prompts/snare.md`. It is asked at the same moment as the judgement of somebody else, gets the secrets and the words of the order, and answers only with ids, whether one of them is in the way or is found. The program adds it as something unknown. It finds no secret agreement for somebody who only asks. What a secret deed changed in the store, a plan or a sign is handed over as the page shows it. The telling hears of a failed secret deed without the sentences that name something hidden. Two calls have to know a secret and write a sentence others read. The defence receives the secret attack it is about, and a power what was agreed with it in secret. There only the prompt keeps the LLM silent. For the other calls `tests/realm/secrets.test.js` reads the inputs.
- Weighing an order, a defence and the years between chapters receive what is hidden in the world itself, marked as unknown, because people can be asked about it.
- The first scene and the telling of a round receive it only when one person plays. With several they get what everybody at the table knows, the traces of secret deeds and who was caught.
- The signs of an aim receive what is hidden in the world, because finding it out can be a sign. With several players they get only what everybody knows.
- The moves of a power receive its own places and people, what lies next to them, the rules, what was agreed with it and the last telling.
- The end of a chapter receives what everybody knows, and the secrets that now come to light.

Only the prompt keeps the LLM from naming what is hidden. The program masks names and effects in the rows of a judgement and replaces a trace that names what was changed or repeats words of the secret order. Other free sentences, such as what an order means, pass unchecked.

### What makes a world differ from the last one

A world has a `root`, a `voice`, a rule for its `names`, a material for its `sound` and an `air` that is always heard ([why](design.md#the-one-principle)). `core/rules.js` keeps only materials and airs it knows. A world without these fields is told calmly, precisely and drily.

- `shapeOf` in `core/rules.js` draws from a seed how many people, powers and laws a world begins with, its manner of telling and two drawing techniques, which can be the same one twice. Techniques of the last four worlds are left out.
- `used` in `table.mjs` tells the LLM the names of people, roots, sounds and laws of the last eight worlds on this computer, copies not counted (`latest`).
- `about` in `table.mjs` hands root, voice and names to the later calls, so that a world keeps its manner. After the years between chapters the voice can be another one.

### Languages

Every sentence `realm/` shows to players stands in the code in German and is marked with the tag `tr` from `shared/public/js/say.js`. The German text with `{0}` for what is put in is its key in a book. `shared/languages.mjs` finds the book of a language and has the LLM write one that is missing. The books that come with the game lie in `realm/languages/`, the others in `games/languages/`.

A world records the language it was invented in, and its games stay in it. The prompts and the rulebook in them are German in every case, and `inTheirs` names the language of the players.

Two places read words and know German and English only. One checks whether a sign says what the program counts for it, and for other languages it trusts the LLM. The other takes the sounds of a place from the words of the scene in a world that names no `air`. Where it knows no word the place sounds of wind.

A new sentence in `realm/` or `shared/` gets the tag and a line in `realm/languages/en.json`, and a test names what is missing. A changed rule is changed in both rulebooks. A test compares their chapters and the numbers written as digits, so a limit written as a word can drift unnoticed. A book the LLM has written is completed, its rulebook included, when its language is chosen again and sentences are missing. If only the rulebook has changed, it stays old (upgrade: keep a mark of the German text beside it).

## What `shared/` holds

The server that answers only its own page (`http.mjs`), the way to the LLM (`llm.mjs`, `harness.mjs`), the talk about a world with its prompts, the drawings and how far a style may move at once (`artist.mjs`, `draw.mjs`, `style.mjs`), the books of the languages, the random numbers, and in `public/` helpers, style sheets, drawings, signs and sounds of the page.

### How the LLM is reached

The server on the player's computer starts the player's own harness. No key exists in page or repository.

- `REALMCRAFT_HARNESS` chooses `claude` or `codex`. Without it the first one found leads.
- `REALMCRAFT_COMMAND` names any other program as a JSON list and goes before that choice.
- `REALMCRAFT_MODEL` sets the model for all tasks. Without it Claude Code uses `sonnet` and Codex its own default.
- Every call is a process of its own without memory, so what it needs from earlier rounds is handed over each time. An open session answered no sooner in a small comparison and would have heard the secrets of all players.
- Claude Code and Codex are started without tools and settings. A program named by a command keeps its tools, so an agentic one should be named with them switched off. It has to end with code 0.
- Codex and a named program send their answer in one piece, so players see a text only when it is complete.

### The talk and the drawings

The page keeps the talk about a world (`public/js/invent.js`) and sends all of it with each turn, so the server stores nothing before a world is built, a step can be taken back, and a reload loses nothing.

For the drawings the LLM never writes code. It describes a place or a face in building blocks, `geometry/own.js` checks every value, and `shared/draw.mjs` computes the scene in a browser without a window.

### Effects and sound

`realm/public/js/effects.js` holds weather, banner, die and shaking of the map and chooses sound and mark for what happened. It decides nothing.

`shared/public/js/sound.js` computes every sound in the browser without a file. The world names the material of its tones and up to two layers of its place, and its title fixes their row and pitch. A world that names no material gets one from its title. The weather uses the same layers. How it should sound stands in [design.md](design.md#forms-signs-and-sounds).

### The living world

The website and the first page of `realm/` share it. In `shared/public/drawing/`, `land.js` decides from a sentence what the land is like and what happens there in a hundred years, a shader renders any year of it, and `pencil.js`, the drawing program of the game, turns that into a drawing. `living.js` leads through the years, and every law changes technique and colours of the page.

No LLM takes part, so these worlds are sketches from a few key words and from lot, without a part in the rules. `land.js` knows the key words in several European languages, and `living.js` invents sentences of its own in fewer (`LANGUAGES`). Without a known word the lot decides. The events and laws of a hundred years exist in English and are shown on the website only.

On the first page of the game the colours of this sketch go along into the talk, until the built world brings a style of its own. Without WebGL 2 the website shows a finished drawing and the game a sheet of paper.

## The website

The folder `site/` is one static page in English with the living world as its stage. The workflow copies the drawing programs beside the page. A sentence a visitor writes stands in the start prompt. The harness follows `START.md` and opens the game with `?world=`, where the sentence waits in the input line, and with `?language=`, which counts before the language of the browser and after a choice made on the page. The game cannot run there, because it starts a harness on the player's computer.

## Working on the code

`REALMCRAFT_PLAY_PORT` sets the port of a server for both browser versions, `REALMCRAFT_GAMES` the folder of the games and `REALMCRAFT_LLM=fake` the fixed answers. Work on the code uses all three, so that it never meets the owner's games. In PowerShell:

```powershell
$env:REALMCRAFT_LLM='fake'; $env:REALMCRAFT_GAMES="$env:TEMP\realmcraft"; $env:REALMCRAFT_PLAY_PORT='4399'; npm run realm
```

`games/` lies outside version control, because the games in it are private.

## Only `game/`, `play/` and the earlier game

`game/core/` holds the rules without files, network or clock, and `game/worlds/` worlds as data. `game/session.js` puts one set of commands and the game files on top, which `game/mcp.mjs` offers as MCP tools and `game/cli.mjs` to a shell. Both deliver the instructions for the game master, `game/guide.md`.

- The rules decide, the LLM narrates. No command accepts a value for a stock, a bond or a custom. What an own world or a proposed reading brings is checked against limits.
- Views contain only what the player can know. A world the leading LLM built in conversation is no secret to it, while one made in the browser is, because a separate call wrote it ([OR-9](specification.md#open-requirements)). The guide forbids reading game files or worlds during play, and nothing enforces it.
- Games lie in `games/`, worlds made in the browser in `games/worlds/`, where both entrances offer them too. A lock keeps two windows from changing one game at once.
- With several players the private part of each lies in `state.players` and is laid open only by `sit()` in `seats.js`. There is no login between players, the file contains all secrets in plain text, and the page covers the screen between two private turns.
- The MCP server offers the game for one player only. The same seed and the same deeds yield the same game, whatever the order in which players finish. A game of another version of the rules is refused.

### The first browser version

[play/README.md](../play/README.md) is the contract between server and page. It [reaches the LLM](#how-the-llm-is-reached) like `realm/` and differs in three points.

- Each call receives only what the table or the one person may know.
- Moves the rules refuse go back to the LLM once with the reason, and then the player reads what does not work.
- The facts of a round are shown at once and the telling follows, so a slow or failing LLM never stops a game.

`npm run draw` computes the bundled drawings into a folder that is not versioned. A fresh clone has to run it before a ready world is played.

### The hooks

`.claude/settings.json` starts the scripts in `tools/hooks/`, which use `tools/harness/`. `guard-state.mjs` keeps agents from writing into the owner's `campaigns/`, which lie outside version control. The other two served the agents of the earlier game.
