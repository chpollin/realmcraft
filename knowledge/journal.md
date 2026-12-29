---
title: Journal
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: active
language: en
created: 2026-12-28
updated: 2026-12-29
template:
  name: Journal template
  version: 0.7
  url: https://dhcraft.org/Promptotyping/templates/journal.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [project, specification, testing]
---
# Journal

## Open

The game is played on its map since 29 December 2026. The next step is the owner's own play on it, with the interface rebuilt on the same day. The agent decided that players can wound and not kill each other, that the scene `g_pot` with cannibalism stays out of „Die Glocke unter der Erde“, and that `play/` and `game/` stay until the owner has played. The owner can overturn each of these.

The owner has judged neither the new first page of the game nor the rebuilt interface.

Also waiting is a draft to look at, in which the world is a small drawn planet that can be turned, an idea of the owner. The land of the players faces the viewer at the beginning, and rumours and foreign powers lie towards the horizon. While a round is played the planet turns to each event, and a sign at its edge names what happens behind it. A world under the ground is the same planet with its lid taken off. Neighbours and rules stay as they are.

To start again: `npm run realm` serves the game at `http://127.0.0.1:4322/`, `npm run play` the first version at `http://127.0.0.1:4321/`, and `node snapshots/concept-map-2026-12-28/serve.mjs` the draft of the map at `http://127.0.0.1:4338/`. The draft in the repository holds the dome on Mars only. The one with the owner's own world was a temporary copy and is not kept here, because that game is private.

The version developed further is the game after the open rulebook in `realm/`. It starts with `npm run realm`. The owner has agreed to it as a second version and has played it only as a trial, so nothing said about it so far is an acceptance. What they judge first is whether the map is the view they wanted, whether orders are weighed fairly, whether the price of things makes play tense, and whether worlds look different enough. Their play decides which version stays. If it is this one, `play/` can be removed whole. `game/` then remains only for the game in conversation.

- Before `play/` and `game/` leave the repository, the description of `talk` and of the drawings in `play/README.md`, which `realm/` uses too, [S4, S7 and S9](specification.md), the owner's decisions in [hot-seat-concept.md](hot-seat-concept.md), the rules for new content in [game-rules.md](game-rules.md) and the tests of the server that only `tests/play/` has must move.

Decisions of the owner that are not about play:

- One decision about older history is open. It is kept outside this repository.
- The text of the scene `g_pot` is in `game/worlds/glocke.json` at commit `d7ec031`. Nothing was found on cannibalism for Hesse.
- The owner has not judged four departures from earlier wishes, namely one LLM for all people instead of agents in every turn, no dice in the player's hand (in `realm/` the program rolls since the map), no reading aloud, and no offered ways when a player is stuck.

Known in the open rulebook:

