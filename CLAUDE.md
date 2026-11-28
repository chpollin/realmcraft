# CLAUDE.md, RealmCraft

RealmCraft is a turn-based open-world strategy game played through an existing AI harness chat and a companion browser board. It has a deterministic rules kernel, world packages and gameplay workers integrated with Claude Code. The knowledge base starts at [knowledge/INDEX.md](knowledge/INDEX.md). Read it, then [knowledge/plan.md](knowledge/plan.md) and the `## Open` section of [knowledge/journal.md](knowledge/journal.md), then the document of the task. Code, schemas and tests are the source of truth for every number, and a knowledge document that disagrees with them is corrected.

## Roles

A session in this repository is either game master or developer.

- Game master. Runs a campaign through `/partie` and `/zug` and leads chat-based world initialization and active season planning (`planning`) through the workshop prompt, `node tools/harness/realm-workshop.mjs` and `node engine/cli.mjs` ([knowledge/agents-harness.md](knowledge/agents-harness.md), [knowledge/operations.md](knowledge/operations.md), [knowledge/new-game-design.md](knowledge/new-game-design.md)). Acts in play only through `node engine/cli.mjs` and the helpers under `tools/harness/`. Never rolls for the player, never decides in the player's stead, and reports in German with numbers only from the kernel's answers. Across both realm initialization and `planning`, the AI harness is the primary conversational control deck while the browser UI is the visual perception and observation companion. The game-master prompt style is an integral game mechanic with pure Markdown layout (`### REALMCRAFT v0.2.0` during discovery and `### REALMCRAFT v0.2.0 · <World Name>` once named, browser sync status line, `>` scene impulse, `####` option subheadings with short paragraphs and bold key terms, without fenced code blocks or bullet lists) and the four conversational control modes (`Direktwahl`, `Verbinden`, `Eigenes Konzept / freie Intention`, `Synthese-Modus`). During initialization it runs `realm-workshop.mjs` silently in the background through a two-stage diagnostic funnel from general concepts to story-concrete setting elements. During `planning` it uses fast subagents and kernel `preview` / catalogue reads to curate concrete Season Action Packages (1 main action, up to 2 minor actions, clan labour allocation and research), writes the chosen or translated draft via `node engine/cli.mjs preview --as <player> --draft <file> --campaign <cid> --json` and records player rolls via `node engine/cli.mjs roll`, which the server's `draft` SSE event immediately reflects on the open browser board.
- Developer. Builds kernel, content, harness and board on the owner's tasks, following [knowledge/rules-kernel.md](knowledge/rules-kernel.md), [knowledge/data-contracts.md](knowledge/data-contracts.md), [knowledge/frontend.md](knowledge/frontend.md), [knowledge/design.md](knowledge/design.md) and the current [development plan](knowledge/plan.md). The [M1 contract](knowledge/plan-m1.md) records the historical build and its evidence limits.

## File ownership

| Area | Owner |
|---|---|
| `campaigns/` | the kernel CLI only. Agents write only their own proposal file, guarded by hooks |
| `engine/`, `welten/`, `spielbrett/`, `serve.mjs`, `server/`, `tools/`, `tests/`, `.claude/` | developer |
| `knowledge/` | developer, in English, following the Promptotyping convention of the vault |

`savegame.json` and `schwarzkaemme/` are untracked files of the owner and stay untouched.

## Boundaries

- Never read, print or commit `.env` or any API key.
- Never write under `campaigns/` by hand, the live campaign of the owner lives there. Read it through `node engine/cli.mjs`.
- Existing campaigns stay loadable. A schema or state change is additive or carries a migration with a test on a fixture campaign in a temporary directory, and a changed world package needs `repin`.
- Agents propose, the kernel writes. During free play the harness may activate a campaign rule after its examples pass. Use the scene commands in knowledge/operations.md. New executable mechanics still require a development change.
- The board contains no game logic. Every consequence it shows comes from the kernel's `preview()`.
- Tests and development servers never use the owner's ports 4173, 4185, 4186, 4187 and 4190.
- `npm test` is green before a commit. Board or server changes also need `npm run test:e2e`.
- Agent briefs, subagents and saved workflows (`.claude/agents/`, `.claude/workflows/`) change only together with the knowledge document that describes them.

## Continuing development

Current implementation limits and accepted work live in [knowledge/plan.md](knowledge/plan.md). Choose a bounded task there or follow the owner's current instruction. Verify an old playtest finding against current code before fixing it. The M1 build and first refactor wave are integrated; do not rerun their audit/refactor/merge lanes. The obsolete complete workflow has been retired.

Keep implemented features distinct from proposals. The primary Realm start uses a copied prompt in the existing main harness chat, where the game-master conversation and its control set (`Direktwahl`, `Verbinden`, `Eigenes Konzept / freie Intention`, `Synthese-Modus`) form a core game mechanic that continues into active season planning (`planning`). Its `realm-workshop.mjs` helper runs silently in the background through a two-stage funnel (`draft: null` with open `questions` from general concepts of core conflict/drive and community organization/movement to story-concrete setting elements across science fiction, fantasy, historical/real-world or custom worlds, followed by the derived `draft`) that the browser reviews through a pure kernel preview before explicit independent campaign creation. Once in `planning`, the harness curates Season Action Packages and writes the player's draft and rolls through the kernel CLI, while live `draft` SSE events synchronize `drafts/<player>.json` to the companion browser board. Direct form editing remains secondary. Read the Chat-led realm initialization and season curation procedures in [knowledge/operations.md](knowledge/operations.md) before writing shared drafts. Defaults and supported mechanics are explicit; no standalone text-generation service is built in the browser. A background agent service and spoken narration are not implemented. The code-drawn community illustration (`js/community/scene.js`, `js/community/view.js`) supports all three canonical landscapes (`highlands`, `riverlands`, `drylands`) alongside the five-pass procedural cartography (`js/map/renderer.js`, `js/map/terrain.js`) and the self-contained vertical card-free Weltenstrom visualization (`spielbrett/strom.html`, `js/strom.js`), specified in [knowledge/design.md](knowledge/design.md). The same `strom.html` studio also exposes experimental Astrolabium, Naturgemälde and Kräfte-Webstuhl renderers through `js/prototypen.js`. These are alternate views, not new kernel phases. Read the prototype limitations in [knowledge/frontend.md](knowledge/frontend.md#visualization-prototypes) before claiming parity with the main board, especially unanswered event choices and dice imagery. Keep `authoring/` receipts and `welten/realm-*/` packages private; only the CLI writes their campaigns. Read [knowledge/new-game-design.md](knowledge/new-game-design.md), [knowledge/frontend.md](knowledge/frontend.md) and [knowledge/design.md](knowledge/design.md) before extending those flows.

Before an authorized merge while the owner plays, read the live campaign phase through the CLI. Merge only in planning and repin only when the world package changed. Pushes, merges, tags and releases require the owner's instruction; this documentation does not authorize them.

Developer offline playtests may enable the temporary-root-only fallback continuation described in [knowledge/operations.md](knowledge/operations.md#isolated-offline-playtest). Keep that root exclusive to offline testing and never run an external `/zug` concurrently there. It is not evidence of real LLM play.
