---
title: Research on games with LLMs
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
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
template:
  name: Domain knowledge template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/domain-knowledge.md
related: [play-evidence, specification, architecture]
---
# Research on games with LLMs

What published studies and own trials say about giving an LLM a role in a game, and which decisions of RealmCraft they touch. LLM agents read the four papers in full on 28 December 2026 and a second agent checked every statement below against them. None of the papers shows that a game led by an LLM is more fun in the long run.

## Published studies

### Rules decide, the LLM translates

In IF:CARGO an LLM turns the player's IF/THEN sentences into a fixed schema, and the engine checks and runs it (Hsu et al., 2026). In the open answers of 24 participants, the most frequent complaint was difficulty and cognitive load, followed by slow responses. Asked what would be lost without free input, a third expected less freedom, and a fifth expected less effort in thinking. The authors propose showing the player how the system understood a rule, and did not test it. The study had no comparison group and did not measure enjoyment.

The division between translation and rules (S3) follows the same pattern. The proposal to show the player how a sentence was understood is met since 28 December 2026, when `weigh` began to return how it understood the moves and the guide began to ask the game master to say so before the deed counts (FR-13 in the [specification](specification.md#requirements)).

### A game master with memory and tools

Twelve players compared a prompt-engineered version with a single LLM and a version with a narrator, an archivist and tools (Jørgensen et al., 2025). The second was rated higher for immersion, curiosity and mastery, and ten of twelve named it for overall enjoyment. No difference was shown for autonomy or engaging characters. The versions differed in several ways at once, the authors consider the examples in the prompts a possible main cause, and no correction for the many tests is reported. Some players disliked that the first version added things to their actions they had not intended.

For RealmCraft the last observation fits the rule that the game master adds nothing to a deed. The study gives no reason to add a second agent.

### Characters with their own will

Developers of a live multiplayer game report that with much freedom players either controlled every move or left control to behaviour that „no longer felt gameable“ (Guo et al., 2026). This is an observation from development without data. In two interviews one player insisted on a consistent personality, and another was confused by seemingly random dialogue.

It fits this to keep likes, dislikes and refusals of a person in the rules, where they stay the same from round to round. In `realm/` a person has only a sentence with what they want, and the LLM decides from it whether they refuse. That they stay consistent and are not too obedient rests there on the prompts and has not been measured.

### Commanding through language

In a StarCraft II study with twelve participants, novices won five of twelve games with an LLM as adviser and none without it (Ma et al., 2025, share given as 42 percent, number of games inferred). Experts won everything either way and rated the help lower. Enjoyment was not measured. The finding concerns help with a hard game and transfers to RealmCraft only loosely.

## Own trial with one agent per person

On 28 December three people of a small flood scenario were each played by a separate LLM agent that received the same order and its own knowledge.

- Each answer took a few seconds. Each agent used more than seventy thousand tokens, most of which belonged to the harness.
- The three understood the order in different ways and in character.
- They were too obedient. One sentence of the player was enough, and the situation solved itself without a second decision.
- Once a person had a strong interest against the order, they refused openly, acted for their own family and asked another person for help in front of everyone.

An independent review by another LLM agent added that people with an LLM behind them easily give in to a friendly instruction, so interests and thresholds for refusal belong in the rules. From this follow S3 and S4 in the [specification](specification.md#decisions). The trial was a single run, and no record of it is kept.

## Showing a view inside the conversation

MCP Apps let a server deliver an interactive view that the host shows within the conversation, and such a view may call tools of the server as far as the host allows it. The community-maintained client matrix marked Claude Desktop, ChatGPT, Cursor and VS Code as supporting them on 28 December 2026. The cell of Claude Code was empty.

A view of the game in conversation would therefore have to work as a local page, and showing it inside the conversation is an addition for some harnesses. For the browser game this counts less, because the game itself is a page in the browser ([concept](hot-seat-concept.md)). How that page reaches an LLM is a separate question, and none of the studies above treats it.

## Sources

- Guo, Y., Zhu, J., Wang, S., & Qiao, H. (2026). Bounded Autonomy: Controlling LLM Characters in Live Multiplayer Games. arXiv:2604.04703. The authors work for the company that makes the game.
- Hsu, T.-C., Zhang, L., Lin, J., Yu, Z., Qin, F., & Chen, Z. (2026). IF:CARGO: LLM-Based Semantic Compilation for AI-Native Rule Programming Games. arXiv:2608.12195. Accepted at AIIDE 2026 according to arXiv.
- Jørgensen, N. H., Tharmabalan, S., Aslan, I., Hansen, N. B., & Merritt, T. (2025). Static Vs. Agentic Game Master AI for Facilitating Solo Role-Playing Experiences. arXiv:2502.19519.
- Ma, W., Xu, D., Lin, S., Zhang, H., & Wang, J. (2025). Adaptive Command: Real-Time Policy Adjustment via Language Models in StarCraft II. arXiv:2508.16580.
- Model Context Protocol. MCP Apps overview, https://modelcontextprotocol.io/extensions/apps/overview, and client matrix, https://modelcontextprotocol.io/extensions/client-matrix. Accessed 28 December 2026.
