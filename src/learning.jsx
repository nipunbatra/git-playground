import React, { useState } from 'react'
import { CheckCircle } from '@phosphor-icons/react'

// Explanations for the very first encounters. Later missions use the guide.
const intros = [
  [
    'Git keeps a history of your files. Type git status below or tap the green command to see which file changed.',
    'Stage means choose what goes into the next snapshot. Watch the middle copy of map.txt when you run git add.',
    'A commit saves a snapshot. The words after -m describe the change. Watch for a new dot by the fox.',
  ],
  [
    'A repository is a project folder with a Git history. Start one in this empty practice folder.',
    'This is a shell command. The > sign writes the words Day 1 into a new file called log.txt.',
    'Git can see log.txt, but it is untracked. Add it so the first snapshot includes it.',
    'Choose a message describing what you saved. This project will get its first dot.',
  ],
  [
    'Someone staged two files. Remove snacks.txt from the selection while keeping your copy.',
    'Check the middle column. Only the changed map should go into this snapshot.',
  ],
  [
    'Look at the three versions of map.txt. Compare your latest edits with the copy you staged.',
    'Compare the middle copy with the last saved snapshot. This is what a commit will save.',
    'Make a prediction first. Will Git save Peak or River? Then commit to find out.',
  ],
  [
    'The star in *.log matches any name. The quotes keep the shell from expanding the star.',
    'The dot means the current folder. Look for the ignore rule in the staging area.',
    'Save the ignore rule so your teammates can use it too.',
  ],
  [
    'A branch is a name pointing to a commit. Create ridge and see whether the fox moves.',
    'The fox marks HEAD, your current position. Switch to ridge before making new commits.',
  ],
]
export function promptFor(n, i, cmd, glossary) {
  const words = cmd.split(' ')
  const shell = {
    cat: 'Read a file without changing it.',
    echo: 'Write text into a working file. One > replaces it and >> appends.',
  }
  return (
    intros[n]?.[i] ||
    glossary[words[1]] ||
    shell[words[0]] ||
    'Type the command or select the suggested example.'
  )
}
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
    'Soft moves the pointer while leaving your index and files alone.',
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
export function Checkpoint({ n, fallback }) {
  const [answer, set] = useState(null)
  if (!checks[n]) return <p>{fallback}</p>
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
