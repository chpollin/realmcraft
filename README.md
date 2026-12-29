# RealmCraft

RealmCraft is an open-source role-playing game on a map, in a world you invent. You run it on your own computer with your own Claude account. You choose a goal and write, in whatever language you speak, what your people should do. Claude, an AI by Anthropic, plays everyone else in your world, while a small program rolls the die and applies the rules. One to four people take turns at one screen.

![The game in English, with an order on the map and what it can bring and cost](site/map.webp)

You click who goes where and write what they should do. You can try anything. Before the die is rolled you see how likely it is, what you gain and what you lose, and if Claude has overlooked something that helps you, you can say so. Your opponents, each played separately by Claude, follow their plans across the same map. Whatever you do the same way for the third time becomes a rule of this world, and it applies to you too. All rules are in one short [rulebook](realm/languages/en.md), also [in German](realm/rules.md).

The game is an experiment. LLMs have played it over several rounds, and no complete game by a person is recorded yet. It is made for adults and does not soften violence.

## Play

You need Git, [Node](https://nodejs.org) 21 or later and [Claude Code](https://claude.com/claude-code), installed and signed in on the same computer. The game itself costs nothing, but playing uses up part of what your Claude account allows. The drawings are computed in an installed Chrome.

```sh
git clone https://github.com/chpollin/realmcraft
cd realmcraft
npm install
npm run realm       # then open http://127.0.0.1:4322/
```

## Make it yours

- The world comes from you. One sentence is enough to begin, and Claude asks about the rest.
- The language is chosen at the foot of the first page. English and German come with the game. Any other language is translated by Claude once, which takes a few minutes, and stays on your computer. A world keeps the language it was invented in. Languages written from right to left have not been tried.
- The look is chosen by Claude for each world, from pencil and woodcut to lines of light, and changes with what happens. You can ask for one when you invent the world.
- The rules can be changed by anyone who opens this folder in Claude Code and says what should be different. The text lies in [realm/rules.md](realm/rules.md) and [realm/languages/en.md](realm/languages/en.md), the numbers in [realm/core/](realm/core/), and what Claude is told in [realm/prompts/](realm/prompts/).

## Two earlier versions

The first browser version, in German, lets one to four people keep a small community alive for a fixed number of rounds.

```sh
npm run draw        # once, draws the ready worlds
npm run play        # then open http://127.0.0.1:4321/
```

The game in conversation is for one player, in any language the LLM speaks, and also runs with other AI harnesses that can connect MCP tools or run shell commands.

- In Claude Code, start a session in this folder, allow the project's `realmcraft` server and type `/spielen`.
- In another harness, register `node game/mcp.mjs` as an MCP server and ask the LLM to start RealmCraft.
- Without MCP, let the LLM run `node game/cli.mjs guide` and follow what it prints.

Your games are files in `games/` and stay on your machine. The conversation itself goes to the provider of your LLM.

## Development

```sh
npm run test:game            # rules and commands of the game
npm run test:realm           # the game after the open rulebook, without an LLM
npm run test:play            # the first browser version, without an LLM
npm run test:shared          # the drawings, signs and sounds
node tools/game-balance.mjs  # how simulated attitudes fare
npm run test:unit            # the hooks that guard older campaigns
npm run check                # syntax of every module
npm test                     # all of these tests and the check
```

What the game is meant to be, its rules and its architecture are documented in [knowledge](knowledge/INDEX.md).

## The earlier game

Until December 2026 RealmCraft was a portal game with a seasonal strategy campaign on a hexagonal map. Its code and documentation, the gallery of its portals included, end at [this commit](https://github.com/chpollin/realmcraft/tree/319056a). The [website](https://chpollin.github.io/realmcraft/) shows the current game.

## Promptotyping

RealmCraft is a [Promptotyping](https://dhcraft.org/Promptotyping/) project by [Christopher Pollin](https://dhcraft.org) (DHCraft).

## License

Code is released under the MIT License (see `LICENSE`). Documentation, knowledge documents, worlds and other text are licensed under CC BY 4.0. Third-party material keeps the rights of its holders.
