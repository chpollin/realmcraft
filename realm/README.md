# The game after the open rulebook

`npm run realm` serves the game at `http://127.0.0.1:4322/`. One to four people play at one screen. They invent a world, say what they want in it and may try anything. They do so in their own language. The rules stand in [rules.md](rules.md) in German and in [languages/en.md](languages/en.md) in English, and players read them on the page in the language of their game. The prompts always contain the German text. A rule is changed there first, in both languages, then in `core/`.

## Parts

| Path | Task |
|---|---|
| `rules.md` | the rulebook |
| `languages/` | the English rulebook and the English book of all sentences. How languages work stands in [architecture.md](../knowledge/architecture.md#languages) |
| `core/things.js` | what stands on the leaf („Setzung“), its notches and cracks, and the few operations that can change it |
| `core/map.js` | where everything is: places, neighbours, rumours, owners, and the way of a power over the land |
| `core/rules.js` | weighing, rolling, the store, prices, inventing, the signs of the aim, attacks between players, the moves of foreign powers, chapters and death, without files, network or clock |
| `survey.mjs` | the land of a world at a real place, from OpenStreetMap, Wikidata and Wikimedia Commons |
| `table.mjs` | the course of a game: asks the LLM, lets the rules decide, stores the game, and shows each player what they may know |
| `prompts/` | one system prompt per task. `fake.mjs` answers in tests |
| `public/` | two pages. `index.html` leads into a game, with a [living world](../knowledge/architecture.md#the-living-world) on its first page, and `game.html` is the game on its map. What both versions share comes from [`shared/`](../shared/) |
| `server.mjs` | names the commands |

### Modules of the page

| Module | Task |
|---|---|
| `main.js`, `begin.js`, `tongue.js` | `index.html`: the start, the way from an idea to a game, the choice of a language |
| `game.js` | the course of a game, one function for each phase |
| `panels.js`, `event.js`, `judge.js`, `bands.js` | what stands around the map, the card that has to be answered, the judgement of an order with the die, and how a roll ends |
| `effects.js` | weather, die, banner and marks over the map. It decides nothing |
| `map.js`, `land.js`, `glyphs.js`, `tokens.js` | the map, its provinces, its small signs, and faces and places out of the drawings |
| `leaf.js` | the book with the leaf, the deeds, the story and the rulebook |
| `stage.js`, `invent.js`, `lines.js` in `shared/` | the page before the game with its input line, the talk about a world, and the kinds of lines above it |

### Calls of the LLM

Each has a prompt of the same name, those of `talk`, `place`, `looks` and `translate` in `shared/prompts/`. `prompts/ops.md` and `prompts/style.md` are parts of others.

| Call | When | Checked by |
|---|---|---|
| `talk` | each turn of the talk | the page (`invent.js`) |
| `build`, `depth`, `chart` | a world is written, then what is hidden in it, then its map | `core/rules.js`, `core/map.js` |
| `open`, `signs` | the first scene, and the signs of the aim, also of a new or changed one | `core/rules.js` |
| `power` | before each round, once for each power | `readPlot` |
| `hear` | something is said or ordered | `judge`, `claim`, `learn`, `answerDemand` |
| `parry` | somebody at the table is attacked | `parry` |
| `tell`, `close`, `years` | after a round, after a chapter, between two chapters | `nextRound`, `nextChapter` |
| `change`, `place`, `looks` | the style moves, or a place or a face is drawn | `shared/style.mjs`, `shared/public/drawing/geometry/own.js` |
| `translate` | a language nobody has used | `shared/languages.mjs` |

## Course

1. A world is thought up in a talk and then built. It begins with its root, one sentence from which its voice, names, laws, drawing technique, colours, weather and sounds follow. How many people, powers and laws it has, in what manner it is told and which techniques it can choose from is drawn by lot, unless the players said it, and the LLM is told what the last worlds on this computer had. While people read it, the LLM draws its map in the background, with who stands where, what the store is and how each power wants to go.
2. The player chooses one of three aims or writes one, and the game begins. The first scene is told, and meanwhile the LLM proposes five signs by which one will know that the aim is reached. Until an order is carried out or a sign is reached the player can have them changed.
3. In a round people ask, talk and may invent one thing. They give up to three orders, each to one of their own people or groups, on the map and in their own words. The LLM names what helps, what is in the way, what is gained and what is at stake, and the player may object or add from the store.
4. The round is carried out step by step. A near miss stops it until the player has decided. Whoever at the table is attacked says before the die falls how they defend themselves. With several players everybody else is alone at the screen once and may do one thing in secret. A secret attack is asked and rolled after everybody was alone, without a word on who it comes from. Then every power acts, as it had decided before the orders were given.
5. The round is told, and the next scene may demand a price. Every second round, and when a rule arises, the drawing style moves.
6. A chapter ends when all five signs are there or a power completes its plan. The player says how much time passes and sets a new aim. The place is drawn anew, somebody else can tell on, and leaf, map and root stay.

A game that began with earlier rules has another `RULES` number. It is never changed. `carry` makes a copy that follows the present rules, draws a map for it if it had none, and turns the steps its aim had into signs. The copy names its origin in `from`, and the first page shows only the copy from then on. The old file stays in its folder.

## Commands

Commands marked with * answer line by line in JSON, `{ "part": … }` while the text is written and at the end `{ "view", "done" }` or `{ "error" }`. `talk` streams the text of its answer. The others answer once. A no of the rules is `{ "refused": "sentence" }`, also from a streaming command before its first line. After that it is a line `{ "error" }`, also for a no found only then. What a view holds is defined by `view` and `weighedFor` in `table.mjs`. A drawing is `GET /drawings/<world>/<name>.a.bin`.

```
GET  /api/start                    saved games, worlds, worlds from play/ that are not taken over yet (`earlier`), languages, and whether an LLM is ready (`llm`). Each game and world comes with its style and the drawings it has, for the pictures of the first page. A game with `flat` has no map yet, one with `older` has a map and earlier rules
POST /api/talk    { turns, notes } the next piece of a world, as in play/README.md
POST /api/build   { words, talk? } begins to build a world -> { key }, or { old } for a world from play/
GET  /api/made    ?key= or ?id=    the world as far as it is written, or a finished one
POST /api/begin   { id, people, aim }
POST /api/carry   { id }                  goes on with a game of earlier rules, as a copy
GET  /api/view    ?game=&who=      who: what this player alone may see
POST /api/hear  * { game, words, who?, unit?, to?, about? }   a question, a talk, an invention, an order for unit at to, an objection to the order of about, or an answer to a demand. The words go before unit and to, which can be left over from a talk
POST /api/stake   { game, unit, n }       adds 0 to 2 of the store to an order
POST /api/drop    { game, unit, who? }    takes an order back
POST /api/run     { game, who?, round? }          carries out the orders, none at all in a private moment ends it -> { steps, view }
POST /api/parry   { game, words }         how the attacked player defends themselves, empty for not at all. Goes on -> { steps, view }
POST /api/choose  { game, take, who? }    after a near miss: gain and loss together, or neither. Goes on -> { steps, view }
POST /api/demand  { game, pays, round? }
POST /api/tell  * { game }
POST /api/secret  { game, who, aim }      the aim only this player knows
POST /api/aim     { game, aim }           sets another common aim, with new signs
POST /api/signs   { game, words }         changes the signs before the first order, or replaces one that has become impossible. Orders already given are dropped
POST /api/takeover { game, who, as }      after a death: goes on as somebody who lives
POST /api/end     { game }                only between two chapters
POST /api/years * { game, words, aim }    after a chapter
GET  /api/rules                    the rulebook
GET  /api/words   ?language=&game=   the sentences of the page, for a game in the language of its world
POST /api/speak   { language }     chooses a language. One nobody has used is translated first, which takes minutes
```

`round` is the round the page shows. A page that has fallen behind, such as one in a second window, is refused and then loads the present state.

The header `x-language` names the language of the page.

## Boundaries

- The LLM proposes operations from a short list, and `core/` checks each one. A value in the telling changes nothing.
- Each step of `steps` is a deed, a near miss (`open`), an unpaid price (`missed`) or the move of a power, with the map as it stands after it, so the page can show one after the other.
- A power is played by a call of its own that receives its places, its people, what lies next to them and what was told to everybody in the last round. Its order is settled before the players give theirs and is not sent to the page. The calls start when a round has been told. If one has not answered when the players carry out their orders, the round waits a short while, and then the program takes the next step of the plan or waits.
- A place nobody has heard of is sent to the page only as a point without a name. Whether a rumour is false is known after somebody was there.
- A sign that is a place held, somebody won over, somebody gone or a thing known is counted by the program, whatever was said about the order. The others are reached by an order that names them. The LLM names at most one for each order when it weighs, and signs the program counts can come on top.
- A sign the program cannot count becomes impossible only when the LLM says so in the telling of a round. The players then name another.
- What is hidden about the aim is written in full before the first round and kept as something unknown, so finding it gives the text that was fixed and not one made up on the spot. The page is told only that such a sign exists.
- A sentence a player changed in secret, or a first crack, on a thing, a rule, a force, a stock or a piece of knowledge looks to the others as before, until they need it or the chapter ends. The deed that needs it meets an unnamed hindrance and brings it to light. Every other change of something known is seen at once, a wound included.
- Players can wound each other and not kill. An end meant for another player becomes a crack in the program, and whoever is wounded cannot be attacked again.
- In the rows of a judgement what is unknown to the players is named only as „Etwas, das du noch nicht weißt“, and it never helps them.
- An order is read by the whole table. What not everybody knows is named in it only as „Etwas, das nicht alle wissen“, also when it belongs to the player who gave the order. A price names only what everybody knows.
- On a near miss gain and loss both come true, so `judge` drops a loss that would give away again the place or the person just won.
- What can follow from a roll can be read before it, on the page or in the rulebook, an unpaid price included. The notches of those who help and the step a power takes on a 1 stand only in the rulebook.
- Which calls receive hidden things stands in [architecture.md](../knowledge/architecture.md#the-game-after-the-open-rulebook). Only the prompts keep the LLM from naming them.
- In one round at most one rule arises, because the telling words one.
- The telling may add two things and two rumours, ask a price, change two sentences, word a rule that is due, bring two people to the scene and call one sign impossible. When the LLM fails, the page offers to try again.
- Games lie in `games/realm/`. Tests use `REALMCRAFT_LLM=fake`, a temporary `REALMCRAFT_GAMES` and a free port.
