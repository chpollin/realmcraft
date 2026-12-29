---
title: Specification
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
  name: Specification template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/specification.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [project, hot-seat-concept, game-rules, architecture, testing]
---
# Specification

What `realm/`, the version developed further, has to do, and which decisions shaped it. Its rules stand in the [rulebook](../realm/rules.md).

## Rules every change of `realm/` keeps

1. The LLM proposes and the program decides, so no value is taken from what the LLM tells (S10).
2. Nothing follows from an order that was not shown before the roll or stated in the rulebook (RB-3).
3. What only one player knows never shows on a screen the others read (S12).
4. What the players say about their world goes before anything the LLM or the lot would choose (S9, S16).
5. Anything may be tried in the player's own words, and there are no ready moves to click (RB-1, S11).
6. Everything that helps has a price (RB-5).
7. Player and LLM read the same rules, so a rule is changed in the rulebook first, in German and English, and then in the code (RB-2, S13).
8. A started game is never changed by new rules and goes on as a copy (S11).
9. Every sentence of the program has its tag and its English form (S13).
10. The game depends on no particular LLM, and the texts it shows name none (S14).
11. What happens in a world changes its drawing (RB-8, RB-12).
12. Violence works and has a price in the story, and sexual violence and violence against children never occur (S7).
13. `realm/` takes nothing from `play/` or `game/` (S10).

## Requirements

