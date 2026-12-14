import React, { useRef, useState, useEffect, useLayoutEffect } from 'react'
import {
  FileText,
  FilePy,
  FolderOpen,
  GitBranch,
  GitCommit,
  Stack,
  Cloud,
  Terminal,
  FloppyDisk,
  Play,
  ArrowClockwise,
  ArrowElbowDownLeft,
  ArrowsOutSimple,
  ArrowsInSimple,
  Trash,
  Plus,
  X,
  CaretRight,
  Eye,
  Package,
  CheckCircle,
  BookOpen,
} from '@phosphor-icons/react'
import {
  head,
  tree,
  changes,
  working,
  staged,
  ancestors,
  ignored,
  supported,
  shell,
} from './git'
import { file, total } from './firstSteps'
import { Graph, IconBtn, layout } from './Board'

export function Dialog({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div>
        <div className="dialogHead between">
          <h2>{title}</h2>
          <IconBtn label="Close" onClick={close}>
            <X />
          </IconBtn>
        </div>
        <div className="dialogBody">{children}</div>
      </div>
    </dialog>
  )
}

const explainCopy = [
  'Save writes the text in your editor to this file. Git can see the saved text even before you stage it.',
  'Git add copies the saved file here. If you edit the file again, this copy stays as it was until you stage another change.',
  'Git commit records the staged files in local history. Open a commit below to see the whole project at that point.',
  'Git push sends commits to the team repository. Edits on disk and staged changes stay on your computer.',
]
function copies(r) {
  return [r.work, r.index, tree(r), tree(r, r.origin?.[r.branch] || null)]
}
export function projectFiles(r, before, step, lesson) {
  const maps = copies(r)
  const paths = [
    ...new Set([...maps.flatMap(Object.keys), step?.editor].filter(Boolean)),
  ]
  const moved = before
    ? maps.flatMap((m, i) => changes(copies(before)[i], m))
    : []
  const preferred = [
    step?.editor,
    !lesson.mission && lesson.id !== 'sandbox' && file,
    lesson.mission === 12 && (r.work['view.txt'] ? 'view.txt' : 'gear.txt'),
    lesson.mission === 22 && 'sky.txt',
    ...r.conflicts,
    ...moved,
    step?.cmd?.match(/[\w-]+\.txt|\.gitignore/)?.[0],
    ...working(r),
    ...staged(r),
    'map.txt',
  ]
  return { paths, focus: preferred.find((k) => paths.includes(k)) || paths[0] }
}
const FileIcon = ({ name }) =>
  name?.endsWith('.py') ? <FilePy /> : <FileText />
