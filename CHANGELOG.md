# Changelog

Each version has a section with its number, its date and its review state. Built means that agents built the state and the tests of the repository pass. Reviewed means in addition that independent agents without prior knowledge examined it and report no essential finding, and that the documents agree with the code. Validated means in addition that a person named by role accepted it for a named purpose. Below 1.0 everything may still change.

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
