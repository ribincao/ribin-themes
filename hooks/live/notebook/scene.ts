// Notebook. A page on a desk by a window, with a pencil that works when Claude does.
//
// The drawings are the still picture's own, read from it; the paper, the light and everything that moves is made here.
// Move the pointer over the bare page and it draws in pencil; press and drag for ink. Both fade as a page is turned. Claude
// at work (`busy`) picks the pencil up and writes in the margin. Each finished turn (`turns`) adds a stroke to the count,
// 正 by 正 as it is kept at home, and lets the paper plane off its line; while Claude waits on you (`asks`) the pink note
// lifts and glows.
import {
  PI, abs, atan, buffer, clamp, cos, dot, dt, exp, first, floor, fract, int, length, max, min, mix, picture, pointers, scene,
  shader, shapes, sin, size, smoothstep, step, table, time, unsigned, values, vec2, vec3, vec4,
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
const dice = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => vec4(hash(p.cell.x, p.cell.y, 1), 0, 0, 1))
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  return dice.sample(vec2((i + f * f * (3 - 2 * f) + 0.5 + vec2(seed * 37, seed * 71)) / 256)).x
}

// The drawing's own units: 1600 x 900, y down, laid over the window as the still is.
const zoom = (): number => max(size.x / 1600, size.y / 900)
const toDraw = (at: vec2): vec2 => vec2((at.x - size.x / 2) / zoom() + 800, 450 - (at.y - size.y / 2) / zoom())
const toUv = (d: vec2): vec2 => vec2((d.x - 800) * zoom() + size.x / 2, (450 - d.y) * zoom() + size.y / 2) / size as vec2
const place = (d: vec2): vec2 => vec2(vec2(toUv(d)) * 2 - 1)
const spin = (v: vec2, a: number): vec2 => vec2(v.x * cos(a) - v.y * sin(a), v.x * sin(a) + v.y * cos(a))
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
const art = (d: vec2): vec3 => vec3(scene.sample(vec2(toUv(d))).rgb)
const along = (p: vec2, a: vec2, b: vec2): number => {
  const ab = vec2(b - a)
  const ap = vec2(p - a)
  return length(vec2(ap - ab * clamp(dot(ap, ab) / max(dot(ab, ab), 0.0001), 0, 1)))
}