export function Editor({
  r,
  paths,
  name,
  select,
  step,
  done,
  submit,
  free,
  newFile,
  output,
  begin,
  clear,
  changed,
  markDirty,
}) {
  const [folder, toggle] = useState(false)
  const edit = !done && step.editor === name && !!name
  const editable = free || edit
  const original = r.work[name] ?? ''
  const [draft, set] = useState(original)
  const input = useRef()
  const dirty = editable && draft !== original
  useLayoutEffect(() => {
    set(original)
    markDirty(false)
  }, [original, name, done, step])
  function save() {
    if (editable && name) submit(draft, name)
  }
  const value = editable ? draft : original
  const lineNos = Array.from(
    { length: value.split('\n').length },
    (_, i) => i + 1,
  ).join('\n')
  return (
    <section
      className={'editPane pane' + (edit ? ' attention' : '')}
      aria-label="File editor"
    >
      <div className="tabs">
        {(paths.length > 1 || free) && (
          <IconBtn
            label="Explorer"
            aria-expanded={folder}
            onClick={() => toggle(!folder)}
          >
            <FolderOpen />
          </IconBtn>
        )}
        <div
          className="tabScroll"
          ref={(node) => {
            if (node) {
              const tab = node.querySelector('[aria-pressed=true]')
              if (tab && tab.offsetLeft < node.scrollLeft)
                node.scrollLeft = tab.offsetLeft
              else if (
                tab &&
                tab.offsetLeft + tab.offsetWidth >
                  node.scrollLeft + node.clientWidth
              )
                node.scrollLeft =
                  tab.offsetLeft + tab.offsetWidth - node.clientWidth
            }
          }}
        >
          {paths.map((k) => (
            <button
              key={k}
              aria-pressed={name === k}
              className="fileTab"
              onClick={() => {
                select(k)
                toggle(false)
              }}
              disabled={dirty && k !== name}
            >
              <FileIcon name={k} />
              {k}
              {name === k && dirty && <span className="unsaved">•</span>}
            </button>
          ))}
          {!paths.length && <span>Project folder</span>}
        </div>
        {free && (
          <IconBtn disabled={dirty} label="New file" onClick={newFile}>
            <Plus />
          </IconBtn>
        )}
      </div>
      {folder && (
        <div className="tree">
          {paths.map((k) => (
            <button
              key={k}
              disabled={dirty && k !== name}
              onClick={() => {
                select(k)
                toggle(false)
              }}
            >
              <FileIcon name={k} />
              {k}
              <small>
                {r.conflicts.includes(k)
                  ? 'Conflict'
                  : ignored(r, k)
                    ? 'Ignored'
                    : !(k in r.work)
                      ? 'Absent'
                      : working(r).includes(k)
                        ? 'Edited'
                        : staged(r).includes(k)
                          ? 'Staged'
                          : ''}
              </small>
            </button>
          ))}
        </div>
      )}
      {name ? (
        <div
          className={
            'codeBox' +
            (editable ? ' writing' : '') +
            (changed ? ' refreshed' : '')
          }
        >
          <pre aria-hidden="true" className="nums">
            {lineNos}
          </pre>
          {editable ? (
            <textarea
              id="fileEdit"
              aria-label={'Edit ' + name}
              ref={input}
              rows={Math.min(8, Math.max(3, value.split('\n').length))}
              wrap="off"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              autoComplete="off"
              maxLength={4000}
              value={value}
              onScroll={(e) => {
                e.target.previousElementSibling.scrollTop = e.target.scrollTop
              }}
              onChange={(e) => {
                set(e.target.value)
                markDirty(e.target.value !== original)
                clear()
              }}
              onKeyDown={(e) => {
                if (
                  (e.ctrlKey || e.metaKey) &&
                  ['s', 'enter'].includes(e.key.toLowerCase())
                ) {
                  e.preventDefault()
                  save()
                }
              }}
            />
          ) : (
            <pre className="source">
              {!(name in r.work)
                ? 'Not in this folder'
                : value
                  ? value
                      .split(/(\bprint\b|\b\d+\b|<<<<<<<.*|=======|>>>>>>>.*)/g)
                      .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))
                  : 'Empty file'}
            </pre>
          )}
        </div>
      ) : (
        <p className="emptyFolder">
          {free
            ? 'Choose New file (+) or type a command.'
            : 'This folder is empty. Follow the task to get started.'}
        </p>
      )}
      <div className="editFoot">
        {editable && name ? (
          <>
            <button
              className="secondary"
              onClick={() => {
                set(original)
                markDirty(false)
                clear()
                input.current.focus()
              }}
            >
              <ArrowClockwise /> Reset edit
            </button>
            <button className="goButton saveFile" onClick={save}>
              <FloppyDisk />
              {free ? 'Save file' : step.button}
            </button>
          </>
        ) : begin ? (
          <button className="goButton runFile" onClick={() => submit('')}>
            <Play weight="fill" />
            {step.button}
          </button>
        ) : output != null && name === file ? (
          <div className="output">
            Output <code>{output}</code>
          </div>
        ) : (
          <span>
            {dirty
              ? 'Unsaved edit'
              : name && name in r.work
                ? 'Saved on disk'
                : 'No local copy'}
          </span>
        )}
        {name && !editable && !begin && (
          <span className="readonly">
            <Eye />
            Preview
          </span>
        )}
      </div>
    </section>
  )
}

