---
title: Architecture
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://lisa.gerda-henkel-stiftung.de/digitale_geschichte_pollin
status: complete
language: en
created: 2026-10-03
updated: 2026-12-24
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.5)
related: [rules-kernel, data-contracts, agents-harness, frontend, testing, operations]
---

# Architecture

The static portal gallery prepares a [shared start prompt](operations.md#common-harness-start-prompt) for the player's harness. A portable Realm Document preserves the position across chats. With a local checkout, the CLI can also bind play to a campaign folder. The free scene keeps its own revision there. World packages and the seasonal kernel supply the strategy simulation and its map. Both paths use plain ES modules. The local server runs on Node 21 or later and serves the companion browser. Campaign writes go through `engine/cli.mjs`.

## Components

| Part | Location | Role |
|---|---|---|
| World generator | `engine/world/` | Pure hex world from seed and `welt.json` (`createWorld`, `tileAt`, `regionOf`, `regionInfo`, `reveal`, `findPath`, `reachable`, `findStart`, `placePeoples`, hex helpers). Chunks are generated on demand with identical results regardless of order |
| Rules kernel | `engine/core/` | Turn pipeline (`createCampaign`, `preview`, `seal`, `apply`, `open`, `repin`), orders, probes, economy, research, council, events, destiny, map, military, fog (`projectFor`), log and hashing |
| Modules | `engine/modules/` | Lebensweise, Handel, Magie and Militär as DOM-free deterministic modules in a fixed registry order |
| Content | `engine/content/` | Schema interpreter, validator, power budget and append-only campaign library |
| Schemas | `engine/schemas/` | Data contracts of every file, the primitive set and the budget tables ([data-contracts.md](data-contracts.md)) |
| Harness IO | `engine/harness/` | Atomic file IO with locks, task building, ingest of proposals, `status.json` (Node only) |
| Fallback AI | `engine/ai/fallback.js` | Deterministic draft for an AI people without a valid agent draft, computed on its projection |
| CLI | `engine/cli.mjs` | The only writer of `campaigns/<cid>/`, with journal, campaign lock, replay, named saves and explicit offline library reset |
| World packages | `welten/<id>/` | Generator, rules, labels, style and content of a world ([world-packages.md](world-packages.md)) |
| Agent harness | `.claude/agents/`, `.claude/commands/`, `tools/hooks/`, `tools/harness/`, `.claude/settings.json` | Subagents, `/zug` and `/partie`, guard and status hooks, helpers ([agents-harness.md](agents-harness.md)) |
| Game board | `spielbrett/` | World-map and community surfaces sharing the player projection, draft, kernel preview and order controls ([frontend.md](frontend.md)) |
| Dev server | `serve.mjs`, `server/` | Static files of the board, fog-safe campaign files, endpoints for new game, draft, seal, save and load, server-sent events. The route table in `serve.mjs` is the endpoint reference |
| Tests | `tests/` | Unit, acceptance and end-to-end tests ([testing.md](testing.md)) |

The kernel never imports Node modules outside `engine/harness/`, `engine/cli.mjs` and the tools, so `engine/core/`, `engine/modules/`, `engine/content/`, `engine/schemas/` and `engine/world/` load unchanged in the browser. `engine/core/env.js` builds the read-only environment from the pinned package and a content resolver, so the core does not need the library module.

## Data flow of a turn

```
browser (spielbrett)                 serve.mjs                          engine/cli.mjs                 Claude Code
--------------------                 ---------                          --------------                 -----------
reads view/<player>.json      <-     GET /campaigns/<cid>/...
preview() on the projection
POST /api/draft {draft}        ->    cli preview --draft  ----------->  stores drafts/<player>.json
POST /api/seal                 ->    cli seal  ---------------------->  planning -> resolving
                                                                        tasks for the world agent      /zug: rc-world
                                                                        ingest world proposal    <-    agents/proposals/
                                                                        apply: resolving -> agents
SSE view, status, chronik,     <-    watches campaigns/             <-  view, log, status, narrative
report                                                                  tasks for phase B         ->   rc-research, rc-council,
                                                                        ingest proposals         <-    rc-rival, rc-chronicler
                                                                        open: agents -> planning       judges in background
```

The server never computes game logic. A draft change becomes a CLI `preview --draft` call that also stores the draft, and "end turn" becomes `seal`. CLI calls of one campaign are queued in the server and serialised by the campaign lock in the CLI. Browser invalidations pass through one refresh queue. Filesystem notifications accelerate updates, while visible pages periodically recover missed notifications through existing read endpoints. Projection and content are paired by the existing canonical hash function over the public view. This fingerprint checks snapshot agreement and provides no cryptographic security guarantee.

The community scene under `spielbrett/js/community/` is drawn with Canvas code. Its labour and home controls route to the existing context panel. `data/planning.js` derives concrete main or minor options from known targets in the player projection and passes them through `game.previewOption()`. `ui/planen.js` groups these options and reuses the context order controls. Neither surface creates rules or reveals unknown map data.

The running browser has finite synthesized Web Audio cues for interactions and events, without background music or ambient loops ([decisions.md](decisions.md#d25-audio-feedback-without-background-loops)). The portal opening and published seasonal world description can use a matching local browser voice on request. Conversation runs in the existing AI harness. Further adaptive authoring and an in-game intentions conversation remain requirements in [new-game-design.md](new-game-design.md). The existing harness chat can publish a private versioned workshop that the browser follows and reviews. The browser then starts an independent world package and campaign from the validated supported choices. Direct descriptions remain available as a separate manual draft. Package/template creation remains available ([operations.md](operations.md)).

## Trust boundaries

- Agents to kernel. Agents write only one proposal file. The validator checks every item against schema, primitive set, budget, grounding and limits, and `ingest` applies only accepted items. Text items carry no values.
- Agents to files. Hooks deny rc subagents any shell, any write except their own proposal and any read beyond their task, the files it lists, their proposal, `welten/` and `engine/schemas/` ([agents-harness.md](agents-harness.md)). `saves/` and the staging folder `.restore/` stay closed even when a task lists a file in them. The hooks are a guard, the kernel is the proof.
- Kernel to files on disk. Every transition appends to `log/journal.json`, a hash chain over state, library prefix, drafts and world package. The player's rolls live in the player's draft, and the state pins the hash of every sealed draft, so a draft edited after `seal` is refused as well. A transition on files that do not match the last entry is refused (`tamper`). An interrupted commit is rolled forward by the next transition. `replay` re-runs the campaign from `new` or the latest anchor and compares hashes, which is the full proof.
- Browser to server. Campaign files are served from a strict whitelist, namely the campaign index, the player's view and events, `status.json` and a player-filtered summary of round reports. Narrative files stay closed, because they include the rivals' stances. Static files come only from the root `index.html` and the folders `spielbrett/`, `engine/`, `welten/` and `fonts/`, decided on the real path, and never from a dotfile or the campaign folder. POST endpoints accept only loopback clients, same-origin requests, `application/json` up to 64 KB (1 KB for save and load) and drafts of the campaign's player people. Save labels and slot ids are checked against the kernel's limits before the CLI runs, and a label is the player's text, which the board shows as text only. The server binds to 127.0.0.1 by default and checks the `Host` header.
- Secrets. The `.env` key `GEMINI_API_KEY` is read only by the portrait generator `tools/portraits/generate.mjs`, and the server never serves it. It never enters campaign files, knowledge or commits.

## Saves

`save` copies the campaign folder under the campaign lock into a hidden folder below `saves/` and renames it to the slot once the copy and the manifest are complete. `load` stages the slot in `.restore/new` and checks the staged copy with the checks of a transition (journal chain, state hash, library prefix, world drift allowed) and against its manifest. It then writes `autosave-<rev>` of the current files and only after that `.restore/step.json`. The swap moves the current entries into `.restore/old` (step `staged`), rewrites the marker to `swapped` and moves the staged entries in. Every rename is atomic, so the next command of any kind drops a staging without marker and completes one with marker, as an interrupted commit is rolled forward. After the swap the CLI checks the campaign again and rewrites the player views, the index row and `status.json`. The server then pushes `view` and `status` over the event stream, because its watcher reports no event for a renamed folder ([decisions.md](decisions.md), D24).

## Determinism

The kernel uses integer arithmetic only, the sfc32 generator in `state.rng`, canonical JSON with sorted keys for hashing (`engine/core/canon.js`) and a synchronous 64-bit FNV-based hash (`engine/core/hash.js`) that is identical in Node and browser. The same seed, drafts, rolls and proposals produce the same state hash, which `replay` and the determinism tests check.

## Campaign folder

```
campaigns/
  index.json                         campaign list
  <cid>/
    state.json                       state, kernel only
    world.lock.json                  pinned world package (id, version, hash, folder), seed, player, rules version
    library.json                     append-only content library
    status.json                      agent round for the board
    run.json                         run marker of a /zug execution
    .campaign.lock                   campaign lock of transitions
    drafts/<people>.json             drafts
    view/<people>.json               projection per people
    view/<people>/events/T0006.json  projected log of a turn
    log/T0006.json                   round report with full log and state hash
    log/journal.json                 hash chain of transitions
    anchors/                         anchor states of repin and chain start
    agents/tasks/T0006/<agent>-<people|all>.json
    agents/proposals/<proposalId>.json
    agents/ingested/, agents/rejected/  proposal files after ingest
    agents/verdicts/                 ingest verdict per proposal
    narrative/chronik/T0006.md       chronicle per turn
    narrative/images/                images
    saves/<slot>/manifest.json       manifest of a named save or an autosave
    saves/<slot>/campaign/           copy of the folder without saves/, lock files and run.json
    .restore/                        staging of a load (new/, old/, step.json), removed when it ends
```

The formats are described in [data-contracts.md](data-contracts.md).

## Mechanics introduced during a campaign

The harness reads the player's intention and the current realm. Seasonal modules own resources, orders and the seasonal clock. The free-scene kernel owns scene facts, action conditions, limited uses and revision history. An utterance can concern both clocks. For example, a merchant may promise grain during a conversation. Settlement belongs to the seasonal trade module once the parties have made and accepted an eligible offer. An explicit offer recorded in the current season can enter the seasonal draft through the trade handoff. The player may edit or withdraw it before sealing.

The companion browser reads the result. A scene can expose its recorded rules, a witness observation and the player's free text entry. An authored instrument can present the same information in the form familiar to that character. The Realm Document preserves what the player can take to another harness. A named save additionally preserves the exact local kernel state. The procedure for selecting an executor, testing a rule and restoring the view is in [operations.md](operations.md#growing-a-mechanic-during-play).

Local portal reads project the current action previews as evidence requirements and remaining uses. The browser selects an instrument by the projected kind across portal settings. Authored instruments supply the local objects a character can inspect. Seasonal panels use module projections. A verified trade handoff enters the ordinary seasonal order path, including separate acceptance and subsequent settlement.
