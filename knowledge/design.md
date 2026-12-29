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
updated: 2026-12-29
template:
  name: Design template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/design.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [project, hot-seat-concept, specification, journal]
---
# Design

What is known about how the game should look and sound. [What every page follows](#what-every-page-follows) is the measure for new work. The first section holds for the game in conversation, the second for the browser. Within it the drawing style, the map and the forms, signs and sounds describe `realm/`, and the page in play describes `play/`. The owner's judgements at the end concern all versions.

## The game in conversation

### Stance

The conversation is where the game is played. A deed is spoken, and nothing else is needed to play.

### Voice

The game master speaks briefly and concretely, with dry humour and without pathos. Violence is told factually, with one or two physical details and then what comes after it. The rules for this stand in the [guide](../game/guide.md), which the LLM reads at the start of a game.

## The browser game

Here the browser is the place of play. The owner has set the direction of the visual style, described next. The voice is open ([concept](hot-seat-concept.md#open)).

### The drawing style

The owner asked for the first three points on 28 December 2026. How they are carried out is the agent's proposal, shown in [concept pictures](../snapshots/concept-pictures-2026-12-28/README.md). The owner approved one of them, the drawn world whose unknown parts are still words, and it is the reference for the others.

- The world is a pencil drawing that is still being made. What is settled has firm strokes. Rumour and the unknown stay a pale outline. What dies or is given up is rubbed out and leaves a trace.
- Every world has a style of its own from its first page, one of eight techniques (pencil, pen, woodcut, wash, charcoal, print, light on dark, plan) with its own paper, colours and lettering. The LLM chooses it with the world. Deeds and laws move it. The technique can change at the end of a chapter, or within one when the LLM asks for it twice, and the place is then drawn anew. This holds for `realm/`. The first browser version keeps its pencil. The style is a set of values, among them pressure, density and unrest of the strokes, paper, colour and signs in the margin. The LLM may propose new values within limits and new signs. It writes no code of the page, because a broken page or a drawing that betrays a secret could follow.
- The drawing grows out of words. At its edge the strokes dissolve into the text the picture is made from. Below it stands one input line in monospace, and a new or broken law appears as a change with plus or minus. The page keeps its own look and does not imitate the interface of a product.
- There is one second colour. In `play/` it begins as red chalk for blood and fire and may become another when a game turns that way, as green did for the growth in the ship. In `realm/` each world begins with its own.
- A hidden change of style would tell everyone at the table something. Style may therefore follow only what is public.

For one day all games began in one common pencil style. The owner then asked why it was always the same style and wanted this much better, and approved an overview of the eight techniques. With this the earlier judgement holds again that each world has a style of its own.

### The page in play

Proposal by the agent on the owner's questions of 28 December 2026 how a sequence is told, how the start looks, where the resources are and how one talks to whom. The [pictures](../snapshots/concept-pictures-2026-12-28/README.md) show one round. It is built in `play/public/`. The owner liked the interface on the same day and rejected the choice among ready worlds.

- A round is a sequence of drawings on the same page. The scene everyone sees, a conversation, the weighing of the deed, each player alone, the night and the changed world follow one another without a menu or a map between them. The owner has since found this too much of a narrative and asked for a map.
- At the start the world is only faintly there. The players choose their people, and the first sentence they say about the community makes the drawing firmer.
- One talks by naming a person in the input line. The drawing then moves close to this person, and what both say stands above the line.
- What belongs to everyone stands in one row below the input line as small drawings with a number, namely stores, mouths and the condition of the place. What belongs to one player, such as strength, stands at the right with the person's name. The world gives these things their form, sacks and a wall in the churchyard, bottles of air and a hull in the ship.
- The same things can be seen in the drawing itself. Whoever goes down into the crypt sees as many sacks as there are stores.
- Before a deed counts, a row with minus names what it costs and a dashed row what stays uncertain. The row of resources already shows the loss.
- When a player is alone, the page says for whom it is and shows only what this person knows.

A world is made on the same page, in this order.

- The first page has one question, what kind of world it is to be, and the input line. In `realm/` saved games, a talk that was not finished and own worlds are pictures below the line. In `play/` they stand above it as lines of text, and the ready worlds follow as examples below it.
- While a world is thought up, the talk stands on the left with one piece, one question and numbered answers, and a leaf on the right holds what is settled. What the last answer changed is marked at the edge, and what is open is a dashed sign with a few words. One button builds the world at any time.
- Text that people are to read stays until they go on. Nothing moves away by itself.
- Sentences about a world are spoken by somebody in it. The page does not explain its terms in sentences made from fixed parts.
- The paper is empty except for the player's own words. While the LLM writes, the place, the peoples, the laws, the people and the beliefs appear one after the other as they are written.
- One part is shown at a time, and the parts are named below the line. A law says when it applies, what it demands, brings and costs.
- One question of the game master stands above the line. It asks for what would change the world most. In `play/` any words change the built world, and what has changed is marked. In `realm/` a world is changed in the talk before it is built.
- The drawing of the place appears on the paper when it is computed.

### The map of `realm/`

`realm/public/game.html` is the page of the game since 29 December 2026. The list above describes `play/`. In `realm/` the finished world is one page, with the place and what is going on at the left, the choice of an aim at the right and the people below ([What every page follows](#what-every-page-follows)). Proposal of the agent after the owner's wish for the view of a strategy game.

- The map fills the window. Everything else lies at its edge and has one place, what the players have and want above, the foreign powers at the right, one card at the left, the orders and the input line below. The one button at the lower right always leads on.
- Colour says whose something is. The players have the accent of the world, and each power gets a hue that is clearly apart from it. The borders between two owners are the strongest lines.
- A click chooses who, a second click where, and a sentence says what. The chance stands on the arrow and in the row of the order. The example sentences of the first rounds only begin an order.
- The plan of each power stands under its name, because a full bar makes it come true. A row of signs explains the marks of the map in the first three rounds.
- One card is shown at a time. It holds the scene, a place, a person, an order or an answer, and it gives way when something else is chosen. A demand folds into one line while another card is read.
- A round is played step by step, and each step stays until the player goes on. Only what must be answered or read by the right person stands in the middle, namely the signs of an aim, a near miss, an attack by another player, the change to another player, a new rule, a death and the end of a chapter.
- What happened remains on the map as short labels until the next round. The telling is behind „Was zuletzt geschah“.
- The aim stands above with a tally, and a click opens its five signs. Before the first order is given they stand in the middle once, with the course of a round below them. A field to have them changed opens on request. This is the only text of a new game for one player that must be answered, because everything after it is played towards these sentences.
- With several players the page names who has the turn. Before somebody is alone, a card without a preselected button covers the page, and another one says when all may look again. What only one person knows never stands on a card all can read.
- Whoever is attacked by another player is asked in the middle. A secret attack first covers the page until the right person sits before it, and then says what they notice and not who it is.
- A rumour has a dotted outline and a question mark. Its card says who tells it.
- On a phone the map comes first at the player's own place, with orders and card below it.

A first reader of the finished page understood what the game is, whom they play, what the demand wants and how to act. They could not say what the marks of the plans count, what the dashed numbers of the die mean, and noticed people who stood elsewhere than the scene said. The plans now have words, the near miss is named under the die, and whoever speaks in a scene stands at its place.

The density check of the house rules finds two breaches on the map. The first text lies far from the top, because it is the name of a place, and there are more pieces of text than allowed, since every name on the map counts. The first page of `realm/`, measured on 29 December 2026 with two saved worlds, exceeds it in the number of text styles and of framed parts, since each picture of a world counts as a frame.

### Forms, signs and sounds

The owner found too many levels of text on 28 December 2026, could not tell their own words, the world and the question apart, and asked how the judgement could be made much better. These rules answer that in `realm/`, and in `play/` where it shares the page.

- Three voices have three forms. What a player said stands in a bubble with a person before it. What is told has no frame. What is to be answered stands in the only filled field, with a question mark in a circle and its answers inside, directly above the input line.
- A sign stands for one thing everywhere (`shared/public/js/icon.js`). It replaces a word where the word would be repeated in every row, and it has a name for whoever cannot see it. The page for a world and the leaf begin with a line that explains the signs.
- A plus is what helps and a minus what it costs, on the leaf and in the judgement.
- What is lost is red in every world. The accent of a world can be green, and a green loss read like a gain.
- The judgement goes from the chance to the die. The chance is a sum of numbers of the die, the deed itself and each thing that counts for or against it. In `realm/` the card of an order shows the chance, what it brings and what it costs, each consequence as a sign with its name and two or three words. What the LLM understood, its sentences and the reasons for the chance wait behind „Genauer“, which stays open once somebody has opened it. A warning always stands outside it.
- The leaf opens over the page and has four parts, what holds in the world, the deeds, what was told and the rulebook. Each entry of the world says where it comes from, a grown rule in the words of the deeds behind it.
- Sounds are computed in the browser without a file. The die ticks from cell to cell, the way it went can be heard before it is read, and a new rule is rung in. Beneath lies the place, at most two of wind, water, fire, wood and machines, chosen by the words of the scene. There is no music. The switch at the top has three steps, everything, only the short sounds, nothing.

The trial games of `play/` led to these additions there. In `realm/` the first, the second and the effort in the third do not hold, and Enter without words does nothing, unless a rumour is chosen, where it sends somebody to look.

- Enter alone goes on or says yes. A deed in the trial, one that ends the game and one that kills somebody played need a written yes.
- At most six rows stand under a deed. Hunger comes first, then what a law costs, then the rest.
- What is open in a scene stands under it in plain words, with the effort it needs and what follows if it is not enough. Without this the players could not know what a scene asked of them.
- A sentence that was refused stays in the line and is selected, so it can be changed or typed over.
- In a private turn the drawing shows the person one speaks to.

### An open idea for the map

An idea of the owner, not begun. The world is a small drawn planet that can be turned. The land of the players faces the viewer at the beginning, and rumours and foreign powers lie towards the horizon. While a round is played the planet turns to each event, and a sign at its edge names what happens behind it. A world under the ground is the same planet with its lid taken off. Neighbours and rules stay as they are.

## What every page follows

The owner approved the website on 29 December 2026 with emphasis. The agent takes it as the measure for the other pages and worded the points below.

- A world comes into being before the eyes of whoever is there, out of words and in the technique and colours of this world. A page without a world is the exception.
- What happened shows in the drawing. A law changes how everything looks.
- There is little text. A picture stands where a list would stand, and a line of text says only what the picture cannot.
- One thing can be done first, and it is the largest thing to be pressed.

Since the owner did not know what to do on the page where a new world is read, these points hold as well.

- Every page says where one is. The way into a game has four steps, the idea, three questions, world and aim, and the game. A round has four, orders, dice, powers and telling. The present step is marked.
- A page asks for one decision. What need not be read for it opens on request.
- Whoever answers questions knows how many there are and can stop at any time.
- A fixed line on the map says what has happened and what comes next. In the first three rounds it adds two example sentences. A click only begins such a sentence in the line, and the player finishes or changes it, so it is no ready-made move. After a mere question it says that talking costs nothing and an order is still missing.
- Nothing that ends or skips something happens by a second click or by Escape alone. Where a card asks whether to end something, Enter means the harmless answer. Words somebody wrote come back when the LLM fails.
- What was given stays given. After an order the line is free for the next one, and changing an order is a button on its card.
- Whoever comes back finds their place. A page loaded again says what happened last before it asks for anything.
- A number, bar or sign has its meaning beside it as long as it is new.

The first page of `realm/` follows this. It has the name, one question and the line. What is written there becomes the world beside it. Saved games and worlds are pictures below, with their name and round. The world stays behind the talk, grows with each answer and takes over the colours that were found, until the drawing of the finished world replaces it.

## The website

The page answers what the game is, who does what in it and how one begins. A first reader has to be able to say that a sentence becomes a world, that an LLM leads and an engine decides, and that the start prompt goes into an AI harness.

- The first screen is a world that comes into being. Its sentence is typed, the words fill the page, the drawing grows out of them, a town lives through a hundred years, and then the next world begins. No visit repeats another.
- An event and the law that follows from it stand below the start prompt, the law marked with a plus as in a diff. Each law changes the technique and the colours of the whole page, so that the consequence of a law can be seen before the game is known.
- The colours are drawn by lot within limits of lightness that keep the text readable, in a light and a dark form.
- Visitors can write the sentence. Their world stays and stands in the start prompt.
- The first screen has one size of text besides the name. The second colour marks the button, the input line and a new law. Below the first screen stand the map with a caption and pictures from worlds without text.
- The worlds can be paused. With reduced motion one finished world stands still. Without WebGL 2 there is a finished drawing and no input line.

## Operator feedback

Judgements of the owner on the versions so far. The consequences of the rows up to November were drawn for the game in conversation, and „the view“ means a view beside it that was planned and never built. Those of 28 December concern the browser game. Every row is a paraphrase, because this repository is public. Those up to November follow the documents of the earlier game, chiefly [its playtests](../snapshots/playtests-earlier-game.md) and [new-game-design.md](https://github.com/chpollin/realmcraft/tree/319056a/knowledge/new-game-design.md). Those from December follow the conversations about the new game.

| Date | Judgement of the owner | Consequence drawn by the agent |
|---|---|---|
| 2026-10-03 | Praised that consequences are visible before a decision | `weigh` comes before every deed |
| 2026-10-03 | Too text-heavy, more symbols and consistent colours wanted | the view shows, the chat tells |
| 2026-10-03 | The dice field is good. Wanted to see whom one sends, what each person adds and where they are | in `realm/` the page shows each number of the die, which the program rolls since the map, and in `play/` the roll is silent |
| 2026-10-03 | Asked what a destiny is, and found that goals of others looked selectable and that there was too much text | a goal is explained by what fulfils it |
| 2026-10-03 | Wanted real portraits of the council | portraits are drawn by code in the browser game, not judged yet |
| 2026-10-15 | Chose a calm, mysterious narrator with some dry humour, and wanted scenes read aloud | the tone stands in the guide, reading aloud is open |
| 2026-10-15 | Called a relief map too similar to Civilization and a painterly image cold and inauthentic | both are avoided |
| 2026-10-15 | Wanted questions about a new world to be targeted, easy and enjoyable to answer, and a conversation that helps to understand story and worldbuilding | the talk asks one question at a time and offers three answers |
| 2026-10-15 | Liked a reference to Dune 2 and did not want it copied | what exactly was liked is unknown |
| 2026-10-15 | Named working with data and a woman who orchestrates as interests for a world | material for a further world |
| 2026-10-15 | Asked for three worlds, then questioned their clichés | worlds start from something strange |
| 2026-10-15 | Rejected a bare opening question for offering too little, according to an agent's note | every world now opens with a scene |
| 2026-10-15 | Graphics generated by code at runtime, generated images at most for icons or single elements | applies to the view |
| 2026-10-16 | No background music, useful sounds may stay | applies to the view |
| 2026-10-16 | Asked whether the interface held redundant and generic AI elements, then approved a compact entry | no standing instructions, no decorative counters |
| 2026-10-17 | One vertical visualisation without dashboard cards, prose blocks or percentage bars | applies to the view |
| 2026-10-17 | A round closes a circle whose four quadrants fill clockwise | open whether it returns |
| 2026-11-28 | Could not imagine anything under the titles of the worlds | a title names something one can encounter |
| 2026-11-28 | Every portal must have a style entirely of its own | each world has its own style |
| 2026-11-28 | Rejected clickable moves as a wrong picture of the mechanics, since it is no click game | no clickable moves |
| 2026-11-28 | Preferred an image with Treebeard, Neo and a people faced with giant locusts, a woodcut, and objected when the same treatment was extended to other worlds | worlds may join things that do not belong together, and no treatment becomes the look of all |
| 2026-11-28 | Preferred a close character facing a legible object to distant figures | reference for images of worlds |
| 2026-11-28 | Questioned a control for reading a visible label | what one can see is simply shown |
| December 2026 | Found a proposed river valley too conventional | worlds start from something strange |
| 2026-12-28 | The game is to be valuable and not tame, with a certain brutality and historical realism, in adult fantasy, science fiction or real-life settings | violence with consequences in the rules, rule by fear as an ending, a first world in this tone |
| 2026-12-28 | Wants a proper role-playing game in the browser, clearly more professional than what exists, for several people at one computer | the browser game ([S8](specification.md#s8-a-role-playing-game-for-several-people-at-one-computer)) |
| 2026-12-28 | Liked an engraving of the churchyard as an idea and wanted it drawn more in pencil, because the game is about building worlds | the drawing style |
| 2026-12-28 | Wanted a default style of RealmCraft that develops with the rules and the game, because the AI harness can change the page accordingly | the style changes with the game. That every game starts alike was given up on the same day, see the last rows |
| 2026-12-28 | The medium of this time is tokens, harness and LLM, so sketches in a fine coding variant, lightly in the manner of a harness such as Claude Code and professionally dressed | words at the growing edge of the drawing, a monospace input line, laws as changes with plus and minus |
| 2026-12-28 | Approved the picture `blatt.webp` without handwritten notes | reference for the look of the browser game |
| 2026-12-28 | Asked for play scenes as pictures, showing how sequences are told, how the start looks, where the resources are and how one talks to whom | the page in play |
| 2026-12-28 | Found `schiff-spaeter.webp` the right direction, after asking how it works in another setting and another state of a game | a game may change paper, strokes and the second colour completely |
| 2026-12-28 | Wants to start an entirely new game and really play it, in order to understand what makes the game excellent | the browser game is built from start to ending before details are refined, and the owner's play decides what comes next |
| 2026-12-28 | On a first page that offered three worlds to choose from: all universes, worlds, peoples, ethnic groups, cultures, rules and rules of the game are created by the user, and AI agents build them inside the harness | the first page asks for a world in one's own words, and Claude builds it ([S9](specification.md#s9-worlds-come-from-the-players)) |
| 2026-12-28 | The text on the page where a world is made moved up too fast to be read | every part stays until the reader goes on |
| 2026-12-28 | Asked how to improve the style of a page that described a world in sentences made from fixed parts, such as how many people live there and what a round is called | Claude writes what is at stake in the voice of the world, and a person of the world asks the question |
| 2026-12-28 | A better way to create a new world is needed, and the interface has to improve clearly | the talk with the leaf ([S9](specification.md#s9-worlds-come-from-the-players)), titles that never break inside a word, stronger drawings |
| 2026-12-28 | Asked how to load a saved game and where the settings are | saved games stood under „Weiterspielen“ on the first page and are pictures there since 29 December. There are no settings beyond players and length |
| 2026-12-28 | Liked the interface apart from these points | the page keeps its form, and the making of a world follows it |
| 2026-12-28 | Asked why the style is always the same and expected this to be much better | eight techniques, one chosen for each world, and a style that moves visibly |
| 2026-12-28 | Approved an overview of the eight techniques | all eight stay |
| 2026-12-28 | Found perhaps too many levels of text, asked to support it by symbols, icons and elements, and how to tell their words, the world and the question apart | three forms for three voices, signs in place of repeated words |
| 2026-12-28 | Asked how the judgement of a deed can be improved clearly | rebuilt from the chance to the die, losses red in every world |
| 2026-12-28 | Asked whether audio can improve the game in a sensible way | short sounds and a place that can be heard, both can be switched off, not judged yet |
| 2026-12-28 | Found the page still too much of a narrative and asked for a view like Hearts of Iron IV, Civilization, Europa Universalis or Crusader Kings with a map, adapted to the harness | a [draft with a map](../snapshots/concept-map-2026-12-28/README.md), and from it the page of `realm/`. It reverses the judgement of 15 October on a relief map |
| 2026-12-28 | Found the draft with a map fairly close. Missed zoom, movement and new regions to explore, and asked whether one does not have to know something about the levels beforehand. A picture from a very wide screen showed the map cut off | the map fits every window and can be zoomed and moved. Around the known land lie places one has only heard of, with who says it, and going there shows whether it is true. The agent reads the last question as a wish for knowledge before going. Not judged yet |
| 2026-12-29 | Asked for the next playable version after the drafts with a map | `realm/` is played on the map ([S11](specification.md#s11-the-game-is-played-on-a-map)) |
| 2026-12-29 | On a website in English that called the game German: it is in all languages and can be adapted at will, and the page has to say exactly what the game is | two languages come with it, every other is translated once, and the page defines the game in one paragraph |
| 2026-12-29 | Rejected a text that tied the game to an account with Claude, and one that explained that any language can be spoken | any LLM in an AI harness ([S14](specification.md#s14-any-frontier-llm-in-an-ai-harness-can-lead-the-game)), the languages go without saying |
| 2026-12-29 | Wanted a tone that is professional and precise like that of a great role-playing game, one start prompt for everything, one short paragraph and pictures in an overwhelming design | the text page was replaced |
| 2026-12-29 | On finished pictures that took turns: the page has to form anew and develop all the time, because worlds come into being in this game | [The website](#the-website), approved with emphasis on the same day |
| 2026-12-29 | On the first page of the game, a list of saved games in lines of text: not good | the page stands on the living world, and the list became pictures, not judged yet |
| 2026-12-29 | On the talk about a world: having to answer again and again without knowing how many questions there are feels like being lost in a loop | three numbered questions, which can be skipped |
| 2026-12-29 | On the page where a finished world is read: does not know what to do there, the text has to be clearer, and the whole game needs a clear, well-considered interface to work in | visible steps, one page with one decision instead of four pages to read, a line that says what comes next, and prompts that ask for plainer first sentences. Not judged yet |
| 2026-12-29 | On the card of an order: already quite good, and still too much text and too dense. It should be clear what to do, with more signs and more room | the card shows signs with few words and keeps its sentences behind one switch, the steps of a round have signs, the line below says only what comes next. Not judged yet |
| 2026-12-29 | Asked how audio could support the game | the agent proposed reading aloud with the voice of the browser and then speaking orders, for the version after 0.3.0. Not decided |

The website is the first page the owner accepted as a whole. For the game itself approval was given to single parts. The owner leaves the check of its versions to agents ([testing](testing.md#whole-chapters-by-agents-without-prior-knowledge)).
