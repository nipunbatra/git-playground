import React, { useState, useRef, useEffect } from 'react'
import {
  ArrowsOutSimple,
  Minus,
  Plus,
  GitBranch,
  Cloud,
  Tag,
  TreeStructure,
} from '@phosphor-icons/react'
import { head } from './git'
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
export function Graph({ r, open }) {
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
  const gap = compact ? 80 : 114
  const margin = compact ? 49 : 85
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
  const shown = 2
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
                        .slice(0, shown)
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
                      {c.badges.length > shown && (
                        <span>+{c.badges.length - shown}</span>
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
