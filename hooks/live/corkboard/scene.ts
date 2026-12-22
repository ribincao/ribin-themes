// Corkboard. The scrapbook board, made of things: cork with a grain, paper that hangs from its pins, a string of lights.
//
// The drawings on the cards are the still picture's own, read from it; everything else is built here. "hang" keeps each
// card as a little pendulum with a loose lower edge: a passing pointer fans them, a press knocks the board. The pointer
// carries a lamp. The two photographs move: the sea by night, and C++ asleep. Claude at work (`busy`) opens a window
// somewhere, each finished turn (`turns`) lights one more bulb, and while Claude waits on you (`asks`) today's note glows.
import {
  PI, abs, buffer, clamp, cos, dot, dt, exp, first, floor, fract, int, length, max, min, mix, normalize, picture, pointers,
  pow, scene, shader, shapes, sin, size, smoothstep, sqrt, step, table, time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const live = values({ busy: [0, 1], asks: [0, 1], turns: [0, 15] })

const sq = (x: number): number => x * x
const hash = (x: number, y: number, seed: number): number => {
  let h = int(int(floor(x)) * 1836311903 + int(floor(y)) * 1971215073 + int(seed) * 433494437)
  h = int(h ^ (h >>> 15))
  h = int(h * -2048144789)
  h = int(h ^ (h >>> 13))
  h = int(h * -1028477387)
  return unsigned(int(h ^ (h >>> 16))) / 4294967296
}
const dice = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => vec4(hash(p.cell.x, p.cell.y, 1), hash(p.cell.x, p.cell.y, 2), 0, 1))
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  return dice.sample(vec2((i + f * f * (3 - 2 * f) + 0.5 + vec2(seed * 37, seed * 71)) / 256)).x
}

// The drawing's own units: 1600 x 900, y down, laid over the window as the still is (it covers, and is cropped).
const zoom = (): number => max(size.x / 1600, size.y / 900)
const toDraw = (at: vec2): vec2 => vec2((at.x - size.x / 2) / zoom() + 800, 450 - (at.y - size.y / 2) / zoom())
const toUv = (d: vec2): vec2 => vec2((d.x - 800) * zoom() + size.x / 2, (450 - d.y) * zoom() + size.y / 2) / size as vec2
const place = (d: vec2): vec2 => vec2(vec2(toUv(d)) * 2 - 1)
const spin = (v: vec2, a: number): vec2 => vec2(v.x * cos(a) - v.y * sin(a), v.x * sin(a) + v.y * cos(a))
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)

// The cards, as they lie in the drawing: middle x, y, half width, half height.
const CARDS = table([
  [322.6, 152.4, 87.5, 82.5], [329.3, 370, 75, 85], [327.5, 559.7, 87.5, 60], [1320.1, 133, 95, 62.5], [1322.8, 334.8, 87.5, 100],
  [1345.2, 522.5, 130, 42], [1286.9, 670.1, 49, 57], [1391.8, 675.6, 49, 57], [1280.8, 788, 49, 57], [1385.6, 793.5, 49, 57],
])
// Turned by, hung from x, y, and what it is: 0 paper, 1 the sea, 2 C++, 3 a ticket, 4 a stamp, 5 today's note.
const HUNG = table([
  [-0.0524, 330, 66, 0], [0.0698, 330, 290, 1], [-0.0349, 328, 500, 0], [-0.0524, 1330, 72, 5], [-0.0698, 1325, 235, 2],
  [-0.1047, 1300, 486, 3], [0.0524, 1289, 613, 4], [0.0524, 1394, 618, 4], [0.0524, 1283, 731, 4], [0.0524, 1388, 736, 4],
])
const MANY = 10

