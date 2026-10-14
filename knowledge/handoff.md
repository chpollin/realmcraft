---
title: Handoff
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://lisa.gerda-henkel-stiftung.de/digitale_geschichte_pollin
status: active
created: 2026-10-03
updated: 2026-10-14
---

# Handoff

This process inbox holds only open hand-over points. Before using a point, check its source and current target. Integrate durable content into the responsible declarative or action document, record subject, source, target and result or reason for discarding briefly in [journal.md](journal.md), and then remove the point completely.

All points below come from the critical audit of 13 and 14 October 2026 (ten read-only lenses over `main` at `9dc350a`, every finding checked by an adversarial verifier against the code) and from the fix lanes merged after it. The points the lanes fixed are recorded in [journal.md](journal.md) and no longer listed.

## Open handoff points

### The live campaign after the merge of 14 October

- Received. 2026-10-14
- Source. Fix lanes A, B and F of the audit.
- Target. The owner's live campaign `hochland-1` on the desktop, [decisions.md](decisions.md) D25.
- Context. The merge changes kernel behaviour. Labour on keys that yield nothing is refused and moved to `research` by `migrate()`, a failed explore reveals the radius-1 disc, a build in a settlement taken the same season is skipped, and every judge correction waits for consent. The world package is unchanged, so no `repin` is needed. `replay` of the journal will mismatch from the first transition after the merge, which D25 expects.
- Operator point. Before pulling the merge on the desktop, run `node engine/cli.mjs replay --campaign hochland-1` once on the old kernel. Exit 0 with no format-1 entry confirms that the legacy and base-anchor branches of `engine/cli.mjs` can go (D25, revisit). Pull only in phase `planning`. If the stored draft or assignment still puts clans on `wissen`, the board now shows that row with the refusal, and setting it to 0 clears the seal.

### Owner decisions the audit raised

- Received. 2026-10-14
- Source. Audit lenses design-balance, agents-process, content-harness and board-ux, with the verifiers' corrections.
- Target. [decisions.md](decisions.md), [world-packages.md](world-packages.md), [agents-harness.md](agents-harness.md), the Hochland package (a content change needs `repin`).
- Operator point. Each item is a choice only the owner can make. The measurements behind them are in [world-packages.md](world-packages.md), What the simulation shows.

1. Arc of a campaign. Campaigns under the fallback rarely end, because territorial milestones need three regions. Check first whether the owner's own seat expands by recruiting and walking a unit out. The cheapest levers that keep the world are lower milestone counts in `bestimmungen.json` (controls 3 to 2, villages 3 to 2) and a larger `RULES.foundRange`, each measured with `npm run sim:balance`. A turn limit with a result by destiny progress (owner question 5) guarantees an end whatever the tuning.
2. Path tier gate (D16 revisit). The per-path gate holds back many eligible pool offers and tier 3 holds content only on Militär and Magie. Keep the gate, drop it in both `offerPool` and the validator together, or seed tier 3 on the other paths.
3. Magie as a choice. `ahnenfeuer` opens Magie early through its `feuer` tag. If magic should be a deliberate direction, the one-line lever is `min` of the `opens` condition above 3. Deleting the tag would bring back the rarity the balance lane fixed.
4. Judge cadence and agent runs. A turn runs ten or eleven agents (world, research per people, rivals, council, chronicler, two Opus judges each turn, the narrative judge every fourth). Measure acceptance with `node tools/harness/acceptance.mjs --campaign hochland-1`, then decide whether coherence and balance judges run every fourth turn and whether AI peoples keep their own research runs.
5. Fog between unbound agents. Without a launch record, a research or rival agent keeps the rights of every task of its role in the turn ([agents-harness.md](agents-harness.md), Hooks). Failing closed would stop the turn whenever Claude Code changes its transcript layout.
6. Content language. German world content appears in the English UI without `lang` markup. Decide the content language policy, then mark world text with its language.
7. Camp shield. The camp panel shows a strength of `min(5, clans)`, which is no kernel value. Define a kernel value or remove the shield.
8. Glyphs. `data/pfade.js` and `ui/regeln.js` give Werk and Erkenntnis different icons, and the free slot has two icons. Pick one glyph per path and slot, then keep one map.
9. Profile `weide`. No template uses it, so the Bergnomaden play without a profile as an AI people. Wiring it in changes only rivals of new campaigns and needs `repin`.

### Open development work

- Received. 2026-10-14
- Source. Audit findings that survived verification and were not fixed by the lanes, and the out-of-scope notes of the lanes.
- Target. `engine/`, `spielbrett/`, `tests/`, the documents named per item.
- Next action. Take an item only when it serves the owner's play or a decision above has been made. Each item names its smallest known fix.

Kernel and content:

