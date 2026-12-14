import React, { useEffect, useState, useRef, useLayoutEffect } from 'react'
import {
  List,
  ArrowLeft,
  ArrowRight,
  Play,
  CheckCircle,
  ArrowClockwise,
  FilePy,
  Terminal,
  Lightbulb,
  X,
  GitCommit,
  Check,
  CaretRight,
  FolderOpen,
  Cloud,
  Desktop,
  MapTrifold,
} from '@phosphor-icons/react'
import { Fox } from './art'
import { Graph, IconBtn } from './Board'
import { head, tree, changes, ancestors } from './git'
import { file, total } from './firstSteps'
import { lessons, groups, journey, attempt, key } from './path'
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
function restore(lesson) {
  const p = read(lesson.id, initial())
  try {
    if (!lesson.steps[p.i] || ![p.i, p.i + 1].includes(p.answers.length))
      return initial()
    journey(lesson, p.answers)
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
function Versions({ r }) {
  const [selected, select] = useState(head(r))
  const history = ancestors(r, head(r))
  return (
    <div className="versions">
      {history.map((id) => (
        <button
          key={id}
          aria-pressed={selected === id}
          onClick={() => select(id)}
        >
          <GitCommit />
          {history.length > 1 && <code>{id}</code>}
          <span>{r.commits[id].msg}</span>
        </button>
      ))}
      <div className="versionText">
        {file} <code>{tree(r, selected)[file]?.split('\n')[1]}</code>
        <strong>Output {total(tree(r, selected)[file])}</strong>
      </div>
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
function Snapshot({ r }) {
  return (
    <div className="selectedFile">
      <span>{file} on disk</span>
      <code>{r.work[file].split('\n')[1]}</code>
      <span>Selected for the next version</span>
      <code>{r.index[file].split('\n')[1]}</code>
    </div>
  )
}
function Evidence({ lesson, step, done, session }) {
  const { r, output, before, line } = session
  const view = done ? step.out || step.view : step.view
  if (view === 'code')
    return <Python code={r.work[file]} output={done ? output : null} />
  if (view === 'select') return <Snapshot r={r} />
  if (view === 'remote') return <Remote r={r} />
  if (view === 'history') return <Versions r={r} />
  if (view === 'folder')
    return (
      <div className="folder">
        <FolderOpen size={24} />
        fest / tickets.py<span>0 saved versions</span>
      </div>
    )
  if (view === 'diff')
    return (
      <div className="difference">
        <code>− {r.index[file].split('\n')[2]}</code>
        <code>+ {r.work[file].split('\n')[2]}</code>
      </div>
    )
  if (!done || step.choices) return null
  if ([1, 4, 19].includes(lesson.mission))
    return (
      <>
        {output && /^git (status|diff)/.test(line) && (
          <pre className="readout">{output}</pre>
        )}
        <div className="selectedFile">
          {[
            ['map.txt on disk', r.work],
            ['Selected for next commit', r.index],
            ['Latest commit', tree(r)],
          ].map(([name, files]) => (
            <React.Fragment key={name}>
              <span>{name}</span>
              <code>{files['map.txt']}</code>
            </React.Fragment>
          ))}
        </div>
      </>
    )
  if (
    output &&
    (!lesson.mission ||
      /^(git (status|log|diff|show|reflog|blame|remote -v|bisect)|cat )/.test(
        line,
      ))
  )
    return <pre className="readout">{output}</pre>
  if (!lesson.mission) return null
  if (r.conflicts.length)
    return <pre className="readout">{r.work[r.conflicts[0]]}</pre>
  if (lesson.mission >= 21 && lesson.mission <= 25 && r.origin) {
    const name = step.cmd.includes('scout') ? 'scout' : 'main'
    return (
      <div className="selectedFile">
        {[
          ['Your branch', r.branches[name]],
          ['Last known remote', r.tracking[name]],
          ['Team branch', r.origin[name]],
        ].map(([title, id]) => (
          <React.Fragment key={title}>
            <span>{title}</span>
            <code>{id ? r.commits[id].msg : 'Empty'}</code>
          </React.Fragment>
        ))}
      </div>
    )
  }
  if (
    /^git (branch|switch|merge|rebase|cherry-pick|tag)\b/.test(line) ||
    (step.cmd.startsWith('git commit') && [7, 13, 30].includes(lesson.mission))
  )
    return <BranchPicture r={r} lesson={lesson} />
  const rows = []
  const compare = (label, a, b) => {
    for (const k of changes(a, b))
      rows.push([label + ' · ' + k, b[k] ?? 'Removed'])
  }
  compare('File', before.work, r.work)
  compare('Selected', before.index, r.index)
  if (head(r) !== head(before))
    rows.push(['Saved version', r.commits[head(r)]?.msg])
  if (!rows.length)
    return output ? <pre className="readout">{output}</pre> : null
  return (
    <div className="selectedFile">
      {rows.map(([title, v]) => (
        <React.Fragment key={title}>
          <span>{title}</span>
          <code>{v}</code>
        </React.Fragment>
      ))}
    </div>
  )
}
function BranchPicture({ r, lesson }) {
  const [selected, select] = useState(null)
  const c = r.commits[selected]
  const entries = Object.entries(r.branches).filter(
    ([k]) => k !== 'scout' || [12, 13, 14, 15, 26].includes(lesson.mission),
  )
  const visible = { ...r, branches: Object.fromEntries(entries) }
  const labels = entries.map(([k, v]) => [
    k + (k === r.branch ? ' · current' : ''),
    r.commits[v].msg,
  ])
  if (!r.branch) labels.push(['Current position', r.commits[head(r)].msg])
  for (const [tag, id] of Object.entries(r.tags))
    labels.push(['Tag ' + tag, r.commits[id].msg])
  return (
    <>
      <div className="selectedFile">
        {labels.map(([k, v]) => (
          <React.Fragment key={k}>
            <span>{k}</span>
            <code>{v}</code>
          </React.Fragment>
        ))}
      </div>
      <details className="simpleGraph">
        <summary>See how the versions connect</summary>
        <Graph r={visible} open={({ id }) => select(id)} teaching />
        <p>
          {c
            ? c.id + ' · ' + c.msg + ' · ' + Object.keys(c.tree).join(', ')
            : 'The fox marks your position (HEAD). Arrows point to earlier versions. Select a dot to inspect it.'}
        </p>
      </details>
    </>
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
            New here? Start with Python. You can pause after any step and return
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
function Command({ step, answer, error }) {
  const [text, edit] = useState(step.recall ? '' : step.cmd)
  const [hint, help] = useState(false)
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
  return (
    <form
      className="oneCommand"
      onSubmit={(e) => {
        e.preventDefault()
        answer(text)
      }}
    >
      <label htmlFor="singleCommand">
        <Terminal weight="bold" />
        {step.recall ? 'Type a command' : 'Practice terminal'}
      </label>
      <div>
        <span aria-hidden>$</span>
        <textarea
          rows={1}
          wrap="soft"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              answer(text)
            }
          }}
          id="singleCommand"
          ref={input}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck="false"
          placeholder="Type your command here"
          value={text}
          onChange={(e) => edit(e.target.value.replace(/[\r\n]+/g, ' '))}
        />
      </div>
      {error && (
        <p className="correction" role="alert">
          {error}
        </p>
      )}
      {hint && <p className="clue">{step.recall}</p>}
      <div className="commandEnd">
        {step.recall && !hint ? (
          <button
            className="secondary"
            type="button"
            onClick={() => help(true)}
          >
            <Lightbulb />
            Hint
          </button>
        ) : hint || text !== step.cmd ? (
          <button
            className="secondary"
            type="button"
            onClick={() => {
              edit(step.cmd)
              input.current.focus()
            }}
          >
            {step.recall ? 'Fill in example' : 'Restore example'}
          </button>
        ) : (
          <span className="instruction">
            Ready to run. Press Enter or use the button.
          </span>
        )}
        <button className="goButton">
          <Play weight="fill" />
          Run command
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
  const [p, show] = useState(() => restore(lesson)),
    [menu, open] = useState(false),
    [restartCount, resetInputs] = useState(0),
    [error, warn] = useState(''),
    [wrong, miss] = useState(null),
    [saved, persist] = useState(true)
  const title = useRef(null),
    mounted = useRef(false)
  const n = lessons.indexOf(lesson),
    step = lesson.steps[p.i],
    done = p.answers.length > p.i,
    last = p.i === lesson.steps.length - 1
  const session = journey(lesson, p.answers),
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
    if (mounted.current) title.current?.focus({ preventScroll: true })
    mounted.current = true
    window.scrollTo(0, 0)
  }, [p])
  function move(i, count) {
    warn('')
    miss(null)
    show({ i, answers: p.answers.slice(0, count) })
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
  const heading = done
    ? step.choices
      ? 'That’s right.'
      : step.cmd
        ? resultTitle(step.cmd)
        : step.button.includes('Run')
          ? 'Your result'
          : step.button.startsWith('See how')
            ? 'Meet the terminal'
            : step.view === 'remote'
              ? 'Your connection is ready'
              : 'The file has changed'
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
      <main className="lessonPage">
        <div className="courseTrack">
          <span>{ordinal}</span>
          <strong>{lesson.title}</strong>
          <small>
            Step {p.i + 1} of {lesson.steps.length}
          </small>
        </div>
        <div className="courseProgress">
          {lesson.steps.map((s, i) => (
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
                  {p.recall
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
          ) : step.cmd ? (
            <Command
              step={p.recall ? { ...step, recall: step.body } : step}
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
