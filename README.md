# Git Trails

[Play Git Trails](https://nipunbatra.github.io/git-playground/) · [Open the sandbox](https://nipunbatra.github.io/git-playground/#sandbox) · [CS 203](https://nipunbatra.github.io/stt-ai-teaching/)

## Start with one Python file

[Start here](https://nipunbatra.github.io/git-playground/#start) if you have never used Git. You need a browser and a little Python. No accounts or installs.

1. **[Why keep old versions?](https://nipunbatra.github.io/git-playground/#start)** Run a three-line ticket calculator. Save a mistake and see what happens.
2. **[Save a working version](https://nipunbatra.github.io/git-playground/#save)** Learn what a terminal is. Set up Git, check the folder, select a file and record a version.
3. **[Recover the program](https://nipunbatra.github.io/git-playground/#repair)** Find the changed line, restore it and check the answer.
4. **[Try it yourself](https://nipunbatra.github.io/git-playground/#practice)** Change the ticket price. Type the commands with optional hints. Inspect both versions.
5. **[What is GitHub?](https://nipunbatra.github.io/git-playground/#share)** See the difference between recording a version locally and sharing it online.

The 35 exercises that follow use one action per screen. Open **Lessons** to choose a topic or restart the current lesson. After an exercise, choose **Try from memory** to hide the examples. The full workspace is optional. It has a graph, a file editor, undo and redo, and a terminal with a command reference. The focused lessons and the full workspace have separate practice files.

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

For beginners, run the ticket example first and let students predict the output before each change. When they can recover the program, try exercises 4, 12, 13, 19 and 22. Pause after each command and ask a student to point out what changed. Restart restores just the current exercise. Completion earns 100 XP once per mission. Progress and practice files stay in this browser's local storage. Use fictional examples.

## What runs here

The ticket demo evaluates the arithmetic of the three fixed Python examples in the browser. It has no general-purpose Python interpreter. A deterministic JavaScript model handles a subset of Git and shell syntax. The Field guide lists commands. There is no shell access, server, login, GitHub write access or network remote. The practice remote named camp lives in memory. Undo and redo are game controls for up to 50 turns in the current session. The local reflog is a separate concept.

- The index and each commit store complete text snapshots. In the full workspace, the bottom row shows the **changes** between adjacent snapshots. Last commit compares against its first parent.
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

To publish, run `npm run build` and commit the generated `docs/` alongside the source. GitHub Pages serves `main` from `/docs`. The game uses relative asset URLs and hash routes. All fonts, icons and artwork load locally.

Edit the [first five lessons](src/firstSteps.js), [guided exercises](src/path.js), [missions](src/trails.js), the [teaching model](src/git.js), [graph](src/Board.jsx) or [pixel art](src/art.jsx). Dependency notices are in [public/licenses](public/licenses).
