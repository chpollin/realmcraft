# RealmCraft

RealmCraft is a world-building and role-playing game, led by a frontier LLM through the AI harness on your computer. One sentence becomes a world with its own places, powers and laws. The LLM plays every character and every rival, while a separate engine rolls the dice and enforces the rules. What you do three times becomes law, for you as well.

![The game in English, with an order on the map and what it can bring and cost](site/map.webp)

You click who goes where on the map and write what they should do. Before the roll you see the odds, the gain and the price, and you may object. The rival powers, each played by an instance of the LLM of its own, follow their plans across the same map. All rules stand in one short [rulebook](realm/languages/en.md), also [in German](realm/rules.md). One to four people play at one screen.

This is version 0.4.0, built. Agents without prior knowledge have played whole chapters of it in the browser, and no person has finished one yet. The [changelog](CHANGELOG.md) says what was checked and what was not. The game is an experiment. It is made for adults and does not soften violence.

## Play

Paste this into Claude Code, Codex or another AI harness that can run commands. It follows [START.md](START.md).

```
Clone https://github.com/chpollin/realmcraft, follow its START.md and start the game for me.
```

By hand you need Git, [Node](https://nodejs.org) 21 or later, an installed Chrome and a graphics card, which compute the drawings, and a harness that is signed in.

```sh
git clone https://github.com/chpollin/realmcraft
cd realmcraft
npm install
npm run realm       # then open http://127.0.0.1:4322/
```

The game uses Claude Code or Codex, whichever it finds first, and `REALMCRAFT_HARNESS=codex` chooses. `REALMCRAFT_COMMAND` names any other program that reads a text and writes an answer, as a JSON list, for instance `["ollama","run","<model>"]` for a local LLM. A full round was played with Claude Code and with Codex. No local LLM has been tried, and small ones are expected to break the form of the answers. Playing uses the account of the harness.

If your world lies at a real place, the game looks that place up. It sends the names of the place and its surroundings to OpenStreetMap, and fetches photographs from Wikidata and Wikimedia Commons. Nothing else of your world goes there. `REALMCRAFT_LOOKUP=off` prevents it.

## Make it yours

- The world comes from you. One sentence is enough to begin, and the LLM asks about the rest.
- The language is chosen at the foot of the first page. English and German come with the game. Any other language is translated by the LLM once, which takes a few minutes, and stays on your computer. A world keeps the language it was invented in. Languages written from right to left have not been tried.
- The look is chosen by the LLM for each world, from pencil and woodcut to lines of light, and changes with what happens. You can ask for one when you invent the world.
- The rules can be changed by anyone who opens this folder in an AI harness and says what should be different. The text lies in [realm/rules.md](realm/rules.md) and [realm/languages/en.md](realm/languages/en.md), the numbers in [realm/core/](realm/core/) and, for the die, in [bands.js](realm/public/js/bands.js), and what the LLM is told in [realm/prompts/](realm/prompts/).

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
npm run test:shared          # drawings, signs, sounds, harness and website
node tools/game-balance.mjs  # how simulated attitudes fare
npm run test:unit            # the hooks that guard older campaigns
npm run check                # syntax of every tracked module
npm test                     # all of these tests and the check
```

What the game is meant to be, its rules and its architecture are documented in [knowledge](knowledge/INDEX.md).

## The earlier game

Until December 2026 RealmCraft was a portal game with a seasonal strategy campaign on a hexagonal map. Its code and documentation, the gallery of its portals included, end at [this commit](https://github.com/chpollin/realmcraft/tree/319056a). The [website](https://chpollin.github.io/realmcraft/) shows the current game.

## Promptotyping

RealmCraft is a [Promptotyping](https://dhcraft.org/Promptotyping/) project by [Christopher Pollin](https://dhcraft.org) (DHCraft).

## License

Code is released under the MIT License (see `LICENSE`). Documentation, knowledge documents, worlds and other text are licensed under CC BY 4.0. Third-party material keeps the rights of its holders. Maps of real places are © OpenStreetMap contributors (ODbL), and each photograph names its author and licence in the game.
