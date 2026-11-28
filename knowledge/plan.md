---
title: Development plan
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://lisa.gerda-henkel-stiftung.de/digitale_geschichte_pollin
status: active
language: en
created: 2026-10-15
updated: 2026-11-28
related: [vision, new-game-design, design, frontend, testing, playtests, plan-m1, journal]
---

# Development plan

Players enter RealmCraft through a portal, a founding sentence or a saved Realm Document and play in their existing AI harness. The desktop browser is the companion for choosing a starting situation, making the handoff and inspecting a campaign. Seasonal strategy adds a local kernel, world packages, a workshop and a planning board for campaigns that use those systems. Existing campaigns remain private and are never development fixtures.

## Active product goal

The owner asks for a finished game that is enjoyable and worth returning to. The next human playtest should establish whether a player understands their role, can attempt an unforeseen action and can recognise its consequence after returning to the same Realm. In a seasonal campaign this also includes planning and seeing how the people and their research develop. Passing technical checks alone cannot establish that goal. Continue implementing the existing scope, and distinguish observed interaction, autonomous fallback play and human gameplay judgement.

## Continuation

Continue from the relevant section below with one bounded task and its acceptance checks. The M1 build and its first refactor wave are already integrated. The old complete refactor workflow is retired from the executable workflow directory; its source remains in Git history. The supported shared-draft, preview, explicit-start and save/load journey now has a continuous developer browser regression, including retained orders and recoverable backups ([testing.md](testing.md#chat-workshop-coverage)). A documentation reconciliation or passing fixture suite does not establish completion of a live multi-turn game or the owner's artistic acceptance.

[plan-m1.md](plan-m1.md) retains the milestone contract and its current evidence limits. [playtests.md](playtests.md) retains owner feedback and the historical UI audits. The `## Open` section of the [journal](journal.md) lists only what the next session needs to continue and is no second backlog.

### Open-ended portal play

A portal supplies the starting situation. Its template may establish a role or leave it to emerge through the player's words. The research lab supports both directing the team and working at the bench. See [initialization](new-game-design.md) for the handoff to the existing harness. [Design](design.md#realm-portal-prototype-28-november-2026) describes the static and local handoff. The sluice playtest exercised two free intentions with a named save and restore between them. The playtest agent answered the restored scene with an action the narrator had not suggested. D26 permits tested rules for that campaign. The travelling theatre call book is complete for the current portal. Both preparations and the return to the afternoon save were checked in the browser. On resumption, check whether the same way of showing consequences helps in another realm.

## Playable candidate 0.2.0

REALMCRAFT-PLAYABLE-INCREMENT-2026-10-17 implements the season planning and continuation journey as a local candidate. The application version advances from package 0.1.0 to 0.2.0. Campaign schema, kernel rules version and knowledge schema keep their own existing versions.

- Provide one Season plan that distinguishes assigned clans, resource stocks and reserved order costs, economic preview and the separate research budget. Reuse existing assignment, action and research controls. Explain forecast limits rather than presenting unresolved effects as certain totals.
- Refuse explicit positive assignments to resources without terrain yields or a positive standing yield modifier. Preserve inherited allocations so legacy rival work cannot block an unrelated season. Old allocations remain readable and can be reduced in the UI. Local production still depends on the kernel forecast.
- Show the previous season's own logged resource changes with its actual season and a return to planning. Preserve partial/missing report states and foreign visibility boundaries.
- Offer an explicit loopback-only demo capability on a temporary campaign root. It resumes an already sealed turn through the existing offline harness with no proposal templates or provider calls. The normal owner-root server never offers it. Repeated, stale and unsealed requests and an already active harness must refuse safely. The dedicated temporary root is for fallback testing only and must not run concurrent external /zug commands.
- Preserve free realm authoring, reviewed explicit start, named saves, pre-load backup and reload recovery. Exercise several season transitions, review results, continue planning and restore an earlier plan on broad and phone layouts.

Acceptance requires focused kernel and server regressions, complete project and browser gates, and inspected broad/narrow screenshots from an isolated playable candidate. The demo uses kernel fallback, not live LLM agents or human gameplay evidence. Arbitrary new mechanics, narrated audio and external raster artwork remain outside this increment. Production changes and final evidence are recorded in the responsible documents before local commit. No tag, push or release is authorized.

## Readiness evidence

The 17 October readiness check repeated the authored-realm and season-restoration journeys at desktop and phone widths and prepared an isolated assessment campaign with a named opening save. The route is documented in [operations.md](operations.md#guided-assessment-and-recovery), with verification limits in [testing.md](testing.md#readiness-recheck-of-17-october-2026). Technical delivery is recorded in [journal.md](journal.md). Human gameplay and artistic acceptance remain open.

## Completion criteria

- A player can create, revise, preview and start a realm whose supported mechanics pass kernel validation.
- Planning, saves, agent progress and continued play have explicit, working UI paths with truthful consequences and no loss of drafts.
- Regression checks and observed play cover the implemented behavior; artistic and gameplay acceptance remain separate human decisions.

## Milestones and dependencies

| Milestone | Entry condition | Exit evidence |
|---|---|---|
| Kernel boundaries | Reproduce each listed input or projection gap on a temporary fixture | Focused regressions reject or correct the case and preserve unrelated state/library, followed by the project gates |
| UI corrections | Reproduce a current task with a relevant dense or narrow fixture | The specific interaction works by pointer and keyboard, with inspected screenshots and retained draft state |
| Realm creation | Define the creation-draft contract and supported mechanical vocabulary from new-game-design.md | A reversible editable preview creates a separate valid campaign only after explicit Start |
| Intentions and agent integration | Define the intention-to-order contract and service boundary before execution | Costs and consequences are reviewed before commitment; a real harness run can resume and return to planning |
| Narration | Settle the voice implementation | Playback controls work in their actual user flows, with narration quality heard and accepted separately |
| Sustained play | The relevant flow is implemented and runnable | Observed multi-turn evidence, remaining findings and human acceptance are recorded without turning scripted tests into live-agent claims |

These dependencies constrain individual implementations. They do not assign deadlines or authorize every task at once. The owner's current assignment selects the bounded work.

## Kernel corrections and trust boundaries

| Work | Evidence and acceptance boundary |
|---|---|
| Productive labour validation | Implemented in candidate 0.2.0. Explicit unsupported work is refused, positive standing yields remain valid and local idle work is reported. Inherited allocations retain their semantics so legacy rival plans do not block unrelated seasons. The kernel, adapter and browser regressions are described in [testing.md](testing.md#season-planning-and-offline-continuation). |
| Expose effective research costs to agents | Implemented on 2026-10-17. `developmentsFor(state, env, pid)` in `engine/harness/tasks.js` attaches `effectiveCost: researchCost(state, env, pid, item.ref)` to `research` and `candidates` across research, rival and judge task contexts, validated by `engine/schemas/campaign.js` and `tests/unit/harness-tasks.test.js`. |
| Bound other spatial inputs | Package import and world creation enforce the chunk-size bound. Region lookup checks the id and its chunk coordinates before scanning tiles. See [data contracts](data-contracts.md). |
| Avoid library residue after a refused destiny | Implemented on 2026-10-17. In `engine/harness/ingest.js`, `applyItem` (`case 'bestimmung'`) snapshots `run.lib` before `storeContent` and restores `run.lib` and `holder.library` whenever `offerDestiny` refuses the offer, covered by `tests/unit/engine/cli-ingest.test.js`. |
| Align configurable collapse with the world schema | Implemented on 2026-10-17. `WORLD_DEFS.regeln.properties.tuning` in `engine/schemas/world.js` accepts optional `collapseCore: int(0, 99)` matching `tune(env, 'collapseCore')` in `engine/core/rules.js`, covered by `tests/unit/engine/schema-amendments.test.js`. |
| Trade references | New offers use the order within the offering people’s turn. Old offers remain acceptable by id. The trade regression compares the visible ledger with and without another pair’s earlier offer. |
| Review status metadata projection | Implemented on 2026-10-17. `recordVerdict` and `projectStatus(status, player)` in `engine/harness/status.js` and `handleCampaignFile` in `server/campaigns.mjs` redact foreign people summaries and proposal items as well as unshown judge findings from player-projected `status.json`, covered by `tests/unit/engine/harness-io-status.test.js` and `tests/unit/spielbrett-serve.test.js`. |

Legacy journal anchors already have regressions. The long fuzz runner now includes seeded research and chronicle submissions against the current ingestion contract, including rejected and repeated submissions.

## Product integrations

- The seasonal workshop and active season planning (`planning`) use the existing harness chat as the primary conversational control deck, while the browser board acts as the visual perception and observation companion. A copied prompt and versioned shared draft connect initialization to the browser through silent background calls to `realm-workshop.mjs` without exposing internal enum keys, JSON paths or revision numbers. Responses use a pure Markdown layout without fenced code blocks or bullet lists (`### REALMCRAFT v0.2.0` during discovery and `### REALMCRAFT v0.2.0 · <World Name>` once named, browser sync status line, `>` scene impulse, and `####` option subheadings with short paragraphs and bold key terms). A two-stage diagnostic funnel (`draft: null` with open `questions` to a derived `draft`) progresses from general concepts (core conflict and drive, community organization and movement) to story-concrete setting elements at the end (science fiction, fantasy, historical or real-world, or custom setting), closing each step with the conversational control set (`Direktwahl`, `Verbinden`, `Eigenes Konzept / freie Intention`, and `Synthese-Modus` for coherent/professional combinations, high-tension combinations or unconventional new perspectives). Supported mechanics, a reversible generated-map preview and explicit independent campaign creation are implemented, with a separate manual draft retained. [new-game-design.md](new-game-design.md) defines its contract and limits. A standalone model service remains outside this implementation. Earlier fictional chat drafts are not imported automatically.
- In `planning`, the game master uses fast subagents and kernel `preview` / catalogue reads to curate concrete Season Action Packages (combining 1 main action, up to 2 minor actions, clan labour allocation and research) in the same `### REALMCRAFT v0.2.0 · <World Name>` Markdown layout and `Steuerungs-Modi`, translates free player intentions into executable orders, writes the draft via `node engine/cli.mjs preview --as <player> --draft <file> --campaign <cid> --json` and records rolls via `node engine/cli.mjs roll`, while live `draft` SSE events immediately synchronize `drafts/<player>.json` to the open browser board. A standalone in-browser intention interface and a background agent service are not built.
- Continue work on the distinction between labour, resource stocks, research points, main/minor actions and free actions. Retain `board.labour.full-hint` when all clans (`core`) are assigned so disabled `+` buttons are self-explanatory, and keep shared order and preview paths rather than introducing competing draft editors.
- The code-drawn community view (`js/community/scene.js`, `js/community/view.js`) supports all three canonical landscapes (`highlands`, `riverlands`, `drylands`) alongside the self-contained vertical Weltenstrom visualization (`strom.html`). Extending the scene to a complete spatial inventory of individual built structures and institutions remains optional future work.
- Optional local readings of the portal opening and published seasonal draft are implemented. Hearing the delivery in play and choosing a preferred voice remain owner decisions.

## Current UI review

Reproduce a specific current case before implementing an old audit recommendation. The historical observation alone does not establish a current defect.

- Studio order integrity is corrected through a display-only adapter. Browser regressions now cover rolling, keyboard activation, switching between every studio view, withdrawal evidence and non-spatial main-action withdrawal. Unit cases cover stale probes and camp/unit target mapping. Preserve those contracts while improving the remaining language, layout and decision flows.
- The planning bar names the action types and research points per season. A second independent screenshot reader identified where to plan an action, roll the world event and find the objective, but saw a cropped research label. The corrected two-line control was checked at desktop size and native 200 percent zoom. Understanding in human play remains open.
- The phone inspection confirms that Astrolabium's scaled disc is not a readable mobile interface. The phone layout is recorded as a limitation of the seasonal prototype. The desktop harness is the play target. The loom uses preview costs for spatial orders and recorded practice origins for research. Studio alternatives are views of the same campaign, not additional kernel phases.

- Observe the compact chat entry, two-stage game-master funnel and harness-curated Season Action Packages in actual play. The copy action, replacement status and short process line are implemented. The view stays compact with open questions while `draft` is `null` during general-to-concrete discovery and reveals the large studio once the derived shared draft is loaded. [frontend.md](frontend.md#chat-workshop-composition) records this interaction contract. Broader artistic acceptance remains open.

- Council and action hints were clipped in Edge at native 200 percent zoom. The shared tooltip now positions them within the viewport. Additional browsers and contrast states still need inspection.
- Interface language and narrative language have separate controls. Empty trade and threat layers explain their state. The place list includes camps, whose detail no longer derives military strength from the size of the population. Council controls identify the dialog they open.
- Chronicle chapters are dated by the season of writing. A chapter can report the preceding resolution. Event choices show the season and year of their deadline in the card and in messages.
- Retain the verified planning, draft-save, empty-turn review, slot replacement, portrait fallback, `board.labour.full-hint` reallocation guidance and focus fixes. Update the owner-feedback table only for behavior that was actually inspected.
- Retain the serialized live-refresh queue, live `draft` SSE synchronization from `drafts/<player>.json` to the open board, matching public-view/content fingerprints, visible-page reconciliation and save/load barriers. Deterministic regressions reproduce a transient read failure and overlapping notifications independently of the earlier intermittent suite timeouts. The cause of those earlier timeouts was not established. Assess further polling or chronicle-index optimization only from observed campaign behavior.

## Verification and acceptance

- A two-season agent playtest exercised a research commission, acquisition, a browser event choice and independent continuation after loading. Rivals and world events used standard resolution. A separate-role playtest completed a prepared three-season endgame and two branches from the same save. A full-length run from ordinary founding and a human playtest remain open. See the [endgame record](journal.md#28-november-2026-late-campaign-play-with-separate-roles).
- The Hochland comparison used the same seeds and season limit for the three player profiles. See the [journal](journal.md#28-november-2026-seasonal-play-and-profile-comparison). Diversity of live agent proposals needs separate evidence.
- Keep the recovery layers exercised by the seasonal playtest. Revisit batching only if timed agent runs identify a bottleneck that can be removed within the existing player visibility boundaries.
- Reproduce remaining M1/playtest criteria with fixture evidence and separate technical verification from human artistic and gameplay acceptance. [testing.md](testing.md) owns the quality gates and their current gaps.

## Owner decisions and preserved material

D26 permits the harness to activate supported campaign rules after testing them. Extending the simulation with a new executable rule requires development and verification. The world package defines the available research paths. Each people records the paths it opens. A custom founding control needs a concrete realm whose research cannot be expressed by its package. Final artistic direction remains open. Viewer settings remain distinct from campaign configuration.

The `design/` screenshots and the `schwarzkaemme/` prototype were committed unchanged on 2026-10-31 (`27253dd`). The ignored owner save material, the local branches `archiv/vor-neuaufbau` and `wip/fuzz-ingest` and the stash of 2026-10-03 remain untouched, and the `realmcraft-spieltest` worktree is no longer registered. Keeping or removing those artifacts is an owner decision. New portrait assets are optional; key readiness was not inspected.
