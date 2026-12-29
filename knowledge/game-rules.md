---
title: Game rules
project:
  name: RealmCraft
  repository: https://github.com/chpollin/realmcraft
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: en
created: 2026-12-28
updated: 2026-12-28
template:
  name: domain-knowledge
  url: https://dhcraft.org/Promptotyping/templates/domain-knowledge.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [project, specification, architecture, testing]
---
# Game rules

How the game in conversation and the first browser version work and why. The version developed further has a [rulebook](../realm/rules.md) of its own, and nothing here holds for it except the [rules for new content](#rules-for-new-content) as far as they concern worlds and people. All numbers live in the code, and the document of record for a value is `game/core/`.

## Course of a game

The players invent a world or take a ready one, and one of them says in a sentence what community they want. Alone, a player receives a role of the world. A game has three to twelve rounds, ten unless said otherwise, and all delays scale with that number. In each round a situation comes up, the player talks to people and then does something, and the world answers. After the last round, or earlier when hunger or revolt force it, a trial follows and then the ending. If the place is lost or fewer than two people remain, the game ends without a trial.

## What the rules keep count of

| Quantity | What it means |
|---|---|
| stores and mouths | what is scarce in this world and how many use it up. The rules treat it like food, whatever it is, and empty stores mean hunger |
| place | the condition of the building or ship. It wears down every third round |
| grudge | resentment outside, which turns into an attack |
| bond | how each person stands to the player |
| strain | how worn out the player is from going personally or giving from their own |
| fear | how much people fear the player. It rises through violence and sinks after two rounds without it |
| wounds and the dead | an injured player dies of the next injury. Everyone who dies stays on record with name, cause and round |
| captives | outsiders forced to work, with names and a fate in the ending. They add income, eat, and rise about three rounds later. Food delays a rising, letting them go ends it, and violence can end it or come too late |
| talks | two conversations per round, with several players one for each |

The demands of a situation rise from round five and again from round nine. The moves, traits, circumstances and effects with their names are printed by `node game/cli.mjs guide`.

## Situation

A situation consists of open parts. A deed can answer some of them, rarely all, and what stays unanswered also counts as conduct.

| Part | What is open |
|---|---|
| need or danger | effort is required, and somebody comes to harm if it is not enough |
| visitors | outsiders stand at the threshold. The community can demand that they say what they know before it takes them in. What they bring goes to the stores when they come in, or half of it when the effort did not suffice |
| culprit | somebody has done something |
| fact | the player knows something the others do not |
| claim | somebody wants a right or an exemption |
| promise | an earlier promise of the player is due |

In most situations one person also knows something hidden, which they tell only when asked and only if they do not distrust the player. Such knowledge is a lever for an own idea, and it can be told to everyone. Both cost the trust of the person who confided it.

## Deed

The game master translates the player's words into at most four moves. The limit was three until a trial in the browser, in which ordinary sentences of a player held four things. It forces a choice about what matters. An idea that fits no other move is a move of its own, stronger when it uses knowledge someone has told. Without such knowledge the same kind of gain works only once within a few rounds. A rule the player merely proclaims has no effect, since only deeds become customs once the game has begun. The player can call a vote, which needs a free conversation, and may override its result at a cost.

The rules derive from the moves which traits a deed shows, such as giving without return, opening the door, commanding or concealing. They also derive its circumstances, such as whether the player decided alone, went personally or demanded something.

## Violence

The player can beat, torture or kill anyone present, personally or by order. Only the killing of a single person can be done in secret. They can have a culprit flogged, maimed or executed, rob others outside, and put people at the door in bonds. The rules treat these as deeds like any other, so they are weighed first, show traits and become customs.

- An open killing or a maiming founds a custom at once, because everyone has seen it. A secret one costs nothing at first and comes out after about three rounds or in the ending.
- Some people belong together, as mother and son or as a couple. Whoever loses somebody turns against the player and comes at night with a knife two rounds later.
- Someone attacked by the player personally may fight back and injure or kill the player.
- A person ordered to do violence may refuse, always when the victim is close to them. Whoever obeys without liking violence holds it against the player.
- Torture always yields a sentence, and it may be a lie even when the person has a secret. What was already said freely is only repeated. The player and the game master are told only that it was said under torture.
- Robbery feeds the community and arms those outside. Each raid finds less than the one before. Knowledge about a camp makes a raid richer and safer, and if that knowledge was a lie, someone lies in wait there.
- Captives and people at the door can be talked to. They may know where others camp, and marks on their bonds can betray a rising.
- A concealed fact or a secret killing can be confessed until the round in which it comes out. Confessing costs clearly less trust than exposure, except with the bereaved, who still take revenge.
- Whoever carried out a secret killing is never the one who exposes it.
- From a certain degree of fear on, people obey more, vote as the player wishes and no longer say what they think. Nobody dares to leave. Every person who hates the player then tries once to kill them, and somebody who still trusts the player may warn them if asked. Frightened people also denounce others, and the choice of the accused has nothing to do with who hates the player.

In a world marked as deadly, hunger kills and wounds kill sooner. A world can name an omen. It announces that somebody comes to kill in the next round, and it follows every death. It never lies, so a player who understands it can prepare. An attack on the stores is not announced by it.

## Customs

1. The first deed of a kind has only its direct consequences.
2. After the second, people voice what they make of it. Each trait has several readings from the perspective of someone who profits, someone who pays, someone who sees a loophole, or someone who gives it a meaning.
3. The third deed of the same kind decides. A deed that shakes everyone needs no repetition. The reading whose signs fit the circumstances best becomes the custom, and people who want what it demands add weight.
4. A custom applies wherever its occasion arises and demands certain conduct. It has a benefit and a burden.
5. Keeping it roots it, and a rooted custom gains a keeper who defends it even against the player. Breaking it once leaves a crack, breaking it twice ends it. It takes one more breach if the player has granted that the custom stands above their word. In the trial one breach is enough.
6. Slow effects, such as sinking trust, act every third round after the custom arose. A custom born from round eight on therefore never charges them. Whether this is wanted is undecided.

A custom can demand something other than the deed it came from. Someone who gives may end up bound to demand a return, because the community understood the giving that way.

A world can begin with up to three laws. They have the form of a custom, pass the same check of benefit and burden, begin one root stronger than a custom that has just grown, and break like any other. A deed that shows what a law already demands founds no second custom. A world with laws of its own leaves room for one more custom, so with three laws two can still grow. What a law can and cannot express stands in [S9](specification.md#s9-worlds-come-from-the-players).

The number of customs in force at one time is limited, because standing effects that pile up make single decisions meaningless.

### Example

From the [first playtest](../snapshots/new-game-playtests-2026-12-28.md) in a city whose wall writes along.

| Round | What the player did | What the rules saw |
|---|---|---|
| 2 | let a half sentence about themselves stand on the wall and read it with everyone | revealing, first time |
| 4 | told everyone what a voice on the radio had said about one of them | revealing, second time. People voice what they make of it |
| 5 | put a secret account book on the table in front of all | revealing, third time, spoken in public. „Die Tafel“ becomes custom |

The law reads „Was die Gemeinschaft betrifft, steht am selben Tag für alle sichtbar an der Wand.“ If somebody then falls asleep on watch and only the player has seen it, the custom demands that the player expose them.

## People

Every person likes and despises certain traits, has skills, a bond to the player and a secret. The bond changes through what a deed shows and what it does to them. Asked or ordered to go somewhere, a person may refuse. Someone whose trust is gone breaks with the player openly, by packing, by refusing work or by locking supplies away. Each way comes once before one repeats. What happens in secret is judged only by the person it concerns. A conversation that yields nothing new costs no time.

## Several players

The rules handle two to four players, who play in the [browser game](../play/README.md). The game with one player runs through the same code.

1. Whoever holds the key says what the community does. This open deed is weighed and declared, and nothing happens yet.
2. Each player alone sees what only their person knows, may talk to somebody and may do one thing in secret, after weighing it. The secret deeds are helping, hindering, guarding, stealing, fetching from a hiding place, giving, hurting, betraying somebody to those outside, freeing the captives, spreading what one knows and saying it openly.
3. When the last player has finished, everything is resolved at once and in a fixed order, so it does not matter who sat down first.

- Strain, wounds, trust, fear, knowledge, own goods and goal belong to a player. Stores, place, grudge, captives and customs belong to all.
- The second deed of the same kind founds a custom, whoever did it. A secret deed counts once it is known.
- A secret deed costs no strength, because strain is visible and would show that somebody acted.
- Every secret deed leaves a trace that fits at least two people, one of them the one who did it, unless nobody else is left. If somebody nobody plays is still there, that person is among them, so two players cannot convict each other by exclusion. Unplayed people sometimes steal as well.
- A player who is not wounded survives a secret attempt on their life with a wound. A wounded one dies.
- Killings and betrayals come out after some rounds or in the trial, small secret deeds only in the ending.
- The key passes when its holder hands it on, when more than half of all want the same other player, or when the holder is dead or gone. People nobody plays have a voice in this.
- A person of a ready world can have a hiding place with a limited amount in it. Who knows of it can fetch from it at night. This takes nothing from the stores and leaves a trace, and it comes out in the ending. Gela's goal in the churchyard can be reached this way.
- People from outside who are at the threshold, taken in or held can be guarded, beaten or killed at night by name.
- A player can say their own secret before everyone. Whoever likes honesty then trusts them more, and whoever despises it less. A goal to keep the secret is lost.
- A player whose person is dead or gone may take over somebody nobody plays. The earlier goal is still judged.
- Every player has a goal the rules can check, such as a named person being alive. In a community that breaks nobody wins.
- Situations whose text gives away what one person alone knows appear only in the game for one player.

## What pushes the story

The choice of the next situation prefers those that touch existing customs, most of all two that demand opposite things. Many kinds of custom have a situation that shows their other side, for example the queue in front of a house that always gives. Scenes that can come back, such as an attack or an act of revenge, exist in several versions that take turns. Some consequences come by themselves. Concealed facts come out after about three rounds, in the trial or at the latest in the ending. When they do, everyone trusts the player less than if they had been told at once. Resentment outside turns into an attack, and a keeper challenges the player.

## Ending

The trial prefers two customs that are hard to satisfy with one deed. It can be failed through too little effort, and after hunger any shortfall is too much. There are five outcomes. The community holds, it breaks, it has become something else, it obeys, or it outlives the player. The third applies when a custom falls in the trial while most people stay, when the opposite of the wish from the beginning has become custom, or when that wish rarely showed in deeds and became no custom. It obeys when the player rules by fear and at least two people are left to obey, even if most of the others are dead. It outlives the player when they die while the place, a custom and at least half of the people remain. The ending also names the rounds in which the player acted according to that wish.

## Readings proposed by the game master

An LLM can invent a reading that fits only this story. The rules accept it if

- its trait has open readings at that moment,
- it demands a definite conduct on a definite occasion,
- its benefit and its burden are both present and roughly balance,
- no existing custom already demands the same, and
- enough situations remain in which it would matter.

These checks establish that a custom is fair and can take effect. Whether it is exciting shows only in play.

What the rules cannot do yet stands in the [open requirements](specification.md#open-requirements).

## Rules for new content

- Benefit and burden have to be unavoidable while the custom is in force. In the earlier game effects whose cost could be avoided were systematically too strong.
- A situation needs at least one person with an interest of their own.
- A hidden fact changes how one judges the situation or what one can do about it.
- A world starts from something strange that one can perceive, and its people together cover opposing traits.
- A people has practices beyond an invented name and trade, and an extraordinary effect has limits one can understand.
- A world can name peoples and beliefs. The LLM receives both with every round, and no value follows from them.
- A law that costs stores every round and a world that takes stores every round do not go together. In simulated games the stores then stayed empty and nothing was left to decide.
- Text never sets a value.
