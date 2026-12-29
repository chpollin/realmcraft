# Concept pictures of 28 December 2026

Pictures of how the next version of RealmCraft could look, drawn by code. They are still pictures. Nothing in them can be played, and all sentences, laws and rounds shown are invented examples. The rules behind the style stand in [design.md](../../knowledge/design.md#the-drawing-style).

The owner approved `blatt.webp` and found `schiff-spaeter.webp` the right direction. The other pictures are not judged yet.

| Picture | What it shows |
|---|---|
| `blatt.webp` | the world after some rounds. What is settled is drawn, what is only rumour is still words |
| `notizen.webp` | the same with handwritten notes on places, people, laws, stores and secrets |
| `anfang.webp` | the charnel house in the style every game starts with |
| `grausam.webp` | the same scene after cruel rounds. The rider is rubbed out, paper and strokes have changed, laws have left signs in the margin |
| `guetig.webp` | the same scene after merciful rounds |
| `ueberfall.webp` | the raid at night |
| `wechsel.webp` | the moment when one player sits alone at the screen |
| `tor.webp` | laws carved into the gate, names of the dead rubbed out |

One round of a game for two players, in order. The numbers for stores, mouths and wall start from the values of the world „Die Glocke unter der Erde“.

| Picture | What it shows |
|---|---|
| `szene-1-start.webp` | the start. The world is still pale, the players choose their people, and Gela asks what this is to become |
| `szene-2-alle.webp` | the scene everyone sees, with stores, mouths and wall below the input line |
| `szene-3-gespraech.webp` | Kuna talks to Gela alone. Her strength stands at the right |
| `szene-4-gruft.webp` | the stores as sacks in the crypt |
| `szene-5-abwaegen.webp` | what a deed would cost and what stays uncertain, before it counts |
| `szene-6-allein.webp` | Velten alone at the screen with what only he knows |
| `szene-7-nacht.webp` | the result, with a trace that fits three people |
| `szene-8-welt.webp` | the world after the round. A mill somebody told of has become real |

The same page in another world, „Die zweite Luft“.

| Picture | What it shows |
|---|---|
| `schiff-anfang.webp` | the first round in the common style. Stores are bottles of air, the place is the hull |
| `schiff-spaeter.webp` | an invented later state. The hatch is open, the growth has spread, the paper has turned dark and the second colour is green |

## Program

`program/shot.mjs` describes the two steps in its first lines. The first step computes a scene from simple bodies and stores depth, light and how settled each point is. The second draws it with the values of a style from `looks.js`. A changed style therefore needs only the second step. The first step takes from a few seconds to more than a minute per scene, mostly for preparing the graphics program, and would have to become much faster or happen in advance for a game. `REALMCRAFT_ROOT` names the repository whose installed packages the program uses.
