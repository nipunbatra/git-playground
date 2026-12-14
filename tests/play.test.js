import test from 'node:test'
import assert from 'node:assert/strict'
import { missions } from '../src/trails.js'
import { execute } from '../src/git.js'
for (const [i, m] of missions.entries())
  test(i + 1 + ' ' + m.title, () => {
    let r = m.setup()
    for (const s of m.steps) {
      const p = execute(r, s.cmd)
      assert.ok(p.ok, s.cmd + ' ' + p.out)
      r = p.r
      assert.ok(s.test(r, s.cmd), s.text)
    }
  })