- Attack and raid probes are computed on the attacker's projection, so the defender's developments, `verteidigung` stat and defence probe mods do not count, and the logged A and D differ from the band. Compute the probe of an attack or raid on the full state at seal and apply and treat the difference as a hidden conflict ([rules-kernel.md](rules-kernel.md), section 16). Decide once in the caller of `battleSpec`.
- `explicitTargetIssues` refuses explicit region and tile ids in corrections and event cards, but agent `entwicklung` effects (research candidates) still accept them. One more call in the `entwicklung` path of the validator.
- Agent contexts carry no research cost. Add the effective `researchCost` to `pathsView` or the research and rival contexts, or drop the idea if agents do not need it.
- `engine/schemas/world.js` does not accept `tuning.collapseCore`. Add it as an optional `int(1, 99)` to the closed tuning object.
- `sesshaft` and `saumpfad` take their path by the tie rule. An explicit `pfad` in `entwicklungen.json` removes the last ties (content, `repin`).

Agents and harness:

- Agents read large files every turn, and the volume grows with the chronicle. The world task reads the full `state.json`, views and state carry the whole chronicle, and every file is pretty-printed. Measure on the live campaign first, then give the world task a list of admissible feature tiles instead of the state and trim the chronicle in agent reads.
- Rival orders are checked by the kernel preview only at ingest, so a rival cannot correct a bad order in its run. Measure how often rival `orders` items come back rejected before moving `loadPack` and `buildEnv` out of `engine/cli.mjs` so the hook can run `checkDraft`.
- The status hook guesses a step when attribution is not exact, and `run.json` keeps a nearly redundant `bound` map. Delete the guess branch and the map, keep the running and stop events, which are the only source of start times.

Board:

- Event cards read a council member's death and successor from the English reason text. Take them from `change.before` and `change.after` of `council.death` and from the `council.succession` entry, and delete the three regexes in `data/ereignisse.js`. Only the closing option of a decision needs a kernel field.
- Rival colours, the hostile diamond and the panel seals are keyed to the Hochland people ids (renderer, minimap, kontext and three CSS files). Choose the shape from `atWar` and colour rivals by order.
- `spielbrett/js/data/game.js` still filters rival steps although the server now projects `status.json`. Delete the special case.
- The seal refusal message, the activation failure on the start screen, the `hello` reload and the connection-lost message have no tests.

UI backlog from the audits of 3 and 4 October, deferred until a playtest asks for it. The items stand as checked on `main` on 13 October:

- Top bar hides the people name below 1920 px, resources overflow at 390 px without a cue, milestone diamonds have no reading (playtest entry 25).
- Council strip chips mix lead, favoured and opposed by small glyphs, loyalty has no symbol, the header toggle has no tooltip (entry 27). Council dialog actions sit below the cards, members show no vote on the open question.
- Camp dots, region flags, border lines and the ownership colour have no tooltip or legend (entry 28). Threat and Trade layers have no empty-state cue.
- Region names are letter-spaced italic and run off the edge at 390 px (entry 24). Paths wheel labels overlap at 1280 and 1920 px and shrink to about 8 px at 390 px (entry 33).
- Tooltips are positioned inside their scroll containers and get clipped, and hover, focus and pin can show two tips at once.
- Place list opens far from its trigger with an empty Places heading and the camp listed as a unit. Tab order jumps between corners, the canvas focus is a dashed centre hex only.
- Panels repeat the same name in title, targets and chips. Numbers on order options, the camp shield and the army panel have no icon or tooltip. Heading icons of panels and dialogs differ for the same role.
- Start screen rows differ only by id and do not show the phase, the seed is a raw field with an unlabelled die.
- Problem and roll buttons, sliders and probe radios are below 24 px targets. The probe dialog at 390 px opens scrolled past its target block, settings toggles at 390 px are misaligned.
- Research pill truncates the name and omits progress. The development wheel keeps the fit of its first opening on later openings.

Tests:

- The module, paths and shell specs wait fixed times, because the board exposes no signal that its card queue or a transition has settled.
- The kernel fuzz never brings peoples into battle contact. Add one fixture state with two peoples in contact to the kernel fuzz property.

### Housekeeping

- Received. 2026-10-03, checked 2026-10-14
- Source. Session of 3 October 2026 and the audit.
- Operator point. The local branches `archiv/vor-neuaufbau` and `wip/fuzz-ingest` and the worktree `../realmcraft-spieltest` do not exist on the laptop. If they exist on the desktop, keep or delete them as wanted, the documents no longer rely on them, and the regressions of the lost fuzz test are now in `tests/unit/sim/fuzz-findings.test.js`. Portraits still wait for a valid image generation key in `.env`, and the portrait tool depends on `sharp`, which carries an open advisory fixed only by a major upgrade.
