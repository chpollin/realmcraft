---
title: New Game Design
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
related: [vision, game-design, frontend, world-packages, journal]
---

# New Game Design

## Entering a realm

The gallery, the one-sentence start and the saved Realm Document produce a prompt for the same game master in the player's existing AI harness. Copying the prompt advances no turn. The opening exchange depends on what the player brings.

- A portal supplies the setting and the situation already unfolding. In *The Hayfield Oath*, the player is the alder who remembers the promise. The game master can ask what the alder does or take up a first intention the player has already given.
- An open-role portal also supplies a question about the player's place in the scene. In the research lab, “I ask my team to arrange a blind comparison” can already establish the player's perspective. If the answer would change what the character can know or do, the game master asks one question from the scene. Suggested roles are examples. The Realm Document records the role once established.
- A founding sentence belongs to the player. Keep its wording and ask about one consequential detail it leaves open. A statement about working with research agents need not settle who directs the team, what the agents measured or how anyone will judge the results.
- A returning player brings the Realm Document. Resume at its last recorded position with the remaining resources, commitments and unanswered questions. Exact recovery of a local kernel campaign uses its named save. The portable document also supports continuation in a harness without local tools.

The shared contract lives in the [start prompt](../spielbrett/portale/start-prompt.js). After the player acts, record their intention and the outcome in order. Observations keep their source and an unanswered question stays open. The next exchange builds on that record. [Operations](operations.md#running-a-portal-scene) describes the local commands.

## Chat and browser roles

The following workshop procedure concerns the creation and planning of a seasonal campaign. The shared portal prompt can also start a free scene without compiling a world package.

The owner corrected the form-first interpretation on October 16 and extended the conversational control model into active season planning on October 17. The primary interface is a conversation in the existing harness. Its main agent speaks as the RealmCraft game master and storyteller in a calm, precise, slightly mysterious tone with dry humour, formatting player-facing replies as pure Markdown without fenced code blocks or bullet lists (`### REALMCRAFT v0.2.0` during discovery and `### REALMCRAFT v0.2.0 · <World Name>` once the world is named, a status line synchronized with the browser, a `>` blockquote for the diegetic scene impulse, `####` subheadings per option followed by a short readable paragraph with key terms in bold, and at the bottom of every step the four conversational control modes `Steuerungs-Modi`: Direct selection `Direktwahl` `I`, `II`, `III`, Combine `Verbinden`, Custom concept or free intention `Eigenes Konzept / freie Intention`, and Synthesis mode `Synthese-Modus` for `stimmige Kombination`, `spannende Kombination` or `neue Perspektiven`). During initialization it leads a two- or three-step diagnostic sequence from general concepts to story-specific setting elements (each offering two or three vivid options or free input) rather than form categories or a pre-built world dump, starting genre-open with universal concepts of core tension, agency and social or spatial organization without presupposing archaic or fantasy tropes, and asking at the end of the diagnostic sequence whether the setting is science fiction, fantasy, historical/real-world or another custom setting. It translates diegetic choices into the workshop packet quietly in the background without exposing internal enum keys (`highlands`, `settled`, `erkundung`), JSON field paths or revision numbers in player-facing prose. The browser displays the open diagnostic questions first and opens the companion view once the derived draft is published, followed by the real kernel preview. It has no second conversation field and cannot automatically read or send harness messages.

The copying action establishes a private workshop before returning a prompt bound to its id, runtime root and library generation. After reading the packet shape and supported choices, the main chat keeps `draft: null` and publishes the open diagnostic prompts in `questions` while discovering the player's direction, then derives and publishes the complete `draft` (marking assistant defaults as proposals in conversation) using the expected revision. Unanswered questions and unimplemented rule ideas remain explicit and block preview/start. The conversation can resolve an idea as fiction or supported choices with the player, or leave it for a separately authorized implementation task. Prose never becomes a hidden executable effect.

New revisions invalidate an earlier preview. Explicit Start reserves the exact reviewed draft and start key before asynchronous campaign creation. The workshop then refuses further publication. A failed or lost response retains that attempt for recovery. This prevents a later chat update from silently changing what is being started. [operations.md](operations.md#chat-led-realm-initialization) defines the helper procedure, and [data-contracts.md](data-contracts.md#chat-workshops) defines its stored boundary.

## Owner requirements

The October 15 conversation establishes these requirements.

- Players can describe a world and people freely, receive questions that develop their idea, edit the resulting draft and start a separate campaign.
- Setting, characters, player role and desired experience can be defined per campaign. A campaign's visual treatment should respond to that definition.
- Questions should be targeted, easy and enjoyable to answer. The conversation should help the player understand story and worldbuilding.
- The owner wants process observation, documentation and curation alongside the simulated initialization.

The seasonal compiler accepts a bounded set of mechanical choices. During a free scene a campaign can also activate a supported rule after its checks pass, as described in [Operations](operations.md#growing-a-mechanic-during-play). The existing kernel executes implemented primitives and modules, as described in [game-design.md](game-design.md). Free prose alone cannot add executable rules.

The owner subsequently constrained runtime game graphics to code-generated scenes. Image generation may support icons or design elements, but a world must not depend on generating a new raster scene for each change. The community-first composition is the preferred current exploration. The executable Hochland experiment and its limits are described in [frontend.md](frontend.md#community-prototype). This preference does not establish acceptance of the current drawing style or a visual grammar for every possible world.

## Evidence from the design conversation

The source is the owner conversation of October 15, 2026. Quotations below are short source excerpts. Interpretations are stated separately.

| Source statement or response | Design consequence |
|---|---|
| The owner requests free description, an editable generated draft and a new game. | The authoring conversation needs an explicit draft review before campaign creation. |
| The owner likes the layout with a community view beside a map, but rejects the style. | That arrangement is a candidate for a suitable campaign. It has no visual acceptance. |
| The owner calls the relief-map study too similar to Civilization. | Repeating that visual language would repeat an identified mismatch for this exploration. |
| The owner selects painterly 2.5D, then rejects the resulting image as cold and inauthentic. | The selected direction was exploratory. Increased image detail did not establish acceptance. |
| The owner asks for magic and technology and says “arbeiten mti daten cool” and “sie orchestreirt”. | These are interests for the current world exploration. Their fictional role remains to be developed. |
| The owner considers psykers and science fiction. | Both remain possibilities. Neither defines the campaign. |
| The owner likes the Dune 2 reference and expressly rejects copying it. | The specific effects of that reference still need to be identified before deriving a style. |
| The owner asks for three worlds, then questions their slop and clichés. | None of those worlds has been selected. Their names, peoples and laws remain assistant proposals. |

## Draft-led conversation to test

The owner chose to test a proposed whole-world draft after asking for a clearer overview of creation and the effects of decisions. The earlier activity question, scene choices and mood menu remain exploratory predecessors. The current proposal begins with a compact explanation of what the player is doing and how creation leads to play.

1. Propose a compact editable draft from the player's stated interests, with assistant defaults identified as proposals. World, community, extraordinary capabilities and player agency are the core fields. Show further details where requested.
2. Accept free changes or concrete alternatives. State what changed, preserve unrelated choices and distinguish added suggestions from the player's actual choices. Propagate changes into the next preview.
3. Offer a clearly named action to view a first-scene preview using the current draft. Preview is reversible. It can combine review and navigation, while the actual start remains a separate explicit action.
4. Begin the chat trial only on an explicit start choice. Show the first action's outcome and resulting state. A browser campaign requires its own supported creation flow and verified mechanics.

This is a revised design hypothesis. Generated walkthroughs show its wording and structural failure cases. Human comprehension, enjoyment and reading burden remain untested.

Ask follow-up questions where a decision affects the draft. Concrete alternatives can be combined or replaced. A philosophical question should be phrased through a situation the player can imagine. The authoring dimensions include atmosphere, moral character, colour, gods, belief, social organization, capabilities and their limits. A compassionate world can be serious, so those dimensions remain independently editable. Images may help communicate appearance, and the narrator's delivery has its own selected character.

## Findings from synthetic walkthroughs

The owner requested generated player responses and iterative subagent review. The [source transcripts and review dispositions](../research-artefacts/initialization/synthetic-iterations-2026-10-15.md) preserve the scripted scenarios. Their responses establish no owner preferences or human usability result. The iterations build on prior findings and use a harder final case, so they are not a controlled comparison.

The textual review yields these correction requirements for the next prototype.

- A request to travel leaves the travel form open. Mark a boat or wagon as an author suggestion until the player selects it or delegates the detail. Iteration 1 silently promoted ships into fact.
- A revision can change a community's residence while preserving mobile workshops. Remove superseded assumptions from the preview. A personal character can remain open while the player explicitly chooses community-level control for a chat trial.
- Describe an extraordinary capability's technical status before promising it in a real campaign. The fictional abilities in these transcripts remain chat prototypes; the implemented start exposes only supported mechanics.
- When wishes are in tension, explain possible scopes and ask for the intended relationship. Unlimited personal power and societal scarcity can coexist, but the reason scarcity persists remains a separate worldbuilding question in the final walkthrough.
- State what a proposed trial can reveal and what it leaves uncertain. Report the comparisons and independent observations the player requested. An unexplained observation is insufficient to claim a material effect.
- Narrate the consequences of the chosen action and leave further player-controlled decisions open. A test order does not also authorize a community policy decision. Autonomous participants need established scope for their own actions.

The synthetic review does not establish an accepted visual style or narrator audio quality. The browser implementation described below has its own regression evidence. The owner's confirmation of the next concrete prototype remains the acceptance step.

## Delegated setup

After the scene cards were formalized, the owner asked the facilitator to choose what fits best and set up a new game. This authorizes provisional defaults for the current chat prototype. It does not establish agreement with every fictional detail or a general preference for automatic creation.

The facilitator selects collaboration with intelligences because the owner explicitly expressed interest in data work and orchestration. Show the selected basis and a compact editable setup, then move to a first playable situation. Further authoring questions can arise from play. Whether this produces a better start remains a hypothesis until the player acts and reviews the experience.

The initial prototype state and observation cutoff are recorded in [the dated setup snapshot](../snapshots/initialization-2026-10-15.md). Canonical kernel campaigns remain subject to CLI-only writes.

## Free intentions and season curation during play

The owner also requests decisions beyond clicking through predefined browser order menus and uses direct conversation with the harness as the primary means of planning a season. While the browser board offers implemented order controls, research direction and council views as a visual perception and observation companion, it supplies no standalone LLM conversation.

During active season planning (`planning`), the game master in the harness chat uses fast subagents and kernel `preview` / catalogue reads to curate two or three concrete Season Action Packages (each combining 1 main action, up to 2 minor actions, clan labour allocation and research) in the unified `### REALMCRAFT v0.2.0 · <World Name>` pure Markdown layout with the four `Steuerungs-Modi` (`Direktwahl`, `Verbinden`, `Eigenes Konzept / freie Intention`, `Synthese-Modus`). When the player selects a package, combines elements or expresses a free intention in chat, the game master translates the choice into valid orders, writes the draft through `node engine/cli.mjs preview --as <player> --draft <file> --campaign <cid> --json` and records player 1d10 rolls through `node engine/cli.mjs roll`, while the server's `draft` SSE event immediately updates `drafts/<player>.json` on the open browser board. An intention outside the supported primitive set remains a design or development request until a kernel implementation exists.

## Spoken narrator

During the full-start simulation the owner requested that the offered scenes be read by a compelling storyteller and that the same experience be available in the game. None of the offered starting scenes had been selected when this request arrived. Spoken delivery is therefore a new presentation requirement, while its effect on world selection remains untested.

The narrator should have a recognizable delivery and accompany campaign creation. The owner selected calm, mysterious delivery with some dry humour. Gender, timbre, fictional identity and relation to the world remain open. This establishes a narration preference, while the emotional character of the world remains editable. The existing choices and transcripts should remain available, with playback, interruption, replay and voice volume controls. These interaction details are proposed acceptance criteria.

An earlier inspection of the board audio module found synthesized Web Audio cues and ambience, with no speech synthesis integration. Background audio was subsequently removed; the current contract retains finite feedback cues ([D25](decisions.md#d25-audio-feedback-without-background-loops)). The current tool inventory exposed no speech generation tool. A local System.Speech check exposed only an English desktop voice, so no German audio preview was produced. Narration quality and playback behavior have not been tested. Provider selection and implementation remain open.

## Observation and curation

Keep the following evidence distinctions throughout the simulation.

- Owner statements record what the player actually supplies or adopts.
- Assistant proposals preserve their tentative status until adopted.
- Observations describe what happened in the exchange and point to the relevant question or response.
- Hypotheses explain what might improve the process and require a later exchange to test them.

After a substantive exchange, note which question was asked, what it elicited, what remains unclear and whether the next question follows from the answer. Ask for clarification where the interpretation would materially shape the draft. Process notes should be brief enough to preserve the flow of play.

The earlier exchange supports a specific observation. The assistant repeatedly supplied extensive explanations and finished world sketches before a short adaptive question sequence was completed. This suggests that shorter exchanges may better fit the owner's request. The first bare activity question was subsequently rejected for offering too little. Short exchanges therefore need substantive examples or alternatives. Their effectiveness remains untested.

The assistant's critique of its sketches supplies provisional review criteria. A people needs social practices beyond an invented name and profession. Extraordinary effects need intelligible causal limits. Generated dilemmas need relationships and context. Test these criteria against later drafts and the owner's responses before treating them as accepted design principles.

Curate repeated findings into the responsible design section and record a coherent integration in [journal.md](journal.md). Fiction produced during play belongs to campaign memory under the [operations contract](operations.md). This development conversation does not authorize manual campaign-state writes.

## Implementation boundary and review

The owner authorized implementation of a free realm start on October 16. The secondary form workflow in `spielbrett/js/ui/realm-start.js` preserves the descriptions, supplies neutral defaults and offers explicit mechanical choices. For a seasonal campaign the chat workshop publishes confirmed choices into the same creation contract. The pure compiler in `engine/creation/realm.js` produces an independent package with authored identities, a curated development pool, new event cards and supported goals. It never infers mechanics from keywords. Landscape changes the real generator; way of life, strength, weakness and goal change kernel inputs. Council names and role labels remain descriptive; positions retain their supported council behavior.

`POST /api/realms/draft` creates the draft, `preview` validates and opens an in-memory campaign, and `start` installs the immutable package and creates a separate campaign through the CLI. The preview shows the known map, home, resources, council and goal that the compiled start uses. It supplies no generated first-scene artwork. The Weltenwerkstatt composition adds a reactive code-drawn schematic while editing, then terrain marks and a legend on the actual map. The schematic is labelled separately so it cannot be mistaken for the generated start. The interface explains this boundary before the mechanical choices. An unchanged return through description, editing and preview preserves an existing start attempt, including after a lost response. Actual description or mechanical changes invalidate it. The authoring contract and retry guarantees are in [data-contracts.md](data-contracts.md#realm-creation).

Existing packages and campaigns remain unchanged. On the seasonal board, an authored campaign opens in the community view for its landscape. A template campaign opens on the map. Players can switch views or open the map directly with `ansicht=welt`. Full prose is retained in the package and passed to the relevant later agent tasks. Worldbuilding conversation takes place in the existing harness chat, guided by the copied workshop prompt. No separate runtime text LLM, arbitrary capability compiler or spoken narrator is part of this implementation. Browser tests establish executable behavior; comprehension, enjoyment and artistic acceptance still require the owner's review.
