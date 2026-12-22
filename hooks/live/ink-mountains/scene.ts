// Ink Mountains. A scroll in wet ink that never quite dries: move the pointer and the mountains run, let go and they settle.
//
// The water in the paper is a real fluid. "flow" carries itself along, "press" finds the pressure that keeps it from piling
// up anywhere (twenty rounds a frame), and "still water" takes that pressure off. What it carries is ink ("dye", a press
// lets a drop fall) and the picture itself ("slip": how far each point of the painting has been dragged from its place).
// Claude at work (`busy`) raises a wind through the mist, each finished turn (`turns`) opens a plum blossom on the branch,
// up to fifteen, and while Claude waits on you (`asks`) the seal glows.
import {
  PI, abs, atan, buffer, clamp, cos, dot, dt, exp, first, floor, fract, int, length, max, min, mix, picture, pointers, pow,
  shader, shapes, sin, size, smoothstep, sqrt, step, time, turn, unsigned, values, vec2, vec3, vec4,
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
// Smooth noise from one read: a sheet of random texels, blended by the reader itself. A seed picks another corner of it.
const dice = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => vec4(hash(p.cell.x, p.cell.y, 1), hash(p.cell.x, p.cell.y, 2), 0, 1))
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  return dice.sample(vec2((i + f * f * (3 - 2 * f) + 0.5 + vec2(seed * 37, seed * 71)) / 256)).x
}
const layered = (q: vec2, seed: number): number =>
  noise(q, seed) * 0.5 + noise(vec2(q * 2.03 + 7), seed + 1) * 0.26 + noise(vec2(q * 4.1 + 3), seed + 2) * 0.15 + noise(vec2(q * 8.3 + 9), seed + 3) * 0.09

