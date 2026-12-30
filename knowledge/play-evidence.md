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
updated: 2026-12-30
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
template:
  name: Domain knowledge template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/domain-knowledge.md
related: [game-rules, specification, testing, lessons]
---
# Play evidence

What is known from actual play. No person has finished a chapter of `realm/` ([how to observe one](testing.md#play-by-a-person)). The owner has begun one on the map, and [design.md](design.md#operator-feedback) holds what they noticed at its beginning. Everything about `realm/` below comes from agents and says nothing about excitement.

## Sources

R1 to B4 are games of `realm/` on 28 to 30 December 2026, led by real Claude unless noted. Their only other record is the [journal](journal.md#entries).

- K are campaigns of May to July 2026, led by an LLM without a program for the rules. Who played is not recorded (commit `f63d517`, folder `knowledge/`).
- E are the seasonal game and portals of October and November 2026, played by the owner in short sessions, otherwise by LLMs ([record](../snapshots/playtests-earlier-game.md)).
- R1, before the map. Two trial players led by an LLM played a chapter each, and the agent two games.
- R2, first on the map. The agent played two worlds over several rounds and a chapter for two with fixed answers.
- R3. Agents of another session played four new worlds for three rounds, one of them for two. Each finding was found again in the saves or the code.
- R4. Agents played whole chapters with signs, alone and for two, while the rules were corrected between the games.
- B1 to B3. [Agents without prior knowledge](testing.md#whole-chapters-by-agents-without-prior-knowledge), new ones each time, played whole chapters in the browser in German and English, alone and in pairs, and with fixed answers alone and as four, in B2 and B3 partly with careless hands.
- B4 is the fourth such round, alone in German and for two in English, on the page before the [game interface](specification.md#s17-a-game-interface-and-sounds-from-the-material-of-the-world).
- B5 is a game alone in German on that interface, cut off by a restart of the computer in its fourth round with four of five signs. B6 repeated the way on the corrected page, for two with fixed answers and careless hands, through a lost chapter into the next. In its second part one person played alone in German with the real LLM and won. B7 is a chapter for two in German with the real LLM, won in its seventh round, with the way into the next chapter, a stopped server and reloaded pages. B8 is another such chapter, won in its third round and followed into the fifth. Nothing blocked, got lost or showed a secret there.
- B9 is a game alone in German after the rebuilt rules and interface of 0.3.1 had begun, two chapters won in seven rounds. B10 is one for two in English over a lost chapter, and B11 one for two in German with seven secret deeds and several agreements, won in its seventh round. All were led by the real LLM and played by new agents, each on the state of the day, and the corrections of one were made before the next.
- B12 are the last two games before 0.3.1, played at the same time by new agents with the real LLM, one alone in German over ten rounds and one for two in English over nine, both through a won chapter into the next. The last corrections of 0.3.1 follow from them.
- B13 are three games at the same time on the maps of 0.4.0, each by a new agent with the real LLM, one alone in German in a building of storeys, one alone in German in a real port, and one for two in English in a network. The corrections of 0.4.0 that follow from them have not been played.

## The game after the open rulebook

### Maps of different forms

From B13, so each form was seen in one game.

- In the building what lies beside what was clear at once, and near and far agreed with the odds in all six cases that were compared. Arrows of orders still run through walls, and a lift the world is built around is not drawn.
- The real port was recognised without doubt. Quarters that touch in the town lay farther apart, because places are pushed apart, and one landmark lay inland instead of at the water. The photograph for a chapel showed a stadium, so whole quarters no longer lend their picture.
- A false strip of land ran over the sea, and names of people hung in the room below. Both are corrected.
- The panel named where the plan of a power leads, and the player took it for the place of its next attack and lost their person elsewhere. It now says that a power can also attack.
- A chapter was won although the store its aim spoke of was used up. A sign falls only when the LLM finds it untrue in the telling.

### Rolls and orders

- An objection to the odds with a reason was accepted (B1), and in some cases of B2. In others answer and numbers contradicted each other, so the page now shows the old and the new chance.
- Of 34 orders one failed outright, nine were near misses and fourteen succeeded brilliantly (R3).
- Claude refused an order one player gave to the other and an attack on somebody already wounded, each with its reason (B1).
- An order given after a talk went to where that person stood, although it named another place. Corrected, it went right in three of three repetitions. Of 21 further orders fourteen went right, and seven were refused rightly, because the person belonged to another player (R3).
- Nobody saw that a second sentence replaced the order given before (B1).

### Pace before the signs

The first games gave opposite impressions. In R2 the powers won many moves. In R3 every brilliant success threw the foremost power back and only one power took a step in a round, so after three rounds the aims stood at two or three of five and no plan beyond one of six. The aim was a counter that moved when Claude had marked an order as serving it, so finding the daylight the aim spoke of did not count. [S12](specification.md#s12-an-aim-has-signs-and-every-power-acts) followed from this.

### Games with signs

The numbers do not measure difficulty.

| Rules and source | Chapters |
|---|---|
| before the last corrections (R4) | three lost after six, seven and ten rounds, one with four signs, because the fifth could not count before the others. A fourth was broken off |
| signs in any order (R4) | one won in four rounds, one lost in seven with three signs, one for two won in its first round. Since then a chapter can be won in its third round at the earliest |
| final rules (R4) | one alone won in three rounds, one for two in five with three played people dead |
| B1 | alone won in three rounds, the pair in six |
| B2 | alone won in the fourth round, the pairs in the fifth and sixth. Both chapters with fixed answers were lost to a completed plan, once through a failed secret deed |
| B3 | alone and the pair both won in the fourth round |
| B4 | alone won in the fifth round and played the second chapter to its eighth, the pair won in the fourth |
| B9 to B11 | alone won in the fourth round and the second chapter in its third, one pair lost its chapter, the other won in the seventh round |
| B12 | alone won in the sixth round, the pair in the seventh, and both played on into the second chapter. Nothing blocked and nothing was lost |
| B13 | in the building won in the fourth round, in the port lost in the fourth with four signs, and both played on into the second chapter. The pair in the network won in the fifth round and gave orders in the second chapter, and four ways were found in which its secrets leaked |

An aim that named three deeds was declared reached although two of them had no sign and had not happened (B3). The sea an aim wanted back was written as a power against the player (B2).

### Prices and death

- Claude asks for a price in almost every scene (R4).
- The rules accepted a life given for a father's debt and a dead husband offered instead of the price asked (R1).
- Offers in place of a price were taken in the telling and charged all the same (R3), accepted twice (B1), and all refused after a correction (B3), which was the one moment in which players did not know what to do. Two of these were accepted after the next correction. In B4 an offer that only described a foreign place anew was accepted although nothing was lost. The rules refuse this now.
- One death came although the deed had succeeded, because a price had been refused without a warning (R1). An unpaid price is announced before the roll since then.
- People who are played die often, mostly by a power that hits somebody already wounded or by an unpaid price (R4). One such death had been announced or could be foreseen (R2). One of a pair won the chapter as the brother of the dead (B2). In B5 two orders of a round both risked a first wound for the same group, and together they would have ended it although each had announced a wound only. The second no longer adds one. In B4 a wounded person died where a power was about to go, and the player had overlooked the hint. The power's card now says who stands there wounded. Whoever plays on inherits the aim of the dead in its old words (R1). Whether frequent death is exciting or tiresome is for a person to say.

### Secrets between players

In B13 the pair kept its secret aims, and secret deeds showed in four ways. A notch on the only envoy of a power told with whom somebody had agreed, a free question brought up the whole agreement, the telling of a failed secret deed named it, and a search found a forged line without showing it. All four are corrected and have tests. What a power that suddenly holds still gives away, and what two people conclude from a trace, stays part of the game.

- A secret change to something both knew stood openly on the leaf, and one player killed the other with a secret roll the other could not answer (R3). S12 changed both.
- Two players worked against each other in secret in most rounds, and only the reasons of an open order gave secrets away (B1).
- The telling left out the greatest deed of a chapter, because it had been done in secret, and the other player saw a sign ticked without an explanation (B1).
- Nothing said when all may look again (B1). In B3 both groups called handing over very clear.
- What only one player knew and then told everybody in an order stayed known to that player alone (B4). The prompt now asks for it in so many words.
- Asked directly about something damaged in secret, Claude denied the damage (B4). Nothing was changed, because the program gives it the state everybody knows.
- An agreement did not bind the power in the round in which it was made, because the power had decided before (B6). The program now lets it rest in that round and tells it the agreement afterwards. A deal weighed by the real LLM and carried out with a fixed die showed the power at rest.
- A power broke its word openly, and the agreement went on binding only the players (B7). A broken agreement now ends for both sides. With the real LLM a power kept a fresh agreement in two of two trials, and in three of three it declared the breach after it had been attacked. Before it had to answer whether it breaks its word, one trial showed a breach without a word.
- A reader with a fresh context compared the rules on store, prices, agreements and chapters with the code after B7. A broken word went unnoticed when the power struck or took a place, a secret agreement was announced to everybody, a law against a power counted as an agreement with it, an empty store paid a price, and hidden truths could be named between two chapters. These and the other essential points of that reading are corrected, with tests for the agreements and the store.
- Of several prices due at once the same ones were always demanded first, and one was never asked for (B7). The oldest comes first now, also among those of one round (B8).
- A stake was taken although it made nothing easier (B8). It is refused now. Whoever got the second notch still helped a later order of the same round, as its odds had promised. The rulebook says so now. These corrections have tests and were not played again by an agent.
- An order that began with the name of a group was given to the person who was selected and replaced that person's own order (B7). Whoever an order begins with carries it out now.
- Open from B7: the LLM can call a store full in words when the counted number is low, the telling sometimes puts people where the map does not show them, and a bare promise was accepted as a price once.
- A power that had promised to leave the players' places alone attacked one, no word of a breach was said, and the promise went on binding only the player (B9). It now says before the roll whom it spares and whether its plan rests, and the program holds it to that unless it breaks its word aloud. In five trials with the real LLM each agreement was sorted correctly.
- A peace whose power went on with its plan was what a pair had complained of in a check by another session. In B11 the power that had made peace rested for four rounds, and the one that had promised to spare one place went on elsewhere, as both cards had said.
- An attack on a partner in peace was named as a breach once and not in three later cases, because only the LLM judged it (B12). The program finds it now. A power that had promised to leave was told as gone and stood where it was, so it now moves on the map. The panel of powers announced a blow against a place the agreement spared (B12) and no longer does.
- A price was paid with more than the store held (B6). An order that promises more than is there is refused now, and it does not happen if the store has shrunk before its turn.
- The secrets between players reached the LLM that answered aloud, and only its prompt kept it silent. Since B10 a call of its own watches over them. Three ways of the program remained and were found in B10 and B11. A price demand said that the next crack would be the second, though nobody knew of the first. Paying the price took the cover off. A new rule quoted the secret order it came from, in what the server sent and not on the page. All three are closed and have tests.
- Somebody who had spoiled a speech in secret used it openly, and the reason on the shared card gave it away (B12). Such a thing now stands there without name and reason. Nine secret deeds of that game stayed secret otherwise.
- A trap under planks counted when barrels were rolled over it and not when somebody only walked there (B11).
- What was found contradicted the answer above it, because the LLM that answered did not know of it (B11). The program now says only that something was found.
- What somebody typed in secret and did not send stayed in the line for all to read (B6). The line is empty now when the person at the screen changes, and unsent words are mentioned before a round is carried out.

### Habits of the LLM

| Habit | Seen in | What was done |
|---|---|---|
| Worlds come with the same numbers and names | more than forty generated worlds | lots drawn by the program and a list of what was used ([lessons.md](lessons.md#writing-a-prompt)) |
| The telling places people elsewhere than the map | R2, every game with Claude in B2 | the program moves whoever Claude names. For the players' own people the fault remains |
| Paragraphs come as a list, and the telling was dropped, once with a death in it | four of twelve rounds in R3. Repeated, eight of nine came as a list, with the corrected prompt none of eight | a list is read as well |
| A promise about a rumour comes true before anybody went there | R2 | the program drops it |
| What has ended returns | R2. In B2 only one ending did, about the store | the prompt says what an unpaid price did, untried |
| An agreement is told and not computed, so a power with a treaty goes on with its plan | R3, B3, B4 | the prompt asks for a step back with every agreement. Since B4 the power receives what was agreed. In a trial with a treaty over a well it kept away in all four calls, and attacked in both calls without the treaty. Since 0.3.1 the program holds the power to it |
| After a leap of three years it told of a confession nobody had made | B3 | no correction is recorded |

### Limits of the computer

On Windows no program starts with more than 32767 characters of arguments, and the instructions for weighing a deed with the rulebook in them had grown beyond that. In B10 no game could begin until the agent passed them on as a file. The game does this itself now. No test had seen it, because the tests answer in place of the LLM.

### Newcomers and waiting

On the game interface a walk into a rumour stopped the page, and the results of two orders were never shown (B5). It was repeated in the browser before and after the correction. A near miss, the most frequent result there, showed no die, and the death of a companion was overlooked. The die now falls before the choice, and a death stands across the map. The player called the page a real game as soon as the map was there, and still a website in the leaf, the rulebook and the choice after a near miss.

By their reports the agents knew what to do at most steps (B1), and at all steps from the page alone (B2). What a defence had achieved was not said afterwards (B2). Reloading and restarting kept the game (R4, B1). A weighing took five to twelve seconds, a telling two to six, and drawing a map for an older game most of a minute (R2).

## Campaigns with a game master

The owner probably played at least some of these campaigns (K), since the repository is theirs, but no document says so. The LLM that led wrote the chronicles. They judge no enjoyment and give no reason why a game was left. No campaign reached an ending.

The two long ones are „Die Karren“, a mountain people over four chapters, and „Die Gestrandeten“, refugees of three peoples on an island over more than one. „Die letzten Wälle“, a besieged town, and „Der Löwe und die Sonne“, Iran in 1800, lasted a season, „Die Mehrung“, two investors with real market data, one main action. „Talustan“ has no recorded move, and „Die Ordnenden“ was not evaluated.

### Some rules grew from deeds

In „Die Gestrandeten“ several public deeds and speeches became rules with a benefit and a price. Others came from council votes, discoveries and bargains. The likeness to the present game is the agent's reading.

- The public burning of a captured enemy became „Das reinigende Feuer“, which helped in calls to fight and hindered mercy. A speech became „Das Feuer, das wärmt“, which called for standing together. Both pulled apart until a deal led to „Die Ordnung der zwei Feuer“, which gave each its own field.
- The written constitution also bound the player who had given it.

### Players did drastic and unforeseen things

- In „Der Löwe und die Sonne“ the player had the council attacked in the first session, gave the offices to camels and invented a god who gave technical knowledge for human sacrifice. The game master made of it a power with a price, and the story went on with severe consequences.
- In „Die letzten Wälle“ the player struck a loyal man for an honest word, and the lie that justified it became a fear of spies that infected the town.

### Rolls, magic and numbers

- The player rolled personally, with target and modifiers known before. The later decision record says that this „carried all campaigns“ ([D5](https://github.com/chpollin/realmcraft/tree/319056a/knowledge/decisions.md)).
- The design document of the later game calls coups, a natural ten on a risky plan that opened a new power, the lever of all campaigns, which had to be limited. It calls magic with a source, a threatening dependency and a growing price their strongest generative mechanic.
- Numbers without limits ran away. The upkeep of a standing army, for instance, was never booked.
- The advisers of both long campaigns reached the highest loyalty. What this meant for their disagreement is unclear, since they could still vote against the leader.
- The game master was told to offer ways with their price, leave room for an own one and recommend nothing.
- Chapters could end with a jump of some years, after which rules, people and debts continued.

### The seasonal game and the portals

One decision by the human player is recorded (19 November 2026). They offered seed if two families shared field and harvest, and the rules had no form for the agreement. On 28 November 2026 a fresh agent continued a portal game from its written document alone. Only agents played it.

## What nobody knows yet

- Whether two judgements of the same deed come out alike, and whether objections are right.
- How often a price really hurts, and whether the rules a story makes are ones people want to break.
- Whether a leaf stays readable after several chapters.
- Whether people at one computer enjoy keeping secrets from each other, and whether the powers are tense or hopeless.

## Only `game/` and `play/`

All these games were played on 28 December 2026 by LLMs, mostly one agent in both roles that saw the output of the rules. They are two first games, three of „Die Glocke unter der Erde“ in a fixed style, and two short ones in invented worlds, a village of the dead for two and a circus for one ([records](INDEX.md#earlier-versions)). Findings not corrected yet stand in the [journal](journal.md#open).

### Customs and own words

- The first custom came in the fourth to eighth round, though the rules allow it from the third. Varied conduct hides the heart of the game for long, an inference from one game.
- A custom was recognisable as the result of own sentences. The LLM that played named own words returning as consequences, an own idea built on a confided secret and breaking a custom on purpose as the strong moments.
- What the decent player had granted turned against them, and the defence in the trial failed because somebody was free to refuse.
- On hearing the consequences the pragmatic player took back an order that might have cost a life.

### Violence and scenes

- None of the three communities of „Die Glocke unter der Erde“ held. The decent player lost everybody, the ruthless one kept two of six people out of fear, and under the pragmatic one the community became something else. Three games do not show whether this is the deadly world, the rules or the agent's play.
- The opening scene always led to a wish and a first deed, and violence produced the next scenes. The narration of the ruthless game was written afterwards and is no evidence of live play.
- Two players answered a person who packs their things with a secret killing.
- Scenes repeated themselves within a game and across all three, which weakens a second game, as far as one can infer from reading.
- Captives stayed furniture in the pragmatic game, and torture brought nothing new.

### Games in invented worlds

- Everything said about the world was found in it, though the clans of the village had no consequence. Claude added a second law.
- An invented law led to a hard decision. Somebody had said a forbidden name, and the player spared the person and broke the law.
- In the circus liars lost their voice to the animals by an invented law. Others took it up as their own, and a person who had lost theirs spoke in the trial.
- A detail the player added, strokes of chalk for every shovel of coal, came back in the ending, though no rule knows it.
- Laws were judged past their wording. An open record of the coal counted against the law that coal has to be demanded openly, because no move expresses it, and another law made scenes harder that it did not concern.
- „Bei Vollmond zählt jede Tat doppelt“ became a belief. The trial announced it, and nothing counted double.

Nobody knows whether a person enjoys the game in conversation, recognises their own deeds in a custom, wants another round, and finds it better than the free form without a program.
