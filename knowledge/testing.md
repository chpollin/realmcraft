---
title: Testing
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
related: [architecture, rules-kernel, agents-harness, frontend, operations]
---

# Testing

What the tests guarantee, how to run them and where the gaps are. Technical tests, observed operation and the owner's design and domain acceptance are separate kinds of evidence and are reported separately ([vision.md](vision.md)). Current test counts and coverage are measured by running the suites, never copied into documents.

## Commands

```sh
npm test                    # npm run check, then unit and acceptance tests
npm run check               # syntax of every tracked JS module
npm run test:unit           # node --test "tests/unit/**/*.test.js"
npm run test:acceptance     # node --test "tests/acceptance/**/*.test.js"
npm run test:e2e            # Playwright, project e2e
npm run test:fuzz           # long sweep of tests/unit/sim/fuzz-*.test.js, node tools/sim/fuzz.mjs --runs <n> --seeds 1,2,3
npm run sim                 # headless campaigns under the fallback policy, invariants and balance report
npm run sim:balance         # configured multi-seed, multi-season balance sweep
```

`npm test` is the quality gate before a commit. Without the bundled Chromium the browser tests run in the installed Chrome with `PLAYWRIGHT_CHANNEL=chrome`. The Playwright config starts no server. Every board spec and every server unit test starts its own `serve.mjs` with a temporary `REALMCRAFT_ROOT` through `startServer` in `tests/lib/server.mjs`, on a free port or, in the specs, on the port given by `SPEC_PORT`. A run limited to one assigned port sets `SPEC_PORT` together with `--workers=1`, since the specs of one run would otherwise compete for that port. The ports 4173, 4185, 4186, 4187 and 4190 belong to the owner's running servers, `startServer` refuses them and no test uses them. `test-results/` and `playwright-report/` are ignored artifacts and are deleted after a run.

## Layers

| Layer | Subject | Location |
|---|---|---|
| Unit, kernel | every core function, modules, content validator, budget, library, schemas and their interpreter against Ajv, CLI commands, integrity and ingest, harness IO and status | `tests/unit/engine/` |
| Unit, world | hex geometry, generator order independence, paths, start placement, vision, RNG | `tests/unit/world-*.test.js` |
| Unit, fuzz | random drafts of player and AI peoples over seasons in a row (no crash, valid integer state, determinism, fog), validator and budget over mutated content, accepted and rejected research and chronicle submissions through ingest, and the smallest reproduction of every finding in `fuzz-findings.test.js`. `FUZZ_SEED` also picks the campaign seeds, `FUZZ_RUNS` scales the cases | `tests/unit/sim/` |
| Unit, harness | hooks fed with hook inputs (path filter, denials, Windows paths, pre-check) and the dry run of `/zug` in a temporary root | `tests/unit/harness-hooks.test.js`, `tests/unit/harness-dryrun.test.js` |
| Unit, board and server | adapter, blockers, event cards, Weltgeschehen, the campaign bridge, the API, saves, static files and access protection of `serve.mjs` against real server processes | `tests/unit/spielbrett-*.test.js`, `tests/unit/server/` |
| Acceptance | black-box tests of the kernel written from the specification without knowledge of the implementation, driving only `node engine/cli.mjs` and checking its files with Ajv | `tests/acceptance/` |
| End to end | the board against real campaigns. Load, preview, roll and seal, the blocker flow from the playtest, the paths wheel with council strip and destinies, the module views with event cards, provinces, attack, trade and the agent round, the game shell with start screen, menu and end screens, the language switch, synthesized audio, reduced motion, a failed activation, a refused seal, a lost connection, community labour and navigation, typed action-slot planning, kernel-result disclosure and named save/load recovery | `tests/e2e/` |

The acceptance groups cover lifecycle, determinism with replay, probes, the economy over many seasons with the fallback policy, agents and ingest, fog, phases, destiny with victory and collapse, and the event log. Each acceptance file opens with the assumptions it adds to those of `tests/acceptance/lib/harness.js`. The harness reads every value under the one field name the CLI emits, so a renamed field fails the suite instead of passing through a fallback. A changed CLI contract is reconciled in the harness file or in the assumption block of the affected test.

## Fixtures

