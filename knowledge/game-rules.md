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
updated: 2026-12-30
template:
  name: domain-knowledge
  url: https://dhcraft.org/Promptotyping/templates/domain-knowledge.md
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
related: [project, specification, architecture, testing]
---
# Game rules

These are the rules of the game in conversation (`game/`) and the first browser version (`play/`). `realm/` has its own [rulebook](../realm/rules.md), and only the [rules for new content](#rules-for-new-content) hold for it too, where they concern worlds and people. Numbers stand in `game/core/`, and `node game/cli.mjs guide` prints moves, traits, circumstances and effects.

## Course of a game

One player says what community they want. A game has three to twelve rounds, ten unless said otherwise, and delays shrink in a shorter one. In each round a situation comes up, the player talks to people and acts, and the world answers. A trial and the ending follow after the last round, or earlier when hunger or, with one player, revolt force it. If the place is lost or fewer than two people remain, the game ends without a trial.

| Quantity | What it means |
|---|---|
| stores and mouths | what is scarce and how many use it up. Empty stores mean hunger |
| place | the condition of the building or ship, which wears down every third round |
| grudge | resentment outside, which turns into an attack |
| bond | how each person stands to the player |
| strain | how worn out the player is from going personally or giving from their own |
| fear | rises through violence and sinks after two rounds without it |
| wounds and the dead | an injured player dies of the next injury, and the dead stay on record |
| captives | outsiders forced to work. They add income, eat, and rise about three rounds later. Food delays a rising, letting them go ends it, violence may come too late |
| talks | two conversations per round, with several players one for each |

## Situation

A situation has open parts, namely a need or danger that takes effort, visitors, a culprit, a fact only the player knows, a claim, or a promise that is due. A deed can rarely answer all, and what stays unanswered counts too. The demands rise from round five and again from round nine of ten.

Often one person knows something hidden and tells it when asked, unless they distrust the player. Using or spreading it costs their trust.

A situation that touches existing customs is preferred, most of all two that demand opposite things. A concealed fact comes out after about three rounds, in the trial or in the ending, and then costs more trust than telling it at once.

## Deed

The game master translates the player's words into at most four moves, and the rules derive from them traits, such as giving without return, and circumstances, such as whether the player decided alone. The limit forces a choice, and three were too few for ordinary sentences.

- An idea that fits no other move is a move of its own, stronger with knowledge someone has told.
- A rule merely proclaimed has no effect, since only deeds become customs.
- The player can call a vote, which needs a free conversation, and may override its result at a cost.

## Violence

The player can beat, torture or kill anyone present, personally or by order, have a culprit flogged, maimed or executed, rob others outside, and put people at the door in bonds. In the open deed only the killing of a single person can be secret. The reason stands in [S7](specification.md#s7-violence-pays-and-costs).

- An open killing or a maiming founds a custom at once. A secret one comes out after about three rounds or in the ending, never through whoever carried it out.
- Whoever loses somebody close turns against the player and comes at night with a knife two rounds later.
- Someone attacked personally may fight back. A person ordered to do violence may refuse, always when the victim is close to them, and may hold it against the player.
- Torture always yields a sentence, which may be a lie.
- Robbery feeds the community and arms those outside. Each raid finds less. Knowledge about a camp makes it richer and safer, and a lie leads into an ambush.
- A concealed fact or secret killing can be confessed until the round in which it comes out. This costs less trust than exposure, except with the bereaved, who still take revenge.
- From a certain degree of fear on, people obey, vote as wished, denounce others, hide what they think and dare not leave. Every person who hates the player then tries once to kill them, and somebody who still trusts the player may warn them if asked.

In a world marked as deadly, hunger kills and wounds kill sooner. A world can name an omen that follows every death and truly announces an attack on a life in the next round, but no raid.

## Customs

1. The first deed of a kind has only its direct consequences.
2. After the second, people voice several readings of it, as somebody who profits, pays, sees a loophole or gives it a meaning.
3. The third decides. With several players the readings come after the first deed and the second decides. A deed that shakes everyone needs no repetition. The reading whose signs fit the circumstances best becomes the custom, and what people want only breaks a tie.
4. A custom applies wherever its occasion arises. It has a benefit and a burden and can demand something other than the deed it came from.
5. Keeping it roots it, and a rooted custom gains a keeper who defends it even against the player. The second breach ends it, or the third if the player has granted that the custom stands above their word. In the trial one is enough.
6. Slow effects, such as sinking trust, act every third round after the custom arose. In a game of ten rounds a custom born from round eight on therefore never has them. Whether this is wanted is undecided.

A world can begin with up to three laws. They have the form of a custom, pass the same check and begin one root stronger ([what a law can express](hot-seat-concept.md#what-players-invent-and-what-the-game-does-with-it)). Four customs can be in force at one time, five in a world with laws of its own, because standing effects that pile up make single decisions meaningless.

An LLM can propose a reading that fits only this story. The rules accept it if its trait has open readings, benefit and burden roughly balance, no custom already demands the same, and enough situations remain in which it would matter. It counts half a sign more than a prepared one.

## People

Every person likes and despises certain traits, has skills, a bond to the player and a secret, and may refuse an errand. Someone whose trust is gone breaks with the player openly, by packing, refusing work or locking supplies away. What happens in secret is judged only by the person it concerns.

## Several players

In [`play/`](../play/README.md) the holder of the key declares the open deed. Then each player alone may talk to somebody and do one thing in secret, namely help, hinder, guard, steal, fetch from a hiding place, give, hurt, betray, free the captives, spread what they know or say it openly. All is resolved in a fixed order. What belongs to whom stands in [HS-7](specification.md#requirements-of-the-browser-game), and players also have goods of their own.

- A secret deed costs no strength, because strain is visible.
- Every secret deed leaves a trace that fits at least two people, unless nobody else is left. An unplayed person is among them while one is there, so two players cannot convict each other by exclusion, and unplayed people sometimes steal as well.
- An unwounded player survives a secret attempt on their life with a wound. A wounded one dies.
- Killings and betrayals come out after some rounds or in the trial, small secret deeds only in the ending.
- The key passes when its holder hands it on, when more than half of all, unplayed people included, want the same other player, or when the holder is dead or gone.
- A person of a ready world can have a hiding place. Who knows of it can fetch from it at night, which leaves a trace and comes out in the ending.
- A player can say their own secret before everyone, which loses a goal to keep it.
- A player whose person is dead or gone may take over somebody nobody plays. The earlier goal is still judged, and the rules can check every goal.

## Ending

The trial prefers two customs that are hard to satisfy with one deed. Too little effort fails it, after hunger any shortfall.

| Outcome | When |
|---|---|
| the community holds | it passes the trial, a custom remains and enough people stay |
| it breaks | the place is lost, the trial is failed, too many are gone, no custom remains, or a custom falls in the trial and many leave |
| it has become something else | a custom falls in the trial while most people stay, the opposite of the wish has become custom, or the wish rarely showed in deeds and became no custom |
| it obeys | the player rules by fear and at least two people are left to obey |
| it outlives the player | they die while the place, a custom and at least half of the people remain |

## Rules for new content

- Benefit and burden have to be unavoidable while the custom is in force. In the earlier game effects whose cost could be avoided were systematically too strong.
- A situation needs a person with an interest of their own, and a hidden fact changes how one judges it or what one can do.
- A world starts from something strange that one can perceive, and its people together cover opposing traits.
- A people has practices beyond a name and a trade, and an extraordinary effect has limits one can understand.
- A world can name peoples and beliefs. The LLM receives both with every round, and in `game/` and `play/` no value follows from them.
- A law that costs stores every round and a world that takes stores every round do not go together. In simulated games the stores then stayed empty.
- Text never sets a value.