export function Console({
  r,
  lines,
  run,
  guide,
  ready,
  clear,
  python,
  lesson,
}) {
  const [line, type] = useState(''),
    [cursor, set] = useState(null),
    [expanded, expand] = useState(false)
  const log = useRef(),
    input = useRef()
  useLayoutEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
  }, [lines.length, lines.at(-1)?.line, expanded])
  useEffect(() => {
    type('')
    set(null)
  }, [ready])
  function submit(e) {
    e.preventDefault()
    if (!line.trim()) return
    if (run(line.trim())) type('')
    set(null)
    input.current.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    const el = input.current
    el.style.height = 'auto'
    el.style.height = Math.min(100, el.scrollHeight) + 'px'
  }, [line, expanded])
  function keys(e) {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) return submit(e)
    if (e.key === 'Escape') expand(false)
    const commands = lines.filter((x) => x.line).map((x) => x.line)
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
      const parts = line.split(' '),
        prefix = parts.pop()
      const choices = !parts.length
        ? ['git', ...shell]
        : parts.length === 1 && parts[0] === 'git'
          ? Object.keys(supported)
          : Object.keys({ ...r.work, ...r.index, ...r.branches, ...r.tags })
      const matches = choices.filter((x) => x.startsWith(prefix))
      if (matches.length === 1) {
        e.preventDefault()
        type([...parts, matches[0]].join(' ') + ' ')
      }
    }
    if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault()
      run('clear')
    }
  }
  return (
    <section
      className={'terminal' + (expanded ? ' expanded' : '')}
      aria-label="Terminal"
    >
      <div className="termbar">
        <Terminal />
        <strong>Terminal</strong>
        <span>~/{python ? 'tickets' : 'trails'}</span>
        <IconBtn label="Command reference" onClick={guide}>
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
      <div className="history" ref={log} role="log" tabIndex={0}>
        {!lines.length && (
          <p>
            {!r.initialized && lesson.id === 'save'
              ? 'This is your terminal. After the $ prompt, type git init when asked.'
              : ready
                ? 'Type a command and press Enter. Leave out the $ sign.'
                : 'Try git status to check your work or type help for commands.'}
          </p>
        )}
        {lines.map(({ line, out, ok }, i) => (
          <div key={i}>
            {line && (
              <pre className="typed">
                <span>$ </span>
                {line}
              </pre>
            )}
            <pre className={ok === false ? 'errorLine' : ''}>{out}</pre>
          </div>
        ))}
      </div>
      <form onSubmit={submit} className="typeLine">
        <label htmlFor="singleCommand">$</label>
        <textarea
          id="singleCommand"
          ref={input}
          aria-label="Git command"
          rows={1}
          value={line}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          placeholder={ready ? 'Type a command' : 'Inspect your project'}
          onChange={(e) => {
            type(e.target.value.replace(/[\r\n]+/g, ' '))
            clear()
          }}
          onKeyDown={keys}
        />
        <button aria-label="Run command" title="Run command">
          <ArrowElbowDownLeft weight="bold" />
        </button>
      </form>
    </section>
  )
}

function History({ r, graph, open }) {
  const ids = ancestors(r, head(r)).reverse()
  return (
    <div className="historyPane">
      <div className="spaceHead">
        <GitCommit />
        Commit history {!graph && <small>Oldest first</small>}
      </div>
      {graph ? (
        <div className={layout(r).rows > 1 ? 'forked' : 'straight'}>
          <Graph r={r} open={({ id }) => open({ id })} />
        </div>
      ) : (
        <div className="simpleLine">
          {ids.map((id) => (
            <button
              key={id}
              className={id === head(r) ? 'atTip' : ''}
              onClick={() => open({ id })}
            >
              <i />
              <span>{r.commits[id].msg}</span>
              <code>{id}</code>
              <CaretRight />
            </button>
          ))}
          {!ids.length && <p>Your first commit will appear here.</p>}
        </div>
      )}
      {ids.length > 0 && (
        <p className="legendLine">
          {graph
            ? 'The fox marks HEAD, your current position. Arrows point to earlier commits.'
            : 'Select a commit to see the files it saved.'}
        </p>
      )}
    </div>
  )
}

