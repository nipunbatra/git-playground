import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  MapTrifold,
  BookOpen,
  FlagPennant,
  ArrowRight,
  ArrowElbowDownLeft,
  Check,
  Lightbulb,
  Play,
  Terminal,
  Trash,
  GitBranch,
  CaretDown,
  CaretRight,
  X,
  CheckCircle,
  Cube,
  Trophy,
  ArrowClockwise,
  Question,
  Keyboard,
  SpeakerHigh,
  SpeakerSlash,
  FloppyDisk,
  ArrowsOutSimple,
  ArrowsInSimple,
} from '@phosphor-icons/react'
import Board, { IconBtn } from './Board'
import { Scene, Coin } from './art'
import { missions, worlds } from './trails'
import {
  head,
  tree,
  execute,
  write,
  shell,
  supported,
  changes,
  seed,
} from './git'
import { Checkpoint, promptFor } from './learning'
import './style.css'
import School from './School'
const number = (i) => String(i + 1).padStart(2, '0')
const sandbox = missions.length
const store = 'git-trails:v1'
function get(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(store + key)) ?? fallback
  } catch {
    return fallback
  }
}
function put(key, data) {
  try {
    localStorage.setItem(store + key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
function start(n, repo) {
  return {
    r: repo ?? missions[n]?.setup() ?? seed(),
    step: 0,
    lines: [],
    commands: [],
  }
}
function destination(route) {
  const id = route.replace(/^lab-/, '')
  if (id === 'sandbox') return sandbox
  return /^\d+$/.test(id) && +id > 0 && +id <= sandbox
    ? Number(id) - 1
    : get('current', 0)
}
function link(i) {
  return '#' + (i === sandbox ? 'sandbox' : 'lab-' + (i + 1))
}
function sound(done) {
  try {
    const ctx = new AudioContext()
    ;(done ? [523, 659, 784, 1047] : [523, 740]).forEach((f, i) => {
      const t = ctx.currentTime + i * 0.09,
        o = ctx.createOscillator(),
        g = ctx.createGain()
      o.type = 'triangle'
      o.frequency.value = f
      g.gain.setValueAtTime(0.075, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(t)
      o.stop(t + 0.25)
    })
    setTimeout(() => ctx.close(), 900)
  } catch {}
}
function Header({ n, go, open, won, audio, toggle }) {
  return (
    <header>
      <div className="headerWrap">
        <button
          className="brand"
          title="Return to lessons"
          onClick={() => {
            location.hash = n === sandbox ? 'start' : String(n + 1)
          }}
        >
          <img alt="" src="./mark.svg" />
          Git Trails
        </button>
        <nav>
          <button
            className={n !== sandbox ? 'active' : ''}
            onClick={() => open({ type: 'map' })}
          >
            <MapTrifold />
            Missions
            <CaretDown size={13} />
          </button>
          <button
            className={n === sandbox ? 'active' : ''}
            onClick={() => go(sandbox)}
          >
            <Cube />
            Sandbox
          </button>
          <button onClick={() => open({ type: 'guide' })}>
            <BookOpen />
            Field guide
          </button>
        </nav>
        <div className="tools flex items-center">
          <button
            title="View progress"
            className="points"
            onClick={() => open({ type: 'map' })}
          >
            <Coin />
            {won.length * 100} XP
          </button>
          <span className="divider" />
          <IconBtn
            label={audio ? 'Mute sound' : 'Enable sound'}
            onClick={toggle}
          >
            {audio ? <SpeakerHigh /> : <SpeakerSlash />}
          </IconBtn>
          <IconBtn label="How to play" onClick={() => open({ type: 'about' })}>
            <Question />
          </IconBtn>
        </div>
      </div>
    </header>
  )
}
function Mission({
  n,
  m,
  step,
  open,
  go,
  run,
  reset,
  won,
  practice,
  setPractice,
}) {
  const [hint, show] = useState(false),
    world = Math.floor(n / 5) % worlds.length
  const complete = m && step === m.steps.length,
    next = m?.steps[step]
  useEffect(() => show(false), [step, n, practice])
  return (
    <aside className="panel mission">
      <div className="picture">
        <Scene world={world} />
        <button className="world" onClick={() => open({ type: 'map' })}>
          <FlagPennant weight="fill" />
          {m ? 'World ' + (world + 1) + ' · ' + worlds[world] : 'Free play'}
        </button>
      </div>
      <div className="lesson">
        {!m ? (
          <>
            <div className="eyebrow">Sandbox</div>
            <h1>Explore freely</h1>
            <p>
              Try your own Git commands. Click a commit to see its snapshot, or
              a file to edit it.
            </p>
            <div className="line" />
            <h3>Start from a scene</h3>
            {[
              [0, 'Changed map'],
              [12, 'Diverging routes'],
              [13, 'Merge conflict'],
              [21, 'Teammate ahead'],
              [1, 'Empty folder'],
            ].map(([id, title]) => (
              <button
                className="sceneBtn"
                key={id}
                onClick={() => reset(missions[id].setup())}
              >
                {title}
                <CaretRight />
              </button>
            ))}
            <button className="hint" onClick={() => open({ type: 'guide' })}>
              <BookOpen /> Browse commands
            </button>
          </>
        ) : (
          <>
            <div className="between">
              <button className="eyebrow" onClick={() => open({ type: 'map' })}>
                Mission {number(n)} / {missions.length} <CaretDown />
              </button>
              <span className="prize">
                <Coin />
                {won.includes(n) ? '100 XP earned' : '+100 XP'}
              </span>
            </div>
            <h1>{m.title}</h1>
            <p>{m.story}</p>
            <div className="line" />
            <div className="between">
              <div className="modes" aria-label="Command help" role="group">
                <button
                  aria-pressed={!practice}
                  onClick={() => setPractice(false)}
                >
                  Guided
                </button>
                <button
                  aria-pressed={practice}
                  onClick={() => setPractice(true)}
                >
                  Practice
                </button>
              </div>
              <code className="progress">
                {step}/{m.steps.length}
              </code>
            </div>
            <ol className="objectives">
              {m.steps.map((s, i) => (
                <li
                  key={s.text}
                  className={step > i ? 'checked' : step === i ? 'now' : ''}
                >
                  <div className="goal">
                    <span className="circle">
                      {step > i ? (
                        <Check weight="bold" />
                      ) : step === i ? (
                        <span />
                      ) : null}
                    </span>
                    {s.text}
                  </div>
                  {step === i && !practice && (
                    <button
                      className="suggest"
                      onClick={() => run(s.cmd)}
                      title={'Run ' + s.cmd}
                    >
                      <code>{s.cmd}</code>
                      <Play weight="fill" />
                    </button>
                  )}
                </li>
              ))}
            </ol>
            {complete ? (
              <div className="success" role="status">
                <div>
                  <Trophy weight="duotone" />
                  Mission complete
                </div>
                <Checkpoint key={n} n={n} fallback={m.steps.at(-1).why} />
                <button
                  className="replay"
                  onClick={() => setPractice(true, true)}
                >
                  <ArrowClockwise />
                  Try again from memory
                </button>
                <button
                  className="primary"
                  onClick={() => go(n === sandbox - 1 ? sandbox : n + 1)}
                >
                  {n === sandbox - 1 ? 'Explore sandbox' : 'Next mission'}{' '}
                  <ArrowRight />
                </button>
              </div>
            ) : (
              <div className="hintArea">
                {step === 0 && !hint && (
                  <p className="insight">
                    {practice
                      ? 'Type commands from memory. Show a hint if you get stuck.'
                      : promptFor(n, step, next.cmd, glossary)}
                  </p>
                )}
                {step > 0 && !hint && (
                  <p className="insight">{m.steps[step - 1].why}</p>
                )}
                {hint && (
                  <div className="advice">
                    <p>
                      {!practice && step === 0
                        ? next.why
                        : promptFor(n, step, next.cmd, glossary)}
                    </p>
                    {practice && (
                      <button className="suggest" onClick={() => run(next.cmd)}>
                        <code>{next.cmd}</code>
                        <Play weight="fill" />
                      </button>
                    )}
                  </div>
                )}
                <button className="hint" onClick={() => show(!hint)}>
                  <Lightbulb weight="duotone" />
                  {hint
                    ? 'Hide help'
                    : practice
                      ? 'Show hint'
                      : 'Why this command?'}{' '}
                  <kbd>?</kbd>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  )
}
function TerminalView({ state, run, open, input, expanded, expand, n }) {
  const [line, type] = useState(''),
    [cursor, set] = useState(null)
  const { r, commands, lines } = state,
    log = useRef(null)
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
    type('')
    set(null)
  }, [state])
  function key(e) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const i = Math.max(
        0,
        Math.min(
          commands.length,
          (cursor ?? commands.length) + (e.key === 'ArrowUp' ? -1 : 1),
        ),
      )
      type(commands[i] || '')
      set(i)
    }
    if (e.key === 'Tab' && line && !e.shiftKey) {
      const words = line.split(' '),
        prefix = words.pop()
      const choices =
        words.length === 0
          ? ['git', ...shell]
          : words.length === 1 && words[0] === 'git'
            ? Object.keys(supported)
            : Object.keys({ ...r.work, ...r.index, ...r.branches, ...r.tags })
      const matches = choices.filter((k) => k.startsWith(prefix))
      if (matches.length === 1) {
        e.preventDefault()
        type([...words, matches[0]].join(' ') + ' ')
      }
    }
    if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault()
      run('clear')
    }
  }
  const branch = r.initialized ? r.branch || head(r) : null
  return (
    <section
      className={'terminal ' + (expanded ? 'expanded' : '')}
      onClick={(e) => {
        if (!window.getSelection().toString() && !e.target.closest('button'))
          input.current.focus()
      }}
    >
      <div className="termbar flex items-center">
        <Terminal weight="bold" />
        <strong>Terminal</strong>
        <span className="termPath">~/trails</span>
        <div className="flex ml-auto gap-1">
          <IconBtn
            label="Command reference"
            onClick={() => open({ type: 'guide' })}
          >
            <BookOpen />
          </IconBtn>
          <IconBtn label="Clear terminal" onClick={() => run('clear')}>
            <Trash />
          </IconBtn>
          <IconBtn
            label={expanded ? 'Restore terminal' : 'Expand terminal'}
            onClick={() => expand(!expanded)}
          >
            {expanded ? <ArrowsInSimple /> : <ArrowsOutSimple />}
          </IconBtn>
        </div>
      </div>
      <div className="history" ref={log} role="log" aria-live="polite">
        {!lines.length && (
          <div className="welcome">
            {missions[n] ? (
              state.practice ? (
                'Practice from memory. Use ↑ to recall a command or type help for the field guide.'
              ) : (
                <>
                  Type your command after <b>$</b> and press Enter, or tap the
                  green example.
                </>
              )
            ) : (
              <>
                Try{' '}
                <button
                  onClick={() => run(r.initialized ? 'git status' : 'ls')}
                >
                  {r.initialized ? 'git status' : 'ls'}
                </button>{' '}
                or type help to browse commands.
              </>
            )}
          </div>
        )}
        {lines.map(({ line, out, ok }, i) => (
          <div className="entry" key={i}>
            <div className="typed">
              <b>$</b> {line}
            </div>
            {out && <pre className={ok ? '' : 'error'}>{out}</pre>}
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (line.trim()) {
            run(line.trim())
            type('')
          }
        }}
      >
        {branch && (
          <span className="branch">
            <GitBranch />
            {branch}
          </span>
        )}
        <b>$</b>
        <input
          ref={input}
          onKeyDown={key}
          aria-label="Git command"
          placeholder={
            !state.practice && n === 0 && state.step === 0
              ? 'Type git status…'
              : 'Type a command…'
          }
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck="false"
          value={line}
          onChange={(e) => {
            type(e.target.value)
            set(null)
          }}
        />
        <button aria-label="Run command" title="Run command" className="enter">
          Enter <ArrowElbowDownLeft />
        </button>
      </form>
    </section>
  )
}
function FileEdit({ r, k, save }) {
  const [file, set] = useState(k || ''),
    [value, edit] = useState(r.work[k] ?? ''),
    [err, error] = useState('')
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault()
        const res = write(r, file, value)
        if (res.ok) save(file, res)
        else error(res.out)
      }}
    >
      {k ? (
        <>
          <div className="snap">
            <label>HEAD</label>
            <pre>{tree(r)[k] ?? 'Absent'}</pre>
          </div>
          <div className="snap">
            <label>Staging area</label>
            <pre>{r.index[k] ?? 'Absent'}</pre>
          </div>
        </>
      ) : (
        <input
          aria-label="File name"
          placeholder="File name"
          required
          value={file}
          onChange={(e) => set(e.target.value)}
        />
      )}
      <label htmlFor="file">Working copy</label>
      <textarea
        id="file"
        rows={6}
        value={value}
        onChange={(e) => edit(e.target.value)}
        spellCheck={false}
      />
      {err && <p role="alert">{err}</p>}
      <button className="primary">
        <FloppyDisk /> Save file
      </button>
    </form>
  )
}
const glossary = {
  blame: 'Trace lines to changes along the current first-parent history.',
  bisect:
    'Find a regression in a linear history by testing one midpoint at a time.',
  init: 'Begin tracking the current folder.',
  status: 'Read staged, unstaged and untracked changes.',
  add: 'Copy the current contents to the index.',
  commit: 'Save the index and advance the current branch.',
  log: 'Read reachable commits, newest first.',
  diff: 'Compare files to the index, or the index to HEAD with --staged.',
  show: 'Inspect a commit and its changes.',
  rm: 'Remove a file from Git. --cached leaves the file on disk.',
  mv: 'Rename a file and stage the move.',
  restore: 'Copy the index into a file, or use --staged to unstage it.',
  branch: 'List branches or create a pointer at the current commit.',
  switch: 'Move HEAD to another branch. -c creates a branch too.',
  checkout: 'Switch branches, or inspect a commit directly.',
  merge: 'Bring another branch into the current one.',
  rebase: 'Replay a private branch on top of another commit.',
  stash: 'Put tracked edits aside and restore them later with pop.',
  reset:
    'Move the tip. Mixed resets the index too. Hard also replaces tracked files.',
  revert: 'Commit the inverse of a change.',
  tag: 'Give a snapshot a lasting name.',
  reflog: 'Look up earlier local HEAD positions. Try HEAD@{1}.',
  'cherry-pick': 'Copy one change onto your branch.',
  clone: 'Copy the practice remote and set up tracking.',
  remote: 'Inspect the connection to the shared camp.',
  fetch: 'Update local remote-tracking names.',
  pull: 'Fetch and merge the incoming branch.',
  push: 'Send a local branch to the team repository.',
}
function Guide() {
  const [q, find] = useState('')
  const entries = [
    ...Object.entries(supported).map(([k, v]) => [
      'git ' + k + ' ' + v,
      glossary[k],
    ]),
    ['echo "text" > map.txt', 'Replace text. Use >> to append.'],
    ['ls', 'List files.'],
    ['touch <file>', 'Create an empty file.'],
    ['cat <file>', 'Read a file.'],
    ['rm <file>', 'Remove a working file.'],
    ['clear', 'Clear the display.'],
  ]
  const match = entries.filter((a) =>
    a.join(' ').toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <>
      <input
        type="text"
        role="searchbox"
        placeholder="Search commands or concepts"
        aria-label="Search commands"
        value={q}
        onChange={(e) => find(e.target.value)}
      />
      <p>
        Angle brackets mean “supply a value”. Square brackets mark optional
        arguments. Try main, HEAD~1 or a commit ID as a ref.
      </p>
      {match.length ? (
        match.map(([cmd, help]) => (
          <div className="reference" key={cmd}>
            <code>{cmd}</code>
            <p>{help}</p>
          </div>
        ))
      ) : (
        <p>No matches. Try “branch” or “stage”.</p>
      )}
    </>
  )
}
function Dialog({ data, close, go, won, n, r, save, reset }) {
  const { type, id, k } = data,
    el = useRef(null)
  const c = r.commits[id]
  useEffect(() => {
    el.current.showModal()
    return () => el.current?.close()
  }, [])
  const title = {
    map: 'Mission map',
    about: 'How to play',
    guide: 'Field guide',
    file: k,
    new: 'New file',
    commit: c?.msg,
    remote: 'Practice remote',
    stash: 'Saved changes',
    reset: n === sandbox ? 'Reset sandbox?' : 'Restart mission?',
  }[type]
  return (
    <dialog
      ref={el}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === el.current) close()
      }}
    >
      <div className="modalContent">
        <div className="dialogHead between">
          <h2>{title}</h2>
          <IconBtn label="Close dialog" onClick={close}>
            <X />
          </IconBtn>
        </div>
        <div className="dialogBody">
          {type === 'map' && (
            <>
              <p>
                {won.length} of {sandbox} complete · New to Git? Play missions
                1–5 in order, then try them again in Practice. You can jump to
                any mission.
              </p>
              <a href={n === sandbox ? '#start' : '#' + (n + 1)}>
                Return to one step at a time
              </a>
              <progress max={sandbox} value={won.length} />
              {worlds.map((w, i) => (
                <section key={w}>
                  <h3>
                    World {i + 1} · {w}
                  </h3>
                  {missions.slice(i * 5, i * 5 + 5).map((m, j) => {
                    const idx = i * 5 + j
                    return (
                      <a
                        key={idx}
                        className={'missionRow ' + (idx === n ? 'chosen' : '')}
                        href={link(idx)}
                        onClick={(e) => {
                          e.preventDefault()
                          go(idx)
                        }}
                      >
                        <code>{number(idx)}</code>
                        {m.title}
                        {won.includes(idx) ? (
                          <CheckCircle weight="fill" />
                        ) : (
                          <CaretRight />
                        )}
                      </a>
                    )
                  })}
                </section>
              ))}
            </>
          )}
          {type === 'guide' && <Guide />}
          {type === 'about' && (
            <div className="about">
              <h3>One goal at a time</h3>
              <p>
                Use Guided to see examples or Practice to work from memory. Type
                in the terminal or tap a suggested command. Every mission has a
                hint with a runnable example. Earn 100 XP once per mission, even
                if you use hints.
              </p>
              <h3>Read the board</h3>
              <p>
                The fox marks HEAD. Arrows point from a commit to its parents.
                Click any commit to inspect its snapshot. The three boxes show
                changes in your files, the index and the latest commit. M means
                modified, A added, D deleted, ? untracked and ! conflicted.
              </p>
              <p>
                Click a file to compare all three versions or edit it. Use Undo
                and Redo to step through commands, including mistakes.
              </p>
              <h3>Keyboard</h3>
              <p>
                Use ↑ and ↓ for history, Tab for a unique completion, / to focus
                the terminal, Ctrl+L to clear, ? for a hint and Esc to close a
                panel.
              </p>
              <h3>About this playground</h3>
              <p>
                Commands run in a simplified browser model. Camp is an in-memory
                remote. No command touches your computer or GitHub. The field
                guide lists supported syntax. Conflicts are detected per file
                and switching histories requires a clean workspace. Use dummy
                data only.
              </p>
              <a
                href="https://github.com/nipunbatra/git-playground"
                target="_blank"
                rel="noreferrer"
              >
                Source and teaching notes
              </a>
            </div>
          )}
          {(type === 'file' || type === 'new') && (
            <FileEdit {...{ r, k, save }} />
          )}
          {type === 'commit' && (
            <>
              <code>{id}</code>
              <p>
                {[
                  ...Object.entries(r.branches),
                  ...Object.entries(r.tags),
                  ...Object.entries(r.tracking).map(([k, v]) => [
                    'origin/' + k,
                    v,
                  ]),
                ]
                  .filter(([, v]) => v === id)
                  .map(([k]) => k)
                  .join(' · ')}
              </p>
              <p>
                {c.parents.length
                  ? 'Parents · ' + c.parents.join(', ')
                  : 'Root commit'}
              </p>
              <h3>Snapshot</h3>
              {Object.entries(c.tree).map(([file, v]) => (
                <div key={file} className="snap">
                  <label>{file}</label>
                  <pre>{v}</pre>
                </div>
              ))}
              <h3>Changed from first parent</h3>
              <p>
                {changes(tree(r, c.parents[0] || null), c.tree).join(', ') ||
                  'No changes'}
              </p>
            </>
          )}
          {type === 'remote' && (
            <>
              <p>
                The camp remote is simulated. Fetch updates your local view.
                Push sends a branch to camp.
              </p>
              {Object.keys({ ...r.origin, ...r.tracking, ...r.branches }).map(
                (k) => (
                  <div className="snap" key={k}>
                    <label>{k}</label>
                    <pre>
                      {'Camp          ' +
                        (r.origin[k] || '—') +
                        '\nLast fetched  ' +
                        (r.tracking[k] || '—') +
                        '\nLocal         ' +
                        (r.branches[k] || '—')}
                    </pre>
                  </div>
                ),
              )}
            </>
          )}
          {type === 'stash' &&
            r.stash.map((s, i) => (
              <div className="snap" key={i}>
                <label>{s.label}</label>
                <pre>{changes(s.base, s.files).join(', ')}</pre>
              </div>
            ))}
          {type === 'reset' && (
            <>
              <p>
                Replace this practice workspace with its starting files? Your XP
                and other missions will stay intact.
              </p>
              <button className="primary" onClick={reset}>
                <ArrowClockwise />
                Start over
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
function App({ route }) {
  const [n, select] = useState(() => destination(route)),
    [state, setState] = useState(() => get('m' + n, start(n))),
    [won, setWon] = useState(() => get('wins', [])),
    [audio, setAudio] = useState(() => get('sound', false)),
    [modal, open] = useState(null),
    [past, remember] = useState([]),
    [future, ahead] = useState([]),
    [expanded, expand] = useState(false),
    [persistent, persist] = useState(true)
  const input = useRef(null),
    m = missions[n]
  const [reward, celebrate] = useState(false)
  useEffect(() => {
    if (reward) {
      const t = setTimeout(() => celebrate(false), 1800)
      return () => clearTimeout(t)
    }
  }, [reward])
  useEffect(() => {
    put('current', n)
    persist(put('m' + n, state))
    put('wins', won)
  }, [state, n, won])
  function go(idx) {
    open(null)
    expand(false)
    if (idx !== n) {
      remember([])
      ahead([])
      select(idx)
      setState(get('m' + idx, start(idx)))
    }
    if (location.hash !== link(idx)) location.hash = link(idx)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    // The parent owns hash navigation, including back and forward.
    const idx = destination(route)
    if (idx !== n) go(idx)
  }, [route])
  useEffect(() => {
    const key = (e) => {
      if (modal) return
      if (e.key === 'Escape') expand(false)
      if (e.target.tagName === 'INPUT' && e.target.value) return
      if (e.key === '/') {
        e.preventDefault()
        input.current.focus()
      }
      if (e.key === '?') {
        e.preventDefault()
        if (n === sandbox) open({ type: 'guide' })
        else document.querySelector('.hintArea .hint')?.click()
      }
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
    }
  })
  function replace(next) {
    remember([...past.slice(-49), state])
    ahead([])
    setState(next)
  }
  function setPractice(practice, replay = false) {
    const session = replay ? start(n) : state
    if (replay) replace({ ...session, practice })
    else setState({ ...session, practice })
  }
  function reset(repo) {
    replace({ ...start(n, repo), practice: state.practice })
    open(null)
  }
  function run(line, result) {
    if (line === 'help') {
      open({ type: 'guide' })
      return
    }
    if (line === 'clear') {
      replace({ ...state, lines: [] })
      return
    }
    const { ok, r, out } =
      result ||
      execute(
        state.r,
        line
          .replace(/^\$\s+/, '')
          .replace(/[“”]/g, '"')
          .replace(/[‘’]/g, "'"),
      )
    let step = state.step
    if (ok && m) {
      while (
        step < m.steps.length &&
        m.steps[step].test(r, line.replace(/^\$\s+/, ''))
      )
        step++
      if (step > state.step) {
        if (audio) sound(step === m.steps.length)
        if (step === m.steps.length && !won.includes(n)) {
          setWon([...won, n])
          celebrate(true)
        }
      }
    }
    const response =
      (!ok && m && step < m.steps.length
        ? out +
          '\n' +
          (state.practice
            ? 'Use Show hint for an example.'
            : 'Try ' + m.steps[step].cmd)
        : out) ||
      (!ok
        ? 'Try again.'
        : line.startsWith('git add')
          ? 'Changes staged.'
          : line.startsWith('echo')
            ? 'Working copy updated.'
            : line.startsWith('git diff')
              ? 'No differences.'
              : line.startsWith('git restore --staged')
                ? 'Removed from staging. The working copy is unchanged.'
                : line.startsWith('git branch ')
                  ? 'Branch created. HEAD stayed put.'
                  : line.startsWith('git tag ')
                    ? 'Tag created.'
                    : 'Done.')
    replace({
      practice: state.practice,
      r,
      step,
      lines: [...state.lines.slice(-49), { line, out: response, ok }],
      commands: result ? state.commands : [...state.commands.slice(-49), line],
    })
    if (!result && innerWidth >= 900)
      input.current?.focus({ preventScroll: true })
  }
  function undo() {
    setState(past.at(-1))
    ahead([state, ...future])
    remember(past.slice(0, -1))
  }
  function redo() {
    remember([...past, state])
    setState(future[0])
    ahead(future.slice(1))
  }
  return (
    <>
      <Header
        {...{ n, go, open, won, audio }}
        toggle={() => {
          setAudio(!audio)
          put('sound', !audio)
          if (!audio) sound(false)
        }}
      />
      {reward && (
        <div className="reward" aria-hidden="true">
          <Coin />
          +100 XP
        </div>
      )}
      <main>
        <Mission
          {...{ n, m, open, go, run, reset, won, setPractice }}
          practice={!!state.practice}
          step={state.step}
        />
        <div className="play">
          <Board
            key={n}
            focusFile={
              n === 0 || n === 3 ? 'map.txt' : n === 1 ? 'log.txt' : null
            }
            r={state.r}
            open={open}
            undo={past.length ? undo : null}
            redo={future.length ? redo : null}
            restart={() => open({ type: 'reset' })}
          />
          <div className="consoleArea">
            {m && (
              <div className="miniGoal">
                {m.steps[state.step] ? (
                  <>
                    <span>{m.steps[state.step].text}</span>
                    {!state.practice && (
                      <button onClick={() => run(m.steps[state.step].cmd)}>
                        <Play />
                        Try it
                      </button>
                    )}
                  </>
                ) : (
                  <button onClick={() => go(n + 1)}>
                    Mission complete ·{' '}
                    {n === sandbox - 1 ? 'Sandbox' : 'Next mission'}{' '}
                    <ArrowRight />
                  </button>
                )}
              </div>
            )}
            <TerminalView
              {...{ state, run, open, input, expanded, expand, n }}
            />
          </div>
        </div>
      </main>
      <footer>
        <span>
          {persistent
            ? 'Progress saved on this device'
            : 'Storage unavailable · Session only'}
        </span>
        <button onClick={() => open({ type: 'about' })}>
          <Keyboard /> Keyboard shortcuts
        </button>
      </footer>
      {modal && (
        <Dialog
          data={modal}
          close={() => open(null)}
          {...{ go, won, n }}
          r={state.r}
          save={(k, res) => {
            run('edit ' + k, res)
            open(null)
          }}
          reset={() => reset()}
        />
      )}
    </>
  )
}
function isLab(route) {
  return route === 'sandbox' || /^lab-([1-9]|[12][0-9]|3[0-5])$/.test(route)
}
function Game() {
  const [route, navigate] = useState(location.hash.slice(1))
  useEffect(() => {
    const change = () => {
      navigate(location.hash.slice(1))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return isLab(route) ? <App route={route} /> : <School route={route} />
}
createRoot(document.getElementById('root')).render(<Game />)
