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

The browser game is a role-playing game for two to four people who share one screen, and one person can play it too. It begins with a world the players invent.

This document keeps what the owner decided, which holds for both browser versions, and what the agent proposed for the first one in `play/`, which [play/README.md](../play/README.md) describes. The version developed further has its own [rulebook](../realm/rules.md), and the [decision on it](specification.md#s10-an-open-rulebook-as-a-second-version) says what it changes.

## Decided by the owner on 28 December 2026

- It becomes a proper role-playing game in the browser, clearly more professional than what exists, and playable as a hot seat on one computer. What was set aside for it and why a map is open again stands in [S8](specification.md#s8-a-role-playing-game-for-several-people-at-one-computer).
- The LLM changes the world dynamically while people play.
- The players must survive together and have secrets from each other.
- The first piece to build is three rounds for two to three players in the churchyard of the ready world „Die Glocke unter der Erde“. This piece is built.
- The players create every universe, world, people, ethnic group, culture and rule, the rules of the game included, and AI agents build them inside the harness ([S9](specification.md#s9-worlds-come-from-the-players)).

Asked whether a role-playing game is enough in which one decides about war and peace, the owner answered later that day that it has to be much more open, inside a rulebook given explicitly, for building stories and realms. The first word of the answer was mistyped, and the agent reads it as a no. The agent proposed a [rulebook](../realm/rules.md) as a second playable version beside the first. The owner agreed on the condition that it is excellent. It is built in `realm/`, and the owner has played it only as a trial ([S10](specification.md#s10-an-open-rulebook-as-a-second-version)).

The tone confirmed earlier the same day still holds. The game is not tame, it has a certain brutality and it is historically realistic.

The points are the agent's wording. The first two and the last follow sentences of the owner. The other two were proposed by the agent, and the owner agreed to them in the conversation as a whole.

## What players invent and what the game does with it

This section describes the first browser version. In the open rulebook everything invented becomes a thing with a sentence, a strength and a price, in any number and size, also a people, a law of nature or an empire. A rule is computed as a hindrance of 2 for whoever acts against it, and Claude judges by its wording when this is the case.

The course is the agent's proposal. The players say something about a world, Claude builds it while they watch, asks one question about it, and more words change it until they accept it. The table shows how far the owner's wish is met today.

| The players invent | What becomes of it | Limit |
|---|---|---|
| the place and its time | text, scenes and drawings of its own, and the condition of the place | it always becomes a small community in which everyone knows everyone, also in an empire |
| what is scarce | a store that is given, taken and used up | something always runs out, even if nobody asked for it. The rules treat it like food |
| peoples, ethnic groups, cultures | up to four groups with a name and a way of life, which shows in what is told and said | the three are one and the same thing for the game, a person belongs to one of them at most, and belonging has no effect in the rules ([OR-12](specification.md#open-requirements)) |
| a law or prohibition | up to three customs in force from the first day, which bind, cost and can break | it knows only the kind of occasion ([S9](specification.md#s9-worlds-come-from-the-players)). What it brings and costs comes from fixed lists |
| any other rule of the world, a belief, a law of nature | a sentence the LLM receives with every telling | no number follows from it ([OR-13](specification.md#open-requirements)), and nothing checks whether the telling keeps to it |
| persons | six persons with skills, likes and dislikes, a secret and a goal the rules can check | goals from a fixed list, no living well-known persons |
| a rule of the game itself, such as another course of a round or another way to win | nothing | not possible ([OR-15](specification.md#open-requirements)) |
| a universe of several worlds | nothing | each world stands alone ([OR-14](specification.md#open-requirements)) |

A law the rules cannot express becomes a belief, and the page says so. What exceeds the numbers above is left out with a message. What Claude adds, a second law for instance, is not told apart from what the players said, and they can change it.

The limits follow from the agent's principle that a program computes every consequence, so that a game stays fair and traceable. The owner has asked that the story be traceable and has not decided that this outweighs the wish that all rules come from the players.

## Course and rules

The agent proposed how a round goes, what belongs to whom, how secrets leave traces and how a game ends. This is built. The course stands in the [README of the browser game](../play/README.md#course), the rules in [game-rules.md](game-rules.md#several-players), and what was agreed for acceptance in the [specification](specification.md#requirements-of-the-browser-game).

The LLM changes the world so far by proposing the meaning of a repeated deed. New places, people and scenes during play, and an answer to something a player claims about the world, are planned as HS-9 and not built.

## Open

The questions were asked about the first browser version. The open rulebook proposes an answer to several of them. Claude judges invented rules by their wording, and the program counts. Each player may invent one thing in each round, a law included. Peoples help and hinder. One thing is always scarce and counted, as before. A life can end at once if this was named before the roll, except that players can only wound each other. The players have a common aim and one secret aim each. The rulebook itself cannot be changed by players.

What the owner decides, best after a first game.

- How far the owner's wish that players create all rules of the game reaches. It may mean the rules of an invented world or also the course of a round and the ways to win (OR-13, OR-15).
- Whether a program must compute every consequence, or the LLM may judge an invented rule by its wording where the program cannot.
- Whether players give laws during play. At present they do so before the first round, and afterwards laws arise from deeds alone. Every invented law leaves less room for those that grow.
- Whether peoples get an effect (OR-12), and whether universes are worlds that belong together (OR-14).
- Whether several AI agents are to build a world together, as the owner's sentence can be read.
- Whether every world has to be short of something and as harsh as the owner wanted the game in general.
- Whether Claude's own additions to a world are marked.
- Whether players may harm or kill each other's people. The rules allow it, and a first attempt only wounds.
- Whether players can also speak a deed, and whether a voice reads the telling aloud.

What a game with several people has to show.

- How two to four people invent one world at a single input line.
- What still surprises the person who invented the world. At present these are the secrets of its people and its scenes.
- Whether waiting is bearable while one player is alone at the screen. Alternatives not weighed so far are private turns only for the person a scene concerns, and secret knowledge without secret deeds.
- What holds a player whose goal is lost.
