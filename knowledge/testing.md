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
updated: 2026-12-30
template:
  name: Testing template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/testing.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [specification, architecture, game-rules]
---
# Testing

Tests with fixed answers in place of the LLM hold the rules, agents who know nothing play the version to its end, and a person has yet to say whether it is exciting.

- `npm test` runs everything below except the balance.
- `npm run test:realm` checks rules, course, secrets and languages of `realm/`, and `npm run test:shared` drawings, signs, sounds, harness and website.
- `npm run check` reads every module that Git knows, so a new file counts once it is added.
- `npm run test:unit` checks that the hooks close the owner's older campaigns to agents and that every place naming the version names the same one.
- `npm run test:game`, `npm run test:play` and `node tools/game-balance.mjs` belong to [the earlier versions](#only-game-and-play).

## What the tests of `realm/` and `shared/` show

- Roll. What was announced happens, and besides it only what the rulebook states. A loss does not undo the gain it comes with.
- Order. Its words go before what was pointed at, and it says before the roll which sign it brings. The unknown never helps and is never named in the rows of a judgement. A rumour is settled by going there.
- Prices and rules. The second notch makes a price due, another of the same weight counts, and none kills a wounded player in passing. The third deed of a kind becomes a rule, at most one in a round.
- Powers. Each acts in every round, only within its reach, and nobody is hit twice. Whether a plan rests and whom a power spares is said before the roll and kept, or the word is broken aloud.
- Damage. An unreadable file is named and shuts out no other game, and numbers far beyond the map stop nothing.
- Signs. They are counted, lost, changed before the first order and replaced when impossible. A chapter is won in its third round at the earliest.
- Several players. Nobody reads what another did in secret, `tests/realm/secrets.test.js` looks for it in what the LLM receives and in what the page gets, and counts that changed in secret show when everybody was alone. Players can wound and not kill, and whoever is attacked answers first, in secret without hearing who it is.
- Course. A whole game runs over HTTP, a near miss survives a reload, a page that is behind decides nothing, and games with earlier rules are copied while their file stays as it was.
- Languages. The English book has every sentence of the program and no other. Both rulebooks have the same chapters and numbers written as digits. A world keeps its language.
- Worlds. Root, voice, sound and what is always heard are read and checked, and the number of people, powers and laws and the manner of telling are drawn by lot.
- Style and drawing. Each world has a readable style of its own, no text of the LLM reaches a shader, a loss is red in every style, and every kind of thing has a sign.
- Harness and website. Codex and a program named by a command are called and read correctly, and no prompt is ever an argument of a program, whatever its length. Every file named in the HTML of the website exists, though what its scripts import is not checked.

## What no test shows

- How the page looks, works and sounds, the living world included. It is looked at in a desktop browser wide, narrow, empty and full.
- What a real LLM does with a prompt, and whether its program starts at all. Claude told an English world in German while every test passed, so a changed prompt is tried with a real LLM.
- Whether the LLM weighs the same deed alike twice, whether its difficulty and stakes are fair, and whether hidden knowledge slips into an answer or a telling. A fixed set of deeds and worlds, weighed several times, could measure this and does not exist (proposal of the agent).
- Whether what is told agrees with the map, and whether distances, store and pace of the powers are balanced.
- Whether two peoples take the same deed differently, and whether an invented rule that favours one player is refused (OR-12 and OR-13 in the [specification](specification.md#open-requirements)).
- Whether every sentence becomes a good world and really grows from its root, and whether an invented law leads to a hard decision.

Tried with a real LLM on 29 December 2026 were a world and a round with Claude in English and in French and with Codex, and translations into French and Turkish. A local LLM was not tried. [Results](play-evidence.md#the-game-after-the-open-rulebook).

## Whole chapters by agents without prior knowledge

A version of `realm/` is called reviewed when agents who know nothing of the game have played it in the browser and report no essential finding any more. The owner decided on 29 December 2026 that agents check the versions, because the game is made for no client. A finding is essential if it blocks the game, loses something, says something false, shows a secret to another player or leaves a newcomer not knowing what to do.

1. Each agent gets the address of a server with an empty folder of games and a browser it moves with mouse and keyboard. It may not read the repository, the saved games or the reports of others.
2. It invents a world, plays a chapter to its end and goes on into the next.
3. Between them the agents cover one player and several, German and English, real Claude and fixed answers, a reloaded page, a server started anew in the middle of a round, a narrow and a second window, and careless hands, meaning double clicks, Escape and Enter pressed twice.
4. A change to the map is tried in the browser with a walk into a rumour, a near miss and a death, because the tests do not draw the map.
5. Whoever corrects a finding does not check it. New agents repeat the way.

The rounds that have been played are listed with [their sources](play-evidence.md#sources) ([results](play-evidence.md#games-with-signs)).

## Play by a person

Only a game by somebody who does not know RealmCraft shows whether it is exciting, how people wait and how they treat each other at one table. Nothing is explained beforehand. The answers come from the game file and from what the player says, and become an entry in the [journal](journal.md).

1. Did they find a judgement unfair, object, and was the answer right?
2. Was a price ever hard to pay, and did they want to break a rule whose founding deeds they could name?
3. Did they know at each moment what they wanted next, and could they see where the foreign powers stood?
4. Where did they stop reading, wait, ask what to do or lose interest?
5. Did they give orders from the map or only write, and was a rumour worth going to?
6. Were the powers opponents, too weak or too strong?
7. When did they do something nobody had planned for, and did the world answer fittingly?
8. Did two things built up earlier ever oppose each other in one decision?
9. Which of the things they said about the world did they meet again, and which did they miss?
10. What did they take for the LLM's invention, and did it disturb them?
11. Do they want another round or another game?

## An example to test new mechanics with

The owner named a path for the earlier game. A people of mountain nomads settles, then trades and fortifies itself, and then has to choose between gunpowder, arcane fire and dark magic. No way may be cheaper than the others.

## Only `game/` and `play/`

- `npm run test:game` shows FR-3 to FR-13 except the trial made of own customs (FR-8), and HS-2 to HS-8 and HS-10 as far as the rules answer them, on constructed and random games, through both entrances.
- `npm run test:play` plays whole games over HTTP with fixed answers and checks what each call of the LLM receives, restarts and limits of the server. `node tools/game-balance.mjs` shows how simulated ways of playing fare in the ready worlds.

The tests guarantee

- What `weigh` announces is what `act` does, for every tested deed without a named uncertainty. No view shows a hidden fact, an untold secret or, to others, what one player knows alone.
- Doing nothing failed for every tested seed, and different attitudes yield different customs.
- A secret comes out in the round announced or in the ending. An open killing is announced, founds a custom at once and is avenged.
- In random games in two worlds nobody dies without a warning, recognised by its wording. The order in which players finish changes nothing, and every trace fits at least two people.

They leave open

- Whether deeds with a named uncertainty or outside the known moves have fitting effects.
- Whether two LLMs or two runs turn the same sentence into the same moves (FR-13, with sentences for it in the [playtests](../snapshots/new-game-playtests-2026-12-28.md)).
- Whether the balance holds for people or in invented worlds. Simulated players do not look ahead, and most of their communities broke ([journal](journal.md#open)).

A person who plays one of these versions is also asked whether a rule they wanted became only a belief.
