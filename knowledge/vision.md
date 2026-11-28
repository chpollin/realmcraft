---
title: Vision
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://lisa.gerda-henkel-stiftung.de/digitale_geschichte_pollin
status: complete
language: en
created: 2026-10-03
updated: 2026-11-28
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.5)
related: [game-design, decisions, architecture, plan-m1]
---

# Vision

RealmCraft is a narrative simulation for players who want to decide how to act in a world and see how that world responds. The player speaks or acts through a role in an existing AI harness. A companion in the browser can show the part of the world they are working with, such as a laboratory notebook or a ferry book.

A portal supplies an opening situation. Its author can give the player a particular history, as with the alder who remembers a promise at the sluice. An opening can also leave room for the player to find their role. At the research lab in 2027, the same disputed result gives the team lead a reason to commission a comparison and the person at the bench a reason to examine a sensor. Each can pursue a different question. [New Game Design](new-game-design.md) describes what the first exchange establishes.

## Intentions

The player can attempt an action in their own words. The game master draws its consequences from what this character can know, what others have committed to and which rules are active in this game. The Realm Document records the outcome and the uncertainties that survive it. Another player can pick up that record and face the next decision.

A recurring activity can acquire rules. A promise to carry a passenger has consequences in the story. Tracking how much cargo the ferry can carry at a given water level requires a supported rule and a record of the crossing. [Operations](operations.md#growing-a-mechanic-during-play) describes how the harness checks and activates a rule for the campaign. Its record distinguishes a proposed rule, a narrative commitment and a verified kernel effect.

In seasonal strategy play the player leads a people. Its development follows its actions. Resources have costs, rivals have limited knowledge, and the deterministic kernel calculates orders and previews. The map, clan assignments and seasonal calendar belong to that form of play. See [Game Design](game-design.md) for the underlying decisions.

## Campaign authoring direction

The October workshop established editable world and people descriptions, adaptive questions and a reversible preview for the seasonal campaign. The player confirms the draft before a local campaign starts. Its conversation format, development history and technical limits are documented in [New Game Design](new-game-design.md). The map and community views below belong to the Hochland milestone.

## Shape of the game

In the seasonal campaign, one turn is one season. The player plans orders, assigns clans to work, chooses research, talks to the council and rolls 1d10 for the probes of the own people. Clicking "end turn" seals the orders, the game master session runs `/zug`, the world agent writes the season's event cards, the kernel resolves the season, and the other agents work in parallel while the player already plans the next season ([game-design.md](game-design.md)).

Victory comes from the Bestimmung, a destiny with three or four milestones that the kernel can check. Collapse of the own people is defeat. A people that changes its direction can adopt a new destiny.

## Origin

RealmCraft began in May 2026 as a dashboard for game-master campaigns played in chat with a language model. Those campaigns showed that rules grow during play, but without a frame they drifted, and text and numbers contradicted each other in the same save. Round prototypes (Winter, Nachtmeer) and a real-time plan followed in September 2026. On 3 October 2026 the owner replaced all of them with one turn-based game built on a kernel with checkable rules, which keeps the growth of rules and removes the drift ([decisions.md](decisions.md), D1, E2). The evidence from the former campaigns stands behind many rules of [game-design.md](game-design.md).

## Milestone M1

M1 covers the seasonal strategy game. M1 adds the research paths model, English as default UI language with German selectable, a start screen and menus, synthesized audio, polished event cards and end-of-game screens, and turns the playtest entries into requirements ([decisions.md](decisions.md), D16 to D21, [playtests.md](playtests.md)). The historical plan and the lane contracts are in [plan-m1.md](plan-m1.md).

## Acceptance by the owner

The following M1 criteria concern the Hochland strategy campaign played with live agents. For a portal scene, whether the player understands their role and wants to take another free turn remains a separate playtest question.

1. A new campaign in Hochland starts with Bergnomaden, Schädelklan and Talbund on a generated map that grows when explored.
2. The map is the main surface. Planning, rolling and ending the turn work without the terminal apart from running `/zug`.
3. Every decision shows its consequences before it is fixed where they act, and every probe shows target, modifiers with source and probability before the roll and the full calculation after it.
4. For every value its origin is visible, and the changes of the season are listed completely.
5. New achievements visibly fit what the people did, and an own research direction leads to a fitting candidate.
6. A path like the worked example in [game-design.md](game-design.md) is playable, at least up to the market at the pass or the stone wall.
7. Rivals act visibly and with a recognisable stance, while their stocks and plans stay hidden.
8. A failing agent is marked and the turn continues.
9. The destiny is visible with milestones, a switch is possible, and victory and collapse are reachable in a test campaign.
10. World events show the player-visible judges' findings, and a severe finding is put to the player before the next turn.
11. The waiting time of a turn lies with the world agent, while council, rivals, research and chronicler work as the owner plans.

Technical tests, observed operation and the owner's design and domain acceptance are reported separately ([testing.md](testing.md)).
