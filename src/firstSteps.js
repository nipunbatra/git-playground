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
const broken = (r) => edit(r, source(50, '+'))
const share = () => execute(change(safe()), add).r
const second = 'git commit -m "Raise ticket price to 60"'
const copySaved = (r) => tree(r)[file] === r.work[file] && !!head(r)
const run = (r) => ({ r, output: String(total(r.work[file])) })
const use = (cmd) => (r, line) => line.trim().split(/\s+/).join(' ') === cmd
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
        body: 'Suppose you accidentally replace * with + and save the file. The new code takes the place of the working code on disk.',
        view: 'code',
        button: 'Replace * with + and save',
        action: (r) => ({ r: broken(r) }),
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
        why: 'You can type instructions into a terminal. It’s a text box for commands such as git init. You type after the $ sign. Leave it out of your command. This practice terminal is already in your project folder.',
      },
      command(
        'Start a history for this folder',
        'The first word, git, chooses the program. The second, init, means initialize. We filled in your first command. Run it to set up Git in the folder containing tickets.py.',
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
        'Untracked means Git sees tickets.py but hasn’t been asked to include it in a version yet. The name main is the default name for this line of work.',
      ),
      command(
        'Choose the file to remember',
        'Use add followed by the filename. Git copies the current contents of tickets.py into a selection for the next version. This selection is called the staging area.',
        add,
        (r) => r.index[file] === source(),
        'You staged tickets.py. The original file is still in your folder. You can select more files before recording the version.',
        { out: 'select' },
      ),
      command(
        'Record your first version',
        'A saved version of a project is called a commit. The -m option lets you give it a message. Keep the words inside quotes so Git reads them as one message.',
        save,
        copySaved,
        'You now have a checkpoint for the entire project. If you edit tickets.py tomorrow, this version will still contain the multiplication.',
        { out: 'history' },
      ),
      question(
        'What did each command do?',
        'You selected tickets.py and recorded a version. Which command actually made the entry in your history?',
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
        button: 'Save the change and run',
        action: (r) => run(broken(r)),
        why: 'The result is ₹53 again. This time you have a record of what worked.',
      },
      command(
        'Which line changed?',
        'Use diff, short for difference. It compares your current file with the copy you last selected. That copy still matches the version you saved.',
        'git diff',
        use('git diff'),
        'The line with − shows the earlier multiplication. The line with + shows the new addition. Those marks describe changes and are separate from the Python operators.',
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
        body: 'The organizer has changed the price. Update the program, save it and check the new total. This is a change you want to keep.',
        view: 'code',
        button: 'Change the price to ₹60 and run',
        action: (r) => run(change(r)),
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
      command(
        'Record the price change',
        'Save a second version. Give it your own short message describing why the price changed.',
        second,
        copySaved,
        'You kept both versions. The newer version uses ₹60, and the first one still uses ₹50.',
        {
          recall: 'Use git commit, then -m and a message in double quotes.',
          out: 'history',
        },
      ),
      command(
        'Read your history',
        'The log command lists commits, newest first. The --oneline option keeps each entry short. Each short code is an ID that tells Git which commit you mean.',
        'git log --oneline',
        use('git log --oneline'),
        'Select the older entry to see the ₹50 version. Reading a version leaves your current file alone.',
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
      {
        title: 'Connect to a shared copy',
        body: 'Imagine you created an empty repository on GitHub. Its address tells Git where to send work. A shared repository like this is called a remote. We’ll connect a pretend one here. Nothing leaves this browser.',
        button: 'Connect the practice remote',
        action: (r) => ({ r: execute(r, 'git remote add origin camp').r }),
        why: 'We named the connection origin. It’s a nickname for the address. The shared repository is still empty until you send something.',
        view: 'remote',
        out: 'remote',
      },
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
        'You now know how to check, select, record, recover and share a change. The next exercises use a text file instead of Python. The commands work the same way.',
        'Status just reports changes. Init sets up a repository. To send a commit, you need to push it.',
      ),
    ],
  },
]
