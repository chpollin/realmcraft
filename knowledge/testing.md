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
updated: 2026-10-04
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
```

`npm test` is the quality gate before a commit. The browser tests run in the installed Chrome by default, `PLAYWRIGHT_CHANNEL` overrides the channel and an empty value selects the bundled Chromium. Playwright runs four workers, because the specs time out under the default worker count of a many-core machine. The Playwright config starts no server. Every board spec and every server unit test starts its own `serve.mjs` with a temporary `REALMCRAFT_ROOT` through `startServer` in `tests/lib/server.mjs`, on a free port or, in the specs, on the port given by `SPEC_PORT`. A run limited to one assigned port sets `SPEC_PORT` together with `--workers=1`, since the specs of one run would otherwise compete for that port. The ports 4173, 4185, 4186, 4187 and 4190 belong to the owner's running servers, `startServer` refuses them and no test uses them. `test-results/` and `playwright-report/` are ignored artifacts and are deleted after a run.

## Layers

| Layer | Subject | Location |
|---|---|---|
| Unit, kernel | every core function, modules, content validator, budget, library, schemas and their interpreter against Ajv, CLI commands, integrity and ingest, harness IO and status | `tests/unit/engine/` |
| Unit, world | hex geometry, generator order independence, paths, start placement, vision, RNG | `tests/unit/world-*.test.js` |
| Unit, fuzz | random drafts of player and AI peoples over seasons in a row (no crash, valid integer state, determinism, fog), validator and budget over mutated content, and the smallest reproduction of every finding in `fuzz-findings.test.js`. `FUZZ_SEED` also picks the campaign seeds, `FUZZ_RUNS` scales the cases | `tests/unit/sim/` |
| Unit, harness | hooks fed with hook inputs (path filter, denials, Windows paths, pre-check) and the dry run of `/zug` in a temporary root | `tests/unit/harness-hooks.test.js`, `tests/unit/harness-dryrun.test.js` |
| Unit, board and server | adapter, blockers, event cards, Weltgeschehen, the campaign bridge, the API, saves, static files and access protection of `serve.mjs` against real server processes | `tests/unit/spielbrett-*.test.js`, `tests/unit/server/` |
| Acceptance | black-box tests of the kernel written from the specification without knowledge of the implementation, driving only `node engine/cli.mjs` and checking its files with Ajv | `tests/acceptance/` |
| End to end | the board against real campaigns. Load, preview, roll and seal, the blocker flow from the playtest, the paths wheel with council strip and destinies, the module views with event cards, provinces, attack, trade and the agent round, the game shell with start screen, menu and end screens, the language switch, and the synthesized audio | `tests/e2e/` |

The acceptance groups cover lifecycle, determinism with replay, probes, the economy over ten seasons of Hochland with the fallback policy (longer runs belong to the in-process unit tests and `npm run sim`), agents and ingest, fog, phases, destiny with victory and collapse, and the event log. Each acceptance file opens with the assumptions it adds to those of `tests/acceptance/lib/harness.js`. The harness reads every value under the one field name the CLI emits, so a renamed field fails the suite instead of passing through a fallback. A changed CLI contract is reconciled in the harness file or in the assumption block of the affected test.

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
- Meaning. `fuzz-findings.test.js` holds regressions for defects of game meaning the fuzz properties cannot see, such as labour on keys that yield nothing, a build in a settlement taken the same season, a failed explore and a refused destiny left in the library.
- Integrity. A state or library changed outside the kernel is refused with `tamper`, an interrupted commit rolls forward, and campaigns and journals written before an additive change stay loadable. `11-migration` covers a changed world package and an older state shape, the integrity tests cover journals of earlier formats. Replay of a journal across a kernel behaviour change is not covered and is expected to mismatch.
- Validator. The corpus pins issue codes and hand-computed budgets of its cases independently of the implementation.

## Gaps

- The simulation plays every seat with the fallback policy, which never wages war, never trades and never raids, so battles, defence, trade and the `subjugated` milestones are not exercised ([world-packages.md](world-packages.md)).
- The kernel fuzz properties check crash, validity, determinism and fog, not game meaning, and their peoples never meet in battle. Defects of meaning, such as clans working on a key that yields nothing, pass them.
- Live agent proposal acceptance is measurable with `tools/harness/acceptance.mjs`, but no live campaign has been measured on this machine.
- No browser end-to-end test of a full turn including live agents.
- The module, paths and shell specs still wait fixed times (`waitForTimeout`), because the board exposes no signal that its card queue or a transition has settled.
