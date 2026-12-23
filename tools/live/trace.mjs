// Turns a painting into flat SVG shapes (the app refuses an embedded picture), as close to it as the characters allow.
//
//   node tools/live/trace.mjs <in.png> <out.frag> [--chars 108000] [--colors 90] [--largest 1] [--focus x0,y0,x1,y1,weight ...]   (needs ffmpeg)
//
// Starts with every pixel of a 560 x 350 grid as a shape of its own, and joins the two neighbors that cost the least, over and
// over, until the outlines fit. A join costs the error it adds for each step of outline it saves, so flat places give way
// first; a focus box (0 to 1, y down) makes its error count for more. Neighbors share their simplified outline, so no gaps
// show. The fragment is drawn in the 1600 x 1000 scene.
// --largest leaves out shapes over that share of the picture, for a smooth background drawn under the fragment by hand.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const [src, out, ...rest] = process.argv.slice(2)
if (!src || !out) {
  console.error('usage: node tools/live/trace.mjs <in.png> <out.frag> [--chars n] [--colors n] [--focus x0,y0,x1,y1,weight ...]')
  process.exit(1)
}
const flag = (name, or) => (rest.includes(name) ? Number(rest[rest.indexOf(name) + 1]) : or)
const CHARS = flag('--chars', 108000)
const COLORS = flag('--colors', 90)
const LARGEST = flag('--largest', 1)
const FOCUS = rest.flatMap((a, i) => (a === '--focus' ? [rest[i + 1].split(',').map(Number)] : []))
const W = 560
const H = 350
const pic = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-vf',
  `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=area,crop=${W}:${H}`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 })

// --- Join neighbors ---
const N = W * H
const parent = Int32Array.from({ length: N }, (_, i) => i)
const find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i }
const mass = new Float64Array(N), sum = [0, 1, 2].map(() => new Float64Array(N)), age = new Int32Array(N)
const near = Array.from({ length: N }, () => new Map())
let outline = 0
for (let i = 0; i < N; i++) {
  const x = i % W, y = (i / W) | 0
  mass[i] = FOCUS.reduce((m, [x0, y0, x1, y1, w]) => (x / W >= x0 && x / W < x1 && y / H >= y0 && y / H < y1 ? w : m), 1)
  for (let l = 0; l < 3; l++) sum[l][i] = pic[i * 3 + l] * mass[i]
  if (x + 1 < W) { near[i].set(i + 1, 1); near[i + 1].set(i, 1); outline++ }
  if (y + 1 < H) { near[i].set(i + W, 1); near[i + W].set(i, 1); outline++ }
}
const cost = (a, b, len) => {
  let d = 0
  for (let l = 0; l < 3; l++) d += (sum[l][a] / mass[a] - sum[l][b] / mass[b]) ** 2 * [0.9, 1.3, 0.8][l]
  return (d * mass[a] * mass[b]) / (mass[a] + mass[b]) / len
}
const heap = []
const push = e => { let i = heap.length; heap.push(e); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p } heap[i] = e }
const pop = () => {
  const top = heap[0], e = heap.pop()
  if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c } heap[i] = e }
  return top
}
for (let i = 0; i < N; i++) for (const [j, n] of near[i]) if (j > i) push([cost(i, j, n), i, j, 0, 0])
let shapes = N
const joinUntil = goal => {
  while (outline > goal && heap.length) {
    let [, a, b, va, vb] = pop()
    if (parent[a] !== a || parent[b] !== b || age[a] !== va || age[b] !== vb) continue
    if (near[a].size < near[b].size) [a, b] = [b, a]
    outline -= near[a].get(b)
    near[a].delete(b); near[b].delete(a)
    parent[b] = a; mass[a] += mass[b]; age[a]++; shapes--
    for (let l = 0; l < 3; l++) sum[l][a] += sum[l][b]
    for (const [c, n] of near[b]) { near[c].delete(b); const t = (near[a].get(c) ?? 0) + n; near[a].set(c, t); near[c].set(a, t) }
    near[b] = new Map()
    for (const [c, n] of near[a]) push(a < c ? [cost(a, c, n), a, c, age[a], age[c]] : [cost(a, c, n), c, a, age[c], age[a]])
  }
}

