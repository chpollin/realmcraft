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
updated: 2026-12-29
template:
  name: Specification template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/specification.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [project, hot-seat-concept, game-rules, architecture, testing]
---
# Specification

What the game has to do, for whom, and which decisions shaped it. What is built next concerns `realm/`, whose requirements are [RB-1 to RB-13](#requirements-of-the-open-rulebook). FR, NFR and HS describe `game/` and `play/`, whose rules stand in [game-rules.md](game-rules.md).

## Requirements

FR-1 to NFR-3 hold for the game in conversation. The last column says what becomes of each in the browser game, as the agent derives it from the concept.

| No | Requirement | Shown by | In the browser game |
|---|---|---|---|
| FR-1 | A person invents a world in their own words or takes a ready one, and says what community they want. | a game starts from both, and the sentence reappears at the end | the players invent the world first (HS-12), then whoever holds the key speaks the sentence |
| FR-2 | The player acts in their own words. | moves never appear in the narration. That the guide also forbids offering ways is doubted (see [Open requirements](#open-requirements)) | stays. Whether players speak or type is open |
| FR-3 | Before a deed counts, the player hears what is foreseeable, what is uncertain, which custom it breaks and which it would found. | `act` refuses a deed that was not weighed, and a test compares both results | stays, for secret deeds in private |
| FR-4 | Repeated deeds become customs, and the circumstances of the next deed decide which. | tests in `tests/game/rules.test.js` | stays, with HS-8 for secret deeds |
| FR-5 | A custom binds the player and costs something. | every reading passes the budget check, and breaking a custom has consequences | binds everyone (HS-8) |
| FR-6 | Every custom that has grown can be traced to the deeds behind it in the player's words. | `trace` | stays. A law of the world comes from the words about the world, which are stored and not shown yet |
| FR-7 | People have their own views, secrets and limits, and the player learns them by talking. | nothing hidden leaves `look` or `weigh` in tests over many games | stays for the people nobody plays. HS-5 adds secrets between players |
| FR-8 | A game that lasts ends with a trial made from the player's own strongest customs. | an ending with reasons, fates and the path | the ending changes (HS-10) |
| FR-9 | The game master may propose a meaning of a deed, and the rules check it. | `propose` with budget and effect checks | stays and is extended by HS-9 |
| FR-10 | Violence is possible at any time, against people of the community and outsiders, and has heavy consequences that are announced as far as they are certain. | `tests/game/violence.test.js`. The owner asked on 28 December 2026 for a game that is not tame | stays |
| FR-11 | A deed that shakes everyone, such as an open killing, founds a custom in the same round. | announced by `weigh` as `atOnce` | stays for open deeds |
| FR-12 | A game opens with a scene in which two people want opposite things, and one of them asks the player what this is to become. | every supplied world has a `hook` and one first situation, checked by a test | stays, addressed to several players. If an invented world comes without such a scene, a plain one takes its place |
| FR-13 | The player hears how a deed was understood before it counts. | `weigh` returns `understood`, and the guide has the game master say it. Whether two runs translate a sentence alike is untested | stays |
| NFR-1 | The game runs in any harness that connects MCP tools or has a shell. | MCP server and command line share one command layer | replaced by HS-1 and HS-11 |
| NFR-2 | A turn needs no separate agent per person. | the core hands over only what a person may say, and one LLM voices everyone | stays for the people nobody plays |
| NFR-3 | A game can be left and resumed at any time. | one file per game, written completely or not at all | stays, also between two private turns |

### Requirements of the browser game

They are derived from the [concept](hot-seat-concept.md). The rules for HS-2 to HS-8 and HS-10 are built and tested with scripts. HS-1 and HS-11 are built, and an agent has played three rounds with three people, the trial and the ending in the browser with Claude as LLM. HS-12 and HS-13 are built, and an agent has played in invented worlds. No play by people is recorded. Of HS-9 the meaning of a deed is built, and new places, people and scenes are not. The third column names whose decision a requirement rests on, and those of the agent are proposals. The first piece to build, three rounds for two to three players in the churchyard of „Die Glocke unter der Erde“, was proposed by the agent and agreed to by the owner.

| No | Requirement | Rests on | Accepted when |
|---|---|---|---|
| HS-1 | Two to four people play in a browser at one computer and share its screen. | owner | two and then three people play three rounds in one browser window, in the churchyard or in a world of their own, from the first scene to the result of the third round |
| HS-2 | Each player takes one person of the world and receives a goal of their own. The LLM voices the others. | agent | at the start every player has a person with skills, ties, views and a secret, and a goal, and no person belongs to two players |
| HS-3 | Whoever holds the key speaks for the community, and the key can change hands. | agent | the rules know the holder at every moment, and after a change the next open deed comes from the new holder |
| HS-4 | A round has one open deed and room for one secret deed per player, and the rules resolve all of them at once. | agent | the result is the same in whatever order the players sat alone at the screen |
| HS-5 | What only one player knows reaches the others through play alone. | owner for the secrets, agent for the way | in tests over many games the shared screen contains nothing that only one player knows, and a turn without a secret deed looks the same to the others as one with it |
| HS-6 | A secret deed leaves a trace that fits more than one person. | agent | for every secret deed in the tests at least two people fit the trace, and the one who did it is among them |
| HS-7 | Strain, wounds, goal, secrets and knowledge belong to a player, and everyone else has a bond to each player and a degree of fear of each. Stores, place, grudge, captives and customs belong to all. | agent | two players who acted differently in one game differ in strain, bonds and fear, while the stores and customs are the same for both |
| HS-8 | A custom binds everyone, and a secret deed counts towards a custom once it has come out. | agent | a repeated secret deed founds no custom while it is hidden and counts from the moment it is known |
| HS-9 | After each round the LLM can add a place, a person, a meaning, the next scene or an answer to something a player has claimed about the world, the last at a price. | owner for the change of the world, agent for the way | an accepted proposal is stored and met again in a later round, a refused one changes nothing, and tests show that a proposal which revives the dead or favours a player is refused |
| HS-10 | The ending says whether the community survives and which players reach their goals. If the community breaks, nobody has won. | agent | every ending states both, and in a broken community no player counts as a winner |
| HS-11 | The browser reaches the LLM without a key in the client. The server on the same computer starts the harness of the person who plays. | agent | no file or answer the browser receives contains a key |
| HS-12 | A game in the browser begins with the players' own words about a world. The LLM builds from them the place, its peoples, laws in force from the first day, beliefs, people, what is scarce and the scenes, and further words change it. The scenes are written anew when more than beliefs or the opening scene has changed. | owner | a sentence becomes a playable world before the eyes of the players, everything they said is found in it or its absence is named, a change leaves the rest as it was, and a game in it reaches its ending |
| HS-13 | A world the players made has drawings of its own. | agent, from the owner's demand that everything is created | the place and the people of an invented world are recognisable in its drawings, and play never waits for them |

### Open requirements

Gaps found in `game/` and `play/`, as proposals of the agent. The open rulebook in `realm/` meets OR-5 and OR-10, the latter by a copy that follows the present rules, and is meant to meet OR-12 and OR-13, which no test or recorded game has shown. Of OR-9 it meets the condition only, because a separate call writes the world while the leading LLM still receives its secrets when it weighs a deed. OR-4 was met there until the map and is now met only as far as the chance and the number are shown, because the program rolls (RB-4). OR-14 and OR-15 are open in every version. Missing numbers are met by FR-10 to FR-13, taken over by HS-9 (OR-7), or withdrawn because nobody asked for them (OR-3 on orders between two customs, OR-8 on bonds over several chapters).

| No | Requirement | Why | Accepted when |
|---|---|---|---|
| OR-4 | When an outcome is uncertain, the player can roll. | the owner called the dice field good, the earlier rules had the player roll, and the new game rolls silently | the chance is named, the player says a number or lets the game roll |
| OR-5 | A community that holds can continue in a next chapter some years later. | the owner wants a game worth returning to, and two earlier campaigns continued over several chapters | customs, people and debts continue, and ten rounds remain one sitting |
| OR-9 | In a world built from one sentence the leading LLM does not know the secrets beforehand. | in conversation it writes the world file itself, including secrets and trial. The browser game meets this requirement, because a separate call writes the world | the world is written outside the conversation. A world made in the browser can already be played in conversation this way |
| OR-10 | A started game survives a change of the rules. | a game of another version is refused, which contradicts NFR-3 | it continues under its old rules or is carried over |
| OR-12 | Belonging to a people has an effect the rules compute. | the owner wants peoples, ethnic groups and cultures made by the players, and at present they only colour what is told | in the same situation two peoples of one world take a deed differently because of who they are, the player hears why, and neither people is better throughout |
| OR-13 | A rule of the invented world works even if it fits no known occasion, demand or effect. | such a rule is now a belief without computed consequences, and a law knows only the kind of occasion ([S9](#s9-worlds-come-from-the-players)) | a rule from a player's sentence is translated into something the rules can check, changes what happens in a game, and is refused with a reason where it would favour one player or cannot be computed |
| OR-14 | Several worlds can belong to one universe. | the owner named universes. The agent reads this as connected worlds, while it may also mean any kind of setting | a second world takes over places, peoples or laws from the first, and what happened there is known in it |
| OR-15 | Players can change a rule of the game itself, such as the course of a round, who speaks or how one wins. | the owner named all rules of the game, and nothing of this can be changed | a change said in a sentence is told back to the players before they begin and holds in the whole game |

FR-2 stays as the agent proposed it, because `game/` is no longer developed. In November the owner rejected a scene with two clickable answers. In the earlier campaigns and in a design of October the game master offered two or three ways in conversation and left room for an own one. The guide forbids any offer, which goes further than the owner's words.

### Requirements of the open rulebook

What the game does stands in the [rulebook](../realm/rules.md). These requirements say what it has to achieve. All are built, which does not say that the last column is met. Their rules and commands are tested with fixed answers. The page is checked by agents who know nothing of the game and play whole chapters in the browser ([testing](testing.md#whole-chapters-by-agents-without-prior-knowledge)). No person has played a chapter yet.

| No | Requirement | Decided by | Accepted when |
|---|---|---|---|
| RB-1 | Anything may be tried, in a world of any size. | owner | the players find a deed outside every list weighed fittingly, and a war, a marriage and a miracle are played with the same rules |
| RB-2 | The rulebook is explicit and the same for player and LLM. | owner | one text is read by both, or its translation by a player of another language, and every outcome can be derived from it |
| RB-3 | Before a roll the player knows what helps, hinders, is gained and is at stake, and may object. | owner for visible consequences, agent for the objection | no consequence follows that was not shown before the roll or stated in the rulebook |
| RB-4 | A ten-sided die decides what is open. Until the map the player rolled and could enter their own number. With up to three orders a round the program rolls them in turn, and the page shows each number. | owner for dice, agent for the change | every number can be read before the outcome |
| RB-5 | Everything that helps has a price. | agent | the second notch makes it due, and another price of the same weight counts |
| RB-6 | The world acts without the players, and deeds become rules. | owner for the rules from deeds, agent for the powers | a power completes its plan if nobody hinders it, and a third deed of a kind binds the player |
| RB-7 | A game goes on over chapters. | agent, from the wish for a game worth returning to | after years the leaf, the rules and the dead are still there |
| RB-8 | Each world looks different from its first page and changes visibly during play. | owner | two worlds side by side are told apart without reading, and so are the first and last chapter of one |
| RB-9 | The world is seen and played on a map, adapted to the harness. | owner for the wish, agent for the way | a player can tell from the map alone who holds what, where the powers want to go and what their own people do, and can give an order from it in their own words (built, [S11](#s11-the-game-is-played-on-a-map)) |
| RB-10 | The game speaks the language of whoever plays. | owner | a person who speaks neither German nor English plays a round in their own language, apart from single sentences the translation left out ([S13](#s13-the-game-speaks-the-language-of-its-players)) |
| RB-11 | Any frontier LLM in an AI harness can lead it, and one start prompt sets everything up. | owner | the start prompt alone leads to a running game in two different harnesses, and each leads a whole chapter ([S14](#s14-any-frontier-llm-in-an-ai-harness-can-lead-the-game)) |
| RB-12 | A world is seen coming into being from the first word on, and what happens changes the drawing. | owner for the website, agent for the pages of the game | whoever watches can point to what an answer in the talk, and later a new rule in play, changed in the drawing ([S15](#s15-a-world-comes-into-being-before-ones-eyes)) |
| RB-13 | One to four people build a world and play a whole chapter in the browser to its end, without an explanation from outside, without an error and without losing anything. | owner, as passed on by another session on 29 December 2026 | [agents without prior knowledge](testing.md#whole-chapters-by-agents-without-prior-knowledge) report no essential finding |

Where rulebook and program were known to differ, the text was brought into line with the program on 29 December 2026, after a comparison by an agent with a fresh context on the same day. The version called reviewed has to meet RB-13. Of the others the last column says what a person would have to find.

## Decisions

### S1 A new game replaces the old one

Context. The earlier game was technically sound, but no complete game from founding to ending was documented and human play was hardly tested. Practice opened candidates for development, and the player then chose among research paths. Decision. The owner decided in December 2026 to rebuild everything and to curate the existing knowledge. Reason. The confirmed principle does not fit a research tree. Effect. The new game lies in `game/`. The old code left the repository on the same day after the owner's consent.

### S2 One short game instead of an endless campaign

Context. The seasonal game had victory and collapse as endings and the campaigns with a game master had none. No record shows a person reaching an ending. Decision. A game has ten rounds and a trial. Reason. An ending gives the customs weight and makes the game testable as a whole. This is the agent's proposal. It stands against the wish for a game worth returning to unless a next chapter is possible (OR-5). In the browser game the players choose three, six or ten rounds.

### S3 The rules derive what a deed shows

Context. An LLM that judges conduct could bend it. Decision. The game master names moves such as giving, sending or concealing, and the rules derive the traits and the circumstances. Reason. The way a deed is described must not change what it is.

### S4 One LLM for all people

Context. In a [trial with one agent per person](llm-game-research.md#own-trial-with-one-agent-per-person) the people were in character and too obedient, and each needed a large context. Decision. Interests and refusals stand in the rules. The core returns only what a person knows and is willing to say, and the game master voices them. This departs from the wish for agents in every turn, which the decision record of 3 October 2026 attributes to the owner, and the owner has not judged it yet. Effect. In the supplied worlds secrets are not in the LLM's context until they are earned. In a world the leading LLM builds in conversation they are (OR-9).

### S5 Weighing before acting is enforced

Context. The owner praised visible consequences in the first playtest. Decision. The command layer refuses a deed that was not weighed in exactly this form. Reason. A rule in a prompt can be forgotten, a refused call cannot.

### S6 Both an MCP server and a command line

Context. Harnesses differ in what they connect. Decision. Both call the same commands. The MCP server uses the official TypeScript library. Reason. The protocol changes too often for an own implementation.

### S7 Violence pays and costs

Context. The owner wants the game to be valuable and not tame, with a certain brutality, historical realism and adult settings in fantasy, science fiction or real life. In the first simulated games with violence a ruthless player always lost, which would have made the game a lesson in good behaviour. Decision. Violence brings what it brings in such a world, namely stores, obedience and silence, and a rule by fear is an ending of its own. The price is paid in the story, because the dead have relatives, enemies who dare not leave stay in the house, confessions under torture may be lies, and nobody tells a feared player the truth. Reason. A choice between decency and cruelty has weight only if cruelty works. Limits. Sexual violence is never played out, and children are neither target nor tool of violence that is told in detail.

### S8 A role-playing game for several people at one computer

Context. On 28 December 2026 the owner asked for a proper game in the browser, clearly more professional than what existed. Decision. The owner chose a role-playing game played as a hot seat and set aside a strategy game on a map and a real-time game. Effect. What the owner decided in detail stands in the [concept](hot-seat-concept.md#decided-by-the-owner-on-28-december-2026). Later that day the owner asked for the view of a strategy game with a map (RB-9), of which a [draft](../snapshots/concept-map-2026-12-28/README.md) exists. S11 says how both were joined.

### S9 Worlds come from the players

Context. The browser game first asked where to play and offered three ready worlds. The owner answered that they could hardly choose, because in this game they must always be able to create each world themselves, and asked whether there had been a misunderstanding all along. The agent had taken the ready worlds for the start of a game and had never discussed their role. The first piece to build, three rounds in the churchyard, was agreed on before this was clear.

Decision of the owner. All universes, worlds, peoples, ethnic groups, cultures, rules and rules of the game are created by the user and built by AI agents inside the harness.

Solution of the agent. A world is thought up in a talk. The LLM adds one piece, asks one question about the world and offers three different answers, and people choose, write their own or leave it to the LLM. What is settled stands on a leaf beside the talk and can be changed there. Whenever the player says so, the world is built from the whole talk. After three questions the game offers to build it. In `realm/` the finished world is one page, on which the player chooses an aim and thereby begins. A large world is played in the circle that decides in it, such as a council, because the rules count a small community. Ready worlds stay as examples. The [concept](hot-seat-concept.md#what-players-invent-and-what-the-game-does-with-it) lists for each kind of invention what the game does with it and where it falls short.

Limits. A law is tied to one of seven occasions, such as somebody having done something, and does not know what exactly was done. „Wer lügt, verliert seinen Namen“ therefore demands a punishment whenever somebody has done something, does not notice a lie told by a player, and the loss of the name is only told. A deed can also count against a law whose wording it fulfils, and a law can weigh on a scene its wording does not concern, as a [game in an invented circus](play-evidence.md#games-in-invented-worlds) showed. The owner spoke of AI agents. What builds a world are separate calls of the owner's Claude Code without tools, one for the world and others for its goals, scenes and drawings.

### S10 An open rulebook as a second version

Context. Asked whether deciding about war and peace in a role-playing game is enough, the owner wanted a much more open game inside a rulebook given explicitly. In the first browser version a deed is translated into fixed moves, a law knows seven occasions, and every world becomes a small community with stores. The rulebook of the first campaigns and the rules that grew in „Die Gestrandeten“ had been more open.

Decision. The agent built a second version with a rulebook of twelve short sections, which has since grown with the map and the signs, and the owner agreed to it as a version to compare, on the condition that it is excellent ([concept](hot-seat-concept.md#decided-by-the-owner-on-28-december-2026)). The LLM judges what helps and what is at stake, in words the player can contradict. The program counts, keeps and limits. Drawing, talk and secret moves stay.

Reason. A judgement about an invented rule needs its wording, which a fixed list cannot have. Fairness then rests on the player seeing the judgement before the roll and on a program that forgets nothing.

Effect. S2, S3 and part of S4 do not hold in `realm/`. There is no fixed number of rounds, the LLM judges a deed instead of naming moves, and people may promise and demand by themselves. `realm/` is the version developed further. `play/` and `game/` stay as playable earlier versions. Both browser versions use `shared/`, and neither depends on the other.

### S11 The game is played on a map

Context. The owner found the page too much of a narrative and asked for the view of a strategy game with a map, adapted to the harness. They found the first [draft](../snapshots/concept-map-2026-12-28/README.md) close, missed zoom, movement and land to explore, and then asked for the next playable version.

Decision of the agent. The map became part of the rules and not only of the page. Places have owners and neighbours, everybody stands somewhere, up to three orders are given in a round, one store is counted, unknown places are rumours, and the plan of a power is a way over the map. The role-playing game stays underneath, because orders are still given in the players' own words and judged by the rulebook, and people still talk, betray and die.

Reason. A map that shows nothing the rules know would be decoration. Each new rule answers a question a player asks of a map, namely who holds what, where the others want to go, what lies beyond, and whom one sends.

Effect. Each foreign power is a call of its own that knows only what it could know, and it decides before the players do. An order can be given with two clicks and a sentence, and there are still no ready moves to click. Whether the distances, the store and the pace of the powers are balanced is not known. Games from before the map go on as a copy, and their files stay as they were. A power that comes over to the players rests its plan and brings what it holds, which the agent decided on 29 December 2026 because it had gone on fighting them. Whether that is too much for one deed is for play to show.

### S12 An aim has signs, and every power acts

Context. In games played by agents on 29 December 2026 the aim moved whenever Claude had marked an order as serving it, once in a round at most, so reaching a place nobody had entered counted and finding what the aim spoke of did not. Only one power took a step in a round, and each brilliant success threw the foremost one back, so no power came near its end. With two players a secret stood openly on the leaf, and one player killed the other with a roll they could not answer ([play-evidence.md](play-evidence.md#the-game-after-the-open-rulebook)). The agent proposed three changes. Through another session the owner asked for the game to be finished in a stable version, which that session understood as consent to them.

Decision. An aim has five signs, reached in any order, and a chapter can be won in its third round at the earliest, so signs that are there sooner have to be held. The LLM proposes them, the player has them changed until the first order, and what is hidden about them is written out before the game begins. The program counts a sign wherever it is a place, an ally, a death or a piece of knowledge. Every power takes a step of its plan in every round or takes, strikes or moves instead, and only an order aimed at it throws it back. Players can wound each other and not kill, whoever is attacked answers before the roll, and what was changed in secret stays hidden until somebody needs it.

Reason. A counter told the players how far they were and not what was missing. A plan that stands still is no threat. A secret that everybody reads is none, and a loss nobody could answer ends the evening for the person who suffers it.

Effect. Up to three orders in a round can each bring a sign, so players who give all three have the pace a chapter needs and those who wait do not. Players can wound and not kill each other (decision of the agent).

### S13 The game speaks the language of its players

Context. The version on the map was German throughout, in its buttons, its rulebook and its prompts, and the website said so. The owner objected on 29 December 2026 that the game is for all languages and can be adapted by everyone.

Decision. German and English come with the game. Any other language is written by the LLM when somebody names it. A world keeps its language. The prompts stay in one language.

Reason. A list of languages would always leave somebody out, and the LLM that leads the game speaks theirs anyway. Prompts in several languages would drift apart.

Effect. Every sentence of the program needs its tag and its English form. The first start in a new language takes a few minutes. Languages written from right to left and scripts without spaces have not been tried on the page.

### S14 Any frontier LLM in an AI harness can lead the game

Context. The version on the map started Claude Code and named Claude in its texts. The owner decided on 29 December 2026 that the game is independent of the LLM.

Decision. Claude Code and Codex are built in, any other program is named by a command. The texts of the game speak of the game master (Spielleitung), and the rulebook says that it is an LLM.

Reason. All a harness has to do is to answer one text with another. Without tools, settings and memory each of them does the same work, and the rules do not depend on who answers. The game switches these off for Claude Code and Codex. For a program named by a command whoever names it has to do so.

Effect. The prompts were tuned with Claude and have been tried with Codex for a world and a round. How weakly an LLM may answer before the game suffers is unknown.

### S15 A world comes into being before one's eyes

Context. The website was first a page of text and then a page with finished pictures that took turns. The owner found on 29 December 2026 that a page about this game has to form anew and develop all the time, because worlds come into being in it. The first page of the game was a list of saved games in lines of text, which the owner did not like either.

Decision. Both pages stand on one [living world](architecture.md#the-living-world), which the browser computes from a sentence. The sentence the player writes becomes the world beside it while they write. Saved games are pictures.

Reason. The page then does what the game is about, and nobody has to describe it. A sketch without an LLM costs nothing and appears at once. The same sentence gives the same land and town, and only technique and colours differ.

Effect. The owner approved the website with emphasis and the agent takes it as the measure for the look of the game ([What every page follows](design.md#what-every-page-follows)). The same world stays behind the talk and grows with each answer. On the map a new rule changes the drawing only through the style.
