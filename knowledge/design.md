---
title: Design
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: en
created: 2026-12-28
updated: 2026-12-30
template:
  name: Design template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/design.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [project, hot-seat-concept, specification, journal]
---
# Design

How the game looks and sounds, and why. What names no version holds for `realm/` and the website.

## The one principle

A world has a root, one sentence from which everything else in it follows. Out of the root come the narrating voice, the way people are named, the laws, the drawing technique, the colours, the weather and the material of the sounds, so that writing, picture and sound belong together.

- What the player says goes before the root, the LLM and the lot.
- The program draws by lot how many people, powers and laws a world begins with, the manner of telling and the techniques to choose from, because an LLM left alone repeats itself ([lessons](lessons.md#writing-a-prompt)).
- Between chapters somebody else may go on telling, in another voice. The root stays.

The owner asked for a principle on 29 December 2026, and the agent chose this one ([S16](specification.md#s16-each-world-grows-from-a-root)).

## What every page follows

The owner approved the website on 29 December 2026 with emphasis. The agent takes it as the measure and worded these rules, some after the owner had been lost on the page of a finished world.

What a page shows

- A world comes into being before the eyes of whoever is there, in its own technique and colours. A page without a world is the exception.
- What happened shows in the drawing, and a law changes how everything looks. Style follows only what is public, because a hidden change would betray a secret.
- A picture stands where a list would stand, and text says only what the picture cannot.
- Sentences about a world are spoken by somebody in it and never made from fixed parts.
- A number, bar or sign has its meaning beside it as long as it is new.

What a page asks

- A page asks for one decision, whose button is the largest. What need not be read for it opens on request.
- Every page says where one is. The way into a game has four steps, idea, three questions, world and aim, game. So has a round, orders, dice, powers, telling.
- Whoever answers questions knows how many there are and can stop at any time.

What a page guarantees

- Text stays until the reader goes on. Only a banner leaves by itself, and what it says stands elsewhere too.
- Nothing ends or is skipped by a second click or by Escape alone. Asked whether to end something, Enter means the harmless answer.
- Words somebody wrote come back when the LLM fails. After an order the line is free for the next, and changing an order is a button on its card.
- A page loaded again says what happened last before it asks for anything.
- There are no ready-made moves. An example sentence only begins what the player says.

Pages are made for a desktop, not for phones.

### The drawing style

The owner asked on 28 December 2026 for pencil, a style that develops and a coding variant, and approved one of the agent's [concept pictures](../snapshots/concept-pictures-2026-12-28/README.md), a drawn world whose unknown parts are still words.

- What is settled has firm strokes, rumour stays a pale outline, and what is given up leaves a trace.
- The drawing grows out of words, and beyond the known land there is only text. Below it stands one input line in monospace. The page imitates no product.
- Each world has one of eight techniques (pencil, pen, woodcut, wash, charcoal, print, light on dark, plan) with its own paper, colours and lettering.
- Deeds and laws move the style. The technique changes at the end of a chapter, or within one when the LLM asks for it twice.
- The LLM sets values within limits and writes no code of the page, because a broken page or a betrayed secret could follow.
- One second colour belongs to the world. Loss is red in every world, because an accent can be green and a green loss read like a gain.

### Forms, signs and sounds

- Three voices have three forms. The player's words stand in a bubble, what is told has no frame, and a question has a field of its own with its answers.
- A sign stands for one thing everywhere, replaces a word that would be repeated, and has a name for whoever cannot see it. Plus is what helps, minus what it costs.
- All sound is computed in the browser, and there is no music. The switch has three steps, everything, only the short sounds, nothing.
- Each event has a short sound, from an order to the end of a chapter. Its tones are made of the material of the world, such as glass, wood or skin, in a row and pitch that follow from the world's name. Thuds, footsteps, the rattle of the die and the bell for a new rule are the same everywhere.
- How the die went can be heard before it is read. Of several consequences only the gravest sounds, and pointing at something is silent.
- Beneath lie at most two sounds that are always there, such as rain, machines or many people. The world names them, and they are also its weather. If it names none, words of the scene decide ([limit](architecture.md#languages)).

## The pages

### The first page and the talk

- The first page has the name, one question and the line. What is written there becomes the world beside it, and saved games and worlds are pictures below.
- The world stays behind the talk and grows with each answer. The talk has one piece, one question and numbered answers at the left, and a leaf with what is settled at the right. One button builds the world at any time.
- The finished world is one page, with the place at the left, the choice of an aim at the right and the people below.

### The map of `realm/`

The agent proposed this page after the owner's wish for the view of a strategy game, and made it a game interface on 30 December 2026 ([S17](specification.md#s17-a-game-interface-and-sounds-from-the-material-of-the-world)). The map fills the window, and everything else has its place at the edge.

- Top, store, aim with its five signs, round, rules and sound, and below them the steps of the round.
- Left, one card at a time, for a scene, place, person, order or answer.
- Right, the powers, each with a clock of six parts and a number, its plan in words and its next goal. A full clock makes the plan come true, a nearly full one pulses.
- Bottom left, the players' own people as pictures, with the chance of their order and their wounds. A click chooses them.
- Bottom middle, a line that says what has happened and what comes next, the orders and the input line.
- Bottom right, a round button that always leads on, with a dot for each order that can be given.

On the map

- The form follows the world, as open country, town, islands, rooms, storeys or network. A real town shows its real river, streets, railways and parks, and the blocks between the streets take the colour of whoever holds them.
- Each kind of land has a colour mixed into the paper, and small drawings. Hatching and edge say whose a province is. The players have the accent of the world, no power a hue close to it.
- A rumour has a dotted outline and a question mark, and its card says who tells it.
- A click chooses who, a second where, and a sentence says what. The chance stands on the arrow, or on the person's picture if they stay where they are.
- The die falls on the map and takes the colour of its outcome. The place that was hit gets a mark, and a loss shakes the map.
- A banner names a new round and announces the moves of the powers, and the weather of the world moves over the land. With reduced motion weather, die and banner stay away.
- What happened stays as short labels until somebody is chosen or an order is given, since later they would only cover names. Its telling is behind „Was zuletzt geschah“.
- Names of places give way to people and to each other. In rooms the name of a person stands above the floor, because below it they would seem to be in the next room.

The card of an order shows the chance, the ten numbers of the die, what success brings and what failure costs, each with a sign and a few words. Sentences and reasons wait behind „Genauer“, a warning never does.

The course

- A round is played step by step. Only what must be answered or read by the right person stands in the middle.
- Before the first order the signs of the aim stand there once with the course of a round, because everything is played towards them.
- In the first three rounds signs are explained and example sentences offered. After a mere question the page says that an order is still missing.
- With several players the page names whose turn it is. A card covers the page before somebody is alone and another after it, and what one person knows never stands where all can read. Whoever is attacked in secret learns what they notice and not who it is.

Checks

- A reader with a fresh context found on 30 December that land looked alike, clocks were hard to read, the wording of moves was wrong and things lay on top of each other where the action is. All of this was changed afterwards.
- The page exceeds the limits of the house's density check for text styles, text elements and boxes. The agent accepts this for a map with labels. The first page exceeds them too, since each picture of a world counts as a box.

#### An open idea for the map

An idea of the owner, not begun. The world is a small drawn planet that can be turned. The players' land faces the viewer, rumours and powers lie towards the horizon, the planet turns to each event, and a sign at its edge names what happens behind it. A world under the ground is the same planet with its lid taken off. Neighbours and rules stay.

### The website

It tells a first reader that a sentence becomes a world, that an LLM leads and an engine decides, and that the start prompt goes into an AI harness.

- The first screen is a world coming into being. A sentence is typed, the drawing grows out of it, a town lives through a hundred years, and the next world begins.
- Below the start prompt stand an event and its law, which changes technique and colours of the page, so that its consequence is seen before the game is known.
- Visitors can write the sentence. Their world stays and stands in the start prompt.
- Colours come from lot within readable limits. The second colour marks only the button, the line and a new law.
- Worlds can be paused. With reduced motion or without WebGL 2 one finished picture stands still.

### `play/` and `game/`

`game/` is played by speaking alone, in the brief, dry voice its [guide](../game/guide.md) sets. `play/` tells a round as a sequence of drawings without a map. After trial games an ending or the death of somebody played needs a written yes there, at most six rows stand under a deed, hunger first, and what is open in a scene is said in plain words.

## Operator feedback

Judgements of the owner, paraphrased because this repository is public, each with what followed. Those up to November concern the earlier game ([playtests](../snapshots/playtests-earlier-game.md), [new-game-design.md](https://github.com/chpollin/realmcraft/tree/319056a/knowledge/new-game-design.md)). „Open“ means nothing was done, „not judged“ that the owner has yet to judge.

### October to early December 2026

- 3 Oct. Praised that consequences are visible before a decision. Kept. Too text-heavy, more symbols and consistent colours wanted. Followed.
- 3 Oct. The dice field is good. Wanted to see whom one sends, what each adds and where they are. Shown in `realm/`, while `play/` rolls silently.
- 3 Oct. Asked what a destiny is. Goals of others looked selectable, and there was too much text. A goal is explained by what fulfils it.
- 3 Oct. Wanted real portraits of the council. Drawn by code, not judged.
- 15 Oct. Chose a calm, mysterious narrator with some dry humour. Kept in `game/`, while worlds of `realm/` have voices of their own. Wanted scenes read aloud. Open.
- 15 Oct. Called a relief map too similar to Civilization, which the wish for a map reversed, and a painterly image cold and inauthentic.
- 15 Oct. Questions about a new world should be targeted, easy and enjoyable, in a talk that helps to understand story and worldbuilding. Three answers to each question.
- 15 Oct. Liked a reference to Dune 2 and did not want it copied. What was liked is unknown.
- 15 Oct. Named working with data and a woman who orchestrates as interests for a world. Open.
- 15 Oct. Asked for three worlds and questioned their clichés. In December found a river valley too conventional. Worlds start from something strange.
- 15 Oct. Rejected a bare opening question for offering too little, by an agent's note. Worlds open with a scene.
- 15 Oct. Graphics come from code at runtime, generated images at most for icons or single elements. Holds.
- 16 Oct. No background music, useful sounds may stay. Holds. Asked about redundant and generic AI elements, then approved a compact entry. No standing instructions or decorative counters.
- 17 Oct. One vertical visualisation without dashboard cards, prose blocks or percentage bars, and a round as a circle whose four quadrants fill clockwise. For a view never built, and whether the circle returns is open.
- 28 Nov. Could not imagine anything under the titles of worlds. A title names something one can encounter.
- 28 Nov. Every portal needs a style entirely of its own. Holds for worlds. Rejected clickable moves, since it is no click game. Holds.
- 28 Nov. Preferred a woodcut with Treebeard, Neo and a people faced with giant locusts, and objected to its treatment on other worlds. No treatment becomes the look of all.
- 28 Nov. Preferred a close character facing a legible object to distant figures. Reference for images.
- 28 Nov. Questioned a control for reading a visible label. It is simply shown.

### 28 December 2026

- The game is to be valuable and not tame, with some brutality and historical realism, in adult fantasy, science fiction or real life ([S7](specification.md#s7-violence-pays-and-costs)).
- Wants a proper role-playing game in the browser for several people at one computer, clearly more professional than what exists ([S8](specification.md#s8-a-role-playing-game-for-several-people-at-one-computer)).
- Liked an engraving of the churchyard, wanted it more in pencil, and a default style that develops with rules and game. The common beginning was given up the same day.
- The medium of this time is tokens, harness and LLM, so sketches in a fine coding variant, professionally dressed. Followed.
- Approved `blatt.webp` without handwritten notes as the look, and found `schiff-spaeter.webp` right for another setting and state. Paper, strokes and second colour may change completely.
- Asked for pictures of how sequences are told, how the start looks, where resources are and how one talks to whom. Built in `play/`.
- Wants to start a new game and really play it, to understand what makes it excellent. It was built from start to ending first.
- Shown three worlds to choose from, said that users create all universes, worlds, peoples, cultures and rules, those of the game included, and AI agents build them ([S9](specification.md#s9-worlds-come-from-the-players)).
- The text where a world is made moved up too fast. It stays now.
- Asked how to improve sentences made from fixed parts. The LLM writes in the voice of the world.
- Needs a better way to create a world and a clearly better interface, and otherwise liked it. The talk with the leaf followed.
- Asked how to load a game and where the settings are. Saved games stand on the first page. Settings hardly exist.
- Asked why the style is always the same and expected much better, then approved the overview of eight techniques. All stay.
- Found perhaps too many levels of text, asked for symbols and how to tell their words, the world and the question apart. Three forms for three voices.
- Asked how the judgement of a deed can improve clearly. Rebuilt from the chance to the die.
- Asked whether audio can improve the game sensibly. Built, and replaced on 30 December.
- Found the page still too much of a narrative and asked for a map view like Hearts of Iron IV, Civilization, Europa Universalis or Crusader Kings, adapted to the harness. A [draft](../snapshots/concept-map-2026-12-28/README.md) and the map followed.
- Found the draft fairly close, missed zoom, movement and regions to explore, and asked whether one must not know something about the levels beforehand, which the agent reads as a wish for knowledge before going. A very wide screen cut the map off. It now fits, moves and has rumours, not judged.

### 29 and 30 December 2026

- Asked for the next playable version after the drafts ([S11](specification.md#s11-the-game-is-played-on-a-map)).
- The game is in all languages and can be adapted at will, and the website has to say exactly what it is ([S13](specification.md#s13-the-game-speaks-the-language-of-its-players)).
- Rejected a text that tied the game to an account with Claude, and one explaining that any language can be spoken ([S14](specification.md#s14-any-frontier-llm-in-an-ai-harness-can-lead-the-game)).
- Wanted the precise, professional tone of a great role-playing game, one start prompt, one short paragraph and pictures in an overwhelming design. Followed.
- Pictures that take turns are not enough, the page has to form anew all the time. [The website](#the-website) followed, approved with emphasis.
- Did not like saved games as lines of text. Now pictures, not judged.
- Felt lost in a loop of questions without knowing how many there are. Three numbered questions that can be skipped.
- Did not know what to do where a finished world is read, and wanted clearer text and a clear, well-considered interface throughout. Visible steps, one decision for each page, not judged.
- Found the order card already good, and wanted it clearer, with less text, more icons and more room. Built, not judged.
- Asked how audio could support the game. The agent proposed reading aloud, then spoken orders, after 0.3.0. Not decided.
- Style, writing, names, number of characters and rules were always alike, and everything should fit together by one principle. Built, not judged.
- Sound has to be clearly better, and the page has to become a real game interface. Built, not judged.
- The game is played at a desktop only. No further work goes into phones.
- As the first person to play `realm/`, found the choice of an aim to have too many levels, a typical fault of generated pages, and wanted it far more compact. One line now says who one is and what is asked, and the aims follow without their common beginning.
- Wanted a background of its own behind text, so that it is clearly an interface. The world page and the powers have one.
- Found every map alike and asked for real maps and pictures of a real town, looked up in the background, and for an interface that adapts to the world. Forms of the map and the lookup followed. Not judged.
- Found the leaf far too full of text and wanted nicer submenus with more structure. It shows faces and signs, and one thing in full beside them. Not judged.
- Asked to finish everything that was named as not yet good, namely covered names, the missing sea and forms of the map nobody had played. Done with 0.4.0, not judged.

The website is the first page the owner accepted as a whole. Of the game only parts were approved, and [agents](testing.md#whole-chapters-by-agents-without-prior-knowledge) check its versions.
