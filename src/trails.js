import {
  empty,
  seed,
  execute,
  head,
  tree,
  staged,
  working,
  clean,
  ancestors,
  ignored,
} from './git.js'
export const worlds = [
  'Base camp',
  'Branching paths',
  'Two trails meet',
  'Rescue ridge',
  'Team expedition',
  'Summit trials',
  'Trail detectives',
]
export function prepare(...lines) {
  let r = seed()
  r.fixtureIds = true
  for (const l of lines) {
    const res = execute(r, l)
    if (!res.ok) throw Error(l + ' ' + res.out)
    r = res.r
  }
  delete r.fixtureIds
  return r
}
const camp = seed(),
  tip = head(camp),
  fork = camp.branches.scout
const old = 'Camp → Lake',
  route = old + ' → Peak'
const edit = 'echo "' + route + '" > map.txt'
const add = 'git add map.txt',
  save = 'git commit -m "Extend the route"'
function basics(...lines) {
  // Start at the lake edit, before the gear change and the branch exercises.
  let r = seed()
  const lake = r.commits[tip].parents[0]
  delete r.branches.scout
  r.branches.main = lake
  delete r.commits[fork]
  delete r.commits[tip]
  r.log = r.log.filter((e) => e.id !== fork && e.id !== tip)
  r.work = { ...tree(r) }
  r.index = { ...r.work }
  for (const cmd of lines) {
    const res = execute(r, cmd)
    if (!res.ok) throw Error(res.out)
    r = res.r
  }
  return r
}
const changed = () => prepare(edit)
const update = () => prepare(edit, add, save)
const conflict = () =>
  prepare(
    'git switch scout',
    'echo "East" > map.txt',
    'git commit -am "East path"',
    'git switch main',
    'echo "West" > map.txt',
    'git commit -am "West path"',
  )
function team() {
  const r = prepare(
    'echo "Sunny" > sky.txt',
    'git add sky.txt',
    'git commit -m "Weather report"',
  )
  r.origin = { main: head(r) }
  r.tracking = { main: tip }
  r.upstream.main = true
  return execute(r, 'git reset --hard ' + tip).r
}
const at = (r, k) => r.branch === k
const has = (r, k) => ancestors(r, head(r)).includes(k)
const did = (c) => (r, line) =>
  line.trim().split(/\s+/).slice(0, 2).join(' ') === c
