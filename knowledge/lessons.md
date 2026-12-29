---
title: Lessons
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
related: [game-rules, play-evidence, architecture, testing, design]
---
# Lessons

What building and trying RealmCraft taught. Most lessons come from the earlier game and rest on a full reading of its [documents](https://github.com/chpollin/realmcraft/tree/319056a/knowledge) in December 2026. Those under [Scenes and consequences](#scenes-and-consequences) come from games of the new game that simulated players or LLMs played on 28 December 2026. The third column says what the new game does with each lesson. What people did when they played stands in [play-evidence.md](play-evidence.md).

## Rules and balance

| Lesson | Where it showed | In the new game |
|---|---|---|
| A price that can be avoided is no price | effects with one-off or use-bound costs were systematically too strong | benefit and burden of a custom act for as long as it is in force |
| Standing effects need a limit one can feel | the limit for institutions in force was twenty, too high to force a choice | four customs in force at most, five in a world with laws of its own |
| A bond at its maximum has nowhere to go | in two campaigns the whole council reached the highest loyalty | customs and deeds move bonds both ways. Untested over several chapters |
| A strong lever gets repeated | one lever was used four times in a season | the third deed of a kind makes a custom that binds the player |
| A practice ledger works as the root of development | a path to magic opened through a player's deeds, although one deed sufficed and the building behind it was itself researched | this became the heart of the game |
| Cheap developments make communities alike | peoples in long simulations converged | the circumstances of a deed choose between several readings |
| Doing the same thing again must not pay for free | upkeep, caps on stacking and refusal of duplicates were needed | one demand per group and round, no second custom from the same trait |
| A rule is not an act | installing a rule about cargo moved no cargo | proclaiming a rule has no effect |
| A promise needs a representation in the rules | a shared-harvest agreement survived only as text | promises have an addressee and a due round |
| Rules act forward | a revised rule must leave recorded results alone | a game notes the version of its rules, and another version is refused |
| A withdrawn deed must not yield a new roll | otherwise players fish for luck | weighing changes nothing, and the random state is stored |

The last column of the tables describes `game/` and `play/`. In `realm/` these lessons are met in another way.

- A price is hard to avoid, because whatever helps gets a notch even when the deed fails. Only a brilliant success leaves none. An order can take them away as healing, and a new chapter clears them. Also, a deed without a loss gets one from the program.
- Standing effects have no limit in number. What limits them is that at most three things count on each side of a deed, and that both sides together move the number by four at most. Whether a leaf that grows over chapters stays readable is not known.
- A lever that is repeated wears out through its notches, and the third deed of a kind in a chapter becomes a rule.
- No number says how close somebody feels to the player, so none can reach its end.
- A promise has no representation of its own. It exists only if the LLM writes it down as a thing.
- A weighed deed can be taken back. The die is not rolled before, and its next number stays the same.
- A game of another version of the rules goes on as a copy under the present ones, and its file stays as it was.
- The telling may add two things and two rumours and change the sentence of two others, so it does not only repeat finished changes.
- When the LLM fails, the game waits and offers to try again. There is no prepared replacement.
- A file is replaced by one rename, without a second attempt where Windows refuses it for a moment.

## Scenes and consequences

| Lesson | Where it showed | In the new game |
|---|---|---|
| A morally loaded rule makes one style always lose | in the first simulated games with violence the ruthless player lost every time | violence brings gains as well as costs, and rule by fear is an ending of its own ([S7](specification.md#s7-violence-pays-and-costs)) |
| A scene that returns must differ | the same band stood before the wall three times in one game, and a scene of someone packing returned in almost the same words in all three games of one world | scenes that can come back exist in several versions that take turns. Whether this suffices over several games is untested |
| Whoever suffers a deed needs a name and a next day | the death of a person with relatives led to new scenes, while captives without names stayed furniture | people have ties and avenge each other. Captives have names, keep them over the rounds and get a fate in the ending |
| What is announced has to come when it was announced | a secret announced to come out never did in one game and came two rounds late in another | a secret comes out in the round announced or at the latest in the ending, which a test holds |

## Working with an LLM

| Lesson | Where it showed | In the new game |
|---|---|---|
| Text never sets a value | mixing both made results impossible to check | commands accept moves and texts, start values have limits, and proposed effects pass a budget |
| An LLM adds deeds the player did not choose | walkthroughs contained unchosen ships and decisions | the guide forbids it, and the player's words are stored beside the moves |
| Names, facts and attitudes drift in long texts | live turns told of a migration that never happened and overwrote what a person had thought before. Checks were built, their effect on live prose was not measured | `look`, `talk` and `act` return names, facts and moods |
| An LLM that has to guess parameters gets refused | a catalogue with valid targets and an example solved it | the guide has a reference with examples, and refusals name what is valid |
| A refusal names its reason | proposals came back with a list of what was wrong. Whether this improved them was not measured | a refusal is a sentence, and most say what is possible |
| An unsupported idea should not vanish | ideas marked as pending stayed usable | an idea without a fitting move is still a move, weaker without knowledge behind it |
| Free text from people or files is data | authored prose could carry instructions | worlds are checked field by field, and nothing in them authorises anything |

## Changing a rule or a text while people play

These come from the earlier game, whose code left the repository on 28 December 2026.

| Lesson | Where it showed | What it asks of a new version |
|---|---|---|
| A new rule is tried before it is in force | the earlier game admitted a rule during play only after one permitted and one refused case had been checked, and tested it over two free moves with a save and a reload in between | a rule that arises in play has to change at least one later judgement and leave another alone |
| A changed rule looks forward | costs that were already recorded stayed as they were | nothing on the leaf is recomputed |
| A claim about a value needs a place where it comes from | a judge compared each telling with the log. Light findings went into the next prompts for two turns, severe ones to the player. The benefit was never measured | the telling receives the finished changes and adds none |
| A correction needs the player's consent | the owner decided on 24 December 2026 that no judge corrects a game on its own | whatever is taken back is shown and agreed to |
| A failed look still shows something | the owner decided on the same day that a plain failed exploration reveals its target and what lies beside it | a failure must not leave the player where they were |

## Player and presentation

| Lesson | Where it showed | In the new game |
|---|---|---|
| A game about creating must not open with a choice among finished things | the browser page offered three ready worlds, and the owner did not know what to choose, because players create the world. The role of the ready worlds had never been discussed with the owner | the first question asks for a world in one's own words, and ready worlds are named as examples |
| Nothing the player invents may vanish silently | a review found that a world with one faulty law lost all its laws, and only the console of the server said so | such a law becomes a belief, what does not fit is named on the page, and a test holds this |
| Never answer for the player | a view silently took the first option | an unanswered part of a situation counts as unanswered, and the player hears so |
| Keep the player's wording | the earlier game stored it beside the formal order | `said` is mandatory and returns in `trace` and the ending |
| The meaning of a rule is told where it matters | the owner rejected standing instructions | consequences are told when a deed is weighed |
| A person with an own interest makes a scene | a rule drawn by the agent from the portal prototypes, untested | every situation needs one |
| Talking commits to nothing | in written walkthroughs it had to be clear when a talk became an order | only `act` carries out a deed. A talk uses up time and can open knowledge |
| Fresh readers find what authors miss | labels and symbols were misread | a view is shown to a reader without context before the owner sees it |

## What the languages, the start prompt and the website taught

These come from work on `realm/` and the website on 29 December 2026.

| Lesson | Where it showed | What was done |
|---|---|---|
| A page about a game has to do what the game does | a page of text and one with finished pictures were rejected, and one on which worlds arise was approved at once | the first page of the game stands on the same world. [S15](specification.md#s15-a-world-comes-into-being-before-ones-eyes) |
| A list of one's own sentences is no picture of a world | saved games stood in the list with the sentence they began with, as it had been typed | a picture, the name and the round |
| An instruction at the end does not outweigh the prompt | an English world was told in German, because the prompts themselves said „auf Deutsch“ | the prompts name the language of the players where it matters |
| A set-up text is tried by somebody who knows nothing else | an agent with the start prompt alone met a page in the wrong language and did not learn how to stop the game | `START.md` hands over the language and says how to stop and start again |
| What a page begins, the next page has to go on with | after a coloured world the talk fell back to beige paper | the colours go along. The world itself does not yet |

## What whole chapters in the browser taught

These come from the games agents without prior knowledge played in `realm/` on 29 December 2026 ([play-evidence.md](play-evidence.md#whole-chapters-played-in-the-browser)).

| Lesson | Where it showed | What was done |
|---|---|---|
| Playing to the end finds what trying single pages does not | every page had been looked at before, and still orders vanished, an ending could be lost and a second Enter opened somebody else's secret | whole chapters belong to the check of a version ([testing.md](testing.md#whole-chapters-by-agents-without-prior-knowledge)) |
| A line that stays in the state of the last act sends the next act there | after an order the line still meant this order, so the next sentence replaced it, for another person and without a word | the line is free after each order |
| Reasons give away as much as results | an open order was explained with what its player had arranged in secret | what not all know has no name in what all can read |
| What was computed and not yet read has to outlive the page | the ending and the revealed secrets were shown once and gone after loading the page | the page asks the server what was still to be read |
| Two consequences that can come together are checked together | a near miss gave a place and took it away again | the program drops the loss that undoes the gain |
| A counter tells a secret as well as a sentence | the text of a secret deed was hidden, and the header counted its sign for the next player | what the table counts together changes for all at once, when everybody was alone |
| What the LLM is told to keep quiet is also checked by the program | the trace others find named the thing that was changed | a trace that names it is replaced, and a wound dealt in secret has no description |
| Whatever waits to become true has to be looked at when it is written | a sign that was true already waited for a deed that nobody could do | the LLM is asked once more, and then the sign counts |
| The form of what the LLM reads is the form of what it writes | a price described in sentences was answered with an offer in sentences, which no rule can count | the prompt shows the form it wants, and a change to an input is tried with the real LLM |
| A look is not a change | whoever opened an order to read it and then said something new had changed it | looking and changing are two acts |
| A price has to say when it is the last | paying completed the plan of a power, or killed somebody already wounded, and the page did not say so | the last step is named, and a price does not kill in passing |

## For a view beside the conversation

- Hidden knowledge once reached the player through a status panel while the main view was clean. Every part of a view is checked for it.
- Texts by LLMs were cut in the middle of a word. A view that shows the player's sentences has to show them whole.
- One symbol had several meanings, and marks had no legend.
- An empty state needs a sentence of its own.
- Labels shrank until they were unreadable on a phone when a round figure was scaled down.

## For a game in the browser

Practices of the earlier game that worked there or that the owner asked for. The browser versions follow some of them. Which ones was not checked point by point.

- Play goes on when the LLM fails. Each task given to an LLM had a prepared replacement, for example a scene from the pool, and its failure was visible to the player.
- As little as possible waits for the LLM. In the earlier design only one step of a turn blocked play, and slow judgements ran afterwards.
- A late, duplicate or outdated answer of the LLM is refused. A partly valid one is used as far as it is valid, and each refusal has a reason.
- The browser of the earlier game never reached an LLM by itself. It copied a prompt, a person pasted it into Claude Code, and the page followed the changed files. A direct connection is new work.
- A server request is accepted only from the own machine, from the own page, in the expected type and with a limited size. Private content of a player never goes into an event all windows receive.
- The owner liked seeing what the LLM is doing while they wait, and asked that waiting, running, done and failed be easier to tell apart.
- The owner wanted events in the centre of the screen and confirmed one after another, a main menu with continue, new game, load, options and quit, and saves with names of their own. Before a save is loaded, the current state is saved.
- An overlay the owner could not leave spoiled play. Escape closes what is open, and focus returns to where it was.
- Reading aloud starts on request, can be stopped and repeated, and the text stays visible.
- All deeds of a round are computed from the state at its beginning, so the order at the screen cannot matter. What happens when two deeds want the same thing needs a rule of its own.
- A forecast uses only what the asking player knows. Running numbers, lengths of lists and waiting times can betray something hidden as well as a sentence can. In the earlier game a status panel had shown what rivals were researching.
- Whether an event is good or bad was fixed by a roll before the LLM wrote it, and a new place was allowed only where nobody had been.
- A round was once closed without its orders after two of them had been withdrawn, and the screen did not say so. An empty turn is confirmed.
- What a player has typed survives a failed save. A repeated confirmation counts once.
- On a very wide screen text kept its small size. People who share a screen sit further away, so size is checked from that distance, and nothing important depends on hovering.
- The owner took a decorative picture of the seasons for a choice. Only a real decision may look like one.
- Sounds are short and belong to an action or an outcome. Hovering is silent, and music was rejected.

## Operation and safety

- One writer per game, a complete file or none, and a lock that expires. On Windows a rename can fail for a moment while another program reads the file.
- A public website serves an explicit list of files. An earlier deployment exposed the knowledge folder.
- A local server listens on the own machine only, never serves `.env` and inserts text from an LLM as plain text.
- Names from outside are checked before they become part of a path, and inherited object names such as `constructor` are refused as keys.
- Two machines worked apart for weeks because commits were not pushed. Work is reconciled with the remote before it grows.

## What was never shown

No person has played the earlier seasonal game or a campaign with a game master from founding to ending. Its long simulations measured a simple replacement policy instead of live play. Its narrative quality and the enjoyment of players were named as unproven in its own documents. `game/` and `play/` therefore end after a fixed number of rounds, so that a whole game can be judged. `realm/` gave this up for chapters.