- `tests/fixtures/engine/` holds the turn-0 campaign state, drafts, tasks and proposals with invalid counterexamples, and the validator corpus `corpus/manifest.json` with hand-computed expectations for the synthetic world `korpus`. The mid-game set (`campaign-midgame.json`, `draft-midgame.json`, `view-talbund.json`, `report-T0011.json`) is a frozen shape of an earlier kernel run on an older Hochland package. It is kept deliberately as older-package input, for `--from-state` in the CLI tests and for the board adapter test that expects a package hash differing from the current one, and it has no builder. Its provenance lies in the git history.
- `tests/lib/server.mjs` starts `serve.mjs` on a temporary root and holds the raw HTTP client of the server tests.
- `tests/fixtures/harness/T<turn4>/` holds the recorded agent proposals for the dry run. The research proposal there is deliberately invalid to show a refused proposal in the status.
- `tests/fixtures/spielbrett/` holds views and event logs of Hochland for the board tests, rebuilt with `build.mjs` and `build-events.mjs` when the world hash changes. `build-module.mjs` writes the campaigns `module` (every board module in play) and `agenten` (agent steps and judge findings in `status.json`) through the CLI for the module tests, and with `--keep` as fixture campaigns for looking at the board ([frontend.md](frontend.md)).

Campaigns of tests live in temporary roots. No test touches `campaigns/`.

## Dry run without a language model

`tools/harness/dryrun.mjs` runs the `/zug` procedure with recorded proposals.

```sh
node engine/cli.mjs new hochland --seed 48213 --as bergnomaden --id probe-1 --json
node tools/harness/dryrun.mjs --campaign probe-1 --fixtures tests/fixtures/harness --rolls 6,3,8 --judges
node tools/harness/dryrun.mjs --campaign probe-1 --fixtures tests/fixtures/harness --rolls 6,3,8
```

Run these with `REALMCRAFT_ROOT` set to a temporary folder or with `--root <dir>`, because they create a campaign. The first run executes phase B of turn 0 and the judges, the second a full turn with rolls, seal, world, resolution, phase B and open. `--hooks` drives `status.json` through the real hooks with the inputs Claude Code sends.

## Guarantees

- Determinism. The same seed, drafts, rolls and proposals give the same state hash, twice in a row and after `replay`.
- Purity of the preview. `preview` changes neither state nor RNG.
- Openings. Costs only from the opening stock, effects of new things from the next turn.
- Fog. Nothing shown to the player or to an agent of a people carries foreign stocks or drafts.
- Origin. Every changed field has a log entry with source, target and change.
- Integrity. A state, sealed draft or library changed outside the kernel is refused with `tamper`, an interrupted commit rolls forward, and campaigns written before an additive change stay loadable.
- Validator. The corpus pins issue codes and hand-computed budgets of its cases independently of the implementation.

## Simulation and agent evidence

`tools/sim/run.mjs` drives campaigns with the deterministic fallback policy, rotates player templates and accepts a player-profile override. Its seed and season options support longer balance sweeps. Reports describe that policy and the world pool. They do not measure live LLM decisions or establish the balance of agent-generated content.

`tools/harness/acceptance.mjs` reads campaign verdicts and reports acceptance by agent and item type, with refusal reasons. A new live measurement requires an explicit run on the relevant campaign and turns. The existence of the helper establishes no current acceptance rate.

The browser regressions `community.spec.mjs`, `action-slots.spec.mjs` and `world-results.spec.mjs` cover responsive and keyboard navigation, reuse of the stored draft and kernel preview, disabled action slots during resolution, and disclosure only for actual kernel results. They run against temporary campaigns.

The draft-persistence checks exercise serial writes, edits arriving during a write, refusal/retry and exclusion of stale writes after restoration. The `saves.spec.mjs` browser regression uses temporary campaigns for pending and in-flight drafts, same-season restore, recoverable automatic backups, menu navigation, cancellation, failures, phase/run guards, ended-game recovery, lost or malformed load responses and start-screen access. These checks exercise the actual snapshot API without changing the owner’s games. Wide and phone-width snapshot lists with long names were visually inspected. Actual 200-percent browser zoom remains unverified in this pass.

## Gaps

- Live-agent balance and proposal quality over a sustained campaign still require observed play.
- No browser end-to-end test of a full turn including live agents.
- Earlier intermittent live-refresh timeouts did not establish a particular cause. The current deterministic recovery and ordering cases are described below. Sustained live-agent play remains a separate requirement.
- The module spec still waits a fixed time before it looks for event cards in the agent-round campaign and after a reload, because the board exposes no signal that its card queue has settled.

## Portal and portable save coverage

