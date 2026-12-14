import React, { useState, useRef, useLayoutEffect } from 'react'
import {
  CheckCircle,
  FolderOpen,
  GitBranch,
  GitCommit,
  Stack,
  Terminal,
  FileText,
  CaretDown,
} from '@phosphor-icons/react'
import { Graph, layout } from './Board'
import { head, tree, changes, working, staged, ancestors, ignored } from './git'
import { file, total } from './firstSteps'
import { inspect } from './path'
import { Fox } from './art'

function Inspector({ r }) {
  const [value, set] = useState(''),
    [report, show] = useState('')
  return (
    <details className="askGit">
      <summary>
        <Terminal /> Inspect with Git <CaretDown />
      </summary>
      <div className="askBody">
        <span>
          Check your work without advancing. Try <code>git status</code>,{' '}
          <code>git diff</code> or <code>help</code>.
        </span>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!value.trim()) return
            const out = inspect(r, value)
            show(
              out == null
                ? 'This terminal only reads files and history. Type help for the list.'
                : '$ ' + value + '\n' + out,
            )
            if (out != null) set('')
          }}
        >
          <code>$</code>
          <input
            aria-label="Inspect repository"
            autoCapitalize="off"
            spellCheck={false}
            autoComplete="off"
            value={value}
            onChange={(e) => set(e.target.value)}
          />
          <button>Run</button>
        </form>
        {report && <pre role="status">{report}</pre>}
      </div>
    </details>
  )
}

