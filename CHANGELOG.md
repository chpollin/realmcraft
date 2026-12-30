# Changelog

Each version has a section with its number, its date and its review state. Built means that agents built the state and the tests of the repository pass. Reviewed means in addition that independent agents without prior knowledge examined it and report no essential finding, and that the documents agree with the code. Validated means in addition that a person named by role accepted it for a named purpose. Below 1.0 everything may still change.

## 0.4.0, 2026-12-30, built

Every world has a map of its own kind, and a world at a real place lies on the real map.

### New

- The map has a form of its own in each world, namely open country, a town with streets, islands, rooms, storeys or a network. The LLM chooses it from the world.
- A world at a real place gets the real map. River, streets, railways and parks come from OpenStreetMap, the places lie where they are, and photographs from Wikimedia Commons are drawn anew in the pencil of the world. At a coast the sea is drawn too.

### Changed

- The choice of an aim is shorter, and the text about a new world stands on a surface of its own.
- The leaf shows faces and signs and beside them the one thing that was chosen. Deeds, story and rulebook are divided in the same way, and the story of a chapter by its rounds.
- Names on the map give way to people and to each other, and what happened in the last round leaves the map when an order is given.
- The panel of the powers says that a power can also attack instead of following its plan.
- An objection that changed nothing says that the order still stands.
- More than six people fit into the panel, and what can be added to an order stands directly under its chance.

### Corrected

- A game could not begin when a group with a name of several words was looked for in the first scene.
- Between players a secret agreement no longer shows by a notch, by a mere question or in the telling of a failed secret deed, and whoever finds something changed in secret reads what it says now.
- Drawings after photographs no longer look like negatives in worlds with dark paper.

### Checked

- The tests pass, among them new ones for the forms of the map, the lookup of real places and the sea.
- Three new agents played whole chapters with the real LLM, in a building, in a real port and, two at one table and in English, in a network. [What they found](knowledge/play-evidence.md#maps-of-different-forms) is documented.

### Not checked

- The corrections after these games have tests or were looked at in pictures, and no agent has played them again. For this reason the version is called built.
- Open country, islands and rooms on one floor were looked at and not played through a chapter.
- In a dense real town at 1280 by 800 pixels names can still touch each other.
- The map service and the picture archive can refuse or be slow. Then the map stays invented or without photographs.

## 0.3.1, 2026-12-30, built

Secrets between players stay secret, and agreements with powers mean what they say.

### Changed

- The LLM that answers aloud no longer receives what a player did in secret, nor the counts it changed. A separate call only says whether something hidden is in the way. A secret order warns beforehand when everybody will see what it changes.
- An agreement says before the roll whether the plan of the power rests and whom it spares, and the power keeps to it unless it openly breaks its word. Whoever attacks it acts against the agreement, which gets a crack and ends with the second. A power leaves the place it has promised to spare.
- An announced first wound stays one, even if two orders of a round risk it. A price hits only the one it was asked of. Nobody can give orders to the person another player plays.
- A sign for the aim that is no longer true can be lost again, and the game says so.
- After the years between two chapters the page lists who of one's own side has moved, and the people named in the first scene stand where it plays.
- Names on the map stay clear of the panels, long names are parted between syllables, and six people fit side by side.

### Corrected

- Beyond a certain length of the instructions no order was answered on Windows. They are now handed over as a file.
- A damaged file of a game is named and shuts out no other, and numbers far beyond the map no longer stop the server.

### Checked

- The tests pass, among them new ones that look for secrets in what the LLM and the page receive and that hold the numbers of the rulebook against the program.
- New agents without prior knowledge played five games with the real LLM, two alone and three for two, in German and English. In the last two nothing blocked and nothing was lost. [What they found](knowledge/play-evidence.md#games-with-signs) is documented.

### Not checked

- The corrections after the last two games have tests, and no agent has played them again. For this reason the version is called built.
- In the middle of a chapter a telling can still show somebody elsewhere than the map. The map holds.
- What 0.3.0 names as not checked is still open.

## 0.3.0, 2026-12-30, built

One to four people build their own world in the browser and play a whole chapter on the map to its end, without an explanation from outside and without losing the game.

### New since 0.2.0

- The game after an open rulebook in `realm/`. A world grows out of a talk and has a root, one sentence from which its voice, names, laws, drawing style, colours, weather and sounds follow. The numbers of people, powers and laws are drawn by lot. Orders are given on the map in one's own words, and odds, gain and price can be read before each roll.
- The map fills the window like the page of a strategy game, with a clock for each power, portraits of one's own people, dice that fall on the map and an order card made of signs and few words. All sounds are computed in the browser and come from the material of the world.
- Every rival power is played by a call of the LLM of its own and follows a plan across the map.
- Several people play at one screen, with secret aims, secret deeds and attacks that can be answered.
- The game speaks German and English, and any other language after a translation by the LLM.
- Claude Code, Codex or another program that reads a text and writes an answer can lead it. One start prompt sets everything up.
- The website shows worlds that come into being in the browser.
- The first browser version in `play/` and the game in conversation in `game/` stay playable. The strategy game with portals has left the repository. It ends at commit `319056a`.

### Checked

- The tests of all parts pass, among them whole games over HTTP with fixed answers.
- Agents who knew nothing of the game played whole chapters in the browser with mouse and keyboard, alone, for two and for four, in German and in English, with real Claude and with fixed answers. Their essential findings were corrected and the way was played again by new agents, in eight rounds. In the last one a chapter was won without a blocked page, a loss or a shown secret, and three deviations from the rulebook were found. [How they check](knowledge/testing.md#whole-chapters-by-agents-without-prior-knowledge) and [what they found](knowledge/play-evidence.md#games-with-signs) is documented.
- An agent with a fresh context compared the documents and both rulebooks with the code. Another compared the rules on store, prices, agreements and chapters with it, and its essential findings were corrected.

### Not checked

- The corrections after the last round have tests, and no agent has played them again. For this reason the version is called built.
- The game is made for a desktop. Phones were not checked.
- No sound was judged by ear.
- No person has played a chapter yet. Whether the game is exciting, and how people treat each other at one table, is unknown.
- No local LLM was tried, and no whole chapter was led by Codex.
- Languages written from right to left were not tried.
- Whether distances, the store and the pace of the powers are balanced was not measured.

## 0.2.0, 2026-10-17, built

The earlier strategy game with season planning. The number stayed in `package.json` until the game was rebuilt in December 2026, and it was never tagged.