// --- The painting, made once: how much ink lies where (r), its warmth (g), the paper's own fibers (b), red (a) -------------
/** A line along a ridge at x (in window heights): steep columns standing out of rolling ground, as the gorges have them. */
const ridge = (x: number, k: number): number => {
  const s = k * 17.3
  const roll = noise(vec2(x * 1.7 + s, k), 101) * 0.6 + noise(vec2(x * 4.1 + s, k), 103) * 0.4
  const crag = 1 - abs(noise(vec2(x * 5.2 + s, 3), 105) * 2 - 1)
  const chip = noise(vec2(x * 17 + s, 5), 107) * 0.6 + noise(vec2(x * 41 + s, 7), 109) * 0.4
  return roll * 0.55 + pow(crag, 1.6) * 0.36 + chip * 0.09
}
// The five lines, worked out once: across, x from 0 to 3 window heights.
const lines5 = buffer({ size: [2048, 5], float: 16, once: true }, p => vec4(ridge(p.uv.x * 3, p.cell.y), 0, 0, 1))
const lineAt = (x: number, k: number): number => lines5.sample(vec2(x / 3, (k + 0.5) / 5)).x
/** How far a range climbs at the window's two sides: x right, y left, z either. */
const sides = (x: number, k: number, wide: number): vec3 => {
  const right = smoothstep(wide * (0.6 + 0.045 * k), wide * (0.95 - 0.02 * k), x)
  const left = smoothstep(wide * (0.31 - 0.05 * k), 0, x)
  return vec3(right, left, max(right, left))
}
const topOf = (x: number, k: number, wide: number): number => {
  const s = sides(x, k, wide)
  const lift = s.x * (0.47 - 0.05 * k) + s.y * (0.33 - 0.045 * k)
  return 0.47 - 0.1 * k - (1 - s.z) * 0.055 * k + lineAt(x * (0.85 + 0.12 * k), k) * (0.07 + lift)
}
const painting = buffer({ scale: 1, once: true }, p => {
  const u = size.y / 945
  const q = vec2(p.point / size.y)
  const wide = size.x / size.y
  // Laid paper: long fibers, a faint grain.
  const fiber = noise(vec2(p.point.x / (90 * u) + noise(vec2(p.point / (60 * u)), 7) * 2, p.point.y / (2.4 * u)), 9) * 0.5 + noise(vec2(p.point.x / (2.6 * u), p.point.y / (70 * u)), 11) * 0.5
  const tooth = noise(vec2(p.point / (1.7 * u)), 13)

  let ink = 0
  let cool = 0
  // From the farthest range to the nearest. Each hides what is behind it, then sinks into mist of its own.
  for (const k of [0, 1, 2, 3, 4]) {
    const near = k / 4
    const x = q.x + noise(vec2(q.y * 9 + k, 2), 15) * 0.012
    // The painting leaves its middle bare: the ground there rises little, at the sides it towers.
    const edge = sides(q.x, k, wide)
    const lift = edge.x * (0.47 - 0.05 * k) + edge.y * (0.33 - 0.045 * k)
    const deep = topOf(x, k, wide) - q.y
    const inside = smoothstep(-0.0012, 0.0016, deep)
    // How steep the slope is, for the strokes to run down it.
    const lean = (lineAt((x + 0.012) * (0.85 + 0.12 * k), k) - lineAt((x - 0.012) * (0.85 + 0.12 * k), k)) * (0.07 + lift) * 40
    const mist = layered(vec2(q.x * 2.6 + k * 5, q.y * 6), 21)
    const foot = 0.1 + lift * 0.42 + (mist - 0.5) * 0.16
    const fade = smoothstep(foot, foot * 0.12, deep)
    // Wash, then the dry strokes: long marks that split where the brush ran out of ink.
    const wash = (0.3 + 0.5 * layered(vec2(q.x * 9 + k * 3, q.y * 7), 25)) * fade
    const run = vec2((q.x + deep * lean * 0.5) * (62 + 26 * near), deep * (9 + 4 * near) + k * 3)
    const stroke = noise(run, 31) * 0.62 + noise(vec2(run * vec2(2.3, 2.9)), 33) * 0.38
    const dry = smoothstep(0.53, 0.72, stroke + (tooth - 0.5) * 0.22) * fade * smoothstep(0, 0.02, deep)
    // The brush leans on the ridge itself, and lifts off it here and there.
    const lineOn = 0.35 + 0.65 * smoothstep(0.3, 0.6, noise(vec2(q.x * 21, k), 35))
    const line = smoothstep(0.0055 + 0.003 * near, 0, abs(deep - 0.002)) * lineOn
    // Moss dots along the near ridges.
    const cell = vec2(q * (88 - 6 * k))
    const spot = vec2(fract(cell) - 0.5 - (vec2(hash(cell.x, cell.y, 41), hash(cell.x, cell.y, 43)) - 0.5) * 0.5)
    const moss = smoothstep(0.34, 0.2, length(vec2(spot.x, spot.y * 1.35))) * step(0.55 + 0.3 * smoothstep(0, 0.05, deep), hash(cell.x, cell.y, 45)) * smoothstep(-0.004, 0.004, deep) * smoothstep(0.075, 0.02, deep) * step(1, k)
    const strength = (0.2 + 0.7 * near * near + 0.1 * near) * (0.3 + 0.7 * edge.z)
    const here = (wash * 0.52 + dry * (0.2 + 0.52 * near) + line * 0.6 + moss * 0.62) * strength
    ink = mix(ink, here, inside)
    cool = mix(cool, 1 - near, inside)
  }

  // Pines on the near crag at the right.
  for (const i of [0, 1, 2, 3]) {
    const fx = wide * (0.8 + 0.047 * i) + 0.02 * hash(i, 1, 51)
    const fy = topOf(fx, 3, wide) - 0.008
    const tall = 0.13 + 0.05 * hash(i, 3, 51)
    const d = vec2(q.x - fx, q.y - fy)
    const h = clamp(d.y / tall, 0, 1)
    const bow = 0.016 * sin(h * 4 + i * 2) + 0.012 * h * (i % 2 === 0 ? 1 : -1)
    const trunk = smoothstep(0.0036 * (1.3 - h), 0.0014 * (1.3 - h), abs(d.x - bow)) * step(0, d.y) * step(d.y, tall)
    ink = max(ink, trunk * (0.72 + 0.25 * tooth))
    for (const j of [0, 1, 2, 3, 4]) {
      // Needles gather in flat clouds, each a fan of short strokes.
      const jh = 0.36 + 0.16 * j
      const side = (hash(i, j, 53) - 0.5) * 0.075 * (1.35 - jh)
      const e = vec2(d.x - 0.016 * sin(jh * 4 + i * 2) - side, d.y - tall * jh)
      const r = 0.03 * (1.4 - 0.75 * jh) * (0.8 + 0.4 * hash(i, j, 55))
      const a = atan(e.y + r * 0.35, e.x)
      const fan = 0.6 + 0.4 * noise(vec2(a * 15, i * 7 + j), 57)
      const rr = length(vec2(e.x / r, (e.y + r * 0.1) / (r * 0.42)))
      const clump = smoothstep(1.08 * fan + 0.2, 0.75 * fan, rr) * step(-r * 0.3, e.y)
      const needle = 0.5 + 0.5 * smoothstep(0.3, 0.62, noise(vec2(a * 26, rr * 2 + j * 3), 59))
      ink = max(ink, clump * needle * 0.93)
    }
  }

  // Water below: a few level strokes, and nothing else.
  const lines = noise(vec2(q.x * 3.2, q.y * 74), 61) * smoothstep(0.46, 0.7, noise(vec2(q.x * 1.7 + 4, q.y * 13), 63))
  const water = smoothstep(0.6, 0.76, lines + (tooth - 0.5) * 0.12) * smoothstep(0.15, 0.1, q.y) * smoothstep(0, 0.02, q.y)
  ink = max(ink, water * 0.24)

  // A boat, moored: one stroke for the hull, one for the awning.
  const b = vec2((q.x - wide * 0.205) / 0.036, (q.y - 0.128) / 0.036)
  const sag = 0.3 * b.x * b.x
  const hull = smoothstep(0.05, -0.03, abs(b.y - sag + 0.02) - 0.135 * (1 - 0.75 * abs(b.x))) * step(abs(b.x), 1.18)
  const roof = smoothstep(0.05, -0.02, abs(length(vec2(b.x / 0.5, b.y / 0.52)) - 0.93) * 0.5 - 0.035) * step(0.08, b.y)
  const shade = smoothstep(1, 0.8, length(vec2(b.x / 0.5, b.y / 0.52))) * step(0.06, b.y) * 0.3
  const mast = smoothstep(0.035, 0.01, abs(b.x - 0.78 - b.y * 0.03)) * step(0.1, b.y) * step(b.y, 1.75)
  const shadow = smoothstep(1, 0.1, abs(b.x) * 0.8) * smoothstep(0.1, 0, abs(b.y + 0.42 + 0.06 * sin(b.x * 9))) * 0.35
  ink = max(ink, max(max(hull * 0.9, roof * 0.72), max(max(shade, shadow), mast * 0.6)))

  // The seal, cut in red at the foot of the right margin: C++.
  const s = vec2((p.point.x - (size.x - 62 * u)) / (21 * u), (p.point.y - 150 * u) / (21 * u))
  const worn = noise(vec2(s * 6), 71)
  const plate = smoothstep(0.05, -0.02, max(abs(s.x), abs(s.y)) - 1 + (worn - 0.5) * 0.12)
  const arc = abs(length(vec2(s.x + 0.38, s.y)) - 0.4) - 0.085
  const c = max(arc, s.x + 0.38 - 0.24)
  const plus = (o: number): number => {
    const e = vec2(abs(s.x - o), abs(s.y))
    return min(max(e.x - 0.2, e.y - 0.065), max(e.x - 0.065, e.y - 0.2))
  }
  const cut = smoothstep(0.03, -0.02, min(c, min(plus(0.18), plus(0.68))))
  const border = smoothstep(0.03, -0.01, abs(max(abs(s.x), abs(s.y)) - 0.84) - 0.028)
  const red = plate * (1 - max(cut, border)) * smoothstep(0.1, 0.34, worn + 0.12)
  return vec4(clamp(ink, 0, 1), cool, fiber * 0.65 + tooth * 0.35, red)
})

