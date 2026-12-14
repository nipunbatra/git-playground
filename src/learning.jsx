import React, { useState } from 'react'
import { CheckCircle } from '@phosphor-icons/react'

const checks = {
  0: [
    'What saves a snapshot?',
    ['git add', 'git commit'],
    1,
    'Add selects the contents. Commit saves them in history.',
  ],
  1: [
    'Which command starts a repository?',
    ['git init', 'git add'],
    0,
    'Init starts Git history in this folder. Add chooses files for a snapshot.',
  ],
  2: [
    'After unstaging snacks.txt, where is it?',
    ['On disk', 'Deleted'],
    0,
    'Unstaging a new file keeps its working copy.',
  ],
  3: [
    'Which route did the commit save?',
    ['River', 'Peak'],
    1,
    'Peak was staged. River is still a local edit.',
  ],
  4: [
    'Does .gitignore hide a file already tracked?',
    ['Yes', 'No'],
    1,
    'It applies to untracked files. Existing history is unchanged.',
  ],
  5: [
    'Does git branch ridge switch branches?',
    ['Yes', 'No'],
    1,
    'Creating a name leaves HEAD in place. Use switch to move.',
  ],
  10: [
    'Did a fast-forward create another commit?',
    ['No', 'Yes'],
    0,
    'Main moved to a commit that already existed.',
  ],
  12: [
    'How many parents does this merge have?',
    ['One', 'Two'],
    1,
    'The two parents preserve the old tips of main and scout.',
  ],
  18: [
    'Which reset keeps staged changes?',
    ['--soft', '--hard'],
    0,
    'Soft moves the pointer while leaving the staged copy and files alone.',
  ],
  21: [
    'Does fetch alone change the working files?',
    ['Yes', 'No'],
    1,
    'Fetch updates your local view of the remote branch.',
  ],
  26: [
    'Where did you find the earlier HEAD?',
    ['git reflog', 'git status'],
    0,
    'The local reflog records recent pointer movements.',
  ],
  34: [
    'Which route first closed the path?',
    ['Route C', 'Route D'],
    0,
    'B was safe and C was closed. That pins down the first bad change.',
  ],
}
export function Checkpoint({ n }) {
  const [answer, set] = useState(null)
  if (!checks[n]) return null
  const [question, choices, correct, why] = checks[n]
  return (
    <div className="checkpoint">
      <strong>{question}</strong>
      <div>
        {choices.map((choice, i) => (
          <button
            key={i}
            aria-pressed={i === answer}
            className={answer !== i ? '' : i === correct ? 'right' : 'wrong'}
            onClick={() => set(i)}
          >
            {answer === i && i === correct && <CheckCircle />}
            {choice}
          </button>
        ))}
      </div>
      {answer !== null && (
        <p aria-live="polite">
          {answer === correct ? 'Correct. ' : 'Try again. '}
          {why}
        </p>
      )}
    </div>
  )
}
