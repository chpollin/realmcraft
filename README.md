# RealmCraft

RealmCraft is a turn-based narrative simulation played in your AI harness. A *realm* is the world of one game. A *portal* gives you a situation in which to begin. You decide what to do in your own words. In the travelling theatre, for example, you have one afternoon before the guest show. Rehearse a cue and the dragon can improvise with the lead. Spend the afternoon repairing the lift and the troupe can stage an entrance through the floor.

## Start a game

Open the [portal gallery](https://chpollin.github.io/realmcraft/spielbrett/portale/#realms) and choose a situation, or select **Create a realm** to start with a sentence of your own. Copy the opening prompt into your AI harness. The browser shows the scene and the chat runs the game.

Your Realm Document records your decisions, their consequences and what remains open. To continue a portable game, choose **Game menu**, then **Open a Realm Document**, and copy the continuation prompt into your chat. GitHub Pages supports this handoff. A locally connected campaign can also show confirmed moves and mechanics in the browser.

## Run the local companion

Use Node 21 or later. From the repository root, run

```sh
npm install
npm run serve
```

Open [the local gallery](http://localhost:4173/). For the seasonal strategy campaign, open **Game menu** and choose **Simulation inspector**.

## Play a seasonal campaign with Claude Code

In a seasonal campaign you lead a people through a generated hex world. You assign labour, explore, research and negotiate. The rules kernel calculates costs and consequences. Agents propose achievements, events and rival actions, and the kernel validates them before they enter the campaign.

1. Start Claude Code in the repository.
2. Open New game, copy its starting prompt into the existing harness chat, develop and review the shared draft, then explicitly start it on the board. Alternatively use the separate manual/template start, `/partie neu hochland 48213 bergnomaden hochland-1`, or in the terminal with `node engine/cli.mjs new hochland --seed 48213 --as bergnomaden --id hochland-1`.
3. A freely authored realm opens planning directly with validated pool content. A package/template or CLI start first needs `/zug` to run the initial agent round.
4. Roll your probes on the board, end the turn on the board and type `/zug`. The game master resolves the season and the agents work while you plan the next one.

Use Save or Load in the game menu, or Saved games beside a campaign on the start screen. Pending orders and labour changes are flushed before saving or loading. Loading asks for confirmation and first retains the current plan as an automatic backup. A completed game can also load an earlier save. The same commands remain available in the planning phase (`node engine/cli.mjs save --name <label> --campaign <cid>`, `saves`, `load --slot <slot>`); loading first saves the current state automatically. Without agents a campaign also runs from the CLI alone, with pool content and a fallback policy for the rivals. The runbook is [knowledge/operations.md](knowledge/operations.md).

## Tests

```sh
npm test                                   # static check, unit and acceptance tests
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e # browser tests in the installed Chrome
npm run test:fuzz                          # seeded fuzzing of validator, kernel and ingest
npm run sim:balance                        # headless balance simulation over many seeds
```

Details in [knowledge/testing.md](knowledge/testing.md).

## Structure

- `engine/` rules kernel, modules, content validator, schemas, world generator, fallback AI, harness IO and CLI.
- `welten/` world packages.
- `spielbrett/` game board.
- `serve.mjs`, `server/` development server with the campaign bridge.
- `.claude/` subagents, the commands `/zug` and `/partie`, hook settings.
- `tools/hooks/`, `tools/harness/` hooks and helpers of the agent harness. `tools/sim/` balance simulation and fuzzing, `tools/portraits/` portrait generation.
- `tests/` unit, acceptance and end-to-end tests.
- `knowledge/` specification, architecture, decisions, playtests and journal.
- `campaigns/` running campaigns, private and ignored by git. Authored packages under `welten/realm-*/` and start receipts under `authoring/` are private runtime data too. Back up the campaign together with its package.

The earlier games and the old savegame dashboard are preserved in the git history and the local branch `archiv/vor-neuaufbau`.

## Promptotyping

RealmCraft is a [Promptotyping](https://dhcraft.org/Promptotyping/) project by [Christopher Pollin](https://dhcraft.org) (DHCraft).

## License

Code is released under the MIT License (see `LICENSE`). Documentation, knowledge documents and other text are licensed under CC BY 4.0. Third-party material keeps the rights of its holders.
