# Git Trails

[Play Git Trails](https://nipunbatra.github.io/git-playground/) · [Open the sandbox](https://nipunbatra.github.io/git-playground/#sandbox) · [CS 203](https://nipunbatra.github.io/stt-ai-teaching/)

## Start with one Python file

[Start here](https://nipunbatra.github.io/git-playground/#start) if you have never used Git. You need a browser and a little Python. No accounts or installs.

1. **[Why keep old versions?](https://nipunbatra.github.io/git-playground/#start)** Run a three-line ticket calculator. Save a mistake and see what happens.
2. **[Save a working version](https://nipunbatra.github.io/git-playground/#save)** Learn what a terminal is. Set up Git, check the folder, select a file and record a version.
3. **[Recover the program](https://nipunbatra.github.io/git-playground/#repair)** Find the changed line, restore it and check the answer.
4. **[Try it yourself](https://nipunbatra.github.io/git-playground/#practice)** Stage ₹60, try ₹70, then predict which price Git will record. Type the commands with optional hints. Inspect both versions.
5. **[What is GitHub?](https://nipunbatra.github.io/git-playground/#share)** See the difference between recording a version locally and sharing it online.

The editor accepts changes to the practice files. Type each command into the empty terminal. New commands have a visible example. For familiar commands, **Hint** gives a clue and **Show example** reveals the syntax. You still enter the command yourself.

The editor stays open above one terminal. Use the tabs or Explorer to change files. Compare **File**, **Staged** and **Committed** to see which copy each action changed. Select a row to see the full text and learn what updates it. **Pushed** appears when you connect to the practice GitHub repository. Branch exercises expand the commit list into a graph. Select a commit to read its files without moving your branch.

Type `git status`, `git diff`, `git diff --staged`, `git log --oneline` or `help` in the same terminal during a task. The up and down arrows recall previous commands. In the ticket and map challenges, try staging the second edit. **Undo last change** lets you see and reverse the mistake in the practice project.

Each of the 35 exercises starts with a prepared project. Open **Lessons** to choose a topic, restart the current lesson or enter **Free practice**. After an exercise, **Try from memory** hides the examples. The sandbox uses the same controls with its own files and starting scenes for free exploration. Old `#lab-N` links now open exercise `#N` and its saved lesson progress. The old independent lab snapshots stay in browser storage and are not used to overwrite guided work.

## For instructors

| Start | Ask students to predict |
| --- | --- |
| [1 · Base camp](https://nipunbatra.github.io/git-playground/#1) | What moves when you stage, and what moves when you commit? |
| [6 · Branching paths](https://nipunbatra.github.io/git-playground/#6) | Does creating a branch move HEAD? |
| [11 · Two trails meet](https://nipunbatra.github.io/git-playground/#11) | Which merge needs a new commit? Try [a conflict](https://nipunbatra.github.io/git-playground/#13) next. |
| [16 · Rescue ridge](https://nipunbatra.github.io/git-playground/#16) | Which versions survive [each reset mode](https://nipunbatra.github.io/git-playground/#19)? |
| [21 · Team expedition](https://nipunbatra.github.io/git-playground/#21) | Does fetch change your files? Compare the local and remote branches. |
| [26 · Summit trials](https://nipunbatra.github.io/git-playground/#26) | Where can you find a [lost commit](https://nipunbatra.github.io/git-playground/#27)? |
| [31 · Trail detectives](https://nipunbatra.github.io/git-playground/#31) | How few checks identify the [first bad change](https://nipunbatra.github.io/git-playground/#35)? |

For beginners, run the ticket example first and let students predict the output before each change. When they can recover the program, try exercises 4, 12, 13, 19 and 22. Pause after each command and ask a student to point out what changed. Restart restores just the current exercise. A check mark in Lessons shows which exercises you completed. Progress and practice files stay in this browser's local storage. Use fictional examples.

## What runs here

The editor checks the three lines of the ticket calculator and evaluates multiplication or addition in the browser. It accepts the requested edits in each task. It has no general-purpose Python interpreter. A deterministic JavaScript model handles a subset of Git and shell syntax. The Field guide lists commands. There is no shell access, server, login, GitHub write access or network remote. The practice remote named camp lives in memory. Undo and redo are game controls for up to 50 turns in the current session. The local reflog is a separate concept.

- The index and each commit store complete text snapshots. The status label summarizes differences between these copies. After a commit the staged copy matches the latest commit, so Git reports no staged changes.
- IDs are illustrative. Graph layout, messages, diffs, ignore patterns and line attribution are simplified. Conflict detection works at file level. Changing to a different history requires a clean workspace.
- Practice rebase and bisect use linear histories. Overlapping replay patches stop without modifying the exercise. Pull uses merge. The game omits interactive rebase, hooks, permissions, real remotes, GitHub pull requests and CI execution.
- Verify commands on a disposable repository before using them in a real project. Real Git cannot undo arbitrary working-tree edits.

## Development

Use Node 22.12+ with npm and Git on PATH. Run these commands in the repository root.

```sh
npm ci
npm test
npm run dev
```

The test suite plays all solutions and compares a representative sequence against native Git in an isolated temporary directory. The native comparison never operates on this checkout.

For a complete browser playthrough, run `npm run build` then `uv run --with playwright python tests/playthrough.py` with Chrome installed. The test loads the local build in a fresh profile. Pass the published game URL as a final argument to check a deployment. It tries wrong edits, hints, custom commits, recovering from a second add, and resuming after a reload across desktop and phone widths.

To publish, run `npm run build` and commit the generated `docs/` alongside the source. GitHub Pages serves `main` from `/docs`. The game uses relative asset URLs and hash routes. All fonts, icons and artwork load locally.

Edit the [first five lessons](src/firstSteps.js), [guided exercises](src/path.js), [missions](src/trails.js), the [teaching model](src/git.js), [graph](src/Board.jsx) or [pixel art](src/art.jsx). Dependency notices are in [public/licenses](public/licenses).