The [independent lab games test](../tests/e2e/portal-lab-sessions.spec.mjs) opens the same research situation as director and bench researcher. It follows both games through save, restore and the next decision, imports a portable copy alongside the originals, then checks the selected game and its recorded consequence in two browser tabs. A separate case opens a visit saved before game identifiers existed. The [import regressions](../tests/e2e/portal-import.spec.mjs) check independent export identities for legacy games and preservation of the selected game when the browser refuses a storage write.

[The research portal browser test](../tests/e2e/portal-template.spec.mjs) opens the static lab template, checks the role question when an intention is missing, supplies two differently worded intentions, downloads an unresolved opening note and imports it again. A resumed document bypasses the opening role question. The test inspects the handoff text. An independent agent's continuation and the limits of that observation are recorded in the [journal](journal.md#28-november-2026-independent-games-in-one-research-portal).

The [travelling theatre test](../tests/acceptance/scene-theatre.test.js) restores the same opening-night save before each preparation. Rehearsing a cue permits improvisation at Salt Hall. Repairing the lift permits a below-stage entrance. Either company can stage a plain finale. Trying the unprepared action leaves the guest performance open and its preparation intact. The test checks which actions the kernel permits. The players supply the dialogue and staging.

The [company call book browser test](../tests/e2e/company-calls.spec.mjs) binds the dragon portal to a local campaign. It follows the current stage through opening night, rehearsal and arrival at Salt Hall. Loading the named save restores the afternoon without the rehearsed cue. The repair branch then shows the lift entrance and records the completed finale.

[The ferry campaign test](../tests/acceptance/scene-ferry.test.js) follows an activated cargo rule through booking, low water and a refused crossing. After releasing freight and crossing, restoring the earlier save recovers the overload and the same blocked preview. Seasonal exchange uses its own [trade offer test](../tests/acceptance/scene-trade-offer.test.js).

## Realm start coverage

`realm-creation.test.js` checks the closed authored contract, verbatim prose, deterministic immutable packages and supported landscape/way/goal/language combinations against the real kernel. `realm-context.test.js` checks optional metadata validation and fiction scope in research, rival, council, world, chronicler and judge tasks, including a neighbour chosen as template player.

The server Realm tests use temporary roots and verify a write-free preview, preview/start identity, explicit-start-only campaign creation, package conflicts, same-key retries, server-restart recovery and safe refusal of obsolete reserved previews. Existing campaign/save files and source packages are compared byte for byte. Browser Realm cases cover editing and back navigation, real start/reload, field errors, request failures, lost responses, activation retry, narrow keyboard operation and seed boundaries. Existing template creation stays under its previous cases. These checks do not run a real LLM or establish the artistic quality of an authored world.

A deterministic fresh-game browser regression changes the fixture before the intercepted SSE connection and supplies only hello. It fails without canonical catch-up and passes with it; no view broadcast is needed.

The shared UI design pass retains the existing creator, planning, save/load and dialog regressions. Creator cases also cover an invalid required field in a closed disclosure, visible primary actions at the working viewport and preserved step orientation. Mobile research cases use native path buttons through path, achievement and return navigation, including a data refresh and width changes, with pending input and draft-write behavior checked. Colour contrast is checked from the actual palette values; visual inspection remains separate from automated behavior and artistic acceptance.

The audio browser regression instruments real Web Audio source starts, stops and ended signals. It checks finite, non-looping interaction and outcome cues and silence after they settle on both start and board surfaces, including preference, reduced-motion, visibility and hover changes. Legacy ambience settings are ignored while supported preferences and mute survive storage and reload. These checks establish scheduling and lifecycle behavior, not a listening assessment of sound quality.

## Chat workshop coverage

The shared-store and HTTP checks use isolated roots to validate closed packets, null drafts with early questions, bounded notes, path containment, generation checks and compare-and-swap revisions. They establish that open questions and unsupported rule ideas block preview/start, newer content refuses an old review, explicit Start freezes publication before asynchronous creation and the same key recovers across lost responses and server restart. The existing manual server cases remain covered.

