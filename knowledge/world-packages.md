---
title: World Packages
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://lisa.gerda-henkel-stiftung.de/digitale_geschichte_pollin
status: complete
language: en
created: 2026-10-03
updated: 2026-10-04
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.5)
related: [rules-kernel, data-contracts, game-design, glossary]
---

# World Packages

A world package under `welten/<id>/` carries everything that makes a world different, from generator and terrain to calendar, resources, stats, peoples, councils, tuning, AI profiles, labels, image style and the content from which the game draws developments, events and destinies ([decisions.md](decisions.md), D3). The kernel reads a package only through `engine/core/env.js`. Every file names its world id, so a file copied into the wrong package is caught. Hochland is the first and only package.

## Files

| File | Content | Validated by |
|---|---|---|
| `welt.json` | generator parameters (chunk size, elevation, moisture, temperature, thresholds), terrains with move cost, sight, buildability and base yields, deposits, start rules, name parts | `engine/world` |
| `regeln.json` | calendar, resources with value and cap, stats with base, tag vocabulary with breadth, people templates, council templates, `tuning`, AI profiles, module bindings | schema `regeln` |
| `labels.json` | every visible text by key, with `locale` | schema `labels`, `missing_label` for every kernel label key of `kernelLabelKeys()` in `engine/content/validate.js` (probe bands, loyalty bands, order types), and the content test of the package requires a text for every further label key the content implies |
| `style.json` | image style and image types, accent tokens | schema `style` |
| `content/entwicklungen.json` | start endowment (tier 0) and world pool developments | schema `entwicklungen` plus the validator |
| `content/ereignisse.json` | event cards per band | schema `ereignisse` plus band budget |
| `content/bestimmungen.json` | start destinies and destinies for later switches | schema `bestimmungen` plus difficulty |

`node engine/cli.mjs validate welten/<id>` validates the whole package, including that every development is reachable from a start endowment and every label key exists. `new` and `repin` run the same check and refuse a package that fails it.

## Pinning and repin

A campaign pins the package by hash in `world.lock.json` and in `state.campaign.world.hash`. The map is never stored, so a changed `welt.json` would change the world of a running campaign. Therefore a changed package refuses every transition (`cli.world_drift`, exit 4) until `node engine/cli.mjs repin --campaign <cid>` validates the package and pins the campaign to its new hash. `repin` refuses during `resolving`, logs `campaign.repin` with source `player`, writes an anchor under `anchors/` from which `replay` starts, and answers `changed: false` when nothing changed ([operations.md](operations.md)).

## Tuning

`regeln.json/tuning` is a closed object. Its keys are `maxTier`, `lossAfter`, `newMemberLoyalty`, `slots { main, minor }`, `limits` (candidates per turn, above the highest known tier, open candidates, module activations) and `expected` (counts the budget assumes for scaled flows), plus the optional kernel overrides `spoilage`, `loyaltyDecay`, `machtprobeCap`, `bestimmungBand`, `eventBands`, `terrainRules` (defence and yield factor per terrain and season), `knowledgeSpend`, `approval` and `featureYield`. A missing optional key falls back to `RULES` in `engine/core/rules.js`. `collapseCore` is read by the kernel but not yet accepted by the schema.

## Hochland

Hochland is a highland of lakes, moor, meadow, heath, forest, alpine pasture, mountain forest, mountains and peaks (terrain ids `see`, `moor`, `wiese`, `heide`, `wald`, `alm`, `bergwald`, `gebirge`, `gipfel`). The calendar has four seasons, Frühling, Sommer, Herbst and Winter, and starts in spring of year 1.

