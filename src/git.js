// A deterministic teaching model. Files hold text, and the index is a full tree.
export const empty = () => ({
  initialized: false,
  branch: 'main',
  detached: null,
  branches: { main: null },
  tags: {},
  commits: {},
  index: {},
  work: {},
  log: [],
  stash: [],
  merge: null,
  conflicts: [],
  origin: null,
  tracking: {},
  upstream: {},
  serial: 0,
  bisect: null,
})
export const head = (r) => (r.branch ? r.branches[r.branch] : r.detached)
export const tree = (r, id = head(r)) => r.commits[id]?.tree ?? {}
export const changes = (a, b) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .sort()
    .filter((k) => a[k] !== b[k])
export const staged = (r) => changes(tree(r), r.index)
export const dirty = (r) => changes(r.index, r.work)
export const clean = (r) => !staged(r).length && !working(r).length && !r.merge
const fail = (message) => {
  throw Error(message)
}
const check = (ok, message) => {
  if (!ok) fail(message)
}
const name = (s) => {
  check(
    s &&
      /^[\w.][\w./-]*$/.test(s) &&
      !s.includes('..') &&
      !s.endsWith('/') &&
      !s
        .split('/')
        .some((k) => !k || k === '.' || k === '.git' || k in Object.prototype),
    'Use a simple file or branch name, such as map.txt or trail/new.',
  )
  return s
}
const refName = (s) => {
  check(
    name(s) !== 'HEAD' && !s.startsWith('origin/'),
    'That name is reserved.',
  )
  return s
}
function put(o, k, v) {
  if (v === undefined) delete o[k]
  else o[k] = v
}
export function ancestors(r, id) {
  const seen = new Set(),
    queue = [id]
  while (queue.length) {
    const k = queue.shift()
    if (k && !seen.has(k)) {
      seen.add(k)
      queue.push(...r.commits[k].parents)
    }
  }
  return [...seen]
}
export function resolve(r, ref = 'HEAD') {
  const reflog = ref.match(/^HEAD@\{(\d+)\}$/)
  if (reflog) {
    const entry = r.log[Number(reflog[1])]
    check(entry, 'Unknown reflog entry.')
    return entry.id
  }
  const [, base, suffix] = ref.match(/^([^~^]+)(.*)$/) || []
  check(base, 'Provide a branch, tag or commit ID.')
  const key =
    base === 'HEAD'
      ? head(r)
      : base.startsWith('origin/')
        ? r.tracking[base.slice(7)]
        : r.branches[name(base)] ||
          r.tags[base] ||
          Object.keys(r.commits).find((k) => k.startsWith(base))
  let id = key,
    rest = suffix
  while (rest) {
    const m = rest.match(/^([~^])(\d*)/)
    check(m, 'Invalid revision.')
    const n = m[2] ? Number(m[2]) : 1
    if (m[1] === '~') {
      for (let i = 0; i < n && id; i++) id = r.commits[id].parents[0]
    } else if (n) id = r.commits[id]?.parents[n - 1]
    rest = rest.slice(m[0].length)
  }
  check(id, 'Unknown revision: ' + ref)
  return id
}
function move(r, id, action) {
  if (r.branch) r.branches[r.branch] = id
  else r.detached = id
  if (id) r.log.unshift({ id, action })
}
function save(r, msg, files, parents) {
  check(r.serial < 240, 'Trail full. Reset to start another run.')
  // Keep existing exercise fixtures addressable by saved progress. For new
  // work, derive a repeatable teaching ID from the commit inputs, not a Git SHA.
  let hash = Math.imul(++r.serial, 0x2c1937b)
  if (!r.fixtureIds) {
    const snapshot = Object.keys(files)
      .sort()
      .map((k) => [k, files[k]])
    const content = JSON.stringify([msg, parents.filter(Boolean), snapshot])
    for (let i = 0; i < content.length; i++)
      hash = Math.imul(hash ^ content.charCodeAt(i), 16777619)
  }
  let id
  do {
    id = (hash++ >>> 0).toString(16).padStart(8, '0').slice(-7)
  } while (Object.hasOwn(r.commits, id))
  r.commits[id] = {
    id,
    msg,
    tree: { ...files },
    parents: parents.filter(Boolean),
  }
  return id
}
function load(r, id) {
  r.work = { ...tree(r, id) }
  r.index = { ...r.work }
}
function requireClean(r) {
  check(
    clean(r),
    'Save or stash your changes first. This playground only switches histories with a clean workspace.',
  )
}
function commit(r, msg, amend = false) {
  check(!r.conflicts.length, 'Resolve the conflict and use git add first.')
  check(
    msg?.trim(),
    'Supply a message with git commit -m "Describe the change".',
  )
  const old = head(r)
  check(!amend || (old && !r.merge), 'Nothing to amend here.')
  check(
    staged(r).length || r.merge || amend,
    'Nothing staged. Try git add <file>.',
  )
  const id = save(
    r,
    msg,
    r.index,
    amend ? r.commits[old].parents : [old, r.merge?.id],
  )
  move(r, id, (amend ? 'amend: ' : 'commit: ') + msg)
  r.merge = null
  return '[' + (r.branch || 'detached') + ' ' + id + '] ' + msg
}
function delta(base, ours, theirs, label) {
  const files = { ...ours },
    conflicts = []
  for (const k of changes(base, theirs)) {
    if (ours[k] === base[k]) put(files, k, theirs[k])
    else if (ours[k] !== theirs[k]) {
      conflicts.push(k)
      files[k] = [
        '<<<<<<< HEAD',
        ours[k] ?? '',
        '=======',
        theirs[k] ?? '',
        '>>>>>>> ' + label,
      ].join('\n')
    }
  }
  return { files, conflicts }
}
function merge(r, ref, noff = false, ffonly = false) {
  requireClean(r)
  const a = head(r),
    b = resolve(r, ref),
    left = ancestors(r, a),
    right = ancestors(r, b)
  if (left.includes(b)) return 'Already up to date.'
  if (!a || (!noff && right.includes(a))) {
    move(r, b, 'merge: fast-forward')
    load(r, b)
    return 'Fast-forward to ' + b + '. No merge commit needed.'
  }
  check(!ffonly, 'Histories diverged. A fast-forward is impossible.')
  const base = left.find((x) => right.includes(x))
  check(base, 'These histories have no common ancestor.')
  const { files, conflicts } = delta(tree(r, base), tree(r), tree(r, b), ref)
  r.merge = { id: b, ref }
  r.work = files
  r.index = { ...files }
  r.conflicts = conflicts
  for (const k of conflicts) put(r.index, k, tree(r)[k])
  if (conflicts.length)
    return (
      'CONFLICT in ' +
      conflicts.join(', ') +
      '. Edit the file, stage it and commit, or use git merge --abort.'
    )
  return commit(r, 'Merge ' + ref)
}
function patch(r, id, reverse = false) {
  const c = r.commits[id]
  check(c.parents.length < 2, 'Choose a non-merge commit.')
  const old = tree(r, c.parents[0] || null)
  const { files, conflicts } = delta(
    reverse ? c.tree : old,
    tree(r),
    reverse ? old : c.tree,
    id,
  )
  check(
    !conflicts.length,
    'This patch overlaps a change. Try the conflict mission to practice a three-way merge.',
  )
  r.index = files
  r.work = { ...files }
  return commit(r, reverse ? 'Revert "' + c.msg + '"' : c.msg)
}
function diff(a, b, files = changes(a, b)) {
  // Trim shared context so editing a single line doesn't paint the entire file.
  const lines = (value) => (value === undefined ? [] : value.split('\n'))
  return files
    .filter((k) => a[k] !== b[k])
    .map((k) => {
      const left = lines(a[k]),
        right = lines(b[k])
      let start = 0,
        end = 0,
        limit = Math.min(left.length, right.length)
      while (start < limit && left[start] === right[start]) start++
      while (start + end < limit && left.at(-1 - end) === right.at(-1 - end))
        end++
      return [
        '--- ' + k,
        '+++ ' + k,
        ...left.slice(start, left.length - end).map((x) => '-' + x),
        ...right.slice(start, right.length - end).map((x) => '+' + x),
      ].join('\n')
    })
    .join('\n')
}
export function ignored(r, k) {
  return (
    !Object.hasOwn(r.index, k) &&
    (r.work['.gitignore'] || '').split('\n').some((p) => {
      p = p.trim()
      if (!p || p.startsWith('#')) return false
      return p.endsWith('/')
        ? k.startsWith(p)
        : p.startsWith('*')
          ? k.endsWith(p.slice(1))
          : p === k
    })
  )
}
export const working = (r) => dirty(r).filter((k) => !ignored(r, k))
const code = (a, b, k) =>
  a[k] === b[k]
    ? ' '
    : a[k] === undefined
      ? 'A'
      : b[k] === undefined
        ? 'D'
        : 'M'