Browser cases use the real publication helper to update the shared draft without a reload, exercise selectable-prompt fallback, keep the manual draft independent, invalidate stale or hidden previews and recover the same attempt before and after server reservation. A newer unfrozen revision safely supersedes a start refused by its revision check. Keyboard and narrow-width cases remain part of the checks. The initial Copy action is inside the phone viewport; a populated draft with unresolved notes exercises focused, in-viewport selectable-prompt fallback without horizontal overflow. The compact-entry regression checks that no world surface appears before publication, after copying, with early null-draft questions or after reload. A published shared draft shows the studio, and successful copy replaces the initial status rather than adding another instruction. These are deterministic helper/fixture runs, not observed live LLM worldbuilding or acceptance of the conversation quality.

The authored-realm roundtrip in `realm-workshop.spec.mjs` spans shared publication, a revised preview, explicit keyboard start, an order planned through the native action/probe dialogs, named save, withdrawal, restoration, page reload and loading the automatic backup. It compares the complete stored and displayed drafts, including the actual recorded roll, and retains the reviewed world identity. Desktop and phone-width cases use temporary roots, the real publication helper and actual server/CLI persistence. These developer checks establish this supported journey, not a live worldbuilding conversation or personal gameplay acceptance.

## Offline reset coverage

The isolated CLI reset cases exercise complete campaign/snapshot/restore removal, active/index cleanup, repeated reset and creation afterward, corrupt campaign data and unchanged packages/owner fixtures. Explicit-argument, active or unreadable run, live lock, unknown entry, alias and junction refusals preserve the inspected fixture data. Server Realm cases reject both legacy and current ready/reserved receipts after reset and create a fresh campaign under the new generation. A deterministic filesystem-failure case leaves a known incomplete campaign directory and verifies a successful retry while refusing an unlisted directory. Browser cases preserve drafts for empty unchanged libraries, failed, missing or malformed index responses and an initially unobserved index. They discard an attempt after a confirmed generation change and retain viewer preferences through a real fresh start. These checks establish offline behavior and provide no general live-deletion concurrency guarantee.

## Refactor regression boundaries

The refresh-queue unit cases pin coalescing, serial execution, retries, pause generations and disposal. Browser live-update cases exercise transient failures without further SSE, queued notifications, missed events, unchanged-read behavior, paired projection/content fingerprints and preserved same-turn planning. They also cover bootstrap retry, discarded in-flight responses while hidden or disposed, and stopped reads after disposal. Existing snapshot cases remain the checks for permanent restore barriers and old-page draft-write exclusion.

Tile-boundary cases reject oversized agent proposals before derived geometry through a guarded world lookup. They check schema/runtime agreement, exact positive and negative limits, canonical syntax, persisted coordinate fields, primitives and core/module order checks. Valid fixture campaigns and normal negative-coordinate feature ingest remain accepted. The world-generation tests also check invalid region keys before lookup and oversized chunks before allocation. The world-package tests check the same chunk-size boundary at import.

The creator lost-response regression also returns through unchanged descriptions before reload and retry, proving that the existing campaign identity remains. A separate changed-description case requires a new preview while retaining unrelated edits.

## Season planning and offline continuation

`board-season.test.js` checks separate reservations and economic net, unknown forecasts and zero changes, the immediately preceding report and own-player filtering. The order regressions reject explicit non-producing resource work, preserve inherited legacy allocations and accept positive standing yield modifiers. Existing fixture campaigns still open and resolve without rewriting historical state.

The demo server cases exercise opt-in capability, missing roots, shared POST guards, closed fields, planning refusal without player rolls, child-process sealed-only refusal, stale revision, active-run refusal and concurrent/repeated requests advancing at most once through the HTTP queue. The temporary root must remain exclusive to this offline workflow, as documented in operations.md.

`season-plan.spec.mjs` creates a supported authored riverland realm through real preview/start APIs, distributes labour by keyboard, checks restored counter focus and narrow overflow, plans and rolls exploration, saves the complete draft, submits free orders through the harness CLI and traverses three seasons with player-triggered rolls and explicit fallback continuation. The two playthroughs cover sowing with and without summer irrigation, check the field label and the harvest receipt in the chronicle, read the recap, restore the earlier save and reload its exact plan. The test also verifies the automatic backup of the displaced later season and acknowledges the actual event cards before continuing. The module regression keeps Season plan actions usable during the agents phase while the end-season control stays disabled. Desktop and phone cases use throwaway roots. A temporary report-service failure on reload leaves planning usable with an explicit missing-report state. The existing shared-chat workshop regressions cover publication and explicit start independently.

These are deterministic developer checks with kernel fallbacks. Real LLM gameplay, subjective sound quality and human gameplay acceptance remain unverified. Browser screenshots establish the inspected composition only for the recorded data and viewport states.