- Resources. The core resources Nahrung, Material and Wissen, the goods Herden, Erz and Salz, and the magic sources Psil and Opferkraft (`opfer`), which belong to the module Magie. Deposits on tiles such as iron ore, salt, game or peat fold onto these resources.
- Stats. Verteidigung, Mobilität and Wohlstand, each with base 0.
- Peoples. Bergnomaden (Hochvolk der Grauen Kämme), a nomadic people whose nature favours migration (`zug`) and resists building (`bau`), with the start destiny `ueberdauern`. Schädelklan, nomadic raider bands with the destiny `schaedeljoch`. Talbund, a settled trade league of the valley towns with the destiny `salzstrasse`. Each has its own council template.
- AI profiles. `raub` (raid and pass rule), `handel` and `weide`, each with a stance text and weights over tags.
- Module bindings. Handel binds its currency to Salz, Magie its source role to Opferkraft by default.
- Slots. One main and two minor actions per turn.

The content implements the developments of the worked path in [game-design.md](game-design.md). The start endowment holds the ways of life `nomadisch` and the institution `sippenrat`. The pool holds, among others, the way of life `sesshaft`, the techniques `filzjurten`, `saumpfad`, `strassenbau`, `salpetersieden` and `pulverwall`, the buildings `hochweide-terrassen`, `markt-am-pass` and `steinmauer`, the units `speertraeger` and `bergschuetzen`, the disciplines `rauchschau`, `bannfeuer` and `blutritus`, and the institutions `geleitrecht`, `schuldknechtschaft` and `schwarzer-zirkel`. The destinies besides the start destinies are `herr-der-paesse`, `uneinnehmbare-feste`, `herrschaft-der-schauenden`, `hegemonie` and `bund-der-taeler`.

## Paths

`regeln.json` may carry a `pfade` block, validated by `engine/schemas/world.js`, with the paths of the world in wheel order, their tags, an opening condition per path, the number of completed achievements that unlocks each path tier and a fallback path. A world without the block has no paths. The rules that read the block are in [rules-kernel.md](rules-kernel.md), section 8, Paths.

```js
pfade: {
  paths: [{ id, tags: [tag, 1..16], opens: null or { practice: [tag, 1..8], min: 1..99 } }, 1..8],
  unlock: [int 0..20, 1..5],   // unlock[k-1] achievements of tier k-1 or higher open tier k, unlock[0] is 0
  fallback: pathId,            // path of an achievement whose tags meet no path
}
```

The validator checks unique path ids, every tag in the vocabulary, a `fallback` that names a path, `unlock[0] === 0` and a world label `pfad.<id>` for every path. Hochland ships six paths, in this order, which is also the tie-break order. `unlock` is `[0, 2, 2, 2, 2]` and `fallback` is `gemeinschaft`. Part of the Hochland content names its path in `pfad`, the rest takes it from its tags, and for `sesshaft` and `saumpfad` the tie rule decides.

| Path | Tags | Opens |
|---|---|---|
| `nahrung` | nahrung, weide, herde, winter, wetter, bleiben, zug | always |
| `gemeinschaft` | ordnung, rat, bund, verhandlung, siedlung, machtprobe, unfreiheit, vertragsbruch | always |
| `militaer` | angriff, verteidigung, befestigung, belagerung, hinterhalt, krieg, fuss, schuetzen, beute, befohlen | always |
| `werk` | bau, erz, pulver, weg, glut, salz, markt, handel | always |
| `erkenntnis` | erkundung, wandel, bestimmung | always |
| `magie` | magie, schau, feuer, dunkel, opfer | practice over the same tags, min 1 |

World labels carry a key `pfad.<id>` per path, and English label files stand beside the German ones ([decisions.md](decisions.md), D16 and D17).

## Balance of M1

The live judges, the budget review and the balance simulation (`npm run sim:balance`, [testing.md](testing.md)) reported content findings that the balance lane of M1 answered with a simulation before and after each change. The figures of a run live in the report under `tools/sim/out/`, not here.

