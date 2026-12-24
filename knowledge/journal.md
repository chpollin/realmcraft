---
title: Journal
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://lisa.gerda-henkel-stiftung.de/digitale_geschichte_pollin
status: active
language: en
created: 2026-10-03
updated: 2026-12-24
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.5)
related: [decisions, playtests, plan-m1]
---

# Journal

The curated backward-looking provenance index of the project. Current specification and rules live in the declarative documents, future work in [plan.md](plan.md), open inputs in the section below. Earlier wordings are kept by git.

## Open

- Resume the player's spring plan in the local Orin playtest from the live draft. The opening save predates sowing. The player can still consult the council or change the plan before rolling the world event and ending spring. In summer, let the player decide whether to irrigate. After the autumn harvest, ask how they understood the shared yield and whether the board conveyed their agreement.
- Continue the broader [product goal](plan.md#active-product-goal). The desktop harness playtest should check whether a new player understands the initial role, takes a free action and recognises the consequence after resuming. The seasonal kernel checks remain in the plan.
- Decide the points on which the former laptop line and main differ. Main's behaviour is in force until then.
  - Explicit region and tile ids in agent content. Main accepts them, the laptop line refuses them. Every correction now needs the player's consent, but world, council and chronicle content does not pass through that question.
  - Integrity checks. The laptop line drops the journal hash chain, the lock on sealed drafts and the rules version check as unnecessary in a single-player game. Recommended is main, whose recovery and save checks use the chain.
  - Labour that yields nothing. The laptop line refuses or migrates inherited assignments, main keeps them. Recommended is main ([rules-kernel.md](rules-kernel.md)).
  - The fields `adepten` and `ageHinfaellig`. The laptop line removes them, main documents them. Recommended is main.
  - Shell guard. The laptop line limits it to commands that name campaign paths. Recommended is main, because the narrower guard protects less.
  - Board presentation. The laptop line hides judge findings, draft-level error messages and the order options during resolution, and uses a gift icon. Recommended is main.
  - `.claude/settings.json`. The laptop line removes entries it considers duplicates. The file is the owner's configuration and stays as it is on main.

## Entries

### 24 December 2026, failed exploration and consent decided

The owner decided two of the points left open by the laptop line. A plain failure of an exploration now reveals the target and its neighbours, while a setback or a critical failure still reveals nothing. The earlier behaviour came from a wrong band name in `engine/core/orders.js`. Every judge correction now waits for the player's consent, whatever the judge sets in `needsConsent`. One consent covers all corrections of a proposal.

Both rules apply from journal format 4 on. Entries of earlier formats replay as they were recorded.

### 24 December 2026, laptop line reconciled

A second line of development had grown on another machine since October. The merge keeps main's files and takes over the corrections that main lacked, each checked against main's code first. A build order no longer reaches a settlement another people took earlier in the season. World features keep to unknown tiles and are never roads. Judge corrections are ingested in the phase that admits them. Research tasks say whether a new destiny can be offered. The server hides narrative files and answers its own faults with status 500. The board shows the kernel's road cost, a refused seal, a lost connection and a failed activation.

Journal entries now carry format 3. The build and placement checks apply from that format on, and a regression test replays an entry of format 2 that the new check would refuse. The points on which the two lines contradict each other are listed under Open.

### 28 November 2026, GitHub Pages publication

GitHub Pages now uses GitHub Actions. The [deployment](https://github.com/chpollin/realmcraft/actions/runs/46173048736) published commit `34a021f`. Edge opened all 18 portals on the public site and generated the matching AI harness prompt for each. All 31 checked knowledge and agent instruction paths, including the knowledge index and CLAUDE.md, returned HTTP 404 on Pages.

### 28 November 2026, company call book

The travelling theatre shows the stage, preparation and finale in the browser. The same afternoon save was restored to check the rehearsal and lift branches. The browser test verified the current stage, the preparations and the completed lift finale. The project suite and the full Edge suite passed on commit `106fb38`.

The public Pages check reported a successful build from the root of the main branch. The public root, knowledge index and agent instructions returned HTTP 200. The portal route returned HTTP 404. The repository's Actions workflow defines a curated publication tree. This was the state before the publication recorded above.

### 28 November 2026, late campaign play with separate roles

Three subagents handled research, rivals, and world narration in an isolated Hochland endgame scenario. The initial fixture set three milestones as reached and the streak of seasons with at least four clans to five. Three resolved seasons brought that streak to eight and ended the campaign with a victory. World events used the standard draw. The research commission yielded Winterfutter im Tragtuch. Assigning it spent two knowledge and the first autumn charged one food in upkeep. The campaign ended before the winter benefit could be observed.

The herd choice removed three herds and added one food. Two continuations of the same pre-eclipse save used the same roll sequence. Interpreting the eclipse changed two council members' loyalty in opposite directions. Dismissing it reduced one member's loyalty and raised standing by one. Both branches ended in victory.

The answered commission appeared again among open requests. The research agent withheld a second idea. The rival guide repeated its first exploration coordinate despite changes in map knowledge, while the rival agent varied its orders. The [CLI regression](../tests/acceptance/harness-turn.test.js) checks that answered commissions remain visible as history. The [exploration regression](../tests/unit/rival-exploration.test.js) checks ranking by projected map gaps and removes centres with no standard-radius gain. A research agent's empty proposal was refused by the existing schema. Standard play may leave a proposal unwritten.

### 28 November 2026, seasonal play and profile comparison

In an isolated Hochland campaign with seed 48213, a single harness agent wrote a council contribution, three chronicles and a research proposal. The kernel accepted all five. The first spring's research commission led to a summer candidate, Die Heuleiter. The agent assigned the research and the technique became active in autumn. Edge recorded the herd decision. Loading the named summer save restored the candidate and kept autumn in the automatic backup. A revised labour assignment survived reloading the browser. Rivals and world events used standard resolution. The run exercised the effects of a live proposal and a restored plan. A human player's experience and a campaign with independently staffed rival and judge roles remain open.

The Hochland balance simulation ran the same seeds 1 through 12, rotating player peoples, with a limit of 40 seasons per run for each of the raub, handel and weide player profiles. Talbund won once under raub, twice under handel and twice under weide. The other 31 runs were still in play at the limit. All 36 completed their simulation without an apply failure or invalid-state finding. These results describe the fallback simulation and do not measure the variety of work by live agents.

An independent screenshot reader found the initial research figure ambiguous. A second reading identified the action, roll and goal but exposed a clipped research label. The revised control displays the project and points per season on separate lines. The desktop and 200 percent Edge checks measured both labels in the available width.

### 28 November 2026, portal and campaign entry review

The gallery opens with Ways to play. The seasonal inspector chooses the community view for authored campaigns and the map for templates. The review corrected the corresponding instructions after checking the gallery selector and the community view. The [theatre regression](testing.md#portal-and-portable-save-coverage) now documents how spending the same afternoon differently changes the guest performance.

### 28 November 2026, independent games in one research portal

In two isolated games of Three Copies of Tuesday, the director registered two competing predictions while the instrument technician investigated the clock setting after a battery change. Each resumed from a named save. A fresh agent received only the [director's browser export](../research-artefacts/handoffs/lab-blind-predictions.md) and asked to open Site B under blinding and check its power record. The portable copy continued to that decision. Both local records still exported the same bytes as before.

The portable history contained the signed predictions and no sealed measurement. The continuation requested the original trace and power record and kept the comparison open. This run tests whether another player can continue the recorded position. It supplies no evidence of an advantage for research with agents. The regression and local restore boundary are in [testing.md](testing.md#portal-and-portable-save-coverage).

### 28 November 2026, portal and seasonal knowledge review

The index and development plan described the seasonal board as the entry to every game. The review traced role formation through the [lab handoff test](../tests/e2e/portal-template.spec.mjs), campaign-specific rules through the [ferry test](../tests/acceptance/scene-ferry.test.js) and the two-turn research handoff through its [portable save](../research-artefacts/handoffs/three-copies-lab-lead.md). The current plan distinguishes these paths, records desktop harness play as the target and keeps the owner's judgement of sustained play open.

### 28 November 2026, research roles and river transport

Two independent starts of Three Copies of Tuesday reached different decisions after a named save and load. The director funded an audit of the source records. The person at the light table traced two plots to a shared acquisition ID and still needed the missing edge of the third printout. Both kept Site B sealed. The [director's portable document](../research-artefacts/handoffs/three-copies-lab-lead.md) was handed to an independent agent without the earlier chat. The agent continued with a provenance-blind review. Its updated document reopened at that decision in the browser. A human player's assessment of the two roles remains open.

At Reed Steps, installing the cargo rule creates no transport order. The CLI and browser playtests kept both farms' existing bookings after a drop in the water level. A named restore recovered the overload after a separate continuation released cargo and crossed. Seasonal trade still settles through the existing offer and acceptance protocol.

### 2026-11-28 The portal remains the place of play

The owner found that the seasonal inspector had become the apparent entry to play and that role titles gave little indication of a story. The refactor separates local inspection from returning to a realm. The catalogue now supplies scene-specific titles, playable openings and contextual story threads. The campaign companion and edition boundaries are described in [design.md](design.md#portal-stories-and-the-campaign-companion). Whether the stories sustain human play remains open.

### 2026-11-28 Campaign mechanics evaluated in play

Spoken trade offers now enter the seasonal draft explicitly. A pastoral founding choice exposes recoverable pasture and its labour decision in the camp. Local portals render action allowances and evidence from the confirmed preview. The [evaluation](playtests.md#adaptive-mechanics-evaluation-28-november-2026) distinguishes kernel results, browser behaviour and scripted narrative.

### 2026-11-28 Portal play belongs in the harness

The fixed binary encounters were rejected. The portal passes the premise and free intention into the chat workflow. The local companion can reopen the matching workshop. In the sluice playtest the player lowered the branch with the red knot over the council table. The council withheld the key pending testimony from the western bank. The harness activated that condition after testing it, saved the campaign and restored it. Given the restored scene, the player tapped a flood warning through the roots. Three floorboards knocked back and a woman raised a lamp. That established contact while leaving the hearing open. The kernel continued to block release of the key. Both turns were played by a subagent.

### 2026-11-19 First player decision in the Orin playtest

The player offered seed on condition that two families cultivate the field together and share the harvest. The board displayed the player's wording and the corresponding sowing order. A read-only kernel preview at handoff found order `saatgut` valid in spring planning. It reserves two food and one minor action, requires no action roll and forecasts up to three food in autumn. Only the world-event roll was outstanding.

The implemented rule credits the harvest to the community store. The agreement between families survives in the order text. Individual shares and compliance have no kernel representation. The automated three-season runs below cover the harvest calculation. The human playtest has reached planning of the first season.

### 2026-11-19 Shared fields and player decisions

- Changed: free orders retain the player's wording in the planning bar and private chronicle. In authored riverlands, shared sowing and optional irrigation determine the autumn yield. The community scene depicts the plot and harvest.
- Evidence: the season-plan browser scenario submits orders through the harness CLI, advances from spring to winter, compares the irrigated and untended outcomes and restores the opening plan. Human choices and enjoyment remain to be observed.

### 2026-10-03 condensed development history before the rebuild

- Predecessor state. `docs/Entwicklungsjournal.md` at commit `7bfa6ab`, and the branch `archiv/vor-neuaufbau`.
- Scope. entries from 2026-05-30 to 2026-10-03 about the savegame dashboard, the chat game-master procedure, the round prototypes Winter and Nachtmeer, the design studies and the real-time plan.
- Result. kept as history in [vision.md](vision.md) (origin) and in the decisions E1, E2 and D1 ([decisions.md](decisions.md)). The details of dashboard tabs, image pipeline, demo pages, Nachtmeer rules and the real-time plan are kept only in git, because the new game replaces them.

### 2026-10-03 integrated turn-based game core

- Source. commit `b8ad4c4` and the German design documents `docs/Spieldesign.md`, `docs/Regelkern.md`, `docs/Agentenvertrag.md`, `docs/Harness.md`, `docs/RealmCraft-Plan.md`, `docs/Entscheidungen.md`.
- Target. [game-design.md](game-design.md), [rules-kernel.md](rules-kernel.md), [agents-harness.md](agents-harness.md), [decisions.md](decisions.md), [testing.md](testing.md).
- Result. rules kernel, validator, Hochland world package, harness agents and hooks, and the board connected to the kernel. The wave plan W0 to W3 with lanes and gates is kept as decision D13 and as the testing layers.

### 2026-10-03 integrated contract amendments

- Source. `docs/Vertragsaenderungen.md` with the amendment of `SCHEMA_VERSION` 2, the budget and validator revision and the kernel and CLI integrity supplement.
- Target. [data-contracts.md](data-contracts.md), [rules-kernel.md](rules-kernel.md).
- Result. bands, tokens, approval meter, judge ids and items, draft maps, event draws, pending choices, result, sealed drafts, destiny offers and difficulty, status resolved steps, rival slots, roll ledger, journal hash chain, anchors and `repin`, and the refined weights of status, trigger, dependency, meter, restriction, scaled flow and `replaces`.

### 2026-10-03 integrated fix lanes K, V and S and UI round 2

- Source. merges into `main` up to `7bfa6ab` and the orchestrator notes of the knowledge consolidation.
- Target. [rules-kernel.md](rules-kernel.md), [data-contracts.md](data-contracts.md), [agents-harness.md](agents-harness.md), [frontend.md](frontend.md), [playtests.md](playtests.md).
- Result. lane K made the CLI tamper-evident and crash-safe (seal lock, separate cost pass, re-checks at resolution, reserved names, destiny switch with practice condition and offers, council forecast in the preview, fog fixes, rival order catalogue). Lane V priced statuses, recurring triggers and meters by what the kernel charges and refused inert and unkeyed content. Lane S removed the shell from rc agents, bound their writes and reads to their task and added status reconciliation. UI round 2 built the playtest entries 12 to 18 into the board. The independent review of `b8ad4c4` (one critical and eleven severe findings) is closed by these lanes.

### 2026-10-03 integrated playtest log and M1 owner decisions

- Source. `docs/spieltests/2026-10-03-spielbrett.md` and the owner's direction for M1.
- Target. [playtests.md](playtests.md), [decisions.md](decisions.md) D16 to D22, [vision.md](vision.md).
- Result. entries 1 to 22 with their state on `main`, the findings of the live judges, and the decisions on paths and achievements, language, start screen and menus, audio, event cards, end of game and core resources.

### 2026-10-03 corrected statements of the German design documents

- Source. the German documents of `docs/` compared with the code on `main` at `7bfa6ab`.
- Target. the documents of this knowledge base, which follow the code.
- Result. research gains points from a base rate, labour, modifiers and burned Wissen instead of a per-group flow alone, and diffusion between peoples is not implemented. The harvest works slots per controlled region. Hollow loyalty is tested by a kernel probe every winter, not by temptation cards. The CLI has no commands `withdraw`, `consent`, `run` and `status-note`. Consent is `ingest --consent`, run marker and status are helpers under `tools/harness/`. Views lie at `view/<people>.json`, subagents are `rc-<agent id>.md`, hooks live in `tools/hooks/`. Validator codes `tier_locked`, `clamp_dead`, `missing_source` and `outcome_cap` do not exist, the checks report `tier_gap`, `missing_upkeep` and `budget_effect`, and the budget codes carry the prefix `content.`. The worked path of the design is not pinned as a validator fixture. Checked-in test campaigns under `examples/campaigns/` do not exist.

### 2026-10-03 discarded campaign memory on main

- Source. `knowledge/partien/`, `knowledge/archiv/`, `knowledge/welten/schwarzkaemme/` and the old `knowledge/INDEX.md`.
- Target. [decisions.md](decisions.md) D23.
- Reason. the chat game-master campaigns are no longer played, and `knowledge/` now holds the project specification. The memory stays in the branch `archiv/vor-neuaufbau`.

### 2026-10-03 integrated docs into knowledge

- Source. `docs/*.md` except the legacy documents that legacy code still references.
- Target. this knowledge base, with `README.md`, `CLAUDE.md`, `.claude/commands/` and code comments pointing to it.
- Result. `docs/` keeps only `Frontend-Contract.md`, `Spielmechanik.md` and `Spielstart-Prompt.md` for the legacy dashboard and the dice tool until their removal.

### 2026-10-03 milestone M1 merged in two waves

- Changed. Wave 1 merged the removal of the earlier games, the split server with campaign creation, the label layer with English default and German, synthesized audio, the balance simulation and fuzzing, the paths model with research points and the machine-readable kernel data for the board, and this knowledge base. Wave 2 merged the game shell (start screen, menus, settings, rules, end screens), the paths wheel and council strip, the module views and map plans, the Hochland content for every path with an expanding and defending fallback AI, and the harness on paths. Lanes for named saves with crash-safe load and for kernel defects found by fuzzing followed. The remaining legacy files (`docs/`, `harness/`, `examples/`) were removed.
- Decided. Paths and achievements, English as default UI language, start screen and menus, synthesized audio and end screens as M1 decisions. The owner confirmed the paths model with an own branch described in a prompt and proposed configuring the set of paths per game, recorded as a decision candidate in [playtests.md](playtests.md).
- Verified. Unit, acceptance and all board end-to-end specs green on the merged `main`. The live campaign `hochland-1` played through turn 2 on the new kernel, was repinned after content changes, and its journal replays.
- Open. The independent reviews, the fix round and the reconciliation of every knowledge document with the merged code did not run. The owner's UI feedback (playtest entries 23 to 36), a read-only audit of the live game and kernel defects found by fuzzing wait in `handoff.md` for the saved workflow `realmcraft-refactor-verify`.

### 2026-10-04 refactor wave merged

- Changed. Six lanes of the saved workflow `realmcraft-refactor-verify` were merged into `main`. Core removed the dead forwarders, the view descriptor layer and duplicate alive checks and names labour units clans. Content made `validate`, `new` and `repin` refuse a world package that lacks a kernel label key and replaced stale citations. Harness reads candidate limits, maximum tier and member loyalty from the world rules, shares one campaign path parser between guard and proposal check, keeps the player's rolls only in the draft without the ledger `rolls.json`, and trims the portrait client. Server dropped the `/env.js` route, serves static files only from the board's folders and shares one test server starter. Board removed the `?demo` prototype. Tests pinned the acceptance driver to the field names the CLI emits and dropped dead guards and unplayed fixtures.
- Decided. Core and content resolved the unwired label-key option in opposite directions. The merge keeps the refusal at `validate`, `new` and `repin` and takes the keys from `kernelLabelKeys()` in `engine/content/validate.js` (probe bands, loyalty bands, order types), since the view keys left with the view descriptors and stay covered by the Hochland content test. Server and tests lanes both built the shared server starter, the server lane's `tests/lib/server.mjs` stays and refuses a pinned owner port.
- Verified. Check, unit, acceptance and the board end-to-end specs green on the merged `main`. The golden replays of every lane, run against the pre-merge `main` and the merged `main`, give identical hashes once the intended changes are normalised (no `rolls.json`, no `rolls` anchor in journal entries, no budget alias `N`, no null severity on finding rows, no `upkeepRisk`, harvest `clans`). The stored draft, the journal input and the round reports list the player's rolls in a different key order, with equal content. The live campaign `hochland-1` repinned without change, and its preview answers exit 3 for the unrolled event probe of the turn.
- Open. The session ended in a controlled way during the UI phase, so UI optimisation, verification and close did not run. Their next step and the findings of the UI design audit wait in `handoff.md`. `bestimmung.js` and `tools/sim/simulate.js` keep their own alive checks, the saved workflow still names `views.js` in its core lane description, the module spec keeps fixed waits until the board exposes a settled event queue, the swap button of an order option has no browser test, and some dead board CSS and labels outside the accepted candidates remain.

### 2026-10-15 corrected board planning and map usability

- Source. Owner request for a fresh optimized playtest and the UI audit of October 4 in `handoff.md`.
- Target. Board camera, planning controls and their browser regressions, [frontend.md](frontend.md) and [playtests.md](playtests.md).
- Result. Known-world fit, readable province names, scoped shortcuts, a canonical research labour row, dismissible in-viewport blockers, retained control focus and explicit empty-turn/withdrawn-roll review. Existing campaign state and world rules remain compatible. Conceptual directions discussed in the chat remain proposals.

### 2026-10-15 integrated campaign-authoring requirements and corrected proposal status

- Source. Owner conversation requesting free world creation, editable drafts, campaign-dependent presentation and an observed chat initialization.
- Target. [new-game-design.md](new-game-design.md), [vision.md](vision.md) and [INDEX.md](INDEX.md).
- Result. Separated owner requirements, exploratory preferences, assistant-created worlds and untested conversation hypotheses. The proposed short-question method remains a design experiment. Inspection of server/newgame.mjs confirms that browser creation still uses world templates. The new chat simulation begins with no selected world sketch or accepted visual style.

### 2026-10-15 corrected the first initialization question after owner feedback

- Source. The owner rejected the bare activity question and requested concrete worldbuilding choices, including atmosphere, colour, beliefs and social organization. Images are permitted where useful.
- Target. [new-game-design.md](new-game-design.md).
- Result. Revised the proposed conversation to offer combinable alternatives and begin with atmosphere. The next chat simulation will test this revised wording. No fictional world details were adopted through this correction.

### 2026-10-15 integrated spoken narrator requirement from the start simulation

- Source. Owner request to hear the offered scenes from a storyteller and retain that feature in the game.
- Target. [new-game-design.md](new-game-design.md).
- Result. Recorded narration as a presentation requirement with voice characteristics and proposed playback controls still open. Board inspection confirmed synthesized cues and ambience only. The local voice check found only an English desktop voice, so no German recording or in-game narration was delivered.

### 2026-10-15 integrated delegated setup and confirmed narrator delivery

- Source. Owner selection of calm, mysterious narration with dry humour, followed by delegation of the starting concept and setup.
- Target. [new-game-design.md](new-game-design.md) and [the prototype setup snapshot](../snapshots/initialization-2026-10-15.md).
- Result. Added a provisional delegated-start path and recorded the fictional setup separately from kernel state. The observer distinguishes authorized defaults from adopted world preferences. The next observation concerns the first player action, so effectiveness remains unassessed.

### 2026-10-15 integrated synthetic initialization walkthroughs and independent reviews

- Source. Owner request for generated answers, subagents and iterative evaluation, followed by start_simulation, start_boundary_review and initialization_observer outputs inspected by the main agent.
- Target. [new-game-design.md](new-game-design.md) and [the source transcripts](../research-artefacts/initialization/synthetic-iterations-2026-10-15.md).
- Result. Revised the method toward an editable draft, explicit change effects, reversible preview and separate start. Recorded failures involving unchosen ships, an unchosen community decision, a missing control comparison and unresolved scarcity. Simulated answers remain generated research material; human acceptance and browser behavior remain untested.

### 2026-10-15 corrected planning entry and board hierarchy

- Source. Owner screenshot and request to improve the actual UI, followed by browser inspection and independent source review.
- Target. Shared home selection, empty-order action, council default and loyalty badge, pending-roll turn styling, responsive camera and [frontend.md](frontend.md), [playtests.md](playtests.md).
- Result. Planning opens the own camp or settlement with context focus. The review exposed the settled labour-warning fallback, which now uses the same route. Selected home remains visible across the narrow breakpoint. Final project and browser suites pass. Wide and narrow states were visually inspected; actual 200-percent zoom remains unverified. The map-first composition and current world tokens are retained.

### 2026-10-15 added an executable community-view experiment

- Source. Owner requests for code-generated runtime graphics and working UI prototypes after comparing community-first concepts.
- Target. Community scene and view, shared board navigation, hidden-map camera lifecycle, [frontend.md](frontend.md#community-prototype) and [new-game-design.md](new-game-design.md).
- Result. An optional community view uses real work assignments and existing context editing, with reversible visual season preview. Independent source review found hidden-map camera loss and narrow council overlap; regression cases cover both corrected paths. Final project and browser suites pass. Wide, winter and narrow labour states were visually inspected; actual 200-percent browser zoom remains unverified. This experiment does not add game mechanics or accept an art style.

### 2026-10-15 separated development preview from community play

- Source. Owner correction that the season should not be selectable in play, unclear work-area values and duplicate planning entry.
- Target. Community view and styles, shared empty-order entry, browser regressions and [frontend.md](frontend.md#community-prototype).
- Result. Normal play follows the campaign season. Visual preview requires explicit debug mode. Work-area counts identify clans; the home entry names its kind; community mode omits the duplicate planning shortcut. CLI reads establish that the selected campaign and save are the fresh Hochland game, not an instantiated free-world draft. Final project and browser suites pass; wide and narrow controls were visually inspected.

### 2026-10-15 connected action budgets to planning and corrected empty results

- Source. Owner requests for clickable action slots, clearer glyphs, an apparently broken kernel disclosure and an account of remaining work; independent candidate audit and browser review checked against source and the running board.
- Target. Concrete planning candidates, the shared action dialog and order controls, slot navigation, dialog focus, world-status empty state, [frontend.md](frontend.md) and [INDEX.md](INDEX.md).
- Result. Empty main/minor slots open matching actions and known destinations without changing the draft. Existing controls retain kernel validation, costs, probes and replacements; occupied slots identify and focus their order. Shared focus restoration now retains target selection, and mobile cards retain their bounds. The empty kernel status has no false disclosure or completion tick; optional DOM nodes no longer render as null. Project and full browser suites pass. Wide and narrow states were visually inspected; actual 200-percent browser zoom remains unverified. The live campaign was inspected without changing its draft. Free-world creation, intent translation, named-save menu entries, agent service integration and spoken narration remain unimplemented product integrations.

### 2026-10-15 reconciled implementation knowledge and retired stale continuation

- Source. Owner request to reconcile README, action instructions, project knowledge and Vault navigation, followed by source audits of the M1 handoff, current code and test cases.
- Target. README, CLAUDE.md, INDEX, the current development plan, milestone evidence, domain and operations documents, owner-feedback states and historical UI observations. The Vault Project Overview and ACTIVE-WORK carry project navigation and remaining work rather than duplicate technical contracts.
- Result. Integrated the incoming material into plan.md, playtests.md and the responsible domain documents, leaving the handoff inbox empty. Retired the obsolete executable complete refactor workflow, whose audit/refactor/merge phases were already integrated; its source remains in Git history. Corrected claims that paths, audio, menus, issue parameters, judge feedback or legacy replay still awaited implementation. Preserved the actual kernel/input gaps, status projection review, product integrations, uncertain UI observations and human acceptance. The old UI audits retain their dates and no longer act as current implementation instructions. Historical journal citations and the earlier Vault design notes remain provenance.
- Verification. Project syntax, unit and acceptance gates pass after reconciliation. All local Markdown file targets and heading fragments in README, CLAUDE.md and knowledge resolve. Independent source review found no lost open requirement. The Vault field, overview and link checks pass. Browser implementation was unchanged in this documentation pass, so its preceding full browser result remains the latest browser evidence. No live-agent run, campaign transition, push or merge was performed.

### 2026-10-16 named saves in the game shell

- Source. The owner requested a complete save/load menu with automatic recovery, preserved planning, documentation and a commit. The existing CLI and HTTP routes already supplied named snapshots and a pre-load backup.
- Target. The shared save dialog, game/start menu entry points and serial draft persistence, with their contracts in [frontend.md](frontend.md), [operations.md](operations.md), [testing.md](testing.md) and [plan.md](plan.md).
- Result. Named saves drain pending and in-flight draft writes. Loading asks for confirmation, retains the displaced plan as an automatic backup and blocks old-page writes until canonical reload. Network or invalid-response uncertainty keeps the page locked for reconciliation. Explicit refusals and failed draft writes preserve local planning for retry. The start screen also exposes recovery for ended campaigns. No owner campaign or world package was changed.
- Verification. The project syntax, unit and acceptance gates and the full browser suite passed. Focused browser cases additionally exercised malformed-response reconciliation and ended-game recovery. Wide and phone-width states with long names were visually inspected, and keyboard access was exercised. Actual 200-percent browser zoom remains unverified because the available browser control did not establish that zoom level.

### 2026-10-16 free realm start with an editable kernel preview

- Source. The owner requested free world and people descriptions, draft editing, a preview and a separate new campaign while retaining existing saves.
- Target. The pure realm compiler, authoring endpoints, start-screen workflow and authored agent context, with contracts in [new-game-design.md](new-game-design.md), [data-contracts.md](data-contracts.md), [frontend.md](frontend.md) and [operations.md](operations.md).
- Result. Descriptions remain verbatim and neutral defaults are explicitly editable. Supported choices compile into an immutable independent package; the real known map, resources, council and goal are previewed without disk writes. Explicit Start invokes CLI new/open, confirms harness activation and opens planning. Persisted start keys recover the same campaign after a lost response or server restart. Reviews corrected accidental template submission, lost edits, mismatched community context, premature navigation, null text and narrow overflow. A reproducible live-connection gap now triggers canonical catch-up on SSE hello. Existing owner campaigns and Hochland content were not changed.
- Verification. Final project syntax, unit and CLI acceptance gates and the full Chrome browser suite pass. Temporary-fixture checks compare existing campaign/save bytes and preview/start identity, exercise failed requests, activation retry and preserved attempt identity after a changed preview. The connection-gap regression fails before its fix and passes afterward. Wide and phone-width previews, including long names and the scrolled start controls, were visually inspected; keyboard operation was exercised. Repository Markdown targets and label JSON resolve. Actual 200-percent browser zoom remains unverified. No live LLM run, world-specific community renderer, arbitrary prose-to-rule translation or narration is claimed.

### 2026-10-16 shared Weltenwerkstatt UI direction

- Source. The owner requested web research, a stronger identity and improvements across the creator and in-game UI. The developer accounts of Beastieball and Victoria 3 and Microsoft UI-context guidance informed the implementation, with sources linked in [frontend.md](frontend.md#art-direction-and-interaction-hierarchy).
- Target. Shared visual tokens, start composition, authored-world folio and actual-map preview, board chrome, council, research and dialogs, with current contracts in [frontend.md](frontend.md), [new-game-design.md](new-game-design.md), [testing.md](testing.md) and [plan.md](plan.md).
- Result. Warm mineral colours, restrained brass, code-drawn landscape motifs and a common type hierarchy connect the surfaces. The creator exposes its steps, groups each description with its name and retains visible primary actions. Invalid fields open their enclosing disclosure. Council actions stay with the full member name. Phones use native path buttons instead of a reduced wheel, preserving selection and pending notes. Visible and accessible path tiers agree on the usable cap and identify held progress. Existing campaign and save data were not changed. The direction remains subject to artistic acceptance.
- Verification. Final project syntax, unit and CLI acceptance gates pass. The full Chrome browser suite passes after the project gate finishes, including creation, retained planning, save recovery, keyboard navigation and mobile research. The concurrent run had intermittent live-refresh timeouts, whose specific cause remains unproven and whose source gaps are recorded in the plan. Independent read-only review rechecked creator validation, step orientation and narrow dialog width. Wide creator, preview and council and narrow layouts were visually inspected. Final compact label fit and tier agreement were checked through Chrome DOM assertions; later screenshot capture with a viewport override failed in the browser tool. The live start was captured successfully at the default viewport. Palette contrast, label JSON and repository Markdown targets/fragments were checked. Actual 200-percent browser zoom remains unverified. No live-agent game, new mechanic or external publication is claimed.

### 2026-10-16 removed background audio and retained finite feedback

- Source. The owner requested complete removal of background music while retaining useful sound in the UI.
- Target. Audio runtime and settings, start-screen activation, viewer controls and labels, with the revised contract in [D25](decisions.md#d25-audio-feedback-without-background-loops) and [frontend.md](frontend.md#product-integration-boundaries).
- Result. Removed the drone, wind loop, recurring bells, world-mood API, ambience channel and volume control. Passive hover stays silent. Finite control, warning, dice, outcome, event and season/end cues remain. Legacy ambience settings are discarded without resetting supported viewer preferences. Campaign and save data are unchanged.
- Verification. Final project syntax, unit and CLI acceptance gates and the complete Chrome browser suite pass. Real Web Audio instrumentation checks source start, finite stop, non-looping playback, ended signals and idle silence on start and board surfaces across settings, visibility and reduced-motion changes. Existing failure feedback, mute, creation and save recovery remain covered. Independent source review found no residual callers. The live page was reloaded and its supported sound controls checked through the browser. Screenshot capture was unavailable in that check. Scheduling was verified without a listening assessment. Repository Markdown links/fragments and label JSON were checked.

### 2026-10-16 refactored live reconciliation and shared input boundaries

- Source. The owner requested a further refactor after the audio cleanup. Independent reviews selected current live-update gaps, unchanged Realm-start retries and duplicated tile validation against the real code and existing plan.
- Target. The browser refresh queue and snapshot publication, additive content fingerprint, creation-attempt identity and shared tile syntax, with contracts in [frontend.md](frontend.md), [architecture.md](architecture.md), [data-contracts.md](data-contracts.md), [new-game-design.md](new-game-design.md), [testing.md](testing.md) and [plan.md](plan.md).
- Result. Live reads are serialized, notifications coalesce and failed reads retry. Visible pages reconcile missed notifications, while unchanged views avoid content reconstruction. Projection/content fingerprints agree before publication. Hidden pages and save/load barriers invalidate in-flight publication, and disposal releases the stream, timer and listeners. Same-turn planning remains intact. Unchanged navigation through descriptions preserves an existing creation attempt after a lost response. Schema and runtime checks share bounded canonical tile keys before proposal-derived geometry. Existing owner campaigns, saves and world packages were not changed.
- Verification. Focused regressions first reproduced the transient-read failure, lost creation-attempt identity and oversized-coordinate acceptance. Queue and boundary unit checks, isolated browser lifecycle/retry cases, the final project syntax, unit and CLI acceptance gate and the complete Chrome browser suite pass. Independent read-only review found no further material source issue. Repository Markdown targets/fragments and label JSON were checked. Simulated notification loss does not establish the cause of the earlier intermittent suite timeouts or reproduce an actual Windows watcher failure. The existing local server was restarted, matching public-view/content fingerprints were checked through read-only HTTP requests and the start screen loaded without recorded browser errors. Numeric region-id bounds, pathological generator configuration and sustained live-agent play remain open.

### 2026-10-16 reset the runtime game library and refactored creation recovery

- Source. The owner explicitly requested deletion of all current saved games and a refactor before testing a new realm. Read-only lifecycle and menu audits identified campaign/snapshot nesting, active selection, retained authoring receipts and per-tab creation recovery.
- Target. The explicit offline CLI reset, shared index schema, start receipts and browser creation cache, with their contracts in [operations.md](operations.md#reset-runtime-games), [data-contracts.md](data-contracts.md), [frontend.md](frontend.md) and [testing.md](testing.md).
- Result. The kernel CLI preflights paths, links, storage entries, locks and run markers before removal. A new library generation invalidates prior ready/reserved start receipts. Pending ids make partially removed campaign directories retryable and disappear on successful completion. The start screen discards old drafts only on a confirmed generation change, preserving unfinished work for empty libraries or unavailable indexes. After verification, the known local server was stopped, the requested current campaigns and their nested saves were removed through the CLI, and the server was restarted. Read-only checks confirmed an empty canonical library and no active or remaining previous campaign folders. World packages, authoring receipts, viewer preferences and protected legacy owner files remain outside the deletion scope.
- Verification. Regression cases reproduced stale start recovery, partial filesystem removal and cache loss before their fixes. Focused CLI, server and creator cases pass, including the actual generated index against its schema. Final project syntax, unit and CLI acceptance gates and the complete Chrome browser suite pass. Independent source review rechecked the corrected paths without further material findings. Markdown targets/fragments and language-label key sets were checked. The live blank start was visually inspected and shows disabled Continue without recorded browser errors. No live-agent play, general concurrent-delete API, push or external publication is claimed.

### 2026-10-16 made realm initialization a shared chat workshop

- Source. The owner defined the existing AI harness chat as the place for dynamic story and rule building, with the browser beside it supporting that work. The primary browser text form did not fit this interaction model.
- Target. Shared authoring storage and publication helper, the companion start screen, explicit preview/start integration and recovery, with contracts in [new-game-design.md](new-game-design.md), [operations.md](operations.md#chat-led-realm-initialization), [data-contracts.md](data-contracts.md#chat-workshops) and [frontend.md](frontend.md).
- Result. The start screen copies a rooted prompt for the current workshop. The existing chat can read supported choices and publish confirmed drafts, open questions and unimplemented rule ideas. The browser follows those revisions and separates fiction, supported mechanics and unresolved work. Preview requires resolved notes; explicit Start freezes the exact reviewed draft and uses the existing kernel creation path. Revision and library-generation checks prevent stale publication and start. A separate manual draft and package starts remain available. An uncertain start preserves its immutable retry identity across reloads. A newer unfrozen revision safely releases an attempt whose reservation could not have succeeded.
- Verification. Final project syntax, unit and CLI acceptance gates and the complete Chrome browser suite pass. Focused regressions cover real helper publications, early questions without a draft, unsupported-rule blockers, hidden/stale reads, exact preview/start, response loss before and after reservation, manual-draft preservation, keyboard access and narrow layouts. Independent source review found no further material code issue after the retry corrections. Repository Markdown targets/fragments, strict UTF-8 and language-label key sets were checked. The live copy action succeeded; an isolated temporary workshop showed the published draft and separate unresolved notes in wide and narrow views. The owner library remains empty, with only an empty authoring workshop created for the real starting prompt. Conversation quality, arbitrary new mechanics and live-agent play are not established by these checks.

### 2026-10-16 recomposed the chat entry as a visual world workshop

- Source. The owner rejected the flat chat-entry design. A read-only composition review found that the primary flow inherited an oversized title and paragraph spacing while its existing imagery remained in the secondary form.
- Target. Chat workshop rendering, scoped shell composition, authoring-study tokens, static SVG art and localized copy, with the retained boundaries and task hierarchy in [frontend.md](frontend.md#chat-workshop-composition).
- Result. A compact title and action area lead into a layered code-drawn landscape study. Confirmed world prose, community and supported mechanical choices share that surface; unresolved questions and rule ideas remain separate. Before publication the study stays explicitly unformed. It never represents the generated map. The copy action stays in the initial phone viewport. Clipboard failure focuses the selectable prompt even after a populated draft, and the secondary form action explicitly identifies its independent draft. The publication, generation, preview and start contracts remain unchanged.
- Verification. Final project syntax, unit and CLI acceptance gates and the complete Chrome browser suite pass. The initial browser invocation could not launch the absent bundled Chromium; the documented installed-Chrome configuration completed the full suite. Added checks cover the initial narrow action position and focused fallback after published content and unresolved notes. Independent source review found the form label and distant fallback, then rechecked their corrections. Studio text contrast was calculated from the actual tokens. Empty and populated long-name states, the community, facts and unresolved notes were visually inspected at the default and phone-width layouts. A browser zoom shortcut produced no measurable change, so actual 200-percent zoom remains unverified. The owner library remains empty. Artistic acceptance and a rendering vocabulary for arbitrary worlds remain open.

### 2026-10-16 reconciled the session close and retained the new UI critique

- Source. The owner requested a controlled close, current knowledge documents, a commit and push, then asked about redundancy and generic AI-interface elements in the studio screenshot.
- Target. The action-layer definition, knowledge index, vision, new-game operations, world-package description and the frontend/plan/playtest routing. The Vault Project Overview and ACTIVE-WORK retain their navigation and operational roles.
- Result. Entry documents now identify the existing harness chat and companion board, the implemented publication/preview/start flow and the separate manual draft. Hochland is identified as the versioned source package alongside private compiled realms. Historical audio inspection is distinguished from the current finite-cue contract. The latest UI concerns and compact pre-draft proposal remain explicit review work, without another interface change or artistic acceptance. The handoff inbox remains empty because these findings have been integrated into their maintained documents.
- Verification. The unchanged code baseline retains its completed project and full installed-Chrome browser gates. The project gate was repeated for the close. Current Markdown links and UTF-8 were checked before commit. Private runtime data and the owner's untracked design/save material remain outside publication.

### 2026-10-16 implemented the approved compact pre-draft entry

- Source. The owner approved the compact copy/status entry, removal of repeated instructions and the large world surface only after a shared draft, followed by tests, commit and push.
- Target. Workshop rendering and presentation notices, scoped shell layout, retired empty-study art and labels, with the current contract in [frontend.md](frontend.md#chat-workshop-composition) and coverage in [testing.md](testing.md#chat-workshop-coverage).
- Result. The empty entry has one copy action, a factual waiting status and a short process line. Copy success replaces the status; authoritative publication removes stale feedback, and start/recovery messages retain precedence. A loaded shared draft reveals the studio. Early questions and rule ideas remain visible without one. Clipboard fallback and the independent form keep their existing paths. The narrow shell now gives its menu an automatic row, preventing unused page height from expanding header gaps. Server, kernel and start identity contracts are unchanged.
- Verification. Project syntax, unit and CLI acceptance gates and the complete installed-Chrome browser suite pass. The affected start, workshop and shell cases were repeated after the narrow header correction and pass. Regression assertions cover no surface before publication, after copy, with early questions and after reload, replacement feedback, published content, retry identity, manual independence and focused fallback. The initial expanded keyboard check incorrectly read its page global after reload; it now checks copied bytes before reload and restored compact state afterward. Independent source review found no remaining material code issue. Empty, copied and published states were visually inspected at default and phone widths using an isolated draft; no owner campaign was created. Actual 200-percent browser zoom and broader artistic acceptance remain unverified.

### 2026-10-17 verified the authored-realm save/load roundtrip

- Source. Developer assignment REALMCRAFT-ROUNDTRIP-2026-10-17, bounded to the existing local creation and persistence flow with synthetic test data.
- Target. `tests/e2e/realm-workshop.spec.mjs`, [testing.md](testing.md#chat-workshop-coverage), [operations.md](operations.md#local-roundtrip-playtest) and [plan.md](plan.md).
- Result. A continuous desktop/phone regression connects helper-published revisions, actual preview, explicit start, native action/probe planning, save, restore, reload and automatic-backup recovery. Complete drafts and authored identity are compared through the actual server/CLI paths. The scoped check required no production behavior change. The shared playtest procedure remains distinct from observed human worldbuilding, a live agent turn and artistic acceptance.
- Verification. The project syntax/unit/CLI gate and complete installed-Chrome browser suite pass. The new continuous case passes at desktop and phone widths. Its saved and restored screenshots were inspected, and a separate isolated synthetic workshop was opened through the real browser into its kernel preview for the shared trial. No live owner campaign or model service was used. Human gameplay and artistic acceptance remain open.

### 2026-10-17 season planning candidate 0.2.0

- Source. REALMCRAFT-PLAYABLE-INCREMENT-2026-10-17 selected the existing planning and continuation journey. Current code and regressions determined the implementation.
- Integration. Added the kernel-backed Season plan, previous-season own resource recap, shared labour work-area validation, package-derived application version and an opt-in offline continuation confined to dedicated temporary roots. The normal harness and campaign schema retain their existing versions and behavior.
- Correction. Validation of inherited allocations would have blocked an existing midgame fixture through a rival's historical salt work. Explicit edits are validated while inherited assignments retain their semantics and remain repairable. An independent review found eager root resolution blocking ordinary startup, which was corrected and covered. The demo child refuses planning and stale expected state before it can auto-roll.
- Evidence. Focused kernel/server regressions and desktop/phone browser journeys exercise two seasons and full draft restoration. The complete project and browser gates, visual inspection and their limits are recorded in testing.md. The dedicated fallback test is separate from real LLM play and human acceptance. No owner campaign, Vault document, push, merge or release belongs to this increment.

### 2026-10-17 readiness and assessment route

- Source. REALMCRAFT-READINESS-2026-10-17 requested reconciliation of the delivered candidate with the earlier operator record, a playable assessment route and checked recovery within the existing scope.
- Result. Rechecked the local 0.2.0 delivery, prepared a separate opening campaign and named save, confirmed the save in the Load UI, and repeated the desktop/phone authoring and season-restoration journeys. Operations now carries the guided assessment route. The stale labour-validation backlog row is corrected.
- Boundary. No new runtime defect was reproduced in that route, and no mechanic, provider or external LLM run was added. The outside-vault session leaves the operator document and shared control sources unchanged and supplies their concrete reconciliation to coordination. Human gameplay and artistic acceptance remain open.

### 2026-10-17 concretized chat-led initialization and conversational control mechanic

- Source. Owner refinement during a live initialization run, establishing the harness chat's game-master system-prompt style and conversational control functions as an integral game mechanic.
- Target. `engine/harness/workshop.js`, `.claude/commands/partie.md`, `tests/unit/workshop.test.js`, `CLAUDE.md`, [vision.md](vision.md), [new-game-design.md](new-game-design.md), [operations.md](operations.md), [agents-harness.md](agents-harness.md), [frontend.md](frontend.md) and [plan.md](plan.md).
- Result. Concretized the copied workshop prompt and game-master procedure around a pure Markdown layout without fenced code blocks or bullet lists (`### REALMCRAFT v0.2.0` during discovery and `### REALMCRAFT v0.2.0 · <World Name>` once named, browser sync status line, `>` scene impulse, and `####` option subheadings with short paragraphs and bold key terms). `realm-workshop.mjs` runs silently in the background without exposing internal enum keys, JSON paths or revision numbers. The two-stage diagnostic funnel (`draft: null` with open `questions` before a derived `draft`) progresses from general concepts (core conflict and drive, community organization and movement) to story-concrete setting elements at the end (science fiction, fantasy, historical or real-world, or custom setting). Every step closes with the conversational control set covering direct selection (`Direktwahl`), combination (`Verbinden`), custom concepts (`Eigenes Konzept`), and curated synthesis or perspective shift (`Synthese-Modus` for coherent/professional combinations, high-tension combinations or unconventional new perspectives).

### 2026-10-17 anchored continuous harness-led season curation, live draft synchronization and labour reallocation hints

- Source. Live playthrough of an authored realm from initialization through season planning (`planning`) and turn resolution (`/zug`), observing the division of labour between the AI harness and the browser companion.
- Target. `.claude/commands/partie.md`, `.claude/commands/zug.md`, `CLAUDE.md`, `server/`, `spielbrett/`, [new-game-design.md](new-game-design.md), [agents-harness.md](agents-harness.md), [operations.md](operations.md), [frontend.md](frontend.md) and [plan.md](plan.md).
- Result. Established the AI harness as the primary conversational control deck across both world initialization and active season planning (`planning`), while the browser UI serves as the visual perception and observation companion reflecting map, forecasts and world progression in real time. Instead of leaving the player alone in `planning` to search through browser menus for main and minor actions, the game master uses fast subagents and kernel `preview` / catalogue reads to curate concrete Season Action Packages (combining 1 main action, up to 2 minor actions, clan labour allocation and research) in the unified `### REALMCRAFT v0.2.0 · <World Name>` pure Markdown layout with the four `Steuerungs-Modi` (`Direktwahl`, `Verbinden`, `Eigenes Konzept / freie Intention`, `Synthese-Modus`). When the player chooses or describes their move in chat, the game master writes the draft through `node engine/cli.mjs preview --as <player> --draft <file> --campaign <cid> --json` and records rolls through `node engine/cli.mjs roll`, while live `draft` SSE events synchronize `drafts/<player>.json` immediately to the open browser board. Added `board.labour.full-hint` when all clans (`core`) are assigned so disabled `+` buttons explain that another work area must be reduced first.

### 2026-10-17 implemented five-pass cartography, instrument HUD, riverlands diorama and vertical Weltenstrom visualization

- Source. Owner requests for a professional cartographic strategy aesthetic and a unified vertical information visualization without dashboard cards, prose blocks or percentage bars, followed by refactoring and knowledge curation.
- Target. `engine/creation/realm.js`, `spielbrett/css/tokens.css`, `spielbrett/css/brett.css`, `spielbrett/css/rat-leiste.css`, `spielbrett/css/strom.css`, `spielbrett/strom.html`, `spielbrett/js/strom.js`, `spielbrett/js/dom.js`, `spielbrett/js/main.js`, `spielbrett/js/map/renderer.js`, `spielbrett/js/map/terrain.js`, `spielbrett/js/community/scene.js`, `spielbrett/js/community/view.js`, `spielbrett/js/ui/leiste.js`, `spielbrett/js/ui/pfade.js`, `spielbrett/labels/`, [design.md](design.md), [frontend.md](frontend.md), [INDEX.md](INDEX.md), [plan.md](plan.md) and `CLAUDE.md`.
- Result. Replaced the blurred hex fill and double-stroked borders on the Canvas 2D map with a five-pass procedural cartographic renderer (crisp seeded hex fills, directional northwest-to-southeast relief shading, coastline double-ripples and wetland water mirrors, tapered hydraulic rivers with bank casings, and multi-layered vector terrain motifs) plus single-stroke province boundaries and tracked italic serif labels. Refined the HUD into a scroll-free three-zone turn dock that collapses duplicate `research.assign` titles when `#budget` already displays the research pill, framed council members as brass-rimmed medallions with non-overlapping probe lead and loyalty badges, synchronized campaign language on load, and added landscape-specific German and English toponym pools (`riverlands`, `highlands`, `drylands`) in `engine/creation/realm.js`. Extended the code-drawn community scene (`js/community/scene.js`, `js/community/view.js`) to support `riverlands` delta settlements alongside `highlands`. Added `spielbrett/strom.html` (`js/strom.js`, `css/strom.css`) as a seven-stratum vertical visual scroll (`Weltenstrom`) combining celestial calendar, settlement diorama with Isotype clan labour controls, alluvial resource Sankey streams, topographic map with floating action sigils, council loyalty scales and destiny milestone rings, an organic practice-root-to-crown knowledge graph, and a multi-turn stratigraphic timeline with 1d10 die glyphs. Consolidated shared SVG creation (`svg` in `js/dom.js`) and localized all new board and stream labels across German and English.
- Verification. Project syntax, unit (`tests/unit/spielbrett-i18n.test.js`, `tests/unit/creation-realm.test.js`, `tests/unit/spielbrett-map.test.js`, `tests/unit/spielbrett-ui.test.js`), acceptance and installed-Chrome Playwright E2E checks (`tests/e2e/community.spec.mjs`, `tests/e2e/planning-entry.spec.mjs`) pass. Both `/spielbrett/` and `/spielbrett/strom.html` were visually inspected on the live 3-turn Riverlands campaign. Artistic acceptance remains with the owner.

### 2026-10-17 closed kernel boundary items, completed drylands diorama and made Weltenstrom self-contained

- Source. Owner orchestration request to complete the remaining technical publication items across parallel subagent lanes (kernel & schema boundaries, drylands community diorama, and self-contained Weltenstrom gameplay).
- Target. `engine/harness/tasks.js`, `engine/harness/ingest.js`, `engine/harness/status.js`, `engine/schemas/campaign.js`, `engine/schemas/world.js`, `server/campaigns.mjs`, `spielbrett/js/community/scene.js`, `spielbrett/js/community/view.js`, `spielbrett/js/strom.js`, `spielbrett/css/strom.css`, `spielbrett/labels/`, `tests/unit/`, `tests/e2e/weltenstrom.spec.mjs`, [plan.md](plan.md), [design.md](design.md), [frontend.md](frontend.md) and `CLAUDE.md`.
- Result. Exposed `effectiveCost` (via `researchCost`) alongside base `cost` on achievement candidates in research, rival and judge task contexts (`engine/harness/tasks.js`, `engine/schemas/campaign.js`). Prevented refused destiny library residue in `engine/harness/ingest.js` by rolling back newly added `library.destinies` entries when `offerDestiny` refuses a proposed `bestimmung`. Added optional non-negative integer `collapseCore` to `tuning` in `engine/schemas/world.js`. Added `projectStatus(status, viewerId)` in `engine/harness/status.js` and wired it into `server/campaigns.mjs` so player-scoped `/api/campaigns/:cid/status` and SSE `status` events redact foreign people proposal details and unshown judge findings. Extended the Canvas 2D community diorama (`spielbrett/js/community/scene.js`, `spielbrett/js/community/view.js`) with seasonal `drylands` palettes, flat-topped sandstone mesas, shimmering salt pans, sunken oasis cisterns, wind-tower (`badgir`) dwellings/nomad pavilions and acacia scrub so `CommunityView.supported()` covers all three canonical landscapes (`highlands`, `riverlands`, `drylands`). Made `spielbrett/strom.html` (`spielbrett/js/strom.js`) self-contained for rolling pending 1d10 order probes (`[data-strom-roll-order]`), rolling the world event (`#strom-weltwurf`) and sealing/advancing the season (`#strom-zug-siegel`, with automatic `server.continueDemo` in offline demo mode).
- Verification. All 1,732 unit tests and 78 acceptance tests pass (`npm test`), and the installed-Chrome Playwright E2E checks (`tests/e2e/weltenstrom.spec.mjs`, `tests/e2e/community.spec.mjs`, `tests/e2e/planning-entry.spec.mjs`) pass. Artistic acceptance and a multi-turn run with real LLM agents remain open.


### 2026-10-17 reconciled current documentation and prototype boundaries

- Source. The owner's request to update and curate the current project, checked against the main branch, source files and fresh project and focused browser gates.
- Result. Corrected obsolete Hochland-only community and unsupported-collapse statements, indexed the alternative studio renderers, documented their routes and shared-state boundary, condensed the completed readiness task into linked evidence, and retained unresolved spatial and trade-identifier boundaries. Source inspection found automatic first-option selection for unanswered studio events, now recorded as a corrective task rather than accepted player behavior.
- Verification. `npm test` and the installed-Chrome default Weltenstrom browser case pass. Existing local server metadata reports 0.2.0 in offline demo mode. Neither that response nor the scripted checks establish backend revision identity, complete alternative-view coverage, human acceptance or real LLM play. Parallel source and design work remains outside this documentation commit. Vault files and private campaigns remain unchanged.

### 2026-10-17 specified the round dial and corrected studio dice and seal

- Source. The owner's idea that one round closes a circle, with four quadrants that fill clockwise and carry the whole state of a season, and the request to record it as project knowledge before a critical review.
- Target. `spielbrett/js/prototypen.js`, `spielbrett/js/strom.js`, `tests/e2e/weltenstrom.spec.mjs`, [design.md](design.md), [frontend.md](frontend.md), [testing.md](testing.md), [plan.md](plan.md) and [INDEX.md](INDEX.md).
- Result. Specified the Astrolabium as a round dial over the four decision steps of `planning`, with the seal at twelve o'clock standing for the step into `resolving`. Its quadrant fills and clock hand are now counts from the projection and preview (assigned clans, used action slots, research target, completed rolls) instead of tuned weights. Replaced the six-sided pip glyph on every studio surface with one shared d10 glyph showing the raw face, because the kernel rolls 1d10. Removed the studio's automatic first-option answer to pending choices. An unanswered choice now blocks the seal and hands over to the main board.
- Verification. Syntax and label completeness checks pass. The board browser specs pass in installed Chrome, including the new raw-face assertion and the pending-choice case, which fails against the former behaviour. The three alternative renderers were inspected visually on the live Riverlands campaign and have no browser case of their own. Artistic acceptance remains with the owner.

### 2026-11-10 reconciled the plan with the repository state

- Source. A maintenance pass over the owner's repositories, checked against Git and the test suite.
- Result. Corrected the [plan](plan.md#owner-decisions-and-preserved-material), which still called `design/` and `schwarzkaemme/` untracked although commit `27253dd` of 2026-10-31 secured them, and named the remaining local branches, the stash and the absent `realmcraft-spieltest` worktree. `main` matches `origin/main` apart from this commit.
- Verification. `npm test` passes (check, unit and acceptance suites). The repository is public and GitHub Pages serves the root of `main`, so `knowledge/`, `CLAUDE.md` and the design screenshots are reachable on the published site. Whether that stays so is an owner decision.

### 2026-11-14 dissolved the handoff file into the journal

- Source. Owner decision of 2026-11-14 that a Promptotyping repository no longer keeps `knowledge/handoff.md`.
- Result. The handoff file held no open point, so nothing was carried over and `## Open` reads `Nothing open.`. The file is removed, and the action layer, README, index and plan no longer name it. Earlier entries keep their links to it as history.


### 2026-11-19 corrected studio planning integrity and phone module access

- Trigger. The owner's active goal of finishing an enjoyable game, checked against the current source and the earlier studio review findings.
- Found. Studio rendering overwrote canonical probe identifiers, losing withdrawal evidence. Alternative renderers used absent order and milestone fields. The round dial had no withdrawal control for non-spatial main actions, and phone navigation intercepted the military module control.
- Decided. Keep the existing game rules and composition, derive display probes at the shared adapter boundary, resolve all objects at a target tile and retain keyboard focus. Separate the phone control rows. Capture the save test's response body before navigation instead of changing working save logic.
- Changed. Studio renderers, adapter, narrow toolbar placement, unit and browser regressions, frontend/design contracts and the development plan.
- Evidence. The original studio identifier and missing main-action withdrawal cases fail before their fixes and pass afterward. The complete project gate and installed-Chrome browser suite pass. Independent code review found and rechecked the camp-target and duplicate-keyboard-handler corrections. Manual browser inspection confirmed the main-action withdrawal and narrow military access. A separate temporary campaign has the named opening save verified through the CLI and visible Load dialog. The explicit Pages file allowlist was assembled in a temporary directory and checked for excluded internal and private paths.
- Remaining. The fresh screenshot reader recognized community management but could not explain several action and research labels or symbols. The round dial remains too small on a phone. These findings remain in [plan.md](plan.md#current-ui-review). Neither technical tests nor fallback play establish a finished, enjoyable game or human artistic acceptance.