Visual review covered the Season plan at desktop and phone widths, including its scrolled resource/research/recap area. Keyboard counter focus and narrow overflow are exercised in Chrome. Native browser zoom could not be verified through the in-app browser controls, so the 200 percent zoom acceptance check remains open. The independent read-only review covered report filtering and the demo boundary, and its startup finding has a regression test.

## Readiness recheck of 17 October 2026

REALMCRAFT-READINESS-2026-10-17 checked the delivered 0.2.0 candidate against the older operator record. The focused Chrome run repeated `season-plan.spec.mjs` and the authored-realm roundtrip in `realm-workshop.spec.mjs` at desktop and phone widths, including planned rolls, named saves, automatic pre-load backup and restoration. The dedicated manual assessment campaign starts in planning with a named opening save verified through the real server and the visible Load dialog. The previous test campaign remains available.

No new runtime defect was reproduced on this route. A stale development-plan statement still called productive-labour validation unimplemented and was reconciled against the code and its regressions. The current readiness pass adds no mechanic or external LLM run. It does not close the existing native-zoom limit, backlog defects outside this route, or human gameplay and artistic acceptance. The canonical operator record must be reconciled by a vault-authorized session.

## Documentation reconciliation of 17 October 2026

The curation rechecked the current source for `collapseCore`, region parsing, generator chunk configuration, trade identifier generation and the visualization studio. The project gate (`npm test`, including syntax, unit and CLI acceptance) and the focused installed-Chrome `weltenstrom.spec.mjs` run pass. The browser case exercises the default seven-stratum view, labour changes, rolls, sealing and return navigation on an isolated campaign. It does not select or validate all alternative renderers, assert raw dice-face fidelity, or establish that unanswered event choices require player input.

The studio correction later that day closes the last two gaps on the Weltenstrom. `weltenstrom.spec.mjs` now asserts that every rolled d10 glyph in the timeline shows the raw face from the draft, answers the fixture's pending choice explicitly before sealing, and has a separate case in which the seal leaves an injected unanswered choice untouched and hands over to the main board. That case fails against the former auto-answer. At the time of that check the alternative renderers had no separate browser cases. See the later studio regressions below.

A read-only request to the existing local assessment server confirms package 0.2.0 with offline demo capability. That response does not identify the server's imported backend revision or establish a new human playtest. Existing assessment and owner campaigns were not advanced or edited during curation. Later world-generation and trade regressions cover those input boundaries and the independence of new offer references from other parties’ trades. Artistic acceptance and sustained play with real LLM agents remain separate evidence.


## Studio and mobile interaction regressions

The 19 November correction adds a real-browser roundtrip for every studio renderer. Each case queues an exploration, checks the canonical probe identifier, rolls through Enter or Space, verifies focus, switches through all views and withdraws the order through its visible control. The retained raw roll and fingerprint must appear in `withdrawn`, not remain as an active roll. These cases failed against the previous renderer mutation before the correction. A separate pointer-to-keyboard case queues the actual way-of-life action and verifies its H withdrawal seal even though it has no map target; it also failed before the seal existed.

DOM-free adapter cases use the existing Hochland fixture and kernel previews to check display isolation, stale or removed probes, world-event state and withdrawal evidence. Target mapping covers a camp settlement and multiple units on one tile. Phone browser cases verify module access on the map and separation of navigation, module controls and work controls in community mode. The save test reads a load response as it arrives, before navigation can discard its network body, while retaining the existing server status, restoration and backup assertions.

Manual inspection on the isolated local fixture confirmed main-action selection and keyboard withdrawal in Astrolabium and pointer access to the Army module on the narrow main board. The community screen was inspected with requested 1280 by 800 and 360 by 740 browser viewports. A fresh screenshot reader recognized community management and the work areas, but left action budgets, research status and several icons unexplained. This is an unresolved usability finding. The Astrolabium disc remains too small on a phone. The later native Edge check at 200 percent reproduced clipped council and action hints and verified their placement after the correction. Full accessibility across alternative views and human gameplay judgement remain open.


After correcting the mobile overlap and the test-response race, the complete project gate and installed-Chrome browser suite pass. The earlier failed report is retained in session scratch evidence. Independent source review checked the additional fixes without claiming another visual inspection. The isolated opening save was read through the CLI and seen by name in the actual Load dialog. Existing owner campaigns and their servers were not used as test fixtures.