const step = (text, cmd, test, why) => ({ text, cmd, test, why })
const lesson = (title, story, setup, ...steps) => ({
  title,
  story,
  setup,
  steps,
})
const stage = step(
  'Stage map.txt',
  add,
  (r) => r.index['map.txt'] === route && staged(r).includes('map.txt'),
  'The staging area now holds a copy of your map. Later edits stay out until you stage them again.',
)
const record = step(
  'Commit the new route',
  save,
  (r) => tree(r)['map.txt'] === route && head(r) !== tip,
  'Git recorded the route you selected. Find your message in the commit history.',
)
const back = step(
  'Switch back to main',
  'git switch main',
  (r) => at(r, 'main'),
  'HEAD follows main again. Each branch keeps its own tip.',
)
const mergeScout = step(
  'Merge scout into main',
  'git merge scout',
  (r) => at(r, 'main') && has(r, fork) && has(r, tip),
  'Both histories are reachable from the new tip.',
)
const pop = step(
  'Bring back your edits',
  'git stash pop',
  (r) => r.work['map.txt'] === route && !r.stash.length,
  'Pop applies the saved changes, then removes the stash if it succeeded.',
)
const pushed = step(
  'Push main to camp',
  'git push origin main',
  (r) =>
    r.origin.main === head(r) && at(r, 'main') && tree(r)['map.txt'] === route,
  'The remote branch and your local tracking reference now agree.',
)
const det = step(
  'Visit the previous commit',
  'git switch --detach HEAD~1',
  (r) => !r.branch && head(r) === camp.commits[tip].parents[0],
  'HEAD now names a commit directly. A new branch can keep any work you make here.',
)
const inspect = step(
  'Check which files changed',
  'git status',
  did('git status'),
  'Modified means Git knows this file and you changed it. Only the copy on disk ends at Peak.',
)
function broken() {
  return prepare(
    'echo "safe" > path.txt',
    'git add path.txt',
    'git commit -m "Route A"',
    'echo "safe" > report.txt',
    'git add report.txt',
    'git commit -m "Route B"',
    'echo "closed" > path.txt',
    'git commit -am "Route C"',
    'echo "fog" > report.txt',
    'git commit -am "Route D"',
    'echo "mist" > report.txt',
    'git commit -am "Route E"',
  )
}
export const missions = [
  lesson(
    'Save a trail map',
    'You added Peak to map.txt. Save the new route so you can return to it later.',
    () => basics(edit),
    inspect,
    stage,
    record,
  ),
  lesson(
    'A fresh start',
    'A second expedition needs its own repository. Start with an empty folder.',
    empty,
    step(
      'Initialize a repository',
      'git init',
      (r) => r.initialized,
      'Your project has a Git history now. It is empty until you save the first snapshot.',
    ),
    step(
      'Create a field log',
      'echo "Day 1" > log.txt',
      (r) => 'log.txt' in r.work,
      'A new file is untracked until you add it.',
    ),
    step(
      'Stage the log',
      'git add log.txt',
      (r) => 'log.txt' in r.index,
      'The first snapshot will contain the log.',
    ),
    step(
      'Save the first commit',
      'git commit -m "Start log"',
      (r) => 'log.txt' in tree(r),
      'That first dot is the root commit. It has no earlier snapshot to point to.',
    ),
  ),
  lesson(
    'Pack light',
    'Keep snacks.txt on your machine. Only the new route belongs in the commit.',
    () => basics(edit, 'echo "Mango" > snacks.txt', 'git add .'),
    step(
      'Unstage snacks.txt',
      'git restore --staged snacks.txt',
      (r) =>
        !('snacks.txt' in r.index) &&
        'snacks.txt' in r.work &&
        r.index['map.txt'] === route,
      'Unstaging leaves the working file intact.',
    ),
    record,
  ),
  lesson(
    'Two versions, one file',
    'You staged the peak route, then edited the same file again. Which version will Git save?',
    () => basics(edit, add, 'echo "Camp → River" > map.txt'),
    step(
      'Inspect unstaged edits',
      'git diff',
      (r, l) => did('git diff')(r, l) && !l.includes('--'),
      'The file says River. The staged copy still says Peak.',
    ),
    step(
      'Inspect the staged copy',
      'git diff --staged',
      (r, l) => did('git diff')(r, l) && /--(staged|cached)/.test(l),
      'The staged diff compares the staging area with the last commit.',
    ),
    step(
      'Commit the version you selected',
      save,
      (r) =>
        tree(r)['map.txt'] === route && r.work['map.txt'] === 'Camp → River',
      'The River edit is still in your file. The commit kept Peak.',
    ),
  ),
  lesson(
    'Leave no trace',
    'Ignore all new .log files. Keep the local log, and commit only the ignore rule.',
    () => basics('echo "gps" > hike.log'),
    step(
      'Write a wildcard rule',
      'echo "*.log" > .gitignore',
      (r) => ignored(r, 'hike.log') && r.work['.gitignore'] === '*.log',
      'Ignore rules filter untracked files. They do not remove tracked files.',
    ),
    step(
      'Stage the rule',
      'git add .',
      (r) => r.index['.gitignore'] === '*.log' && !r.index['hike.log'],
      'The log stayed out of Staged.',
    ),
    step(
      'Commit the rule',
      'git commit -m "Ignore logs"',
      (r) =>
        tree(r)['.gitignore'] === '*.log' &&
        !tree(r)['hike.log'] &&
        'hike.log' in r.work,
      'Share the ignore file so the whole team uses the rule.',
    ),
  ),
  lesson(
    'Fork in the trail',
    'Try an experimental route without moving main.',
    seed,
    step(
      'Create a branch named ridge',
      'git branch ridge',
      (r) => r.branches.ridge === tip,
      'A branch is a movable name pointing to a commit.',
    ),
    step(
      'Switch to ridge',
      'git switch ridge',
      (r) => at(r, 'ridge'),
      'HEAD names the active branch. You can combine both steps with git switch -c ridge.',
    ),
  ),
  lesson(
    'Parallel tracks',
    'On ridge, change the route and save it. Return to main to see the original.',
    () => prepare('git switch -c ridge'),
    step(
      'Edit the map on ridge',
      edit,
      (r) => at(r, 'ridge') && r.work['map.txt'] === route,
      'Only the working copy has changed.',
    ),
    stage,
    record,
    back,
  ),
  lesson(
    'Read the history',
    'Find the shared path before scout and main split. A tilde follows first parents.',
    seed,
    step(
      'List commits on all branches',
      'git log --oneline --all',
      (r, l) => did('git log')(r, l) && l.includes('--all'),
      'A normal log starts at HEAD. --all includes other branch tips.',
    ),
    step(
      'Inspect the parent of HEAD',
      'git show HEAD~1',
      (r, l) =>
        did('git show')(r, l) &&
        (/HEAD[~^]1?$/.test(l) || l.endsWith(camp.commits[tip].parents[0])),
      'The parent is the snapshot where the scout trail began.',
    ),
  ),
  lesson(
    'Detached lookout',
    'Look at an old snapshot, then start a new line of work there.',
    seed,
    det,
    step(
      'Anchor the snapshot on lookout',
      'git switch -c lookout',
      (r) => at(r, 'lookout') && head(r) === camp.commits[tip].parents[0],
      'New commits can now advance lookout without changing main.',
    ),
  ),
  lesson(
    'Mark a release',
    'Tag this exact gear list before the next expedition. Move main forward and check the tag.',
    seed,
    step(
      'Tag today’s snapshot v1',
      'git tag v1',
      (r) => r.tags.v1 === tip,
      'A lightweight tag is a fixed name for this commit.',
    ),
    step(
      'Add rope to gear.txt',
      'echo "Rope" >> gear.txt',
      (r) => r.work['gear.txt']?.includes('Rope'),
      'Double angle brackets append to a file.',
    ),
    step(
      'Commit tracked edits',
      'git commit -am "Pack rope"',
      (r) => tree(r)['gear.txt']?.includes('Rope') && r.tags.v1 === tip,
      'The tag stayed on the earlier commit. -a stages tracked files only.',
    ),
  ),
  lesson(
    'Fast-forward',
    'The ridge branch is ahead of main. Bring main up to its tip without creating another commit.',
    () => prepare('git switch -c ridge', edit, add, save, 'git switch main'),
    step(
      'Merge ridge with --ff-only',
      'git merge --ff-only ridge',
      (r) =>
        at(r, 'main') &&
        head(r) === r.branches.ridge &&
        tree(r)['map.txt'] === route,
      'The old tip was an ancestor. Git only had to move main.',
    ),
    step(
      'Delete the merged branch',
      'git branch -d ridge',
      (r) => !r.branches.ridge,
      'Removing the name leaves every commit reachable from main.',
    ),
  ),
  lesson(
    'Join the trails',
    'Main added gear. Scout added a lookout. Bring both histories together.',
    seed,
    mergeScout,
    step(
      'Inspect the two-parent commit',
      'git show HEAD',
      (r, l) =>
        did('git show')(r, l) && r.commits[head(r)].parents.length === 2,
      'Match the two IDs on the Merge line to the dots in the graph. The first was the end of main. The second is the end of scout.',
    ),
  ),
  lesson(
    'Resolve a conflict',
    'Both teams edited the same line. Combine their routes as East + West.',
    conflict,
    step(
      'Try merging scout',
      'git merge scout',
      (r) => r.conflicts.includes('map.txt'),
      'Git paused. The markers separate your text from the incoming text.',
    ),
    step(
      'Write East + West in map.txt',
      'echo "East + West" > map.txt',
      (r) => r.work['map.txt'] === 'East + West',
      'The file is edited. Stage it to mark the conflict resolved.',
    ),
    step(
      'Mark the map resolved',
      add,
      (r) => !r.conflicts.length && r.index['map.txt'] === 'East + West',
      'Staged now holds the agreed version.',
    ),
    step(
      'Finish the merge',
      'git commit -m "Join both paths"',
      (r) =>
        !r.merge &&
        tree(r)['map.txt'] === 'East + West' &&
        r.commits[head(r)].parents.length === 2,
      'Both parents and the resolution are saved.',
    ),
  ),
  lesson(
    'Back out safely',
    'Your teammate needs to confirm the route. Cancel a conflicted merge and check the map.',
    () => execute(conflict(), 'git merge scout').r,
    step(
      'Abort the merge',
      'git merge --abort',
      (r) => !r.merge && r.work['map.txt'] === 'West',
      'The clean pre-merge snapshot is restored.',
    ),
    step(
      'Read the restored map',
      'cat map.txt',
      (r, l) => l === 'cat map.txt',
      'Main still holds the west route.',
    ),
  ),
  lesson(
    'Rebase the scout',
    'Replay the private scout work on top of main. Keep the shared branch unchanged.',
    () => prepare('git switch scout'),
    step(
      'Rebase scout onto main',
      'git rebase main',
      (r) =>
        at(r, 'scout') &&
        has(r, tip) &&
        !has(r, fork) &&
        tree(r)['view.txt'] === 'North ridge',
      'The patch has a new parent and ID. Avoid rewriting history other people use.',
    ),
    back,
    step(
      'Fast-forward main',
      'git merge scout',
      (r) => at(r, 'main') && head(r) === r.branches.scout,
      'The replayed history is linear.',
    ),
  ),
  lesson(
    'A safe pause',
    'Pause the map edit to visit scout. Bring it back on main.',
    changed,
    step(
      'Stash the map',
      'git stash',
      (r) => r.stash.length && clean(r),
      'The tracked edit is saved outside your branch.',
    ),
    step(
      'Visit scout',
      'git switch scout',
      (r) => at(r, 'scout'),
      'The workspace follows scout.',
    ),
    back,
    pop,
  ),
  lesson(
    'Discard a wrong turn',
    'A bad edit replaced the map. Inspect it first, then restore the staged version.',
    changed,
    step(
      'Compare the map',
      'git diff',
      did('git diff'),
      'A minus marks the older text and a plus marks the current text.',
    ),
    step(
      'Restore the working copy',
      'git restore map.txt',
      (r) => r.work['map.txt'] === old && clean(r),
      'Real Git cannot recover discarded unstaged edits. Undo here is a game feature.',
    ),
  ),
  lesson(
    'Fix the last message',
    'The last private commit says “oops”. Give it a useful message without changing the map.',
    () => prepare(edit, add, 'git commit -m "oops"'),
    step(
      'Amend the last message',
      'git commit --amend -m "Extend trail to peak"',
      (r) =>
        r.commits[head(r)]?.msg.toLowerCase().includes('peak') &&
        r.commits[head(r)].parents[0] === tip &&
        tree(r)['map.txt'] === route,
      'Amend replaced the commit. The old ID remains in the reflog.',
    ),
  ),
  lesson(
    'Three kinds of reset',
    'Move back one commit, then unstage the change and finally discard your edits. Watch the three areas.',
    update,
    step(
      'Move only the branch pointer',
      'git reset --soft HEAD~1',
      (r) =>
        head(r) === tip &&
        r.index['map.txt'] === route &&
        r.work['map.txt'] === route,
      'Soft reset keeps the staged copy and your files intact.',
    ),
    step(
      'Reset the staged copy too',
      'git reset --mixed HEAD',
      (r) =>
        head(r) === tip &&
        r.index['map.txt'] === old &&
        r.work['map.txt'] === route,
      'Mixed is the default. Your working edit survived.',
    ),
    step(
      'Discard the tracked edit',
      'git reset --hard HEAD',
      (r) => head(r) === tip && clean(r),
      'Hard reset replaces tracked files. Check status first in a real repository.',
    ),
  ),
  lesson(
    'Undo in public',
    'The peak route is already shared. Reverse its changes with a new commit.',
    update,
    step(
      'Revert the tip',
      'git revert HEAD',
      (r) =>
        tree(r)['map.txt'] === old &&
        r.commits[r.commits[head(r)]?.parents[0]]?.parents[0] === tip,
      'Revert adds an inverse patch. The original change is still visible.',
    ),
  ),
  lesson(
    'Clone the camp',
    'The team has a shared repository called camp. Make your own working copy.',
    () => {
      const r = empty(),
        t = team()
      r.origin = t.origin
      r.commits = t.commits
      r.serial = t.serial
      return r
    },
    step(
      'Clone camp',
      'git clone camp',
      (r) => r.initialized && head(r) === r.origin.main,
      'Clone sets up a local main and a tracking reference called origin/main.',
    ),
    step(
      'Inspect the remote',
      'git remote -v',
      did('git remote'),
      'The practice name camp stands in for a remote URL.',
    ),
  ),
  lesson(
    'Fetch, then inspect',
    'A teammate added a weather report. Update your view of camp, then integrate it.',
    team,
    step(
      'Fetch without changing main',
      'git fetch origin',
      (r) => r.tracking.main === r.origin.main && head(r) === tip,
      'Only origin/main moved. The working tree stayed put.',
    ),
    step(
      'Read the incoming change',
      'git show origin/main',
      (r, l) => did('git show')(r, l) && l.includes('origin/main'),
      'The weather report is visible before you merge it.',
    ),
    step(
      'Merge origin/main',
      'git merge origin/main',
      (r) => head(r) === r.origin.main,
      'Local main now matches the shared tip.',
    ),
  ),
  lesson(
    'Publish a branch',
    'Share the scout lookout and set its upstream so future pushes know where to go.',
    () => {
      let r = prepare('git switch scout')
      r.origin = { main: tip }
      r.tracking = { ...r.origin }
      return r
    },
    step(
      'Push scout with an upstream',
      'git push -u origin scout',
      (r) => r.origin.scout === fork && r.upstream.scout,
      'A remote branch and a local tracking reference now point at scout.',
    ),
  ),
  lesson(
    'A rejected push',
    'Your map and a teammate’s weather report diverged. Integrate both before publishing.',
    () => {
      let r = update()
      const t = team()
      const id = 'fb381e2'
      r.commits[id] = { ...t.commits[t.origin.main], id }
      r.origin = { main: id }
      r.upstream.main = true
      r.tracking = { main: tip }
      return r
    },
    step(
      'Pull the team changes',
      'git pull origin main',
      (r) =>
        has(r, r.origin.main) &&
        tree(r)['map.txt'] === route &&
        tree(r)['sky.txt'] === 'Sunny',
      'Pull fetched the remote history and merged it in this practice repository.',
    ),
    pushed,
  ),
  lesson(
    'Open a new camp',
    'Connect a local project to the empty practice remote, then publish main.',
    update,
    step(
      'Add camp as origin',
      'git remote add origin camp',
      (r) => !!r.origin,
      'Origin is a local nickname. Adding it did not upload any commits.',
    ),
    pushed,
  ),
  lesson(
    'Pick one change',
    'Bring the lookout patch to main without merging the scout branch.',
    seed,
    step(
      'Cherry-pick scout',
      'git cherry-pick scout',
      (r) =>
        at(r, 'main') &&
        tree(r)['view.txt'] === 'North ridge' &&
        !has(r, fork) &&
        has(r, tip),
      'The patch is copied into a new commit with one parent.',
    ),
  ),
  lesson(
    'Find the lost commit',
    'A hard reset moved main back. Find the lost route in the reflog and keep it on rescue.',
    () => prepare(edit, add, save, 'git reset --hard HEAD~1'),
    step(
      'Read the local reflog',
      'git reflog',
      did('git reflog'),
      'Look for the commit just before the reset. Reflog entries are local and can expire.',
    ),
    step(
      'Branch from the lost ID',
      'git branch rescue ' + head(update()),
      (r) => r.branches.rescue === head(update()),
      'The lost snapshot is reachable again.',
    ),
    step(
      'Recover the route on main',
      'git merge rescue',
      (r) => at(r, 'main') && tree(r)['map.txt'] === route,
      'The branch now protects the restored route.',
    ),
  ),
  lesson(
    'Stop tracking a file',
    'Keep gear.txt locally, but stop tracking it in future snapshots.',
    seed,
    step(
      'Stop tracking gear.txt',
      'git rm --cached gear.txt',
      (r) => !('gear.txt' in r.index) && 'gear.txt' in r.work,
      'The staged deletion leaves your local copy alone.',
    ),
    step(
      'Ignore the local file',
      'echo "gear.txt" > .gitignore',
      (r) => ignored(r, 'gear.txt'),
      'Previous commits still contain the old file.',
    ),
    step(
      'Stage the ignore rule',
      'git add .gitignore',
      (r) => r.index['.gitignore'] === 'gear.txt',
      'The deletion and the new rule are staged.',
    ),
    step(
      'Commit the change',
      'git commit -m "Keep gear local"',
      (r) =>
        !('gear.txt' in tree(r)) && r.work['gear.txt'] === 'Boots' && clean(r),
      'Ignoring a file does not erase it from history.',
    ),
  ),
  lesson(
    'Rename the map',
    'Move map.txt to route.txt and inspect the staged result.',
    seed,
    step(
      'Rename the tracked map',
      'git mv map.txt route.txt',
      (r) => r.index['route.txt'] === old && !('map.txt' in r.index),
      'A move stages removal of the old path and addition of the new path.',
    ),
    step(
      'Review the staged changes',
      'git diff --cached',
      (r, l) => did('git diff')(r, l) && /--(staged|cached)/.test(l),
      'Git can infer renames from similar file contents.',
    ),
    step(
      'Commit the new name',
      'git commit -m "Rename map"',
      (r) => tree(r)['route.txt'] === old && clean(r),
      'The old name still exists in earlier snapshots.',
    ),
  ),
  lesson(
    'Summit expedition',
    'Deliver the peak route on a new branch. Merge it into main, tag the release and publish main.',
    () => {
      const r = changed()
      r.origin = { main: tip }
      r.tracking = { main: tip }
      return r
    },
    step(
      'Create and switch to summit',
      'git switch -c summit',
      (r) => at(r, 'summit'),
      'The uncommitted edit followed you to the new branch.',
    ),
    stage,
    record,
    back,
    step(
      'Merge summit with a merge commit',
      'git merge --no-ff summit',
      (r) =>
        at(r, 'main') && r.commits[head(r)].parents[1] === r.branches.summit,
      'A merge commit records where the feature joined main.',
    ),
    step(
      'Tag the release v2',
      'git tag v2',
      (r) => r.tags.v2 === head(r),
      'Tags are separate references. Pushing main alone will not publish a tag.',
    ),
    pushed,
  ),
  lesson(
    'Follow one file',
    'Which commits actually changed the map? A path after -- filters the log.',
    seed,
    step(
      'Show only map history',
      'git log --oneline -- map.txt',
      (r, l) => did('git log')(r, l) && /-- +map[.]txt$/.test(l),
      'Pack gear is absent because the map did not change there.',
    ),
    step(
      'Inspect the lake edit',
      'git show HEAD~1',
      (r, l) => did('git show')(r, l) && l.endsWith('HEAD~1'),
      'The lake edit replaced Camp with Camp → Lake.',
    ),
  ),
  lesson(
    'Trace a line',
    'A second line in gear.txt lists a compass. Find which change added it.',
    () =>
      prepare('echo "Compass" >> gear.txt', 'git commit -am "Bring compass"'),
    step(
      'Trace each line to a commit',
      'git blame gear.txt',
      (r, l) => l === 'git blame gear.txt',
      'The first column identifies the commit that last changed that line.',
    ),
    step(
      'Inspect the earlier gear list',
      'git show HEAD~1',
      (r, l) => l === 'git show HEAD~1',
      'Boots were already there. Compass arrived in the most recent snapshot.',
    ),
  ),
  lesson(
    'Compare two routes',
    'Review what differs between scout and main before choosing a route.',
    seed,
    step(
      'List paths that differ',
      'git diff --name-only main scout',
      (r, l) =>
        did('git diff')(r, l) &&
        l.includes('--name-only') &&
        l.includes('main scout'),
      'This compares two tips. A file present only on main appears as a deletion going toward scout.',
    ),
    step(
      'Read the full comparison',
      'git diff main scout',
      (r, l) => l === 'git diff main scout',
      'The plus lines are on scout and the minus lines are on main. Neither tip moved.',
    ),
  ),
  lesson(
    'Recover a single file',
    'Bring the earlier map back into your working tree without moving HEAD.',
    update,
    step(
      'Restore only the old map',
      'git restore --source=HEAD~1 map.txt',
      (r) =>
        head(r) === head(update()) &&
        r.work['map.txt'] === old &&
        r.index['map.txt'] === route,
      'Restore selected one file from an older snapshot. The staged copy still holds the peak route.',
    ),
    step(
      'Inspect the proposed fix',
      'git diff',
      (r, l) => l === 'git diff',
      'The next step would be to stage the repair and make a new commit.',
    ),
  ),
  lesson(
    'Hunt the closure',
    'Route A was safe. Route E is closed. Find the first broken revision by halving the search range.',
    broken,
    step(
      'Start with bad HEAD and good HEAD~4',
      'git bisect start HEAD HEAD~4',
      (r) => r.bisect?.path.length === 5,
      'Git chose the middle revision. Test it without reading future commits.',
    ),
    step(
      'Check the path',
      'cat path.txt',
      (r, l) => l === 'cat path.txt' && r.work['path.txt'] === 'closed',
      'Closed means this revision is bad. The first break could still be earlier.',
    ),
    step(
      'Mark this midpoint bad',
      'git bisect bad',
      (r) => r.bisect?.hi === 2,
      'Only the earlier half needs testing.',
    ),
    step(
      'Check the next midpoint',
      'cat path.txt',
      (r, l) => l === 'cat path.txt' && r.work['path.txt'] === 'safe',
      'Safe means the closure happened later.',
    ),
    step(
      'Mark it good and identify the break',
      'git bisect good',
      (r) => r.bisect?.first === r.bisect?.path[2] && !!r.bisect,
      'Route C was the first bad revision. Inspect its ID with git show.',
    ),
    step(
      'Return to your original branch',
      'git bisect reset',
      (r) => !r.bisect && at(r, 'main') && head(r) === head(broken()),
      'You identified the first broken snapshot with two manual tests. In real projects, a repeatable test can run this search automatically.',
    ),
  ),
]
