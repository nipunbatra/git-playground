import test from 'node:test'
import assert from 'node:assert/strict'
import {
  execute,
  seed,
  head,
  tree,
  working,
  staged,
  empty,
  ancestors,
  write,
} from '../src/git.js'
import { prepare, missions } from '../src/trails.js'

test('an invalid path cannot corrupt the index, including a partial add', () => {
  const r = prepare('echo "Snow" > sky.txt')
  for (const line of [
    'git add sky.txt missing',
    'git switch __proto__',
    'git restore constructor',
    'git branch toString',
    'echo "x" > ../secret',
    'git commit -m "oops',
    'git reset --hard invalid',
    'git push https://example.com main',
  ]) {
    const before = JSON.stringify(r)
    const res = execute(r, line)
    assert.equal(res.ok, false, line)
    assert.equal(JSON.stringify(res.r), before)
  }
  assert.equal(write(r, '__proto__', 'bad').ok, false)
})
test('a second edit survives commit and reset moves only the requested areas', () => {
  const r = prepare(
    'echo "A" > map.txt',
    'git add .',
    'echo "B" > map.txt',
    'git commit -m "First edit"',
  )
  assert.equal(tree(r)['map.txt'], 'A')
  assert.equal(r.work['map.txt'], 'B')
  assert.deepEqual(working(r), ['map.txt'])
  const soft = execute(r, 'git reset --soft HEAD^').r
  assert.deepEqual(staged(soft), ['map.txt'])
  const mixed = execute(soft, 'git reset --mixed').r
  assert.deepEqual(staged(mixed), [])
  assert.equal(mixed.work['map.txt'], 'B')
  const hard = execute(mixed, 'git reset --hard').r
  assert.deepEqual(hard.work, tree(hard))
})
test('conflicts require resolution, abort restores the base and new commits keep both parents', () => {
  const r = missions[13].setup()
  assert.equal(execute(r, 'git add .').ok, false)
  assert.equal(execute(r, 'git commit -m unresolved').ok, false)
  const abort = execute(r, 'git merge --abort').r
  assert.deepEqual(abort.work, tree(r))
  const edited = write(r, 'map.txt', 'East + West').r
  const joined = execute(
    execute(edited, 'git add .').r,
    'git commit -m joined',
  ).r
  assert.deepEqual(joined.commits[head(joined)].parents, [
    head(r),
    r.branches.scout,
  ])
})
test('a push cannot silently overwrite remote work', () => {
  const r = missions[23].setup()
  assert.equal(execute(r, 'git push origin main').ok, false)
  const fetched = execute(r, 'git fetch').r
  assert.equal(head(fetched), head(r))
  assert.notEqual(fetched.tracking.main, head(r))
  const after = execute(fetched, 'git pull').r
  assert.ok(ancestors(after, head(after)).includes(r.origin.main))
  assert.equal(execute(after, 'git push').ok, true)
})
test('amend and rebase keep the old objects for local recovery', () => {
  const r = prepare('git switch scout', 'git rebase main')
  assert.notEqual(head(r), seed().branches.scout)
  const amended = execute(r, 'git commit --amend -m "new"').r
  assert.notEqual(head(amended), head(r))
  assert.equal(
    execute(amended, 'git branch rescue HEAD@{1}').r.branches.rescue,
    head(r),
  )
})
test('all mission solutions advance in order and survive a JSON round trip', () => {
  for (const m of missions) {
    let r = m.setup(),
      step = 0
    while (step < m.steps.length) {
      const { cmd } = m.steps[step]
      const res = execute(r, cmd)
      assert.ok(res.ok, m.title + ' ' + cmd)
      r = JSON.parse(JSON.stringify(res.r))
      let next = step
      while (m.steps[next]?.test(r, cmd)) next++
      assert.equal(next, step + 1, m.title + ' ' + cmd)
      step = next
    }
  }
})