- May Claude know all secrets while it leads the game, those between players included? It does at present, and only its prompt keeps it silent.
- Whether Claude weighs the same deed alike twice was never measured ([testing.md](testing.md#the-open-rulebook)).
- The sounds of a place follow single words of the scene, so a mere comparison can mislead them. They were measured and not judged by ear.
- Whoever plays on as somebody else after a death inherits the aim of the dead in its old words, „meinen Vater“ included. The aim can be set anew by hand, and nothing suggests it.
- An answer to an order takes about five to fifteen seconds.
- No person has played a chapter on the map, and no two people have played at one table. Agents have done both.
- The first page exceeds the density check of the house rules in text styles and frames ([design.md](design.md#the-map-of-realm)).
- What a player sees when a provider refuses a violent deed, and how much of an account a round uses, were never looked at.
- Claude tells the same demand in several scenes in a row, although its prompt forbids it.
- Claude sometimes tells of the players' own people at another place than the map shows.

Known in `game/` and `play/`:

- Invented laws are judged past their own wording ([S9](specification.md#s9-worlds-come-from-the-players)). How often this happens is not measured.
- What an invented law does to a person can be forgotten in a scene, because the scenes of a world are written before the game. The clown who had lost his voice made a loud demand in the trial. Talks and tellings now receive everything told before. Whether this helps has not been tried in a game.
- An invented place can be drawn with the wrong surroundings. Ships on runners in the sand stood in water, beside a steamer.
- The telling can claim a rule nobody computes, such as „Heute zählt jede Tat doppelt“, or name grain in a world that has none.
- The doubtful details in [historical-setting.md](historical-setting.md#doubtful-details-in-the-world) are not corrected in the world.

Not tried:

- A complete game by people, taking over somebody after a death, and more than three rounds in the browser with Claude.
- Whether ten rounds are too hard. With simulated players most communities break, in invented worlds somewhat more often than in „Die Mitschrift“ and „Die zweite Luft“.
- A whole chapter led by Codex, and any LLM on the own computer.
- The start prompt from the published website on a computer that is not the owner's, languages written from right to left, and the first page read by somebody who does not know the game.

## Entries

### 2026-12-29 An interface that says what to do

- Trigger: the owner felt lost in the questions of the talk and did not know what to do on the page of the finished world ([judgements](design.md#operator-feedback)).
- Found: four pages had to be read before an aim could be said, the number of questions was nowhere stated, and nothing on the map said whose turn it was. Starting a new game from an older world with a scene and no aim crashed. A reader without prior knowledge knew on every page where they were and what to do, and failed at the numbers of the die, the plans of the powers and the marks of the map.
- Decided: visible steps, one decision for each page, a guiding line on the map, and explanations beside whatever is new ([What every page follows](design.md#what-every-page-follows)).
- Changed: `realm/public/`, `shared/public/`, `realm/prompts/build.md` and `open.md`, `realm/table.mjs`, `realm/languages/en.json`.
- Evidence: all test groups pass. A browser went from the first page to the second round in three saved worlds at 1280 by 800 and 360 by 740 pixels, with a stand-in for the LLM. No world was written with the changed prompts, and several players were not looked at.

### 2026-12-29 What the website taught becomes knowledge

- Trigger: the owner asked to curate and distill after the website was approved and published.
- Kinds of curation: against the project by the main agent and a review by an agent with a fresh context. Nothing was grounded against outside sources.
- Found: the language of the game was still called open, the glossary knew the game master only by its older German name, the start page was said to fail a measure for a reason that no longer holds, and rules for every LLM spoke of Claude.
- Corrected: these statements. Where a trial was made with Claude, the name stays.
- Distilled: [S15](specification.md#s15-a-world-comes-into-being-before-ones-eyes), RB-10 to RB-12, two principles in [project.md](project.md#principles), the [living world](architecture.md#the-living-world) and the [lessons of the day](lessons.md#what-the-languages-the-start-prompt-and-the-website-taught). The criteria of RB-10 to RB-12 are proposals of the agent.
- Evidence: the statements were compared with `realm/table.mjs`, `realm/public/js/begin.js` and `shared/public/drawing/`, and every link between the documents resolves.

### 2026-12-29 Any LLM can lead, and the page is a world itself

- Trigger: the owner wanted the game independent of the LLM, a start prompt that sets everything up, little text, and a page that keeps forming anew because the game is about worlds coming into being.
- Decided: [S14](specification.md#s14-any-frontier-llm-in-an-ai-harness-can-lead-the-game). The page computes its worlds in the browser and draws them with the program of the game.
- Also changed: the first page of the game stands on the same living world. A thin tower was torn in the drawing, because a ray leapt over it.
- Rejected: finished pictures that take turns. They were built first, and the owner found that the page has to develop.
- Evidence: a world and a round led by Codex, the page seen at 1280 and 360 pixels, and the start prompt followed by an agent that knew nothing else.

### 2026-12-29 The game in every language, and a page that says what it is

- Trigger: the owner wanted the website finished for publication, objected to the words „in German“, and asked for an exact definition.
- Found: the version on the map was German in about 470 sentences, in its rulebook and in every prompt. An instruction at the end of the prompts was not enough, because the prompts themselves said „auf Deutsch“. Drawing a place with people in water failed, which had nothing to do with the language.
- Decided: [S13](specification.md#s13-the-game-speaks-the-language-of-its-players). The rulebook now names the rules the program kept silently, as proposed before, except the two that wait for the owner. The page and the README begin with one definition.
- Evidence: all test groups pass. A world and a round with real Claude in English and in French, a translation into Turkish, and the page seen at 1280 and 360 pixels.

### 2026-12-29 The new game goes to main as one commit

- Trigger: the owner agreed to the push that had waited in the section Open.
- Decided by the owner: the present state goes on top of `origin/main` as one single commit, and the new website replaces the portal gallery.
- Reason: the single commits since `319056a` still hold quotations of the owner in earlier versions of the files. They stay in the branch `archiv/einzelcommits-2026-12-29` on the owner's computer, which is not pushed. Commit numbers named in entries before this one can therefore be missing on GitHub.
- Evidence: all test groups pass, and the website, assembled as `.github/workflows/pages.yml` does it, holds only the page, its pictures, the licence and the two forwarding pages.

### 2026-12-29 Knowledge held against the version with signs

- Trigger: the owner asked to curate before the session ends.
- Kinds of curation: against the project by the main agent, and a review by an agent with a fresh context, whose findings the main agent checked in the code. Nothing was grounded against outside sources.
- Found: several documents still described earlier states of `realm/`, among them an aim with five steps, the player rolling the die, games of older rules going on without a word and orders weighed one at a time. The contract left out what a telling may do and how a refusal reaches a streaming command. Two claims about tests had no test behind them.
- Corrected: these statements in the contract, the README and the documents of this folder. The glossary names order, rumour, sign and store. OR-10 is met in `realm/`, and OR-4 no longer in full, because the program rolls.
- Left as it is: the rulebook. Where it says less or something else than the program, the section Open lists it, because its text also steers Claude.
- Evidence: the places in `realm/core/` and `realm/table.mjs` were read for each finding, and every link between the documents resolves.

### 2026-12-29 Aims have signs, and every power acts

- Trigger: through another session the owner asked for the game to be finished in a stable version, after the findings of the trial games on aims, powers and secrets.
- Found: while real Claude played, a success often brought no sign although its sentence said so, signs were written whose sentence and counted condition differed or which were true from the start, several powers struck the same person in one round, and a power attacked somebody who had left. A game was lost with four of five signs, while the fifth could not count before the others. Whoever died by an unpaid price could go on giving orders, which the server then refused, because the page had not asked who plays on.
- Decided by the agent: the points in [S12](specification.md#s12-an-aim-has-signs-and-every-power-acts). A sign has its own field in the answer to an order. The program checks that a sign says what it counts. Nobody is hit twice by powers in a round. The five signs count in any order, the last included, and a chapter can be won in its third round at the earliest, since two players with three orders each had reached all five in the first. `RULES` is 4, and a game with earlier rules is copied, its counter becoming signs already reached.
- Also corrected, after a review by an agent with a fresh context: a page loaded again during a secret near miss could never go on, a round in which everybody at the table had died could not be told, two consequences of one order or a price could kill another player, a certain attack ignored the defence, two victims of one order were not both asked, a secret change showed in orders and demands, a sign only Claude can judge could not become impossible, the third consequence of an order with a sign was dropped, an old price that named the aim could not be paid in the copy, and a failed answer destroyed the old aim or its hidden truth. Each has a test except the first, which was tried in the browser.
- Rejected: the fifth sign as the aim itself that waits for the other four, since it made the last round of a chapter depend on one order.
- Changed: `realm/` with its rulebook, prompts and page, its tests, and the documents that speak about it.
- Evidence: all test groups pass. [play-evidence.md](play-evidence.md#games-with-signs) holds the games played with real Claude. Games begun before a restart of the server went on after it with changed code. No person has played this state.

### 2026-12-29 Five faults that agents found while playing

- Trigger: a review by another session with four games of three rounds, passed on by order of the owner.
- Found: all five faults it named, each with one cause in a place several callers share. `line` in `realm/core/things.js` turned a list of paragraphs into nothing. `hear` in `realm/table.mjs` let what was pointed at go before the words. `answerDemand` fell back to the old price when it could not read an offer, and a test had fixed this as wanted. `powers` asked for a plan and not for the side. `settle` dropped a second step to the aim in silence. The dead came back because their death had never been told and because the prompt for orders did not say what `gone` means.
- Decided by the agent: what a power holds comes with it when it changes sides, and belongs to nobody when it breaks. A law that binds the players is a price. The rule that the aim moves once in a round stays and is now said before and after the roll. `RULES` is 3, and a game with a map and earlier rules is copied without a new map.
- Also corrected, after finding it in the saves: a step back of a power that stands at the beginning was reported, a second order for the same person replaced the first in silence, reports on the map slipped to the wrong deed when Claude wrote one too many, and powers called places empty before the orders had filled them.
- Changed: `realm/` with its rulebook, prompts and tests, and the documents that speak about it.
- Evidence: the new tests fail on the state before and pass now. The rounds, offers and orders in question were repeated with real Claude on copies of the saves.

### 2026-12-29 The game is played on its map

- Trigger: the owner asked for the next playable version after the drafts with a map.
- Found: with a map only on the page, nothing on it would have mattered. Places, distances, owners, rumours, one store, several orders and powers that decide for themselves had to become rules. In play with real Claude a promise about a rumour came true although the rumour was false, a price nobody paid passed without being shown, a power and the players had nearly the same colour, and people spoke at one place while they stood at another.
- Decided by the agent: the points in [S11](specification.md#s11-the-game-is-played-on-a-map). The program rolls the die, because up to three orders follow one another. A game from before the map is copied and never changed.
- Changed: `realm/` with its rulebook, prompts and page, its tests, and the documents that speak about it. The old page of the game and its judgement (`play.js`, `verdict.js`) are gone.
- Evidence: all test groups pass. Two worlds were played with real Claude over several rounds, a chapter with two players to its end and into the next with fixed answers, on 1280 × 800 and as a phone, without an error of the page. A reader with a fresh context was asked, and [design.md](design.md#the-map-of-realm) says what followed. Nobody but the agent has played it.

### 2026-12-28 Knowledge curated with the open rulebook as the version developed further

- Trigger: the owner asked to curate after the draft of the map.
- Kinds of curation: against the project by the main agent, and a review by an agent with a fresh context. Nothing was grounded against outside sources.
- Found: many sentences spoke for all versions and held for `game/` and `play/` only. The rulebook leaves out some rules of the program, and in some places the program does otherwise. In `realm/` the leading LLM receives all secrets. The MCP server refused the fourth move the rules allow. The contract of `realm/` lacked several commands. Of the roll the tests had never tried a plain failure.
- Corrected: statements are tied to their version, fulfilled requirements are named only as far as something shows it, and the contract in [realm/README.md](../realm/README.md) is complete. The MCP server takes its limit from the rules, and a test covers the plain failure.
- Decided: the rulebook and the rules of `realm/` stay as they are, because the owner has a started game and does not yet have a comparison of versions.
- Merged: what stood in two places has one home now, with links from the others. The owner's judgements on worlds stand in design.md, the choice against and for a map and the limits of invented laws in specification.md, the way `play/` builds a world in its README, and the departure of the earlier game in project.md.
- Changed: all documents in this folder except [historical-setting.md](historical-setting.md), README.md, CLAUDE.md, the draft with a map, `game/mcp.mjs` and `tests/realm/realm.test.js`.
- Evidence: every correction was compared with the code it speaks about, all tests pass, and the map was used in the browser on 1280 × 800 and 5120 × 1271 with mouse, keyboard and two fingers without an error.

### 2026-12-28 A map as the page of the game, as a draft

- Trigger: the owner found the page too much of a narrative and wanted a strategy game with a map, adapted to the harness, and asked what to refactor, curate and delete.
- Found: a thing in `realm/` has no place, and a world has two places. Plans with six steps and people with an aim can already be shown on a map. `realm/` imports nothing from `play/` or `game/`.
- Changed: the [draft](../snapshots/concept-map-2026-12-28/README.md), an unused list in `realm/core/things.js`, and sentences on versions and on play that no longer held.
- Evidence: two worlds in light and dark, one round played in the browser with an order given by mouse and keyboard, without an error.

### 2026-12-28 Signs, a new judgement, sound, and a website about the current game

- Trigger: the owner sent two pictures of a running game and asked for symbols instead of so many levels of text, for a much better judgement, and whether sound can help. The portal gallery was to be tidied up and improved.
- Found: the numbers of the die ran from bad to good and the outcomes below them the other way round. Losses were green where the accent of the world is green. That Enter rolls stood only as text in the line. The leaf beside the talk was wider than its place and drew a scrollbar. Nothing in the gallery was missing in the history on GitHub.
- Decided: the forms, signs and sounds in [design.md](design.md#forms-signs-and-sounds). The gallery and its two tests are removed, and `site/` shows the current game.
- Corrected: after first readers the chance counts numbers of the die instead of a difficulty that falls when something helps, and each outcome names its numbers. The page of the website says that the game is in German, that Git is needed and what a near miss means.
- Evidence: screens of start, talk, scene, judgement, near miss and leaf in light and dark, on 1280 × 800, a wide and a narrow screen for the talk, without an error or an overflow. The sounds were measured in the browser, silent before the first click and after switching off. The website was assembled the way the workflow does it, and both old addresses lead to it.

### 2026-12-28 An open rulebook, a style for each world, and a repository in order

- Trigger: the owner wanted a much more open game in an explicit rulebook, asked why the style was always the same, and then how the repository can be improved and everything be carried out cleanly.
- Found: two trial players led by an LLM played the new version to the end of a chapter. A death came although the deed had succeeded, because an unpaid demand was refused without a word. A rule from the last deed of a chapter was lost. Two pages on one game blocked each other. Examples such as `.95` in the prompts made Claude write invalid JSON, so that one of four worlds failed. The new version took server, LLM module and drawing out of the folder of the first, and loaded the old rules with them.
- Decided: unpaid prices are shown before the roll, and another price of the same weight counts. Each world gets one of eight techniques. What both versions use lies in `shared/`, so that either can be removed.
- Changed: `realm/`, `shared/`, [architecture.md](architecture.md), [specification.md](specification.md#s10-an-open-rulebook-as-a-second-version), [design.md](design.md#the-drawing-style), the concept, the index and the instructions.
- Evidence: all test groups pass. A test for the rulebook on the page was added after the merge of the two servers had broken it, and it fails with the fault put back. A game begun before the move was continued after it with real Claude. In it a gravedigger bought her father's freedom from debt with her own life, and the widow who played on paid a demand with her dead husband instead of the price asked. The rules accepted both.

### 2026-12-28 The earlier strategy game leaves the repository

- Trigger: the owner asked whether there were several branches and anything to delete, and agreed to the proposal.
- Found: `archiv/vor-neuaufbau` was part of `main`, and `wip/fuzz-ingest` held only a longer form of a test of the earlier game. A reading of all old documents by an agent found a dozen points that had not been carried over. The prompts on the website pointed at documents that would have been missing.
- Decided: both branches are deleted here and on GitHub. The code, tests, tools and documents of the earlier game are removed. The portal gallery stays, because the website consists of it, and sends players to commit `319056a`. The hooks that guard the owner's campaigns stay.
- Changed: the missing points stand in [lessons.md](lessons.md), [play-evidence.md](play-evidence.md), [design.md](design.md), [testing.md](testing.md) and [project.md](project.md). The [playtests](../snapshots/playtests-earlier-game.md) are kept whole for the owner's words.
- Evidence: the website was assembled the way the workflow does it and opened in a browser without a failed request, and all remaining tests pass. The whole repository with all branches and the saves outside version control were backed up on the owner's computer before.

### 2026-12-28 A world is thought up in a talk

- Trigger: the owner's first attempt to make a world. It appeared too fast to be read, one sentence decided everything, and they asked for a better mechanism, a better page and an open session of Claude Code.
- Found: the title broke inside a word and ran off the page, and the drawing of a finished world was the palest of all because a value was read the wrong way round. One open session and a process that waits ready were compared with four turns each. The first word came after about two seconds in the session and after half a second to two and a half seconds with the process, apart from the first call, which was slower for both.
- Decided: a talk before the building ([S9](specification.md#s9-worlds-come-from-the-players)), and no session that stays open ([architecture](architecture.md)). Calls receive all earlier tellings instead.
- Rejected: building the world bit by bit in the rules' own form, since every turn would take as long as the whole.
- Changed: `play/public/js/invent.js`, `play/prompts/talk.md`, `play/worlds.mjs`, `play/server.mjs`, `play/table.mjs`, the first page and its styles.
- Evidence: two talks with Claude in a browser, about war with a people in the fog and about ships in a desert. A turn took four to six seconds, and both became worlds. `tests/play/worlds.test.js` covers the talk without Claude. The owner has not tried it yet.

### 2026-12-28 Redundancy removed from the knowledge

- Trigger: the owner asked what is overengineered and redundant and to act on it.
- Found: the course of a round stood in the concept, the specification, the rules and the README of the browser game. The code of the new game repeats almost nothing. The earlier game makes up most of the repository, and the new one uses none of it.
- Decided: the concept keeps decisions, inventions and open questions. Course and rules have one place each. Two requirements and the user stories nobody had asked for are withdrawn, and the view planned beside the conversation is given up.
- Changed: [hot-seat-concept.md](hot-seat-concept.md), [specification.md](specification.md), [design.md](design.md), the open points of this journal. The longer wording is in the history of the repository.
- Evidence: each removed passage was compared with the place that remains.

### 2026-12-28 Knowledge curated after the turn to invented worlds

- Trigger: the owner asked to curate and distil.
- Kinds of curation: against the project by the main agent, and a review by an agent with a fresh context. Nothing was grounded against outside sources.
- Found: no document named the invention of worlds as a principle, and the browser game was still called the next version. The balance of invented worlds over ten rounds stood as measured and had been measured over six only. The review found that one faulty law cost a world all its laws without a word to the player, that beliefs were lost when a game in conversation was resumed, that a law knows only the kind of occasion, that „alle Spielregeln“ had no requirement, and that the agent's own principle limits the owner's wish without this being said.
- Corrected: these points in the code and the documents. The missing measurement was made up for.
- Changed: a table of what players can invent in [hot-seat-concept.md](hot-seat-concept.md), S9 and OR-12 to OR-15 in [specification.md](specification.md), questions about the invented world in [testing.md](testing.md), a record of a game in an invented world under `snapshots/`, the beginning of the guide.
- Corrected after a game in the circus: a punishment tied to a condition is asked about instead of being taken for a mere idea, and the answer to a question keeps the sentence it answers, so that the ending can quote it.
- Evidence: `tests/play/worlds.test.js`, `tests/play/play.test.js`, `tests/game/worlds.test.js` and the [record](../snapshots/playtest-own-world-circus-2026-12-28.md) of the circus. The changed translation was tried with Claude on four sentences. The report of the review is not kept.

### 2026-12-28 Players make their own worlds

- Trigger: the owner opened the browser game, was asked where to play and could not choose, because in this game every world, people and rule is made by the players.
- Found: Claude makes a playable world from one spoken sentence in about half a minute, and its first sentences stand on the page after about ten seconds. The worlds tried were a walking tortoise, a house in Graz in a heat wave, a convent of beekeepers on a glacier, a village of the dead and a circus on a train in 1919 that must not stop. The laws, scenes and names grew from what had been said. Goals failed at first because of a wrong form, and two worlds starved at once because a law and the world both took stores.
- Decided by the agent on the owner's statement: own words come first, ready worlds are examples. What the rules cannot compute is a belief and is called so ([S9](specification.md#s9-worlds-come-from-the-players)).
- Changed: `play/worlds.mjs`, `play/artist.mjs`, `play/draw.mjs`, the drawings of invented worlds, the first page, laws, peoples and beliefs in `game/core/`.
- Evidence: `tests/play/worlds.test.js`, `tests/play/drawing.test.js`, `tests/game/worlds.test.js`.

### 2026-12-28 The browser game built and played to its end

- Trigger: the owner wanted to start a completely new game, really play it and learn from it how the game becomes excellent.
- Found: one game of three rounds with three people, played by an agent with Claude as LLM. The best moments came from people who wanted something of their own. A rider demanded a price for what he knew, one player tried twice to kill him, another guarded him, and the traces fitted three people. The game failed where the rules had no answer to an obvious sentence, among them killing somebody from outside, exchanging shelter for knowledge, fetching what one had hidden and confessing one's own secret. Two faults hid consequences. The page did not warn that two would starve, and six sacks brought in on a cart never reached the stores.
- Decided: a missing answer to an obvious sentence is treated as a fault of the rules and not of the player. The number of moves per deed is four.
- Corrected: these gaps in the rules, the wording of views the LLM had read the wrong way round, and the order of the rows.
- Changed: `play/`, `tests/play/`, `game/core/`, `game/worlds/`, and the documents that called the browser unbuilt.
- Evidence: `npm test`. The trial games are not kept, because they were played by an agent and the tests hold what was corrected.

### 2026-12-28 Rules for several players and the page in play

- Trigger: the direction chosen on the same day, the third trial game, and the owner's questions about sequences, start, resources, conversation and another setting.
- Found: the review of the documents had named claims the code did not support, among them that beating and torture can be secret and that the omen precedes every attack.
- Decided: one secret deed per player and round, traces that always include somebody nobody plays while one is left, an attempt on a player's life wounds first. These are proposals of the agent.
- Corrected: the findings of the third trial game in the rules, and [game-rules.md](game-rules.md), [architecture.md](architecture.md) and [testing.md](testing.md).
- Changed: `game/core/` divided into parts, new `seats.js`, `night.js` and `goals.js`, pictures of one round and of the ship world.
- Evidence: `npm run test:game`. The answers of one-player games before and after the division were compared by the agent that made it and were identical.

### 2026-12-28 Knowledge curated in three kinds, drawing style begun

- Trigger: the owner called for curation, then asked for concept pictures and set the direction of the style in three messages.
- Found: comparison with the project by the main agent, a review with a fresh context, a harvest of the documents of the earlier game and a check of the historical setting against sources, each by a separate agent. The review found that the round as proposed would expose secrets, above all with two players.
- Corrected: [historical-setting.md](historical-setting.md), [lessons.md](lessons.md), [hot-seat-concept.md](hot-seat-concept.md), [design.md](design.md), [project.md](project.md), [llm-game-research.md](llm-game-research.md).
- Changed: concept pictures in the drawing style with the program that draws them.
- Evidence: the reports of the agents are not kept. Sources stand in the documents.

### 2026-12-28 Violence, a historical world and a new direction

- Trigger: the owner asked for a game that is valuable and not tame, with a certain brutality and historical realism, and later the same day for a proper role-playing game in the browser that several people can play at one computer.
- Found: with moralising rules a ruthless player always lost. Three trial games led by an agent with the guide alone showed that violence against named people, the opening scene and customs that turn against the player work strongly, while attacks repeated themselves and captives stayed furniture.
- Decided: violence works and has a price in the story (S7). Dark customs are possible, as the agent reads the owner's wish for a game that is not tame. This answers a question open since October. The bell announces attacks on the player. Scenes that can return exist in several versions.
- Changed: `game/`, `tests/game/`, the world `glocke`, [historical-setting.md](historical-setting.md), [hot-seat-concept.md](hot-seat-concept.md), three records under `snapshots/`.
- Evidence: `npm run test:game`. In one run with all suites at once two tests of the earlier game timed out, and both passed twice on their own.

### 2026-12-28 Knowledge curated and distilled

- Trigger: the owner asked to curate and distil the knowledge base.
- Kinds of curation: against the project, grounding of the research, and a review by agents with a fresh context.
- Found: the campaigns of May to July 2026 were missing, although they are the only record of play over many rounds. In them some rules grew from single deeds, and drastic deeds of the players have no counterpart in the new rules. The review found that the draft named the owner as their player without evidence, that it called a first custom before round five impossible although round three suffices, and that secrets are not protected in a world the leading LLM writes itself. Several statements in `lessons.md` and `specification.md` had no support in the earlier documents, among them that the earlier game never had a limit for institutions, that binary scenes were rejected as flat, and that further use of `hochland-1` had been promised.
- Corrected: these statements, the source of a quotation, and wordings in which the agent's reading stood as the owner's. FR-2 is marked as doubted.
- Changed: new `play-evidence.md` and `llm-game-research.md`, open requirements in `specification.md`, a protocol for the owner's first game in `testing.md`, the planned view in `design.md`, a record of both playtests under `snapshots/`. The guide names the calm, mysterious tone the owner chose in October. An own world is now checked for bonds, secrets, voices and conditions, and the MCP server delivers the reference that only the command line had.
- Evidence: the state at commit `f63d517` was read for rules and chronicles of these campaigns. All documents in `previous-game/` that an earlier pass had left out were read in full by an agent, and its main findings were checked at the source.

### 2026-12-28 A complete game from founding to ending

- Trigger: an LLM with only the guide and the commands played all rounds in „Die zweite Luft“, taking both the part of the game master and that of a player.
- Found: own words returning as consequences, an own idea based on a confided secret, and knowingly breaking a custom to avoid a worse one were the strong moments. A secret that was announced to come out never did. The same scene of someone packing came three times. In the trial it remained open what somebody had done. The ending called the community broken although most people stayed.
- Decided: a third outcome for communities that survive their order. Confided knowledge can be made public. Circumstances that decide between readings are given in words the player can be told.
- Corrected: `game/core/`, both worlds, the guide and the messages of the command line.
- Evidence: `tests/game/rules.test.js`. The player was simulated and saw more than a person would, so the judgement on excitement remains open.

### 2026-12-28 A new game whose rules grow from deeds

- Trigger: the owner found the state of the game unsatisfying, confirmed the principle that one becomes what one does and that there is no research menu, and asked to rebuild everything and to curate the existing knowledge.
- Found: the earlier game was well tested as software, while no complete game played by a person was documented. Its practice ledger already contained the seed of the confirmed principle.
- Decided: a short game in conversation, situations with several open parts, customs that grow from the third deed of a kind, a trial made from the player's own customs. One LLM voices all people. An MCP server and a command line share one set of commands.
- Rejected: a river valley as setting, since the owner found it conventional. Separate agents per person, because of their cost and the hints they need. An external narrative engine, since the state of a story lives in the rules anyway.
- Changed: `game/`, `tests/game/`, `tools/game-balance.mjs`, `.mcp.json`, this folder. The documents of the earlier game moved to `previous-game/`.
- Evidence: `npm run test:game`, `node tools/game-balance.mjs`.

### 2026-12-28 Review and first played rounds

- Trigger: an independent review of the code and rounds led by an LLM that had only the guide and the commands.
- Found: after a lost vote the forecast contradicted the result. A failed trial could still end well. Taking, asking and repairing left no trace in the customs. Secrets cost almost nothing when they came out. Demands could be stacked. Some readings could never win. The game master lacked formats and reasons for people's reactions.
- Decided: circumstances decide between readings and liking only breaks a tie. The forecast includes the end of the round. The trial prefers customs that oppose each other and can be failed. Used confidences cost trust.
- Corrected: `game/core/`, `game/guide.md`, both worlds. Each finding has a test in `tests/game/rules.test.js`.
- Evidence: tests on constructed and random games. The balance figures come from simulated players and say nothing about enjoyment.
