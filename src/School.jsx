import React, { useEffect, useState, useRef, useLayoutEffect } from 'react'
import {
  List,
  ArrowLeft,
  ArrowRight,
  Play,
  CheckCircle,
  ArrowClockwise,
  FilePy,
  FileText,
  Terminal,
  Lightbulb,
  X,
  CaretRight,
  Cloud,
  Desktop,
  MapTrifold,
} from '@phosphor-icons/react'
import { Fox } from './art'
import Workspace from './Workspace'
import { IconBtn } from './Board'
import { head, ancestors } from './git'
import { file } from './firstSteps'
import {
  lessons,
  groups,
  journey,
  attempt,
  key,
  inspect,
  stepsFor,
} from './path'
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
function Python({ code, output }) {
  const [, price, calc] = code.split('\n')
  return (
    <div className="python">
      <div className="pyName">
        <FilePy size={21} weight="duotone" />
        {file}
      </div>
      <pre>
        <span>
          <i>1</i>tickets <em>=</em> <b>3</b>
        </span>
        <span>
          <i>2</i>price <em>=</em> <b>{price.slice(-2)}</b>
        </span>
        <span>
          <i>3</i>
          <strong>print</strong>(tickets{' '}
          <em>{calc.includes('*') ? '*' : '+'}</em> price)
        </span>
      </pre>
      {output != null && (
        <div className="output">
          Output <code>{output}</code>
        </div>
      )}
    </div>
  )
}
function Remote({ r }) {
  const left = ancestors(r, head(r)).length,
    right = ancestors(r, r.origin?.main || null).length
  return (
    <div className="sharing">
      <div>
        <Desktop />
        Your computer<strong>{left} commits</strong>
      </div>
      <span>{!r.origin ? 'Separate' : right ? 'Sent →' : 'Connected'}</span>
      <div>
        <Cloud />
        Practice remote<strong>{right} commits</strong>
      </div>
    </div>
  )
}
function Evidence({ lesson, step, done, session }) {
  const { r, output } = session
  const view = done ? step.out || step.view : step.view
  if (!done && step.editor) return null
  if (lesson.id === 'save' && done && !step.cmd && !step.choices)
    return (
      <div className="python terminalIntro">
        <div className="pyName">
          <Terminal /> Practice terminal · example
        </div>
        <pre>
          <em>$ </em>git init
        </pre>
      </div>
    )
  if (view === 'code')
    return (
      <Python
        code={r.work[file]}
        output={done && step.action ? output : null}
      />
    )
  if (lesson.id === 'share' && (!step.choices || done)) return <Remote r={r} />
  if (!done || step.choices) return null
  if (step.editor) return <pre className="readout">{r.work[step.editor]}</pre>
  if (view === 'diff') {
    const old = r.index[file].split('\n'),
      now = r.work[file].split('\n')
    const idx = old.findIndex((l, i) => l !== now[i])
    return (
      <div className="difference">
        <code>− {old[idx]}</code>
        <code>+ {now[idx]}</code>
      </div>
    )
  }
  if (output) return <pre className="readout">{output}</pre>
  if (step.cmd?.startsWith('git diff'))
    return <pre className="readout">No differences.</pre>
  return null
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
            New here? Start with Python. Progress saves after each step. Return
            on this device.
          </p>
          {groups.map((title, i) => (
            <details
              key={i}
              open={Math.floor(lessons.indexOf(lesson) / 5) === i}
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
          <button className="startOver" onClick={restart}>
            <ArrowClockwise />
            Restart this lesson
          </button>
          <a className="lessonLink" href={'#lab-' + (lesson.mission || 1)}>
            <MapTrifold />
            Full workspace
            <CaretRight />
          </a>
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
function Editor({ r, step, answer, error, clear }) {
  const original = r.work[step.editor] || ''
  const [draft, edit] = useState(original)
  const area = useRef()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        answer(draft)
      }}
    >
      <div className="python editable">
        <label className="pyName" htmlFor="fileEdit">
          {step.editor === file ? <FilePy size={21} /> : <FileText size={21} />}
          {step.editor}
          <span>{draft !== original ? 'Unsaved edit' : 'Edit here'}</span>
        </label>
        <textarea
          spellCheck={false}
          ref={area}
          rows={Math.max(3, original.split('\n').length)}
          id="fileEdit"
          value={draft}
          onChange={(e) => {
            edit(e.target.value)
            clear()
          }}
          autoCorrect="off"
          autoComplete="off"
          autoCapitalize="off"
          maxLength={4000}
          onKeyDown={(e) => {
            if (
              (e.ctrlKey || e.metaKey) &&
              (e.key === 'Enter' || e.key.toLowerCase() === 's')
            ) {
              e.preventDefault()
              answer(draft)
            }
          }}
        />
      </div>
      {error && (
        <p className="correction" role="alert">
          {error}
        </p>
      )}
      <div className="commandEnd">
        <button
          type="button"
          className="secondary"
          onClick={() => {
            edit(original)
            clear()
            area.current.focus()
          }}
        >
          <ArrowClockwise />
          Reset edit
        </button>
        <button className="goButton">
          <Play weight="fill" />
          {step.button}
        </button>
      </div>
    </form>
  )
}
function Command({ step, answer, error, r, clear }) {
  const [text, edit] = useState('')
  const [hint, help] = useState(0)
  const [report, show] = useState(null)
  const input = useRef()
  useLayoutEffect(() => {
    const field = input.current
    const fit = () => {
      field.style.height = 'auto'
      field.style.height = field.scrollHeight + 'px'
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [text])
  function run(e) {
    e.preventDefault()
    const result = attempt(step, r, text)
    const out = !result.ok && inspect(r, text)
    if (!result.ok && out != null) {
      clear()
      show('$ ' + text + '\n' + out)
      edit('')
      input.current.focus()
    } else {
      show(null)
      answer(text)
      if (!result.ok) input.current.focus()
    }
  }
  const sample = !step.recall || hint === 2
  return (
    <form className="oneCommand" onSubmit={run}>
      {sample && (
        <div className="example">
          <span>
            {step.cmd.startsWith('git commit')
              ? 'Example · write your own message'
              : 'Type this command'}
          </span>
          <code>{step.cmd}</code>
        </div>
      )}
      {!sample && hint === 1 && <p className="clue">{step.recall}</p>}
      <label htmlFor="singleCommand">
        <Terminal />
        Practice terminal
      </label>
      <div className="typeLine">
        <span aria-hidden>$</span>
        <textarea
          id="singleCommand"
          ref={input}
          spellCheck={false}
          rows={1}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          placeholder="Type here, then press Enter"
          value={text}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) run(e)
          }}
          onChange={(e) => {
            edit(e.target.value.replace(/[\r\n]+/g, ' '))
            clear()
          }}
        />
      </div>
      {error && (
        <p role="alert" className="correction">
          {text.trim() && <code className="attempted">$ {text}</code>}
          {error}
        </p>
      )}
      {report && (
        <>
          <pre className="readout" role="status">
            {report}
          </pre>
          <span className="inspectNotice">
            {step.cmd === 'git status' && /^\$ (?:\$ )?git diff/.test(report)
              ? 'Diff shows which lines changed. For a list of changed files, try git status.'
              : step.cmd === 'git diff' && /^\$ (?:\$ )?git status/.test(report)
                ? 'Status lists changed files. Use git diff to see the lines inside them.'
                : 'You checked the project. Your task is still open.'}
          </span>
        </>
      )}
      <div className="commandEnd">
        {!sample ? (
          <button
            className="secondary"
            type="button"
            onClick={() => {
              help(hint + 1)
              input.current.focus()
            }}
          >
            <Lightbulb />
            {hint ? 'Show example' : 'Hint'}
          </button>
        ) : (
          <span className="instruction">Leave out the $ sign.</span>
        )}
        <button className="goButton">
          <Play weight="fill" /> Run command
        </button>
      </div>
    </form>
  )
}
function resultTitle(cmd) {
  if (cmd.startsWith('git status')) return 'What Git sees'
  if (cmd.startsWith('git diff')) return 'Compare the two versions'
  if (cmd.startsWith('git commit')) return 'A version is saved'
  if (cmd.startsWith('git add ')) return 'Ready for the next commit'
  if (cmd.startsWith('git init')) return 'Git is ready in this folder'
  if (cmd.startsWith('git log')) return 'Your saved versions'
  if (cmd.startsWith('git push')) return 'Your work is shared'
  if (cmd.startsWith('git switch') || cmd.startsWith('git branch'))
    return 'Where are you now?'
  if (/^(git (show|reflog|blame|remote -v)|cat )/.test(cmd))
    return 'What did you find?'
  return 'What changed?'
}
function Lesson({ lesson }) {
  const [start] = useState(() => startingPoint(lesson)),
    [p, show] = useState(() => restore(lesson, start)),
    [menu, open] = useState(false),
    [restartCount, resetInputs] = useState(0),
    [error, warn] = useState(''),
    [wrong, miss] = useState(null),
    [saved, persist] = useState(true)
  const title = useRef(null),
    mounted = useRef(false)
  const n = lessons.indexOf(lesson),
    steps = stepsFor(lesson, p.answers),
    step = steps[p.i],
    done = p.answers.length > p.i,
    last = p.i === steps.length - 1
  const session = journey(lesson, p.answers, start),
    next = lessons[n + 1]
  const ordinal = lesson.mission
    ? 'Exercise ' + lesson.mission + ' of ' + (lessons.length - 5)
    : 'Lesson ' + (n + 1) + ' of 5'

  useEffect(() => {
    persist(store(lesson.id, p) && store('last', lesson.id))
    if (last && done) {
      store('done-' + lesson.id, true)
      if (lesson.mission)
        try {
          const k = 'git-trails:v1wins'
          const won = JSON.parse(localStorage.getItem(k) || '[]')
          if (!won.includes(lesson.mission - 1))
            localStorage.setItem(
              k,
              JSON.stringify([...won, lesson.mission - 1]),
            )
        } catch {}
    }
    document.title = lesson.title + ' · Git Trails'
    if (mounted.current) {
      const primary = done
        ? document.querySelector('.sheet .goButton')
        : document.getElementById('singleCommand')
      const target =
        primary && (done || innerWidth > 760) ? primary : title.current
      target?.focus({ preventScroll: true })
    }
    mounted.current = true
    window.scrollTo(0, 0)
  }, [p])
  function move(i, count) {
    warn('')
    miss(null)
    show({ ...p, i, answers: p.answers.slice(0, count) })
  }
  function submit(value) {
    if (done) return
    if (step.choices) {
      if (value !== step.answer) {
        miss(value)
        warn(step.oops)
        return
      }
    } else {
      const res = attempt(step, session.r, value)
      if (!res.ok) {
        warn(res.error)
        return
      }
    }
    miss(null)
    warn('')
    show({ ...p, answers: [...p.answers, value] })
  }
  function advance() {
    if (last) location.hash = next ? '#' + next.id : '#sandbox'
    else move(p.i + 1, p.i + 1)
  }
  function back() {
    if (done) move(p.i, p.i)
    else if (p.i) move(p.i - 1, p.i - 1)
    else if (n) location.hash = '#' + lessons[n - 1].id
  }
  const active = session.r.initialized
  const heading = done
    ? step.choices
      ? 'That’s right.'
      : step.cmd
        ? resultTitle(step.cmd)
        : step.editor
          ? step.button === 'Save & run'
            ? 'Saved and tested'
            : 'File saved'
          : step.button.includes('Run')
            ? 'Your result'
            : 'Meet the terminal'
    : step.title
  return (
    <div className="school">
      <header>
        <div className="mast">
          <a href="#start" className="brand">
            <img src="./mark.svg" alt="" />
            Git Trails
          </a>
          <button onClick={() => open(true)}>
            <List />
            Lessons
          </button>
        </div>
      </header>
      <main className={active ? 'lessonPage inRepo' : 'lessonPage'}>
        <div className="courseTrack">
          <span>{ordinal}</span>
          <strong>{lesson.title}</strong>
          <small>
            Step {p.i + 1} of {steps.length}
          </small>
        </div>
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
        <div className="lessonGrid">
          <section className="sheet" key={`${restartCount}-${p.i}-${done}`}>
            <div className="introText">
              <div>
                {!done && lesson.story && p.i === 0 && (
                  <p className="scenario">{lesson.story}</p>
                )}
                {done && (
                  <div className="doneLabel">
                    <CheckCircle weight="fill" />
                    {last
                      ? lesson.mission
                        ? 'Exercise complete'
                        : 'Lesson complete'
                      : 'Step complete'}
                  </div>
                )}
                <h1 tabIndex="-1" ref={title}>
                  {heading}
                </h1>
                {!done && (
                  <p>
                    {p.recall && step.cmd
                      ? 'Try the command from memory. Use Hint if you need a reminder.'
                      : step.body}
                  </p>
                )}
              </div>
              {!done && n === 0 && p.i === 0 && <Booth />}
            </div>
            {done && session.line && (
              <code className="ran">$ {session.line}</code>
            )}
            {done && session.line && /^\s*\$\s+/.test(p.answers[p.i]) && (
              <p className="promptNote">
                The terminal supplies the $ prompt. We left it out for you. In a
                real terminal, type only the command after it.
              </p>
            )}
            <Evidence {...{ step, lesson, session, done }} />
            {done ? (
              <>
                <p className="result" role="status">
                  {step.why}
                </p>
                <div className="actionRow">
                  {last && lesson.mission && !p.recall && (
                    <button
                      className="secondary"
                      onClick={() => show({ ...initial(), recall: true })}
                    >
                      <ArrowClockwise />
                      Try from memory
                    </button>
                  )}
                  <button className="goButton" onClick={advance}>
                    {last
                      ? next
                        ? 'Next · ' + next.title
                        : 'Explore the sandbox'
                      : 'Continue'}
                    <ArrowRight weight="bold" />
                  </button>
                </div>
              </>
            ) : step.choices ? (
              <div className="choices">
                {step.choices.map((opt, i) => (
                  <button
                    key={i}
                    className={wrong === i ? 'wrong' : ''}
                    onClick={() => submit(i)}
                  >
                    {opt}
                    <CaretRight />
                  </button>
                ))}
                {error && (
                  <p className="correction" role="alert">
                    {error}
                  </p>
                )}
              </div>
            ) : step.editor ? (
              <Editor
                clear={() => warn('')}
                r={session.r}
                step={step}
                answer={submit}
                error={error}
              />
            ) : step.cmd ? (
              <Command
                step={p.recall ? { ...step, recall: step.body } : step}
                r={session.r}
                clear={() => warn('')}
                answer={submit}
                error={error}
              />
            ) : (
              <div className="actionRow">
                <button className="goButton" onClick={() => submit('')}>
                  {step.button.includes('Run') && <Play weight="fill" />}
                  {step.button}
                  {!step.button.includes('Run') && <ArrowRight />}
                </button>
              </div>
            )}
          </section>
          {active && (
            <Workspace
              key={p.i + '-' + done}
              session={session}
              step={step}
              lesson={lesson}
              done={done}
            />
          )}
        </div>
        <div className="courseFoot">
          {p.i > 0 || n > 0 || done ? (
            <button onClick={back}>
              <ArrowLeft />
              Back
            </button>
          ) : (
            <span />
          )}
          {!saved ? (
            <span>Session only · Storage unavailable</span>
          ) : lesson.mission ? (
            <a href={'#lab-' + lesson.id}>
              Open full workspace <ArrowRight />
            </a>
          ) : (
            <span>In-browser practice · No installation or account needed</span>
          )}
        </div>
      </main>
      {menu && (
        <CourseMenu
          close={() => open(false)}
          lesson={lesson}
          restart={() => {
            open(false)
            warn('')
            miss(null)
            resetInputs((count) => count + 1)
            show(initial())
          }}
        />
      )}
    </div>
  )
}
export default function School({ route }) {
  const path = route || read('last', 'start')
  const lesson = lessons.find((l) => l.id === path) || lessons[0]
  return <Lesson key={lesson.id} lesson={lesson} />
}
