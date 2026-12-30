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
updated: 2026-12-30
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

One question about older history waits for the owner. It is kept outside this repository. The owner has not yet judged the worlds that grow from a root, the game interface, the new sounds and the clearer order card ([feedback](design.md#29-and-30-december-2026)). Nothing waits for this, and agents check the versions of `realm/` ([how](testing.md#whole-chapters-by-agents-without-prior-knowledge)).

The agent has decided, and the owner can overturn it at any time, that players can wound and not kill each other, that the scene `g_pot` with cannibalism (`game/worlds/glocke.json` at commit `d7ec031`) stays out of „Die Glocke unter der Erde“, because nothing was found on it for Hesse, and that `play/` and `game/` stay as playable earlier versions.

Four things depart from earlier wishes of the owner, namely one LLM for all people instead of agents in every turn, no dice in the player's hand, no reading aloud, and, beyond the example sentences of the first three rounds, no offered ways when a player is stuck.

Not begun:

- The world as a small drawn planet that can be turned ([idea of the owner](design.md#an-open-idea-for-the-map)).
- If `play/` and `game/` ever leave the repository, the description of `talk` and of the drawings in `play/README.md`, which `realm/` uses too, [S4, S7 and S9](specification.md), the rules for new content in [game-rules.md](game-rules.md) and the server tests that only `tests/play/` has must move first. The owner's decisions already stand in [project.md](project.md#decided-by-the-owner-on-28-december-2026).

Known in the open rulebook:

- What the world itself hides reaches the LLM while it weighs a deed or answers a question ([architecture.md](architecture.md#what-the-llm-knows-of-secrets)), and only its prompt keeps it silent. This is a known limit. The secrets of players do not reach it there, though a defence and a power receive those that concern them.
- A power is to know only what it can know, and its call receives the rules, what was agreed with it and the whole last telling, which everybody heard. Whether that is too much is for play to show.
- Whoever plays on as somebody else after a death inherits the aim of the dead in its old words, „meinen Vater“ included. It can be set anew by hand, and nothing suggests it.
- The LLM tells the same demand in several scenes in a row, although its prompt forbids it, and sometimes places people elsewhere than the map does. Both were seen with Claude. The map holds, and only the first scene of a chapter is matched with it.
- Traces of secret deeds can point clearly at somebody by a colour or a smell the LLM invents. The program only removes the words of the order.
- What was told stands behind a link on the first card of the next round, because the owner found the page too full of telling. An agent playing alone found that a newcomer misses it.
- A sign stays when what it speaks of is used up afterwards, unless the LLM notices it in the telling. A chapter was won that way once.
- Arrows on a map of rooms run through walls and not through doors.
- A question asked in passing can bring a sign, because knowing something can be a sign and asking costs nothing.
- In a world that names no sounds of its own the place follows single words of the scene, so a mere comparison can mislead it. No sound was judged by ear.
- A game or a world cannot be deleted on the page, only its file in `games/realm/`.
- How many calls of the LLM a chapter needs, how long the prompts get over several chapters, how much of an account a round uses, and what a player sees when a provider refuses a violent deed were never looked at.
- A push publishes the website without running a test (`.github/workflows/pages.yml`).

Known in `game/` and `play/`:

- An invented law is judged past its own wording ([S9](specification.md#s9-worlds-come-from-the-players)), and what it does to a person can be forgotten in a scene, because scenes are written before the game.
- An invented place can be drawn with the wrong surroundings. Ships on runners in the sand stood in water, beside a steamer.
- The telling can claim a rule nobody computes, such as „Heute zählt jede Tat doppelt“, or name grain in a world that has none.
- With simulated players most communities break within ten rounds, in invented worlds somewhat more often than in the ready ones.
- The doubtful details in [historical-setting.md](historical-setting.md#doubtful-details-in-the-world) are not corrected in the world.

Not tried:

- A chapter played to its end by a person, and two people at one table.
- A whole chapter led by Codex, and any LLM on the own computer.
- The start prompt from the published website on a computer that is not the owner's, languages written from right to left, and the first page read by a person who does not know the game.

## Entries

### 2026-12-30 Maps from the world, and real ones for real places

- Trigger: the owner began to play a world at a real place ([feedback](design.md#operator-feedback)).
- Found: every map was the same kind of island, because only the points differed. A trial with the real LLM on a copy also found that a game could not begin when a group had a name of several words, because its spaces were escaped in a pattern that forbids it. The test world has no such name.
- Decided: a separate call names the form and the real places, and the program looks them up ([architecture](architecture.md)). `RULES` stays, because no map changes after the first order.
- Rejected: web access for the LLM, since everything it reads there could steer the game, and photographs as they are, since they would break the drawing of the world.
- Later the same day: the sea got a surface, names give way to people, and agents played whole chapters on three forms ([B13](play-evidence.md#maps-of-different-forms)). Their findings on the map, the panel of powers, the sheet and four leaks of secrets are corrected for 0.4.0. Whoever of a power helps with a secret agreement gets no notch any more. `RULES` stays, because in a started game this touches only a secret agreement weighed at that very moment.
- Open: the owner has not judged it. Open country, islands and rooms on one floor were only looked at.
- Evidence: `tests/realm/map.test.js`, `tests/realm/secrets.test.js`.

Condensed on 30 December 2026. No curation recorded here was grounded against outside sources.

### 2026-12-30 Secrets that stay secret and agreements that hold (0.3.1)

- Trigger: another session of the owner had the game for two checked and named secrets that reached the others and a peace after which the power went on with its plan.
- Found: the LLM that answers aloud knew the secrets of all players. An agreement said nothing of what it did not cover. No game could begin once the rulebook had grown ([why](play-evidence.md#limits-of-the-computer)). The last two games showed that breaches, places and spared people had been left to the judgement of the LLM.
- Decided by the agent: a call of its own watches over secrets and answers only with ids. A judgement says before the roll whether the plan rests and whom the power spares. The program keeps the power to it, counts every attack on it against the agreement and moves it away from what it spares. People named in the first scene of a chapter stand where it plays.
- Rejected: asking the LLM more firmly to be silent, since it had been asked before.
- Changed: `realm/`, `shared/harness.mjs`, both rulebooks.
- Evidence: `tests/realm/secrets.test.js` and `tests/realm/rulebook.test.js`, five games by agents without prior knowledge (B9 to B12), a comparison of the documents with the code by an agent with a fresh context, single trials with the real LLM for secrets, agreements, an attack during peace and a replaced sign.

### 2026-12-30 Worlds from a root, a game interface, and a shorter knowledge base

- Trigger: the owner found style, writing, names, number of characters and rules always alike, wanted one principle for all of it, clearly better sound and a real game interface, and asked to go through all knowledge documents, to make them compact and to renew `CLAUDE.md`.
- Found: in more than forty generated worlds the prompt itself had fixed the numbers and the one dry voice. A list of forbidden examples changed little, lots drawn by the program and the list of what earlier worlds had did ([lessons](lessons.md#writing-a-prompt)). In the fourth round of whole chapters an offer that only described a foreign place anew counted as a paid price, and a power attacked those it had an agreement with, because it was never told of it.
- Decided by the agent: the root and the lots ([S16](specification.md#s16-each-world-grows-from-a-root)), the interface and the sounds ([S17](specification.md#s17-a-game-interface-and-sounds-from-the-material-of-the-world)). Only what belongs to the players or binds them can pay a price by being changed. A power receives the rules and what was agreed with it. The card of an order names a broken rule and what a 1 does.
- Changed: `realm/`, `shared/public/js/sound.js`, all documents of this folder and `CLAUDE.md`.
- Evidence: new tests in `tests/realm/realm.test.js`, nine worlds written by real Claude, a reader with a fresh context, and agents that played whole chapters.

### 2026-12-29 Three rounds of whole chapters played by agents

- Trigger: the owner wants the next stable version and leaves its check to agents. New agents repeated the way after each correction, because whoever corrects a finding does not check it. During the third round the owner asked for an order card with less text, more signs and more room.
- Found: no game was lost in any run. The first round found orders replaced by the next sentence, a hand-over skipped by a second Enter, secrets named in open reasons and an ending gone after loading the page. The second found secrets shown by counters, traces and wounds, and one player deciding about the price of another. A comparison of documents and code found a second rule of a round lost and an aim that could be won without its three rounds. The third found every offer in place of a price refused, because the demand reached the LLM as sentences and it answered in sentences.
- Decided by the agent: at most one rule arises in a round. What the table counts together shows when everybody was alone. A new aim starts its three rounds again. Nobody pays for somebody else. Whoever has nobody to go on with waits until somebody is free. The players' colour stays, because the colours of the powers follow from it.
- Changed: commits `974c38e`, `2fd15da` and `d60134b`, `RULES` 5, [what every page follows](design.md#what-every-page-follows), [lessons](lessons.md#what-whole-chapters-in-the-browser-taught), the [check of a version](testing.md#whole-chapters-by-agents-without-prior-knowledge) and RB-13.
- Evidence: new tests in `tests/realm/realm.test.js`. Two refused offers were repeated with real Claude and accepted.

### 2026-12-29 An interface that says what to do, tested with a real LLM

- Trigger: the owner felt lost in the questions of the talk and on the page of the finished world ([judgements](design.md#29-and-30-december-2026)), then asked to test, curate, distill and refactor.
- Found: four pages had to be read before an aim could be said, and nothing on the map said whose turn it was. After the change a reader without prior knowledge knew what to do, and failed at the numbers of the die, the plans and the marks of the map. A review found that Escape could end a game for good, a double click could carry out a round without orders, and words were lost when the LLM failed.
- Decided: visible steps, one decision for each page, a guiding line and explanations beside whatever is new. Ending a game asks once more.
- Evidence: with real Claude two worlds were written in about half a minute each, one person played two rounds in German and two players several in English.

### 2026-12-29 The website and the game in every language, led by any LLM

- Trigger: the owner wanted the website finished, objected to the words „in German“, and wanted the game independent of the LLM, one start prompt, little text and a page that keeps forming anew.
- Decided by the owner: languages and LLM ([S13](specification.md#s13-the-game-speaks-the-language-of-its-players), [S14](specification.md#s14-any-frontier-llm-in-an-ai-harness-can-lead-the-game)). By the agent: the page computes its worlds in the browser with the drawing program of the game, and the first page of the game stands on the same [living world](architecture.md#the-living-world).
- Rejected: finished pictures that take turns, built first, because the owner found that the page has to develop.
- Distilled after the owner approved the website: [S15](specification.md#s15-a-world-comes-into-being-before-ones-eyes), RB-10 to RB-12 and the [lessons of the day](lessons.md#what-the-languages-the-start-prompt-and-the-website-taught).
- Evidence: a world and a round with Claude in English and French and with Codex, a translation into Turkish, and the start prompt followed by an agent that knew nothing else.

### 2026-12-29 The new game goes to main as one commit

- Decided by the owner: the present state goes on top of `origin/main` as one single commit, and the new website replaces the portal gallery.
- Reason: the single commits since `319056a` hold quotations. They stay in the branch `archiv/einzelcommits-2026-12-29` on the owner's computer, which is not pushed, so commit numbers from before can be missing on GitHub.
- Evidence: the website, assembled as `.github/workflows/pages.yml` does it, holds only the page, its pictures, the licence and the two forwarding pages.

### 2026-12-29 The game on its map, with signs and acting powers

- Trigger: the owner asked for the next playable version after the drafts with a map, and through another session for a stable one after its trial games.
- Found: with a map only on the page nothing on it would have mattered. In play a promise about a false rumour came true, an unpaid price passed unseen, and a power had nearly the players' colour. A review with four games found five faults, each with one cause in a place several callers share. The dead came back because their death had never been told. A success often brought no sign, several powers struck one person in a round, and a game was lost with four of five signs.
- Decided by the agent: places, owners, rumours, one store, several orders and powers that decide for themselves become rules ([S11](specification.md#s11-the-game-is-played-on-a-map)). The program rolls, because up to three orders follow one another. What a power holds comes with it when it changes sides and belongs to nobody when it breaks. A law that binds the players is a price. A sign has its own field in the answer to an order, and the program checks it ([S12](specification.md#s12-an-aim-has-signs-and-every-power-acts)). A game with earlier rules is copied and never changed.
- Rejected: the fifth sign as the aim itself that waits for the other four, since the last round of a chapter would depend on one order.
- Evidence: tests that fail on the state before, and games with real Claude ([play-evidence.md](play-evidence.md#games-with-signs)). Nobody but agents has played it.

### 2026-12-28 A draft with a map, signs, sound and a new judgement

- Trigger: the owner asked for symbols instead of so many levels of text, a much better judgement and whether sound can help, then found the page too much of a narrative and wanted a strategy game with a map, adapted to the harness.
- Found: the numbers of the die ran from bad to good and the outcomes below them the other way round, and losses were green where the accent is green. A thing in `realm/` had no place, while plans and people could already be shown on a map.
- Decided: [forms, signs and sounds](design.md#forms-signs-and-sounds), and a chance that counts numbers of the die instead of a difficulty that falls when something helps. The portal gallery and its two tests are removed, and `site/` shows the current game.
- Evidence: one round of the [draft](../snapshots/concept-map-2026-12-28/README.md) played in the browser. Nothing in the gallery was missing in the history on GitHub.

### 2026-12-28 An open rulebook, and a repository in order

- Trigger: the owner wanted a much more open game in an explicit rulebook ([S10](specification.md#s10-an-open-rulebook-as-a-second-version)), asked why the style was always the same, and asked how the repository can be improved and what can be deleted.
- Found: an unpaid demand was refused without a word, so a death came although the deed had succeeded. Examples such as `.95` in the prompts made Claude write invalid JSON, so that one of four worlds failed.
- Decided: unpaid prices are shown before the roll, and another price of the same weight counts. Each world gets one of [eight techniques](design.md#the-drawing-style). What both browser versions use lies in `shared/`, so that either can be removed. With the owner's consent two old branches and the code, tests and documents of the earlier game were deleted. The hooks that guard the owner's campaigns stay.
- Evidence: a game begun before the move went on after it with real Claude. A gravedigger bought her father's freedom from debt with her own life, and the widow who played on paid a demand with her dead husband. The whole repository and the unversioned saves were backed up on the owner's computer.

### 2026-12-28 The first browser version, with worlds made by the players

- Trigger: the owner wanted a role-playing game for several people at one computer, opened the first version and could not choose a world, because players make every world, people and rule.
- Found: Claude makes a playable world from one sentence in about half a minute. Two worlds starved at once, because a law and the world both took stores, and one faulty law cost a world all its laws without a word. The best moments came from people who wanted something of their own.
- Decided: own words come first, a talk comes before the building, and what the rules cannot compute is called a belief ([S9](specification.md#s9-worlds-come-from-the-players)). No session stays open ([architecture](architecture.md#how-the-llm-is-reached)). A missing answer to an obvious sentence is a fault of the rules. Each player has one secret deed a round. Traces include somebody nobody plays while one is left. The last three points are the agent's proposals.
- Rejected: building the world bit by bit in the rules' own form, since every turn would take as long as the whole.
- Given up: two requirements and the user stories nobody had asked for, and a view beside the conversation.
- Evidence: `npm run test:game`, `npm run test:play`, the [village of the dead](../snapshots/playtest-own-world-2026-12-28.md) and the [circus](../snapshots/playtest-own-world-circus-2026-12-28.md).

### 2026-12-28 A new game whose rules grow from deeds

- Trigger: the owner found the game unsatisfying, confirmed that one becomes what one does and that there is no research menu, and asked to rebuild everything, then for a game that is valuable and not tame.
- Found: the earlier game was well tested as software, while no complete game played by a person was documented. In the first complete game led by an LLM own words returning as consequences and knowingly breaking a custom were the strong moments, and an announced secret never came out. With moralising rules a ruthless player always lost.
- Decided: a short game in conversation, customs from the third deed of a kind, and a final trial that can be failed. Circumstances decide between readings, and liking only breaks a tie. One LLM voices all people, and an MCP server and a command line share one set of commands. Violence works and has a price in the story ([S7](specification.md#s7-violence-pays-and-costs)). Dark customs are possible, as the agent reads the owner's wish.
- Rejected: a river valley as setting, which the owner found conventional. Separate agents per person, because of their cost and the hints they need. An external narrative engine, since the state of a story lives in the rules anyway.
- Evidence: `npm run test:game`, `node tools/game-balance.mjs`, whose simulated players say nothing about enjoyment, the [first playtests](../snapshots/new-game-playtests-2026-12-28.md) and three games of „Die Glocke unter der Erde“ ([list](play-evidence.md#sources)).
