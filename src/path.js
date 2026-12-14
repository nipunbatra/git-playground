import { intro } from './firstSteps.js'
import { missions, worlds } from './trails.js'
import { execute, write } from './git.js'

// Introduce one idea at the moment the learner has a use for it.
const explain = {
  'git status':
    'Status lists files that have changed. The working tree is just the files you can edit in your folder.',
  'git init':
    'Initialize this folder so Git can keep a history of its files. You only need to do this once per project.',
  'git restore --staged snacks.txt':
    'The --staged option changes the selection for the next commit. Your copy of snacks.txt will stay in the folder.',
  'git diff':
    'Compare what you have on disk with what you selected. A minus marks an old line and a plus marks its replacement.',
  'git diff --staged':
    'Compare the selection for your next commit with the last saved version. This is the change you’re about to record.',
  'git diff --cached':
    'Here --cached means the same as --staged. Check what would be saved if you committed now.',
  'git add .':
    'The dot means the current folder. Add all changes under it except untracked files excluded by your ignore rules.',
  'git branch ridge':
    'A branch gives a line of work a name. Two branches can start on exactly the same saved version and later go in different directions.',
  'git log --oneline --all':
    'Log lists commits. --all starts from every branch and --oneline keeps each entry short. Each dot on the graph represents one commit.',
  'git show HEAD~1':
    'HEAD means your current position. ~1 follows one step back to the first parent, the commit this one was built on. Show lets you read it.',
  'git switch --detach HEAD~1':
    'Move to the previous commit without moving the branch. This is called a detached HEAD. You can look around before choosing where to work.',
  'git tag v1':
    'A tag is a fixed name for one version. The name v1 will keep pointing to this exact commit when the project moves on.',
  'git tag v2':
    'Name the current release v2. The tag will keep pointing to it after main moves forward.',
  'git merge --ff-only ridge':
    'Main is behind ridge with no work of its own since they split. A fast-forward simply moves main forward. --ff-only stops if that is impossible.',
  'git branch -d ridge':
    'The lowercase -d asks Git to delete a branch name only if its work has been merged. Main already includes those commits.',
  'git merge scout':
    'Merge brings the work from scout into your current branch. If both sides changed the same line, Git may need you to decide what the line should say.',
  'git show HEAD':
    'Inspect the newest snapshot. A merge commit can have two parents, one from each line of work. The graph arrows point to them.',
  'git merge --abort':
    'Stop this unfinished merge. The mission began with a clean folder, so you can return safely to the earlier files.',
  'cat map.txt':
    'The terminal command cat prints a file so you can read it. It leaves the file alone.',
  'git rebase main':
    'Rebase takes the changes unique to scout and reapplies them after the latest main commit. Use it on private work because the copied commits have new IDs.',
  'git stash':
    'A stash is a temporary place for unfinished changes. It lets you switch tasks without recording a half-finished commit.',
  'git stash pop':
    'Apply the most recent set of stashed changes to the current files. Git removes it from the stash if it applied cleanly.',
  'git restore map.txt':
    'Replace your working file with its staged copy. This throws away edits you haven’t staged. Check the difference first in real projects.',
  'git reset --soft HEAD~1':
    'A reset moves the current branch. HEAD~1 means the previous commit. --soft leaves your selected contents and files untouched.',
  'git reset --mixed HEAD':
    'Keep the branch where it is and make the staging area match that commit. Changes on disk will still be there.',
  'git reset --hard HEAD':
    'Make the selected contents and tracked files match the current commit. In real Git, --hard can permanently destroy unsaved work.',
  'git revert HEAD':
    'Revert records a second change that cancels the first. Your teammates can still see the original commit and the correction.',
  'git clone camp':
    'Clone downloads a repository and its history into a new folder. Here camp stands for a practice address. In a real project you would use the repository URL.',
  'git remote -v':
    'A remote is a connection to another repository. The -v option shows its address. Origin is the usual nickname for the place you cloned from.',
  'git fetch origin':
    'Fetch downloads new commits from the shared repository. The label origin/main shows what you last learned about the team’s main branch.',
  'git show origin/main':
    'Read the newest commit downloaded from the team. You can inspect it without changing your own files.',
  'git merge origin/main':
    'Bring the downloaded team commits into your local main. Your files will now include the incoming work.',
  'git push -u origin scout':
    'Send your scout branch to origin. The -u option remembers the matching team branch for future pushes and pulls.',
  'git pull origin main':
    'A push could overwrite your teammate’s work. In this game, pull first fetches their commits and then merges them into your current branch.',
  'git push origin main':
    'Send the commits on your local main to the shared repository named origin. Changes you haven’t committed stay local.',
  'git remote add origin camp':
    'Save a connection. The nickname is origin and camp stands for the shared repository address. This command does not send files.',
  'git cherry-pick scout':
    'Copy only the change made in the last scout commit. Your branch gets a new commit without merging the entire scout history.',
  'git reflog':
    'Git records where HEAD has been on this computer. Look for the ID beside the commit that extended the route before the reset.',
  'git merge rescue':
    'Move main forward to the recovered commit. It’s safe because no other work was added to main after the reset.',
  'git rm --cached gear.txt':
    'The --cached flag asks Git to stop tracking the path in the next commit while leaving your copy on disk.',
  'git mv map.txt route.txt':
    'Rename the map on disk and select the change for the next commit. The old name is the first argument and the new name is the second.',
  'git merge --no-ff summit':
    'The --no-ff option makes a merge commit even when main could simply move forward. The join will be visible in the graph.',
  'git log --oneline -- map.txt':
    'The double dash separates options from file names. Only commits that changed map.txt belong in this list.',
  'git blame gear.txt':
    'Read the commit ID beside each line to see where that line came from. This helps you find the reason for an old decision.',
  'git diff --name-only main scout':
    'Compare the two latest snapshots on main and scout. --name-only hides the contents and lists just the paths that differ.',
  'git diff main scout':
    'Read this as a change from main to scout. A minus means present on main and a plus means present on scout.',
  'git restore --source=HEAD~1 map.txt':
    'Use the first parent of the current commit as your source. Restore just map.txt to disk. Your branch and staging area stay where they are.',
  'git bisect start HEAD HEAD~4':
    'Bisect searches between one broken and one working version. Give the broken ID first. HEAD~4 means four steps back from where you are.',
  'cat path.txt':
    'Read path.txt in the version Git selected. In this exercise, safe means the test passes and closed means it fails.',
  'git bisect bad':
    'Tell Git this version fails the test. Git can rule out all the later versions when looking for the first failure.',
  'git bisect good':
    'Tell Git the test passed. The first failure must have happened after the version you just tested.',
  'git bisect reset':
    'Finish the search and put your files and branch back where they were before you started.',
}
export function explainStep(cmd) {
  if (explain[cmd]) return explain[cmd]
  if (cmd.startsWith('echo ')) {
    const [value, path] = cmd.slice(5).split(/ >>? /)
    return (
      'This is a shell command, like editing and saving a file. ' +
      (cmd.includes(' >> ')
        ? 'The >> signs append ' + value + ' to '
        : 'The > sign writes ' + value + ' into ') +
      path +
      '.' +
      (path === '.gitignore'
        ? ' Git reads this file to decide which new files to ignore. A star matches any name.'
        : '')
    )
  }
  if (cmd.startsWith('git add '))
    return (
      'Select the current contents of ' +
      cmd.slice(8) +
      ' for your next commit. Editing the file again will not update this selection automatically.'
    )
  if (cmd.startsWith('git commit --amend'))
    return 'Amend replaces the last commit. Use -m to supply its new message. Only do this while the commit is still private.'
  if (cmd.startsWith('git commit -am'))
    return 'The -a option selects edits to tracked files. The -m option adds the message. They can be combined as -am.'
  if (cmd.startsWith('git commit'))
    return 'Record the contents you selected. The message after -m describes this version. You can change the wording inside the quotes.'
  if (cmd.startsWith('git switch -c '))
    return (
      'The -c option creates the new branch and switches to it in one step. The fox will now follow ' +
      cmd.slice(14) +
      '.'
    )
  if (cmd.startsWith('git switch '))
    return (
      'Work on the branch named ' +
      cmd.slice(11) +
      '. Your files will match its latest commit. HEAD is the name Git uses for your current position.'
    )
  if (cmd.startsWith('git branch rescue'))
    return 'Give the earlier commit a name so it stays reachable. The short code after rescue is the commit ID from the reflog.'
  throw Error('Missing teaching note for ' + cmd)
}
const orientation = {
  1: 'New project! A hiking club shared a map and its history with you. Your ticket code is safe in the Python lessons. Extend the route from Lake to Peak.',
  2: 'You have a new empty folder. Start a history here and use a plain text file as a field journal.',
  3: 'You accidentally selected two files. You want to share the route but keep your snack list private.',
  4: 'Choose a route to Peak for your team. Try a different ending, River, before you commit.',
  6: 'You want to test a new route without affecting the original. Git calls the original line of work main. Name the experiment ridge.',
  7: 'You are on ridge, a branch for your experiment. Change the map here, then go back to main and compare.',
  8: 'The map was updated before two branches split. Find the last version shared by both branches.',
  9: 'You want to explore a previous version without changing main. You’ll visit it before starting a new branch there.',
  10: 'The team needs a permanent name for today’s gear list, even after you change the file.',
  11: 'Only ridge has new work. Can main catch up without making another commit?',
  12: 'You added gear on main. A teammate added a lookout on scout. Combine both changes on main.',
  13: 'Two people changed the same line in map.txt. Main says West. Scout says East. You need both routes.',
  14: 'The merge is paused because two edits disagree. Get back to your original map while you check with your teammate.',
  15: 'Your private branch started before main changed. Rebuild your work as if you had started from the latest main.',
  19: 'You just committed a route to Peak. Compare three ways to undo work. Watch which copies still say Peak after each command.',
  21: 'Your teammate has a project on another computer. In this exercise, camp is a simulated shared repository.',
  22: 'Your teammate added a weather report to the shared copy. See what they changed before you update your own files.',
  24: 'You edited the map while a teammate added a weather report. Git will reject a push that would lose their change.',
  27: 'The map change disappeared from main after a reset. Use the local record of past positions to find it.',
  35: 'One change closed a path. You know route A worked and route E failed. Find the first failure by checking the middle of the range.',
}
function editText(title, editor, expected, body, why) {
  return {
    title,
    editor,
    expected,
    body,
    why,
    button: 'Save file',
    action(r, text) {
      const value = text.trimEnd().replace(/ *-> */g, ' → ')
      if (value !== expected)
        return {
          error:
            'Check ' +
            editor +
            '. The goal for this step is “' +
            expected +
            '”.' +
            (expected.includes('→') ? ' Type -> for an arrow.' : ''),
        }
      return write(r, editor, value)
    },
  }
}
const mapEdit = editText(
  'Extend the route',
  'map.txt',
  'Camp → Lake → Peak',
  'At the end of the line, type -> Peak. The editor turns -> into an arrow when you save.',
  'You changed the file on disk. The staging area still holds the route to Lake.',
)
const edits = {
  2: editText(
    'Create a field log',
    'log.txt',
    'Day 1',
    'Type Day 1 in this new file, then save it.',
    'Git sees the new file. It is untracked until you select it with git add.',
  ),
  5: editText(
    'Ignore new log files',
    '.gitignore',
    '*.log',
    'Type *.log in this new file. The star matches any filename ending in .log.',
    'The ignore rule keeps hike.log out of git status. The file is still on disk.',
  ),
  7: mapEdit,
  10: editText(
    'Add rope to the list',
    'gear.txt',
    'Boots\nRope',
    'Leave Boots on the first line. Type Rope on a new line.',
    'The file changed. Tag v1 still names the original version.',
  ),
  13: editText(
    'Resolve the disagreement',
    'map.txt',
    'East + West',
    'The lines between the markers are the two competing routes. Replace everything, including the markers, with East + West.',
    'You fixed the text. Use git add next to tell Git the conflict is resolved.',
  ),
  28: editText(
    'Keep gear local',
    '.gitignore',
    'gear.txt',
    'Type gear.txt in this new file so it stays out of future selections.',
    'Your personal list is now ignored. Record the rule so others can use it too.',
  ),
}
function exercise(m, mission) {
  const l = {
    id: String(mission),
    mission,
    title: m.title,
    story: orientation[mission] || m.story,
    // Give the command line and the graph the same set of branches.
    setup: () => {
      const r = m.setup()
      if (![8, 12, 13, 14, 15, 16, 23, 26, 33].includes(mission))
        delete r.branches.scout
      return r
    },
    steps: m.steps.map((s) =>
      s.cmd.startsWith('echo ')
        ? edits[mission]
        : { ...s, title: s.text, body: explainStep(s.cmd) },
    ),
  }
  if (mission === 1 || mission === 4) {
    l.setup = () => {
      const r = missions[0].setup()
      r.work = { ...r.index }
      return r
    }
    if (mission === 1) l.steps.unshift(mapEdit)
    else
      l.steps.unshift(
        mapEdit,
        {
          ...missions[0].steps[1],
          title: 'Stage map.txt',
          body: explainStep('git add map.txt'),
          recall: 'Choose map.txt for your next version.',
        },
        editText(
          'Try the other route',
          'map.txt',
          'Camp → River',
          'Replace the whole line with Camp -> River and save. Leave this edit unstaged.',
          'Only the file on disk changed. Compare all three copies.',
        ),
        {
          title: 'What would a commit record?',
          body: 'You selected the route once and then made a second edit. Where will the saved route end?',
          choices: ['Lake', 'Peak', 'River'],
          answer: 1,
          why: 'The snapshot you selected ends at Peak. Let’s verify both changes.',
          oops: 'Look at the staged copy. Which destination was in the file when you ran git add?',
        },
      )
  }
  if (mission === 6) {
    l.steps[0].test = (r) => r.branches.ridge === r.branches.main
    l.steps[0].why =
      'Look at the newest dot. Both names point to it. No file changed and no new version was recorded.'
    l.steps.splice(1, 0, {
      title: 'Did you move?',
      body: 'A branch is a name attached to a commit. HEAD points to the branch you are using. Which branch are you on now?',
      choices: ['main', 'ridge'],
      answer: 0,
      why: 'You added a second name. The fox and HEAD stayed on main. Switch to move them.',
      oops: 'Creating a branch just adds a name. Look for the current branch next to the fox.',
    })
  }
  if (mission === 12) {
    l.steps[0].why =
      'The merge commit connects both lines of work. Follow the two arrows back to Pack gear and Find lookout. Select the merge dot to inspect its parents.'
    l.steps.unshift({
      title: 'How many parents will the merge have?',
      body: 'Follow the lines back from main and scout. Both added work since the fork. A parent is a version that a new commit builds on.',
      choices: ['One parent', 'Two parents'],
      answer: 1,
      why: 'The merge needs a connection to each line of work. Watch for two arrows from the new commit.',
      oops: 'Both lines changed. The new commit needs a link back to each of their latest versions.',
    })
  }
  // Fade examples for commands they have used. New syntax stays visible.
  for (const s of l.steps) {
    if (!s.cmd) continue
    if (
      mission === 30 ||
      /^(git add |git commit -m |git switch main$|git status$|git init$|git push origin main$)/.test(
        s.cmd,
      )
    ) {
      s.recall = s.recall || explainStep(s.cmd)
      if (s.cmd.startsWith('git commit -m ')) {
        s.body =
          'Record the staged work with your own short message. Think about what someone reading the history will need to know.'
        s.recall = 'Use git commit with -m followed by a message in quotes.'
      }
    }
  }
  return l
}
export const lessons = [...intro, ...missions.map((m, i) => exercise(m, i + 1))]
export const groups = ['Start with Python', ...worlds]
export const key = 'git-trails:learn:2:'
export function attempt(step, r, line) {
  if (typeof line !== 'string')
    return { ok: false, error: 'Enter your answer.' }
  if (step.action) {
    const result = step.action(r, line)
    return result.error
      ? { ok: false, error: result.error }
      : { ok: true, ...result }
  }
  const clean = line
    .trim()
    .replace(/^\$\s+/, '')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
  if (!clean)
    return {
      ok: false,
      error: 'Enter a command first. Type help to see what you can inspect.',
    }
  const [program, verb] = clean.split(/\s+/)
  if (program === 'gti' || program === 'gt' || program === 'ti') {
    return {
      ok: false,
      error:
        'Start with git. Did you mean ' + clean.replace(program, 'git') + '?',
    }
  }
  if (clean === 'git int' || clean === 'git in it' || clean === 'git innit') {
    return {
      ok: false,
      error:
        'Did you mean git init? Init is short for initialize. It starts the history for this folder.',
    }
  }
  const action = step.cmd.split(' ')[1]
  if (step.cmd.startsWith('git ') && program === action)
    return {
      ok: false,
      error: 'Start with git to choose the program. Try git ' + clean + '.',
    }
  if (program === 'git' && (!verb || verb === action.slice(0, -1)))
    return {
      ok: false,
      error: 'Type git followed by ' + action + ' for this step.',
    }
  const isCommit = step.cmd.startsWith('git commit')
  if (
    isCommit &&
    /^git commit\b/.test(clean) &&
    !/-[a-z]*m\s+(?:"[^"]+"|'[^']+'|[^\s"']+)$/.test(clean)
  ) {
    return {
      ok: false,
      error:
        'Give your version a message after -m. For a message with spaces, put the whole message in double quotes.',
    }
  }
  if (step.cmd === 'git add tickets.py' && clean === 'git add')
    return {
      ok: false,
      error:
        'Which file should Git select? Add a space and the filename tickets.py.',
    }
  if (
    /^git add [^.-]\S*$/.test(clean) &&
    step.cmd.startsWith('git add ') &&
    step.cmd !== 'git add .' &&
    clean !== step.cmd &&
    !(clean.split(/\s+/)[2] in r.work)
  ) {
    return {
      ok: false,
      error:
        'Check the filename after git add. The file for this step is ' +
        step.cmd.slice(8) +
        '.',
    }
  }
  if (clean === 'git stats')
    return {
      ok: false,
      error: 'Almost. Type git status to check which files have changed.',
    }
  if (
    step.cmd.startsWith('git commit -m ') &&
    /^git commit -(?:a|ma)/.test(clean) &&
    Object.keys(r.index).some((k) => r.work[k] !== r.index[k])
  )
    return {
      ok: false,
      error:
        'The -a option would also stage your later edit. Leave it out to record just the version you selected.',
    }
  const result = execute(r, clean)
  if (
    result.ok &&
    /^git (?:add|stage)\s/.test(clean) &&
    !step.cmd.startsWith('git add ')
  ) {
    const path = ['tickets.py', 'map.txt'].find(
      (k) =>
        r.index[k] !== result.r.index[k] && r.index[k] && result.r.index[k],
    )
    if (path) {
      const label = (val) =>
        path === 'tickets.py' ? '₹' + val.split('\n')[1].split(' = ')[1] : val
      return {
        ok: false,
        error:
          'Running add again would replace ' +
          label(r.index[path]) +
          ' with ' +
          label(result.r.index[path]) +
          ' in Staged. Your staged copy is unchanged.',
      }
    }
  }
  if (!result.ok && /Unknown command|field guide/i.test(result.out))
    return {
      ok: false,
      error:
        'Check the spelling. ' +
        (step.cmd.startsWith('git ')
          ? 'This step uses git ' + action + '.'
          : 'This step uses ' + step.cmd + '.') +
        ' Type help to see the commands for inspecting your project.',
    }
  if (!result.ok) return { ok: false, error: result.out }
  if (
    isCommit &&
    /^git commit .*--amend(?: |$)/.test(clean.split(/['"]/)[0]) &&
    !step.cmd.includes('--amend')
  )
    return {
      ok: false,
      error:
        'Amend replaces an existing version. For this step, add a new version with git commit -m and a message.',
    }
  if (
    !(step.cmd === 'git log --oneline' && clean === 'git log') &&
    !(step.cmd === 'git status' && /^git status (?:-s|--short)$/.test(clean)) &&
    !step.test(result.r, clean)
  )
    return {
      ok: false,
      error:
        'Your files are unchanged. This step needs ' +
        step.cmd.split(' ').slice(0, 2).join(' ') +
        '. ' +
        (step.recall
          ? 'Use Hint for a clue.'
          : 'Check the example in the task.'),
    }
  return { ok: true, r: result.r, output: result.out, line: clean }
}
// Inspect a snapshot without consuming a lesson step or writing to the repository.
export function inspect(r, input) {
  const line = input
    .trim()
    .replace(/^\$\s+/, '')
    .replace(/\s+/g, ' ')
  if (/^(?:git )?help$/.test(line))
    return 'git status    Check files\ngit diff      Compare file and staged copy\ngit diff --staged    Compare staging and last commit\ngit log --oneline    List commits\nls    List files\ncat filename    Read a file'
  if (
    !/^(?:git (?:status|diff|log|show|reflog|blame)\b|git (?:branch|tag|remote -v|stash list)$|ls$|pwd$|cat )/.test(
      line,
    )
  )
    return null
  const res = execute(r, line)
  if (!res.ok) return res.out
  return (
    res.out ||
    (line.startsWith('git status')
      ? 'No changes.'
      : line.startsWith('git diff')
        ? 'No differences.'
        : 'Nothing to show yet.')
  )
}
// A combined create-and-switch command changes both the prediction and
// the remaining work. Reconstruct that path on reload and when stepping back.
export function stepsFor(lesson, answers) {
  if (
    lesson.mission !== 6 ||
    typeof answers[0] !== 'string' ||
    !/^(?:\$\s+)?git\s+(?:switch\s+-c|checkout\s+-b)\s+ridge(?:\s|$)/.test(
      answers[0].trim(),
    )
  )
    return lesson.steps
  const [first, question] = lesson.steps
  return [
    {
      ...first,
      why: 'You used a shortcut. Git created ridge and switched to it. Both names still point to the same commit.',
    },
    {
      ...question,
      title: 'Where did the shortcut leave you?',
      body: 'You combined two actions. Check HEAD in the graph. Which branch would receive your next commit?',
      answer: 1,
      why: 'You are already on ridge. There is no need to switch again.',
      oops: 'Look at the active branch next to HEAD. Your shortcut switched branches too.',
    },
  ]
}
export function journey(lesson, commands, start) {
  const steps = stepsFor(lesson, commands)
  let r = start || lesson.setup(),
    before,
    output,
    line
  for (let i = 0; i < commands.length; i++) {
    const s = steps[i]
    if (!s) throw Error('Invalid lesson progress')
    before = r
    if (s.choices) {
      if (commands[i] !== s.answer) throw Error('Invalid answer')
      output = line = null
    } else {
      const res = attempt(s, r, commands[i])
      if (!res.ok) throw Error(res.error)
      ;({ r, output, line } = res)
    }
  }
  return { r, before, output, line }
}
