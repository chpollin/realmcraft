---
title: Frontend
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
related: [design, game-design, architecture, data-contracts, playtests, testing, plan-m1]
---

# Frontend

The portal gallery opens the game. Its scene view accompanies free play in the harness. The local simulation inspector contains the map-first seasonal board (Spielbrett). It is plain ES modules and CSS without a build step, served by `serve.mjs`, and it imports the kernel modules from `/engine/` directly. The board contains no game logic. Every number it shows comes from the player's projection or from a kernel function, and every consequence shown before a decision comes from `preview()` on the projection ([decisions.md](decisions.md), D15). Visual tokens, five-pass procedural cartography, HUD ergonomics and the vertical Weltenstrom visualization are specified in [design.md](design.md).

## Entry and modes

`spielbrett/index.html` redirects an unqualified visit to `portale/#realms`. The inspector opens at `?inspector=1`. Direct campaign and workshop links preserve their parameters and load `js/main.js`. New game in the inspector returns to the gallery. The portal companion displays recorded consequences and active mechanic state. In `portale/instruments.js`, authored opening observations appear beside the scene. Returning views draw their observations and mechanic readings from that game’s record. See the [scene observation requirement](design.md#entering-and-leaving-a-realm). When loading a campaign, `main.js` aligns the UI locale (`setLanguage`) with `game.view.settings.language` unless the viewer has set an explicit override in `localStorage`. Alongside the instrument-framed board, `spielbrett/strom.html` (`js/strom.js`, `css/strom.css`) renders the vertical card-free Weltenstrom visualization for `?campaign=<cid>`. A campaign that cannot be read shows the reason and the way back to the start screen.

For looking at the board without a live game, `node tests/fixtures/spielbrett/build-module.mjs --keep` writes two campaigns through the kernel CLI into a temporary root and prints that root. The campaign `module` has every board module in play (trade, a war band in sight, magic, a change of way of life) and opens on an event decision. The campaign `agenten` stands in the agents phase with waiting, running and finished agent steps and judge findings of every severity. `REALMCRAFT_ROOT=<root> PORT=<port> node serve.mjs` serves them at `?campaign=module` and `?campaign=agenten`. The former prototype on hand-written fixtures stays preserved at commit `44bb892` ([playtests.md](playtests.md)).

## Data layer

| Module | Role |
|---|---|
| `js/data/server.js` | client of the dev server that reads the campaign index, the player's view and events, `status.json`, chronicle and report summaries, writes through `POST /api/draft` and `POST /api/seal` |
| `js/data/kernel.js` | the kernel as the browser uses it, with the environment from the pinned world package plus the released content, and `preview`, probes, bands, loyalty bands, map layers and research cost |
| `js/data/game.js` | a real campaign on the board, which loads paired view/content snapshots, keeps the draft, previews changes and coordinates persistence with live reads |
| `js/data/refresh-queue.js` | coalesces remote invalidations, serializes reads, retries failures and invalidates in-flight publication across lifecycle or save/load barriers |
| `js/data/adapter.js` | maps the projection and the preview to the board model, pure and DOM-free so unit tests run it in Node, and holds the lookups the views make on that model (tile, region, objects on a tile, people and resource names) |
| `js/data/draft.js` | immutable updates of the player's draft (orders, rolls, mandates, choices, labour) |
| `js/data/options.js` | orders a selection allows, decided by previewing each candidate with the kernel |
| `js/data/ereignisse.js` | event cards after a turn change from the projected log, open decisions and library cards |
| `js/data/labels.js` | label lookup over the board labels (`spielbrett/labels/`) and the label files of the world in the chosen language, and the signed number format the views share |

The server releases only fog-safe campaign files ([architecture.md](architecture.md), trust boundaries). The route table at the head of `serve.mjs` is the reference for every endpoint the board calls and for the server-sent events on `/events`.

## Surface

The map is the main surface of the seasonal board. Everything else is a panel or overlay over it, while `spielbrett/strom.html` offers an optional unified vertical visual scroll across all seven game strata ([design.md](design.md#vertical-weltenstrom-visualization)).

- Top bar (`ui/leiste.js`). People, season, stores with changes from the preview, destiny summary, link to the vertical Weltenstrom view (`#strom-oeffnen`) and overlay shortcuts.
- Map (`map/renderer.js`, `map/terrain.js`, `map/minimap.js`). Five-pass procedural Canvas 2D cartography with the layers Gelände, Besitz, Bedrohung and Handel (terrain, ownership, threat, trade, with control, threat, roads and trade routes from the kernel's `mapLayers`), directional hex relief, coastline ripples, tapered hydraulic rivers with bank casings, hand-inked terrain motifs, single-stroke region borders with asymmetric inner realm tint, and tracked italic serif province names (`--font-world`) at the region centre with viewport and label collision checks. It initially fits the known tiles into the area left free by the council and open panels. A map control restores that fit, resizing retains it until the player moves the camera, and a selected object is centred above the narrow-screen sheet. It draws on demand and runs a frame loop only while something moves. The trade layer counts as moving only while a running contract is in view.
- Council strip (`ui/ratsleiste.js`, `css/rat-leiste.css`). Every member framed as a tactile medallion with portrait or serif monogram, role symbol, current activity, and non-overlapping micro-badges for probe leadership (`.rat-fuehrung`) and signed loyalty (`.rat-loyalitaet`), always visible.
- Context panel (`ui/kontext.js`). What the selected tile, unit, place, region or people is and which orders it allows, each previewed on hover.
- Place list (`ui/ortsliste.js`). Keyboard and screen-reader equivalent of the canvas.
- Turn bar (`ui/leiste.js`, `css/brett.css`). Scroll-free three-zone bottom dock with action budgets (`#budget`), queued orders (`#befehle`) with slot indicator and slot icon per order, messages, the blocker summary next to "Zug beenden" with fixes in place, and the button itself. When the `#budget` research pill (`[data-forschung]`) is active, the `research.assign` chip in `#befehle` collapses into a compact icon badge so the achievement title is not duplicated horizontally. Problems can be dismissed by Escape, close or outside click, and repair navigation closes the list. Focus survives draft refreshes. The end-turn control lists both problems and outstanding rolls. A refused seal stays among the messages with its reasons until the draft or the season changes, and a lost connection stays there until the server answers again. Both keep their title at widths where other messages show only an icon.
- Overlays as native `<dialog>` (`ui/dialoge.js`). Developments as the paths wheel with one spoke per research path and one ring per tier (`ui/pfade.js` on `data/pfade.js`), council with vote meter, cards and decree or Machtprobe (`ui/rat.js`), chronicle (`ui/chronik.js`), destinies with milestones as symbol and progress (`ui/bestimmung.js`), probe dialog with target, every modifier, the chance per leading member and the roll (`ui/probe.js`), and event cards (`ui/ereignisse.js`).
- Weltgeschehen (`ui/weltgeschehen.js`). Kernel results and agent steps grouped, with waiting, running, done and failed states and the judges at the end. A judge's findings show the severity that `status.json` records under its step.
- Vertical Weltenstrom visualization (`strom.html`, `js/strom.js`, `css/strom.css`). Self-contained, card-free, percentage-free top-to-bottom visual scroll integrating seven strata: celestial season arc, full-bleed settlement diorama with Isotype clan labour controls, alluvial resource Sankey streams with discrete unit blocks, the five-pass topographic hex map with floating action sigils, council loyalty scales and destiny milestone rings, an organic practice-root-to-crown knowledge graph, and a multi-turn stratigraphic timeline with interactive d10 probe and world-event dice (`[data-strom-roll-order]`, `#strom-weltwurf`), stock sparklines and direct turn sealing (`#strom-zug-siegel`).

The playtest of 3 October 2026 shaped this surface ([playtests.md](playtests.md)). Research forms its own budget beside the slots, a new research choice replaces the previous one, the world event roll is its own step, and event cards appear one after another as centred modal cards confirmed with "Weiter", with options previewed by the kernel and fitting orders as quick reactions.

## Art direction and interaction hierarchy

The current implementation direction is Weltenwerkstatt, a workshop for possible worlds. The owner requested a stronger game identity across the creator and in-game UI on October 16. The intended feelings are curiosity about a world, care for its community and confidence when making a consequential choice. These are design aims, not established player responses. Artistic acceptance remains with the owner.

Warm charcoal and green-black surfaces frame mineral bone text. Brass marks the active decision, while sage, river blue and the existing path colours retain their semantic roles. The local Inter face serves controls and values; the world serif is reserved for names and narrative titles. Small corners, clear edges and restrained depth distinguish input, panel and map. Large glow, heavy paper textures and repeated rounded dashboard cards are retired. Palette values remain in tokens.css, with literal OKLCH values for the Canvas reader.

A small code-drawn vocabulary of ridges, river lines and a joined-world mark supplies identity. Before kernel preview these are explicitly schematic motifs. Only the real preview is presented as the generated start map. No raster generation, provider call, new font or runtime dependency is required. The shell remains stable across authored settings; terrain and the selected landscape affect the supporting imagery without claiming a rendering grammar for every possible world.

| Task | First visible information | Optional depth | Wide and narrow layout |
|---|---|---|---|
| Start a realm in chat | Copy action, one current status and a short process line | Selectable prompt, separate form draft and package start | Compact until a shared draft exists; its study and community then sit side by side or stack on phones |
| Describe a separate form draft | Current step and world/people fields with short examples | Package start remains a distinct mode | Broad work surface; prompts stack on phones |
| Edit the draft | Each name beside its associated description; supported landscape, way and goal; primary preview action | Council, neighbours and technical settings retain their disclosure | Authoring area beside a schematic folio; a single flow at narrow widths |
| Review the start | Real known map and home, starting supplies, council and executable goal | Back returns to the same draft | Map is the visual anchor; evidence and Start remain readable when stacked |
| Plan a season | Time, stores, current selection and available actions | Calculations, path details and rules on demand | Existing map/context and responsive sheets remain |
| Browse research on a phone | Legible native path buttons, tier/lock status and the points overview | The same path and achievement panels as the desktop wheel | Two columns at narrow widths; resizing preserves selection and pending notes |
| Consult the council | Member, role, loyalty and relevant conversation actions as one object | Goals and vote detail keep existing controls | Related content and actions share a tile; long names wrap |
| Read rules or saves | Dialog purpose, grouped content and available action | Existing references and recovery details | Shared framed surface, keyboard focus and scrolling preserved |

The requirement is a coherent hierarchy and working controls across these surfaces. Existing field/action ids, native input semantics, draft recovery, explicit start, save/load and kernel previews remain. Long prose, invalid fields, request failures and lost-response recovery must remain operable after the composition changes.

The design draws on the developer's account of repeated code-generated shapes and a central palette in [Beastieball](https://www.gamedeveloper.com/art/deep-dive-developing-a-clear-and-consistent-visual-language-in-the-ui-of-beastieball), Microsoft's guidance on [UI context](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/114), and Paradox's account of moving relevant information toward the action in [Victoria 3](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-74-ux-improvements). The substantive source passages were read on October 16, 2026. Their principles inform this implementation; they do not prescribe its palette or establish a universal contemporary game style.

## Chat workshop composition

The owner approved a compact pre-draft entry on October 16 after reviewing repeated instructions and the dominant unformed study, and on October 17 concretized the chat's game-master system-prompt style and conversational control set as an integral game mechanic alongside the companion board. Before a loaded shared draft exists, the browser view contains one Copy starting prompt button, one changing status and a short process line. The initial status states that no shared draft exists. Copy success replaces that status with the instruction to paste in chat. During the first stage of the diagnostic funnel, the harness chat runs `realm-workshop.mjs` silently in the background without exposing internal enum keys, JSON paths or revision numbers, and publishes `draft: null` with open `questions` while progressing from general concepts (core conflict and drive, community organization and movement) to story-concrete setting elements at the end (science fiction, fantasy, historical or real-world, or custom setting). Each chat step uses a pure Markdown layout without fenced code blocks or bullet lists (`### REALMCRAFT v0.2.0` during discovery and `### REALMCRAFT v0.2.0 · <World Name>` once named, browser sync status line, `>` scene impulse, and `####` option subheadings with short paragraphs and bold key terms) and ends with the conversational control set (`Direktwahl`, `Verbinden`, `Eigenes Konzept`, and `Synthese-Modus` for coherent/professional combinations, high-tension combinations or unconventional new perspectives). Open questions and unimplemented rules remain visible in the compact browser view even when `draft` is `null`. The independent form remains an explicitly separate secondary route.

The large studio appears only after the second stage publishes a derived shared draft. Its code-drawn landscape study sits beside the confirmed community and supported mechanical facts. The study is schematic and has no interactive map semantics, fabricated statistics or continuous animation. The actual kernel map remains a separate review. Wide composition places the community beside the study; narrow composition stacks without clipping prose. Start and recovery state take precedence over old copy feedback, and authoritative publication clears stale presentation notices. Clipboard failure opens and focuses the selectable prompt. Artistic acceptance remains open.

## Design rules

- Colours and sizes are tokens on `:root` in `spielbrett/css/tokens.css`. The canvas reads them once (`map/palette.js`) and only shifts lightness, chroma or alpha of a token.
- One icon family for DOM and canvas (`js/icons.js`), 24×24 stroke drawings rendered as inline SVG and as `Path2D`.
- Icons and two-stage tooltips over text (`ui/tip.js`). Hover or focus shows name and value, a click, Enter or Space pins the detail with calculation and origin, Escape closes it.
- Explanatory text appears where a choice needs its consequence or expected input clarified. Avoid duplicated instructions, eyebrow labels above headings and decorative counters.
- Text always goes through `textContent` (`js/dom.js`), so agent strings can never inject markup.
- Accessibility. Native dialogs with focus trapping and focus return, keyboard panning of the map, the place list as alternative to the canvas, and visible focus. Single-key overview shortcuts work from the map or page background and leave dialogs and focused controls intact.
- Labels come from the board's label files and the world's label files. Kernel issues are shown through the label `issue.<code>`, with a generic fallback.
- Acknowledged event cards are remembered per campaign and turn in `localStorage`, a convenience the board works without.

## Planning entry and hierarchy

The first planning task is to find the own community, inspect its available actions and assign labour. On the world map, an empty order area offers a labelled planning action that opens the own camp or settlement context. The home map control follows the same selection path and moves focus to the context heading. Neither action changes the draft or spends a turn. Labour-warning navigation uses the same home selection path for camps and settled communities. Crossing into or out of the narrow layout keeps a selected location centred in the map area left free by the panel. A missing home retains the neutral empty state, and resolution has no planning shortcut.

Action slots are planning entry points. An empty main or minor slot opens a native action dialog filtered to that budget. Action type and destination selection inspect kernel previews without changing the draft. Known fields and projected objects provide deduplicated candidates; foreign units require current sight. Blocked destinations retain their kernel reason. A concrete option uses the existing order control, including costs, probes, council checks and replacement. Institution and destiny actions link to their existing editors. Research keeps its separate budget. Occupied slots show the concrete order glyph and focus the queued order. Empty slots use a plus, and the main/minor labels remain visible in narrow layouts. Resolution disables empty slots. Dialog and budget updates retain keyboard focus and target selection.

The world-status panel only offers a kernel disclosure when actual results exist. A fresh status has an explicit empty state, without a completion tick or disclosure chevron. Optional native DOM children are filtered before replacement so an absent pipeline never renders as `null`. Populated results retain their native disclosure, open state and keyboard focus across updates.

The council starts compact when the viewer has not stored an explicit preference. Every member remains available, with a visible signed loyalty badge and a full card on activation. Expanding preserves the existing detail view. A previous expanded or collapsed choice remains effective. A turn with outstanding rolls remains actionable but uses a subdued surface, keeping attention on planning and the actual outstanding roll. The ready end-turn action retains the warm accent.

This pass retains the map-first composition, current world tokens, all resource values, keyboard equivalents and the existing language preference. It establishes an interaction hierarchy; the owner has not accepted a new artistic treatment. Map texture, world-specific portraits and the wider community-first composition remain design explorations.

## Community prototype

The October 15 owner request adds an optional code-drawn community view beside the existing world map, extended on October 17 to support all three canonical landscapes (`highlands`, `riverlands` and `drylands` via `game.pack.welt.creation.world.landscape`) and to offer a direct switch (`board.community.view.strom`) to the vertical Weltenstrom visualization (`strom.html`). The task is to find the own community's work areas, inspect the current allocation and edit it with the existing kernel preview. Template campaigns open on the map. Authored realms open on the community, and an explicit `ansicht=welt` restores the player's map choice. The food work area depicts a sown field, irrigation and the following harvest when the player's projected state records them. The view buttons and the address parameter `ansicht=gemeinschaft` expose the two views, and browser Back/Forward restores the chosen view.

The resource and destiny bar, council, module controls, order slots, world-event roll, blockers and end-turn action remain shared. Community buttons for food, material and research show the assigned clan count with its unit, open the actual home context and focus its corresponding labour control. The home button uses the actual camp or settlement kind as its visible name and opens the home heading. The empty-order planning shortcut is omitted in community mode because the home button already provides it. Escape returns focus to the selected community button. The scene is decorative canvas with native HTML controls as its interaction equivalent; the skip link targets those controls in community mode. A narrow layout uses a two-column work-area dock and the existing bottom sheet. The council stays available through its top-bar button there, while the portrait rail is hidden to avoid covering the dock.

`js/community/scene.js` is a deterministic Canvas 2D illustration with reusable terrain, tents or cottages, work areas and figures for `highlands`, `riverlands` (alluvial delta channels, marsh reed beds, timber stilts and sluice weirs) and `drylands` (sandstone mesas, salt-pan shimmer, sunken oasis cisterns, thorn scrub and mud-brick wind-tower dwellings or nomad pavilions). `js/community/view.js` arranges the canvas and HTML controls around the actual council and context bounds. The calendar, home kind, labour assignment, herds and landscape come from the player's projection, draft or world package. The scene is not a spatial building inventory or a complete rendering vocabulary for every possible world. Decorative passers-by do not represent extra clans. Work figures and visible herds are bounded representations, while the controls retain the exact assignment values.

The community view follows the actual campaign season. An explicit debug URL parameter, `debug=1`, exposes a labelled visual season preview for development only; leaving debug clears its override. The real season and all resources remain in the shared top bar. No image model, raster scene, dependency or client API call is used. Motion stops in reduced-motion mode and while the view or document is hidden. The hidden map retains its camera and dimensions and is not centred by community selection.

This is an executable visual and interaction experiment. Seasonal graphic treatment is distinct from new seasonal rules. Scene growth, additional architectural grammars and new institution mechanics remain unimplemented. Artistic acceptance remains open.

## Visualization prototypes

The optional studio at `strom.html?campaign=<cid>` offers `proto=strom`, `proto=astrolabium`, `proto=naturgemaelde` and `proto=webstuhl`. The prototype tabs select the renderer in `js/strom.js`; `js/prototypen.js` supplies the three alternatives. All use the existing campaign, adapter and draft methods. Switching the visual encoding does not create a campaign or change its rules.

| View | Visual organization |
|---|---|
| Weltenstrom | Seven vertically connected strata from calendar and labour to history and turn controls |
| Astrolabium | Four sectors for labour and harvest, map and orders, council and knowledge, and rolls and sealing |
| Naturgemälde | Landscape elevation cross-section with resource and research information |
| Kräfte-Webstuhl | Intersections between labour, resource flows, council and research |

The Astrolabium sectors are a visual grouping within the existing turn. The kernel phases remain `planning`, `resolving` and `agents`. Their encodings and fill measures are specified in [design.md](design.md#round-dial-and-alternative-visualization-prototypes). Prototype coverage does not yet establish keyboard, localization, narrow-layout or complete decision-flow parity with the main board.

The studio has no control for pending event choices. Its seal therefore counts an unanswered choice as a blocker, and `game.endTurn` hands over to the main board at `/spielbrett/?campaign=<cid>` instead of answering the choice for the player. All studio dice are d10 glyphs that show the raw face of the uniform 1d10 from `randomDieRoll()` and stay blank while open. `tests/e2e/weltenstrom.spec.mjs` covers both behaviours on the Weltenstrom.

## Planning safeguards

The labour picker offers the canonical food and material resources and research. Existing assignment keys remain visible so an older allocation can be corrected. A research assignment uses the kernel key `research`; `wissen` remains a stock resource. When all clans (`core`) are assigned, `board.labour.full-hint` explains that another work area must be reduced first, making disabled `+` buttons self-explanatory. Labour step controls retain keyboard focus after preview and save refreshes.

A turn with no orders or with withdrawn rolls opens a review before sealing. The review names the withdrawn rolls, offers a return to planning and requires a separate confirmation. Confirmation is bound to the reviewed draft, so a changed draft is checked again. All campaign writes still pass through the server and kernel.

## Open data gap

The UI round of 3 October 2026 listed data the kernel did not deliver, and M1 closed most of it ([plan-m1.md](plan-m1.md)). Issues carry machine-readable reasons, the view carries council location and strengths, trade routes and orders and revealed rival destinies, the preview honours `draft.choices` and the consequences of `destiny.adopt`, and `status.json` records judge findings with their severity. The event cards still read some facts from the English reason text of log entries, namely a council member's death and successor and the option an event decision closed with (`data/ereignisse.js`).

## M1 additions

The board provides a start screen with new game, continue, settings and rules, an Escape menu, English and German UI labels, synthesized Web Audio with volumes and reduced motion, event cards, end screens and the research paths view ([decisions.md](decisions.md), D16 to D21). [plan-m1.md](plan-m1.md) retains their milestone contract and evidence limits; [plan.md](plan.md) routes current work.

## Product integration boundaries

Within the inspector, the simulation setup pane defaults to the workshop described below, where the harness chat's game-master prompt style, two-stage diagnostic funnel and conversational control set (`Direktwahl`, `Verbinden`, `Eigenes Konzept / freie Intention`, `Synthese-Modus`) operate as a core game mechanic paired with the browser companion. This division of labour continues into active season planning (`planning`), where the AI harness provides conversational control, option synthesis and fast subagent curation of concrete Season Action Packages, while the browser UI serves as the visual perception and observation companion for the map, forecasts and world progression. The previous world-package/template form remains a separate option. Descriptions remain verbatim fiction, and executable choices are explicit. The kernel-derived map preview is reversible and creates no campaign. [new-game-design.md](new-game-design.md) defines the chat-led initialization and season curation mechanics and their boundaries. The board menu and start-screen campaign rows expose the existing save/load endpoints through the shared snapshot dialog described below. No standalone in-browser LLM chat interface is built, and the agent round uses the external harness described in [agents-harness.md](agents-harness.md).

The Rules dialog is a generated read-only reference. Viewer settings currently cover language, audio and reduced motion. One rule in `css/shell.css` applies the motion preference of the operating system to the whole board unless the settings ask for full motion. Campaign-rule editing and a broader mechanics configuration remain product scope decisions.

Audio supplies finite synthesized cues for control activation, refusal, warnings, dice, outcomes, events and season changes. Background music, ambient loops and passive hover sounds are removed by [D25](decisions.md#d25-audio-feedback-without-background-loops). Settings expose master, interface and event volumes plus mute. Legacy ambience values are discarded while the remaining viewer preferences are retained. Optional spoken readings of portal openings and published workshop descriptions use a local voice matching the text language. See [Spoken narrator](new-game-design.md#spoken-narrator).

The community prototype's visual limits are stated above. A source review of old handoff items must be reproduced against current code before treating them as unfinished work.

## Save menu interaction

The player names a snapshot of the current plan or selects an earlier snapshot to restore. The board menu exposes Save and Load. Each campaign on the start screen has a separate saved-games action, including ended campaigns. The dialog keeps the campaign name, snapshot name, season/year and saved date visible. Automatic backups are identified by their recovery purpose. A load confirmation names its snapshot and explains that the displaced state is retained as an automatic backup. Cancelling returns to the unchanged list.

The existing native-dialog surface, design tokens and icon family remain. The save form is a labelled input and submit button; comparable snapshots form a compact list whose actions wrap below their metadata on narrow screens. Loading, empty, success, blocked and failure states remain visible. Closing returns focus to the initiating control. No new display preferences or game rules are introduced.

Before a named save, load or menu navigation, the board must drain pending draft writes and persist the latest edit. A failed flush keeps the draft and prevents that operation. Loading excludes further writes until a canonical page reload, including restoration within the same season. Server/CLI phase checks, running-turn locks, validation and pre-load backup remain authoritative.

A load whose response is lost or invalid remains locked because the server may already have restored the snapshot. The dialog offers a canonical reload before further planning. An explicit server refusal keeps the local draft available for correction and retry.

## Realm creation interaction

In the simulation setup pane, the workshop is the default creation mode. Its primary action copies an initialization prompt for the existing AI harness. In the main chat, the game-master conversation leads a two-stage diagnostic funnel from general concepts (core conflict and drive, community organization and movement) to story-concrete setting elements at the end (science fiction, fantasy, historical or real-world, or custom setting), formatted in pure Markdown without fenced code blocks or bullet lists and closing each step with the conversational control set (`Direktwahl`, `Verbinden`, `Eigenes Konzept / freie Intention`, `Synthese-Modus`). Through silent background calls to `realm-workshop.mjs`, the chat first publishes open `questions` with `draft: null` and then publishes the derived `draft` with confirmed world/community prose and mapped supported choices into the shared private workshop. The board polls that workshop while visible, displays open questions and unsupported rule ideas separately from executable choices, and reveals the studio once `draft` is populated. Review Start calls the existing pure kernel preview, and only the explicit final Start creates a campaign. A selectable prompt remains available when clipboard access fails and receives focus so it stays reachable after a long shared draft. Direct form editing is a secondary action, and the package/template form remains a separate choice. No second chat or text-generation service runs in the browser.

The optional direct editor keeps world and people descriptions visible alongside their names. Landscape, way of life, strengths and goal are the mechanical choices. Council and neighbour details are optional to expand. The editor groups each name with its corresponding description. A schematic folio follows the chosen landscape, name, way and goal. Explicit example placeholders guide blank descriptions without supplying values. The preview shows the actual generated known map, terrain marks and legend, home, starting resources, council and goal from the kernel projection. Back returns to the same draft. Only Start creates a separate campaign; editing invalidates the preview. The start attempt keeps its idempotency key for retries after a lost response, including unchanged navigation back through descriptions and another preview. Only actual description or mechanical changes invalidate that attempt. The per-tab creation draft survives reload when session storage is available. It records the campaign-library generation. A confirmed generation change after an explicit offline reset discards the previous draft and attempt. An empty campaign list alone, a failed or missing index request, an invalid index envelope or a malformed generation preserves unfinished work. A draft begun before any index could be observed adopts its first valid generation without discarding the draft. Viewer preferences remain intact.

The workshop follows its id, generation and revision and invalidates a preview when the draft changes. An uncertain start retains its original key, and authoritative starting/started state is recoverable after reload. Shared reads pause during direct editing instead of overwriting that draft. Leaving the start screen releases the polling timer and listeners.

The existing no-build modules, native controls and design tokens remain. Wide layouts place related short fields in intrinsic columns; descriptions and actions wrap to one column on phones. Errors remain next to the workflow and identify the affected field where possible. Keyboard focus moves to the current step heading and survives failed requests. Authored worlds use both the five-pass world map and the community illustration across all three landscapes (`highlands`, `riverlands` and `drylands`).

SSE notifications and reconnect hello share a serialized refresh queue with a periodic canonical read on visible pages. Unchanged views stop before content loading, environment construction and rendering. Changed views require content whose viewHash matches the complete player projection. The initial read retries transient failures and mismatched pairs. Two failed rounds in a row count as a lost connection. Background reads also cover status/events, chronicle, relevant reports and live `draft` SSE synchronization from `drafts/<player>.json` to the open board, so orders, labour assignments and rolls written from the harness CLI (`preview --draft`, `roll`) appear immediately in the UI, with unchanged data suppressed before rendering.

The queue coalesces notifications received during a read and retries failures without requiring another event. Hidden pages pause publication and reconcile on return. Save/load barriers invalidate in-flight reads, and an uncertain or completed restore stays frozen until reload. Same-turn view updates retain an unsaved local edit and its save error, while authoritative remote `draft` updates adopt the externally persisted `drafts/<player>.json` when no local write is pending. A new turn resets the draft and obsolete save error. Disposal stops the stream, timer, queue and lifecycle listeners. Restored revisions can decrease, so request ordering and snapshot fingerprints govern freshness rather than a monotonically increasing revision.

The creator action strip remains reachable during long editing. Native validation opens a collapsed group before focusing its invalid field and keeps it above that strip. Server and network errors use a focused summary near the step heading. Desktop council tiles keep full names, roles, loyalty and conversation actions together. Narrow reading dialogs use the full available width within the same cascade layer as their variants.

## Season plan

The Season plan shortcut (P) opens a native dialog. Assigned clans and action budgets appear first, followed by a resource table, research and the previous season's logged changes. The wide view places labour beside the action entries, the resource table spans the dialog, and research sits beside the recap. Narrow layouts stack these sections. All actions reuse the existing assignment, planning, research and end-turn controls. Counter focus and scroll position survive rerendering. Pure agent-status messages leave this dialog unchanged. During the agents phase the next plan remains editable, while ending the season waits for the kernel to open it.

`data/saison.js` arranges stocks, reserved order costs, economic net and effective research costs from the kernel. Economic net excludes order reservations, while unresolved rolls, events and research spending can change the eventual balance. Missing forecasts remain unknown. An available forecast with no change for a resource means zero. The recap sums only resource events targeting the player in the immediately preceding report and retains the actual calendar season. Reload in planning fetches that report without replaying its highlights.

Labour work areas come from terrain yields and positive standing yield modifiers, plus the existing activities. When all clans (`core`) are assigned, `board.labour.full-hint` explains that a clan must be removed from another work area before increasing an allocation. A positive inherited unsupported allocation remains visible for reduction, but cannot be increased. Explicit edits pass the shared kernel validation. The labour section reports any locally idle resource work directly from the harvest forecast. The menu reads the application version from `/api/app`, whose demo capability also governs the optional offline continuation in Weltgeschehen.


## Studio draft integrity

All studio renderers must read a derived display copy of order probes. The canonical board model retains probe identifiers because withdrawing or replacing an order uses that identifier to preserve its roll in `draft.withdrawn`. Display probes use the current preview's `target`, `modTotal` and fingerprint. Stale or removed probes must not count as completed rolls. Main/minor labels use `art`, spatial markers use the order's actual parameters, and destiny milestones use `erreicht`. SVG controls must respond to Enter and Space as well as pointer activation. This corrects the existing studio contract without changing campaign rules or the chosen composition.


On phones, the module toolbar shares the second control row with map layers, below view navigation. Community work areas begin below that toolbar. The same placement holds while a bottom-sheet context is open, so navigation cannot intercept module clicks. The studio keyboard handler is scoped to studio SVG controls and does not duplicate the research wheel's own handling.
