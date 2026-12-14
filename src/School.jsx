import React, { useEffect, useRef, useState } from 'react'
import {
  List,
  ArrowRight,
  CheckCircle,
  ArrowClockwise,
  Terminal,
  X,
  CaretRight,
  Lightbulb,
  BookOpen,
  ArrowUUpLeft,
  ArrowUUpRight,
  FileText,
} from '@phosphor-icons/react'
import {
  lessons,
  groups,
  journey,
  attempt,
  key,
  inspect,
  stepsFor,
} from './path'
import { total } from './firstSteps'
import { head, execute, seed, write } from './git'
import { missions } from './trails'
import { IconBtn } from './Board'
import { Checkpoint } from './learning'
import { Fox, Scene } from './art'
import Guide from './Guide'
import { Editor, Console, GitState, projectFiles, Dialog } from './Workspace'
import './school.css'

const read = (k, otherwise) => {
  try {
    return JSON.parse(localStorage.getItem(key + k)) ?? otherwise
  } catch {
    return otherwise
  }
}
const store = (k, val) => {
  try {
    localStorage.setItem(key + k, JSON.stringify(val))
    return true
  } catch {
    return false
  }
}
const initial = () => ({ i: 0, answers: [] })
// Carry the learner’s commit messages through the Python story. A direct
// link can also start at any chapter with a known, working repository.
function startingPoint(lesson) {
  const prev = { repair: 'save', practice: 'repair', share: 'practice' }[
    lesson.id
  ]
  if (prev) {
    const l = lessons.find((x) => x.id === prev),
      state = read(prev, null)
    // A learner may jump via Lessons after saving or restoring, before
    // answering the closing question or inspecting the log.
    const checkpoint = l.steps.findLastIndex((s) =>
      /^git (restore|commit) /.test(s.cmd || ''),
    )
    if (checkpoint >= 0 && state?.answers?.length > checkpoint) {
      try {
        return journey(l, state.answers, startingPoint(l)).r
      } catch {}
    }
  }
  if (lesson.id === 'practice')
    return startingPoint(lessons.find((x) => x.id === 'repair'))
  return lesson.setup()
}
function restore(lesson, start) {
  const p = read(lesson.id, initial())
  try {
    if (
      !stepsFor(lesson, p.answers)[p.i] ||
      ![p.i, p.i + 1].includes(p.answers.length)
    )
      return initial()
    // Older versions accepted an implicit first push without an upstream.
    for (const [i, answer] of p.answers.entries()) {
      if (
        lesson.steps[i]?.cmd === 'git push origin main' &&
        typeof answer === 'string' &&
        /^(?:\$\s*)?git push(?: origin)?$/.test(answer.trim())
      )
        p.answers[i] = 'git push origin main'
    }
    journey(lesson, p.answers, start)
    return p
  } catch {
    return initial()
  }
}
function Booth() {
  return (
    <div className="booth" aria-hidden>
      <img alt="" src="./booth.svg" />
      <Fox />
    </div>
  )
}
function CourseMenu({ close, lesson, restart }) {
  const ref = useRef()
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className="pathMenu"
      aria-label="Lessons"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div>
        <div className="dialogHead between">
          <h2>Choose a lesson</h2>
          <IconBtn label="Close lessons" onClick={close}>
            <X />
          </IconBtn>
        </div>
        <div className="dialogBody">
          <p>
            New here? Start with Python. Your progress saves on this device.
            Each numbered exercise opens a prepared project.
          </p>
          {lesson.mission !== 0 && (
            <button className="startOver" onClick={restart}>
              <ArrowClockwise />
              Restart this lesson
            </button>
          )}
          {groups.map((title, i) => (
            <details
              key={i}
              open={i === 0 || Math.floor(lessons.indexOf(lesson) / 5) === i}
            >
              <summary>
                {i === 0 ? 'Start with Python' : 'Practice · ' + title}
              </summary>
              {lessons.slice(5 * i, 5 * i + 5).map((l, j) => (
                <a
                  href={'#' + l.id}
                  onClick={close}
                  key={l.id}
                  className={
                    'lessonLink ' + (lesson === l ? 'selectedLesson' : '')
                  }
                >
                  <span>{i ? l.mission : j + 1}</span>
                  {l.title}
                  {read('done-' + l.id, false) ? (
                    <CheckCircle weight="fill" />
                  ) : (
                    <CaretRight />
                  )}
                </a>
              ))}
            </details>
          ))}
          <a className="lessonLink" href="#sandbox">
            <Terminal />
            Free practice
            <CaretRight />
          </a>
        </div>
      </div>
    </dialog>
  )
}
function resultTitle(cmd) {
  if (cmd.startsWith('git status')) return 'What Git sees'
  if (cmd.startsWith('git diff')) return 'Compare the two versions'
  if (cmd.startsWith('git commit')) return 'A version is saved'
  if (cmd.startsWith('git add ')) return 'Ready for the next commit'
  if (cmd.startsWith('git init')) return 'Git is ready in this folder'
  if (cmd.startsWith('git log')) return 'Your saved versions'
  if (cmd.startsWith('git remote add')) return 'Connected to a remote'
  if (cmd.startsWith('git restore --staged')) return 'The file is unstaged'
  if (cmd.startsWith('git restore ')) return 'Your file is restored'
  if (cmd.startsWith('git fetch')) return 'You downloaded the team’s commits'
  if (cmd.startsWith('git push')) return 'Your work is shared'
  if (cmd.startsWith('git switch') || cmd.startsWith('git branch'))
    return 'Where are you now?'
  if (/^(git (show|reflog|blame|remote -v)|cat )/.test(cmd))
    return 'What did you find?'
  return 'What changed?'
}