function History({ r, python, mission }) {
  const [chosen, select] = useState(null)
  const tip = head(r)
  const track = useRef()
  useLayoutEffect(() => {
    const row = track.current
    if (row) row.scrollLeft = row.scrollWidth
  }, [tip])
  if (!tip)
    return (
      <div className="historyPane">
        <div className="spaceHead">
          <GitCommit />
          Commit history<span>0 versions</span>
        </div>
        <div className="legendLine">Your first commit will add a dot here.</div>
      </div>
    )
  const c = r.commits[chosen]
  const showGraph = mission >= 6
  const ids = ancestors(r, tip).reverse()
  const multi = showGraph && layout(r).rows > 1
  return (
    <div className="historyPane">
      <div className="spaceHead">
        <GitCommit />
        Commit history
        <span>
          {showGraph
            ? 'Select a dot'
            : ids.length === 1
              ? '1 version'
              : ids.length + ' versions'}
        </span>
      </div>
      {showGraph ? (
        <div className={multi ? 'forked' : 'straight'}>
          <Graph
            r={r}
            teaching
            open={({ id }) => select(id === chosen ? null : id)}
          />
        </div>
      ) : (
        <div ref={track} className="simpleLine">
          {ids.map((id, i) => (
            <button
              key={id}
              className={tip === id ? 'atTip' : ''}
              aria-label={'Inspect ' + r.commits[id].msg}
              aria-pressed={chosen === id}
              onClick={() => select(id === chosen ? null : id)}
            >
              {id === tip && <Fox />}
              <i />
              <strong>
                {python
                  ? '₹' + tree(r, id)[file].split('\n')[1].slice(8)
                  : 'Version ' + (i + 1)}
              </strong>
              <span>{r.commits[id].msg}</span>
            </button>
          ))}
        </div>
      )}
      {c ? (
        <div className="pastFile">
          <strong>{c.msg}</strong>
          {python ? (
            <>
              <pre>{c.tree[file]}</pre>
              <span>
                Output {total(c.tree[file])} · Your file stays the same.
              </span>
            </>
          ) : (
            Object.entries(c.tree).map(([k, v]) => (
              <div key={k}>
                <b>{k}</b>
                <pre>{v}</pre>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="legendLine">
          {showGraph
            ? 'The fox marks HEAD, your current position. Arrows point to earlier commits.'
            : 'Each dot is a saved version. Select one to see its files.'}
        </div>
      )}
    </div>
  )
}

function fileLabel(value, python) {
  if (value === undefined) return '—'
  if (!python)
    return value.includes('<<<<<<<')
      ? 'Conflict'
      : value.replaceAll('\n', ' · ') || 'Empty file'
  return value.includes(' + ')
    ? '3 + 50'
    : '3 × ' + value.split('\n')[1].slice(8)
}
function Copies({ r, focus, previous, python, first, count }) {
  const [selected, pick] = useState(null)
  const [slot, expand] = useState(null)
  const maps = [r.work, r.index, tree(r)]
  const old = previous && [previous.work, previous.index, tree(previous)]
  const paths = [
    ...new Set([
      ...maps.flatMap(Object.keys),
      ...(old || []).flatMap(Object.keys),
    ]),
  ]
  const name = paths.includes(selected)
    ? selected
    : paths.includes(focus)
      ? focus
      : paths[0]
  if (!name) return <div className="noFiles">This folder is empty.</div>
  const labels = ['Your file', 'Staging area', 'Last commit']
  const details = ['Saved on disk', 'Next commit', 'In history']
  const icons = [FileText, Stack, GitCommit]
  return (
    <>
      <div className="pickFile">
        <FolderOpen />
        {paths.length === 1 ? (
          <code>{name}</code>
        ) : (
          <select
            aria-label="Inspect file"
            value={name}
            onChange={(e) => {
              pick(e.target.value)
              expand(null)
            }}
          >
            {paths.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
        <span>
          {r.conflicts.includes(name)
            ? 'Unresolved'
            : ignored(r, name)
              ? 'Ignored'
              : name in r.work &&
                  !(name in r.index) &&
                  !(name in tree(r)) &&
                  paths.length > 1
                ? 'Untracked'
                : null}
        </span>
      </div>
      <div
        className="repoCopies"
        style={{ gridTemplateColumns: 'repeat(' + count + ',minmax(0,1fr))' }}
      >
        {maps.slice(0, count).map((m, i) => {
          const value = m[name],
            Icon = icons[i]
          const changed = old && old[i][name] !== value
          return (
            <button
              key={i}
              className={changed ? 'freshCopy' : ''}
              aria-pressed={slot === i}
              onClick={() => expand(slot === i ? null : i)}
            >
              <span>
                <Icon />
                {labels[i]}
              </span>
              <strong>
                {value === undefined
                  ? i === 2 && !head(r)
                    ? 'No commit'
                    : i === 1 && !head(r)
                      ? 'Not staged'
                      : 'Absent'
                  : fileLabel(value, python)}
              </strong>
              <small>{changed ? 'Updated' : details[i]}</small>
            </button>
          )
        })}
      </div>
      {slot !== null && (
        <div className="peek">
          <b>
            {labels[slot]} · {name}
          </b>
          <pre>{maps[slot][name] ?? 'No copy here.'}</pre>
          {python && maps[slot][name] && (
            <span>Output {total(maps[slot][name])}</span>
          )}
        </div>
      )}
      {first && count > 1 && (
        <div className="legendLine">
          Save updates your file. Add selects a copy. Commit records that
          selection.
        </div>
      )}
    </>
  )
}

export default function Workspace({ lesson, session, step, done }) {
  const [rewind, seeBefore] = useState(false)
  const { before } = session
  const compare =
    done &&
    !step.choices &&
    before?.initialized &&
    JSON.stringify(before) !== JSON.stringify(session.r)
  const r = rewind ? before : session.r
  const previous = compare && !rewind ? before : null
  const changed = compare
    ? ['work', 'index']
        .flatMap((k) => changes(before[k], session.r[k]))
        .concat(changes(tree(before), tree(session.r)))
    : []
  const edited = working(r),
    ready = staged(r)
  const python = !lesson.mission
  const focus = python
    ? file
    : step.editor ||
      changed[0] ||
      (lesson.mission === 12 &&
        (r.work['view.txt'] ? 'view.txt' : 'gear.txt')) ||
      r.conflicts[0] ||
      step.cmd?.match(/[\w-]+\.txt|\.gitignore/)?.[0] ||
      edited[0] ||
      ready[0] ||
      'map.txt'
  const status = r.conflicts.length
    ? 'Merge conflict'
    : r.merge
      ? 'Merge in progress'
      : [
          ready.length && 'Staged',
          edited.length &&
            (edited.some((k) => k in r.index) ? 'Unstaged edits' : 'Untracked'),
        ]
          .filter(Boolean)
          .join(' + ') || 'Clean'
  const first = lesson.id === 'save' && !head(r)
  const count = first
    ? step.cmd?.startsWith('git commit')
      ? 3
      : step.cmd?.startsWith('git add')
        ? 2
        : 1
    : 3
  return (
    <aside className="repoView" aria-label="Your practice repository">
      {compare && (
        <div className="compareRow">
          <span>{rewind ? 'Before this step' : 'After this step'}</span>
          <div role="group" aria-label="Compare this action">
            <button aria-pressed={rewind} onClick={() => seeBefore(true)}>
              Before
            </button>
            <button aria-pressed={!rewind} onClick={() => seeBefore(false)}>
              After
            </button>
          </div>
        </div>
      )}
      <div className="repoTop">
        <strong>
          <GitBranch />
          {r.branch || 'Detached HEAD'}
        </strong>
        <span className={status === 'Clean' ? 'cleanState' : ''} role="status">
          {status === 'Clean' && <CheckCircle />}
          {status}
        </span>
      </div>
      <Copies
        key={focus + ':' + (session.line || '')}
        r={r}
        focus={focus}
        previous={previous}
        python={python}
        first={first}
        count={count}
      />
      {count === 3 && (
        <History r={r} python={python} mission={lesson.mission} key={head(r)} />
      )}
      {lesson.mission >= 21 && lesson.mission <= 25 && r.origin && (
        <Team r={r} step={step} />
      )}
      <Inspector key={String(rewind)} r={r} />
    </aside>
  )
}
function Team({ r, step }) {
  const name = step.cmd?.includes('scout') ? 'scout' : 'main'
  return (
    <div className="team">
      {[
        ['Local', r.branches[name]],
        ['Last fetched', r.tracking[name]],
        ['On team server', r.origin[name]],
      ].map(([k, id]) => (
        <div key={k}>
          {k}
          <strong>{r.commits[id]?.msg || 'Empty'}</strong>
        </div>
      ))}
    </div>
  )
}
