# Git Trails

[Play Git Trails](https://nipunbatra.github.io/git-playground/) · [Open the sandbox](https://nipunbatra.github.io/git-playground/#sandbox) · [CS 203](https://nipunbatra.github.io/stt-ai-teaching/)

What does Git actually save when you stage a file, edit it again, and commit? Try [mission 4](https://nipunbatra.github.io/git-playground/#4). Click the file to compare the working copy, the index, and HEAD. Run the commit, then undo and replay the turn.

The game has 35 missions in seven worlds. Open Missions to jump to any exercise. Every mission has a runnable hint. Type commands in the terminal or click suggestions. Use the Files tab to edit a practice file, and click commits to inspect their parents and contents. The fox marks HEAD. Each arrow points to a parent.

## New to Git?

1. Begin with [Your first commit](https://nipunbatra.github.io/git-playground/#1). In Guided mode, type the suggested command or tap it to run. Watch the three versions of the map.
2. Answer the check question. Choose **Try again from memory** to start the same exercise in Practice mode with the commands hidden. You can reveal a hint at any time.
3. Continue through missions 2–5 before trying branches. If you make a mistake, use Undo to inspect the previous state.

## For instructors

| Start | Ask students to predict |
| --- | --- |
| [1 · Base camp](https://nipunbatra.github.io/git-playground/#1) | What moves when you stage, and what moves when you commit? |
| [6 · Branching paths](https://nipunbatra.github.io/git-playground/#6) | Does creating a branch move HEAD? |
| [11 · Two trails meet](https://nipunbatra.github.io/git-playground/#11) | Which merge needs a new commit? Try [a conflict](https://nipunbatra.github.io/git-playground/#13) next. |
| [16 · Rescue ridge](https://nipunbatra.github.io/git-playground/#16) | Which versions survive [each reset mode](https://nipunbatra.github.io/git-playground/#19)? |
| [21 · Team expedition](https://nipunbatra.github.io/git-playground/#21) | Does fetch change your files? Inspect the cloud button before and after. |
| [26 · Summit trials](https://nipunbatra.github.io/git-playground/#26) | Where can you find a [lost commit](https://nipunbatra.github.io/git-playground/#27)? |
| [31 · Trail detectives](https://nipunbatra.github.io/git-playground/#31) | How few checks identify the [first bad change](https://nipunbatra.github.io/git-playground/#35)? |

For a short class, try missions 4, 12, 13, 19 and 22. Pause after each command and ask a student to point out what changed. Restart restores just the current exercise. Completion earns 100 XP once per mission. Progress and practice files stay in this browser's local storage. Use fictional examples.

## What runs here

A deterministic JavaScript model handles a subset of Git and shell syntax. The Field guide lists commands. There is no shell access, server, login, GitHub write access or network remote. The practice remote named camp lives in memory. Undo and redo are game controls for up to 50 turns in the current session. The local reflog is a separate concept.

- The index and each commit store complete text snapshots. The bottom row shows the **changes** between adjacent snapshots. Last commit compares against its first parent.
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

Edit [missions](src/trails.js), the [teaching model](src/git.js), [graph](src/Board.jsx) or [pixel art](src/art.jsx). Dependency notices are in [public/licenses](public/licenses).
