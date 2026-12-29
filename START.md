# Start RealmCraft

This file is for the AI harness that somebody asked to set up the game. It takes a few minutes.

1. Check that Git, [Node](https://nodejs.org) 21 or later and an installed Chrome are there. The game computes its drawings in a Chrome without a window, and the person may play in any browser. If one is missing, say which and where to get it, and install nothing without being asked.
2. Clone `https://github.com/chpollin/realmcraft` into a folder the person agrees with, unless you are already in it. Run `npm install` there.
3. Decide who leads the game. It starts a harness of this computer for every request, Claude Code and Codex without tools and without settings. The harness has to be on the path and signed in. These environment variables count for one start, so set them again each time.
   - Without a variable the game takes Claude Code if it is there, and otherwise Codex. If you are one of the two, choose yourself with `REALMCRAFT_HARNESS=claude` or `REALMCRAFT_HARNESS=codex`.
   - Any other program that reads a text from standard input and writes an answer to standard output is named as a JSON list, for example `REALMCRAFT_COMMAND='["ollama","run","<model>"]'`. The game asks much of an LLM. Small ones are expected to break the form of the answers, and no local LLM has been tried. Name an agentic program with its tools switched off, because it reads text the players and other LLM calls wrote.
   - `REALMCRAFT_MODEL` names a model where Claude Code or Codex has several. Without it Claude Code uses `sonnet`.
4. Start `npm run realm` as a background process that outlives your answer, and wait for the line that begins with `RealmCraft: http`. It names the address, usually `http://127.0.0.1:4322/`. If the port is taken, open that address first. If RealmCraft answers there, it is running already. Otherwise set `REALMCRAFT_PLAY_PORT` to another port.
5. Open the address in the browser of the person with `?language=` and the tag of the language you speak with them, such as `en` or `pt`. If they named a world, add `&world=` with their sentence percent-encoded. It then stands in the input line, and Enter sends it.
6. Tell the person in their language
   - that one sentence about a world is enough to begin, and the game master asks about the rest,
   - that the language is chosen at the foot of the page before the first sentence, because a world keeps the language it was invented in, and one the game does not have yet is translated once,
   - that playing uses the account of the harness,
   - that you stop the game when they ask you to, by ending the process you started, and that it may also end with your session,
   - that `npm run realm` in the folder starts it again, and every game goes on where it stopped.

Do not read `games/`. It holds what the players have yet to find out.
