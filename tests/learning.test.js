import { test } from 'node:test'
import assert from 'node:assert/strict'
import { intro, source, total, file } from '../src/firstSteps.js'
import { lessons, attempt, journey, inspect, stepsFor } from '../src/path.js'
import { tree, head } from '../src/git.js'

function solutions(l) {
  return l.steps.map((s) => s.expected ?? s.cmd ?? s.answer ?? '')
}
test('the five starter lessons and the 35 missions can be completed and resumed after any action', () => {
  assert.equal(new Set(lessons.map((l) => l.id)).size, 40)
  for (const l of lessons) {
    const answers = solutions(l)
    for (let n = 0; n < answers.length; n++) {
      const session = journey(
        l,
        JSON.parse(JSON.stringify(answers.slice(0, n))),
      )
      const step = l.steps[n]
      assert.ok(step.body && step.why, l.id + ' has an explanation')
      if (!step.choices) {
        const attemptResult = attempt(step, session.r, answers[n])
        assert.ok(attemptResult.ok, l.title + ' ' + n)
        assert.deepEqual(journey(l, answers.slice(0, n + 1)).r, attemptResult.r)
      }
    }
  }
})
test('a changed working file can be recovered from the selected version', () => {
  const l = intro[2]
  const before = journey(l, [source(50, '+')])
  assert.equal(before.output, '53')
  assert.equal(total(tree(before.r)[file]), 150)
  assert.equal(before.r.work[file], source(50, '+'))
  const after = journey(l, solutions(l))
  assert.equal(after.output, '150')
  assert.equal(head(before.r), head(after.r))
})
test('a wrong command leaves the learner at the same step, with the same files', () => {
  const l = intro[3]
  const r = journey(l, [source(60), 'git status']).r
  const unchanged = JSON.stringify(r)
  for (const wrong of [
    'git add',
    'git init',
    'git restore tickets.py',
    'git add ticket.py',
  ]) {
    assert.equal(attempt(l.steps[2], r, wrong).ok, false, wrong)
    assert.equal(JSON.stringify(r), unchanged)
  }
  const selected = attempt(l.steps[2], r, '$ git add tickets.py').r
  const experimental = attempt(l.steps[3], selected, source(70)).r
  assert.equal(total(experimental.work[file]), 210)
  assert.equal(total(experimental.index[file]), 180)
  assert.equal(total(tree(experimental)[file]), 150)
  assert.equal(
    attempt(l.steps[5], experimental, 'git commit -m price rose').ok,
    false,
  )
  const next = attempt(
    l.steps[5],
    experimental,
    'git commit -m “New ticket price”',
  ).r
  assert.equal(next.commits[head(next)].msg, 'New ticket price')
  assert.equal(total(tree(next)[file]), 180)
  assert.equal(total(next.work[file]), 210)
  assert.equal(
    attempt(l.steps[5], experimental, 'git commit -am "oops"').ok,
    false,
  )
  assert.equal(
    total(tree(next, next.commits[head(next)].parents[0])[file]),
    150,
  )
})
test('sharing has a distinct connection step before a simulated push', () => {
  const l = intro[4]
  assert.equal(l.setup().origin, null)
  assert.deepEqual(journey(l, [1, 'git remote add origin camp']).r.origin, {})
  const r = journey(l, solutions(l)).r
  assert.equal(r.origin.main, head(r))
})

test('editing requires input and keeps rejected text out of the saved project', () => {
  for (const lesson of lessons) {
    const answers = solutions(lesson)
    for (const [i, step] of lesson.steps.entries()) {
      if (!step.editor) continue
      const { r } = journey(lesson, answers.slice(0, i)),
        before = structuredClone(r)
      for (const invalid of ['', r.work[step.editor] || '', 'print(999)']) {
        assert.equal(attempt(step, r, invalid).ok, false, step.title)
        assert.deepEqual(r, before)
      }
      assert.equal(
        attempt(step, r, step.expected).r.work[step.editor],
        step.expected,
      )
    }
  }
})

test('look around without changing the task, including while a price is staged', () => {
  const l = intro[3],
    { r } = journey(l, solutions(l).slice(0, 4))
  const before = structuredClone(r)
  assert.match(inspect(r, 'help'), /git status/)
  assert.match(inspect(r, 'git status'), /Staged modified.*\nUnstaged modified/)
  assert.match(inspect(r, 'git diff'), /price = 70/)
  assert.match(inspect(r, 'git diff --staged'), /price = 60/)
  assert.match(inspect(r, 'git log --oneline'), /Calculate ticket total/)
  assert.equal(inspect(r, 'git restore tickets.py'), null)
  assert.equal(inspect(r, 'git branch new'), null)
  assert.deepEqual(r, before)
  assert.equal(attempt(l.steps[1], r, 'git status -s').ok, true)
})