function status(r, short) {
  const rows = [...new Set([...staged(r), ...working(r)])].sort().map((k) => {
    const mark = r.conflicts.includes(k)
      ? 'UU'
      : !(k in r.index) && !(k in tree(r))
        ? '??'
        : code(tree(r), r.index, k) + code(r.index, r.work, k)
    if (short) return mark + ' ' + k
    if (mark === '??') return 'Untracked: ' + k
    if (mark === 'UU') return 'Both modified: ' + k
    return [...mark]
      .map((c, i) =>
        c === ' '
          ? ''
          : (i ? 'Unstaged' : 'Staged') +
            ' ' +
            { M: 'modified', A: 'added', D: 'deleted' }[c] +
            ': ' +
            k,
      )
      .filter(Boolean)
      .join('\n')
  })
  if (short) return rows.join('\n')
  return [
    r.branch ? 'On branch ' + r.branch : 'HEAD detached at ' + head(r),
    ...rows,
    r.merge ? 'Merge in progress.' : rows.length ? '' : 'Working tree clean.',
  ]
    .filter(Boolean)
    .join('\n')
}
function lex(line) {
  const t = line.match(/"[^"]*"|'[^']*'|>>?|[^\s"'>]+/g) || []
  check(
    t.join('').replace(/\s/g, '') === line.replace(/\s/g, ''),
    'Close the quotes around the message.',
  )
  return t.map((x) => (/^['"]/.test(x) ? x.slice(1, -1) : x))
}
export const supported = {
  blame: '<file>',
  bisect: 'start <bad> <good> | good | bad | reset',
  init: '',
  status: '[--short]',
  add: '<file> | .',
  commit: '[-a] [--amend] -m "message"',
  log: '[--oneline] [--all] [-- file]',
  show: '[ref]',
  diff: '[--staged | --name-only] [file]',
  restore: '[--staged] [--source=<ref>] <file>',
  rm: '[--cached] <file>',
  mv: '<from> <to>',
  branch: '[name] | -d <name>',
  switch: '[-c] <branch> | --detach <ref>',
  checkout: '[-b] <branch> | <ref> | <file>',
  merge: '[--no-ff] <branch> | --abort',
  rebase: '<branch>',
  stash: '[push | list | pop | apply | drop]',
  reset: '[--soft | --mixed | --hard] [ref]',
  revert: '<ref>',
  'cherry-pick': '<ref>',
  tag: '[name] [ref]',
  reflog: '',
  remote: '-v | add origin camp',
  fetch: '[origin]',
  pull: '[origin main]',
  push: '[-u] [origin branch]',
  clone: 'camp',
}
export const shell = [
  'echo',
  'cat',
  'ls',
  'touch',
  'rm',
  'pwd',
  'help',
  'clear',
]
const options = {
  status: '-s --short',
  add: '-A --all',
  commit: '-m -a -am -ma --amend --no-edit',
  log: '--oneline --all --graph --decorate',
  diff: '--staged --cached --name-only',
  restore: '--staged -S',
  rm: '--cached',
  branch: '-d -D -a -r -v',
  switch: '-c --detach',
  checkout: '-b --detach',
  merge: '--abort --ff-only --no-ff',
  stash: '-u',
  reset: '--soft --mixed --hard',
  revert: '--no-edit',
  remote: '-v',
  push: '-u --set-upstream',
  pull: '--ff-only',
}
function bisect(r, action, bad, good) {
  requireClean(r)
  if (action === 'start') {
    check(!r.bisect && bad && good, 'Use git bisect start <bad> <good>.')
    let id = resolve(r, bad),
      base = resolve(r, good),
      path = []
    while (id && id !== base) {
      const c = r.commits[id]
      check(c.parents.length <= 1, 'Use a linear first-parent history here.')
      path.unshift(id)
      id = c.parents[0]
    }
    check(
      id === base && path.length,
      'The good commit must come before the bad commit.',
    )
    path.unshift(id)
    r.bisect = {
      path,
      branch: r.branch,
      original: head(r),
      lo: 0,
      hi: path.length - 1,
    }
  }
  const b = r.bisect
  check(b, 'Start a search with git bisect start <bad> <good>.')
  if (action === 'reset') {
    r.branch = b.branch
    r.detached = b.branch ? null : b.original
    move(r, b.original, 'bisect: reset')
    load(r, b.original)
    r.bisect = null
    return 'Back at ' + (r.branch || b.original) + '.'
  }
  if (action !== 'start') {
    check(['good', 'bad'].includes(action), 'Use good, bad or reset.')
    check(!b.first, 'The first bad commit is known. Use git bisect reset.')
    b[action === 'good' ? 'lo' : 'hi'] = b.current
  }
  if (b.lo + 1 === b.hi) {
    b.first = b.path[b.hi]
    return 'First bad commit: ' + b.first + ' ' + r.commits[b.first].msg
  }
  b.current = Math.floor((b.lo + b.hi) / 2)
  const next = b.path[b.current]
  r.branch = null
  move(r, next, 'bisect: test ' + next)
  load(r, next)
  return (
    'Testing ' + next + '. Inspect the file and mark this revision good or bad.'
  )
}
function blame(r, k) {
  // Trace matching lines across revisions. The practice files are very small.
  const lines = (text) => (text === undefined ? [] : text.split('\n'))
  let last = [],
    ids = [],
    cur = head(r),
    chain = []
  while (cur) {
    chain.unshift(r.commits[cur])
    cur = r.commits[cur].parents[0]
  }
  for (const c of chain) {
    const now = lines(c.tree[k])
    let start = 0
    ids = now.map((line) => {
      const i = last.indexOf(line, start)
      if (i < 0) return c.id
      start = i + 1
      return ids[i]
    })
    last = now
  }
  check(ids.length, 'No such file in HEAD.')
  return last.map((line, i) => ids[i] + ' ' + (i + 1) + ') ' + line).join('\n')
}
function run(r, line) {
  check(line.length <= 2000, 'Use a shorter command.')
  let [cmd, ...args] = lex(line.trim())
  if (r.bisect && ['rm', 'echo', 'touch'].includes(cmd))
    fail('Run git bisect reset before editing files.')
  if (cmd === 'help')
    return 'Open Field guide for syntax. Try git status, git diff or git log --oneline.'
  if (cmd === 'ls') return Object.keys(r.work).sort().join('  ')
  if (cmd === 'pwd') return '~/trails'
  if (cmd === 'cat') {
    const k = name(args[0])
    check(k in r.work, 'File not found: ' + k)
    return r.work[k]
  }
  if (cmd === 'touch') {
    const k = name(args[0])
    r.work[k] ??= ''
    return ''
  }
  if (cmd === 'rm') {
    const k = name(args[0])
    check(k in r.work, 'File not found.')
    delete r.work[k]
    return ''
  }
  if (cmd === 'echo') {
    const i = args.findIndex((a) => a === '>' || a === '>>')
    if (i < 0) return args.join(' ')
    check(i === args.length - 2, 'Use echo "text" > filename')
    const k = name(args[i + 1])
    r.work[k] =
      (args[i] === '>>' && r.work[k] ? r.work[k] + '\n' : '') +
      args.slice(0, i).join(' ')
    return ''
  }
  check(
    cmd === 'git',
    'Try git status, or open the field guide for available commands.',
  )
  const verb = args.shift()
  const sub = verb === 'stage' ? 'add' : verb
  check(
    Object.hasOwn(supported, sub),
    'Unknown command. Type help to get started.',
  )
  let msg, source, pathArg
  const flags = [],
    pos = []
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--') {
      if (sub === 'log') {
        pathArg = name(args[++i])
      }
      continue
    }
    if (sub === 'restore' && a.startsWith('--source=')) {
      source = a.slice(9)
      check(source, 'Choose a revision.')
      continue
    }
    if (!a.startsWith('-')) {
      pos.push(a)
      continue
    }
    check(
      (options[sub] || '').split(' ').includes(a),
      'Unsupported option. Try git ' + sub + ' ' + supported[sub],
    )
    flags.push(a)
    if (sub === 'commit' && a.includes('m') && !a.startsWith('--'))
      msg = args[++i]
  }
  const has = (...a) => a.some((x) => flags.includes(x))
  const [x, y] = pos,
    h = head(r),
    f = tree(r)
  if (r.bisect && cmd === 'git' && sub === 'init')
    fail('Run git bisect reset first.')
  if (sub === 'init') {
    r.initialized = true
    return 'Initialized Git repository in ~/trails/.git'
  }
  if (sub === 'clone') {
    check(
      !r.initialized && x === 'camp' && r.origin,
      'Use git clone camp in the clone mission.',
    )
    r.initialized = true
    r.tracking = { ...r.origin }
    r.upstream.main = true
    move(r, r.origin.main, 'clone: camp')
    load(r, head(r))
    return 'Cloned camp. Local main tracks origin/main.'
  }
  check(r.initialized, 'No repository yet. Run git init.')
  if (r.bisect)
    check(
      ['log', 'status', 'bisect', 'blame', 'diff', 'show', 'reflog'].includes(
        sub,
      ),
      'Run git bisect reset before leaving this search.',
    )
  if (r.merge)
    check(
      ['status', 'add', 'commit', 'diff', 'log', 'merge', 'show'].includes(sub),
      'Finish the merge or run git merge --abort first.',
    )
  switch (sub) {
    case 'blame':
      return blame(r, name(x))
    case 'bisect':
      return bisect(r, x, y, pos[2])
    case 'status':
      return status(r, has('-s', '--short'))
    case 'add': {
      const paths =
        pos.includes('.') || has('-A', '--all')
          ? [...new Set([...working(r), ...r.conflicts])]
          : pos
      check(pos.length || flags.length, 'Choose a file, or use git add .')
      for (const k of paths) {
        name(k)
        check(
          k in r.work || k in r.index || r.conflicts.includes(k),
          'Path not found: ' + k,
        )
        check(!ignored(r, k), 'Ignored by .gitignore: ' + k)
        if (r.conflicts.includes(k))
          check(
            !/^(<<<<<<<|=======|>>>>>>>)/m.test(r.work[k]),
            'Remove conflict markers before staging.',
          )
        put(r.index, k, r.work[k])
        r.conflicts = r.conflicts.filter((z) => z !== k)
      }
      return ''
    }
    case 'commit':
      if (has('-a', '-am', '-ma'))
        for (const k of Object.keys(r.index)) put(r.index, k, r.work[k])
      return commit(
        r,
        msg ||
          (has('--no-edit') && has('--amend')
            ? r.commits[h]?.msg
            : r.merge
              ? 'Merge ' + r.merge.ref
              : null),
        has('--amend'),
      )
    case 'diff': {
      const cached = has('--staged', '--cached')
      if (has('--name-only')) {
        const keys = x
          ? changes(tree(r, resolve(r, x)), y ? tree(r, resolve(r, y)) : r.work)
          : cached
            ? staged(r)
            : dirty(r).filter((k) => k in r.index)
        return keys.join('\n')
      }
      if (x && !(x in r.work || x in r.index || x in f))
        return diff(tree(r, resolve(r, x)), y ? tree(r, resolve(r, y)) : r.work)
      return cached
        ? diff(f, r.index, x ? pos : undefined)
        : diff(r.index, r.work, x ? pos : dirty(r).filter((k) => k in r.index))
    }
    case 'log': {
      const ids = has('--all')
        ? new Set(
            [
              ...Object.values(r.branches),
              ...Object.values(r.tags),
              ...Object.values(r.tracking),
              h,
            ].flatMap((id) => ancestors(r, id)),
          )
        : new Set(ancestors(r, x ? resolve(r, x) : h))
      return (
        Object.values(r.commits)
          .reverse()
          .filter(
            (c) =>
              ids.has(c.id) &&
              (!pathArg ||
                tree(r, c.parents[0] || null)[pathArg] !== c.tree[pathArg]),
          )
          .map((c) => c.id + (c.id === h ? ' (HEAD)' : '') + ' ' + c.msg)
          .join('\n') || 'No commits yet.'
      )
    }
    case 'show': {
      const c = r.commits[resolve(r, x)]
      return [
        c.id + ' ' + c.msg,
        ...(c.parents.length > 1
          ? ['Merge: ' + c.parents.join(' '), 'Changes from first parent:']
          : []),
        diff(tree(r, c.parents[0] || null), c.tree),
      ].join('\n')
    }
    case 'restore': {
      check(x, 'Which file?')
      const toIndex = has('--staged', '-S')
      const src = source ? tree(r, resolve(r, source)) : toIndex ? f : r.index,
        dst = toIndex ? r.index : r.work
      for (const k of x === '.'
        ? dst === r.work
          ? dirty(r).filter((k) => k in src)
          : staged(r)
        : pos) {
        name(k)
        check(
          k in src || (dst === r.index && k in dst),
          'No tracked file: ' + k,
        )
        put(dst, k, src[k])
      }
      return ''
    }
    case 'rm':
    case 'mv':
      check(name(x) in r.index, 'That file is not tracked.')
      if (sub === 'mv') {
        check(
          name(y) && !(y in r.work) && x in r.work,
          'Check the source and destination.',
        )
        r.index[y] = r.work[y] = r.work[x]
      } else if (!has('--cached'))
        check(
          r.work[x] === r.index[x] && r.index[x] === f[x],
          'Keep local changes with git rm --cached.',
        )
      delete r.index[x]
      if (!has('--cached')) delete r.work[x]
      return ''
    case 'branch':
      if (!x)
        return [
          ...(has('-r')
            ? []
            : Object.keys(r.branches).map(
                (k) => (k === r.branch ? '* ' : '  ') + k,
              )),
          ...(has('-a', '-r')
            ? Object.keys(r.tracking).map((k) => '  origin/' + k)
            : []),
        ].join('\n')
      refName(x)
      if (has('-d', '-D')) {
        check(
          x !== r.branch && x in r.branches,
          'Select an existing inactive branch.',
        )
        check(
          has('-D') || ancestors(r, h).includes(r.branches[x]),
          'Branch is not merged.',
        )
        delete r.branches[x]
        delete r.upstream[x]
        return 'Deleted branch ' + x
      }
      check(!(x in r.branches), 'Branch already exists.')
      r.branches[x] = resolve(r, y)
      return ''
    case 'switch':
    case 'checkout': {
      check(x, 'Choose a branch.')
      if (
        sub === 'checkout' &&
        x in r.index &&
        !(x in r.branches) &&
        !(x in r.tags) &&
        !flags.length &&
        pos.length === 1
      ) {
        r.work[x] = r.index[x]
        return 'Restored ' + x + ' from the staged copy.'
      }
      if (has('-c', '-b')) {
        refName(x)
        check(!(x in r.branches), 'Branch already exists.')
        r.branches[x] = resolve(r, y)
      }
      const target = resolve(r, x)
      const detached = has('--detach') || !(x in r.branches)
      check(
        !detached || has('--detach') || sub === 'checkout',
        'Use git switch --detach <ref> to inspect a commit.',
      )
      if (target !== h) {
        requireClean(r)
        load(r, target)
      }
      r.branch = detached ? null : x
      r.detached = detached ? target : null
      move(r, target, 'switch: ' + x)
      return detached ? 'HEAD detached at ' + target : 'Switched to branch ' + x
    }
    case 'merge':
      if (has('--abort')) {
        check(r.merge, 'No merge in progress.')
        load(r, h)
        r.conflicts = []
        r.merge = null
        return 'Merge aborted.'
      }
      check(x, 'Which branch?')
      return merge(r, x, has('--no-ff'), has('--ff-only'))
    case 'rebase': {
      requireClean(r)
      check(x && r.branch, 'Choose a base while on a branch.')
      const target = resolve(r, x),
        above = ancestors(r, target),
        todo = []
      if (ancestors(r, h).includes(target)) return 'Already up to date.'
      let cur = h
      while (cur && !above.includes(cur)) {
        check(
          r.commits[cur].parents.length === 1,
          'Use a linear branch for this exercise.',
        )
        todo.unshift(cur)
        cur = r.commits[cur].parents[0]
      }
      move(r, target, 'rebase: ' + x)
      load(r, target)
      for (const id of todo) patch(r, id)
      return 'Replayed ' + todo.length + ' commits onto ' + x + '.'
    }
    case 'reflog':
      return r.log
        .map(({ id, action }, i) => id + ' HEAD@{' + i + '} ' + action)
        .join('\n')
    case 'reset': {
      if (x && x in r.index && !flags.length)
        return run(r, 'git restore --staged ' + x)
      const tracked = { ...r.index, ...f }
      const target = resolve(r, x)
      move(r, target, 'reset: ' + (x || 'HEAD'))
      if (!has('--soft')) r.index = { ...tree(r) }
      if (has('--hard')) {
        for (const k of Object.keys({ ...tracked, ...r.index }))
          put(r.work, k, r.index[k])
      }
      return 'HEAD is now at ' + target
    }
    case 'revert':
    case 'cherry-pick':
      requireClean(r)
      check(x, 'Provide a revision.')
      return patch(r, resolve(r, x), sub === 'revert')
    case 'tag':
      if (!x) return Object.keys(r.tags).join('\n')
      refName(x)
      check(!(x in r.tags), 'Tag already exists.')
      r.tags[x] = resolve(r, y)
      return ''
    case 'stash': {
      if (x === 'list')
        return r.stash.map((s, i) => 'stash@{' + i + '}: ' + s.label).join('\n')
      if (x === 'drop') {
        check(r.stash.shift(), 'No stash.')
        return 'Dropped stash.'
      }
      if (x === 'pop' || x === 'apply') {
        const s = r.stash[0]
        check(s, 'No stash.')
        const d = delta(s.base, r.work, s.files, 'stash')
        check(!d.conflicts.length, 'Overlapping edits. Your stash is safe.')
        r.work = d.files
        if (x === 'pop') r.stash.shift()
        return 'Restored changes.'
      }
      check(
        !x || x === 'push' || x === 'save',
        'Use push, pop, apply, drop or list.',
      )
      check(h, 'Make a commit first.')
      const files = { ...r.work },
        keep = {}
      for (const k of Object.keys(r.work))
        if (!(k in r.index) && (!has('-u') || ignored(r, k))) {
          keep[k] = files[k]
          delete files[k]
        }
      check(
        changes(f, files).length,
        'No changes to stash. Try -u for new files.',
      )
      r.stash.unshift({ base: f, files, label: 'WIP on ' + (r.branch || h) })
      load(r, h)
      Object.assign(r.work, keep)
      return 'Saved working directory and index.'
    }
    case 'remote':
      if (!x) return r.origin ? 'origin    camp' : ''
      check(
        x === 'add' && y === 'origin' && pos[2] === 'camp' && !r.origin,
        'Use git remote add origin camp. Only the practice remote is available.',
      )
      r.origin = {}
      return ''
    case 'fetch':
    case 'pull':
    case 'push': {
      check(
        r.origin && (!x || x === 'origin'),
        'No such practice remote. Try git remote -v.',
      )
      const key = refName(y || r.branch)
      if (sub === 'push') {
        check(
          y || r.upstream[key],
          'This branch has no upstream yet. Name the destination with git push origin ' +
            key +
            '. Add -u to remember it for future pushes.',
        )
        check(r.branches[key], 'No such local branch.')
        check(
          !r.origin[key] ||
            ancestors(r, r.branches[key]).includes(r.origin[key]),
          'Rejected. Fetch and integrate the remote work first.',
        )
        r.origin[key] = r.tracking[key] = r.branches[key]
        if (has('-u', '--set-upstream')) r.upstream[key] = true
        return 'Pushed ' + key + ' to origin.'
      }
      r.tracking = { ...r.origin }
      if (sub === 'fetch') return 'Fetched origin. Local branches did not move.'
      check(r.tracking[key], 'No matching remote branch.')
      return merge(r, 'origin/' + key, false, has('--ff-only'))
    }
  }
}
export function execute(before, line) {
  const r = structuredClone(before)
  try {
    const out = run(r, line)
    check(Object.keys(r.work).length < 90, 'Use fewer than 90 files.')
    return { ok: true, r, out }
  } catch (e) {
    return { ok: false, r: before, out: e.message }
  }
}
export function seed() {
  const r = empty()
  r.fixtureIds = true
  r.initialized = true
  function step(msg, files) {
    Object.assign(r.work, files)
    r.index = { ...r.work }
    commit(r, msg)
  }
  step('Base camp', { 'README.md': 'Trail notes' })
  step('Add map', { 'map.txt': 'Camp' })
  step('Mark lake', { 'map.txt': 'Camp → Lake' })
  r.branches.scout = head(r)
  step('Pack gear', { 'gear.txt': 'Boots' })
  r.branch = 'scout'
  load(r, head(r))
  step('Find lookout', { 'view.txt': 'North ridge' })
  r.branch = 'main'
  load(r, head(r))
  move(r, head(r), 'switch: main')
  delete r.fixtureIds
  return r
}
export function write(before, path, text) {
  try {
    const r = structuredClone(before)
    check(!r.bisect, 'Run git bisect reset before editing files.')
    check(text.length <= 4000, 'Use up to 4,000 characters.')
    r.work[name(path)] = text
    check(Object.keys(r.work).length < 90, 'Use fewer than 90 files.')
    return { r, ok: true, out: 'Saved ' + path }
  } catch (e) {
    return { r: before, ok: false, out: e.message }
  }
}