- Seed achievements on every path. Under the path gate a path needs two achievements of tier 1 before it offers tier 2, and the original pool left Gemeinschaft and Erkenntnis without tier 1 and Werk and Militär with one each, so research stalled on the first tier. Every path now holds several tier 1 achievements and at least one of tier 2, and a path with tier 3 holds enough tier 2 achievements to unlock it. New achievements name their path in `pfad`, and so do `steinmauer` (Militär) and `schuldknechtschaft` (Gemeinschaft), which the tag mapping placed by a tie. A unit test checks the seed rule.
- Magic opens through practice. The `ahnenfeuer` building carries the tag `feuer`, so a people that builds it touches magic in its practice and the Magie path opens without a magic achievement.
- Herds in the mountains. Herd growth counts a region as pasture when its dominant terrain or the land around an own settlement in it is a pasture terrain, the rule the harvest already follows. Start camps stand on an alm, often inside a mountain region, and lost their herds before.
- Defence options. Militär offers `wachtfeuer` and `fluchtburg` on tier 1 beside `speertraeger`, and `steinmauer` and `bergschuetzen` on tier 2. Under threat the fallback recruits and builds defences first.
- The dark path. `blutritus` and `bannfeuer` paid their minimum price only on use or once, and `schwarzer-zirkel` counted its dependency twice. Under the budget rules of [data-contracts.md](data-contracts.md) the blood rite takes a herd every winter, the arcane fire Opferkraft in autumn and winter, and the circle costs more research.
- Surplus and scarcity. `salzlecke` turns salt into herds, `raeucherkammer` herds into winter food, `almkaeserei` herds into food the year round and `rennofen` ore into material.
- Exploration in agent proposals is a matter of the research agent's instructions (lane H). In the fallback, exploring is one minor order beside founding, building, research and the care of the council.

The fallback policy (`engine/ai/fallback.js`) decides by the weights of its profile plus the nature of its people (Wesensart and Ausrichtung of the template), declines candidates its leanings reject, keeps a winter food reserve, puts clans the land cannot employ on research or the herds, founds settlements once it can spare a clan, moves a camp or a unit towards free ground when nothing lies within founding reach, uses minor discipline applications and honours aggrieved council members.

## What the simulation shows

The audit of 13 October 2026 ran the simulation over 12 seeds of 40 seasons and 9 seeds of 80 seasons on `main` at `9dc350a`, with probes of the kernel loop. Every seat played the fallback policy on pool content, so these findings describe agentless play. Agent candidates and the owner's own choices were not measured.

- The kernel stays robust and no people runs away. No apply failed, no state was invalid, and population, known developments and regions stayed close between the peoples.
- Campaigns rarely end. Regions stay near one or two against the `expected.regions` of three, the territorial milestones (`weiden`, `paesse`, three villages) are almost never reached, and one campaign in twenty-one ended in a victory. Expansion works where a unit walks ahead, because founding is anchored on units as well as settlements. A settled people without units, Talbund under the fallback, finds no free region within `foundRange` of its single settlement, partly because the three peoples start in adjacent regions. Whether the owner's seat can expand by recruiting and walking a unit out is not measured.
- Peoples converge over long runs. By eighty seasons seventeen of the thirty-seven pool achievements are held by every people, which is pool exhaustion. In mid-game, choices still separate peoples, with clearly different known sets at forty seasons when only the player profile varies on a fixed seed.
- The path gate holds back many otherwise eligible offers, for example `steinmauer` behind two Militär achievements, and tier 3 holds content only on Militär and Magie. Whether the gate changes who a people becomes was not measured.
- Magie opens early for the nomads, at turn 2 to 4, through the `feuer` practice of building `ahnenfeuer`. This is the intended on-ramp of the balance lane, and it makes the hearth a hidden choice of direction.
- War and trade never happen under the fallback. It attacks only a foreign unit next to its own ready unit and never a settlement, and trade offers need a partner in contact. Battles, defence, trade and the `subjugated` milestones are therefore not measured by the simulation.
- Ore sits at its cap for the nomad AI peoples, because the fallback never chooses `rennofen` for them. For a human player rennofen and the market remain open uses.
- The profile `weide` is used by the simulation's `--player-profile` option and by no template, so the Bergnomaden play without a profile as an AI people.

## A second world

A second package is a new folder with the same files. It needs its own labels for every key the kernel and its activatable modules use, may bind module roles to its own resources and may override tuning within the schema. Everything outside the core resources is world data and handled generically by the kernel. Packages are validated as a whole before a campaign can pin them.
