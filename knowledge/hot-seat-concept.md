---
title: Concept of the browser game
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
related: [project, specification, game-rules, design, architecture]
---
# Concept of the browser game

This document concerns only the first browser version in `play/`, which can be played and is no longer developed. What the owner decided on 28 December 2026 for both browser versions stands in [project.md](project.md#decided-by-the-owner-on-28-december-2026), and what `realm/` does differently in [S10](specification.md#s10-an-open-rulebook-as-a-second-version).

The browser game is a role-playing game for two to four people who share one screen, and one person can play it too. It begins with a world the players invent. The first piece, three rounds for two to three players in the churchyard of the ready world „Die Glocke unter der Erde“, was proposed by the agent, agreed to by the owner before it was clear that players make every world, and built.

The agent also proposed how a round goes, what belongs to whom, how secrets leave traces and how a game ends. The course stands in the [README](../play/README.md#course), the rules in [game-rules.md](game-rules.md#several-players), and the terms of acceptance in the [specification](specification.md#requirements-of-the-browser-game). During play the LLM changes the world only by proposing the meaning of a repeated deed. The rest of HS-9 is not built.

## What players invent and what the game does with it

The table shows how far the owner's wish that players create everything is met in `play/`.

| The players invent | What becomes of it | Limit |
|---|---|---|
| the place and its time | text, scenes and drawings of its own, and the condition of the place | always a small community in which everyone knows everyone, also in an empire |
| what is scarce | a store that is given, taken and used up | something always runs out, even if nobody asked for it, and the rules treat it like food |
| peoples, ethnic groups, cultures | up to four groups with a name and a way of life, which shows in what is told and said | the three are the same thing for the game, a person belongs to one at most, and belonging has no effect in the rules ([OR-12](specification.md#open-requirements)) |
| a law or prohibition | up to three customs in force from the first day, which bind, cost and can break | see below |
| any other rule of the world, a belief, a law of nature | a sentence the LLM receives with every telling | no number follows from it ([OR-13](specification.md#open-requirements)), and nothing checks whether the telling keeps to it |
| persons | six persons with skills, likes and dislikes, a secret and a goal the rules can check | goals from a fixed list, no living well-known persons |
| a rule of the game itself | nothing | not possible ([OR-15](specification.md#open-requirements)) |
| a universe of several worlds | nothing | each world stands alone ([OR-14](specification.md#open-requirements)) |

A law is tied to one of seven occasions, such as somebody having done something, and does not know what exactly was done. What it brings and costs comes from fixed lists. „Wer lügt, verliert seinen Namen“ therefore demands a punishment whenever somebody has done something, does not notice a lie told by a player, and the loss of the name is only told. A deed can also count against a law whose wording it fulfils, and a law can weigh on a scene its wording does not concern, as a [game in an invented circus](play-evidence.md#games-in-invented-worlds) showed.

A law the rules cannot express becomes a belief, and the page says so. What exceeds the numbers above is left out with a message. What the LLM adds, a second law for instance, is not told apart from what the players said, and they can change it.

These limits follow from the agent's principle that a program computes every consequence, so that a game stays fair and traceable. The owner has asked that the story be traceable and has not decided that this outweighs the wish that all rules come from the players.

## Open

The questions to the owner, among them whether deeds are spoken and tellings read aloud, stand in the [specification](specification.md#not-decided-by-the-owner), because they concern `realm/` as well. For `play/` it is also open whether players give laws during play. They do so before the first round only, and every invented law leaves less room for those that grow. Players may kill each other's people here, and a first attempt only wounds.

What a game with several people has to show, in either browser version.

- How two to four people invent one world at a single input line.
- What still surprises the person who invented the world. In `play/` these are the secrets of its people and its scenes.
- Whether waiting is bearable while one player is alone at the screen. Alternatives not weighed so far are private turns only for the person a scene concerns, and secret knowledge without secret deeds.
- What holds a player whose goal is lost.