export function GitState({ lesson, session, step, done, name, free }) {
  const { r, before } = session
  const [peek, show] = useState(null)
  const python = !lesson.mission && !free
  const graph = free || lesson.mission >= 6
  const remote = r.origin
  const branch = r.branch || 'main'
  const first = lesson.id === 'save' && !head(r)
  const count = first
    ? step.cmd?.startsWith('git commit')
      ? 3
      : step.cmd?.startsWith('git add')
        ? 2
        : 1
    : remote
      ? 4
      : 3
  const status = r.conflicts.length
    ? 'Merge conflict'
    : r.merge
      ? 'Merging'
      : [
          staged(r).length && 'Staged',
          working(r).length &&
            (working(r).some((k) => k in r.index)
              ? 'Unstaged edits'
              : 'Untracked'),
        ]
          .filter(Boolean)
          .join(' + ') || 'Clean'
  const maps = copies(r),
    old = before && copies(before)
  const labels = ['File', 'Staged', 'Committed', python ? 'Pushed' : 'Remote']
  const icons = [FileText, Stack, GitCommit, Cloud]
  const descriptions = [
    'Saved on disk',
    r.conflicts.includes(name)
      ? 'Needs resolution'
      : head(r) && maps[1][name] === maps[2][name]
        ? 'Same as last commit'
        : 'Next commit',
    'Local history',
    remote?.[branch] ? (python ? 'On GitHub' : 'On team server') : 'Connected',
  ]
  const c = r.commits[peek?.id]
  const entry =
    peek?.slot === 1 && r.conflicts.includes(name)
      ? undefined
      : peek?.slot != null
        ? maps[peek.slot][name]
        : null
  return (
    <aside className="repoView pane" aria-label="Your practice repository">
      <div className="repoTop">
        <strong>
          {graph || lesson.id === 'share' ? (
            <>
              <GitBranch />
              {r.branch || 'Detached HEAD'}
            </>
          ) : (
            'Git status'
          )}
        </strong>
        <span role="status" className={status === 'Clean' ? 'cleanState' : ''}>
          {status === 'Clean' && <CheckCircle />}
          {status}
        </span>
      </div>
      {name && (
        <>
          <div className="pickFile">
            <FileIcon name={name} />
            {name}
            <small>
              {r.conflicts.includes(name)
                ? 'Unresolved'
                : ignored(r, name)
                  ? 'Ignored'
                  : 'Compare copies'}
            </small>
          </div>
          <div className="repoCopies">
            {maps.slice(0, count).map((m, i) => {
              const val = m[name],
                Icon = icons[i],
                changed =
                  done &&
                  old &&
                  (val !== old[i][name] ||
                    (i === 3 && before.origin?.[branch] !== remote?.[branch]))
              const text =
                i === 1 && r.conflicts.includes(name)
                  ? 'Unresolved'
                  : val == null
                    ? i === 2 && !head(r)
                      ? 'No commit'
                      : i === 1 && !head(r)
                        ? 'Not staged'
                        : i === 3 && !remote?.[branch]
                          ? 'Empty'
                          : 'Absent'
                    : python
                      ? val.includes(' + ')
                        ? '3 + 50'
                        : '3 × ' + val.split('\n')[1].slice(8)
                      : val.includes('<<<<<<<')
                        ? 'Conflict'
                        : val.replaceAll('\n', ' · ') || 'Empty file'
              return (
                <button
                  key={i}
                  className={changed ? 'freshCopy' : ''}
                  onClick={() => show({ slot: i })}
                >
                  <Icon />
                  <span>
                    {labels[i]}
                    <small>
                      {changed && python && old[i][name]
                        ? 'Was ' +
                          (old[i][name].includes(' + ')
                            ? '3 + 50'
                            : '3 × ' + old[i][name].split('\n')[1].slice(8))
                        : descriptions[i]}
                    </small>
                  </span>
                  <strong>
                    {text}
                    {python && val && <small>₹{total(val)} total</small>}
                  </strong>
                  <CaretRight />
                </button>
              )
            })}
          </div>
        </>
      )}
      {first && (
        <p className="legendLine">
          {count === 1
            ? 'Untracked means Git has no saved copy of this file yet.'
            : count === 2
              ? 'Save changes your file. Git add updates Staged.'
              : 'Commit records the staged copy in your local history.'}
        </p>
      )}
      {remote && (
        <button className="remoteLine" onClick={() => show({ remote: true })}>
          <Cloud />
          {python ? 'Practice GitHub' : 'Team server'} ·{' '}
          {ancestors(r, remote[branch] || null).length} commits
          <CaretRight />
        </button>
      )}
      {r.stash.length > 0 && (
        <button className="remoteLine" onClick={() => show({ stash: true })}>
          <Package />
          Stash · {r.stash.length}
          <CaretRight />
        </button>
      )}
      {count >= 3 && <History r={r} graph={graph} open={show} />}
      {peek && (
        <Dialog
          title={
            c?.msg ||
            (peek.stash
              ? 'Stash'
              : peek.remote
                ? 'Practice remote'
                : labels[peek.slot] + ' · ' + name)
          }
          close={() => show(null)}
        >
          <div className="pastFile">
            {c ? (
              <>
                <p>
                  Commit <code>{c.id}</code>
                  {c.parents.length > 0 &&
                    ' · ' +
                      (c.parents.length === 1 ? 'Parent ' : 'Parents ') +
                      c.parents.join(', ')}
                </p>
                {Object.entries(c.tree).map(([k, v]) => (
                  <div key={k}>
                    <b>{k}</b>
                    <pre>{v}</pre>
                    {python && <span>Output {total(v)}</span>}
                  </div>
                ))}
                <p>Looking at a commit leaves your files unchanged.</p>
              </>
            ) : peek.remote ? (
              <>
                <p>
                  Push sends commits to the server. Fetch updates the last known
                  server position on your computer.
                </p>
                {Object.keys({ ...r.branches, ...remote, ...r.tracking }).map(
                  (k) => (
                    <div key={k}>
                      <b>{k}</b>
                      <pre>
                        {'Local         ' +
                          (r.branches[k] || '—') +
                          '\nLast known    ' +
                          (r.tracking[k] || '—') +
                          '\nServer        ' +
                          (remote[k] || '—')}
                      </pre>
                    </div>
                  ),
                )}
              </>
            ) : peek.stash ? (
              r.stash.map((s, i) => (
                <div key={i}>
                  {s.label}
                  <pre>{changes(s.base, s.files).join(', ')}</pre>
                </div>
              ))
            ) : (
              <>
                <p>{explainCopy[peek.slot]}</p>
                <pre>{entry ?? 'No copy here yet.'}</pre>
                {python && entry && <span>Output {total(entry)}</span>}
              </>
            )}
          </div>
        </Dialog>
      )}
    </aside>
  )
}
