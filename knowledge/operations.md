---
title: Operations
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
related: [agents-harness, architecture, world-packages, testing]
---

# Operations

Start in the portal gallery and copy the [common start prompt](#common-harness-start-prompt) into the player's AI harness. A portable game continues in the chat and its Realm Document. Local campaign commands run in the repository root with Node 21 or later. Every write to a campaign goes through `node engine/cli.mjs`, and nothing under `campaigns/` is edited by hand.

## Start the server

```sh
npm run serve                 # http://localhost:4173
PORT=4200 node serve.mjs      # another port (Git Bash)
$env:PORT=4200; node serve.mjs   # PowerShell
```

The start screen at `http://localhost:<port>/spielbrett/` opens the portal gallery. Use its game menu to continue a game. The seasonal simulation inspector remains available at `/spielbrett/?inspector=1`. A specific campaign opens at `/spielbrett/?campaign=<cid>`, with the optional code-drawn community surface at `&ansicht=gemeinschaft`. The World and Community controls switch surfaces without creating or advancing a campaign. The season preview requires `&debug=1` and changes the illustration only. Fixture campaigns for looking at the board without a live game come from `node tests/fixtures/spielbrett/build-module.mjs --keep`, which prints the temporary root it wrote. `REALMCRAFT_ROOT=<root> PORT=<port> node serve.mjs` then serves them at `?campaign=module` and `?campaign=agenten` ([frontend.md](frontend.md)). The server binds to 127.0.0.1 unless `HOST` says otherwise and serves campaigns from `<REALMCRAFT_ROOT or repository>/campaigns/`. It pushes campaign changes over server-sent events. Code changes reach an open page only after a reload in the browser.

The optional visualization studio opens at `/spielbrett/strom.html?campaign=<cid>`. Its tabs select Weltenstrom, Astrolabium, Naturgemälde or Kräfte-Webstuhl; direct links add `&proto=astrolabium`, `&proto=naturgemaelde` or `&proto=webstuhl`. These are experimental views of the same campaign. Use the main board for explicit pending-event decisions while the automatic-first-option behavior in the studio remains open ([frontend.md](frontend.md#visualization-prototypes)). A running server can retain previously imported backend code after source changes. Restart the intended server explicitly when testing an updated backend, preserving its campaign root. A page reload alone updates frontend assets.

## Start a game master session

Start Claude Code in the repository on Opus. The commands set their model themselves.

- `/partie` lists the campaigns of `campaigns/index.json`, newest first, or the worlds under `welten/` when there is none.
- `/partie neu <world> <seed> <template> <cid>` creates a campaign, for example `/partie neu hochland 48213 bergnomaden hochland-2`.
- `/partie <cid>` shows season, phase, stocks, meters, clans, open rolls and tasks of a campaign and says how to continue.

## New game

In the gallery, select a portal or begin with an original sentence. Use [Running a portal scene](#running-a-portal-scene) for free play. When founding a local seasonal campaign through the workshop, develop the world, community and supported choices in the harness chat. Before publication, the entry stays compact with a copy button and changing status. The large companion studio appears only after a shared draft is loaded; open questions and unimplemented rule ideas remain separately visible even without a draft. Resolve those notes before Review start opens the actual known map, starting resources, council and goal. The landscape study is schematic. The [chat-led initialization procedure](#chat-led-realm-initialization) defines the helper and shared-draft boundary.

The separate form action opens its own draft. Describe the world and people, create a draft with neutral editable defaults, then edit names, landscape, way of life, strength, weakness and goal. Council, neighbour, seed and narrative language remain under further options. Back preserves that draft, while editing invalidates its preview. Optional per-tab storage resumes editing after reload.

Confirming the seasonal workshop preview installs the immutable package under `<root>/welten/realm-<hash>/` and creates a separate `realm-<uuid>` campaign through CLI `new` and `open`. It opens directly in planning, using validated pool content. The browser selects this campaign for the external harness before navigating. A failed selection stays on the preview and offers retry. Existing campaigns and saved drafts are unchanged.

A repeated start with the same key and accepted draft returns the same campaign, including after a lost response or server restart. A completed receipt can recover that campaign after a compiler update. An interrupted CLI creation that never wrote its world lock is reported as incomplete and is never overwritten. Preserve `<root>/authoring/receipts/`, the authored package and campaign together for recovery. A save snapshot alone does not export its world package.

From the terminal the CLI creates a campaign directly.

```sh
node engine/cli.mjs new hochland --seed 48213 --as bergnomaden --id hochland-2 --json
```

`--as` names the player template from `welten/<world>/regeln.json` (Bergnomaden, Schädelklan or Talbund in Hochland). Campaign ids match `^[a-z][a-z0-9-]{1,40}$`. The new campaign starts in turn 0 in phase `agents` with its first tasks written. The first `/zug` runs phase B of turn 0 and opens the planning. Without agents, `node engine/cli.mjs open --campaign <cid>` opens the planning directly. The seasonal inspector can also start a package campaign through the server ([decisions.md](decisions.md), D18). Its setup offers existing templates, rivals, difficulty, narrative language and seed.

## Play a turn

The following steps advance one season in a strategy campaign. A free scene uses [its own turn and revision](#running-a-portal-scene).

1. Curate and plan the season (`planning`). Instead of leaving the player alone to hunt through browser menus for main and minor actions, the game master uses fast subagents and kernel `preview` / catalogue reads to curate two or three concrete Season Action Packages (each combining 1 main action, up to 2 minor actions, clan labour allocation and research) in the unified `### REALMCRAFT v0.2.0 · <World Name>` pure Markdown layout with the four `Steuerungs-Modi` (`Direktwahl`, `Verbinden`, `Eigenes Konzept / freie Intention`, `Synthese-Modus`). When the player chooses a package, combines elements or describes a free intention in chat, the game master writes the draft through `node engine/cli.mjs preview --as <player> --draft <file> --campaign <cid> --json` and records 1d10 rolls through `node engine/cli.mjs roll <probeId> <1-10> --campaign <cid> --json`. The server's `draft` SSE event immediately updates `drafts/<player>.json` on the open browser board. The player can also inspect or adjust clans, action slots, research, council actions and rolls directly in the board, where `board.labour.full-hint` explains disabled `+` buttons whenever all clans (`core`) are assigned and the blocker summary next to "Zug beenden" lists anything still preventing sealing.
2. Seal the season. Confirming the completed plan in chat (`node engine/cli.mjs seal --campaign <cid> --json`) or clicking "Zug beenden" in the board moves the campaign to `resolving`.
3. Resolve the turn (`/zug`). The game master presents leftover severe judge findings, runs the world agent, resolves the season, runs research, council, rivals and chronicler in parallel, ingests their proposals, opens the next `planning` phase, starts the judges in the background, and delivers the resolved season report together with the next season's curated Season Action Packages ([agents-harness.md](agents-harness.md)).
4. Observe and continue. While phase B agents work or after `open`, their accepted proposals and updated forecasts appear on the companion board in real time.

## Inspect

```sh
node engine/cli.mjs status --campaign <cid> --json        # phase, turn, season, stocks, open probes, tasks
node engine/cli.mjs preview --as <people> --campaign <cid> --json
node engine/cli.mjs tasks --campaign <cid> --json
node engine/cli.mjs replay --campaign <cid>                # full proof of the campaign
node engine/cli.mjs validate welten/hochland               # world package
node engine/cli.mjs budget <file>                          # budget breakdown of a development or card
```

Exit codes of the CLI are 0 ok, 1 internal error, 2 rejected or invalid, 3 missing input (roll, file, campaign), 4 phase, revision, world or tamper conflict and 5 replay mismatch.

## Repin after a world change

A changed world package (a new label, a content fix, tuning) blocks every transition of a campaign pinned to the old hash with `cli.world_drift` and exit 4. After checking that the change is intended:

```sh
node engine/cli.mjs repin --campaign <cid> --json
```

`repin` validates the package, refuses during `resolving`, records `campaign.repin` with source `player`, updates `world.lock.json`, writes an anchor under `anchors/` from which `replay` starts, and answers `changed: false` when nothing changed.

## Save and load

Saving and loading work in phase planning while no `/zug` run is active. A load also works after the campaign has ended.

```sh
node engine/cli.mjs save --name "Vor dem Winter" --campaign <cid> --json   # -> save.slot, e.g. save-37
node engine/cli.mjs saves --campaign <cid> --json                          # manifests, newest first
node engine/cli.mjs load --slot save-37 --campaign <cid> --json            # -> autosave names the replaced files
```

A load restores the save in place and keeps the files it replaces as `autosave-<rev>`, so loading that slot undoes the load. A save made under another world package restores into the drift state and needs `repin` before the next transition. The dev server exposes the same commands through `GET` and `POST /api/campaigns/<cid>/saves` and `POST /api/campaigns/<cid>/load` ([data-contracts.md](data-contracts.md)). The board uses them from Save and Load in the game menu and from Saved games beside a campaign on the start screen. Saves stay under `campaigns/<cid>/saves/` and are deleted with the campaign folder. Agents never read them.

The save dialog takes a name and lists the resulting snapshot with its season and date. Loading requires a separate confirmation and then reloads the canonical board, preserving the chosen map/community surface and UI language. Automatic backups appear in the same list and can undo a load. Save is available only while playing in planning; Load also accepts ended campaigns. A running harness turn remains a server-side refusal.

The board serializes draft writes and flushes the latest local plan before creating a snapshot, restoring one or leaving through the game menu. A failed draft write stops the operation and retains local changes for retry. While a successful load replaces the state, the old page cannot send another draft write. Closing or refreshing a page with an unsaved draft triggers the browser’s standard warning where supported.


A load whose response is lost or invalid remains locked because the server may already have restored the snapshot. The dialog offers a canonical reload before further planning. An explicit server refusal keeps the local draft available for correction and retry.

## Chat-led realm initialization

For a local seasonal game, open the companion workshop associated with the portal or founding sentence and use its workshop prompt. Paste it into the existing AI harness chat that has repository and filesystem access. The prompt identifies the shared workshop and its runtime root and anchors the game-master and storyteller delivery (calm, precise, slightly mysterious with dry humour) and the end-of-step conversational control modes (`Direktwahl`, `Verbinden`, `Eigenes Konzept`, and `Synthese-Modus` for a coherent combination, high-tension combination or new perspectives) as part of the game mechanic. The chat first leads a two- or three-step diagnostic sequence from general concepts (core tension, agency, social and spatial organization) to story-specific setting elements (asking at the end of the sequence whether the setting is science fiction, fantasy, historical/real-world or another custom setting) while keeping `draft: null` and publishing the open diagnostic prompts in `questions`, translates diegetic choices into the workshop packet quietly in the background without exposing internal enum keys, JSON field paths or revision numbers in prose, and then derives and publishes the complete `draft` so the browser companion view opens. The browser follows that work without a reload. It cannot read the chat itself.

The helper is tools/harness/realm-workshop.mjs. Its commands print structured JSON. Use the exact id, root and generation from the copied prompt.

```sh
node tools/harness/realm-workshop.mjs read --id <uuid> --root <runtime-root>
node tools/harness/realm-workshop.mjs schema --id <uuid> --root <runtime-root>
node tools/harness/realm-workshop.mjs publish --id <uuid> --root <runtime-root> --file <packet.json> --expect-rev <revision> --generation <token-or-legacy>
```

A publication contains draft, questions and ruleIdeas. Read schema for the existing creation draft and allowed choices. The schema output is a shape example whose placeholders must be replaced through the conversation; use `draft: null` while the diagnostic conversation is still discovering the world. Read before writing, publish confirmed changes and reread after a revision conflict. Preserve alternatives in the conversation. These writes affect private authoring data and create no campaign. Gameplay workers do not initialize a realm.

The board shows open questions and rule ideas as unresolved. Clear them through a player decision before reviewing the start. Unsupported mechanics need their own implementation task. After the real preview, the player explicitly starts the reviewed snapshot in the browser. The workshop freezes while that start is pending and supports the same start key after a lost response. Completed or uncertain starts are recovered instead of republished. Manual form editing and package/template starts remain available.

## Local roundtrip playtest

Run development playtests on an isolated temporary `REALMCRAFT_ROOT` and a free loopback port, using the existing server helper. Publish explicitly synthetic world/community data with the workshop helper above. The owner campaign root and reserved server ports remain untouched. The Developer role performs this fixture check. Live player choices remain with the player.

1. Read the shared draft, open the real preview and check the world and community names. A preview creates no campaign. After any published revision, review again before Start.
2. Start explicitly. Plan Explore through a minor action slot, roll in the fixture's probe dialog and choose Add to orders. Saving retains the planned order for later resolution.
3. Save the plan under a recognizable name. Withdraw its Explore order, then load the named snapshot and confirm the displayed name. The original order and its recorded roll return.
4. Reload the board and verify that the restored plan remains. In Load, choose the automatic backup to recover the displaced plan. Both loads retain the same authored campaign and create recovery snapshots.

The browser regression in [testing.md](testing.md#chat-workshop-coverage) checks this sequence. An agent-operated fixture run is separate from the owner's own playtest. A shared trial can start at the prepared draft and repeat these actions without ending a season or calling a model service.

## Reset runtime games

Stop the dev server and every harness writer before resetting the runtime game library. This maintenance operation permanently removes current campaigns together with their named saves, automatic backups, drafts and staged restores.

```sh
node engine/cli.mjs reset --all --offline --json
```

Both flags are required. The CLI validates all resolved paths and campaign layouts before deletion, refuses symbolic links, junctions, unknown storage entries, held locks and active or unreadable run markers, then publishes an empty index with a new library generation and clears the active selection. Existing world packages and authoring receipts remain. Legacy owner material outside campaigns, including savegame.json, schwarzkaemme/ and design/, is outside this command.

Restart the server and reload the start menu afterward. A confirmed generation change clears the old per-tab Realm draft and start attempt while retaining language, audio and accessibility preferences. Old ready or reserved start receipts cannot recreate games from the earlier generation. A missing notification or failed index read does not discard an unfinished draft.

The command is offline maintenance. Its locks do not make deletion safe against arbitrary live campaign writers. A filesystem failure can leave some directories in place after invalidation. The refusal reports deleted, remaining and any published generation so the remaining storage can be inspected before repeating the reset. Validated pending ids remain in index.resetPending until completion, so a repeat can finish a campaign directory whose state files were already removed. Unlisted unknown directories still refuse the operation. Removal across several directories is not atomic.

## Recovery

| Symptom | Meaning | Action |
|---|---|---|
| exit 4 with `tamper` | a campaign file was changed outside the kernel | do not repeat the step and do not edit further. Run `replay` to see where the files diverge from the journal and report to development |
| warning `cli.recovered` | an interrupted commit was rolled forward from its journal entry | nothing, the transition is complete |
| exit 4 with `cli.interrupted` | an interrupted commit could not be repeated | read `status`, run `replay`, report to development |
| warning `cli.downstream` | a view, report or text file after the commit could not be written | the state is committed. The next transition rewrites the derived files |
| exit 4 with `cli.stale_rev` or `phase` | wrong phase or a newer revision | read `status` and continue from the actual phase, `/zug` resumes an interrupted turn |
| exit 4 with `cli.world_drift` | the world package changed | `repin` as above |
| exit 4 with `cli.turn_running` | save or load during an active `/zug` run | finish the turn. After a crashed run, `node tools/harness/run-marker.mjs end --campaign <cid>` |
| exit 4 with `cli.locked` | another command holds the campaign lock | repeat when it has finished |
| warning `cli.recovered` with reason `load-completed` or `load-dropped` | a load was interrupted and the next command completed or dropped it | nothing. A completed load names its autosave |
| exit 4 with `tamper` on `load` | the save differs from its manifest or journal | load another slot. The campaign is unchanged |
| an agent hangs | a phase B step does not end | `node tools/harness/status-note.mjs step <agent>-<people or all> failed --summary "<reason>" --campaign <cid>` and continue, the kernel uses the fallback |
| the board shows an outdated agent status | status and files disagree | `node tools/harness/status-note.mjs sync --campaign <cid>` |
| a lock file remains after a crash | `.campaign.lock` or another `.<name>.lock` remains in the campaign folder | the next writer breaks a lock whose process is gone or whose age exceeds its stale limit. An empty or unreadable lock has the shorter stale limit in `engine/harness/io.js` |

## Boundaries

- `.env` holds the image key of the portrait generator `tools/portraits/generate.mjs`, and the dev server never serves it. It never enters campaign files, knowledge or commits, and agents never read it.
- `campaigns/` is private and ignored by git. Back up a campaign by copying its whole folder while no transition runs.
- The ports of the owner's running servers are not used by tests or development sessions.

## Isolated offline playtest

The application candidate 0.2.0 offers an opt-in continuation for developer playtests without an LLM. Create a dedicated temporary root and choose an unused port, then start the server there. For example in PowerShell:

```powershell
$testRoot = Join-Path $env:TEMP ('realmcraft-demo-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $testRoot | Out-Null
$env:REALMCRAFT_ROOT = $testRoot
$env:REALMCRAFT_DEMO = '1'
$env:HOST = '127.0.0.1'
$env:PORT = '5500'
node serve.mjs
```

Use the normal reviewed Realm start on that server. Open Season plan, distribute clans, choose orders and a research goal, save if wanted, roll your own probes and end the season. Weltgeschehen then offers Continue offline. It invokes the existing dry-run harness with a freshly empty fixture directory and kernel fallbacks. It does not run LLM agents or invent agent contributions. The next planning phase exposes the previous season's own logged resource changes in Season plan. Existing named saves and automatic pre-load backups work on this temporary campaign too.

`GET /api/app` reads the package version and reports whether the capability is available. `POST /api/campaigns/<cid>/demo-turn` accepts only non-negative integer `turn` and `rev`. It requires explicit demo activation, a loopback bind and a real campaign root beneath the OS temporary directory, excluding the owner root. Missing roots disable the capability. The normal server never offers this action. The shared POST guards apply, and the campaign HTTP queue serializes continuation with draft and save operations. Stale or duplicate requests, unsealed planning and an already active or unreadable run marker are refused.

The child harness also receives `--sealed-only --expect-turn <turn> --expect-rev <rev>`. It checks these before starting and refuses its planning branch instead of generating player rolls. Default scripted-harness behavior is unchanged. A failed or lost continuation response requires reloading and checking the actual phase before retrying.

Keep this root exclusive to offline testing. Do not run an external `/zug` or a second harness against it. The HTTP queue and initial marker check do not provide an atomic reservation against independent external processes. Full agent play continues through the normal harness on its own campaign. The temporary test world is a developer fixture and does not establish human acceptance of its setting, narration or balance.

In an authored river world, `field.sow` spends two food and one minor action in spring. In summer the community can reserve one material and one minor action for `field.tend` or keep them for another purpose. Autumn harvest enters the same capped income calculation used by the forecast. It yields up to three food without irrigation or five with irrigation. The community scene shows the resulting plot, irrigation and stored harvest. The original intention accompanies the harvest receipt. Family names and competing claims belong to the fiction unless another supported action implements their effects.

Free orders may carry the player's wording in the optional `orders[].intent` field (1–180 characters). Confirm any difference between the requested effect and the available action before submitting the draft. The board shows the intent during planning. After resolution the player's chronicle pairs it with the action, target tile when present, verdict and any newly revealed tile count. The private kernel event survives reload and restore within the existing chronicle retention window.

### Guided assessment and recovery

Prepare a separate fresh campaign on the isolated demo server and save its opening plan with the label `Beginn der gemeinsamen Spielprobe`. Verify that label in Menu > Load before handing over the current local URL. Keep earlier campaigns available. The local URL and temporary campaign identifiers belong in the dated delivery, not as permanent project links.

1. Open Season plan (P). Move a clan from food work to research and inspect the economic forecast. Choose a research goal through the existing paths view if wanted.
2. Plan an exploration through a minor action and inspect its target, costs and roll. Save the plan under a second name so its recorded order and roll can be revisited.
3. End the season with the player's own world-event roll, choose Continue offline, read and acknowledge the event cards, then compare the next Season plan with its previous-season recap.
4. Open Menu > Load and restore `Beginn der gemeinsamen Spielprobe`. Confirm the return to the opening season. The displaced later state remains available as the automatic pre-load backup. Loading that backup returns to the later plan.

Human assessment asks whether the player can distinguish assigned work, a planned order, reserved costs and effects that depend on the roll. The fallback workflow establishes no live LLM interaction, narrative quality or artistic acceptance. Retain the normal harness as the separate route for an explicitly authorized real-agent test.

## Running a portal scene

Enter through the gallery at `/spielbrett/portale/`. A portal can hold several games. Use New game here for a second opening and Game in this portal to switch when there is more than one. A selection belongs to the current browser tab. Each local game returns to its own workshop. Importing an exported game creates a portable copy alongside the local campaign. Updating that copy asks before replacing its text. For exact local recovery, restore the named campaign save. A founding manuscript also remembers its workshop after a confirmed start. To observe an existing local campaign use `/spielbrett/portale/?campaign=<id>#play`. The read-only companion follows recorded changes. Use the explicit simulation inspector for seasonal diagnostics. A direct legacy campaign URL still opens that board.

After opening a playing campaign in planning, run `node engine/cli.mjs scene start opening.json --campaign <id> --expect-rev 0 --json`. The opening packet contains a title and situation. It may include a `dimensions` object with any of the keys `setting`, `role`, `perception`, `conflict`, `mechanic`, `time`, `style` and `memory`. Each value is a short description. To revise the active campaign, send `scene profile changes.json` with the changed keys inside `dimensions` and the expected revision. Unmentioned dimensions survive. A profile describes play. Use the activation protocol below for an enforceable action condition. Named saves restore the profile alongside the scene. Read the current record with `scene read --campaign <id> --json`. Use its revision for every write. Scene turns have their own revision and leave the seasonal clock untouched.

Let the player supply a free intention. The narrator interprets it as an action type and checks `scene preview action.json` with a packet such as `{"type":"release-key"}`. Record the exact intention, type, outcome and observations with `scene turn turn.json`. Each new observation has an id, witness and description. A reply to a warning can establish contact while the content of the witness statement remains unknown. The narrator is responsible for this distinction.

For a new local condition, submit a rule to `scene activate rule.json` with the campaign id and expected revision. Example packet:

```json
{"id":"west-bank-hearing","version":1,"actionType":"release-key","requiresFact":"west-bank-heard","examples":{"open":[],"proven":["west-bank-heard"]}}
```

Both examples run against the effective rules. Activation takes effect only after they pass. Preview and turn recording use those rules. For each operation above supply `--campaign <id> --json` and for writes add `--expect-rev <scene revision>`. If another turn intervened, reread the scene. Use the normal campaign save and load commands between turns, then read the restored scene before asking for the next move.

A campaign can give a scene action a finite number of uses. For a researcher with one site visit left, submit this packet through the same activation command:

```json
{"id":"field-visits","version":1,"actionType":"visit-site","maxUses":1,"examples":{"available":0,"exhausted":1}}
```

Each example specifies uses already spent. The interpreter checks that the first case permits the action and that the second blocks it. Assign both alternative destinations the action type `visit-site` and retain the chosen destination in the player's intention. A telephone enquiry can use a different action type. Preview reports the limit, spending and remaining uses for every matching budget. A successful turn charges one use against each matching budget and records its id in `spentBudgets`. Failed actions and previews leave the allowance intact. A revised limit retains spending from earlier versions. Loading a named save restores the allowance at that point. The scene budget affects its matching action type independently of seasonal research points.

### Travelling theatre

For the dragon portal, the player directs the company through opening night, a single afternoon call and the guest show at Salt Hall. Use the ordinary scene commands above. Activate `{"kind":"theatre","id":"travelling-theatre","version":1}` after local scene start. Preview the proposed action, then record the player's words, outcome and observations with the same action type and current revision. A question about the stage or a conversation need not spend the afternoon.

Record the opening decision with `theatre-opening`. For the afternoon, `theatre-rehearse` gives the dragon and the lead a shared cue, while `theatre-repair` makes the travelling lift fit for use. Either spends the call. At the guest show `theatre-improvise` needs the cue and `theatre-lift` needs the repair. `theatre-plain` stages a finale on the boards with either preparation. An unavailable action leaves the performance open. Preserve the phase, preparation and performed finale when handing over a portable game.

### Growing a mechanic during play

Start with a player's request or a recorded event. Identify the decision it would change next turn, the people affected and the observation that made it relevant. A request to negotiate can become a conversation immediately. Record a completed exchange only when the relevant executor accepts it.

1. Read the current campaign and scene. Decide which clock owns the change. Inspect the actual seasonal options and view before proposing a seasonal order. For a scene, identify the fact or limited use the kernel can enforce.
2. Reuse the seasonal module when it supplies the action. For trade, inspect the player's available partners, holdings and orders. Use the ordinary offer, acceptance and settlement sequence. A spoken request opens negotiations. It neither creates currency nor transfers goods. Keep a pending offer distinguishable from an accepted contract in the player's view.
3. For a new scene condition or allowance, use the activation examples above. Preview the intended move against the combined active rules. Rejection leaves time and stock untouched. Ask for the player's free intention before committing a move. Read back the observation and consequence afterwards.
4. Give the browser the smallest relevant instrument. An existing trade offer belongs with the partner. A field visit can be described through its last observation. Display only player-visible information. Preserve the text route when the client has no matching instrument. Inspecting a map, quote or instrument leaves the clock unchanged.
5. When the effect requires new arithmetic or a new simulation, keep the observation in the Realm Document and mark the proposed behaviour as pending. For example, a dead fish is evidence a player can investigate. A population model would also need a stock, reproduction and loss rules, a clock, and tested bounds. Its numerical consequences require a supported kernel implementation.
6. Verify the difference over two free moves with a save and reload between them. Check an allowed move, a refusal, repeated submission and the restored view. A rule revision applies to later decisions and preserves previously recorded costs. Record the active version and its consequence in the manuscript.

A change of viewpoint can use a scene profile update. Changing to a mode with its own clock or resource accounting requires an executor for that clock and a defined return to the previous mode. Local portals choose evidence and allowance instruments from the kernel preview. Their authored props remain available alongside them.

### Booking a crossing at Reed Steps

The portal `riverferry` begins with two carters seeking passage. A question about trade opens a conversation with a carter or the ferryman. An explicit request to add a recurring cargo mechanic establishes a ferry book. If the player's request is ambiguous, ask whether they are making a particular offer or setting a standing rule. A new rule leaves every sack with its owner. A sale between seasonal trading partners uses the separate offer procedure below.

Read the scene and use its current revision. For the situation in this portal, the gauge shows low water, each farm has three sacks and the crossing can carry four at normal water or two at low water. To install the ferry book, send the following packet to `scene activate`:

```json
{"kind":"ferry","id":"reed-steps","version":1,"water":"low","capacity":{"normal":4,"low":2},"lots":[{"id":"elm-farm","label":"Elm Farm grain","units":3},{"id":"ash-farm","label":"Ash Farm grain","units":3}]}
```

Activation tests the normal and low limits before recording them. Inspect the returned scene. For a different river, use the readings and cargo actually established in that campaign. Record a request to reserve two sacks from Elm Farm with `{"type":"ferry-book","lot":"elm-farm","units":2}`. Pass this action to `scene preview`. If permitted, submit the same fields with the player's exact `intention`, an observable `outcome` and `observations` to `scene turn`. Use the current revision for each write. A reservation keeps cargo on the bank until departure.

An observed change of water uses `{"type":"ferry-water","water":"low"}` or `"normal"`. If an earlier reservation now exceeds capacity, keep it in the book and show both carters the shortfall. A player may wait or release a specified lot and quantity with `ferry-release`. An explicit `{"type":"ferry-cross"}` transports the cargo currently booked, after checking the current gauge. A refusal leaves the lots and clock unchanged. The workshop and campaign companion show the latest water level, available spaces and each lot's reservations and deliveries. Load a named save to restore their historical values. With a portable document, disclose the saved values and apply any narrated continuation in the document unless a bound local campaign has been verified.

### Drafting an offer spoken in a scene

When the player gives explicit terms, record a scene turn with type `offer-trade`. Keep a question about prices or a possible deal in an ordinary conversation turn. Use the recorded turn revision as `sceneTurn` and its `seasonTurn` as the seasonal reference. Read the partner and the permitted resources from the current campaign. The following packet illustrates a one-season exchange in the highland test campaign.

```json
{"sceneTurn":3,"seasonTurn":0,"partner":"talbund","give":{"material":1},"get":{"salz":1},"seasons":1}
```

Run `node engine/cli.mjs scene trade-offer terms.json --campaign <id> --expect-rev <current scene revision> --json`. Use the actual revisions and terms. Repeating a packet reports whether the order remains drafted, was edited or was withdrawn. The ordinary seasonal draft owns it. Once the season is resolved the partner can accept. Read the later delivery entries before telling the player that supplies changed hands.

### Founding a pastoral realm

For a realm whose premise calls for recovery of grazing land, include `world.pastureEcology: 1` in the shared creation draft. For a mobile player community choose `people.way: "nomadic"`. Preview the shared draft and start through the ordinary workshop. In a qualifying camp, the way-of-life panel shows pasture wear and potential herd growth. The season planner offers herding even with no assigned clans. A settled community may gain the mechanic later by adopting a mobile way of life in a world with this setting.

### Portable Realm Document

The first committed sentence becomes the first line of the Realm Document. Subsequent passages remain in the tab's manuscript. The game menu opens an existing Markdown document. Download becomes available once there is content. In a local workshop that has been explicitly started, the open manuscript reads its own campaign's free scene and includes the recorded intentions, outcomes, observations and rule versions in the download. On the static site the player can carry the updated Markdown from the harness back through the game menu. Exact kernel recovery uses the campaign's named save.

### Common harness start prompt

The portal gallery, the opening sentence and the imported Realm Document share the game-master contract in `spielbrett/portale/start-prompt.js`. Each handoff includes the repository URL, the rule and knowledge entry points, the player's authority over actions and the distinction between narrative commitments and verified kernel rules. Founding preserves the first sentence. A portal supplies the situation and dimensions. A fixed role goes into the opening. For an open role, keep the player's stated perspective or ask one question if the choice changes what they can know or do. Importing a document resumes the recorded position even when it contains no numbered turns. The local workshop can supply commands for the active checkout. The static page supplies the same contract and the portable record without assuming filesystem access.
