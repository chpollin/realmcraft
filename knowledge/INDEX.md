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
updated: 2026-10-17
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.5)
related: [vision, glossary, design, frontend, plan, plan-m1, journal]
---

# Index

RealmCraft is a turn-based open-world strategy game played through an existing AI harness chat and a companion browser board. A deterministic rules kernel computes every value, language-model agents in Claude Code propose content that the kernel validates against a power budget, and the player plans on a map-first game board. This folder holds the specification and architecture of the project. Code, schemas and tests remain the source of truth for every number, and a document that disagrees with them is corrected.

## Reading order

A new session reads the action layer [CLAUDE.md](../CLAUDE.md), then this index, then [plan.md](plan.md) and the `## Open` section of the [journal](journal.md), then the document of the task. Game design work starts with [vision.md](vision.md) and [game-design.md](game-design.md). Campaign authoring and its chat simulation start with [new-game-design.md](new-game-design.md). Kernel or content work starts with [rules-kernel.md](rules-kernel.md) and [data-contracts.md](data-contracts.md). Harness work starts with [agents-harness.md](agents-harness.md). Board work starts with [frontend.md](frontend.md) and [design.md](design.md). Running a game starts with [operations.md](operations.md). For a new action or a change of mode during play, follow [Growing a mechanic during play](operations.md#growing-a-mechanic-during-play).

## Documents

| Document | Question it answers | Kind |
|---|---|---|
| [vision.md](vision.md) | What RealmCraft is, for whom, and which intentions bind it | Charter |
| [new-game-design.md](new-game-design.md) | How shared chat authoring becomes a reviewed realm start, and which conversation and capability boundaries remain | Design |
| [game-design.md](game-design.md) | How a season plays, what the player decides and why the mechanics look the way they do | Specification |
| [rules-kernel.md](rules-kernel.md) | Which rules the kernel executes, in which order, with which formulas | Specification |
| [architecture.md](architecture.md) | Which components exist, how data flows between them and where the trust boundaries lie | Architecture |
| [data-contracts.md](data-contracts.md) | Which files and schemas carry state, content, tasks and proposals, and how they evolve | Specification |
| [world-packages.md](world-packages.md) | What a world package contains and how Hochland is built | Domain knowledge |
| [agents-harness.md](agents-harness.md) | Which agents take part in a turn, what they may read and write and how `/zug` runs | Action |
| [frontend.md](frontend.md) | How the main board, community view and visualization prototypes use kernel data and which UI rules bind them | Design |
| [design.md](design.md) | How the OKLCH token architecture, five-pass procedural cartography, HUD ergonomics, council medallions, vertical Weltenstrom and round dial prototypes are specified | Design |
| [testing.md](testing.md) | What the tests guarantee, how to run them and where the gaps are | Quality assurance |
| [decisions.md](decisions.md) | Which fundamental decisions stand, why, and when to revisit them | Decision record |
| [playtests.md](playtests.md) | What the owner reported in playtests and what became of each entry | Specification input |
| [glossary.md](glossary.md) | What the German project terms mean | Navigation |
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