// --- Water in the paper ------------------------------------------------------------------------------------------------
const GRID = [192, 120] as const
const cellAt = (d: vec2): vec2 => vec2(d.x / 192, d.y / 120)
// Speeds are in window widths a second across, window heights a second up.
const flow: Buffer = buffer({ size: GRID, float: 16 }, p => {
  const here = calm.sample(p.uv).xy
  let v = vec2(calm.sample(vec2(p.uv - here * dt)).xy * exp(-dt * 1.15))
  // Air over the wet paper: next to nothing at rest, a wind from the left while Claude works.
  const q = vec2(p.uv * vec2(3.2, 2.1) + vec2(-time * 0.05, time * 0.03))
  const curl = vec2(noise(vec2(q + vec2(0, 0.2)), 81) - noise(vec2(q - vec2(0, 0.2)), 81), noise(vec2(q - vec2(0.2, 0)), 81) - noise(vec2(q + vec2(0.2, 0)), 81))
  v = vec2(v + (curl * (0.012 + 0.1 * live.busy) + vec2(0.012 * live.busy, 0)) * dt)
  for (const k of pointers) {
    if (k.gone === 0) {
      const ab = vec2(k.at - k.was)
      const ap = vec2(p.point - k.was)
      const t = clamp(dot(ap, ab) / max(dot(ab, ab), 0.001), 0, 1)
      const near = exp(-sq(length(vec2(ap - ab * t)) / 46))
      const push = vec2(ab / size / max(dt, 0.008))
      v = mix(v, vec2(clamp(push * 0.5, vec2(-0.42), vec2(0.42))), near * smoothstep(0, 3, length(ab)))
      // A drop falls and pushes outward.
      const out = vec2(p.point - k.at)
      v = vec2(v + (out / size) * k.down * smoothstep(0.35, 0, k.age) * exp(-sq(length(out) / 52)) * 16 * dt)
    }
  }
  const wall = smoothstep(0, 0.02, min(min(p.uv.x, 1 - p.uv.x), min(p.uv.y, 1 - p.uv.y)))
  return vec4(first ? vec2(0, 0) : vec2(v * wall), 0, 1)
})
const piled = buffer({ size: GRID, float: 16 }, p => {
  const l = flow.at(vec2(p.cell - vec2(1, 0))).x
  const r = flow.at(vec2(p.cell + vec2(1, 0))).x
  const b = flow.at(vec2(p.cell - vec2(0, 1))).y
  const t = flow.at(vec2(p.cell + vec2(0, 1))).y
  return vec4(0.5 * ((r - l) * 192 + (t - b) * 120), 0, 0, 1)
})
const press: Buffer = buffer({ size: GRID, float: 16, repeat: 20 }, p => {
  const n = press.at(vec2(p.cell + vec2(1, 0))).x + press.at(vec2(p.cell - vec2(1, 0))).x + press.at(vec2(p.cell + vec2(0, 1))).x + press.at(vec2(p.cell - vec2(0, 1))).x
  // Each frame starts from most of the last one's answer.
  return vec4((n * (turn === 0 ? 0.9 : 1) - piled.at(p.cell).x) / 4, 0, 0, 1)
})
const calm: Buffer = buffer({ size: GRID, float: 16 }, p => {
  const v = flow.at(p.cell).xy
  const g = vec2(
    press.at(vec2(p.cell + vec2(1, 0))).x - press.at(vec2(p.cell - vec2(1, 0))).x,
    press.at(vec2(p.cell + vec2(0, 1))).x - press.at(vec2(p.cell - vec2(0, 1))).x,
  )
  return vec4(vec2(v - vec2(g * 0.5) * vec2(1 / 192, 1 / 120)), 0, 1)
})
// Ink let fall by a press, and the thin wash a moving pointer leaves.
const dye: Buffer = buffer({ size: [504, 315], float: 16 }, p => {
  const v = calm.sample(p.uv).xy
  const from = vec2(p.uv - v * dt)
  // Along one diagonal, then the other, frame about.
  const o = vec2(vec2(2.4, 2.4 * (floor(time * 30) % 2 === 0 ? 1 : -1)) / size)
  // It soaks outward a little as it goes.
  const near = (dye.sample(vec2(from + o)).x + dye.sample(vec2(from - o)).x) / 2
  let ink = mix(dye.sample(from).x, near, 0.2) * exp(-dt * 0.11)
  for (const k of pointers) {
    if (k.gone === 0) {
      const d = length(vec2(p.point - k.at))
      const rough = 0.75 + 0.5 * noise(vec2(p.point / 9 + k.at), 83)
      ink += k.down * smoothstep(0.3, 0, k.age) * exp(-sq(d / (19 * rough))) * dt * 7.5
      const ab = vec2(k.at - k.was)
      const ap = vec2(p.point - k.was)
      const t = clamp(dot(ap, ab) / max(dot(ab, ab), 0.001), 0, 1)
      ink += exp(-sq(length(vec2(ap - ab * t)) / (9 * rough))) * smoothstep(1, 14, length(ab)) * 0.026
    }
  }
  return vec4(first ? 0 : min(ink, 1.5), 0, 0, 1)
})
// How far the painting has been dragged, and the pull that brings it home.
const slip: Buffer = buffer({ size: [384, 240], float: 16 }, p => {
  const v = calm.sample(p.uv).xy
  const from = vec2(p.uv - v * dt)
  const d = vec2((slip.sample(from).xy - v * dt) * exp(-dt * 0.62) * smoothstep(0, 0.05, min(min(p.uv.x, 1 - p.uv.x), min(p.uv.y, 1 - p.uv.y))))
  return vec4(first ? vec2(0, 0) : clamp(d, vec2(-0.2), vec2(0.2)), 0, 1)
})

