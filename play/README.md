# The first version of the game in the browser

The version after the open rulebook lies in [realm](../realm/README.md). Both can be played.

`npm run play` starts a server on this computer and serves the game at `http://127.0.0.1:4321/`. One to four people play at one screen. The rules are those of `game/`. The LLM is that of the harness of the person who starts the server, so no key exists in the page or in the repository.

## Parts

| Path | Task |
|---|---|
| `play/server.mjs` | HTTP on 127.0.0.1 only, static files, the commands below |
| `play/table.mjs` | the course of a game: turns words into commands of `game/session.js` and results into views |
| `play/worlds.mjs` | makes worlds from the player's words, checks and repairs them, keeps them in `games/worlds/` |
| `play/kit.mjs` | what this version asks of the LLM |
| `shared/artist.mjs`, `shared/draw.mjs` | have a place or a face described in building blocks and compute its drawing |
| `shared/llm.mjs` | starts the [harness](../knowledge/architecture.md#the-first-browser-version), keeps processes warm, streams text, checks JSON. `REALMCRAFT_LLM=fake` replaces it by fixed answers for tests |
| `play/prompts/`, `shared/prompts/` | one system prompt per task of the LLM |
| `play/public/`, `shared/public/` | the page. A file is looked for in the first folder and then in the second |
| `shared/public/drawing/` | the drawings |

## Course

1. **A world.** The page asks what kind of world it is to be. The first words begin a talk: each turn goes to `talk`, which adds a piece, notes what is settled, asks one question and offers three answers. The page keeps the talk. When the player wants the world built, the words and the talk go to `world`, and the page reads the growing world from `GET world` until its state is `ready`. More words with the same id change it. Own worlds are kept and can be played again, and three ready ones are examples. While people read, the server has the scenes and the drawings made.
2. **Start.** Continue a game or begin one: people to play (none means one person in the role of the world, two to four means several players), who has the key, rounds (3, 6 or 10). The page tells `hook`, and `opening` before it if the world is not one's own. The answer to the last question of the hook is the `creed`, spoken by whoever has the key.
3. **At the table.** Everyone sees the scene. Whoever has the key says what the community does. Words go to `say`. The page shows what the deed was understood as, what it costs and what is uncertain, and `do` carries it out or, with several players, declares it.
4. **Alone.** With several players each person can talk to somebody alone before the open deed, and after it everyone has a private turn: cover, private view, talks, at most one secret deed, who should have the key, `seal`. The cover names the person and shows nothing private. A turn without a deed looks the same afterwards.
5. **What happened.** After the last `seal`, or at once with one player, the facts are shown immediately, and the telling streams in. The style of the drawing may change. Then the next scene.
6. **End.** Outcome, who reached their goal, what came out, the way there in the players' own words.

## How a world is built

`play/worlds.mjs` has one call write the world, reads the unfinished JSON while it is written so that the page can show it, repairs what is mere arithmetic, sends real gaps back at most twice, turns laws the rules cannot express into beliefs, tells the page what it had to leave out, and stores the world under `games/worlds/`. Further calls write its scenes and describe its drawings. A game copies its world, so a later change of the world never touches a running game. If the scenes are late or fail, the general deck stands in, and a missing drawing gives way to a general one.

## Commands

All answers are JSON except `tell`. A failed command answers `{ "refused": "sentence for the player" }` with status 200 when the rules or the understanding say no, and `{ "error": "sentence" }` with status 4xx or 5xx otherwise. Every POST takes `application/json`.

```
GET  /api/start              { own: [{ id, title, pitch }], worlds: [World],
                               games: [{ id, title, round, of, phase, players: [name], world: id, drawn: [name] }], llm: { ready, note } }
POST /api/talk               { turns: [{ said, piece?, ask? }], notes }   text/plain, streamed JSON { piece, notes, ask, ways: [text] }
                               notes: name, ort, du, voelker, knapp, regeln, glaube, ton. The answer holds only those that changed
POST /api/world              { words, talk?: { turns, notes }, id? }   ->  { id }     begins a world, or changes the one with this id
GET  /api/world?id=          { id, state: 'writing' | 'ready' | 'failed', world: World, ask, drawn: [name], error?, note? }
                               While it is written, world holds what can be read so far. ask: a question to the player.
                               note: what of the player's words had to be left out or became a belief
GET  /drawings/<world>/<name>.a.bin    a computed drawing of an own world
POST /api/new                { world, players: [id], key: id, rounds, creed }  ->  { view }
GET  /api/game?id=           { view }
POST /api/alone              { game, player }                     ->  { me }          opens the private side, for a talk before the deed as well
POST /api/say                { game, text, player?, with? }       ->  Said            player: that person is alone. with: id of the person one is already talking to
POST /api/do                 { game, token }                      ->  { view } when declared, { result, view, tell } when it happened
POST /api/seal               { game, player, token?, key? }       ->  { view } while others are missing, { result, view, tell } after the last
POST /api/takeover           { game, player, as }                 ->  { view }
GET  /api/tell?id=           text/plain, streamed as it is written. If the LLM fails, a sentence made from the facts
GET  /api/style?game=        { style, signs }   answers when the change after the last round is ready, or with the present values after 45 s
```

`World`, without the secrets of its people:

```
{ id, title, pitch, opening, stakes?, unit, role, hook, hookTable?,          hookTable for several players, with {key} for whoever has the key
  peoples: [{ name, is }], laws: [{ name, law, how?, gives?, costs? }], lore: [text],
  scarce, place, outsiders, needs?: { stores, place }, mouths, persons: [{ id, name, is, people? }] }
```

`Said` is one of

```
{ kind: 'weighed', token, understood: 'sentence', rows: [Row], final: bool }   final: the deed would end the game or kill somebody played
{ kind: 'talk', who: { id, name }, tell, learned: [text], talksLeft }          the person's answer comes through tell. learned: what the player now knows
{ kind: 'reply', who?: { id, name }, tell }                                     an answer in the scene that changes nothing in the rules
{ kind: 'unclear', text }                                                       a short question back
```

`Row` is `{ k: '-', text, note? }` for a cost, a loss or a broken custom, `{ k: '+', text, note? }` for a gain or a custom that arises or is kept, `{ k: '?', text }` for what is uncertain. A `token` holds for exactly one weighed deed until the next change of the game.

`view`, what everyone may see:

```
{ game, world: { id, title, unit, outsiders, drawn: [name], peoples, lore }, solo, phase: 'play' | 'trial' | 'end', step: 'open' | 'secret', round, of,
  key: { id, name } | null, to: { id, name } | null,               to: whom "du" in the scene means
  players: [{ id, name, is, done, gone?, canTakeOver?: [{ id, name, is }] }],
  scene: { id, text, where, omen?, because?: [{ round, said }], cast: [id], open: [{ part, text }] },
  stores: { name, sign, now, eachRound }, place: { name, sign, now, of }, mouths, grudge,
  strength: { name, now, of },                                       of the one who acts openly, now: what is left
  people: [{ id, name, is, player?, mood?, gone?, hurt?, ties? }], captives: [{ name }], dead: [{ name, how, round }],
  customs: [{ id, name, law, demands, gives, costs, from: [round], roots, cracks, keeper?, appliesNow }],
  promises: [{ to, what, due }],
  known: [text],                                                    what everyone knows by now
  declared?: { said, understood }, waitingFor: [id],
  last?: { round, by?, said, happened: [text], clues: [{ text, says }], told },
  you?: Me,                                                         only with one player
  style, signs, ending? }
```

`me`: `{ id, name, is, secret, goal, own, news: [text], onlyYouKnow?, known: [text], yourSecrets: [text], stashes?: [text], strength: { now, of }, wounded, talksLeft, people: [{ id, name, mood }], canSecret: bool, done }`. With one player `you` has the fields that apply.

`result`: `{ round, said, happened: [text], clues: [{ text, says }], reactions: [text], born: [{ name, law, appears }], broken: [name], omen?, deaths: [name] }`.

`ending`: `{ outcome, title, why: [text], goals: [{ name, goal, reached }], fates: [{ name, text }], comesOut: [text], way: [{ round, by?, said }], creed, tell }`.

`style` has the keys of `DEFAULT` in `shared/public/drawing/pencil.js` that a game may change, within limits set by the server. `signs` are `[{ custom, strokes: [[[x, y], ...], ...] }]` with coordinates between -30 and 30, one small drawing per custom.

## Drawings

`shared/public/drawing/index.js` exports

```
picture({ world, situation, where, step, person, phase, round })  ->  name of a drawing that exists, always
adopt(world, { names, base })                              makes the drawings of an own world known
paint(canvas, name, { style, words })                      ->  Promise, draws at the canvas size; words is the text the drawing grows out of
sign(context, strokes, { x, y, size, ink })                 draws one sign in the hand of the drawing
```

The geometry of the bundled scenes is computed once by `npm run draw` and kept in `shared/public/drawing/cache/`, which is not versioned. The drawings of an own world are computed while people read about it and lie in `games/worlds/<id>/`. A drawing of an own world is JSON made of building blocks. `geometry/own.js` admits only known words and finite numbers, and no text of the LLM ever becomes part of a shader.

## Boundaries

- The rules decide, the LLM translates, speaks and tells. It receives for each call only what the person or the table it speaks to may know.
- Text of the LLM and of players is data. The page inserts it as text and never as markup.
- The server listens on 127.0.0.1, answers only requests with its own Host and Origin, and gives no path outside the two `public` folders except the drawings of own worlds.
- Tests use the fake LLM, a temporary games folder (`REALMCRAFT_GAMES`) and a port of their own.