// --- What moves: a card's swing and its speed, how far its lower edge stands off the board and that one's speed -----------
// Texel 10: the lamp (x, y in drawing units) and the pointer's speed there. 11: a knock, dying away.
const hang: Buffer = buffer({ size: [12, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const was = hang.at(p.cell)
  const lamp = hang.at(vec2(10, 0))
  let aim = vec2(800 + 260 * sin(time * 0.11), 120 + 40 * sin(time * 0.17))
  let knock = 0
  let at = vec2(0)
  for (const k of pointers) {
    if (k.gone === 0 && k.down < 0.5) {
      aim = toDraw(k.at)
    }
    if (k.down > 0.5 && k.age === 0) {
      knock = 1
      at = toDraw(k.at)
    }
  }
  if (first) {
    return i === 10 ? vec4(aim, 0, 0) : vec4(0)
  }
  if (i === 10) {
    const to = mix(lamp.xy, aim, 1 - exp(-dt * 8))
    return vec4(to, vec2(clamp(vec2((to - lamp.xy) / max(dt, 0.008)), vec2(-2600), vec2(2600))))
  }
  if (i === 11) {
    return vec4(knock > 0 ? 1 : was.x * exp(-dt * 4), 0, 0, 1)
  }
  const c = CARDS.at(i)
  const h = HUNG.at(i)
  const isStuck = h.w === 4 ? 1 : 0
  const near = exp(-dot(vec2(c.xy - lamp.xy), vec2(c.xy - lamp.xy)) / 26000)
  const hit = knock * exp(-length(vec2(c.xy - at)) / 260)
  const wind = (0.12 + live.busy) * (noise(vec2(time * 0.55 - c.x * 0.0016, i * 3.7), 21) - 0.47)
  const push = wind * 5 + (lamp.z / 2600) * near * 16
  const side = c.x > at.x ? 1 : -1
  const w = (was.y + (push - was.x * 46) * dt) * exp(-dt * 1.5) + hit * 0.9 * side
  const swing = clamp(was.x + w * dt, -0.16, 0.16) * (1 - isStuck * 0.92)
  // The loose edge: wind gets under it, paper pulls it back.
  const under = (0.1 + 0.9 * live.busy) * max(noise(vec2(time * 0.7 - c.x * 0.002, i * 5.3), 23) - 0.4, 0) * 60 + (length(lamp.zw) / 2600) * near * 90
  const l = (was.w + (under - (was.z - 0.09) * 70) * dt) * exp(-dt * 3.4) + hit * 3
  return vec4(swing, w, clamp(was.z + l * dt, 0, 1), l)
})
const drawAt = (p: vec2): number => {
  const lamp = hang.at(vec2(10, 0))
  const d = vec2(p - lamp.xy)
  return exp(-dot(d, d) / 90000)
}

// --- The board, once: its color, and in alpha how high it stands ------------------------------------------------------------
const board = buffer({ scale: 1, once: true }, p => {
  const d = toDraw(p.point)
  // Cork: crumbs of bark pressed together, big ones among small.
  let edge = 9
  let who = 0
  for (const k of [0, 1]) {
    const g = vec2((d + vec2(noise(vec2(d / 23), 3), noise(vec2(d / 23), 4)) * 14) / (k === 0 ? 11 : 5))
    let a = 9
    let b = 9
    let id = 0
    for (const y of [-1, 0, 1]) {
      for (const x of [-1, 0, 1]) {
        const c = vec2(floor(g) + vec2(x, y))
        const h = hash(c.x, c.y, 5 + k)
        const e = length(vec2(c + vec2(h, hash(c.x, c.y, 7 + k)) - g))
        if (e < a) {
          b = a
          a = e
          id = h
        } else {
          b = min(b, e)
        }
      }
    }
    edge = min(edge, (b - a) * (k === 0 ? 1 : 1.6))
    who = mix(who, id, k === 0 ? 1 : 0.4)
  }
  const pit = smoothstep(0.68, 0.82, noise(vec2(d / 7), 9)) * smoothstep(0.5, 0.75, noise(vec2(d / 40), 11))
  const body = smoothstep(0, 0.22, edge)
  let c = vec3(mix(vec3(0.69, 0.495, 0.315), vec3(0.88, 0.69, 0.485), who * 0.62 + 0.38 * noise(vec2(d / 4), 13)) * (0.9 + 0.1 * body) * (1 - 0.4 * pit))
  // Dark flecks of bark.
  const fleck = smoothstep(0.71, 0.77, noise(vec2(d / vec2(5.5, 3.8)), 14)) * smoothstep(0.4, 0.6, noise(vec2(d / 31), 16))
  c = mix(c, vec3(0.39, 0.245, 0.145), fleck * 0.75)
  c = vec3(c * (0.93 + 0.14 * noise(vec2(d / 190), 15)))
  let high = 0.13 * body + 0.17 * who - 0.35 * pit + 0.12 * noise(vec2(d / 2.2), 17) + 0.15
  // The torn sheet down the middle.
  const tear = (s: number): number => noise(vec2(d.y / 31, s), 19) * 9 + noise(vec2(d.y / 7.5, s), 20) * 5 + noise(vec2(d.y / 2.4, s), 22) * 2.4
  const inL = d.x - (428 - tear(1))
  const inR = 1172 + tear(5) - d.x
  const inside = min(inL, inR)
  const shade = smoothstep(-20, 2, inside - 3)
  c = vec3(c * (1 - 0.5 * shade * shade))
  const fuzz = noise(vec2(d.x / 2.2, d.y / 1.6), 25)
  const on = smoothstep(-0.8, 0.8, inside)
  const grain = noise(vec2(d.x / 34, d.y / 2.6), 27) * 0.5 + noise(vec2(d.x / 2.8, d.y / 26), 29) * 0.5
  const paper = vec3(vec3(0.938, 0.906, 0.83) * (0.965 + 0.055 * grain) * (1 - 0.035 * noise(vec2(d / 170), 31)))
  // Torn through its thickness: a white, hairy lip.
  const lip = smoothstep(7 + 5 * fuzz, 2, inside)
  c = mix(c, mix(paper, vec3(0.985, 0.972, 0.94), lip), on)
  high = mix(high, 0.5 + 0.04 * grain - 0.08 * lip + 0.1 * fuzz * lip, on)
  return vec4(clamp(c, vec3(0), vec3(1)), clamp(high, 0, 1))
})
const wall = picture(p => {
  const d = toDraw(p.point)
  const e = vec2(1.2, 0)
  const here = board.sample(p.uv)
  const slope = vec2(board.sample(vec2(p.uv + e / size)).a - board.sample(vec2(p.uv - e / size)).a, board.sample(vec2(p.uv + e.yx / size)).a - board.sample(vec2(p.uv - e.yx / size)).a)
  const lamp = hang.at(vec2(10, 0))
  const to = vec2((lamp.xy - d) * vec2(1, -1) / 420)
  const l = normalize(vec3(to + vec2(-0.25, 0.45), 0.9))
  const n = normalize(vec3(slope * -1.5, 1))
  const bump = clamp(dot(n, l) / l.z, 0, 2)
  const warm = drawAt(d)
  let c = vec3(here.rgb * mix(1, bump, 0.55) * (0.95 + 0.13 * warm))
  c = vec3(c * mix(vec3(1), vec3(1.03, 1, 0.94), warm))
  // Shadows round the edges of the room.
  const v = vec2(p.uv - 0.5)
  c = vec3(c * (1 - 0.24 * smoothstep(0.35, 0.8, length(v))))
  return vec4(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})

// --- Paper ----------------------------------------------------------------------------------------------------------------
const ROWS = 7
/** One corner of a card's mesh. Rows run down from the pin; the lower ones stand off the board. */
const sheet = (v: number, i: number, isShade: boolean) => {
  const c = CARDS.at(i)
  const h = HUNG.at(i)
  const s = hang.at(vec2(i, 0))
  const t = floor(v / 2) / ROWS
  const l = vec2(((v % 2) * 2 - 1) * (c.z + (isShade ? 16 : 1)), (t * 2 - 1) * (c.w + (isShade ? 16 : 1)))
  const flat = vec2(c.xy + spin(l, h.x))
  const off = s.z * t * t
  const lean = vec2(spin(vec2(flat - h.yz), s.x) + h.yz)
  // Nearer the eye it looks larger, and slides from the window's middle.
  const up = vec2(lean + (lean - vec2(800, 450)) * off * 0.045 + vec2(0, -off * 9))
  const cast = vec2(lean + vec2(3 + off * 16, 4 + off * 26))
  return { at: place(isShade ? cast : up), a: vec4(l, i, off), b: vec4(flat, t, s.z) }
}
const shade = shapes(
  { count: (ROWS + 1) * 2, instances: MANY, draw: 'strip', cover: 0.3 },
  (v, i) => sheet(v, i, true),
  s => {
    const c = CARDS.at(s.a.z)
    const soft = 3.5 + s.a.w * 15
    const q = vec2(abs(s.a.xy) - c.zw)
    const a = smoothstep(soft, -soft, q.x) * smoothstep(soft, -soft, q.y) * (0.5 - 0.22 * s.a.w)
    return vec4(vec3(vec3(0.13, 0.07, 0.03) * a), a)
  },
)
/** The sea by night, in a photograph 130 x 115. */
const sea = (q: vec2): vec3 => {
  const y = q.y / 115
  let c = mix(vec3(0.045, 0.07, 0.2), vec3(0.17, 0.26, 0.5), smoothstep(-0.1, 0.72, y))
  const g = vec2(q / 9)
  const h = hash(floor(g.x), floor(g.y), 41)
  c = vec3(c + vec3(1, 0.96, 0.86) * step(0.84, h) * smoothstep(0.17, 0.04, length(vec2(fract(g) - 0.5))) * (0.55 + 0.45 * sin(time * (0.8 + h) + h * 50)))
  const m = vec2(q - vec2(97, 27))
  const disc = smoothstep(11.6, 10.4, length(m)) * smoothstep(9.6, 11, length(vec2(m - vec2(5.5, -4))))
  c = vec3(mix(c, vec3(1, 0.93, 0.72), disc) + vec3(0.42, 0.38, 0.24) * exp(-dot(m, m) / 420) * 0.6)
  for (const k of [0, 1, 2, 3]) {
    const top = 72 + k * 10 + (1.6 + k * 0.7) * sin(q.x * (0.13 - k * 0.018) + time * (0.75 + k * 0.22) * (k % 2 === 0 ? 1 : -1) + k * 2) + sin(q.x * 0.31 + time * 1.1 + k) * 0.7
    const under = smoothstep(-0.6, 0.6, q.y - top)
    const glint = smoothstep(0.62, 0.86, noise(vec2(q.x / 5 + k * 9, q.y / 1.5 - time * 0.7), 43)) * exp(-sq((q.x - 97) / (13 + k * 6)))
    const crest = smoothstep(2.4, 0, abs(q.y - top - 0.8))
    c = mix(c, vec3(mix(vec3(0.13, 0.24, 0.47), vec3(0.05, 0.1, 0.25), k / 3) + vec3(0.32, 0.45, 0.62) * crest * 0.55 + vec3(0.95, 0.86, 0.6) * glint * 0.8), under)
  }
  return c
}
/** A small z at the origin, about one unit tall. */
const zed = (q: vec2): number => {
  const bar = max(abs(q.x) - 0.42, abs(abs(q.y) - 0.45) - 0.09)
  const slash = max(abs(q.x + q.y * 0.82) - 0.13, abs(q.y) - 0.45)
  return min(bar, slash)
}
const cards = shapes(
  { count: (ROWS + 1) * 2, instances: MANY, draw: 'strip', cover: 0.22 },
  (v, i) => sheet(v, i, false),
  s => {
    const c = CARDS.at(s.a.z)
    const h = HUNG.at(s.a.z)
    const kind = floor(h.w + 0.5)
    const q = s.a.xy
    const px = 0.7 / zoom()
    const e = vec2(abs(q) - c.zw)
    let edge = max(e.x, e.y)
    if (kind === 3) {
      edge = max(edge, 12 - length(vec2(e.x, q.y)))
    }
    if (kind === 4) {
      // Perforations: a bite every seven units, all the way round.
      const bite = (x: number): number => (fract(x / 7 + 0.5) - 0.5) * 7
      const nx = length(vec2(e.x, bite(q.y)))
      const ny = length(vec2(bite(q.x), e.y))
      edge = max(edge, 2.3 - min(nx, ny))
    }
    const m = smoothstep(px, -px, edge)
    let col = scene.sample(vec2(toUv(s.b.xy))).rgb as vec3
    if (kind === 4) {
      // The drawing's own dashes stood for the bites: paper here.
      col = mix(vec3(1, 0.975, 0.935), col, smoothstep(-4.5, -6.5, edge + 2.3 - 2.3))
    }
    const photo = kind === 1 || kind === 2
    let gloss = 0
    if (kind === 1) {
      const f = vec2(q + vec2(65, 75))
      const inn = step(0, f.x) * step(f.x, 130) * step(0, f.y) * step(f.y, 115)
      col = mix(col, sea(f), inn)
      gloss = inn
    }
    if (kind === 2) {
      const f = vec2(q + vec2(75.5, 88))
      const inn = step(0, f.x) * step(f.x, 151) * step(0, f.y) * step(f.y, 145)
      gloss = inn
      // Asleep: three small z, one after another, up and away.
      for (const k of [0, 1, 2]) {
        const t = fract(time * 0.16 + k / 3)
        const at = vec2(108 + 24 * t + 4 * sin(t * 7 + k), 52 - 44 * t)
        const r = 5 + 6 * t
        const w = spin(vec2((f - at) / r), 0.25 * sin(t * 5 + k))
        col = mix(col, vec3(0.96, 0.95, 1), smoothstep(0.1, -0.1, zed(w)) * smoothstep(0, 0.16, t) * smoothstep(1, 0.7, t) * inn * 0.9)
      }
      const star = vec2(f / 13)
      const id = hash(floor(star.x), floor(star.y), 45)
      col = vec3(col + vec3(1, 0.95, 0.8) * step(0.86, id) * smoothstep(0.13, 0.02, length(vec2(fract(star) - 0.5))) * inn * step(f.y, 50) * (0.4 + 0.4 * sin(time * 1.3 + id * 60)))
    }
    // How this part of the sheet faces the lamp: the curl turns it away, or toward you.
    const lamp = hang.at(vec2(10, 0))
    const away = clamp((lamp.y - s.b.y) / 500, -1, 1)
    const slope = s.b.w * s.b.z * 2
    const fiber = noise(vec2(s.b.xy / vec2(3.1, 2.3)), 47)
    let lit = 0.93 + 0.13 * drawAt(s.b.xy) - slope * (0.16 + 0.12 * away) + slope * slope * 0.1
    lit = lit * (photo ? 1 : 0.975 + 0.045 * fiber)
    col = vec3(col * lit)
    // A photograph shines, and the shine slides as it bends.
    const band = (q.x * 0.8 + q.y * 0.55 + (lamp.x - s.b.x) * 0.22 + slope * 90) / 46
    col = vec3(col + vec3(1, 0.98, 0.94) * gloss * (0.16 * exp(-sq(band)) + 0.07 * exp(-sq(band - 1.7) * 6)))
    // Its cut edge catches the light above and loses it below.
    const cut = smoothstep(-2.6, -0.6, edge)
    col = vec3(col * (1 + cut * (q.y < 0 ? 0.05 : -0.13)))
    if (kind === 5) {
      const breath = 0.5 - 0.5 * cos(time * 2.1)
      col = mix(col, vec3(col * vec3(1.06, 0.97, 0.7) + vec3(0.1, 0.06, 0)), live.asks * (0.25 + 0.75 * breath))
    }
    return vec4(vec3(col * m), m)
  },
)
// The sprig under the list, cut out of the drawing by its green.
const sprig = shapes(
  { count: 4, instances: 2, draw: 'strip', cover: 0.05 },
  (v, i) => {
    const c = corner(v)
    const d = vec2(324 + c.x * 102, 724 + c.y * 70)
    const lean = 0.035 * sin(time * 0.9) * (0.4 + live.busy) + hang.at(vec2(2, 0)).x * 0.7
    const at = vec2(spin(vec2(d - vec2(402, 680)), lean) + vec2(402, 680) + (i === 0 ? vec2(4, 7) : vec2(0, 0)))
    return { at: place(at), a: vec4(d, i, 0) }
  },
  s => {
    const col = scene.sample(vec2(toUv(s.a.xy))).rgb
    const m = smoothstep(0.02, 0.1, col.g - col.r)
    const a = s.a.z < 0.5 ? m * 0.32 : m
    const c = s.a.z < 0.5 ? vec3(0.13, 0.07, 0.03) : vec3(col * (0.92 + 0.2 * noise(vec2(s.a.xy / 7), 49) + 0.1 * drawAt(s.a.xy)))
    return vec4(vec3(c * a), a)
  },
)

// --- String, tape, pins ------------------------------------------------------------------------------------------------------
const yarn = shapes(
  { count: 34, instances: 4, draw: 'strip', cover: 0.03 },
  (v, i) => {
    const t = floor(v / 2) / 16
    const isRight = i % 2
    const from = isRight === 1 ? vec2(1330, 72) : vec2(330, 290)
    const to = isRight === 1 ? vec2(1300, 486) : vec2(328, 500)
    const swing = hang.at(vec2(isRight === 1 ? 4 : 1, 0)).x
    const bow = 4 * t * (1 - t)
    const d = vec2(mix(from, to, t) + vec2((isRight === 1 ? -9 : 7) * bow - swing * 60 * bow, 0) + (i < 2 ? vec2(3, 5) : vec2(0, 0)))
    return { at: place(vec2(d + vec2(((v % 2) * 2 - 1) * 2.1, 0))), a: vec4((v % 2) * 2 - 1, t, i, 0) }
  },
  s => {
    const twist = 0.72 + 0.28 * sin(s.a.y * 330 + s.a.x * 1.7)
    const m = smoothstep(1, 0.45, abs(s.a.x))
    return s.a.z < 1.5 ? vec4(vec3(0.1, 0.05, 0.02) * m * 0.3, m * 0.3) : vec4(vec3(vec3(0.74, 0.12, 0.09) * twist * (1 - 0.3 * s.a.x) * m), m)
  },
)
// Middle x, y, half its length, turned by.
const TAPES = table([[330, 67, 33, -0.14], [1325, 235, 38, 0.07], [445, 42, 42, -0.35], [1155, 42, 42, 0.31]])
const tapes = shapes(
  { count: 4, instances: 4, draw: 'strip', cover: 0.02 },
  (v, i) => {
    const t = TAPES.at(i)
    const l = vec2(corner(v) * vec2(t.z, 11.5))
    return { at: place(vec2(t.xy + spin(l, t.w))), a: vec4(l, i, t.z) }
  },
  s => {
    const q = s.a.xy
    const saw = abs(fract(q.y / 4.4) - 0.5) * 3.4
    const m = smoothstep(0.6, -0.6, abs(q.x) + saw - s.a.w) * smoothstep(0.7, -0.7, abs(q.y) - 10.8)
    const tone = s.a.z < 0.5 ? vec3(0.6, 0.83, 0.77) : s.a.z < 1.5 ? vec3(0.95, 0.63, 0.7) : vec3(0.91, 0.84, 0.62)
    const crease = noise(vec2(q.x / 3.4, q.y / 22 + s.a.z * 7), 51)
    const a = m * (0.74 + 0.16 * crease)
    return vec4(vec3(tone * (0.92 + 0.16 * crease) * a), a)
  },
)
const PINS = table([[330, 290, 0.02], [328, 500, 0.62], [1330, 72, 0.12], [1300, 486, 0.99]])
const pins = shapes(
  { count: 4, instances: 4, draw: 'strip', cover: 0.02 },
  (v, i) => {
    const at = PINS.at(i)
    const c = corner(v)
    return { at: place(vec2(at.xy + c * 24)), a: vec4(c * 24, at.z, 0) }
  },
  s => {
    const q = s.a.xy
    const w = vec2(q - vec2(7, 10))
    const cast = exp(-(sq((w.x * 0.8 + w.y * 0.6) / 10) + sq((w.x * 0.6 - w.y * 0.8) / 5.5))) * 0.45
    const r = length(q) / 9.4
    const m = smoothstep(1.06, 0.94, r)
    const n = vec3(q.x / 9.4, -q.y / 9.4, sqrt(max(1 - r * r, 0)))
    const tone = s.a.z < 0.05 || s.a.z > 0.9 ? vec3(0.87, 0.2, 0.17) : s.a.z < 0.3 ? vec3(0.96, 0.69, 0.14) : vec3(0.16, 0.42, 0.87)
    const face = clamp(dot(n, normalize(vec3(-0.45, 0.6, 0.66))), 0, 1)
    const c = vec3(tone * (0.42 + 0.72 * face) + vec3(1) * pow(face, 34) * 0.85 + tone * 0.22 * pow(1 - n.z, 2))
    return vec4(vec3(c * m + vec3(0.1, 0.05, 0.02) * cast * (1 - m)), m + cast * (1 - m))
  },
)

// --- The lights: fifteen bulbs on a wire along the top -----------------------------------------------------------------------
const wireAt = (x: number): vec2 => {
  const f = fract((x - 80) / 360)
  return vec2(x, 5 + 27 * 4 * f * (1 - f) + 1.2 * sin(time * 0.8 + x * 0.01) * (0.4 + live.busy))
}
const bulbX = (i: number): number => 101 + i * 99.8
const toneOf = (i: number): vec3 => {
  const k = i % 5
  return k === 0 ? vec3(1, 0.72, 0.3) : k === 1 ? vec3(1, 0.42, 0.34) : k === 2 ? vec3(1, 0.86, 0.52) : k === 3 ? vec3(0.42, 0.8, 0.72) : vec3(0.98, 0.56, 0.66)
}
const lightOf = (i: number): number =>
  0.2 + 0.75 * smoothstep(i + 0.1, i + 0.9, live.turns) + live.busy * 0.22 * (0.5 + 0.5 * sin(time * 1.5 - i * 0.7))
const wire = shapes(
  { count: 194, draw: 'strip', cover: 0.02 },
  v => {
    const at = wireAt(80 + (floor(v / 2) / 96) * 1440)
    return { at: place(vec2(at + vec2(0, ((v % 2) * 2 - 1) * 1.7))), a: vec4((v % 2) * 2 - 1, 0, 0, 0) }
  },
  s => {
    const m = smoothstep(1, 0.5, abs(s.a.x)) * 0.95
    return vec4(vec3(vec3(0.13, 0.17, 0.12) * m), m)
  },
)
const glow = shapes(
  { count: 4, instances: 15, draw: 'strip', cover: 0.5, blend: 'add' },
  (v, i) => {
    const c = corner(v)
    return { at: place(vec2(wireAt(bulbX(i)) + vec2(0, 13) + c * 120)), a: vec4(c, i, lightOf(i)) }
  },
  s => {
    const d = length(s.a.xy)
    const g = sq(clamp(1 - d, 0, 1))
    return vec4(vec3(toneOf(floor(s.a.z + 0.5)) * g * g * 0.52 * s.a.w), 0)
  },
)
const bulbs = shapes(
  { count: 4, instances: 15, draw: 'strip', cover: 0.02 },
  (v, i) => {
    const c = corner(v)
    const lean = 0.09 * sin(time * 1.1 + i * 1.7) * (0.35 + live.busy)
    return { at: place(vec2(wireAt(bulbX(i)) + spin(vec2(c * 17 + vec2(0, 12)), lean))), a: vec4(c * 17 + vec2(0, 12), i, lightOf(i)) }
  },
  s => {
    const q = s.a.xy
    const cap = smoothstep(0.6, -0.6, max(abs(q.x) - 3.3, abs(q.y - 3) - 4))
    const t = clamp((q.y - 6) / 17, 0, 1)
    const wide = 7.4 * sqrt(max(sin(pow(t, 0.72) * PI), 0))
    const m = smoothstep(0.7, -0.7, abs(q.x) - wide) * step(6, q.y) * step(q.y, 23)
    const tone = toneOf(floor(s.a.z + 0.5))
    const core = exp(-(sq(q.x / 4) + sq((q.y - 14) / 6)))
    let c = vec3(tone * (0.5 + 0.55 * s.a.w) + vec3(1, 0.9, 0.7) * core * s.a.w * 0.85)
    c = vec3(c + vec3(1) * smoothstep(1.7, 0.6, length(vec2(q.x + 2.8, (q.y - 11) * 0.6))) * 0.5)
    const a = max(m * 0.96, cap)
    return vec4(vec3(mix(c, vec3(0.13, 0.19, 0.13), cap) * a), a)
  },
)

export default shader({ fps: 30, passes: [dice, hang, board, wall, sprig, yarn, shade, cards, tapes, pins, wire, glow, bulbs] })