test('the branch prediction applies to the repository the learner can see', () => {
  const lesson = lessons.find((l) => l.mission === 6)
  const r = lesson.setup()
  assert.equal(inspect(r, 'git branch'), '* main')
  for (const cmd of [
    'git switch -c ridge',
    'git checkout -b ridge',
    '$ git switch -c ridge',
  ]) {
    const path = stepsFor(lesson, [cmd])
    assert.equal(path.length, 2)
    assert.equal(path[1].choices[path[1].answer], 'ridge')
    assert.equal(journey(lesson, [cmd, path[1].answer]).r.branch, 'ridge')
    assert.throws(() => journey(lesson, [cmd, 0]))
  }
  const created = journey(lesson, ['git branch ridge']).r
  assert.equal(created.branch, 'main')
  assert.equal(created.branches.ridge, head(r))
  const switched = journey(lesson, solutions(lesson)).r
  assert.equal(switched.branch, 'ridge')
  assert.equal(head(switched), head(r))
})

test('beginner typos get the correct first command and IDs follow the work', () => {
  const l = intro[1],
    r = l.setup()
  for (const typo of ['gti init', 'git int', 'init'])
    assert.match(attempt(l.steps[1], r, typo).error, /git init/)
  const answers = solutions(l).slice(0, 5)
  const saved = journey(l, answers).r
  assert.equal(head(saved), head(journey(l, answers).r))
  answers[4] = 'git commit -m "My own message"'
  assert.notEqual(head(saved), head(journey(l, answers).r))
  assert.notEqual(head(saved), head(lessons[5].setup()))
  const broken = journey(intro[2], [source(50, '+')]).r
  assert.doesNotMatch(inspect(broken, 'git diff'), /price = 50/)
})

test('show lists the two actual parents of the new merge', () => {
  const l = lessons.find((l) => l.mission === 12)
  const { r, output } = journey(l, solutions(l))
  const parents = r.commits[head(r)].parents
  assert.equal(parents.length, 2)
  assert.ok(output.includes('Merge: ' + parents.join(' ')))
})

test('beginner command equivalents work without changing what a lesson teaches', () => {
  const l = intro[1],
    r = journey(l, ['', 'git init', 'git status']).r
  assert.deepEqual(
    attempt(l.steps[3], r, 'git stage tickets.py').r,
    attempt(l.steps[3], r, 'git add tickets.py').r,
  )
  const broken = journey(intro[2], [source(50, '+')]).r
  assert.equal(
    attempt(intro[2].steps[2], broken, 'git checkout tickets.py').r.work[file],
    source(),
  )
  const practice = intro[3]
  const logged = attempt(
    practice.steps.at(-1),
    journey(practice, solutions(practice).slice(0, -1)).r,
    'git log',
  )
  assert.ok(logged.ok)
  assert.match(logged.output, /Raise ticket price/)
})
test('a first push needs a destination until an upstream is set', () => {
  const l = intro[4],
    r = journey(l, solutions(l).slice(0, 2)).r
  for (const line of ['git push', 'git push origin']) {
    const result = attempt(l.steps[2], r, line)
    assert.equal(result.ok, false)
    assert.match(result.error, /git push origin main/)
  }
  assert.deepEqual(r.origin, {})
  const pushed = attempt(l.steps[2], r, 'git push -u origin main').r
  assert.equal(pushed.origin.main, head(r))
  assert.equal(pushed.upstream.main, true)
})
test('a second add explains what it would overwrite without changing the saved answer', () => {
  for (const [lesson, idx, now, was] of [
    [intro[3], 5, '₹70', '₹60'],
    [lessons[8], 4, 'River', 'Peak'],
  ]) {
    const { r } = journey(lesson, solutions(lesson).slice(0, idx))
    const s = structuredClone(r)
    const result = attempt(lesson.steps[idx], r, 'git add .')
    assert.equal(result.ok, false)
    assert.ok(
      result.error.includes(now) && result.error.includes(was),
      result.error,
    )
    assert.deepEqual(r, s)
  }
})
