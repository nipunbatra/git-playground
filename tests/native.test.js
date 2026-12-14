// Compare file snapshots with native Git, only inside a new disposable directory.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  readFileSync,
  readdirSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { empty, execute, write, head, tree } from '../src/git.js'

test('native Git and the teaching model agree after each step in an edit, branch, merge and reset sequence', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'trails-git-'))
  const env = {
    PATH: process.env.PATH,
    HOME: cwd,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_EDITOR: 'true',
    GIT_AUTHOR_NAME: 'Student',
    GIT_AUTHOR_EMAIL: 'example@example.org',
    GIT_COMMITTER_NAME: 'Student',
    GIT_COMMITTER_EMAIL: 'example@example.org',
  }
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trimEnd()
  try {
    git('init', '-b', 'main')
    let r = execute(empty(), 'git init').r
    function step(cmd, value) {
      if (value !== undefined) {
        writeFileSync(join(cwd, cmd), value + '\n')
        r = write(r, cmd, value).r
      } else {
        git(...cmd.split(' '))
        const result = execute(r, 'git ' + cmd)
        assert.ok(result.ok, result.out)
        r = result.r
      }
      const filenames = (lines) => lines.split('\n').filter(Boolean)
      const read = (paths, fn) =>
        Object.fromEntries(paths.map((k) => [k, fn(k)]))
      assert.deepEqual(
        r.work,
        read(
          readdirSync(cwd).filter((k) => k !== '.git'),
          (k) => readFileSync(join(cwd, k), 'utf8').trimEnd(),
        ),
        cmd,
      )
      assert.deepEqual(
        r.index,
        read(filenames(git('ls-files')), (k) => git('show', ':' + k)),
        cmd,
      )
      if (head(r)) {
        assert.deepEqual(
          tree(r),
          read(filenames(git('ls-tree', '--name-only', 'HEAD')), (k) =>
            git('show', 'HEAD:' + k),
          ),
          cmd,
        )
        assert.equal(
          r.commits[head(r)].parents.length,
          filenames(git('show', '-s', '--format=%P'))
            .join('')
            .split(' ')
            .filter(Boolean).length,
          cmd,
        )
      }
    }
    const code = (price) =>
      'tickets = 3\nprice = ' + price + '\nprint(tickets * price)'
    step('tickets.py', code(50))
    step('add tickets.py')
    step('commit -m tickets')
    step('tickets.py', code(60))
    step('add tickets.py')
    step('tickets.py', code(70))
    step('commit -m raise')
    step('restore tickets.py')
    step('map.txt', 'Camp')
    step('add .')
    step('commit -m start')
    step('map.txt', 'Peak')
    step('add map.txt')
    step('map.txt', 'River')
    step('commit -m addPeak')
    step('restore map.txt')
    step('switch -c scout')
    step('lookout.txt', 'North')
    step('add .')
    step('commit -m view')
    step('switch main')
    step('map.txt', 'Lake')
    step('commit -am lake')
    step('merge scout')
    step('reset --soft HEAD~1')
    step('reset --mixed HEAD')
    step('reset --hard HEAD')
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})
