// A single Python example carries through the five introductory lessons.
// Each section has a reproducible starting point, including when linked directly.
import { empty, execute, head, tree, write } from './git.js'
export const file = 'tickets.py'
export const source = (price = 50, op = '*') =>
  'tickets = 3\nprice = ' + price + '\nprint(tickets ' + op + ' price)'
// Evaluate only the two operations in this fixed example. No user code runs.
export function total(code) {
  const m =
    /^tickets = (\d+)\nprice = (\d+)\nprint\(tickets ([+*]) price\)$/.exec(code)
  if (!m) throw Error('Expected the ticket example.')
  return m[3] === '*'
    ? Number(m[1]) * Number(m[2])
    : Number(m[1]) + Number(m[2])
}
function project() {
  return write(empty(), file, source()).r
}
const add = 'git add tickets.py'
const save = 'git commit -m "Calculate ticket total"'
const first = ['git init', add, save]
function prepare(commands) {
  return commands.reduce((r, line) => {
    const result = execute(r, line)
    if (!result.ok) throw Error(result.out)
    return result.r
  }, project())
}
const safe = () => prepare(first)
const edit = (r, code) => write(r, file, code).r
const change = (r) => edit(r, source(60))

const share = () => execute(change(safe()), add).r
const second = 'git commit -m "Raise ticket price to 60"'
const copySaved = (r) => tree(r)[file] === r.work[file] && !!head(r)
const run = (r) => ({ r, output: String(total(r.work[file])) })
const use = (cmd) => (r, line) => line.trim().split(/\s+/).join(' ') === cmd
function editTicket(price, op = '*', showOutput = true) {
  const expected = source(price, op)
  return {
    editor: file,
    expected,
    button: showOutput ? 'Save & run' : 'Save file',
    action(r, text) {
      // This practice editor understands just the three lines in this example.
      // Keep the submitted code as data, never execute arbitrary user input.
      const lines = text.trimEnd().split('\n')
      if (lines.length !== 3 || !/^tickets *= *3 *$/.test(lines[0]))
        return {
          error:
            'Keep the three lines, starting with tickets = 3. Use Reset edit to bring back the last saved file.',
        }
      if (!new RegExp('^price *= *' + price + ' *$').test(lines[1]))
        return {
          error:
            'Set the second line to price = ' +
            price +
            '. You are changing the price of one ticket.',
        }
      const m = /^print *\( *tickets *([+*]) *price *\)$/.exec(lines[2])
      if (!m || m[1] !== op)
        return {
          error:
            'On line 3, use ' +
            op +
            ' between tickets and price. The line should read ' +
            expected.split('\n')[2] +
            '.',
        }
      const next = edit(r, expected)
      return showOutput ? run(next) : { r: next }
    },
  }
}
const question = (title, body, choices, answer, why, oops) => ({
  title,
  body,
  choices,
  answer,
  why,
  oops,
})
const command = (title, body, cmd, test, why, extra = {}) => ({
  title,
  body,
  cmd,
  test,
  why,
  ...extra,
})
export const intro = [
  {
    id: 'start',
    title: 'Why keep old versions?',
    setup: project,
    steps: [
      {
        title: 'Can you get your code back?',
        body: 'You wrote a Python program to sell three fest tickets at ₹50 each. First, check the total. Then you’ll break the program and learn how Git can bring the working code back.',
        view: 'code',
        button: 'Run tickets.py',
        action: run,
        why: '₹150 is correct. Your program works. Saving it in your editor keeps the code on disk. What will happen if you save a mistake over it tomorrow?',
      },
      {
        title: 'One small edit',
        body: 'Try making a mistake. In the editor below, replace * with + on line 3, then save. That replaces the working code in your file.',
        view: 'code',
        ...editTicket(50, '+', false),
        why: 'The file now adds 3 and 50. Imagine you close your editor and lose the undo history.',
      },
      {
        title: 'Does the program still work?',
        body: 'The file still runs. Check whether it gives your friends the right total.',
        view: 'code',
        button: 'Run the edited program',
        action: run,
        why: '₹53 instead of ₹150. Python didn’t report an error. You’ll need to find the version that worked.',
      },
      question(
        'What would help you now?',
        'Here the mistake is easy to spot. Imagine you had edited 200 lines across several files. What would let you recover the exact code that worked yesterday?',
        [
          'Save the broken file again',
          'Keep a copy of the working project before editing',
        ],
        1,
        'Keeping earlier versions so you can compare or recover them is called version control. Git is a program that does this on your computer.',
        'Saving again still leaves you with today’s code. You need a record of yesterday’s code.',
      ),
    ],
  },
  {
    id: 'save',
    title: 'Save a working version',
    setup: project,
    steps: [
      {
        title: 'Give Git a chance to help',
        body: 'Let’s rewind the exercise. The multiplication is back. This time we’ll ask Git to remember the working project before we edit it.',
        view: 'code',
        button: 'See how to talk to Git',
        action: (r) => ({ r }),
        why: 'A terminal lets you type instructions. The $ sign marks where your command starts. On the next screen, type only git init. The terminal is already in your project folder.',
      },
      command(
        'Start a history for this folder',
        'The first word, git, chooses the program. The second, init, means initialize. Type the example in the terminal below. Press Enter to set up Git in this folder.',
        'git init',
        (r) => r.initialized,
        'The folder is now a Git repository, often called a repo. That means it has a place for version history. The history is still empty. You do this once per project.',
        { out: 'folder' },
      ),
      command(
        'What can Git see?',
        'The status command asks Git for a report. It won’t change your code. Look for the name tickets.py in the result.',
        'git status',
        use('git status'),
        'Untracked means Git sees tickets.py but hasn’t been asked to include it in a version yet. This game calls your first line of work main.',
      ),
      command(
        'Choose the file to remember',
        'Git calls a saved version a commit. Use add followed by the filename to select a copy for the next commit. Git keeps that copy in the staging area, also called the index.',
        add,
        (r) => r.index[file] === source(),
        'You staged tickets.py. The original file is still in your folder. You can select more files before recording the version.',
        { out: 'select' },
      ),
      command(
        'Record your first version',
        'Commit records the staged copy. Give it a message with -m and put the words in quotes. Git assigns the saved version a short ID so you can find it later.',
        save,
        copySaved,
        'You now have a checkpoint for the entire project. If you edit tickets.py tomorrow, this version will still contain the multiplication.',
        { out: 'history' },
      ),
      question(
        'What did each command do?',
        'You selected tickets.py and recorded a version. Which command made the entry in your history?',
        ['git add tickets.py', 'git commit -m "Calculate ticket total"'],
        1,
        'Add chooses the contents. Commit records the selected contents in history. Your editor’s Save button only changes the file on disk.',
        'Add prepares the selection. If you stop there, there’s still no entry in history.',
      ),
    ],
  },
  {
    id: 'repair',
    title: 'Recover your program',
    setup: safe,
    steps: [
      {
        title: 'Make the same mistake again',
        body: 'Git has a version that works. Change * to +, save the file and run it, just as before.',
        view: 'code',
        ...editTicket(50, '+'),
        why: 'The result is ₹53 again. This time you have a record of what worked.',
      },
      command(
        'Which line changed?',
        'Use diff, short for difference. It compares your current file with the copy you last selected. That copy still matches the version you saved.',
        'git diff',
        use('git diff'),
        'The line marked − shows the earlier multiplication. The line marked + shows the new addition. Those marks describe changes and are separate from the Python operators.',
        { out: 'diff' },
      ),
      command(
        'Get the multiplication back',
        'The restore command replaces the file with its staged copy. We never staged the mistake, so that copy is still correct. In a real project, check the difference first because restore discards your unselected edits.',
        'git restore tickets.py',
        (r) => r.work[file] === source(),
        'The multiply sign is back in tickets.py. You recovered the code without retyping it.',
        { out: 'code' },
      ),
      {
        title: 'Check the fix',
        body: 'One last test. Run the restored file. How much should you collect for three ₹50 tickets?',
        view: 'code',
        button: 'Run tickets.py',
        action: run,
        why: 'You got ₹150 again. That’s the payoff of version control. You can try something, check it and go back if it fails.',
      },
    ],
  },
  {
    id: 'practice',
    title: 'Do it yourself',
    setup: safe,
    steps: [
      {
        title: 'Tickets now cost ₹60',
        body: 'The organizer raised the ticket price. Change 50 to 60 on line 2, save and check the new total. You want to keep this change.',
        view: 'code',
        ...editTicket(60),
        why: '₹180 is right. Your file has changed. The version in Git still uses ₹50.',
      },
      command(
        'Find the edited file',
        'Ask Git which file changed. Try typing the command you used to get a report. If you need help, reveal a hint.',
        'git status',
        use('git status'),
        'Modified means Git already knows this file and its contents have changed. Unstaged means this edit is still outside the next selection.',
        {
          recall:
            'Start with git. The second word means the current state of something.',
        },
      ),
      command(
        'Select the new price',
        'Choose the current contents of tickets.py for the next version. The command needs both an action and a filename.',
        add,
        (r) => r.index[file] === source(60),
        'The selection now contains price = 60. The earlier saved version still contains price = 50.',
        {
          recall:
            'Use the action add, followed by a space and the filename tickets.py.',
          out: 'select',
        },
      ),
      {
        title: 'What if tickets cost ₹70?',
        body: 'You already selected ₹60 for the next version. Try ₹70 on line 2 just to see the total. Save the file again.',
        ...editTicket(70),
        why: 'The file now gives ₹210. Compare the price on disk with the price in the staging area.',
      },
      question(
        'Which price will Git record?',
        'You selected ₹60 and then saved another edit. If you commit now, which price will your teammate find in that version?',
        ['₹50', '₹60', '₹70'],
        1,
        'Git records the staged copy. It stays at ₹60 until you select another change.',
        'Check the middle column. Saving a file updates only the copy on disk. The last git add chose the version for the commit.',
      ),
      command(
        'Record the price change',
        'Save a second version. Give it your own short message describing why the price changed.',
        second,
        (r) => tree(r)[file] === source(60) && r.work[file] === source(70),
        'The new commit has ₹60. Notice the file still says ₹70. That later edit is still on your computer.',
        {
          recall: 'Use git commit, then -m and a message in double quotes.',
          out: 'history',
        },
      ),
      command(
        'Check the leftover edit',
        'Compare your file with the selection before throwing away the trial price.',
        'git diff',
        use('git diff'),
        'Only the price changed. The minus line is the selected ₹60 and the plus line is the experimental ₹70.',
        { out: 'diff', recall: 'Use the command that shows a difference.' },
      ),
      command(
        'Keep the agreed price',
        'The organizer confirmed ₹60. Discard the unstaged ₹70 experiment. Check the file and the saved version afterwards.',
        'git restore tickets.py',
        (r) => copySaved(r) && r.work[file] === source(60),
        'All three copies now agree. You have both commits and no outstanding changes.',
        { recall: 'Use restore followed by the filename.' },
      ),
      command(
        'Read your history',
        'The log command lists commits, newest first. The --oneline option keeps each entry short. Each short code is an ID that tells Git which commit you mean.',
        'git log --oneline',
        use('git log --oneline'),
        'Select the earlier dot in the history to see the ₹50 version. Reading a version leaves your current file alone.',
        { out: 'history' },
      ),
    ],
  },
  {
    id: 'share',
    title: 'What is GitHub?',
    setup: () => execute(share(), second).r,
    steps: [
      question(
        'Can a friend see your commits?',
        'You made both commits on your own computer. A friend on another computer wants to help. Can they see your code just because you committed it?',
        [
          'Yes, every commit is online',
          'No, the commits are still on my computer',
        ],
        1,
        'Git works locally. GitHub is a website that can host a shared copy of your Git repository. You choose what to send and who has access.',
        'A commit saves your work locally. You still need to share it with your friend.',
      ),
      command(
        'Connect to a shared copy',
        'A remote is a repository you can share. Imagine you created one on GitHub. Give its address the nickname origin with remote add. Here camp stands for the address. Nothing leaves this browser.',
        'git remote add origin camp',
        (r) => !!r.origin,
        'We named the connection origin. It’s a nickname for the address. The shared repository is still empty until you send something.',
        { out: 'remote' },
      ),
      command(
        'Send the two versions',
        'Push means send commits. The word origin says where to send them. The word main names the line of work you’re sharing, called a branch. So far you have only needed one branch.',
        'git push origin main',
        (r) => r.origin?.main === head(r),
        'Both versions are now on the practice remote. In a real project, a friend with access could download their own copy with git clone.',
        { out: 'remote' },
      ),
      question(
        'One more change',
        'Next week you change the price again. You run git add and git commit. Which command would send that new version to your shared repository?',
        ['git push origin main', 'git status', 'git init'],
        0,
        'You now know how to check, select, record, recover and share a change. Next you’ll edit a trail map. A route in map.txt works just like a price in tickets.py. Save the edit, select it, then commit it.',
        'Status just reports changes. Init sets up a repository. To send a commit, you need to push it.',
      ),
    ],
  },
]
