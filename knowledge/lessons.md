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
updated: 2026-12-30
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [game-rules, play-evidence, architecture, testing, design]
---
# Lessons

Working rules drawn from building and trying RealmCraft, each with the case behind it. The letter names the [source](#where-the-lessons-come-from). Reasons are mostly readings of the agent and were not tested. The rules hold for `realm/` and `shared/` unless they say otherwise.

## Writing a prompt

- Let the program draw by lot what has to differ between worlds, and tell the LLM what earlier worlds used. In more than forty generated worlds nearly all had six or seven people, two or three powers and two or three laws, and the same few first names returned. Asked for a style of its own, a world came in brief, dry sentences, in charcoal and with a narrator who keeps a book. A list of forbidden examples in the prompt alone did not change it, observed in three worlds built with real Claude from nearly identical sentences (W).
- Change a prompt where it says the wrong thing. An English world was told in German, because the prompts said „auf Deutsch“, and an instruction at the end does not outweigh that (L).
- Show the form the answer needs, and try a changed input with the real LLM. A price described in sentences was answered with an offer in sentences, which no rule can count (C).
- Keep every example in a prompt valid. Numbers written as `.95` made one of four worlds invalid JSON (P).
- Read the other likely form of an answer, or send it back with a reason. Tellings vanished because their paragraphs came as a list (P).
- Hand over the valid targets and an example. An LLM that had to guess parameters was refused. Whether a reasoned refusal improves the next answer was not measured (E).
- Forbid added deeds, and keep the player's words beside what was made of them. Walkthroughs contained ships and decisions nobody had chosen (E).
- Hand over names, facts and finished changes in every call, because they drift in long texts. Live turns told of a migration that never happened (E).
- Let the program check what the LLM is told to keep quiet. The trace others find named the thing that was changed (C).
- Check at once whatever waits to become true. A sign that was true already waited for a deed nobody could do. The LLM is asked once more, and then the sign counts (C).

## Changing a rule

Values and prices

- Text never sets a value. The LLM proposes operations within limits, because results could not be checked when text and values were mixed (E).
- Whatever helps costs, because a price that can be avoided is none (E). In `realm/` a helper gets a notch even when the deed fails, and a deed without a loss gets one from the program.
- A limit has to be felt. Twenty standing institutions never forced a choice (E). In `realm/` the rulebook limits what counts for a deed. The leaf has no limit, and whether it stays readable over chapters is not known.
- A number at its maximum has nowhere to go, so changes go both ways or there is no number. In two campaigns the whole council reached the highest loyalty (E).
- Repetition wears out and has a consequence, because a strong lever was used four times in a season (E). Notches and the third deed of a kind do this in `realm/`.
- Let the program find a breach, and let the LLM only tell it. What it judged itself it named once and forgot three times (C).
- Say of an agreement what it does not cover. People took peace for the end of a plan, and the power went on (C).
- Name the last step of a price. A player did not learn that paying completed a power's plan or killed somebody wounded, and now no price kills in passing (C).
- Give an agreement to whoever has to keep it. A power attacked those it had a treaty with, because its call never contained the treaty (C).
- Ask of a price whose loss it is. An offer that changed only what belonged to others was counted as paid (C).
- Check together what can come together. A near miss gave a place and took it away again, so the program drops the loss that undoes the gain (C).

Rules that grow

- Rules grow from what players do. A path to magic opened through deeds, although one sufficed (E).
- Circumstances decide what a deed becomes. Peoples in long simulations converged on cheap developments (E).
- Proclaiming changes nothing by itself. Installing a rule about cargo moved no cargo (E).
- A promise needs a representation. A shared-harvest agreement survived only as text (E). In `realm/` the program writes it down as soon as the LLM names the partner.
- A new rule has to change at least one later judgement and leave another alone. The earlier game admitted one only after such a trial (E).
- Rules act forward. Recorded costs stay when a rule changes (E).

Chance, failure and correction

- The random state is stored, so taking a deed back does not change its next number and nobody fishes for luck (E). A roll fixed whether an event is good or bad before the LLM wrote it (E).
- No judge corrects a game on its own, and whatever is taken back is shown and agreed to (the owner, 24 December 2026). A judge that compared tellings with the log had no measured benefit (E).
- A plain failed exploration reveals its target and what lies beside it (the owner, the same day), because failure must not leave players where they were. In `realm/` whoever goes finds out in any case.
- Anything may be tried, because an unsupported idea should not vanish (E). In `game/` an idea without a fitting move is a weaker move.

Scenes and secrets

- Violence brings gains as well as costs ([S7](specification.md#s7-violence-pays-and-costs)). In the first simulated games the ruthless player lost every time (S).
- A returning scene has to differ. The same band stood before the wall three times in one game. Whether several versions suffice is untested (S).
- Name whom a deed hits and let somebody answer for them. A death with relatives led to new scenes, while captives without names stayed furniture (S).
- What is announced comes when it was announced. A secret never came out in one game and two rounds late in another (S).
- Keep a secret out of the call instead of asking the LLM to be silent about it. A small call that knows the secrets and writes no text for people says by their ids whether one is in the way (C).
- Check every part of a view for hidden knowledge, because numbers, reasons, lengths of lists and waiting times tell a secret too. The header counted the sign of a secret deed for the next player (C). What the table counts together changes when everybody was alone.

## Building the page

- A game about creating opens with a question for one's own words. Offered three ready worlds, the owner did not know what to choose, and their role had never been discussed with the owner (O).
- A page about the game does what the game does ([S15](specification.md#s15-a-world-comes-into-being-before-ones-eyes)). Text and finished pictures were rejected, a page on which worlds arise was approved at once (L).
- Show a saved game as picture, name and round. A list of typed sentences is no picture of a world (L).
- The next page goes on with the colours and world of the last. The talk fell back to beige paper (L).
- Nothing the player invents vanishes without a word. One faulty law cost a world all its laws, and only the server's console said so (S).
- An unanswered question stays unanswered, and the player hears so. A view took the first option by itself (E).
- The line is free after each order, and looking at an order does not change it. The next sentence had replaced another order (C).
- Only an order changes the world, because talking and acting look alike in free text (E).
- A message about a failure stands in front of everything else. When the server was away, it lay hidden behind the card that covers the screen for the next player (C).
- What was not yet read outlives the page. An ending was gone after loading it (C).
- An empty turn is confirmed, and a repeated confirmation counts once. A round had closed without its orders (E).
- Escape closes what is open. An overlay the owner could not leave spoiled play (E).
- Explain a rule beside the decision. The owner rejected standing instructions (E).
- Only a real decision looks like one. The owner took a picture of the seasons for a choice (E).
- Each sign has one meaning, and a reader without context sees a view before the owner does. Labels and symbols were misread (E).
- Check size on a very wide screen, because people who share one sit further away and text stayed small. Nothing important depends on hovering (E).
- Show the player's sentences whole. Texts by LLMs were cut in the middle of a word (E).
- What a player has typed survives a failure, and an empty state has its own sentence (E).

Wishes of the owner from the earlier game, not checked point by point against `realm/`

- They liked seeing what the LLM does while they wait, and asked that waiting, running, done and failed be easier to tell apart.
- They wanted events in the centre of the screen, confirmed one after another, a main menu with continue, new game, load, options and quit, and saves with names of their own.
- Sounds are short and belong to an action or an outcome, hovering is silent, and music was rejected ([later judgements](design.md#operator-feedback)).
- Reading aloud starts on request, can be stopped and repeated, and the text stays visible. It is not built.

## Testing

- [Whole chapters](testing.md#whole-chapters-by-agents-without-prior-knowledge) belong to the check of a version. Every page had been looked at, and still orders vanished and a second Enter opened somebody else's secret (C).
- A set-up text is tried by somebody who knows nothing else. An agent with the start prompt alone met a page in the wrong language and did not learn how to stop the game (L).
- A simulation says nothing about enjoyment. Long ones measured a simple replacement policy (E).

An agent that plays finds faults in rules, prompts and pages. Its excitement is no evidence, least of all when it also leads.

- Its record names who played, who led and which rules held, because versions contradict each other ([example](play-evidence.md#pace-before-the-signs)).
- To test whether a page is understood, it knows nothing beforehand. Whoever corrects a finding does not check it.
- LLM agents that voice single people give in to a friendly order too easily ([trial](llm-game-research.md#own-trial-with-one-agent-per-person)).

## Running it safely

- One writer per game, and a complete file or none. On Windows a rename can fail while another program reads the file. `game/` tries again, `realm/` does not.
- A server listens on the own machine only, accepts requests only from its own page, in the expected type and size, and never serves `.env`. Private content never goes into an event all windows receive.
- Free text from people, files or an LLM is data, shown as plain text, checked field by field, and authorises nothing.
- Names from outside are checked before they become part of a path, and inherited object names such as `constructor` are refused as keys.
- A late, duplicate or outdated answer of the LLM is refused. A partly valid one is used as far as it is valid.
- A prompt goes to a program as a file. As an argument it stopped every game on Windows once the rulebook had grown (C).
- As little as possible waits for the LLM, and its failure is visible. `realm/` offers to try again, without a prepared replacement.
- A public website serves an explicit list of files. An earlier one exposed the knowledge folder.
- Work is reconciled with the remote before it grows. Two machines had worked apart for weeks.

## Where the lessons come from

- E, the earlier game, whose code left the repository on 28 December 2026, after a full reading of its [documents](https://github.com/chpollin/realmcraft/tree/319056a/knowledge). No person played its seasonal game or a led campaign to an ending, and its documents called narrative quality and enjoyment unproven.
- S, games and worlds of `game/` and `play/`, made by simulated players or LLMs, and a review on 28 December 2026.
- P, games of `realm/` led by a real LLM ([play-evidence.md](play-evidence.md#the-game-after-the-open-rulebook)).
- W, worlds generated for `realm/` up to 29 December 2026.
- O, a judgement of the owner in December 2026.

### What the languages, the start prompt and the website taught

L, work on `realm/` and the website on 29 December 2026.

### What whole chapters in the browser taught

C, games agents without prior knowledge played in `realm/` on 29 and 30 December 2026 ([who played](play-evidence.md#sources)).

## Only `game/` and `play/`

What [game-rules.md](game-rules.md) does not say already.

- One demand is allowed per group and round, no second custom arises from the same trait, and promises have an addressee and a due round.
- The player's words (`said`) are mandatory and return in `trace` and the ending.
- All deeds of a round are computed from the state at its beginning, so the order at the screen cannot matter. Two deeds that want the same thing need a rule of their own.
- Every situation needs a person with an own interest. The agent drew this from the portal prototypes, untested.
- A game ends after a fixed number of rounds, so that a whole game can be judged. `realm/` gave this up for chapters.