// --- What moves ----------------------------------------------------------------------------------------------------------
// 0: the pencil's point (x, y), its slant, how high it is held. 1: where the point was. 2: turns seen, seconds since the
// last one. 3: the yellow note, 4: the pink one: swing, its speed, lift, its speed. 5: how far along its line it has written.
const REST = vec4(1201, 781, -0.07, 0)
const moves: Buffer = buffer({ size: [6, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const was = moves.at(p.cell)
  if (first) {
    return i < 2 ? vec4(REST) : i === 2 ? vec4(live.turns, 60, 0, 1) : vec4(0)
  }
  const pen = moves.at(vec2(0, 0))
  const run = moves.at(vec2(5, 0)).x
  if (i === 0) {
    // Loops along two ruled lines, a pause for thought between words.
    const row = floor(run) % 2
    const u = fract(run)
    const word = smoothstep(0.06, 0.12, fract(u * 4.2))
    const a = u * 105
    const to = vec4(1216 + u * 236 + 4.5 * cos(a), 700 + row * 28 - 5 * (1 + 0.35 * sin(u * 31)) * sin(a), -0.92 + 0.05 * sin(a * 0.5), 1 - word)
    const work = smoothstep(0.35, 0.65, live.busy)
    const aim = mix(REST, to, work)
    // It has a way to go when it is first picked up: lifted until it is there.
    const far = length(vec2(pen.xy - aim.xy))
    const next = mix(pen, aim, 1 - exp(-dt * mix(3.2, 34, smoothstep(26, 5, far) * work)))
    return vec4(next.xyz, max(aim.w * work, smoothstep(6, 14, far)))
  }
  if (i === 1) {
    return pen
  }
  if (i === 2) {
    const isTurn = live.turns > was.x + 0.6
    return vec4(isTurn ? floor(live.turns + 0.5) : min(was.x, live.turns + 0.5), isTurn ? 0 : min(was.y + dt, 60), 0, 1)
  }
  if (i === 5) {
    return vec4(was.x + dt * 0.085 * live.busy * step(length(vec2(pen.xy - REST.xy)), 900), 0, 0, 1)
  }
  const mid = i === 3 ? vec2(1350, 175) : vec2(1340, 563)
  let push = (0.1 + 0.4 * live.busy) * (noise(vec2(time * 0.5, i * 4.1), 21) - 0.47) * 3
  let lift = 0.1 + 0.05 * sin(time * 0.6 + i * 2) + (i === 4 ? live.asks * (0.42 + 0.2 * sin(time * 2.1)) : 0)
  for (const k of pointers) {
    const d = toDraw(k.at)
    const near = exp(-dot(vec2(d - mid), vec2(d - mid)) / 21000)
    const v = clamp(vec2((d - toDraw(k.was)) / max(dt, 0.008)), vec2(-2400), vec2(2400))
    push += (v.x / 2400) * near * 12
    lift += min(length(v) / 1500, 1) * near * 0.7
  }
  const w = (was.y + (push - was.x * 42) * dt) * exp(-dt * 1.8)
  const l = (was.w + (lift - was.z) * 60 * dt) * exp(-dt * 5)
  return vec4(clamp(was.x + w * dt, -0.12, 0.12), w, clamp(was.z + l * dt, 0, 1), l)
})

// Marks on the page: pencil in x, ink in y. They fade over half a minute.
const marks: Buffer = buffer({ scale: 0.8, float: 16 }, p => {
  const was = marks.at(p.cell)
  const d = toDraw(p.point)
  let lead = was.x * exp(-dt / 16)
  let ink = was.y * exp(-dt / 30)
  const tooth = 0.45 + 0.75 * noise(vec2(p.point / 1.7), 5)
  const a = moves.at(vec2(1, 0))
  const b = moves.at(vec2(0, 0))
  if (b.w < 0.4 && live.busy > 0.4 && length(vec2(a.xy - b.xy)) < 40) {
    lead = max(lead, smoothstep(1.35, 0.35, along(d, a.xy, b.xy)) * 0.85 * tooth)
  }
  for (const k of pointers) {
    if (k.over < 0.5 && k.gone === 0) {
      const from = toDraw(k.was)
      const to = toDraw(k.at)
      const run = length(vec2(to - from))
      if (k.down > 0.5) {
        // A nib: it rests a dot of ink, and thins as it hurries.
        const r = mix(2.6, 1.1, smoothstep(2, 40, run))
        ink = max(ink, smoothstep(r + 0.6, r - 0.6, along(d, from, to)))
      } else if (run > 0.3 && run < 320) {
        const r = mix(1.7, 1, smoothstep(4, 60, run))
        lead = max(lead, smoothstep(r + 0.5, r - 0.7, along(d, from, to)) * tooth * mix(0.75, 0.42, smoothstep(10, 90, run)))
      }
    }
  }
  return vec4(first ? 0 : lead, first ? 0 : ink, 0, 1)
})

// --- The page -------------------------------------------------------------------------------------------------------------
const box = (d: vec2, l: number, t: number, r: number, b: number): number => step(l, d.x) * step(d.x, r) * step(t, d.y) * step(d.y, b)
/** The five strokes of 正 as they are written: x, y to x, y, in a square of 28. */
const STROKES = table([[2, 2, 26, 1.5], [14, 2, 14, 26], [14, 13, 24, 12.5], [6, 11, 6.5, 26], [0, 26.5, 28, 26]])
const page = picture(p => {
  const d = toDraw(p.point)
  const px = 0.6 / zoom()
  // The drawing, except where something will move: there, blank ruled paper.
  const isBlank = max(max(box(d, 236, 254, 374, 352), box(d, 306, 552, 362, 612)), max(max(box(d, 308, 72, 384, 148), box(d, 1188, 742, 1480, 800)), max(box(d, 1244, 62, 1458, 280), box(d, 1200, 456, 1484, 662))))
  const nearLine = abs(fract((d.y - 96) / 28 + 0.5) - 0.5) * 28
  const ruled = mix(vec3(0.965, 0.957, 0.933), vec3(0.737, 0.816, 0.902), smoothstep(0.6 + px, 0.6 - px, nearLine) * step(90, d.y))
  let edge = ruled
  edge = mix(edge, vec3(0.67, 0.67, 0.69), smoothstep(0.7 + px, 0.7 - px, abs(d.x - 1190)) * 0.8)
  let c = vec3(mix(art(d), edge, isBlank))
  // Paper: fibers, a little tooth, a leaf that rises from its binding and falls again.
  const fiber = noise(vec2(d.x / 40, d.y / 2.4), 7) * 0.5 + noise(vec2(d.x / 2.4, d.y / 40), 9) * 0.5
  const tooth = noise(vec2(p.point / 1.6), 11)
  c = vec3(c * (0.972 + 0.03 * fiber + 0.02 * tooth))
  c = vec3(c * (1 - 0.2 * exp(-max(d.x - 80, 0) / 46) + 0.03 * exp(-sq((d.x - 300) / 190))))

  // 正 正 正: one stroke a turn, in red.
  const g = vec2(d - vec2(242, 662))
  if (g.x > -4 && g.x < 134 && g.y > -4 && g.y < 34) {
    const word = clamp(floor(g.x / 44), 0, 2)
    const q = vec2(g.x - word * 44, g.y)
    let s = 0
    for (let k = 0; k < 5; k++) {
      const st = STROKES.at(k)
      const done = clamp(live.turns - word * 5 - k, 0, 1)
      if (done > 0.02) {
        const end = mix(st.xy, st.zw, done)
        s = max(s, smoothstep(1.75, 0.75, along(q, vec2(st.xy), vec2(end))))
      }
    }
    c = mix(c, vec3(c * vec3(0.8, 0.2, 0.17)), s * (0.75 + 0.3 * tooth))
  }
  const m = marks.sample(p.uv)
  c = mix(c, vec3(0.27, 0.27, 0.3), clamp(m.x * 0.92, 0, 0.85))
  c = mix(c, vec3(0.09, 0.15, 0.42), clamp(m.y, 0, 1) * 0.94)

  // Light through a window: four soft panes, crossed by a branch outside.
  const lean = vec2(d.x - 0.42 * d.y, d.y)
  const sway = vec2(sin(time * 0.5), cos(time * 0.37)) * (3 + 9 * live.busy) as vec2
  const pane = (x: number, l: number, r: number): number => smoothstep(l - 26, l + 26, x) * smoothstep(r + 26, r - 26, x)
  const window = (pane(lean.x, -190, 215) + pane(lean.x, 268, 690) + pane(lean.x, 850, 1130) + pane(lean.x, 1182, 1560)) * (pane(lean.y, -200, 372) + pane(lean.y, 440, 1010))
  // Long thin leaves, far enough off to be soft, thickest toward the top right.
  const stalk = vec2(spin(vec2(d + sway), 0.62) / vec2(19, 210))
  const leaf = smoothstep(0.5, 0.8, noise(stalk, 13) * 0.62 + noise(vec2(spin(vec2(d + sway * 1.6), 1.05) / vec2(24, 170)), 15) * 0.38 + 0.16 * smoothstep(300, 1500, d.x - d.y * 0.6) - 0.05)
  const sun = window * (1 - 0.5 * leaf)
  c = vec3(c * mix(vec3(0.915, 0.93, 0.955), vec3(1.035, 1.015, 0.965), sun))

  // The holes go right through: a dark desk below, a lit lip.
  for (const y of [190, 450, 710]) {
    const q = vec2(d - vec2(298, y))
    const r = length(q)
    if (r < 24) {
      const wood = vec3(vec3(0.27, 0.175, 0.115) * (0.7 + 0.5 * noise(vec2(d.x / 30, d.y / 3), 17)) * (0.32 + 0.68 * smoothstep(-3, 9, q.y + q.x * 0.5 + 3)))
      c = mix(c, vec3(0.965, 0.957, 0.933), smoothstep(16.6, 15.6, r))
      c = vec3(c * (1 - 0.13 * smoothstep(20, 15, r)))
      c = mix(c, wood, smoothstep(14 + px, 14 - px, r))
      c = vec3(c + vec3(0.2) * smoothstep(1.4, 0.4, abs(r - 14.4)) * smoothstep(0, 10, q.y))
    }
  }
  const v = vec2(p.uv - 0.5)
  c = vec3(c * (1 - 0.13 * smoothstep(0.35, 0.8, length(v))))
  return vec4(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})

// --- Drawings that stir: the sun turns, the star catches the light --------------------------------------------------------------
const doodles = shapes(
  { count: 4, instances: 2, draw: 'strip', cover: 0.02 },
  (v, i) => {
    const mid = i === 0 ? vec2(346, 110) : vec2(333, 582)
    const l = vec2(corner(v) * (i === 0 ? 34 : 29))
    // Turned a step at a time, as a flip book would.
    const a = i === 0 ? floor(time * 6) * 0.02 : 0.07 * sin(time * 0.8)
    const s = i === 0 ? 1 : 1 + 0.04 * sin(time * 1.6)
    return { at: place(vec2(mid + spin(l, a) * s)), a: vec4(mid + l, i, 0) }
  },
  s => {
    const c = art(vec2(s.a.xy))
    const m = smoothstep(0.12, 0.26, c.r - c.b)
    const q = vec2(s.a.xy - vec2(333, 582))
    const shine = exp(-sq((q.x + q.y * 0.6 - (fract(time * 0.14) * 190 - 70)) / 6)) * step(0.5, s.a.z)
    return vec4(vec3((c + vec3(0.5, 0.48, 0.3) * shine) * m), m)
  },
)

// --- Notes ------------------------------------------------------------------------------------------------------------------
const NOTES = table([[1350, 175, 95, 90], [1340, 563, 130, 85]])
const ROWS = 7
const note = (v: number, i: number, isShade: boolean) => {
  const n = NOTES.at(i)
  const s = moves.at(vec2(3 + i, 0))
  const t = floor(v / 2) / ROWS
  const pad = isShade ? 16 : 1
  const l = vec2(((v % 2) * 2 - 1) * (n.z + pad), (t * 2 - 1) * (n.w + pad))
  const turned = i === 0 ? 0 : 0.0209
  const pin = vec2(n.x, n.y - n.w)
  const flat = vec2(vec2(1340, 560) * i + (i === 0 ? vec2(n.xy + l) : spin(vec2(n.xy + l - vec2(1340, 560)), turned)))
  const lean = vec2(spin(vec2(flat - pin), s.x) + pin)
  const off = s.z * t * t
  const at = isShade ? vec2(lean + vec2(2 + off * 17, 4 + off * 24)) : vec2(lean + (lean - vec2(800, 450)) * off * 0.04 + vec2(0, -off * 9))
  return { at: place(at), a: vec4(l, i, off), b: vec4(flat, t, s.z) }
}
const under = shapes(
  { count: (ROWS + 1) * 2, instances: 2, draw: 'strip', cover: 0.18 },
  (v, i) => note(v, i, true),
  s => {
    const n = NOTES.at(s.a.z)
    const soft = 3.5 + s.a.w * 16
    const q = vec2(abs(s.a.xy) - n.zw)
    const a = smoothstep(soft, -soft, q.x) * smoothstep(soft, -soft, q.y) * (0.36 - 0.13 * s.a.w)
    return vec4(vec3(vec3(0.22, 0.17, 0.16) * a), a)
  },
)
const notes = shapes(
  { count: (ROWS + 1) * 2, instances: 2, draw: 'strip', cover: 0.13 },
  (v, i) => note(v, i, false),
  s => {
    const n = NOTES.at(s.a.z)
    const px = 0.7 / zoom()
    const q = s.a.xy
    const e = vec2(abs(q) - n.zw)
    const m = smoothstep(px, -px, max(e.x, e.y))
    let c = art(vec2(s.b.xy))
    if (s.a.z < 0.5) {
      // C++ blinks: a lid the color of the mask, and a lash line.
      const eye = vec2(abs(s.b.x - 1350) - 13.5, s.b.y - 167.3)
      const shut = step(0.955, fract(time * 0.19)) + step(0.975, fract(time * 0.19 + 0.08))
      if (shut > 0.5) {
        const r = length(eye)
        c = mix(c, art(vec2(s.b.x, 156)), smoothstep(6.6, 5.8, r))
        c = mix(c, vec3(0.357, 0.275, 0.212), smoothstep(1.5, 0.7, abs(eye.y - 1.5 + eye.x * eye.x * 0.09)) * step(abs(eye.x), 5.6))
      }
    }
    const slope = s.b.w * s.b.z * 2
    c = vec3(c * (1.01 - slope * 0.17 + slope * slope * 0.12) * (0.975 + 0.04 * noise(vec2(s.b.xy / 2.6), 23)))
    c = vec3(c * (1 - 0.1 * smoothstep(-3, -0.5, e.y) * step(0, q.y)))
    const breath = 0.5 - 0.5 * cos(time * 2.1)
    c = mix(c, vec3(c * vec3(1.03, 1, 0.96) + vec3(0.05, 0.045, 0.02)), live.asks * breath * s.a.z)
    return vec4(vec3(c * m), m)
  },
)
const TAPES = table([[1350, 82, 36, -0.05], [1337, 478, 36, 0.02]])
const tapes = shapes(
  { count: 4, instances: 2, draw: 'strip', cover: 0.01 },
  (v, i) => {
    const t = TAPES.at(i)
    const l = vec2(corner(v) * vec2(t.z, 11.5))
    return { at: place(vec2(t.xy + spin(l, t.w))), a: vec4(l, i, t.z) }
  },
  s => {
    const q = s.a.xy
    const saw = abs(fract(q.y / 4.4) - 0.5) * 3.4
    const m = smoothstep(0.6, -0.6, abs(q.x) + saw - s.a.w) * smoothstep(0.7, -0.7, abs(q.y) - 10.6)
    const crease = noise(vec2(q.x / 3.4, q.y / 22 + s.a.z * 7), 25)
    const a = m * (0.76 + 0.14 * crease)
    return vec4(vec3((s.a.z < 0.5 ? vec3(0.87, 0.78, 0.58) : vec3(0.95, 0.64, 0.71)) * (0.92 + 0.16 * crease) * a), a)
  },
)

// --- The pencil, turned on its axis: tip at 0, then wood, paint, a band and the rubber ------------------------------------------
const pencil = shapes(
  { count: 4, instances: 2, draw: 'strip', cover: 0.06 },
  (v, i) => {
    const s = moves.at(vec2(0, 0))
    const c = corner(v)
    const l = vec2(c.x * 136 + 127, c.y * (i === 0 ? 18 : 12.5))
    // Held up, it leans to the eye and looks shorter.
    const held = smoothstep(-0.2, -0.8, s.z)
    const d = vec2(s.xy + vec2(0, -7 * s.w) + spin(vec2(l.x * (1 - 0.2 * held), l.y), s.z))
    const cast = vec2(s.xy + spin(vec2(l.x * (1 - 0.2 * held), l.y), s.z + 0.34 * held) + vec2(2, 6 + 4 * s.w))
    return { at: place(i === 0 ? cast : d), a: vec4(l, i, held) }
  },
  s => {
    const x = s.a.x
    const y = s.a.y
    const px = 0.7 / zoom()
    const half = clamp(x * 0.44, 0, 10.8)
    if (s.a.z < 0.5) {
      const soft = 2 + s.a.w * x * 0.04
      const a = smoothstep(soft, -soft, abs(y) - half) * smoothstep(0, 8, x) * smoothstep(258, 248, x) * 0.3
      return vec4(vec3(vec3(0.2, 0.16, 0.17) * a), a)
    }
    const m = smoothstep(px, -px, abs(y) - half) * step(0, x) * smoothstep(255 + px, 255 - px, x - 1.5 * step(8, abs(y)) * 0)
    // Six flats, three to be seen.
    const f = y / 10.8
    const flat = f < -0.36 ? 1.12 : f < 0.36 ? 0.98 : 0.74
    const scallop = 25 + 3.4 * abs(sin(f * PI * 1.5))
    const grain = noise(vec2(x / 14, y * 1.3), 27)
    let c = vec3(vec3(0.965, 0.745, 0.2) * flat + vec3(0.35) * exp(-sq((f + 0.62) / 0.09)))
    c = mix(c, vec3(vec3(0.93, 0.79, 0.6) * (0.86 + 0.2 * grain) * (1.08 - 0.26 * (f + 1) * 0.5 * (x < 24 ? 24 / max(x, 5) : 1) * 0.6)), step(x, scallop))
    c = mix(c, vec3(vec3(0.2, 0.2, 0.22) * (1.2 - f * 0.5)), step(x, 7))
    const metal = step(222, x) * step(x, 238)
    c = mix(c, vec3(vec3(0.74, 0.75, 0.79) * (0.72 + 0.5 * exp(-sq((f + 0.35) / 0.28)) - 0.24 * step(0.6, fract(x / 4))) - vec3(0.12) * smoothstep(0.3, 1, f)), metal)
    c = mix(c, vec3(vec3(0.93, 0.56, 0.6) * (1.1 - 0.3 * (f + 0.4))), step(238, x))
    return vec4(vec3(c * m), m)
  },
)

// --- The paper plane: off its line, once round the page, and home --------------------------------------------------------------
const flight = (t: number): vec2 => {
  const u = clamp(t / 6.5, 0, 1)
  const e = u * u * (3 - 2 * u)
  // Out over the top right, off the page, and in again from the left.
  const x = 300 + e * 1720
  const y = 305 - 240 * sin(min(e * 1.12, 1) * PI * 0.62) + 46 * sin(e * 13) * e * (1 - e) * 2
  return x > 1640 ? vec2(x - 1720, 305 - (2020 - x) * 0.16) : vec2(x, y)
}
const A = vec2(-55, -5)
const B = vec2(65, -40)
const C = vec2(-10, 40)
const D = vec2(-22, 10)
const inTri = (q: vec2, a: vec2, b: vec2, c: vec2): number => {
  const side = (u: vec2, v: vec2): number => (q.x - u.x) * (v.y - u.y) - (q.y - u.y) * (v.x - u.x)
  const s1 = side(a, b)
  const s2 = side(b, c)
  const s3 = side(c, a)
  return max(step(0, min(s1, min(s2, s3))), step(max(s1, max(s2, s3)), 0))
}
const plane = shapes(
  { count: 4, instances: 2, draw: 'strip', cover: 0.08 },
  (v, i) => {
    const t = moves.at(vec2(2, 0)).y
    const isUp = t < 6.5 ? 1 : 0
    const high = isUp * smoothstep(0, 0.7, t) * smoothstep(6.5, 5.6, t)
    const at = flight(t)
    const by = vec2(flight(t + 0.05) - at)
    const nose = clamp(atan(by.y, max(by.x, 0.01)), -0.9, 0.9)
    const home = vec2(300 + 5 * sin(time * 1.05), 305 + 6 * cos(time * 1.05))
    const l = vec2(corner(v) * vec2(72, 48))
    const a = mix(0.05 * sin(time * 1.05), nose + 0.5, high)
    const d = vec2((isUp > 0.5 ? at : home) + spin(vec2(l.x, l.y * (1 - 0.25 * high * sin(t * 2.2))), a) * (1 + 0.16 * high))
    return { at: place(vec2(d + (i === 0 ? vec2(4 + 30 * high, 6 + 62 * high) : vec2(0, 0)))), a: vec4(l, i, high), hide: isUp === 0 && i === 0 }
  },
  s => {
    const q = s.a.xy
    const wing = inTri(q, A, B, D)
    const keel = inTri(q, D, B, C)
    const body = max(wing, keel)
    if (s.a.z < 0.5) {
      return vec4(vec3(vec3(0.2, 0.17, 0.2) * body * 0.17 * s.a.w), body * 0.17 * s.a.w)
    }
    const c = art(vec2(q + vec2(300, 305)))
    const line = smoothstep(0.24, 0.36, c.b - c.r)
    const fill = body * smoothstep(0.02, 0.2, s.a.w)
    const paper = vec3(wing > 0.5 ? vec3(1, 0.995, 0.975) : vec3(0.83, 0.86, 0.915))
    const a = max(line, fill * 0.98)
    return vec4(vec3(mix(paper, vec3(0.227, 0.369, 0.659), line) * a), a)
  },
)

export default shader({ fps: 30, passes: [dice, moves, marks, page, doodles, under, notes, tapes, pencil, plane] })
