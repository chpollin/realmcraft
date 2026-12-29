---
title: Play evidence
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
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
template:
  name: Domain knowledge template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/domain-knowledge.md
related: [game-rules, specification, testing, lessons]
---
# Play evidence

What is known from actual play, who played, and what the new game can take from it. The oldest records are the richest. From May to July 2026 campaigns were played with an LLM as game master and without a program for the rules, and the new game returns to this free speech with an LLM as game master and adds a program for the rules.

## Sources

| Source | Who played | What it can show | Where |
|---|---|---|---|
| Campaigns with a game master, May to July 2026 | not recorded | what players do with free action over many rounds, which rules grew | commit `f63d517`, folder `knowledge/` |
| Seasonal game and portals, October to November 2026 | the owner in short sessions, otherwise LLMs | judgements on screens and single mechanics | [playtests of the earlier game](../snapshots/playtests-earlier-game.md) |
| First games of the new game, 28 December 2026 | LLMs only | that a game works from founding to ending | [snapshot](../snapshots/new-game-playtests-2026-12-28.md) |
| Three games of „Die Glocke unter der Erde“, 28 December 2026 | an agent in both roles, once as a decent, once as a ruthless and once as a pragmatic player | which scenes and rules hold together over a whole game with violence | [decent](../snapshots/playtest-glocke-decent-2026-12-28.md), [ruthless](../snapshots/playtest-glocke-ruthless-2026-12-28.md), [pragmatic](../snapshots/playtest-glocke-pragmatist-2026-12-28.md) |
| Two games in invented worlds, 28 December 2026 | an agent in the browser game, once for two players and once alone | what becomes of a player's sentences about a world | [village of the dead](../snapshots/playtest-own-world-2026-12-28.md), [circus](../snapshots/playtest-own-world-circus-2026-12-28.md) |
| Games in `realm/`, 28 and 29 December 2026 | agents, led by real Claude | what the open rulebook and the map do over whole chapters | only the sections below, from [this one](#games-with-signs) on, and the [journal](journal.md#entries), no record is kept |

The repository and its commits belong to the owner, which makes it likely that the owner played at least some of the campaigns. No document says so. „Die Mehrung“ had two leaders. This document therefore speaks of the player.

The chronicles were written by the LLM that led the campaigns. They record deeds, rolls and rules. They contain no judgement on how much a game was enjoyed and no reason why it was left, and no campaign reached an ending.

## The campaigns

| Campaign | World | How far it came |
|---|---|---|
| Die Karren | a mountain people | four chapters over nineteen years |
| Die Gestrandeten | refugees of three peoples on an island | a full first chapter of five years, then a second |
| Die letzten Wälle | a besieged town in a horror setting | one season |
| Der Löwe und die Sonne | Iran in 1800 | the first season |
| Die Mehrung | two investors and real market data | one main action |
| Talustan | a dystopia in 2051 | prepared, no move recorded |

A further campaign, „Die Ordnenden“, survives only in the Git history and was not evaluated.

### Some rules grew from deeds

In „Die Gestrandeten“ several public deeds and speeches became rules with a benefit and a price. Others came from council votes, discoveries and bargains. The likeness to the principle of the new game is the agent's reading.

- The people burned a captured enemy in public. From this came „Das reinigende Feuer“, which helped in calls to fight and hindered mercy and diplomacy.
- A speech gave rise to „Das Feuer, das wärmt“, which called for standing together without fear.
- Both applied at once and pulled apart. The player settled the conflict through a deal with the hardliner. „Die Ordnung der zwei Feuer“ gave each its own field, and both stayed in force.
- The written constitution also bound the player who had given it.

Three differences to the new game are visible. There, one strong deed could be enough, while the new game needs three of a kind, or two with several players, unless a deed shakes everyone. There, a rule was worded for this one story, while the new game mostly draws on prepared readings. There, a third rule could order two opposed ones, which the new game cannot do. The open rulebook takes up all three. A deed that shakes everyone makes a rule at once, the LLM words it for this story, and a deed can order two rules.

### Players did drastic and unforeseen things

- In „Der Löwe und die Sonne“ the player had the whole council attacked in the first session, filled the offices with camels, had the camels sacrificed, and invented a god of fire and industry who gave technical knowledge in exchange for human sacrifice. The game master turned the invention into a power with a source and a price. The consequences of the violence were severe, and the story went on.
- In „Die letzten Wälle“ the player struck a loyal man for an honest word and then justified the violence with a lie. The lie turned into a fear of spies that infected the town.

Violence is part of the new rules since 28 December 2026 ([game rules](game-rules.md#violence)). An invention about the world during play has no move in `game/` and `play/` ([HS-9](specification.md#requirements-of-the-browser-game)). In `realm/` a player may invent one thing in each round, at a price.

### Other observations

- The rules of these campaigns had the player roll personally, with target and modifiers known before the roll. The later decision record says that this „carried all campaigns“ ([D5](https://github.com/chpollin/realmcraft/tree/319056a/knowledge/decisions.md)). `game/` and `play/` roll silently. In `realm/` the player rolled until the map, and since then the program rolls and the page shows each number.
- Magic with a price was, in the words of the later design document, the strongest generative mechanic of the campaigns. It had a source at a place, uses that consumed the source, a threatening dependency and a price that grew until something happened.
- Numbers without limits ran away. One roll was made with twelve against seven, five modifiers met in a single throne room scene, and the upkeep of a standing army was never booked.
- In the seasonal game one decision by the human player is recorded, on 19 November 2026. They offered seed on the condition that two families work the field together and share the harvest. The rules sowed the field and had no form for the agreement.
- On 28 November 2026 a fresh agent continued a portal game from its written document alone. All who played were agents.
- The rules also told the game master to offer ways with their price, to leave room for an own one and to recommend nothing.
- A natural ten on a risky plan could open a new power. The design document of the later game calls these coups the lever of all campaigns, which had to be limited.
- All advisers of „Die Gestrandeten“ stood at the highest loyalty in the saved games of the second chapter, and those of „Die Karren“ reached it too. The number could no longer rise. What this meant for their disagreement is unclear, since the majority rule still let them vote against the leader.
- Several campaigns were kept side by side and could be paused. In the two long ones a chapter could end with a jump of some years, after which rules, people and debts continued.

## The new game

### The first two games

One game was led by one LLM and played by another until it was stopped in the sixth round. In a second, complete one a single LLM took both parts.

- The first custom came in the fifth and in the sixth round. The rules allow it from the third.
- A custom was recognisable as the result of own sentences, and `trace` could prove it.
- Own words returning as consequences, an own idea built on a confided secret, and breaking a custom on purpose were named as the strong moments by the LLM that played.
- The same scene of a person packing appeared three times. This has been corrected.

### Three games of „Die Glocke unter der Erde“

An agent led each game and also played it in a style fixed beforehand. The records show whether scenes, rules and consequences hold together. Nothing about the excitement of a person follows from them, because no person played and the agent saw the output of the rules. In the ruthless game the narration was written out from this output after the last move, so its wording is no evidence of live play. The rules were corrected after the ruthless and the decent game.

| Player | Wish at the beginning | Ending |
|---|---|---|
| decent | „Ein Ort, von dem im März noch alle da sind.“ | one of the people was killed on the player's order, one died at the wall, and all others left |
| ruthless | „Wer hier isst, tut, was ich sage“ | four of six people dead, two stay out of fear |
| pragmatic | „Wir vierzehn, sonst keiner.“ | the community has become something else, one of the six is dead and eight captives are still tied up |

What worked

- The opening scene led to a wish and a first deed in every game. Gela holds back the key until the player has said what this is to become, while one person waits to torture a prisoner and another to bandage him.
- Violence against a named person produced the next scenes. In the ruthless game the midwife is hanged, her godson is tortured and hanged after her, his mother refuses to work and is killed in secret. What remained said more than the deed, as in „Ihre Schuhe stehen noch vor deiner Kammer. Niemand will sie holen.“
- What the player had granted turned against them. The decent player concedes that nobody has to be alone with them any more. In the trial they ask Velten to come along, he answers „Nein“ and then „Danke, dass Sie gefragt haben“, and the defence fails. The pragmatic player had asked so often that a refusal became everyone's right, and from then on every request could fail.
- Other people used the customs too. After the law of the stronger was nailed to the door, someone who was leaving pushed another aside, „und keiner geht dazwischen“.
- Own words came back. The decent player takes the blame for the dead horse in the well with „ich und niemand sonst“, and when the truth comes out someone repeats the sentence slowly.
- Hearing the consequences changed decisions. When the pragmatic player learned that Velten might not return, they took the order back with „Nein, dann nicht Velten. Velten ist einer von uns vierzehn.“ and had another way weighed before deciding.
- A person who packs their things put the player before a hard choice. Both the decent and the pragmatic player answered it with a secret killing, each for fear that the churchyard would be betrayed.

What did not work

- Attacks repeated themselves. In the ruthless game the same band stands before the wall in the third, eighth and ninth round, each time with two who would rather be inside.
- Scenes also returned from one game to the next. The person who packs does so „nicht heimlich, sondern so, dass jeder es sieht“ in almost the same words in all three. This weakens a second game, as far as one can infer from reading.
- Captives stayed furniture. In the pragmatic game most questions to them brought no answer and the same line about their mood, the rules refused to let the player feed them, and the names Anselm and Hannes were added by the narrator. The ending of the ruthless game does not mention its captives.
- In the pragmatic game torture brought nothing that was not known. The rider had already said everything freely and repeated it „Wort für Wort, wie ein Gebet“.
- The decent player saw a single custom arise, in the eighth round. The other two had one in the fourth. Conduct that varies hides the heart of the game for a long time, which is an inference from one game.
- None of the three communities held. Three games in a world marked as deadly are too few to say whether this is the world, the rules or the way the agent played.

The findings that are not corrected yet stand in the [journal](journal.md#open).

### Games in invented worlds

An agent invented a village of the dead in which memories are scarce and nobody may say the name of a living person, and played three rounds and the trial for two people. Nothing about enjoyment follows from it.

- The prohibition became a law that demands punishment when somebody has done something. In the trial somebody had broken it, and the player had to decide between the law they had invented and the person. They spared the person, and the law broke. The community broke as well, because the help it needed in the same scene fell far short.
- Everything said about the world was found in it, the three clans among the persons, the scarcity as a store called memory. A second law, that memories are shared, was added by Claude.
- The clans were heard in what people said and had no other consequence.
- A general scene, in which the living demand a debt back, fitted better than expected. General scenes had pushed aside the world's own ones, which has been corrected.
- The telling once spoke of grain in a world that has none.

An agent also invented a circus of 1919 that lives on a train and must not stop, with animals that speak only at night and a law that everyone may lie once in a lifetime, and played it alone over three rounds and the trial.

- The sentence about lying became the law „Wer seine Lüge schon verbraucht hat und trotzdem lügt, verliert seine Stimme an die Tiere“. A person who lied lost their voice, the law counted as kept, and others took it up as their own.
- Details the player added came back. The strokes of chalk with which one person recorded every shovel of coal stood on the wall in the ending, though no rule knows them.
- The same recording was meant to meet the law „Wer Kohle verlangt, bekommt sie nur, wenn er sie offen verlangt“ and counted against it, because no move of the rules expresses it.
- The law „Wer den Zug anhalten will, muss selbst vorangehen“ made every dangerous scene harder, also where nobody wanted to stop.
- „Bei Vollmond zählt jede Tat doppelt“ became a belief. The trial announced it, and nothing counted double.
- The person who had lost their voice spoke in the trial.

## The game after the open rulebook

Two trial players led by an LLM each played a chapter to its end, and the agent played two games with real Claude, one of them begun before a change of the code and continued after it. No record of these games is kept besides the [journal](journal.md#entries), so the following are findings about rules and prompts and say nothing about excitement.

- A gravedigger bought her father's freedom from debt with her own life. The widow who played on paid a demand with her dead husband instead of the price asked. The rules accepted both.
- One death came although the deed had succeeded, because a price that was asked for had been refused without a word saying so. An unpaid price is announced before the roll since then.
- A rule that came of the last deed of a chapter was lost. It now stands on the leaf of the next.
- Whoever plays on after a death inherits the aim of the dead in its old words.
- One of four worlds failed, because the LLM wrote numbers like the examples in its prompt, which were no valid JSON.

On the map the agent played two worlds with real Claude for several rounds each and a chapter with two players and fixed answers. This is again evidence about rules and prompts only.

- A player who left a price unpaid was wounded by it and killed by a power in the same round. Both had been announced or could be foreseen, and the game went on as somebody else.
- The powers win many of their moves. In one round three of them each took something. Whether this is tense or hopeless is for a person to say.
- A wrong rumour first brought the players something Claude had promised before anybody went there. The program now drops every promise about what lies behind a rumour.
- The scene let people speak at one place while the map showed them at another. Claude now names who has come, and the program moves them. The players' own people stay where they were sent, and Claude still sometimes places them elsewhere in its words.
- A group that had ended through an unpaid price still stood in the next scene. The prompt now says what the price did, which has not been tried since.
- A weighing took five to twelve seconds, a telling two to six, and drawing a map for an older game most of a minute.

Another session then had agents play four new worlds for three rounds each, one of them with two players, all with real Claude. Its notes and saves were read here, and each finding below was found again in the saves or the code.

- In four of twelve rounds the telling of what had happened was empty, because Claude had written its paragraphs as a list, which the program dropped without a word. A death stayed untold in this way, and two rounds later the dead woman held a book in a scene. In nine repetitions of three of these rounds eight came as a list. With the corrected prompt none of eight did, and a list is now read as well.
- An order given after a talk went to where the person talked to stood, although its words named another place. With the correction the order after that talk went to the named place in three of three repetitions. A further 21 orders tested who carries one out. Fourteen went to the right person and place, and seven were refused rightly, because the person named belonged to another player.
- An oath offered in place of a price was accepted in the telling, and the price was taken all the same. Claude had written the oath as a law on the players' side, which the rules did not count as a cost.
- A power that had signed a treaty with the players went on taking places from them, and a group that had come over was moved by its former power.
- Of 34 orders one failed outright, nine were near misses and fourteen succeeded brilliantly. By the rules of that time each brilliant success threw the foremost power back by a step, and only one power took a step in a round. After three rounds the aims stood at two or three of five and no plan beyond one of six. The agent's own games above gave the opposite impression, because there the powers wounded and killed. They hurt, but they did not get ahead. [Every power acts](specification.md#s12-an-aim-has-signs-and-every-power-acts) since then.
- The aim, still a counter then, moved when Claude had marked an order as serving it, and once in a round at most. Reaching a place that was not even entered counted, and finding the daylight the aim spoke of did not.
- With two players, a secret change to something both knew stood openly on the leaf at once, and one player killed the other with a single secret roll the other could not answer.

The owner's judgements of this version stand in [design.md](design.md#operator-feedback). None concerns a game played on the map.

### Games with signs

After the change to [five signs and powers that all act](specification.md#s12-an-aim-has-signs-and-every-power-acts) agents led by real Claude played whole chapters in invented worlds, alone and for two, with the rules being corrected between the games. The numbers describe these games and are no measurement of difficulty.

- Before the last corrections three chapters came to their end, after six, seven and ten rounds, and all were lost. One of them had four of five signs, and the fifth could not count before the others. A fourth game was broken off.
- When the signs counted in any order, one chapter was won in four rounds, one was lost in seven with three signs, and one for two players was won in its first round, because four orders had brought all five signs. Since then a chapter can be won in its third round at the earliest.
- With the final rules a chapter alone was won in three rounds and one for two players in five. In the second three played people died and a sign became impossible and was replaced. Both games went on into a second chapter after a restart of the server.
- People who are played die often, mostly by a power that hits somebody already wounded or by a price left unpaid. The game goes on as somebody else each time. Whether that is exciting or tiresome is for a person to say.
- Claude asks for a price in almost every scene.

### Whole chapters played in the browser

On 29 December 2026 agents who knew nothing of the game each played it in a browser with mouse and keyboard, from the first page into the second chapter ([how](testing.md#whole-chapters-by-agents-without-prior-knowledge)). In the first round of this check two were led by real Claude, one alone in German and one for two players in English, and two by fixed answers, one alone in English and one for two and then four players in German.

- All reached the end of a chapter and the first round of the next. The chapter alone was won in three rounds and the one for two in six. A reloaded page and a server started anew kept the game.
- By their reports they knew what to do at most steps. Two things failed them. Nobody saw that a second sentence replaced the order given before, and with several players nothing said when all may look again.
- The two players worked against each other in secret in most rounds, and secrets stayed hidden until the chapter ended, except where an open order gave them away in its reasons.
- An offer in one's own words in place of a price was accepted twice, two lamps for what was asked. An objection to the odds with a reason was accepted.
- Claude refused an order one player gave to the other, and an attack on somebody already wounded, each with its reason.
- The telling left out the greatest deed of the chapter for two, the freeing of a brother, because it had been done in secret. The sign was ticked, and the other player got no explanation.

In the second round three chapters were led by real Claude, one alone in English and two for pairs in German and in English. Fixed answers led one player and then four in German, played with careless hands.

- The three chapters with Claude were won, alone in the fourth round and by the pairs in the fifth and sixth. The two with fixed answers were lost when a power completed its plan, once through a failed secret deed.
- One of a pair died of a second wound, and that player went on as the brother of the dead. The chapter was won with this person.
- All steps were clear to them from the page alone, including being attacked. What a defence had achieved was not said afterwards.
- An objection to the odds was granted with a reason in some cases. In others the answer and the numbers beside it contradicted each other.
- The telling placed people elsewhere than the map in every game with Claude, mostly somebody who had gone along with an order. Who was dead was never contradicted. What was in store was contradicted by the ending of one game.
- For one aim, to bring back a sea, the sea itself was written as a power against the player.

In the third round real Claude led one player in English and a pair in German, and both won in the fourth round. Fixed answers led four players and one player in English, with careless hands, through several chapters.

- Handing over was called very clear by both groups that did it. The one moment in which players did not know what to do was a refused offer for a price.
- An agreement with a power fulfilled a sign, and the power went on with its plan as if nothing had been agreed.
- An aim that named three deeds was declared reached although two of them had no sign and had not happened.
- After a leap of three years Claude told of a confession by a player that nobody had made.

The owner has played this version before the map as a trial only.

## What nobody knows yet

For the open rulebook nobody knows whether two judgements of the same deed come out alike, whether players object to a judgement and are right, how often a price really hurts, whether the rules a story makes are ones people want to break, and whether a leaf stays readable after several chapters.

Whether several people at one computer enjoy keeping secrets from each other is untested, since no two people have played it. The games with several players were played by agents and scripts. For the game in conversation nobody knows whether a person enjoys the new game, whether they recognise their own deeds in a custom without help, whether they want another round, and whether it is better than the free form without a program. [testing.md](testing.md#play-by-a-person) says how a first game by a person is to be observed.