// --- Outlines ---
const V = W + 1
const simplify = pts => {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1
  const todo = [[0, pts.length - 1]]
  while (todo.length) {
    const [s, e] = todo.pop(); let far = 0, at = -1
    const [ax, ay] = pts[s], [bx, by] = pts[e], len = Math.hypot(bx - ax, by - ay)
    for (let k = s + 1; k < e; k++) {
      const d = len ? Math.abs((bx - ax) * (pts[k][1] - ay) - (by - ay) * (pts[k][0] - ax)) / len : Math.hypot(pts[k][0] - ax, pts[k][1] - ay)
      if (d > far) { far = d; at = k }
    }
    if (far > 0.95) { keep[at] = 1; todo.push([s, at], [at, e]) }
  }
  return pts.filter((_, k) => keep[k])
}
const draw = () => {
  const label = Int32Array.from({ length: N }, (_, i) => find(i))
  const L = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : label[y * W + x])
  // A corner where more than two outlines meet, or the frame's own, stays put.
  const isFixed = (x, y) => {
    const q = [L(x - 1, y - 1), L(x, y - 1), L(x, y), L(x - 1, y)]
    return q.reduce((n, v, k) => n + (v !== q[(k + 1) % 4] ? 1 : 0), 0) > 2 || ((x === 0 || x === W) && (y === 0 || y === H))
  }
  const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]]
  // The shape lies to the right of the way walked (y down).
  const isEdge = (me, x, y, d) => {
    const [r, l] = [[[x, y], [x, y - 1]], [[x - 1, y], [x, y]], [[x - 1, y - 1], [x - 1, y]], [[x, y - 1], [x - 1, y - 1]]][d].map(p => L(...p))
    return r === me && l !== me
  }
  const seen = new Uint8Array(V * (H + 1) * 4)
  const chains = new Map()
  const loops = new Map()
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const me = label[y * W + x]
    if (L(x, y - 1) === me || seen[(y * V + x) * 4]) continue
    const pts = []
    let cx = x, cy = y, d = 0
    do {
      seen[(cy * V + cx) * 4 + d] = 1; pts.push([cx, cy]); cx += DIR[d][0]; cy += DIR[d][1]
      d = [1, 0, 3].map(t => (d + t) % 4).find(t => isEdge(me, cx, cy, t))
    } while (!(cx === x && cy === y && d === 0))
    let start = pts.findIndex(p => isFixed(...p))
    if (start < 0) start = pts.reduce((b, p, k) => (p[1] * V + p[0] < pts[b][1] * V + pts[b][0] ? k : b), 0)
    const ring = [...pts.slice(start), ...pts.slice(0, start), pts[start]]
    const line = []
    let from = 0
    for (let k = 1; k < ring.length; k++) {
      if (k < ring.length - 1 && !isFixed(...ring[k])) continue
      let part = ring.slice(from, k + 1)
      const a = part[0], b = part.at(-1), a1 = part[1], b1 = part.at(-2)
      const isBack = (a[1] - b[1] || a[0] - b[0] || a1[1] - b1[1] || a1[0] - b1[0]) > 0
      if (isBack) part.reverse()
      const key = part[0] + '|' + part[1] + '|' + part.at(-1)
      const neat = chains.get(key) ?? simplify(part)
      chains.set(key, neat)
      line.push(...(isBack ? [...neat].reverse() : neat).slice(0, -1)); from = k
    }
    if (line.length > 2) (loops.get(me) ?? loops.set(me, []).get(me)).push(line)
  }
  // The colors: k-means over the shapes, by their size.
  const area = new Map()
  for (const k of label) area.set(k, (area.get(k) ?? 0) + 1)
  const list = [...loops.keys()].filter(k => area.get(k) <= LARGEST * N).map(k => ({ k, c: [0, 1, 2].map(l => sum[l][k] / mass[k]), w: Math.sqrt(mass[k]) }))
  const gap = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
  const set = [list.reduce((a, b) => (b.w > a.w ? b : a)).c]
  while (set.length < COLORS) set.push(list.reduce((a, b) => { const s = b.w * Math.min(...set.map(c => gap(c, b.c))); return s > a[0] ? [s, b.c] : a }, [-1, null])[1])
  const pick = c => set.reduce((b, s, k) => (gap(s, c) < gap(set[b], c) ? k : b), 0)
  for (let n = 0; n < 8; n++) {
    const t = set.map(() => [0, 0, 0, 0])
    for (const s of list) { const u = t[pick(s.c)]; for (let l = 0; l < 3; l++) u[l] += s.c[l] * s.w; u[3] += s.w }
    t.forEach((u, k) => { if (u[3]) set[k] = u.slice(0, 3).map(v => v / u[3]) })
  }
  const paths = set.map(() => '')
  for (const s of list) for (const line of loops.get(s.k)) {
    let [px, py] = line[0], d = `M${px} ${py}`, last = ''
    for (const [x, y] of line.slice(1)) {
      const u = x - px, v = y - py, op = v === 0 ? 'h' : u === 0 ? 'v' : 'l'
      d += (op === last ? (op === 'l' ? (u < 0 ? '' : ' ') : (op === 'h' ? u : v) < 0 ? '' : ' ') : op) + (op === 'h' ? u : op === 'v' ? v : u + (v < 0 ? '' : ' ') + v)
      last = op; px = x; py = y
    }
    paths[pick(s.c)] += d + 'z'
  }
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
  return `<g transform="scale(${+(1600 / W).toFixed(4)})" stroke-width=".7" stroke-linejoin="round" fill-rule="evenodd">` +
    paths.map((d, k) => (d ? `<path fill="${hex(set[k])}" stroke="${hex(set[k])}" d="${d}"/>` : '')).join('') + '</g>'
}
let svg = ''
for (let goal = 60000; ; goal *= 0.985) {
  joinUntil(goal)
  svg = draw()
  if (svg.length <= CHARS) break
  // Far over: go there in one step.
  if (svg.length > CHARS * 1.4) goal *= (CHARS * 1.3) / svg.length / 0.985
}
writeFileSync(out, svg + '\n')
let off = 0
for (let i = 0; i < N; i++) { const r = find(i); for (let l = 0; l < 3; l++) off += Math.abs(pic[i * 3 + l] - sum[l][r] / mass[r]) }
console.log(`${shapes} shapes, ${svg.length} chars, off by ${(off / N / 3).toFixed(1)} of 255`)