RB belong to `realm/`, OR are still open, FR, NFR and HS belong to the [earlier versions](#only-for-game-and-play).

### Requirements of the open rulebook

All are built and none is accepted by a person, since nobody has played a chapter yet. A version is called reviewed when [agents without prior knowledge](testing.md#whole-chapters-by-agents-without-prior-knowledge) find that it meets RB-13. The criteria of RB-10 to RB-12, RB-14 and RB-15 are proposals of the agent.

- RB-1 (owner). Anything may be tried, in a world of any size. Accepted when a deed outside every list is weighed fittingly, and a war, a marriage and a miracle follow the same rules.
- RB-2 (owner). The rulebook is explicit and the same for player and LLM. Accepted when every outcome follows from it.
- RB-3 (owner, the objection agent). Before a roll the player knows what helps, hinders, is gained and is at stake, and may object. Accepted when rule 2 holds.
- RB-4 (owner for dice, agent for the change). A ten-sided die decides what is open. The program rolls, until the map the player did. Accepted when every number can be read before the outcome.
- RB-5 (agent). Everything that helps has a price. Accepted when it falls due at the second notch and another of the same weight counts.
- RB-6 (owner, the powers agent). The world acts without the players, and deeds become rules. Accepted when a power nobody hinders completes its plan and a third deed of a kind binds the player.
- RB-7 (agent, from the owner's wish for a game worth returning to). A game goes on over chapters. Accepted when leaf, rules and dead are still there after years.
- RB-8 (owner). Each world looks different from its first page and changes visibly during play. Accepted when two worlds, and the first and last chapter of one, are told apart without reading.
- RB-9 (owner, the way agent). The world is seen and played on a map, adapted to the harness (S11). Accepted when the map alone shows who holds what, where the powers want to go and what one's own people do, and takes orders in free words.
- RB-10 (owner). The game speaks the language of whoever plays (S13). Accepted when somebody without German or English plays a round in their own language, single sentences excepted.
- RB-11 (owner). Any frontier LLM in an AI harness can lead it, and one start prompt sets everything up (S14). Accepted when that prompt alone starts a game in two harnesses and each leads a whole chapter.
- RB-12 (owner for the website, agent for the game). A world is seen coming into being from the first word on, and what happens changes the drawing (S15). Accepted when whoever watches can point to what an answer, and later a new rule, changed.
- RB-13 (owner, as passed on by another session on 29 December 2026). One to four people build a world and play a whole chapter in the browser, without an explanation from outside, an error or a loss. Accepted when agents without prior knowledge report no essential finding.
- RB-14 (agent, after a wish of the owner). Worlds differ in style, writing, names, number of characters and rules, and within one world all follows one principle (S16). Accepted when successive worlds are told apart by voice, names, cast, laws and look, and whoever knows the root can say why these belong to it.
- RB-15 (agent, after a wish of the owner). The page is a real game interface, and every event can be seen and heard (S17). Accepted when the owner finds the interface that of a real game and the sound clearly better. Not judged yet.

### Open requirements

Gaps of `game/` and `play/`, as proposals of the agent. Missing numbers were met by FR-10 to FR-13 or HS-9 (OR-7), or withdrawn because nobody asked for them (OR-3 on orders between two customs, OR-8 on bonds over chapters).

- OR-4. The player can roll, because the owner called the dice field good. Accepted when the player hears the chance, then says a number or has it rolled. `realm/` only shows both.
- OR-5. A community that holds can continue years later, because the owner wants a game worth returning to. Accepted when customs, people and debts continue and ten rounds remain one sitting. `realm/` has chapters without fixed length.
- OR-9. In a world built from one sentence the leading LLM does not know the secrets beforehand. Accepted when the world is written outside the conversation. In `realm/` it is, but the LLM receives the secrets when it weighs a deed. `play/` meets this, `game/` only with a world made in `play/`.
- OR-10. A started game survives a change of the rules. Accepted when it continues under its old rules or is carried over. `game/` and `play/` refuse it, against NFR-3, and `realm/` meets it with a copy under the present rules.
- OR-12. Belonging to a people has an effect the rules compute, because the owner wants peoples made by the players. Accepted when two peoples take the same deed differently, the player hears why, and neither is better throughout. In `realm/` a people helps and hinders, not yet shown to suffice.
- OR-13. A rule of the invented world works even if it fits no known occasion, demand or effect. Accepted when it changes what happens, and is refused with a reason where it favours one player or cannot be computed. In `realm/` the LLM judges by the wording, not yet shown to suffice.
- OR-14. Several worlds can belong to one universe, a word of the owner that may also mean any setting. Accepted when a second world takes over places, peoples or laws and knows what happened in the first. Open.
- OR-15. Players can change a rule of the game itself, such as the course of a round, who speaks or how one wins. The owner named all rules of the game, which may mean only those of a world. Accepted when a change said in a sentence is told back before the game begins and holds throughout. Open on the page.

#### Not decided by the owner

OR-12 to OR-15 and the points below. What `realm/` already does here is the agent's proposal.

- Whether a program must compute every consequence. In `realm/` the LLM judges an invented rule and the program counts.
- Whether players give laws during play. In `realm/` each may invent one thing in a round, a law included.
- Whether several AI agents are to build a world together, as the owner's sentence can be read.
- Whether every world has to be harsh and short of something. In `realm/` one scarce thing is counted.
- Whether the LLM's own additions to a world are marked.
- Whether players may kill each other's people. In `realm/` they can only wound.
- Whether a deed can be spoken, and whether a voice reads the telling aloud.

## Decisions

### S1 A new game replaces the old one

The owner decided in December 2026 to rebuild everything and to curate the existing knowledge. In the strategy game before, players chose research paths instead of becoming what they do.

### S4 One LLM for all people

In a [trial with one agent per person](llm-game-research.md#own-trial-with-one-agent-per-person) the people were too obedient and each needed a large context, so one LLM voices everyone. This departs from the wish for agents in every turn, which the decision record of 3 October 2026 attributes to the owner. The owner has not judged it. In `realm/` only foreign powers are calls of their own.

### S7 Violence pays and costs

The owner wants the game to be valuable and not tame, with a certain brutality, historical realism and adult settings in fantasy, science fiction or real life. The agent decided that violence brings what it brings in such a world and is paid for in the story ([how in the earlier versions](game-rules.md#violence)). In the first simulated games a ruthless player always lost, and the choice between decency and cruelty has weight only if cruelty works.

The prompts of `realm/` and `play/` exclude sexual violence and violence against children. The guide of `game/` forbids playing out the first and telling the second in detail.

### S8 A role-playing game for several people at one computer

On 28 December 2026 the owner asked for a proper browser game, clearly more professional than before, and chose a role-playing game as a hot seat over a strategy game on a map and a real-time game. The wish for a map followed that day (S11).

### S9 Worlds come from the players

Decision of the owner. All universes, worlds, peoples, ethnic groups, cultures, rules and rules of the game are created by the user and built by AI agents inside the harness. The owner could not choose among the three ready worlds of the first browser version, which stay in `play/` as examples.

Solution of the agent. In a talk the LLM adds a piece, asks one question and offers three answers, and people choose, write their own or leave it to the LLM. The world can be built at any time, and the game offers it after three questions. The players belong to the small circle that decides in it.

The owner spoke of AI agents, while separate calls without tools build a world. For the limits in `play/` see the [concept](hot-seat-concept.md#what-players-invent-and-what-the-game-does-with-it).

### S10 An open rulebook as a second version

The owner wanted a much more open game than deciding about war and peace in a role-playing game, inside an explicit rulebook. `play/` translates deeds into fixed moves and makes every world a small community with stores. The owner agreed to a second version for comparison if it is excellent.

The LLM judges what helps and what is at stake, because an invented rule needs a judgement by its wording. Fairness rests on a judgement the player sees and can contradict before the roll and on a program that forgets nothing. S2 and S3 do not hold in `realm/`, which shares only `shared/` with `play/`.

### S11 The game is played on a map

The owner found the page too narrative and asked for the view of a strategy game with a map. They found the [draft](../snapshots/concept-map-2026-12-28/README.md) close and missed zoom, movement and land to explore.

The agent made the map part of the rules, because it would otherwise be decoration. Each foreign power is a call of its own that decides before the players do, from what lies in its reach and the last telling, which everybody heard. A power that comes over to the players rests its plan and brings what it holds, because before it had gone on fighting them. Whether that is too much, and whether distances, store and pace are balanced, is for play to show.

### S12 An aim has signs, and every power acts

[Games played by agents](play-evidence.md#the-game-after-the-open-rulebook) led the agent to three proposals. Through another session the owner asked for a stable finished version, which that session took as consent.

- An aim has five signs in any order, because a counter did not tell what was missing. A chapter is won in its third round at the earliest.
- Every power acts in every round, because a plan that stands still is no threat.
- Players can wound each other and not kill, and whoever is attacked answers before the roll, because an unanswerable loss ends the evening for that person. What was changed in secret stays hidden until somebody needs it.

### S13 The game speaks the language of its players

The owner objected on 29 December 2026 to a version in German only, because the game is for all languages and can be adapted by everyone.

German and English come with the game. The LLM writes any other language on request, because a list would always leave somebody out. A world keeps its language. The prompts stay in one language, because several would drift apart. Languages from right to left and scripts without spaces are untried.

### S14 Any frontier LLM in an AI harness can lead the game

The owner decided on 29 December 2026 that the game is independent of the LLM. Claude Code and Codex are built in, without tools, settings and memory. Any other program is named by a command, and whoever names it switches these off.

The prompts were tuned with Claude and tried with Codex for a world and a round. How weak an LLM may be is unknown.

### S15 A world comes into being before one's eyes

On 29 December 2026 the owner found, on a website with finished pictures, that a page about this game has to form anew all the time, because worlds come into being in it. The owner disliked the first page of the game too, a list of saved games.

Both pages therefore stand on one [living world](architecture.md#the-living-world), which the browser computes from a sentence without an LLM. It grows with each answer in the talk. On the map a new rule changes the drawing only through the style. The owner approved the website with emphasis, and the agent takes it as the measure for the [look of the game](design.md#what-every-page-follows).

### S16 Each world grows from a root

The owner found on 29 December 2026 that style, writing, names, number of characters and rules are always alike, and wants a game that develops itself further and follows one principle.

The agent decided how. Each world begins with a root, one sentence from which voice, names, sounds, drawing and laws follow. The voice can change when years pass, the root stays. The program draws by lot the number of people, powers and laws, the manner of telling and two drawing techniques to choose from, because an LLM left alone always takes the same. It also tells the LLM the names, roots, sounds and laws of the last worlds on this computer. The player's own words go first.

### S17 A game interface, and sounds from the material of the world

The owner wants a real game interface and clearly better sound (29 December 2026). The agent decided how. One's own people are pictures at the lower edge, each power has a clock of six parts, the die falls on the map, a banner names round and powers, and the weather of the world moves over the map. Most sounds are made of the material of the world, while steps, wounds and the bell of a new rule are the same everywhere. There is no music, which the owner [rejected in October](design.md#operator-feedback).

## Only for `game/` and `play/`

Their rules stand in the [game rules](game-rules.md).

### Requirements of the game in conversation

- FR-1. A person invents a world or takes a ready one and says what community they want. In `play/` the holder of the key says it.
- FR-2. The player acts in their own words, and moves never appear in the narration. The guide forbids offering any ways (agent), while the owner only rejected a scene with two clickable answers.
- FR-3. Before a deed counts, the player hears what is foreseeable and uncertain and which custom it breaks or would found.
- FR-4. Repeated deeds become customs, and the circumstances of the next deed decide which.
- FR-5. A custom binds the player, in `play/` everyone, and costs something.
- FR-6. Every grown custom can be traced to its deeds in the player's words. `play/` does not show the words behind a law of the world.
- FR-7. People have their own views, secrets and limits, and the player learns them by talking.
- FR-8. A game that lasts ends with a trial made from the player's strongest customs.
- FR-9. The game master may propose a meaning of a deed, and the rules check it.
- FR-10. Violence is possible at any time against anyone, and its heavy consequences are announced as far as they are certain (S7).
- FR-11. A deed that shakes everyone, such as an open killing, founds a custom in the same round.
- FR-12. A game opens with a scene in which two people want opposite things, and one asks the player what this is to become.
- FR-13. The player hears how a deed was understood before it counts. Whether two runs translate a sentence alike is untested.
- NFR-1. The game runs in any harness that connects MCP tools or has a shell.
- NFR-2. A turn needs no separate agent per person.
- NFR-3. A game can be left and resumed at any time.

### Requirements of the browser game

Derived from the [concept](hot-seat-concept.md) and built except parts of HS-9. HS-1 and HS-12 rest on the owner, HS-5 and HS-9 on the owner's wish and the agent's way, HS-13 on the agent after the owner's demand that everything is created, the others on the agent alone. Only an agent has played it, with Claude.

- HS-1. Two to four people play in a browser at one computer and share its screen.
- HS-2. Each player takes one person of the world and receives a goal of their own.
- HS-3. Whoever holds the key speaks for the community, and the key can change hands.
- HS-4. A round has one open deed and room for one secret deed per player. The rules resolve all at once.
- HS-5. What only one player knows reaches the others through play alone. A turn without a secret deed looks like one with it.
- HS-6. A secret deed leaves a trace that fits at least two people, the one who did it among them.
- HS-7. Strain, wounds, goal, secrets, knowledge and the bonds and fear of the others belong to each player. Stores, place, grudge, captives and customs belong to all.
- HS-8. A custom binds everyone, and a secret deed counts towards one once it has come out.
- HS-9. After each round the LLM can add a place, a person, a meaning, the next scene or an answer to a player's claim about the world, the last at a price. What revives the dead or favours a player is refused. Only the meaning is built.
- HS-10. The ending says whether the community survives and which players reach their goals. If it breaks, nobody has won.
- HS-11. The browser never receives a key. The local server starts the player's harness.
- HS-12. A game begins with the players' own words. The LLM builds the world and its scenes from them and names what it left out. Further words change only what they concern. The scenes are written anew when more than beliefs or the opening scene has changed.
- HS-13. A world the players made has drawings of its own, and play never waits for them.

### S2 One short game instead of an endless campaign

A game has ten rounds and a trial, in `play/` three, six or ten, because an ending gives the customs weight and makes the game testable. This proposal of the agent conflicts with OR-5.

### S3 The rules derive what a deed shows

The game master names moves, and the rules derive traits and circumstances, because an LLM that judges conduct could bend it.

### S5 Weighing before acting is enforced

The command layer refuses a deed that was not weighed in exactly this form, because a rule in a prompt can be forgotten.

### S6 Both an MCP server and a command line

Both call the same commands, because harnesses differ in what they connect. The MCP server uses the official library, because the protocol changes often.
