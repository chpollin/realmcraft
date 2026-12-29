# Start RealmCraft

This file is for the AI harness that somebody asked to set up the game. It takes a few minutes.

1. Check that Git, [Node](https://nodejs.org) 21 or later and an installed Chrome are there. If one is missing, say which and where to get it, and install nothing without being asked.
2. Clone `https://github.com/chpollin/realmcraft` into a folder the person agrees with, unless you are already in it. Run `npm install` there.
3. Decide who leads the game. It starts a harness of this computer for every request, without tools and without settings.
   - Claude Code needs nothing. If Codex is to lead, set `REALMCRAFT_HARNESS=codex`. Choose the one you are running in, if it is one of the two.
   - Any other program that reads a text from standard input and writes an answer to standard output is named as a JSON list, for example `REALMCRAFT_COMMAND=["ollama","run","<model>"]`. The game asks much of an LLM. Small ones do not keep the form of the answers.
   - `REALMCRAFT_MODEL` names a model where Claude Code or Codex has several.
4. Run `npm run realm` in the background so that it goes on running after your answer. The address is `http://127.0.0.1:4322/`. If the port is taken, set `REALMCRAFT_PLAY_PORT` to another.
5. Open the address in the browser of the person. If they named a world, add it as `?world=` with the sentence percent-encoded, and it stands in the input line, ready to be sent. Say in their language that one sentence about a world is enough to begin, that the language is chosen at the foot of the page, that playing uses the account of the harness, and how to stop and start the game again.

Do not read `games/`. It holds what the players have yet to find out.