// --- What shows --------------------------------------------------------------------------------------------------------
const INK = vec3(0.075, 0.08, 0.1)
const scroll = picture(p => {
  const u = size.y / 945
  const d = slip.sample(p.uv).xy
  const art = painting.sample(vec2(p.uv + d))
  const own = painting.sample(p.uv).b
  const paper = vec3(vec3(0.957, 0.937, 0.888) * (0.965 + 0.06 * own))
  let c = paper

  // A pale sun, high on the left, behind everything.
  const sun = length(vec2(p.point - vec2(size.x * 0.2, size.y * 0.8))) / (44 * u)
  c = mix(c, vec3(0.86, 0.4, 0.27), smoothstep(1.02, 0.95, sun + (own - 0.5) * 0.14) * (0.42 + 0.3 * own))

  // Ink that has been dragged thins out, so black strokes swept to and fro under the pointer never flicker.
  const spread = length(d) * 14
  const still = 1 - 0.72 * smoothstep(0.05, 0.3, length(calm.sample(p.uv).xy))
  const laid = art.r * (1 - 0.76 * smoothstep(0, 1, spread)) * still
  // Ink in layers: thin is blue-grey, thick is black. Where a wash dried its rim is darker.
  const drip = dye.sample(p.uv).x
  const thick = drip * (0.35 + 1.3 * own) * still
  const rim = exp(-sq((thick - 0.13) / 0.05)) * 0.2
  const tone = mix(INK, vec3(0.2, 0.27, 0.36), clamp(art.g * 0.75 + (1 - laid) * 0.15, 0, 1))
  c = mix(c, tone, clamp(laid * (0.86 + 0.28 * (own - 0.5)), 0, 0.96))
  c = mix(c, mix(vec3(0.24, 0.28, 0.35), INK, smoothstep(0.05, 0.7, thick)), clamp(1 - exp(-thick * 2.1) + rim, 0, 0.95))

  // Mist goes by, lit paper showing through.
  const m = vec2(p.uv.x * 2.4 - time * (0.006 + 0.012 * live.busy) + d.x * 3, p.uv.y * 5.2 + d.y * 3)
  const mist = smoothstep(0.42, 0.78, noise(m, 91) * 0.62 + noise(vec2(m * 2.3 + 5), 93) * 0.38) * smoothstep(0.08, 0.3, p.uv.y) * smoothstep(0.78, 0.5, p.uv.y)
  c = mix(c, paper, mist * (0.5 + 0.2 * live.busy))

  // The seal, warm while Claude waits on you.
  const glow = live.asks * (0.5 + 0.5 * sin(time * 2.4))
  c = mix(c, vec3(vec3(0.74, 0.16, 0.12) + vec3(0.2, 0.1, 0.02) * glow), painting.sample(p.uv).a * 0.94)
  const halo = length(vec2(p.point - vec2(size.x - 62 * u, 150 * u))) / (54 * u)
  c = mix(c, vec3(0.93, 0.45, 0.3), glow * 0.36 * smoothstep(1, 0.3, halo) * (1 - painting.sample(p.uv).a))

  // Old paper, a shade browner at its edges.
  const v = vec2(p.uv - 0.5)
  c = vec3(c * (1 - vec3(0.09, 0.13, 0.2) * smoothstep(0.24, 0.72, length(v))))
  return vec4(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})

// --- The plum branch: in from the upper right, a blossom for each turn Claude has finished ------------------------------
/** A point along one of the branch's four limbs, t from 0 to 1, in units of 1/945 of the window's height from its corner. */
const limbAt = (k: number, t: number): vec2 => {
  const main = (s: number): vec2 => vec2(-420 * s + 26 * sin(s * 7), -96 * s - 80 * s * s + 13 * sin(s * 11 + 1) + 6 * sin(s * 23))
  if (k < 0.5) {
    return vec2(main(t) + vec2(10, -34))
  }
  const from = k < 1.5 ? 0.3 : k < 2.5 ? 0.52 : 0.72
  const to = k < 1.5 ? vec2(-105, -128) : k < 2.5 ? vec2(-98, 84) : vec2(-34, -108)
  return vec2(main(from) + vec2(10, -34) + to * t + vec2(11 * sin(t * 8 + k), 9 * sin(t * 6 + k * 2)))
}
const sway = (at: vec2, seed: number): vec2 =>
  vec2(at + vec2(1.2, 2.2) * (sin(time * 0.8 + seed) * (0.6 + 2 * live.busy) * length(at) / 420))
const SEGS = 26
const wood = shapes(
  { count: (SEGS + 1) * 2, instances: 4, draw: 'strip', cover: 0.02 },
  (v, i) => {
    const t = floor(v / 2) / SEGS
    const side = (v % 2) * 2 - 1
    const a = limbAt(i, t)
    const b = limbAt(i, t + 0.02)
    const n = vec2(b.y - a.y, a.x - b.x)
    const thick = (i < 0.5 ? mix(11, 1.6, sqrt(t)) : mix(4.4, 1, t)) * (0.72 + 0.55 * noise(vec2(t * 19, i), 95))
    const at = vec2(sway(a, 0) + (n / max(length(n), 0.001)) * side * thick)
    const u = size.y / 945
    return { at: vec2((vec2(size + at * u) / size) * 2 - 1), a: vec4(t, side, i, 0) }
  },
  s => {
    const dry = noise(vec2(s.a.x * 60 + s.a.z * 9, s.a.y * 2.2 + s.a.z), 97)
    const m = smoothstep(1, 0.72, abs(s.a.y) + (noise(vec2(s.a.x * 90, s.a.z + 3), 99) - 0.5) * 0.5)
    const a = m * (0.96 - 0.5 * smoothstep(0.6, 0.85, dry))
    return vec4(vec3(INK * a), a)
  },
)
const BLOOMS = 24
const blossoms = shapes(
  { count: 4, instances: BLOOMS, draw: 'strip', cover: 0.04 },
  (v, i) => {
    const u = size.y / 945
    // The first nine are buds that never open; the rest wait for a turn each.
    const isBud = i < 9
    const n = i - 9
    const h1 = hash(i, 1, 111)
    const h2 = hash(i, 2, 111)
    const limb = floor(h1 * 3.999)
    const spot = limbAt(limb, isBud ? 0.3 + 0.7 * h2 : fract(0.38 + n * 0.381) * 0.8 + 0.2)
    const open = isBud ? 1 : smoothstep(n + 0.1, n + 0.9, live.turns)
    const r = (isBud ? 5 + 2 * h2 : 14.5 + 6 * h2) * (0.25 + 0.75 * open) * step(0.01, open)
    const c = vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
    const at = vec2(sway(spot, 0) + vec2(h2 - 0.5, h1 - 0.5) * 9 + c * r * 1.15)
    return { at: vec2((vec2(size + at * u) / size) * 2 - 1), a: vec4(c * 1.15, isBud ? 1 : 0, h1 * 6.3), b: vec4(h2, open, r * u, 0), hide: r < 0.4 }
  },
  s => {
    const q = s.a.xy
    const d = length(q)
    const edge = 2 / max(s.b.z, 2)
    // Five round petals, washed pink from the rim to nearly white, with a dark heart.
    const a = atan(q.y, q.x) + s.a.w
    const petal = 0.7 + 0.27 * abs(cos(a * 2.5)) + 0.02 * sin(a * 11)
    const m = smoothstep(petal + edge * 0.5, petal - edge * 0.5, d)
    const wash = mix(vec3(0.98, 0.83, 0.82), vec3(0.86, 0.29, 0.34), smoothstep(0.25, 0.98, d / petal) * (0.62 + 0.35 * noise(vec2(q * 4 + s.b.x * 30), 113)))
    const seam = smoothstep(0.16, 0, abs(cos(a * 2.5))) * smoothstep(0.2, 0.7, d) * 0.4
    let c = vec3(wash * (1 - seam * 0.4))
    const hair = smoothstep(0.24, 0.05, abs(sin(a * 6.5))) * smoothstep(0.52, 0.44, d) * step(0.1, d)
    c = mix(c, vec3(0.62, 0.16, 0.17), hair * 0.75)
    c = mix(c, vec3(0.93, 0.72, 0.26), smoothstep(0.1, 0.02, abs(d - 0.5 + 0.05 * sin(a * 13))) * smoothstep(0.35, 0.1, abs(sin(a * 6.5))))
    c = mix(c, vec3(0.5, 0.3, 0.16), smoothstep(0.13, 0.08, d))
    const bud = smoothstep(0.86, 0.66, d)
    const budTone = mix(vec3(0.86, 0.3, 0.34), vec3(0.6, 0.1, 0.16), smoothstep(0.2, 0.9, d))
    const alpha = mix(m, bud, s.a.z) * 0.95
    return vec4(vec3(mix(c, budTone, s.a.z) * alpha), alpha)
  },
)

export default shader({ fps: 30, passes: [dice, lines5, painting, flow, piled, press, calm, dye, slip, scroll, wood, blossoms] })
