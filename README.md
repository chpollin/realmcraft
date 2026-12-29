# RealmCraft

> At Easter the Croats came through the Werra valley, and since then there has been no village. There is the church, the wall around it and fourteen people who sleep among the graves, because the wall is highest there. The grain lies in the crypt. It is stretched with acorns and will not last until March. In autumn you buried the small bell so that nobody could turn it into money, four ells deep, wrapped in straw. It has rung three times since. Each time somebody was dead in the morning.
>
> Tonight it rang again, and nobody has died yet. In the charnel house lies a rider they pulled off his horse yesterday. His leg is open to the bone, and he is wearing the old pastor's coat. Velten has laid out a rope and a funnel, neatly side by side. He says the man knows where the others keep their grain. Kuna sits next to him and has given the rider water. Gela comes with the key, but draws it back when you reach for it. “First you tell me one thing,” she says. “What is this going to be, if you are the one who decides?”

This is how „Die Glocke unter der Erde“ begins, an example world set in Hesse in the winter of 1637. You answer in your own words, and the game will remind you of your answer at the end.

RealmCraft is a game led by an LLM. You invent a world in a talk with the LLM. You say where it is, who lives there, what they believe and which laws they have, the LLM adds to it and asks back, and when you say so it builds the world. In this world you say what you do in your own words. Whatever you do repeatedly becomes a rule there, and it binds you too. In a trial game of the first version, played by an LLM, the player kept taking what others had, first the grain on a passing cart and later the stores of a camp. One morning a sentence was nailed to the church door, “What is outside belongs to whoever fetches it”, and from then on it held for the player as well.

The LLM leads the game and gives the people their voices, while a small program computes what happens, so every development can be traced to your deeds. The first versions end after a fixed number of rounds with a trial, and the one developed further goes on over chapters for as long as you like. A few finished worlds in German are included as examples for the first versions. The game does not soften violence, and the world with the bell is especially harsh.

## State

There are three ways to play. In conversation the game is for one player. In the browser one to four people share a computer, and there are two versions. In the first they shape a community that has to survive. In the second, which is developed further, they play in a world of any size after an open rulebook, set their own aims and go on over several chapters. LLMs have played all three. The owner has tried the version developed further before it had its map, and no complete game by a person is recorded.

## Play

You need [Node](https://nodejs.org) 21 or later and an AI harness that can connect MCP tools or run shell commands.

```sh
git clone https://github.com/chpollin/realmcraft
cd realmcraft
npm install
```

### In the browser

This needs [Claude Code](https://claude.com/claude-code), installed and signed in on the same computer. The drawings are computed in an installed Chrome.

```sh
npm run realm       # then open http://127.0.0.1:4322/
```

This is the game after the [open rulebook](realm/rules.md). It is played on a map. You tell your people in your own words what to do, Claude says what helps and what is at stake, the dice decide, and foreign powers, each led by a Claude of its own, follow their plans. The first version, in which the players keep a small community alive, stays playable.

```sh
npm run draw        # once, draws the ready worlds
npm run play        # then open http://127.0.0.1:4321/
```

### In conversation

Connect your LLM in one of these ways.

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
