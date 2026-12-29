---
title: Index
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
version: "0.6"
language: en
created: 2026-12-28
updated: 2026-12-29
template:
  name: Index template
  version: 0.6
  url: https://dhcraft.org/Promptotyping/templates/index.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [project, hot-seat-concept, specification, game-rules, play-evidence, llm-game-research, lessons, historical-setting, design, architecture, testing, journal]
---
# Index

RealmCraft is a game led by an LLM, in which the players invent a world, and what they do in it repeatedly becomes custom and binds them too. This folder holds what is known about it. Code, worlds and tests decide wherever a document disagrees with them.

The documents speak of four versions.

- The game after the open rulebook is a role-playing game on a map for one to four people at one computer in a world of any size. It is the version that is developed further. It lies in `realm/` and starts with `npm run realm`. Its [rulebook](../realm/rules.md) is the source for its rules, its [README](../realm/README.md) for course and commands.
- The game in conversation, also called the new game, lies in `game/` and can be played now by one person.
- The first browser version, in older sentences also called the browser game, is for one to four people at one computer who shape a small community. It lies in `play/`, uses the rules in `game/` and starts with `npm run play`. Its [README](../play/README.md) defines course, commands and views.
- The earlier game is the portal and strategy game that was developed until December 2026. Its code and documents end at commit [`319056a`](https://github.com/chpollin/realmcraft/tree/319056a/knowledge).

| Document | Read it when |
|---|---|
| [project.md](project.md) | the aim, the confirmed principles or the scope matter |
| [hot-seat-concept.md](hot-seat-concept.md) | the owner's decisions of 28 December 2026 matter, or it matters what the first browser version makes of an invention |
| [specification.md](specification.md) | something is to be built, for any version, or a decision is to be understood |
| rulebook, [in German](../realm/rules.md) and [in English](../realm/languages/en.md) | anything about the rules of the version developed further is asked |
| [game-rules.md](game-rules.md) | rules, customs, people or worlds of `game/` and `play/` are to be changed or written |
| [play-evidence.md](play-evidence.md) | a mechanic is weighed against what happened in actual games, by people and by LLMs |
| [llm-game-research.md](llm-game-research.md) | a decision about the role of the LLM or about MCP is to be justified |
| [lessons.md](lessons.md) | a rule, a prompt or a safeguard is designed, so that known mistakes stay known |
| [historical-setting.md](historical-setting.md) | the world „Die Glocke unter der Erde“ is changed, or another historical world is written |
| [design.md](design.md) | anything the player sees or hears is planned, the website included |
| [architecture.md](architecture.md) | code is changed or a harness is connected |
| [testing.md](testing.md) | a change is to be checked |
| [journal.md](journal.md) | work is resumed. The section Open comes first |
| [map as the page of the game](../snapshots/concept-map-2026-12-28/README.md) | it matters how the map of `realm/` was planned. A draft one can click through |
| [first playtests](../snapshots/new-game-playtests-2026-12-28.md) | a game in „Die Mitschrift“ or „Die zweite Luft“ is to be read. Reveals situations |
| games of „Die Glocke unter der Erde“, [decent](../snapshots/playtest-glocke-decent-2026-12-28.md), [ruthless](../snapshots/playtest-glocke-ruthless-2026-12-28.md), [pragmatic](../snapshots/playtest-glocke-pragmatist-2026-12-28.md) | a whole game with violence is to be read, in German. Reveals situations and secrets |
| [game in an invented world](../snapshots/playtest-own-world-2026-12-28.md) | it matters what becomes of a player's sentence about a world, up to the ending. In German, reveals secrets |
| [game in an invented circus](../snapshots/playtest-own-world-circus-2026-12-28.md) | invented laws matter, where they work and where the game judges them past their wording. In German |
| [playtests of the earlier game](../snapshots/playtests-earlier-game.md) | the owner's judgements before December 2026 are needed in detail |

The instructions for the game master are part of the game and lie in [game/guide.md](../game/guide.md).

## Glossary

The code and the prompts name things in German, so the terms are given with their German form. The English page says truth for thing and sheet for leaf.

**Belief (Glaube).** A sentence that is true in an invented world and that the LLM has to keep to when it tells. The rules compute nothing from it. In the files it is called `lore`.

**Bond (Verhältnis).** How close a person feels to the player. The player hears it in words, never as a number.

**Campaign with a game master (Spielleiterpartie).** A game played from May to July 2026 with an LLM as game master and without a program for the rules.

**Creed (Satz vom Anfang).** The sentence in which the player says what community they want. The ending sets it beside what became custom.

**Custom (Brauch).** A rule of the community, mostly grown from repeated deeds. It demands something on certain occasions, helps, costs and binds the player.

**Deed (Tat).** What the player does in one round, translated into at most four moves.

**Game master (Spielleitung, in `game/` Spielleiter).** The LLM that leads the game, whichever it is. It translates or weighs deeds, narrates and voices the people. It computes nothing.

**Keeper (Hüter).** A person who defends a rooted custom, also against the player.

**Living world.** The drawn world on the website and on the first page of `realm/`. It is computed in the browser from a sentence, without an LLM, and lives through a hundred years. It is a sketch and not a world one can play.

**Law of the world (Gesetz).** A custom that is in force from the first day because the players invented it with the world. The browser page calls every custom a law.

**Move (Zug).** The smallest action the rules know, such as giving, sending or concealing.

**People (Volk).** A group of an invented world with its own way of life. The word also stands for the persons of a community where no group is meant.

**Reading (Deutung).** What a person makes of a deed done for the second time. One reading later becomes the custom.

**Situation (Lage).** What is open in a round and waits for an answer.

**Trait (Haltung).** What a deed shows about the player, for example giving without return. The rules derive it from the moves.

**Trial (Prüfung).** The last situation, built from the strongest customs of the community.

### Terms of the open rulebook

**Aim (Ziel).** What the player wants, in their own words. Five signs say when it is reached, and then the chapter is won.

**Chapter (Kapitel).** The rounds until an aim is reached or a foreign power completes its plan. Years can pass before the next.

**Crack (Riss).** A lasting harm to something on the leaf. The second one is its end.

**Foreign power (fremde Macht).** Somebody or something with a plan of six steps that goes on without the players.

**Leaf (Blatt).** Everything that holds in the world and is known to the players.

**Notch (Kerbe).** What helping costs. Two make the price of a thing due.

**Order (Befehl).** What one of the players' own people is told to do, where and in the player's words. There are up to three in a round.

**Rumour (Gerücht).** A place the players have only heard of. It can be false, and whoever goes there finds out.

**Sign (Zeichen).** A sentence by which one knows that part of the aim is reached. An aim has five, in any order.

**Store (Vorrat).** The one scarce thing that is counted. Staking it makes an order easier.

**Thing (Setzung).** A person, people, place, law, power, stock or piece of knowledge with one sentence, a strength and a price. Only what stands on the leaf helps. Something still unknown can hinder and is then announced without its name.

### Terms of the browser game

They come from the [concept](hot-seat-concept.md) and are proposals except for the hot seat.

**Hot seat.** Several people play at one computer and take turns at its screen.

**Key (Schlüssel).** Whoever holds it speaks for the community. It can change hands.

**Open deed (offene Tat).** What the holder of the key says aloud that the community does.

**Secret deed (heimliche Tat).** What a player does alone at the screen, unseen by the others.

**Trace (Spur).** What a secret deed leaves behind. It fits more than one person. The command `trace` of the new game is something else and shows the deeds behind a custom.
