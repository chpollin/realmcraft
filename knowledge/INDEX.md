---
title: Index
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://lisa.gerda-henkel-stiftung.de/digitale_geschichte_pollin
status: complete
language: en
version: 1.0
created: 2026-10-03
updated: 2026-11-28
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.5)
related: [vision, glossary, design, frontend, plan, plan-m1, journal]
---

# Index

RealmCraft is a narrative simulation played in an existing AI harness. A portal offers a situation in which to begin. The realm is the world of a particular game, shaped by the role the player takes and the consequences of their actions. A player can also begin with one sentence or return with a Realm Document. The Realm Document records what happened in that game. This folder describes the rules and procedures shared across games.

## Reading order

Read [CLAUDE.md](../CLAUDE.md) for repository instructions. For the game itself, read [vision.md](vision.md), then [new-game-design.md](new-game-design.md) for portal entry, founding and resumption. For a free turn, a save or a rule that develops during play, follow [operations.md](operations.md). The seasonal strategy campaign has its own [game design](game-design.md) and [kernel rules](rules-kernel.md).

For development, start with [plan.md](plan.md) and the open section of the [journal](journal.md), then use the document below for the task. Implemented behaviour is checked against code, schemas and tests.

## Documents

| Document | Question it answers | Kind |
|---|---|---|
| [vision.md](vision.md) | What RealmCraft is, for whom, and which intentions bind it | Charter |
| [new-game-design.md](new-game-design.md) | What a portal supplies, how a role takes shape, and how founding or resumption enters play | Design |
| [game-design.md](game-design.md) | How free intentions and the seasonal strategy campaign work in their respective settings | Specification |
| [rules-kernel.md](rules-kernel.md) | Which rules the kernel executes, in which order, with which formulas | Specification |
| [architecture.md](architecture.md) | Which components exist, how data flows between them and where the trust boundaries lie | Architecture |
| [data-contracts.md](data-contracts.md) | Which files and schemas carry state, content, tasks and proposals, and how they evolve | Specification |
| [world-packages.md](world-packages.md) | What a world package contains and how Hochland is built | Domain knowledge |
| [agents-harness.md](agents-harness.md) | Which agents take part in a turn, what they may read and write and how `/zug` runs | Action |
| [frontend.md](frontend.md) | How the main board, community view and visualization prototypes use kernel data and which UI rules bind them | Design |
| [design.md](design.md) | How a realm presents its opening scene, its instruments and the seasonal board | Design |
| [testing.md](testing.md) | What the tests guarantee, how to run them and where the gaps are | Quality assurance |
| [decisions.md](decisions.md) | Which fundamental decisions stand, why, and when to revisit them | Decision record |
| [playtests.md](playtests.md) | What the owner reported in playtests and what became of each entry | Specification input |
| [glossary.md](glossary.md) | How the project uses game terms and German identifiers | Navigation |
| [operations.md](operations.md) | How to start the server, play a turn, create a game, repin and recover | Action |
| [plan.md](plan.md) | Current kernel corrections, product integrations, UI review and verification work | Planning |
| [plan-m1.md](plan-m1.md) | The M1 milestone contract, historical build lanes and current evidence limits | Milestone contract |
| [journal.md](journal.md) | What is open, and how the project got here | Provenance |

## Terms and naming

German game terms keep German ids in code and data (`lebensweise`, `bestimmung`, `entwicklung`, resource and stat ids) and are explained in [glossary.md](glossary.md). Mechanical building blocks carry English ids (primitives, issue codes, agent ids, bands). In English prose the documents use the English explanation of a term after its first German mention. From milestone M1 the player-facing terms for research are Pfad and Errungenschaft in German and Path and Achievement in English, while internal ids may keep `entwicklung` ([decisions.md](decisions.md), D16).

## Former document names

Code comments and tests still cite the German documents that this knowledge base replaced. Regelkern is [rules-kernel.md](rules-kernel.md), whose section numbers match the cited ones. Spieldesign is [game-design.md](game-design.md), Agentenvertrag and Harness are [agents-harness.md](agents-harness.md), Vertragsaenderungen is [data-contracts.md](data-contracts.md), Entscheidungen is [decisions.md](decisions.md), the Spielbrett playtest log is [playtests.md](playtests.md), and the test strategy and acceptance criteria of the first wave plan (RealmCraft-Plan) are in [testing.md](testing.md) and [vision.md](vision.md). Their German wording is kept in the git history.

## Versions

The schema version of these documents is the `version` field of this index, and the other documents inherit it. Independently versioned contracts are `SCHEMA_VERSION` in `engine/schemas/index.js`, `RULES_VERSION` in `engine/core/rules.js` and the `format` and `version` fields of every campaign file ([data-contracts.md](data-contracts.md)).

## Outside this folder

The [synthetic initialization walkthroughs](../research-artefacts/initialization/synthetic-iterations-2026-10-15.md) under research-artefacts/ hold generated conversation data and review evidence. Their maintained design implications are in [new-game-design.md](new-game-design.md).

The earlier games, the old savegame dashboard, their documents, their example saves and the memory of the former game-master campaigns are removed from `main` and live in the local branch `archiv/vor-neuaufbau` and in the git history. The old complete refactor workflow is retired; current development follows [plan.md](plan.md). The Obsidian vault holds the project overview and the owner's design notes under `Project Overview RealmCraft`.

## License

Code is MIT, text and documentation are CC BY 4.0.
