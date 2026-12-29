---
title: Index
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
version: "0.6"
language: en
created: 2026-12-28
updated: 2026-12-30
template:
  name: Index template
  version: 0.6
  url: https://dhcraft.org/Promptotyping/templates/index.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [project, hot-seat-concept, specification, game-rules, play-evidence, llm-game-research, lessons, historical-setting, design, architecture, testing, journal]
---
# Index

RealmCraft is a game led by an LLM. The players invent a world, and what they do repeatedly becomes a rule that binds them too. Code, worlds and tests decide wherever a document disagrees with them.

`realm/` is the version developed further, a role-playing game on a map for one to four people at one computer, started with `npm run realm`. To carry it on, read Open in the [journal](journal.md), the [rules every change keeps](specification.md#rules-every-change-of-realm-keeps), the rulebook, the [README](../realm/README.md) and then the document of the task.

| Document | Read it when |
|---|---|
| rulebook, [in German](../realm/rules.md) and [in English](../realm/languages/en.md) | anything about the rules is asked |
| [specification.md](specification.md) | something is built or a decision is to be understood |
| [project.md](project.md) | the aim, the owner's decisions, the principles or the scope matter |
| [architecture.md](architecture.md) | code is changed or a harness is connected |
| [design.md](design.md) | anything players see or hear is planned, the website included |
| [testing.md](testing.md) | a change is to be checked |
| [lessons.md](lessons.md) | a rule, a prompt or a safeguard is designed |
| [play-evidence.md](play-evidence.md) | a mechanic is weighed against what happened in actual games |
| [llm-game-research.md](llm-game-research.md) | the role of the LLM or MCP is to be justified |
| [journal.md](journal.md) | work is resumed or its history matters |
| [draft of the map](../snapshots/concept-map-2026-12-28/README.md) | it matters how the map was planned |

## Terms of `realm/`

Code and prompts name things in German. Hot seat means that several people take turns at one screen, as the owner decided. The English page says truth for thing and sheet for leaf.

| Term | Meaning |
|---|---|
| Aim (Ziel) | What the player wants. Five signs say when it is reached. |
| Chapter (Kapitel) | The rounds until an aim is reached or a foreign power completes its plan. |
| Crack (Riss) | A lasting harm to something on the leaf. The second one is its end. |
| Foreign power (fremde Macht) | Somebody or something with a plan of six steps that goes on without the players. |
| Game master (Spielleitung, in `game/` Spielleiter) | The LLM that weighs or translates deeds, narrates and voices the people. It computes nothing. |
| Leaf (Blatt) | Everything that holds in the world and is known to the players. |
| Living world | The world the browser draws from a sentence on the website and the first page. |
| Notch (Kerbe) | What helping costs. Two make the price of a thing due. |
| Order (Befehl) | What one of the players' own people is told to do, and where. |
| Root (Wurzel) | The one sentence from which voice, names, sounds, drawing and laws of a world follow. |
| Rule (Regel) | What binds everyone in a world, from the first day or since a third deed of a kind. |
| Rumour (Gerücht) | A place the players have only heard of. It can be false. |
| Sign (Zeichen) | A sentence by which one knows that part of the aim is reached. |
| Store (Vorrat) | The one scarce thing, which is counted. |
| Thing (Setzung) | A person, people, place, law, power, stock or piece of knowledge with one sentence, a strength and a price. |

## Earlier versions

- `play/`, the first browser version, also called the browser game, lets one to four people shape a small community. It uses the rules in `game/` and starts with `npm run play` ([README](../play/README.md)).
- `game/` is the game in conversation for one person, also called the new game ([guide](../game/guide.md)).
- The earlier game is the portal and strategy game until December 2026, at commit [`319056a`](https://github.com/chpollin/realmcraft/tree/319056a/knowledge).

| Document | Read it when |
|---|---|
| [game-rules.md](game-rules.md) | rules or worlds of `game/` and `play/` are concerned |
| [hot-seat-concept.md](hot-seat-concept.md) | it matters what `play/` makes of an invention |
| [historical-setting.md](historical-setting.md) | a historical world such as „Die Glocke unter der Erde“ is written or changed |

The recorded games reveal secrets. Those of „Die Glocke unter der Erde“ and the invented worlds are in German.

- [First playtests](../snapshots/new-game-playtests-2026-12-28.md) in „Die Mitschrift“ and „Die zweite Luft“
- „Die Glocke unter der Erde“ with violence, [decent](../snapshots/playtest-glocke-decent-2026-12-28.md), [ruthless](../snapshots/playtest-glocke-ruthless-2026-12-28.md) and [pragmatic](../snapshots/playtest-glocke-pragmatist-2026-12-28.md)
- [An invented world](../snapshots/playtest-own-world-2026-12-28.md) and [an invented circus](../snapshots/playtest-own-world-circus-2026-12-28.md)
- [The earlier game](../snapshots/playtests-earlier-game.md), with the owner's judgements

### Terms of `game/` and `play/`

The [game rules](game-rules.md) explain bond (Verhältnis), deed (Tat), keeper (Hüter), move (Zug), open and secret deed (offene, heimliche Tat), reading (Deutung), situation (Lage), trait (Haltung) and trial (Prüfung). Key, secret deed and trace are proposals of the agent.

| Term | Meaning |
|---|---|
| Belief (Glaube), `lore` in the files | A sentence that is true in an invented world and from which the rules compute nothing. |
| Campaign with a game master (Spielleiterpartie) | A game of May to July 2026 led by an LLM, without a program for the rules. |
| Creed (Satz vom Anfang) | What community the player wants. |
| Custom (Brauch) | A rule of the community, mostly grown from repeated deeds. |
| Key (Schlüssel) | Whoever holds it speaks for the community. |
| Law of the world (Gesetz) | A custom in force from the first day. |
| People (Volk) | A group of an invented world with its own way of life. |
| Trace (Spur) | What a secret deed leaves behind. The command `trace` shows the deeds behind a custom. |
