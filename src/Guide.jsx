import React, { useState } from 'react'
import { supported } from './git'
const glossary = {
  blame: 'Trace lines to changes along the current first-parent history.',
  bisect:
    'Find a regression in a linear history by testing one midpoint at a time.',
  init: 'Begin tracking the current folder.',
  status: 'Read staged, unstaged and untracked changes.',
  add: 'Stage the version on disk for your next commit. Git stage is another name for git add.',
  commit: 'Save the staged copy and advance the current branch.',
  log: 'Read reachable commits, newest first.',
  diff: 'Compare files to the staged copy, or the staged copy to HEAD with --staged.',
  show: 'Inspect a commit and its changes.',
  rm: 'Remove a file from Git. --cached leaves the file on disk.',
  mv: 'Rename a file and stage the move.',
  restore:
    'Replace a file with the staged copy, or use --staged to unstage it.',
  branch: 'List branches or create a pointer at the current commit.',
  switch: 'Move HEAD to another branch. -c creates a branch too.',
  checkout: 'Switch branches, inspect a commit, or restore a tracked file.',
  merge: 'Bring another branch into the current one.',
  rebase: 'Replay a private branch on top of another commit.',
  stash: 'Put tracked edits aside and restore them later with pop.',
  reset:
    'Move the tip. Mixed resets the staged copy too. Hard also replaces tracked files.',
  revert: 'Commit the inverse of a change.',
  tag: 'Give a snapshot a lasting name.',
  reflog: 'Look up earlier local HEAD positions. Try HEAD@{1}.',
  'cherry-pick': 'Copy one change onto your branch.',
  clone: 'Copy the practice remote and set up tracking.',
  remote: 'Inspect the connection to the shared camp.',
  fetch: 'Update local remote-tracking names.',
  pull: 'Fetch and merge the incoming branch.',
  push: 'Send a local branch to the team repository.',
}
export default function Guide() {
  const [q, find] = useState('')
  const entries = [
    ...Object.entries(supported).map(([k, v]) => [
      'git ' + k + ' ' + v,
      glossary[k],
    ]),
    ['echo "text" > map.txt', 'Replace text. Use >> to append.'],
    ['ls', 'List files.'],
    ['touch <file>', 'Create an empty file.'],
    ['cat <file>', 'Read a file.'],
    ['rm <file>', 'Remove a working file.'],
    ['clear', 'Clear the display.'],
  ]
  const match = entries.filter((a) =>
    a.join(' ').toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <>
      <input
        type="text"
        role="searchbox"
        placeholder="Search commands or concepts"
        aria-label="Search commands"
        value={q}
        onChange={(e) => find(e.target.value)}
      />
      <p>
        Press / to focus the terminal. Use ↑ and ↓ to recall commands, Tab to
        finish a unique name and Ctrl+L to clear the terminal.
      </p>
      <p>
        Angle brackets mean “supply a value”. Square brackets mark optional
        arguments. Try main, HEAD~1 or a commit ID as a ref.
      </p>
      {match.length ? (
        match.map(([cmd, help]) => (
          <div className="reference" key={cmd}>
            <code>{cmd}</code>
            <p>{help}</p>
          </div>
        ))
      ) : (
        <p>No matches. Try “branch” or “stage”.</p>
      )}
    </>
  )
}