const sandbox = {
  id: 'sandbox',
  mission: 0,
  title: 'Free practice',
  setup: seed,
  steps: [{}],
}
function sandboxStart() {
  const prior = read('sandbox', null)
  if (prior?.r) return prior
  try {
    const old = JSON.parse(
      localStorage.getItem('git-trails:v1m' + missions.length),
    )
    if (old?.r) return { ...initial(), r: old.r, lines: old.lines }
  } catch {}
  return { ...initial(), r: seed() }
}
function response(line, out) {
  if (out) return out
  if (/^git (add|stage) /.test(line)) return 'Staged the saved file.'
  if (line.startsWith('git diff')) return 'No differences.'
  if (line.startsWith('git restore --staged'))
    return 'Unstaged. Your file is unchanged.'
  if (line.startsWith('git restore')) return 'Restored the file.'
  if (line.startsWith('git branch '))
    return 'Created a branch. Your current position stayed the same.'
  if (line.startsWith('git remote add'))
    return 'Connected to the practice remote. Nothing sent yet.'
  return 'Done.'
}
function Lesson({ lesson }) {
  const free = lesson === sandbox
  const [start] = useState(() => startingPoint(lesson))
  const [p, set] = useState(() =>
    free ? sandboxStart() : restore(lesson, start),
  )
  const [modal, open] = useState(null),
    [error, warn] = useState(''),
    [notice, tell] = useState(''),
    [wrong, miss] = useState(null),
    [hint, help] = useState(0),
    [picked, pick] = useState(null),
    [saved, persist] = useState(true)
  const [past, remember] = useState([]),
    [future, ahead] = useState([])
  const [trial, preview] = useState(null)
  const [newName, rename] = useState('')
  const [drafting, markDirty] = useState(false)
  const n = lessons.indexOf(lesson),
    steps = stepsFor(lesson, p.answers),
    step = steps[p.i],
    done = !free && p.answers.length > p.i,
    last = p.i === steps.length - 1,
    next = lessons[n + 1]
  const session = free
    ? { r: p.r, before: past.at(-1)?.r }
    : journey(lesson, p.answers, start)
  const r = trial?.r || session.r
  const { paths, focus } = projectFiles(
    r,
    trial ? session.r : session.before,
    step,
    lesson,
  )
  const name = paths.includes(picked) ? picked : focus
  const lines = trial?.lines || p.lines || []
  const python = !lesson.mission && !free
  const begin = !done && step.button?.startsWith('Run')
  const terminal =
    lesson.id !== 'start' && (lesson.id !== 'save' || p.i > 0 || done)
  const active = r.initialized
  const ready = !done && step.cmd && !trial
  const first = lesson.id === 'start'
  const recall = p.recall || step.recall
  const ordinal = free
    ? 'Sandbox'
    : lesson.mission
      ? 'Exercise ' + lesson.mission + ' of ' + missions.length
      : 'Lesson ' + (n + 1) + ' of 5'
  const title = useRef()
  const close = () => open(null)
  function clear() {
    warn('')
    tell('')
    miss(null)
  }
  function transition(value) {
    clear()
    preview(null)
    pick(null)
    help(0)
    markDirty(false)
    set(value)
  }
  function replace(value) {
    remember([...past.slice(-49), p])
    ahead([])
    transition(value)
  }
  function append(line, out, ok = true) {
    return [...lines.slice(-49), { line, out, ok, i: p.i }]
  }
  useEffect(() => {
    persist(store(lesson.id, p) && store('last', lesson.id))
    if (!free && last && done) store('done-' + lesson.id, true)
    document.title = lesson.title + ' · Git Trails'
  }, [p])
  useEffect(() => {
    if (free) return
    const field = done
      ? document.querySelector('.sheet .goButton')
      : step.cmd
        ? document.getElementById('singleCommand')
        : null
    ;(field && innerWidth >= 900 ? field : title.current)?.focus({
      preventScroll: true,
    })
    window.scrollTo(0, 0)
  }, [p.i, done, p.recall])
  useEffect(() => {
    const keydown = (e) => {
      if (
        modal ||
        document.querySelector('dialog[open]') ||
        ['TEXTAREA', 'INPUT', 'SELECT'].includes(e.target.tagName) ||
        e.ctrlKey ||
        e.metaKey
      )
        return
      if (e.key === '/' && terminal) {
        e.preventDefault()
        document.getElementById('singleCommand')?.focus()
      }
      if (e.key === '?') {
        e.preventDefault()
        open('guide')
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  function submit(value, k) {
    if (free) {
      const result = write(r, k, value)
      if (!result.ok) {
        warn(result.out)
        return
      }
      replace({ ...p, r: result.r, lines: append('', result.out) })
      pick(k)
      close()
      return
    }
    if (done || trial) return
    if (step.editor && k !== step.editor) return
    if (step.choices) {
      if (value !== step.answer) {
        miss(value)
        warn(step.oops)
        return
      }
    } else {
      const result = attempt(step, r, value)
      if (!result.ok) {
        warn(result.error)
        return
      }
    }
    replace({ ...p, answers: [...p.answers, value] })
  }
  function log(nextLines) {
    if (trial) preview({ ...trial, lines: nextLines })
    else set({ ...p, lines: nextLines })
  }
  function run(raw) {
    clear()
    const line = raw
      .replace(/^\$\s+/, '')
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
    if (line === 'clear') {
      log([])
      return true
    }
    if (free) {
      if (line === 'help') {
        open('guide')
        return true
      }
      if (drafting && !inspect(r, line)) {
        warn('Save or reset your edit first.')
        return false
      }
      const result = execute(r, line)
      const value = {
        ...p,
        r: result.r,
        lines: append(line, response(line, result.out), result.ok),
      }
      if (result.ok && JSON.stringify(r) !== JSON.stringify(result.r))
        replace(value)
      else set(value)
      return result.ok
    }
    const result = ready && attempt(step, r, raw)
    if (result?.ok) {
      replace({
        ...p,
        answers: [...p.answers, raw],
        lines: append(line, response(line, result.output)),
      })
      return true
    }
    const report = inspect(r, raw)
    if (report != null) {
      log(append(line, report))
      if (ready)
        tell(
          step.cmd === 'git status' && line.startsWith('git diff')
            ? 'Diff shows changed lines. For a list of files, use git status.'
            : step.cmd === 'git diff' && line === 'git status'
              ? 'Status lists files. Use git diff to see which lines changed.'
              : 'You can keep exploring. Your task is still open.',
        )
      return true
    }
    if (
      !trial &&
      ['practice', '4'].includes(lesson.id) &&
      /^(git (add|stage) (tickets\.py|map\.txt|\.))$/.test(line)
    ) {
      const path = python ? 'tickets.py' : 'map.txt'
      const updated = execute(r, line)
      if (
        updated.ok &&
        r.work[path] !== r.index[path] &&
        r.index[path]?.includes(python ? 'price = 60' : 'Peak') &&
        r.work[path]?.includes(python ? 'price = 70' : 'River') &&
        r.index[path] !== r.commits[head(r)]?.tree[path]
      ) {
        preview({
          r: updated.r,
          lines: append(
            line,
            python
              ? 'Staged the ₹70 experiment.'
              : 'Staged the route to River.',
          ),
        })
        return true
      }
    }
    const message = trial
      ? 'Undo the practice change to return to your task.'
      : result?.error ||
        (done
          ? 'This step is complete. Choose Continue or inspect the project with git status.'
          : 'Finish the task first. You can still inspect the project with git status.')
    warn(message)
    log(append(line, message, false))
    return false
  }
  function undo() {
    if (trial) {
      set({
        ...p,
        lines: append('', 'Practice undo · Restored the previous staged copy.'),
      })
      preview(null)
      clear()
      tell(
        'Your earlier staged copy is back. The file on disk stayed the same.',
      )
      return
    }
    if (past.length) {
      ahead([p, ...future])
      remember(past.slice(0, -1))
      transition(past.at(-1))
      return
    }
    if (free) return
    const i = done ? p.i : p.i - 1
    if (i >= 0) {
      ahead([p, ...future])
      transition({
        ...p,
        i,
        answers: p.answers.slice(0, i),
        lines: lines.filter((l) => l.i < i),
      })
    } else if (n > 0) location.hash = '#' + lessons[n - 1].id
  }
  function redo() {
    remember([...past, p])
    transition(future[0])
    ahead(future.slice(1))
  }
  function advance() {
    if (last) location.hash = next ? '#' + next.id : '#sandbox'
    else transition({ ...p, i: p.i + 1 })
  }
  function restart(recall = false) {
    close()
    remember([])
    ahead([])
    transition({ ...initial(), recall })
  }
  const heading = done
    ? step.choices
      ? 'That’s right.'
      : step.cmd
        ? resultTitle(step.cmd)
        : step.editor
          ? step.button === 'Save & run'
            ? 'Saved and tested'
            : 'File saved'
          : begin || step.button.includes('Run')
            ? 'Your result'
            : 'Meet the terminal'
    : step.title
  const question =
    lesson.id === 'save' && step.choices
      ? [step.choices[0], p.answers[4].trim().replace(/^\$\s+/, '')]
      : step.choices
  const lastTest = p.answers.findLastIndex(
    (_, i) =>
      steps[i].editor ||
      steps[i].button?.startsWith('Run') ||
      steps[i].cmd?.startsWith('git restore'),
  )
  const output =
    python &&
    lastTest >= 0 &&
    (steps[lastTest].button === 'Save & run' ||
      steps[lastTest].button?.startsWith('Run'))
      ? total(r.work['tickets.py'])
      : null
  const context = free
    ? 'Sandbox'
    : python
      ? 'Ticket office'
      : groups[Math.ceil(lesson.mission / 5)]
  return (
    <div className="school">
      <header>
        <div className="mast">
          <a className="brand" href="#start">
            <img alt="" src="./mark.svg" />
            Git Trails
          </a>
          <span className="crumb">{context}</span>
          <button onClick={() => open('guide')}>
            <BookOpen />
            Field guide
          </button>
          <button onClick={() => open('lessons')}>
            <List />
            Lessons
          </button>
        </div>
      </header>
      <main
        className={
          'lessonPage' +
          (free ? ' free' : '') +
          (step.cmd || trial ? ' commandStep' : '') +
          (step.choices ? ' predicting' : '') +
          (active ? ' inRepo' : '') +
          (first ? ' welcome' : '') +
          (ready ? ' commanding' : '') +
          (step.choices && !done && lesson.mission >= 6 ? ' graphQuiz' : '')
        }
      >
        <div className="courseTrack">
          <span>{ordinal}</span>
          <strong>{lesson.title}</strong>
          {!free && (
            <small>
              Step {p.i + 1} of {steps.length}
            </small>
          )}
        </div>
        {!free && (
          <div className="courseProgress">
            {steps.map((s, i) => (
              <div
                key={i}
                className={
                  i < p.i || (i === p.i && done)
                    ? 'filled'
                    : i === p.i
                      ? 'present'
                      : ''
                }
              />
            ))}
          </div>
        )}
        <div className="lessonGrid">
          <section className="sheet" aria-label="Current task">
            {trial ? (
              <>
                <div className="eyebrow">Try it safely</div>
                <h1>You staged {python ? '₹70' : 'River'} too.</h1>
                <p>
                  Running add again replaced {python ? '₹60' : 'Peak'} in
                  Staged. A commit now would include your experiment.
                </p>
                <button className="goButton" onClick={undo}>
                  <ArrowUUpLeft />
                  Undo last change
                </button>
                <p className="subtle">
                  This undo is a game control. Real Git has no general undo
                  button.
                </p>
              </>
            ) : free ? (
              <>
                <div className="eyebrow">Your playground</div>
                <h1>Explore freely</h1>
                <p>
                  Edit files or try commands here. Your lessons stay separate.
                  Use Undo to take a change back.
                </p>
                <details className="scenes">
                  <summary>Start from a scene</summary>
                  {[
                    [0, 'Changed map'],
                    [12, 'Diverging routes'],
                    [13, 'Merge conflict'],
                    [21, 'Teammate ahead'],
                    [1, 'Empty folder'],
                  ].map(([i, label]) => (
                    <button
                      className="sceneBtn"
                      key={i}
                      disabled={drafting}
                      onClick={() =>
                        replace({ ...initial(), r: missions[i].setup() })
                      }
                    >
                      {label}
                      <CaretRight />
                    </button>
                  ))}
                  <button
                    className="secondary"
                    disabled={drafting}
                    onClick={() => replace({ ...initial(), r: seed() })}
                  >
                    <ArrowClockwise />
                    Reset sandbox
                  </button>
                </details>
              </>
            ) : (
              <>
                {done ? (
                  <div className="doneLabel">
                    <CheckCircle weight="fill" />
                    {last
                      ? lesson.mission
                        ? 'Exercise complete'
                        : 'Lesson complete'
                      : 'Step complete'}
                  </div>
                ) : (
                  <div className="eyebrow">
                    {step.choices
                      ? 'Your turn'
                      : step.cmd
                        ? 'In the terminal'
                        : step.editor
                          ? 'In the editor'
                          : begin
                            ? 'Run the program'
                            : 'Getting started'}
                  </div>
                )}
                <h1 tabIndex="-1" ref={title}>
                  {heading}
                </h1>
                {!done && lesson.story && p.i === 0 && (
                  <p className="scenario">{lesson.story}</p>
                )}
                {done ? (
                  <>
                    <p className="result" role="status">
                      {step.why}
                    </p>
                    {session.line && /^\s*\$\s+/.test(p.answers[p.i]) && (
                      <p className="promptNote">
                        The terminal supplies the $ prompt. Next time type just
                        the command.
                      </p>
                    )}
                    {last && lesson.mission && (
                      <Checkpoint n={lesson.mission - 1} />
                    )}
                    <button className="goButton" onClick={advance}>
                      {last
                        ? next
                          ? 'Next · ' + next.title
                          : 'Explore the sandbox'
                        : 'Continue'}
                      <ArrowRight weight="bold" />
                    </button>
                    {last && lesson.mission && !p.recall && (
                      <button
                        className="secondary"
                        onClick={() => restart(true)}
                      >
                        <ArrowClockwise />
                        Try from memory
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <p>
                      {p.recall && step.cmd
                        ? 'Try the command from memory. Use Hint if you need a reminder.'
                        : step.body}
                    </p>
                    {question ? (
                      <div className="choices">
                        {question.map((opt, i) => (
                          <button
                            key={i}
                            className={wrong === i ? 'wrong' : ''}
                            onClick={() => submit(i)}
                          >
                            {opt}
                            <CaretRight />
                          </button>
                        ))}
                      </div>
                    ) : step.cmd ? (
                      <>
                        {!recall || hint === 2 ? (
                          <div className="example">
                            <span>
                              {step.cmd.startsWith('git commit')
                                ? 'Example · write your own message'
                                : 'Type this command'}
                            </span>
                            <code>{step.cmd}</code>
                          </div>
                        ) : (
                          <>
                            {hint === 1 && (
                              <p className="clue">{step.recall || step.body}</p>
                            )}
                            <button
                              className="secondary"
                              onClick={() => {
                                help(hint + 1)
                                document
                                  .getElementById('singleCommand')
                                  ?.focus({ preventScroll: true })
                              }}
                            >
                              <Lightbulb />
                              {hint ? 'Show example' : 'Hint'}
                            </button>
                          </>
                        )}
                      </>
                    ) : step.editor ? (
                      <div className="targetFile">
                        <FileText />
                        {step.editor}
                      </div>
                    ) : (
                      !begin && (
                        <button className="goButton" onClick={() => submit('')}>
                          {step.button}
                          <ArrowRight />
                        </button>
                      )
                    )}
                  </>
                )}
              </>
            )}
            {error && modal !== 'new' && (
              <p role="alert" className="correction">
                {error}
              </p>
            )}
            {notice && (
              <p className="inspectNotice" role="status">
                {notice}
              </p>
            )}
            {first && <Booth />}
            {lesson.mission > 0 && p.i === 0 && !done && (
              <Scene world={Math.floor((lesson.mission - 1) / 5)} />
            )}
          </section>
          <div className="tools">
            <Editor
              {...{
                r,
                paths,
                name,
                step,
                done,
                submit,
                free,
                output,
                begin,
                clear,
                markDirty,
              }}
              select={pick}
              changed={done && session.before?.work[name] !== r.work[name]}
              newFile={() => {
                rename('')
                clear()
                open('new')
              }}
            />
            {terminal && (
              <Console
                r={r}
                lines={lines}
                run={run}
                guide={() => open('guide')}
                clear={clear}
                ready={!!ready || free}
                python={python}
                lesson={lesson}
              />
            )}
          </div>
          {active && (
            <GitState
              key={p.i + '-' + done}
              lesson={lesson}
              session={{ r, before: trial ? session.r : session.before }}
              step={step}
              done={done || !!trial || free}
              name={name}
              free={free}
            />
          )}
        </div>
        <div className="courseFoot">
          <button
            disabled={
              drafting || (!trial && !past.length && !p.i && !done && n <= 0)
            }
            onClick={undo}
          >
            <ArrowUUpLeft />
            {!past.length && !p.i && !done && n > 0
              ? 'Previous lesson'
              : 'Undo'}
          </button>
          <button
            disabled={drafting || !future.length || !!trial}
            onClick={redo}
          >
            <ArrowUUpRight />
            Redo
          </button>
          <span>
            {!saved
              ? 'Session only · Storage unavailable'
              : free
                ? 'Free practice · Stored on this device'
                : lesson.mission
                  ? 'Each exercise starts with a prepared project.'
                  : 'Practice only · No files leave your browser.'}
          </span>
        </div>
      </main>
      {modal === 'lessons' && (
        <CourseMenu lesson={lesson} close={close} restart={() => restart()} />
      )}
      {modal === 'guide' && (
        <Dialog title="Field guide" close={close}>
          <Guide />
        </Dialog>
      )}
      {modal === 'new' && (
        <Dialog
          title="New file"
          close={() => {
            clear()
            close()
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (newName.trim() in r.work) {
                warn('That file already exists.')
                return
              }
              submit('', newName.trim())
            }}
          >
            <label>
              Filename
              <input
                autoFocus
                value={newName}
                onChange={(e) => rename(e.target.value)}
                placeholder="notes.txt"
              />
            </label>
            {error && <p className="correction">{error}</p>}
            <button className="goButton">Create file</button>
          </form>
        </Dialog>
      )}
    </div>
  )
}
export default function School({ route }) {
  const path = route || read('last', 'start')
  const lesson =
    path === 'sandbox'
      ? sandbox
      : lessons.find((l) => l.id === path) || lessons[0]
  return <Lesson key={lesson.id} lesson={lesson} />
}
