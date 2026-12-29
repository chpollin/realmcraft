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

RealmCraft is a game in which people invent a world, change it through what they do and then have to live with what it has become. One to four people play it at one computer in the browser, led by an LLM that runs in their own AI harness. The version developed further is [`realm/`](../realm/README.md), a role-playing game on a map after an open rulebook.

## Aim

The owner wants a game that is exciting to play and that only works because an LLM leads it. Players speak and act in their own words, as at a table with a good game master. The LLM judges how hard a deed is and what counts, the player sees this judgement and can object before the roll, and a program computes the outcome, so that what happens stays comprehensible.

The heart of the game is the principle the owner confirmed in December 2026. You become what you do. Development arises from the player's behaviour, and there is no research menu. The owner compared it with Baldur's Gate 3, where talking to characters shapes the story, and asked that the developments stay traceable and make the game exciting. In October the owner had asked for a finished game that is enjoyable and worth returning to. In the campaigns of May to July 2026 some public deeds had already grown into rules with a price ([play-evidence.md](play-evidence.md#some-rules-grew-from-deeds)).

## Decided by the owner on 28 December 2026

The points are the agent's wording, since the conversation is paraphrased here and not kept in the repository. They hold for both browser versions.

- It becomes a proper role-playing game in the browser, clearly more professional than what exists, and playable as a hot seat on one computer ([S8](specification.md#s8-a-role-playing-game-for-several-people-at-one-computer)).
- The LLM changes the world dynamically while people play.
- The players must survive together and have secrets from each other. Proposed by the agent, and the owner agreed in the conversation as a whole.
- The players create every universe, world, people, ethnic group, culture and rule, the rules of the game included, and AI agents build them inside the harness ([S9](specification.md#s9-worlds-come-from-the-players)).
- The game is not tame, it has a certain brutality and it is historically realistic ([S7](specification.md#s7-violence-pays-and-costs)).
- It has to be much more open than a role-playing game in which one decides about war and peace, inside a rulebook given explicitly, for building stories and realms. The first word of this answer was mistyped, and the agent reads it as a no. The owner agreed to the rulebook the agent proposed on the condition that it is excellent ([S10](specification.md#s10-an-open-rulebook-as-a-second-version)).

## Principles

Where no version is named, a principle holds for all, as the agent reads the confirmed direction.

| Principle | What it means in play | Decided by |
|---|---|---|
| The players invent the world | Everything in a world comes from the players, and AI agents build it ([S9](specification.md#s9-worlds-come-from-the-players)). | owner, 28 December |
| You become what you do | Repeated deeds turn into rules. | owner |
| Free action in one's own words | The game master weighs or translates what the player says. Whether it may offer ways in conversation is open. | owner, who rejected a click game in November |
| Consequences visible before the decision | What is foreseeable is told before a deed counts, and what the player cannot know is named as unknown. | owner, who praised it in October |
| Not tame | Violence is possible and has consequences, and historical settings are realistic. | owner, 28 December |
| Surviving together with secrets from each other | The players need the same community to last, and each knows something the others do not. | proposed by the agent, agreed to by the owner on 28 December, for the browser game |
| The world changes while people play | In `realm/` the LLM adds people, places and rules that follow from the events. In `play/` it can propose the meaning of a deed only. The limits are a proposal. | owner, 28 December, for the browser game |
| The game belongs to no LLM and no language | Whoever has an AI harness plays with the LLM behind it and in their own language, and can adapt the game ([S13](specification.md#s13-the-game-speaks-the-language-of-its-players), [S14](specification.md#s14-any-frontier-llm-in-an-ai-harness-can-lead-the-game)). Built for `realm/` and tried with two harnesses and a few languages. | owner, 29 December |
| A world is seen coming into being | The pages show worlds that form and change ([S15](specification.md#s15-a-world-comes-into-being-before-ones-eyes)). Holds for the website, the first page of `realm/` and the talk about a world so far. | owner, 29 December, for the website |
| Each world is of one piece and unlike the last | Writing, names, sounds, drawing and laws follow from one sentence ([S16](specification.md#s16-each-world-grows-from-a-root)). Built for `realm/`. | wish of the owner, 29 December. The way is the agent's |
| Everything has a price | What helps costs something, and a rule binds the player too. | agent, from the earlier game |
| The LLM proposes, the rules decide | In `realm/` the LLM proposes difficulty, help and stakes within limits, and the program counts, rolls and keeps. In `game/` and `play/` every value comes from the rules, which limits what players can invent. The owner has not weighed fairness by computation against free invention. | agent, from the earlier game |
| Others have their own will and knowledge | People want something, refuse, conceal, leave and turn against the player. | agent |
| The world remembers | Every rule that has grown can be traced to the deeds behind it, in the player's own words. | agent, following the owner's wish that the story stay traceable |

## Audience and licence

The owner decided on 29 December 2026 that the game is for all languages and that everyone can adapt it. That all players are adults at a desktop is an assumption of the agent. Code is under the MIT licence, text and worlds under CC BY 4.0.

## Given up

- The hexagonal map with its seasons, main and minor actions, research paths, destinies with milestones, rival peoples simulated in full, and the split between portal play and seasonal play. They belong to a strategy game whose development does not come from deeds. A map with other rules returned on 29 December 2026 after the owner's wish ([S11](specification.md#s11-the-game-is-played-on-a-map)).
- The dice in the player's hand, dropped without asking the owner. They came back with the open rulebook, and since the map the program rolls (RB-4 in the [specification](specification.md#requirements-of-the-open-rulebook)).
- English as the default language. `realm/` now follows the language of whoever plays, and the website is in English.
- The strategy game itself, which left the repository on 28 December 2026 after the owner's consent. Its last state is commit [`319056a`](https://github.com/chpollin/realmcraft/tree/319056a/knowledge). What was worth keeping stands in [lessons.md](lessons.md), [play-evidence.md](play-evidence.md) and the [playtests](../snapshots/playtests-earlier-game.md).
- The portal gallery, which followed on the same day. No decision on publishing the fictional franchise studies among the early portals is recorded, and they remain in the history.

The browser was never given up. The owner's rejection of a click game in November concerns how a player acts, which the agent reads as still valid there.

## The earlier versions

`play/` is the first browser version, for one to four people and only in German. `game/` is the game in conversation for one player, in any language the LLM speaks. Both can be played and are no longer developed. Their design stands in the [concept](hot-seat-concept.md) and in the [game rules](game-rules.md).
