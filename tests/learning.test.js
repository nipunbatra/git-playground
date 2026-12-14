import { test } from 'node:test'
import assert from 'node:assert/strict'
import { intro, source, total, file } from '../src/firstSteps.js'
import { lessons, attempt, journey } from '../src/path.js'
import { tree, head } from '../src/git.js'

function solutions(l) {
  return l.steps.map((s) => s.cmd ?? s.answer ?? '')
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
  const before = journey(l, [''])
  assert.equal(before.output, '53')
  assert.equal(total(tree(before.r)[file]), 150)
  assert.equal(before.r.work[file], source(50, '+'))
  const after = journey(l, solutions(l))
  assert.equal(after.output, '150')
  assert.equal(head(before.r), head(after.r))
})
test('a wrong command leaves the learner at the same step, with the same files', () => {
  const l = intro[3]
  const r = journey(l, ['', 'git status']).r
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
  assert.equal(
    attempt(l.steps[3], selected, 'git commit -m price rose').ok,
    false,
  )
  const next = attempt(
    l.steps[3],
    selected,
    'git commit -m “New ticket price”',
  ).r
  assert.equal(next.commits[head(next)].msg, 'New ticket price')
  assert.equal(total(tree(next)[file]), 180)
  assert.equal(
    total(tree(next, next.commits[head(next)].parents[0])[file]),
    150,
  )
})
test('sharing has a distinct connection step before a simulated push', () => {
  const l = intro[4]
  assert.equal(l.setup().origin, null)
  assert.deepEqual(journey(l, [1, '']).r.origin, {})
  const r = journey(l, solutions(l)).r
  assert.equal(r.origin.main, head(r))
})
