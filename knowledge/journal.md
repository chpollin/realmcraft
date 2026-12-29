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

The next step is the owner's own play on the map of `realm/` (`npm run realm`, then `http://127.0.0.1:4322/`). No person has played a chapter there, and no two people have played at one table. The questions to ask then stand in [testing.md](testing.md#the-open-rulebook). The owner has judged neither the new first page of the game nor the rebuilt interface.

The owner can overturn three decisions of the agent, namely that players can wound and not kill each other, that the scene `g_pot` with cannibalism (`game/worlds/glocke.json` at commit `d7ec031`) stays out of „Die Glocke unter der Erde“, and that `play/` and `game/` stay until the owner has played. Nothing was found on cannibalism for Hesse. One more decision about older history is kept outside this repository.

The owner has also not judged four departures from earlier wishes, namely one LLM for all people instead of agents in every turn, no dice in the player's hand, no reading aloud, and, beyond the example sentences of the first three rounds, no offered ways when a player is stuck.

Not begun:

- The world as a small drawn planet that can be turned ([idea of the owner](design.md#an-open-idea-for-the-map)).
- Before `play/` and `game/` leave the repository, the description of `talk` and of the drawings in `play/README.md`, which `realm/` uses too, [S4, S7 and S9](specification.md), the owner's decisions in [hot-seat-concept.md](hot-seat-concept.md), the rules for new content in [game-rules.md](game-rules.md) and the tests of the server that only `tests/play/` has must move.

Known in the open rulebook:

- May the LLM know all secrets while it leads the game, those between players included? It does at present ([architecture.md](architecture.md#the-game-after-the-open-rulebook)), and only its prompt keeps it silent.
- The rulebook says that a power knows only what the power can know. Its call also receives the whole last telling, which everybody heard. Whether that is too much is for play to show.
- Whoever plays on as somebody else after a death inherits the aim of the dead in its old words, „meinen Vater“ included. The aim can be set anew by hand, and nothing suggests it.
- The LLM tells the same demand in several scenes in a row, although its prompt forbids it, and sometimes tells of the players' own people at another place than the map shows. Both were seen with Claude.
- The sounds of a place follow single words of the scene, so a mere comparison can mislead them. They were measured and not judged by ear.
- What a player sees when a provider refuses a violent deed, and how much of an account a round uses, were never looked at.

Known in `game/` and `play/`:

- An invented law is judged past its own wording ([S9](specification.md#s9-worlds-come-from-the-players)), and what it does to a person can be forgotten in a scene, because the scenes of a world are written before the game.
- An invented place can be drawn with the wrong surroundings. Ships on runners in the sand stood in water, beside a steamer.
- The telling can claim a rule nobody computes, such as „Heute zählt jede Tat doppelt“, or name grain in a world that has none.
- With simulated players most communities break within ten rounds, in invented worlds somewhat more often than in the ready ones.
- The doubtful details in [historical-setting.md](historical-setting.md#doubtful-details-in-the-world) are not corrected in the world.

Not tried:

- A whole chapter led by Codex, and any LLM on the own computer.
- The start prompt from the published website on a computer that is not the owner's, languages written from right to left, and the first page read by a person who does not know the game.

## Entries

### 2026-12-29 Tested with a real LLM, reviewed and simplified

- Trigger: the owner asked to test, curate, distill and refactor.
- Kinds of curation: against the project, by two agents with a fresh context, one for the code of `realm/` and `shared/` and one for this folder. The main agent checked their findings in the code. Nothing was grounded against outside sources.
- Found in play with real Claude: with the changed prompts two worlds were each written in about half a minute and in plain sentences. One person played two rounds in German and two players several rounds in English, with secret moments and hand-over, without an error of the page. After a mere question the page did not say that an order was still missing, and reports on the map slid under the panels.
- Found in the review: Escape at the question how much time passes ended a game for good. A double click could carry out a round without orders or skip a step. With several players a report could get the words of another deed. Words were lost when the LLM failed. A card that has to be answered could be closed with two Escapes.
- Corrected: these points, and the same class of fault where it stood elsewhere. A report now carries `of`, whose it is. Ending a game asks once more.
- Simplified: a private moment ends with `run` and the command `pass` is gone. The bands of the die stand in one file for rules and page (`realm/public/js/bands.js`), and the book with its tabs, the lock of a game and the sharing of a running call have one form each. Unused parameters, fields and styles are removed.
- Distilled: the section Open holds only what is open, and the entries on `play/` and `game/` up to 28 December are condensed. The contract names the modules of the page and the calls of the LLM.
- Evidence: all test groups pass. Ten trials in the browser cover the faults that no test with fixed answers can show, and the way from the first page into the second round was seen at 1280 by 800 and 360 by 740 pixels.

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

### 2026-12-28 Players make their own worlds, in a talk

- Trigger: the owner opened the first browser version and could not choose a world, because in this game every world, people and rule is made by the players. Their first attempt to make one appeared too fast to be read, and one sentence decided everything.
- Found: Claude makes a playable world from one sentence in about half a minute. Two worlds starved at once, because a law and the world both took stores. One faulty law cost a world all its laws without a word to the player. An open session answered no sooner than a process that waits ready.
- Decided: own words come first, ready worlds are examples, and what the rules cannot compute is a belief and is called so ([S9](specification.md#s9-worlds-come-from-the-players)). A talk comes before the building. No session stays open, and calls receive the earlier tellings instead ([architecture](architecture.md#the-first-browser-version)). A punishment tied to a condition is asked about instead of being taken for a mere idea.
- Rejected: building the world bit by bit in the rules' own form, since every turn would take as long as the whole.
- Evidence: `tests/play/worlds.test.js`, `tests/game/worlds.test.js`, the [village of the dead](../snapshots/playtest-own-world-2026-12-28.md) and the [circus](../snapshots/playtest-own-world-circus-2026-12-28.md).

### 2026-12-28 The first browser version for several players

- Trigger: the owner wanted a role-playing game in the browser that several people play at one computer, and then to start a new game, really play it and learn from it.
- Found: in a game of three rounds the best moments came from people who wanted something of their own. It failed where the rules had no answer to an obvious sentence, among them killing somebody from outside, exchanging shelter for knowledge and confessing one's own secret. The round as first proposed would have exposed secrets, above all with two players.
- Decided: a missing answer to an obvious sentence is a fault of the rules and not of the player. Each player has one secret deed a round, traces always include somebody nobody plays while one is left, an attempt on a player's life wounds first, and a deed has up to four moves. These are proposals of the agent.
- Given up: two requirements and the user stories nobody had asked for, and the view planned beside the conversation.
- Evidence: `npm run test:game` and `npm run test:play`. The trial games are not kept, because they were played by an agent and the tests hold what was corrected.

### 2026-12-28 Violence and a historical world

- Trigger: the owner asked for a game that is valuable and not tame, with a certain brutality and historical realism.
- Found: with moralising rules a ruthless player always lost. In three trial games violence against named people, the opening scene and customs that turn against the player worked strongly, while attacks repeated themselves and captives stayed furniture.
- Decided: violence works and has a price in the story (S7). Dark customs are possible, as the agent reads the owner's wish, which answers a question open since October. The bell announces attacks on the player. Scenes that can return exist in several versions.
- Evidence: `npm run test:game` and the three records of „Die Glocke unter der Erde“ under `snapshots/`, listed in [play-evidence.md](play-evidence.md#sources).

### 2026-12-28 A new game whose rules grow from deeds

- Trigger: the owner found the state of the game unsatisfying, confirmed the principle that one becomes what one does and that there is no research menu, and asked to rebuild everything and to curate the existing knowledge.
- Found: the earlier game was well tested as software, while no complete game played by a person was documented. Its practice ledger already contained the seed of the confirmed principle. The campaigns of May to July 2026 are the only record of play over many rounds. In the first complete game led by an LLM own words returning as consequences and knowingly breaking a custom were the strong moments, a secret that was announced never came out, and the ending called a community broken although most people stayed.
- Decided: a short game in conversation, situations with several open parts, customs that grow from the third deed of a kind, a trial made from the player's own customs that can be failed. Circumstances decide between readings and liking only breaks a tie. The forecast includes the end of the round. Used confidences cost trust. A third outcome exists for communities that survive their order. One LLM voices all people, and an MCP server and a command line share one set of commands.
- Rejected: a river valley as setting, since the owner found it conventional. Separate agents per person, because of their cost and the hints they need. An external narrative engine, since the state of a story lives in the rules anyway.
- Evidence: `npm run test:game`, `node tools/game-balance.mjs`, whose simulated players say nothing about enjoyment, and the [first playtests](../snapshots/new-game-playtests-2026-12-28.md). The documents of the earlier game were read at commit `f63d517`.
