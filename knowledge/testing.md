---
title: Testing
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
  name: Testing template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/testing.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [specification, architecture, game-rules]
---
# Testing

What is checked, how, and what remains unproven. The next two sections were written for `game/` and `play/`, and [one of its own](#the-open-rulebook) follows for `realm/`.

| Check | Command | What it shows |
|---|---|---|
| Rules and commands | `npm run test:game` | requirements FR-3 to FR-13 except the trial made of own customs (FR-8), and HS-2 to HS-8 and HS-10 as far as the rules answer them, on constructed and on random games, both entrances, and a ready world with added laws, peoples and beliefs played to its end |
| Open rulebook | `npm run test:realm` | each number of the die leads where the rulebook says, prices, notches, cracks, rules that arise, death and a next chapter, a whole game over HTTP with fixed answers, what stays secret among several players, a style of its own for each world, and that page and prompts receive the rulebook |
| First browser version | `npm run test:play` | whole games for one and three players over HTTP with fixed answers in place of the LLM, what each call of the LLM receives, restarts, tokens, limits of the server and the wording of the rows. `worlds.test.js` makes and changes a world with fixed answers and founds a game in it |
| Syntax | `npm run check` | Node can read every module that Git knows, so a new file counts once it is added |
| Hooks and version | `npm run test:unit` | agents cannot write into the owner's older campaigns, and every place that names the version names the same one |
| Drawings, signs, sounds, harness and website | `npm run test:shared` | no text of the LLM reaches a shader, something can be drawn of almost everything, a loss is red in every style, every kind of thing has a sign, and the words of a scene decide what is heard |
| Balance | `node tools/game-balance.mjs` | how simulated ways of playing fare, which customs arise, how often a custom stands in the way of a wish |
| Play | a game led by an LLM with the guide alone | whether guide and tools suffice and how it reads |

## What the tests guarantee

- What `weigh` announces is what `act` does, for every tested deed without a named uncertainty.
- `look` and `weigh` never contain a hidden fact or a secret that was not told.
- Doing nothing failed for every tested seed, and different attitudes yield different customs.
- Every built-in reading has a benefit and a burden within the budget and can become a custom in a situation of the deck.
- A secret comes out in the round announced or in the ending, a secret killing included.
- An open killing is announced, founds a custom at once and is avenged. Confessions under torture can be lies without any view telling so. The player can die, and a rule by fear can hold.
- In random games in two worlds nobody dies in a round without a warning before it. The test recognises a warning by its wording.
- Captives rise, can be fed, freed and questioned. An omen precedes an attack on a life. Raids on the stores come without one.
- With several players no view for all and no view of another player shows what one player alone knows. Finishing without a secret deed looks like finishing with one, and the order of finishing changes nothing.
- Every trace of a secret deed fits at least two people, the one who did it among them.
- Three rounds suffice for a custom and for a secret that comes out.

## What they do not show

- Whether the game is exciting for a person. Only play by people can show this.
- Whether several people can play together. Games with several players were played by scripts, and two by an agent that spoke for all players.
- How the page looks and whether the LLM translates well. The trial games of 28 December 2026 were read and looked at by an agent, and no test repeats this.
- Whether deeds with a named uncertainty have the consequences announced. The comparison of `weigh` and `act` leaves them out.
- Whether every sentence becomes a good world, and whether an invented law leads to a hard decision. The invented worlds were read by an agent, and no test judges them.
- Whether invented worlds are balanced. `tools/game-balance.mjs` plays only the ready ones. Single simulated games are noted in the [journal](journal.md#open).
- Whether ten rounds with much sabotage leave a community a chance. In a small number of simulated games most of them broke.
- Whether the balance holds for people. The simulated players compare every plausible deed, which no person does, and they do not look ahead.
- How other LLMs than the one tried lead the game.
- Whether deeds outside the known moves have fitting effects.
- Whether two LLMs, or two runs, turn the same sentence of a player into the same moves. The sentences in the [playtests](../snapshots/new-game-playtests-2026-12-28.md) are material for this check (FR-13 in the [specification](specification.md#requirements)).

## The open rulebook

`tests/realm/realm.test.js` plays with fixed answers in place of the LLM. It shows that what was announced happens and nothing else but what the rulebook states, that each number of the die leads where the rulebook says, that something unknown never helps and is never named, that what a power has decided is held against what it can reach and lapses when whoever was to do it is gone, that a rumour is settled by going there, that a power which changes sides stops and takes with it what it held, that an offer the rules know no cost for leaves the price open, that the words of an order go before what was pointed at, that an order says before the roll which sign of the aim it brings, that signs are counted, lost, changed before the first order and replaced when they become impossible, that what is hidden about an aim is fixed before the first round and not shown, that every power acts in every round and nobody is hit twice by them, that players can wound and not kill each other and whoever is attacked answers first, in secret without hearing who it is, that a chapter is won in its third round at the earliest, that a telling in paragraphs is kept, that a game with earlier rules is copied and its file left as it was, that no player reads what another did in secret or, in the reasons of an open order, what only one of them knows, that a loss does not undo the gain it comes with, that a price kills no wounded player in passing, and that a page which has fallen behind decides nothing. What was changed in secret on something everybody knows looks as before until somebody needs it. A wound is visible at once. Trial games with an LLM stand in [play-evidence.md](play-evidence.md#the-game-after-the-open-rulebook).

`tests/realm/languages.test.js` shows that the English book has every sentence of the program and no other, that both rulebooks have the same chapters and the same numbers as far as they are written as digits, that a world keeps its language, and that a book the LLM leaves incomplete is filled in English. On 29 December 2026 a world was invented and a round played with real Claude in English and in French, and the game was translated into French and Turkish. Before the language stood in the prompts themselves, Claude told an English world in German, which no test with fixed answers could show.

`tests/shared/harness.test.js` shows how Codex and a program named by a command are called and read. `tests/shared/site.test.js` shows that every file named in the HTML of the website exists, not what its scripts import, and that a sentence always gives the same world. A round with real Codex was played on 29 December 2026. A local LLM was not tried.

It does not show

- how the page looks and works, the living world on it included. Only the delivery of its files, the colours, the signs and the choice of sounds are tested. It is looked at in a browser wide, narrow, empty and full,
- that a decided grasp or attack of a power is carried out as such in every case,
- whether the LLM weighs the same deed alike twice, and whether its difficulty and stakes are fair,
- whether hidden knowledge slips into an answer or a telling, since only the prompts forbid it,
- whether two peoples take the same deed differently and whether an invented rule that favours one player is refused (OR-12, OR-13),
- how a table of several people plays, since agents have spoken for all players,
- whether distances, the store and the pace of the powers are balanced on the map,
- whether what is told agrees with the map, since only the prompts ask for it.

Whether Claude weighs alike and whether hidden knowledge slips out can be measured with a fixed set of deeds and worlds that is weighed several times by real Claude. This check does not exist yet (proposal of the agent).

When a person plays in `realm/`, these questions come before the general ones below.

1. Did they find a judgement unfair, object, and was the answer right?
2. Was a price ever hard to pay?
3. Did they want to break a rule that had come of their own deeds?
4. Did they know at each moment what they wanted to do next, and could they see where the foreign powers stood?
5. At which point did they stop reading?
6. Did they give orders from the map, or did they only write?
7. Did they go and look at a rumour, and was it worth it?
8. Did the powers feel like opponents, too weak or too strong?

## Whole chapters by agents without prior knowledge

A version of `realm/` is called reviewed when agents who know nothing of the game have played it in the browser and report no essential finding any more. The owner decided on 29 December 2026 that agents check the versions, because the game is made for no client. A finding is essential if it blocks the game, loses something, says something false, shows a secret to another player or leaves a newcomer not knowing what to do.

Each agent gets the address of a server with an empty folder of games, a browser it moves with mouse and keyboard, and pictures of what it sees. It may not read the repository, the saved games or the reports of others. It invents its own world, plays a chapter to its end and goes on into the next one. Between them the agents cover one player and several, German and English, real Claude and fixed answers, a reloaded page and a server started anew in the middle of a round, a narrow window, a second window, and careless hands, meaning double clicks, Escape and Enter pressed twice. Whoever corrects a finding does not check it. New agents repeat the way.

Such a check shows whether the game can be understood and played to an end. It does not show whether it is exciting, whether people wait gladly for an answer, and how they treat each other at one table.

## Play by a person

A game by somebody who does not know RealmCraft is the test that counts for whether it is exciting. Nothing is explained beforehand. The following questions are answered from the game file and from what the player says, in their words, and the result becomes an entry in the [journal](journal.md).

The questions were written for the game in conversation. They hold for the browser game too, where the page takes the place of the game master.

1. At which moment did they do something nobody had planned for, and did the world answer it fittingly?
2. Can they name the deeds behind a custom before `trace` is called?
3. Was there a decision in which two things built up earlier opposed each other?
4. Where did they wait, ask what to do or lose interest?
5. Do they want another round or another game?
6. Which of the things they said about the world did they meet again in play, and which did they miss?
7. Was there a rule they wanted that became only a belief, and did it matter to them?
8. What did they take for the LLM's invention, and did it disturb them?

## An example to test new mechanics with

The owner named a path for the earlier game that still suits an open one. A people of mountain nomads settles, then trades and fortifies itself, and then has to choose between gunpowder, arcane fire and dark magic. No way may be cheaper than the others.
