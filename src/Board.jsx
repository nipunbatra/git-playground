import React, { useState, useRef, useEffect } from 'react'
import {
  ArrowsOutSimple,
  Minus,
  Plus,
  GitBranch,
  GitCommit,
  FolderOpen,
  Stack,
  FileText,
  ArrowRight,
  Cloud,
  Package,
  Tag,
  ArrowUUpLeft,
  ArrowUUpRight,
  ArrowClockwise,
  NotePencil,
  TreeStructure,
} from '@phosphor-icons/react'
import { tree, head, staged, working, changes } from './git'
import { Fox } from './art'

export function IconBtn({ label, children, ...props }) {
  return (
    <button
      type="button"
      className="icon"
      title={label}
      aria-label={label}
      {...props}
    >
      {children}
    </button>
  )
}
export function layout(r) {
  const lanes = [],
    nodes = {},
    badges = {}
  const tip = head(r)
  const refs = [
    ...Object.entries(r.branches),
    ...Object.entries(r.tracking).map(([k, v]) => ['origin/' + k, v]),
    ...Object.entries(r.tags).map(([k, v]) => ['#' + k, v]),
  ]
  for (const [k, id] of refs) if (id) (badges[id] ??= []).push(k)
  function visit(id) {
    if (!id || nodes[id]) return
    const chain = [],
      extras = []
    while (id && !nodes[id]) {
      const c = r.commits[id]
      chain.push(c)
      if (c.parents[1]) extras.push(c.parents[1])
      id = c.parents[0]
    }
    let lane = lanes.length
    lanes.push(chain)
    for (const c of chain)
      nodes[c.id] = { ...c, lane, badges: badges[c.id] || [] }
    extras.forEach(visit)
  }
  visit(r.branches.main)
  visit(tip)
  refs.forEach(([, id]) => visit(id))
  function depth(k) {
    const c = nodes[k]
    return (c.depth ??= Math.max(-1, ...c.parents.map(depth)) + 1)
  }
  Object.keys(nodes).forEach(depth)
  return {
    nodes,
    cols: Math.max(0, ...Object.values(nodes).map((c) => c.depth)) + 1,
    rows: Math.max(1, lanes.length),
  }
}
const colors = ['#167867', '#cb752b', '#497bba', '#b4586c', '#707c37']
export function Graph({ r, open, focusFile, teaching = false }) {
  const { nodes, rows, cols } = layout(r),
    [scale, zoom] = useState(1)
  const tip = head(r)
  const view = useRef(null),
    [box, size] = useState([700, 280])
  useEffect(() => {
    const el = view.current
    const ro = new ResizeObserver(() => size([el.clientWidth, el.clientHeight]))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const compact = box[0] < 560 && scale <= 1
  const gap = compact ? 80 : 132
  const margin = compact ? 56 : 99
  const w = Math.max(
    box[0],
    ((cols - 1) * gap + 2 * margin) * scale,
    box[0] * scale,
  )
  const h = Math.max(box[1], rows * 122 * scale + 20)
  const dx = Math.min(235 * scale, (w - 2 * margin) / Math.max(cols - 1, 1))
  const dy = Math.min(165 * scale, (h - 28) / rows)
  for (const c of Object.values(nodes)) {
    c.x = (w - (cols - 1) * dx) / 2 + dx * c.depth
    c.y = (h - (rows - 1) * dy) / 2 + dy * c.lane + 5
    c.color = colors[c.lane % colors.length]
  }
  const active = nodes[tip]
  const shown = (here) => (here && !teaching ? 1 : 2)
  useEffect(() => {
    const v = view.current
    if (!active) return
    v.scrollLeft = Math.max(0, active.x - box[0] * 0.74)
    v.scrollTop = Math.max(0, active.y - box[1] * 0.64)
  }, [tip, box, w, h])
  const paths = []
  for (const c of Object.values(nodes))
    for (const p of c.parents) {
      const a = nodes[p],
        up = a.y !== c.y
      const d =
        'M' +
        (c.x - 15) +
        ' ' +
        c.y +
        ' C' +
        (c.x - dx * 0.6) +
        ' ' +
        c.y +
        ',' +
        (a.x + dx * 0.6) +
        ' ' +
        a.y +
        ',' +
        (a.x + 22) +
        ' ' +
        a.y
      let color = up ? (c.lane > a.lane ? c.color : a.color) : c.color
      let key = c.id + p
      paths.push(
        <g key={key}>
          <path
            d={d}
            fill="none"
            stroke={color}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path fill={color} d={'M' + (a.x + 16) + ' ' + a.y + 'l10 -6v12z'} />
        </g>,
      )
    }
  return (
    <div className={compact ? 'graph compact' : 'graph'}>
      <div className="scroll" ref={view}>
        <div style={{ width: w, height: h, position: 'relative' }}>
          {!active && (
            <div className="emptyGraph">
              <TreeStructure size={38} />
              <strong>No commits yet</strong>
              <span>
                {r.initialized
                  ? 'Stage a file and make a commit.'
                  : 'Create or clone a repository to begin.'}
              </span>
            </div>
          )}
          <svg width={w} height={h} aria-hidden>
            {paths}
          </svg>
          {Object.values(nodes).map((c) => {
            const here = c.id === tip
            return (
              <button
                key={c.id}
                className={'node ' + (here ? 'here' : '')}
                style={{ left: c.x, top: c.y, '--branch': c.color }}
                aria-label={
                  'Inspect ' + c.msg + ' ' + c.id + ' ' + c.badges.join(' ')
                }
                onClick={() => open({ type: 'commit', id: c.id })}
              >
                <span className="dot" />
                <span
                  className="nodeRefs"
                  style={
                    c.depth === cols - 1 && (here || c.badges.length > 1)
                      ? { right: compact ? -31 : -72 }
                      : c.depth === 0
                        ? { left: compact ? -31 : -72 }
                        : {}
                  }
                >
                  {here && <Fox />}
                  {c.badges.length > 0 || here ? (
                    <span className="nodeLabels">
                      {here && <b>HEAD</b>}
                      {[...c.badges]
                        .sort(
                          (a, b) =>
                            Number(b === r.branch) - Number(a === r.branch),
                        )
                        .slice(0, shown(here))
                        .map((k) => (
                          <span
                            key={k}
                            className={r.branch === k ? 'current' : ''}
                          >
                            {k.startsWith('#') ? (
                              <Tag />
                            ) : k.startsWith('origin/') ? (
                              <Cloud />
                            ) : (
                              <GitBranch />
                            )}
                            {k.replace(/^#/, '')}
                          </span>
                        ))}
                      {c.badges.length > shown(here) && (
                        <span>+{c.badges.length - shown(here)}</span>
                      )}
                    </span>
                  ) : null}
                </span>
                <span className="nodeText">
                  <strong>{c.msg}</strong>
                  <code>{c.id}</code>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      {focusFile && active && (
        <div className="legend">
          Each dot is a saved snapshot. The fox marks your current one.
        </div>
      )}
      <div className="zoom">
        <IconBtn
          label="Zoom out"
          onClick={() => zoom(Math.max(0.8, scale - 0.25))}
        >
          <Minus />
        </IconBtn>
        <IconBtn label="Reset graph zoom" onClick={() => zoom(1)}>
          <ArrowsOutSimple />
        </IconBtn>
        <IconBtn
          label="Zoom in"
          onClick={() => zoom(Math.min(2.5, scale + 0.25))}
        >
          <Plus />
        </IconBtn>
      </div>
    </div>
  )
}
function Bin({
  title,
  icon: Icon,
  files,
  before,
  after,
  empty,
  open,
  r,
  kind,
}) {
  return (
    <div className={'bin ' + kind}>
      <h4>
        <Icon size={18} />
        {title}
        <span>{files.length}</span>
      </h4>
      <div className="list">
        {files.length ? (
          files.map((k) => {
            const state =
              kind !== 'last' && r.conflicts.includes(k)
                ? '!'
                : after[k] === undefined
                  ? 'D'
                  : before[k] === undefined
                    ? kind === 'work'
                      ? '?'
                      : 'A'
                    : 'M'
            return (
              <button
                className="file"
                key={k + state}
                onClick={() => open({ type: 'file', k })}
              >
                <FileText />
                <span>{k}</span>
                <b
                  data-code={state}
                  title={
                    kind === 'last'
                      ? 'Already recorded in the last commit'
                      : undefined
                  }
                >
                  {kind === 'last'
                    ? { M: 'Changed', A: 'Added', D: 'Deleted' }[state]
                    : state}
                </b>
              </button>
            )
          })
        ) : (
          <div className="none">{empty}</div>
        )}
      </div>
    </div>
  )
}
export default function Board({ r, open, undo, redo, restart, focusFile }) {
  const h = head(r),
    prev = tree(r, r.commits[h]?.parents[0] || null)
  const [tab, view] = useState('graph')
  return (
    <section className={'panel board' + (focusFile ? ' beginner' : '')}>
      <div className="bar flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            className={'boardTab ' + (tab === 'graph' ? 'selected' : '')}
            onClick={() => view('graph')}
          >
            <GitBranch />
            Commit graph
          </button>
          <button
            className={'boardTab ' + (tab === 'files' ? 'selected' : '')}
            onClick={() => view('files')}
          >
            <FolderOpen />
            Files
          </button>
        </div>
        <div className="flex items-center gap-1">
          {!!r.origin && (
            <IconBtn
              label="Inspect practice remote"
              onClick={() => open({ type: 'remote' })}
            >
              <Cloud />
            </IconBtn>
          )}
          {!!r.stash.length && (
            <IconBtn
              label="Inspect stash"
              onClick={() => open({ type: 'stash' })}
            >
              <Package />
            </IconBtn>
          )}
          <IconBtn
            label="Undo last turn"
            disabled={!undo}
            onClick={undo || undefined}
          >
            <ArrowUUpLeft />
          </IconBtn>
          <IconBtn
            label="Redo turn"
            disabled={!redo}
            onClick={redo || undefined}
          >
            <ArrowUUpRight />
          </IconBtn>
          <span className="divider" />
          <IconBtn label="Restart mission" onClick={restart}>
            <ArrowClockwise />
          </IconBtn>
        </div>
      </div>
      {tab === 'graph' ? (
        <Graph r={r} open={open} focusFile={focusFile} />
      ) : (
        <div className="browse">
          <div className="browseHead">
            <strong>Working files</strong>
            <button onClick={() => open({ type: 'new' })}>
              <Plus /> New file
            </button>
          </div>
          {Object.keys(r.work)
            .sort()
            .map((k) => (
              <button
                className="browseFile"
                key={k}
                onClick={() => open({ type: 'file', k })}
              >
                <FileText />
                {k}
                <code>{r.work[k]}</code>
                <NotePencil />
              </button>
            ))}
        </div>
      )}
      {focusFile && (
        <div className="copies" aria-label={'Versions of ' + focusFile}>
          {[r.work, r.index, tree(r)].map((snapshot, i) => (
            <button
              key={i}
              onClick={() => open({ type: 'file', k: focusFile })}
            >
              <span>{['Your file', 'Next snapshot', 'Saved snapshot'][i]}</span>
              <code key={snapshot[focusFile]}>
                {snapshot[focusFile] ?? 'No file yet'}
              </code>
            </button>
          ))}
        </div>
      )}
      <div className="bins">
        <Bin
          {...{ open, r }}
          title="Working tree"
          icon={FolderOpen}
          kind="work"
          files={working(r)}
          before={r.index}
          after={r.work}
          empty="No local edits"
        />
        <ArrowRight className="arrow" />
        <Bin
          {...{ open, r }}
          title="Staging area"
          icon={Stack}
          kind="index"
          files={staged(r)}
          before={tree(r)}
          after={r.index}
          empty="Nothing staged"
        />
        <ArrowRight className="arrow" />
        <Bin
          {...{ open, r }}
          title="Last commit"
          icon={GitCommit}
          kind="last"
          files={changes(prev, tree(r))}
          before={prev}
          after={tree(r)}
          empty={h ? 'No file changes' : 'No commits'}
        />
      </div>
    </section>
  )
}
