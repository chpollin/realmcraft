---
title: Project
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
  name: Project template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/project.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [hot-seat-concept, specification, game-rules, journal]
---
# Project

RealmCraft is a game in which people invent a world, shape a community in it through what they do and then have to live with what it has become. Since 28 December 2026 one to four people can play it at one computer in the browser, in a [version after an open rulebook](../realm/README.md) that is developed further and in a first version. One person can also play it in conversation with an LLM that runs in their own AI harness. The owner decided on that day that it becomes this role-playing game, and later the same day that it has to be much more open, inside an explicit rulebook. The [concept](hot-seat-concept.md) keeps apart what is confirmed and what the agent proposed.

## Aim

The owner wants a game that is exciting to play and that only works because an LLM leads it. Players speak and act in their own words, as at a table with a good game master. In the agent's design a program computes the outcome, so that what happens stays comprehensible. In the open rulebook the LLM judges how hard a deed is and what counts, and the player sees this judgement and can object before the roll.

The heart of the game is the principle the owner confirmed in December 2026. You become what you do. Development arises from the player's behaviour, and there is no research menu. The owner compared it with Baldur's Gate 3, where talking to characters shapes the story, and asked that the developments stay traceable and make the game exciting. In October the owner had asked for a finished game that is enjoyable and worth returning to.

The conversation of December 2026 is paraphrased in this folder and not kept in the repository. In campaigns played with an LLM as game master from May to July 2026 some public deeds had already grown into rules with a price ([play-evidence.md](play-evidence.md#some-rules-grew-from-deeds)).

## Principles

Some principles were confirmed for one version or page only and are marked so. The others hold for all versions, as the agent reads the confirmed direction.

| Principle | What it means in play | Decided by |
|---|---|---|
| The players invent the world | Universes, worlds, peoples, ethnic groups, cultures and rules come from the players, and AI agents build them ([S9](specification.md#s9-worlds-come-from-the-players)). What this meets today stands in the [concept](hot-seat-concept.md#what-players-invent-and-what-the-game-does-with-it). | owner, 28 December |
| You become what you do | Repeated deeds turn into customs. The circumstances of a deed decide which custom arises. | owner |
| Free action in one's own words | The game master translates what the player says. Whether it may offer ways in conversation is open. | owner, who rejected a click game in November |
| Consequences visible before the decision | What is foreseeable is told before a deed counts, and what the player cannot know is named as unknown. | owner, who praised it in October |
| Not tame | Violence is possible and has consequences, and historical settings are realistic. | owner, 28 December |
| Surviving together with secrets from each other | The players need the same community to last, and each knows something the others do not. | proposed by the agent, agreed to by the owner on 28 December, for the browser game |
| The world changes while people play | The LLM adds to the world what follows from the events. In `realm/` new people, places and rules arise this way. In `play/` it can propose the meaning of a deed only. The limits are a proposal. | owner, 28 December, for the browser game |
| The game belongs to no LLM and no language | Whoever has an AI harness plays with the LLM behind it and in their own language, and can adapt the game ([S13](specification.md#s13-the-game-speaks-the-language-of-its-players), [S14](specification.md#s14-any-frontier-llm-in-an-ai-harness-can-lead-the-game)). Built for `realm/` and tried with two harnesses and a few languages. | owner, 29 December |
| A world is seen coming into being | The pages show worlds that form and change, because this is what the game is about ([S15](specification.md#s15-a-world-comes-into-being-before-ones-eyes)). Holds for the website, the first page of `realm/` and the talk about a world so far. | owner, 29 December, for the website |
| Everything has a price | What helps costs something, and a rule binds the player too. | agent, from the earlier game |
| The LLM proposes, the rules decide | The LLM narrates, voices people and proposes. In `game/` and `play/` every value comes from the rules, which limits what players can invent. In `realm/` the LLM also proposes difficulty, help and stakes within limits, and the program counts, rolls and keeps. The owner has not weighed fairness by computation against free invention. | agent, from the earlier game |
| Others have their own will and knowledge | People like and despise certain conduct, refuse, conceal, leave and defend customs against the player. | agent |
| The world remembers | Every custom or rule that has grown can be traced to the deeds behind it, in the player's own words. | agent, following the owner's wish that the story stay traceable |

## Given up

The rebuild dropped the hexagonal map and its seasons, main and minor actions, research paths, destinies with milestones, rival peoples simulated in full, and the split between portal play and seasonal play. All of these belong to a strategy game on a map and have no place in a game whose development comes from deeds. A map returned with `realm/` on 29 December 2026 after the owner's wish, with other rules than the hexagonal one ([S11](specification.md#s11-the-game-is-played-on-a-map)).

The browser itself was never given up. The browser game is played there, and the owner's rejection of a click game in November concerns how a player acts, which the agent reads as still valid in a browser.

The dice in the player's hand were dropped without asking the owner and came back with the open rulebook. Since it is played on a map the program rolls there too, because up to three orders follow one another, and the page shows each number (RB-4 in the [specification](specification.md#requirements-of-the-open-rulebook)). English as the default language was dropped too. Since 29 December 2026 the version on the map follows the language of whoever plays ([S13](specification.md#s13-the-game-speaks-the-language-of-its-players)), and the website is in English.

The earlier strategy game left the repository on 28 December 2026 after the owner's consent. Its last state with all documents is commit [`319056a`](https://github.com/chpollin/realmcraft/tree/319056a/knowledge). What was worth keeping stands in [lessons.md](lessons.md), [play-evidence.md](play-evidence.md) and the [playtests](../snapshots/playtests-earlier-game.md). The portal gallery followed on the same day, and the website shows the current game instead. No decision on publishing the fictional franchise studies among the early portals is recorded, and they remain in the history.

## Audience and licence

Both browser versions are made for one to four people who share one computer. The game in conversation has one player. The owner decided on 29 December 2026 that the game is for all languages and that everyone can adapt it. The version on the map therefore speaks any language ([S13](specification.md#s13-the-game-speaks-the-language-of-its-players)), the game in conversation any the LLM speaks, and the first browser version only German. That all players are adults at a desktop is an assumption of the agent. Code is under the MIT licence, text and worlds under CC BY 4.0.
