import React, { useRef, useEffect } from 'react'
// Original sprites. Each character is a single square of the sprite grid.
const fox = [
  '.........##......##..',
  '.........#o#....#o#..',
  '.........#fo####of#..',
  '.###.....#fooooooo#..',
  '#www#...#oooooooooo#.',
  '#wwwf#..#oo#ooo#ooo#.',
  '#fffoo#.#ww#www#www#.',
  '.#oooo###wwww#wwwww#.',
  '.#oooroo#wwwwwwwww#..',
  '..#oroooobbbbbbbbb#..',
  '...#roooobtttbbbo#...',
  '....#ooooo#www#oo#...',
  '....#roo#o#www#oo#...',
  '....#rrr#o#fff#oo#...',
  '....##############...',
]
const gold = [
  '...yyyy...',
  '..yffffy..',
  '.yfwfffoy.',
  'yfwfffffoy',
  'yfffofffoy',
  'yfffofffoy',
  'yfffofffoy',
  '.yffoofoy.',
  '..yooooy..',
  '...yyyy...',
]
function sprite(pattern, colors) {
  const paths = {}
  pattern.forEach((row, y) =>
    [...row].forEach((key, x) => {
      if (colors[key])
        paths[key] = (paths[key] || '') + 'M' + x + ' ' + y + 'h1v1h-1z'
    }),
  )
  return Object.entries(paths).map(([k, d]) => (
    <path key={k} fill={colors[k]} d={d} />
  ))
}
export function Fox() {
  return (
    <svg
      className="fox"
      aria-hidden
      viewBox="0 0 21 15"
      shapeRendering="crispEdges"
    >
      {sprite(fox, {
        '#': '#472f28',
        w: '#fff5da',
        f: '#ffcf87',
        o: '#ff9135',
        r: '#ce5626',
        b: '#116957',
        t: '#40bb98',
      })}
    </svg>
  )
}
export function Coin() {
  return (
    <svg
      className="coin"
      aria-hidden
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
    >
      {sprite(gold, { y: '#a56617', o: '#e58b16', f: '#ffcb42', w: '#fff6c7' })}
    </svg>
  )
}
const skies = [
  ['#89d2e3', '#feefb1'],
  ['#9bc7ee', '#fff2c5'],
  ['#eaa482', '#ffe9ae'],
  ['#9ab8d8', '#ffeacd'],
  ['#81c9c3', '#fff1b8'],
  ['#ef9f6c', '#ffe8a8'],
]
function paint(canvas, world) {
  const c = canvas.getContext('2d')
  let n = 176 + world * 71
  function rand() {
    n = (n * 16807) % 2147483647
    return n / 2147483647
  }
  function rect(x, y, w, h, col) {
    c.fillStyle = col
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function dot(x, y, col) {
    rect(x, y, 1, 1, col)
  }
  const [a, b] = skies[world % 6]
  let g = c.createLinearGradient(0, 0, 0, 60)
  g.addColorStop(0, a)
  g.addColorStop(1, b)
  rect(0, 0, 200, 88, g)
  for (let j = -10; j <= 10; j++) {
    let w = Math.round(Math.sqrt(100 - j * j))
    rect(129 - w, 19 + j, w * 2 + 1, 1, '#fff5c2')
  }
  for (let [x, y, w] of [
    [-6, 18, 45],
    [22, 11, 23],
    [67, 17, 14],
    [143, 13, 29],
    [167, 20, 32],
    [99, 27, 25],
    [31, 29, 30],
  ]) {
    rect(x, y, w, 2, '#fff7d9')
    for (let j = 0; j < w * 0.45; j++) {
      let h = 1 + Math.floor(rand() * 4)
      rect(x + Math.round(rand() * (w - 8)), y - h, 7, h, '#fff7d9')
    }
    rect(x + w + 2, y, 4, 1, '#fff7d9')
  }
  function peak(x, y, size, light, dark, snow) {
    let h = 0
    for (let i = 0; i < size; i++) {
      h += rand() > 0.38 ? 1 : 2
      let m = Math.floor(i * 0.28 + Math.sin(i * 0.6) * 1.4)
      rect(x - h, y + i, h * 2, 1, light)
      rect(x + m, y + i, h - m + 1, 1, dark)
      if (i < snow) {
        rect(x - h, y + i, h + m, 1, '#fffbe5')
        rect(x + m, y + i, h - m + 1, 1, '#d1e7df')
      } else if (i < snow * 2) {
        let w = (snow * 2 - i) * 0.7 + rand() * 3
        rect(x - h, y + i, w, 1, '#fffbe5')
        rect(x + m - 4, y + i, w * 0.45, 1, '#d1e7df')
      }
      if (i > snow * 1.5 && rand() > 0.35)
        rect(x - i * 0.5, y + i, rand() * 5, 1, dark)
    }
  }
  peak(104, 24, 36, '#a6c4bc', '#82abb1', 6)
  peak(160, 19, 46, '#afcfc7', '#78a6ad', 9)
  peak(34, 25, 42, '#94b9ad', '#6897a0', 6)
  peak(77, 10, 55, '#89b4ae', '#4f8490', 11)
  peak(52, 26, 38, '#76a49c', '#588b91', 5)
  for (let l = 0; l < 3; l++) {
    for (let x = 0; x < 200; x++) {
      const y =
        42 +
        l * 8 -
        Math.abs(x - 109) * 0.17 +
        Math.sin(x / 18 + l * 2.8) * 4 +
        rand() * 3
      rect(x, y, 1, 88 - y, ['#60998c', '#3d8277', '#216361'][l])
    }
  }
  rect(0, 56, 200, 32, '#62b4bc')
  for (let i = 0; i < 150; i++)
    rect(
      rand() * 200,
      56 + rand() * 22,
      rand() * 11,
      1,
      rand() > 0.42 ? '#8acfc9' : '#c6e5cb',
    )
  function pine(x, y, s, dark, bright) {
    rect(x - 1, y - s, 2, s, '#314b40')
    for (let i = 0; i < 4; i++) {
      let size = s * (0.25 + i * 0.035)
      for (let j = 0; j < size; j++) {
        const w = Math.floor(j * 0.44 + rand() * 1.3)
        const top = y - s + i * 0.17 * s + j
        rect(x - w, top, w * 2 + 1, 1, dark)
        rect(x - w, top, w * 0.83 + rand(), 1, bright)
        if (rand() > 0.7) rect(x - w - 1, top, 3, 1, bright)
      }
    }
  }
  for (let x = 0; x < 200; x += 3 + rand() * 4)
    if (x < 82 || x > 136)
      pine(x, 64, Math.abs(x - 105) * 0.24 + rand() * 12, '#226558', '#43866a')
  for (let x = 0; x < 200; x++) {
    let y = 62 + 9 * Math.sin(x / 41) + rand() * 2
    rect(x, y, 1, 88 - y, '#519357')
    rect(x, y, 1, 5, '#98bf61')
    rect(x, y + 3, 1, 2, '#afcc64')
  }
  for (let i = 0; i < 19; i++) {
    let x = 79 + 12 * Math.sin(i / 5)
    rect(x - i * 0.8, 69 + i, 7 + i * 1.4, 1, '#f3c477')
    rect(x - i * 0.8 - 3, 69 + i, 3, 1, '#e4a660')
  }
  for (let [x, y, s] of [
    [0, 78, 65],
    [10, 69, 53],
    [30, 69, 28],
    [19, 77, 47],
    [186, 65, 48],
    [198, 73, 68],
    [171, 61, 29],
    [41, 70, 21],
    [154, 59, 19],
  ]) {
    pine(x, y, s, '#123f3d', '#235f4a')
  }
  // Orange canvas tent with a raised pennant
  rect(127, 32, 2, 22, '#614334')
  rect(129, 32, 12, 6, '#da542b')
  rect(140, 34, 4, 5, '#ed7039')
  for (let i = 0; i <= 24; i++) {
    let w = Math.round(0.8 * i)
    rect(139 - w, 43 + i, w * 2, 1, '#863e25')
    rect(127 - w, 43 + i, 14 + w * 2, 1, '#c95e29')
    rect(127 + w, 43 + i, 13, 1, '#e67a2d')
    rect(127 - w, 43 + i, w * 2, 1, '#ffbb45')
    if (i > 3) rect(127 - w + 3, 43 + i, w - 2, 1, '#ffdd73')
    if (i > 5) rect(127 - 0.51 * (i - 5), 43 + i, (i - 5) * 0.92, 1, '#583c29')
  }
  rect(104, 68, 58, 2, '#36613a')
  for (let i = 0; i < 150; i++) {
    const x = rand() * 200,
      y = 71 + rand() * 17
    if (x > 56 && x < 108) continue
    rect(x, y, 1 + rand() * 3, 1, rand() > 0.4 ? '#347444' : '#9dbf56')
    if (rand() > 0.74) dot(x, y - 1, rand() > 0.3 ? '#ffe28c' : '#ff9351')
  }
  for (let [x, y] of [
    [89, 21],
    [96, 18],
    [103, 21],
  ]) {
    rect(x, y, 2, 1, '#33616b')
    dot(x + 2, y + 1, '#33616b')
    rect(x + 3, y, 2, 1, '#33616b')
  }
  // Wooden trail signs
  rect(52, 49, 3, 28, '#593e27')
  rect(52, 49, 1, 26, '#ac723d')
  rect(43, 53, 20, 6, '#734329')
  rect(43, 53, 19, 4, '#d69147')
  rect(62, 54, 2, 3, '#edb354')
  rect(46, 61, 15, 5, '#714428')
  rect(45, 61, 16, 3, '#edb354')
  rect(44, 62, 2, 2, '#f6c462')
}
export function Scene({ world }) {
  const ref = useRef()
  useEffect(() => paint(ref.current, world), [world])
  return (
    <canvas className="art" width="200" height="88" ref={ref} aria-hidden />
  )
}
