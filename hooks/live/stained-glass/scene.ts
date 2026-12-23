// Stained Glass. A limestone wall with leaded windows in it, and the sun behind them: a valley in one, a rose over three
// small lights in the other.
//
// Every pane is cut once, by "ink" (its color, and how far the nearest lead is) and "cut" (its middle, which pane it is, how
// far the stone is). "panes" is the glass with the light in it, and all the rest is that light, followed: from each point of
// the floor back to the sun, through whichever pane it came by, and through the air of the room a step at a time. The pointer
// is the sun, so the colors on the floor go the other way. Press and the panes light one after another, outward. Claude at
// work (`busy`) parts the clouds, each finished turn (`turns`) lights one more of the rose's fifteen petals, and while Claude
// waits on you (`asks`) the heart of the rose breathes.
import {
  PI, abs, atan, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, fresh, int, length, max, min, mix, mod,
  normalize, picture, pointers, pow, shader, shapes, sin, size, smoothstep, sqrt, step, time, unsigned, values, vec2, vec3, vec4,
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
const layered = (q: vec2, seed: number): number => noise(q, seed) * 0.55 + noise(vec2(q * 2.1 + 7), seed + 1) * 0.29 + noise(vec2(q * 4.3 + 3), seed + 2) * 0.16

// Everything is laid out in window heights, y up. The valley keeps its place from the left side, the rose from the right.
// A window as narrow as a phone has room for the rose alone.
const wide = (): number => size.x / size.y
const isNarrow = (): boolean => size.x < size.y
const VALLEY = [0.275, 0.25] as const
const roseAt = (): vec2 => vec2(isNarrow() ? wide() / 2 : wide() - 0.255, 0.755)

// --- Cutting the glass -------------------------------------------------------------------------------------------------------------
const RUBY = vec3(0.78, 0.05, 0.1)
const COBALT = vec3(0.06, 0.17, 0.66)
const GOLD = vec3(1, 0.68, 0.14)
const EMERALD = vec3(0.05, 0.47, 0.27)
const AQUA = vec3(0.4, 0.77, 0.82)
const ROSE = vec3(0.95, 0.42, 0.5)
const PALE = vec3(0.93, 0.92, 0.8)
/** How far q is outside a pointed window: half as wide as w, its arch springing from y 0, its sill h below. */
const arch = (q: vec2, w: number, h: number): number => (q.y > 0 ? length(vec2(abs(q.x) + w, q.y)) - 2 * w : max(abs(q.x) - w, -q.y - h))
/** How far x is from the nearest line of a set `gap` apart. */
const line = (x: number, gap: number): number => (0.5 - abs(fract(x / gap) - 0.5)) * gap
/** How far q is outside an ellipse, near enough. */
const oval = (q: vec2, a: number, r: vec2): number => {
  const t = vec2(q.x * cos(a) + q.y * sin(a), q.y * cos(a) - q.x * sin(a))
  return (length(vec2(t / r)) - 1) * min(r.x, r.y)
}

/** The pane at q: c its color, d how far its lead is, at its middle, id a number of its own (100 on: petals; 120: the heart), out how far the stone is. */
const leaded = (q: vec2) => {
  let c = vec3(0)
  let d = 9
  let at = vec2(q)
  let id = 0
  let out = 9
  /** Lays a piece over what is there: s how far outside it q is, own how far the leads within it are. */
  const lay = (s: number, own: number, color: vec3, middle: vec2, name: number) => {
    if (s < 0) {
      d = min(-s, own)
      c = vec3(color)
      at = vec2(middle)
      id = name
    } else {
      d = min(d, s)
    }
  }

  const r0 = roseAt()
  const v = vec2(q - vec2(VALLEY[0], VALLEY[1]))
  if (!isNarrow() && q.x < wide() * 0.5) {
    // The valley: a low sun, rings of sky round it, three ranges, a river, and tulips on the near bank.
    out = arch(vec2(v.x, v.y - 0.44), 0.118, 0.44)
    if (out < 0) {
      const sun = vec2(v - vec2(0.018, 0.425))
      const r = length(sun)
      const ring = r < 0.075 ? 0 : r < 0.122 ? 1 : r < 0.178 ? 2 : 3
      const a = mod(atan(sun.y, sun.x) + ring * 0.21, 2 * PI)
      const part = (2 * PI) / (9 + 3 * ring)
      const n = floor(a / part)
      const edge = min(min(abs(r - 0.075), abs(r - 0.122)), min(abs(r - 0.178), 9))
      const m = (n + 0.5) * part - ring * 0.21
      const mr = ring === 0 ? 0.055 : ring === 1 ? 0.098 : ring === 2 ? 0.15 : 0.21
      const tone = hash(n, ring, 3)
      const sky = ring === 0 ? mix(GOLD, vec3(1, 0.55, 0.2), tone) : ring === 1 ? mix(vec3(1, 0.56, 0.36), ROSE, tone) : ring === 2 ? mix(vec3(0.74, 0.4, 0.68), vec3(0.42, 0.42, 0.85), tone) : mix(COBALT, vec3(0.16, 0.36, 0.8), tone)
      lay(-1, min(edge, line(a, part) * r), sky, vec2(q - sun + vec2(cos(m), sin(m)) * mr), 1 + ring * 20 + n)
      lay(r - 0.034, 9, vec3(1, 0.9, 0.6), vec2(q - sun), 80)
      for (const i of [0, 1, 2]) {
        const top = 0.325 - 0.075 * i + (0.03 - 0.004 * i) * sin(v.x * (27 - 5 * i) + 0.9 + i * 2.3) + 0.008 * sin(v.x * 61 + i)
        const gap = 0.062 + 0.008 * i
        const x = v.x + v.y * (i === 1 ? -0.5 : 0.45) + i * 0.021
        const k = floor(x / gap)
        const t = hash(k, i, 5)
        const land = i === 0 ? mix(vec3(0.3, 0.3, 0.72), vec3(0.46, 0.34, 0.7), t) : i === 1 ? mix(vec3(0.05, 0.4, 0.5), vec3(0.1, 0.5, 0.5), t) : mix(EMERALD, vec3(0.36, 0.6, 0.14), t)
        lay((v.y - top) * 0.8, line(x, gap) * 0.9, land, vec2(q.x - v.x + (k + 0.5) * gap - i * 0.021, VALLEY[1] + 0.28 - 0.075 * i), 100 - 10 * i - 5 + k * 0.1)
      }
      // The river comes down the middle, wider as it nears.
      const near = clamp(1 - v.y / 0.235, 0, 1)
      const mid = 0.016 + 0.032 * sin(v.y * 27 + 0.4)
      const w = 0.006 + 0.05 * near * near
      const bank = max((abs(v.x - mid) - w) * 0.85, v.y - 0.232)
      const flow = v.y + 0.012 * sin(v.x * 40)
      const k = floor(flow / 0.042)
      lay(bank, line(flow, 0.042), mix(AQUA, vec3(0.62, 0.9, 0.9), hash(k, 1, 7)), vec2(q.x - v.x + 0.02, VALLEY[1] + (k + 0.5) * 0.042), 60 + k)
      for (const f of [[-0.073, 0.168, 0.1], [-0.036, 0.112, -0.12], [0.078, 0.142, -0.1]] as const) {
        const b = vec2(v - vec2(f[0], f[1]))
        const bend = f[2] * b.y * 0.8
        const base = vec2(q - b)
        // A leaf to each side of the stem, then the flower.
        for (const side of [-1, 1]) {
          lay(oval(vec2(b - vec2(bend + side * 0.017, -f[1] + 0.045 + side * 0.01)), side * -0.26, vec2(0.0115, 0.056)), 9, side < 0 ? vec3(0.12, 0.55, 0.22) : vec3(0.3, 0.66, 0.18), vec2(base + vec2(side * 0.017, 0.045 - f[1])), 40 + side + f[0] * 30)
        }
        if (b.y < 0 && abs(b.x - bend) < 0.0022) {
          d = 0
        }
        for (const side of [-1, 1]) {
          lay(oval(vec2(b - vec2(side * 0.0125, 0.018)), side * -0.28, vec2(0.0125, 0.028)), 9, side < 0 ? RUBY : vec3(0.88, 0.16, 0.16), vec2(base + vec2(side * 0.0125, 0.018)), 50 + side + f[0] * 30)
        }
        lay(oval(vec2(b - vec2(0, 0.015)), 0, vec2(0.0115, 0.027)), 9, vec3(1, 0.42, 0.24), vec2(base + vec2(0, 0.015)), 55 + f[0] * 30)
      }
    }
  } else {
    // The rose, by circles: a heart, five petals, fifteen round panes, and blue between.
    const p = vec2(q - r0)
    const r = length(p)
    const a = atan(p.x, p.y)
    const rose = r - 0.158
    // Three lights under it.
    const n3 = clamp(floor((q.x - r0.x) / 0.104 + 0.5), -1, 1)
    const l = vec2(q.x - r0.x - n3 * 0.104, q.y - 0.45)
    const lights = arch(l, 0.0445, 0.2)
    out = min(rose, lights)
    if (rose < 0) {
      const five = (2 * PI) / 5
      const f5 = floor(a / five + 0.5)
      const part = (2 * PI) / 15
      const n = floor(a / part + 0.5)
      const half = floor(a / part)
      const isFar = r > 0.093
      const tone = hash(isFar ? half : floor(a / five), isFar ? 1 : 2, 9)
      const m = isFar ? (half + 0.5) * part : (floor(a / five) + 0.5) * five
      lay(-1, min(abs(r - 0.093), isFar ? line(a, part) * r : line(a, five) * r), mix(COBALT, vec3(0.1, 0.32, 0.78), tone), vec2(r0 + vec2(sin(m), cos(m)) * (isFar ? 0.128 : 0.07)), 10 + tone)
      const to5 = vec2(sin(f5 * five), cos(f5 * five))
      lay(length(vec2(p - to5 * 0.0635)) - 0.0265, 9, mod(f5, 2) < 0.5 ? RUBY : vec3(0.86, 0.12, 0.24), vec2(r0 + to5 * 0.0635), 20 + f5)
      lay(r - 0.0335, 9, GOLD, r0, 120)
      const to = vec2(sin(n * part), cos(n * part))
      const g = mod(n, 3)
      lay(length(vec2(p - to * 0.1195)) - 0.0212, 9, g < 0.5 ? GOLD : g < 1.5 ? ROSE : vec3(0.28, 0.74, 0.62), vec2(r0 + to * 0.1195), 100 + mod(n, 15))
      const k = floor(a / (part / 2))
      const rim = (k + 0.5) * (part / 2)
      lay(0.147 - r, line(a, part / 2) * r, mod(k, 2) < 0.5 ? RUBY : EMERALD, vec2(r0 + vec2(sin(rim), cos(rim)) * 0.152), 30 + mod(k, 30))
    } else if (lights < 0) {
      // Pale diamonds, a round of color among them, and a colored edge.
      const u = vec2(l.x / 0.0345 + l.y / 0.046, l.x / 0.0345 - l.y / 0.046)
      const cell = floor(u)
      const mid = vec2(((cell.x + cell.y + 1) / 2) * 0.0345, ((cell.x - cell.y) / 2) * 0.046)
      const t = hash(cell.x + n3 * 9, cell.y, 11)
      const tint = t < 0.42 ? PALE : t < 0.62 ? vec3(0.98, 0.83, 0.5) : t < 0.82 ? vec3(0.66, 0.86, 0.84) : vec3(0.95, 0.7, 0.7)
      lay(-1, min(line(u.x, 1), line(u.y, 1)) * 0.0276, tint, vec2(q - l + mid), 5 + t)
      const y = l.y + 0.075
      lay(length(vec2(l.x, y)) - 0.0265, 9, n3 === 0 ? RUBY : COBALT, vec2(q - l + vec2(0, -0.075)), 70 + n3)
      lay(length(vec2(l.x, y)) - 0.0115, 9, GOLD, vec2(q - l + vec2(0, -0.075)), 75 + n3)
      const e = floor(l.y / 0.032)
      lay(-0.0085 - lights, line(l.y, 0.032), mod(e + n3, 2) < 0.5 ? vec3(0.1, 0.3, 0.75) : vec3(0.82, 0.12, 0.16), vec2(q.x, q.y - l.y + (e + 0.5) * 0.032), 40 + e + n3 * 0.3)
    }
  }
  return { c, d: min(d, -out), at, id, out }
}
const ink = buffer({ scale: 1, float: 16, once: true }, p => {
  const g = leaded(vec2(p.point / size.y))
  // Each pane was rolled by hand: streaks in the color, and no two alike.
  const q = vec2(p.point / size.y)
  const a = g.id * 2.4
  const s = vec2(q.x * cos(a) + q.y * sin(a), (q.y * cos(a) - q.x * sin(a)) * 0.22)
  const streak = layered(vec2(s * 70 + g.id), 13)
  const own = hash(g.id * 16, g.at.x * 90, 15)
  return vec4(vec3(pow(g.c, vec3(1.25 - 0.55 * streak)) * (0.8 + 0.3 * own + 0.25 * (streak - 0.5))), g.d * 100)
})
const cut = buffer({ scale: 1, float: 16, once: true }, p => {
  const g = leaded(vec2(p.point / size.y))
  return vec4(g.at, g.id, g.out * 10)
})

// --- The sun -----------------------------------------------------------------------------------------------------------------------
// Where it stands behind the wall, eased: x and y in window heights; then busy and asks.
const sky: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  const was = sky.at(vec2(0, 0))
  let to = vec2(wide() * (0.5 + 0.17 * sin(time * 0.06 + 0.6)), 0.7 + 0.08 * sin(time * 0.043))
  for (const k of pointers) {
    if (k.gone === 0) {
      to = vec2(k.at / size.y)
    }
  }
  if (first || fresh) {
    return vec4(to, live.busy, live.asks)
  }
  // It never hurries: colors swept to and fro over the floor are a flicker, and the app stops a scene that flickers.
  const go = vec2((to - was.xy) * (1 - exp(-dt * 2.2)))
  const far = length(go)
  const most = 0.45 * dt
  const at = vec2(was.xy + go * (far > most ? most / far : 1))
  return vec4(at, mix(was.zw, vec2(live.busy, live.asks), 1 - exp(-dt * 1.4)))
})
/** How far a ray goes to the side and up, for each step it goes back to the wall. */
const ray = (): vec2 => {
  const s = sky.at(vec2(0, 0))
  return vec2((s.x - wide() / 2) * 1.25, 0.95 + 1.35 * clamp(s.y, 0, 1))
}

/** How brightly the sun stands in a pane: `at` its middle, or the place itself for a softer light. */
const shine = (q: vec2, id: number, glow: number): number => {
  const s = sky.at(vec2(0, 0))
  const cloud = noise(vec2(q * 3.1 + vec2(time * 0.045, 0)), 21)
  let b = 0.8 + 0.42 * (cloud - 0.5) * (1 - 0.6 * s.z) + 0.2 * s.z
  b += 0.36 * exp(-sq(length(vec2(q - s.xy)) / 0.17))
  if (id > 99.5 && id < 115.5) {
    // Petals wait in the dusk until their turn is done.
    b *= mix(0.38, 1.1, smoothstep(id - 100, id - 99, live.turns))
  }
  if (id > 118) {
    b *= mix(1, 0.75 + 0.6 * sin(time * 1.9), s.w)
  }
  return b + glow * 0.5
}
const LEAD = 0.21
// The glass with light in it, black where there is none; its last lane is how lit a press has left each pane.
const panes: Buffer = buffer({ scale: 0.5, float: 16, filter: 'mipmap' }, p => {
  const g = ink.sample(p.uv)
  const k = cut.sample(p.uv)
  if (k.w > 0) {
    return vec4(0)
  }
  let to = 0
  for (const t of pointers) {
    if (t.down > 0.5) {
      const far = length(vec2(k.xy - t.at / size.y))
      to = max(to, exp(-sq((far - t.age * 0.55) / 0.045)) * exp(-far * 1.6) * smoothstep(1, 0.6, t.gone))
    }
  }
  const was = first ? 0 : panes.at(p.cell).w
  const glow = was + (max(to * 1.25, was) - was) * (1 - exp(-dt * 9)) - was * (1 - exp(-dt / 0.8))
  return vec4(vec3(g.rgb * shine(vec2(p.point / size.y), k.z, glow) * smoothstep(LEAD - 0.08, LEAD + 0.08, g.w)), glow)
})
const through = (at: vec2, lod: number): vec3 => {
  const uv = vec2(at.x / wide(), at.y)
  return vec3(panes.sample(uv, lod).rgb * step(0, uv.x) * step(uv.x, 1) * step(uv.y, 1))
}

// --- The room ----------------------------------------------------------------------------------------------------------------------
// The eye stands EYE window heights from the wall, HIGH up; the floor meets the wall at FOOT.
const EYE = 1.15
const HIGH = 0.56
const FOOT = 0.165
/** How far from the wall a point seen at height y on the floor is. */
const depth = (y: number): number => EYE * (1 - (HIGH - FOOT) / max(HIGH - y, 0.01))
// Light in the air: along each line of sight, what color the sun has where it goes.
const STEPS = 14
const air = buffer({ scale: 0.25, float: 16 }, p => {
  const q = vec2(p.point / size.y)
  const eye = vec2(wide() / 2, HIGH)
  const s = ray()
  const end = q.y < FOOT ? depth(q.y) : 0.55
  const slip = hash(p.cell.x, p.cell.y, 31)
  let sum = vec3(0)
  for (let i = 0; i < STEPS; i++) {
    const z = ((i + 0.25 + 0.5 * slip) / STEPS) * end
    const at = vec2(eye + (q - eye) * (1 - z / EYE))
    sum = vec3(sum + through(vec2(at + s * z), 4.2) * exp(-z * 1.2))
  }
  return vec4(sum * (end / STEPS), 1)
})
const words = (uv: vec2): number => smoothstep(composer.x - 0.1, composer.x + 0.04, uv.x) * smoothstep(composer.z + 0.1, composer.z - 0.04, uv.x)

/** Dressed blocks: x how near a joint, y the block's own tone. */
const blocks = (q: vec2): vec2 => {
  const row = floor(q.y / 0.094)
  const x = q.x + (row % 2) * 0.09 + 0.05 * hash(row, 1, 41)
  const long = 0.185
  const d = min(line(q.y, 0.094), line(x, long)) + (noise(vec2(q * 60), 43) - 0.5) * 0.0016
  return vec2(smoothstep(0.0032, 0.0008, d), hash(floor(x / long), row, 45))
}

// The bare stone, once: the wall, and the floor in perspective.
const onFloor = (q: vec2): vec2 => {
  const z = depth(q.y)
  return vec2(wide() / 2 + (q.x - wide() / 2) * (1 - z / EYE), z)
}
const stone = buffer({ scale: 1, once: true }, p => {
  const q = vec2(p.point / size.y)
  if (q.y < FOOT) {
    // Large slabs, worn smooth.
    const f = onFloor(q)
    const slab = vec2(f / vec2(0.21, 0.13))
    const sx = slab.x + (floor(slab.y) % 2) * 0.5
    const joint = max(smoothstep(0.012, 0.004, line(sx, 1)), smoothstep(0.03, 0.01, line(slab.y, 1)))
    const tone = hash(floor(sx), floor(slab.y), 51)
    const c = vec3(mix(vec3(0.79, 0.695, 0.585), vec3(0.89, 0.81, 0.7), tone * 0.55 + 0.45 * layered(vec2(f * vec2(26, 40)), 53)) * (1 - 0.24 * joint))
    return vec4(c * (0.8 + 0.2 * smoothstep(0, 0.05, f.y)), 1)
  }
  const b = blocks(vec2(q - vec2(0, FOOT)))
  const grain = layered(vec2(q * 110), 47)
  const stain = layered(vec2(q * vec2(5, 3)), 49)
  let c = vec3(mix(vec3(0.845, 0.785, 0.69), vec3(0.93, 0.885, 0.805), b.y * 0.4 + 0.6 * stain) * (0.955 + 0.09 * grain) * (1 - 0.115 * b.x))
  // A course of moulded stone where the wall meets the floor.
  c = vec3(c * (1 - 0.32 * smoothstep(0.02, 0, q.y - FOOT)) * (1 + 0.06 * smoothstep(0.004, 0, abs(q.y - FOOT - 0.022))))
  return vec4(c, 1)
})

const show = picture(p => {
  const q = vec2(p.point / size.y)
  const s = sky.at(vec2(0, 0))
  const k = cut.sample(p.uv)
  const out = k.w / 10
  const calm = words(p.uv)
  let c = vec3(stone.sample(p.uv).rgb)
  if (q.y < FOOT) {
    const f = onFloor(q)
    const z = f.y
    const to = ray()
    const sun = through(vec2(f.x + to.x * z, FOOT + to.y * z), 1 + z * 5)
    // A worn slab still holds the window, upside down.
    const wave = (noise(vec2(f * vec2(30, 60)), 55) - 0.5) * 0.012
    const mirror = through(vec2(q.x + wave, 2 * FOOT - q.y + wave), 2.5)
    c = vec3(c * (0.8 + sun * (1 + 0.4 * s.z)) + mirror * 0.15)
  } else {
    // The stone round a window slopes in to it, and takes its light.
    const e = 0.004
    const slope = vec2(cut.sample(vec2(p.uv + vec2(e / wide(), 0))).w - cut.sample(vec2(p.uv - vec2(e / wide(), 0))).w, cut.sample(vec2(p.uv + vec2(0, e))).w - cut.sample(vec2(p.uv - vec2(0, e))).w)
    const n = normalize(slope)
    const sill = smoothstep(0.024, 0.0225, out)
    const spill = through(vec2(q - n * (out + 0.02)), 3.5)
    c = vec3(c * mix(vec3(1), vec3(0.62 - 0.2 * n.y + spill * 0.75), sill))
    c = vec3(c * (1 - 0.3 * smoothstep(0.004, 0, abs(out - 0.0235))) * (1 - 0.12 * smoothstep(0.09, 0.02, out)))
  }

  // The glass itself.
  const g = ink.sample(p.uv)
  const edge = max((p.px / size.y) * 100, 0.02)
  if (out < 0.004) {
    const glow = panes.sample(p.uv).w
    // Old glass is not flat: what is behind it swims.
    const wave = vec2(noise(vec2(q * 48), 61) - 0.5, noise(vec2(q * 48), 62) - 0.5)
    const b = shine(vec2(q + wave * 0.05), k.z, glow)
    const hot = max(b - 0.95, 0)
    let light = vec3(g.rgb * b * 1.12 + vec3(1, 0.93, 0.78) * hot * hot * 0.55)
    // Darker toward the lead, as dirt gathers there.
    light = vec3(light * (0.72 + 0.28 * smoothstep(LEAD, LEAD + 0.55, g.w)))
    // Lead: a round bar that shines a little on its back.
    const bar = clamp(g.w / LEAD, 0, 1)
    const lead = vec3(vec3(0.13, 0.125, 0.135) * (0.7 + 0.9 * sq(1 - bar)))
    const isLead = smoothstep(LEAD + edge * 0.5, LEAD - edge * 0.5, g.w)
    c = mix(c, mix(light, lead, isLead), smoothstep(edge * 0.005, -edge * 0.005, out))
  }

  // Air with the sun in it.
  const beam = vec3(air.sample(p.uv).rgb * (2.3 + 2.6 * s.z))
  const much = clamp(max(beam.r, max(beam.g, beam.b)), 0, 1)
  c = vec3(c * (1 - much * 0.62) + beam * 0.7)
  c = mix(c, vec3(0.945, 0.92, 0.87), calm * 0.3)
  const v = vec2(p.uv - 0.5)
  c = vec3(c * (1 - 0.22 * smoothstep(0.35, 0.8, length(v))))
  return vec4(clamp(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), vec3(0), vec3(1)), 1)
})

// --- Dust --------------------------------------------------------------------------------------------------------------------------
// Seen only where the light crosses it, in that light's color.
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
const dust = shapes({ count: 4, instances: 90, draw: 'strip', cover: 0.02, blend: 'add' }, (v, i) => {
  const z = 0.04 + 0.5 * hash(i, 1, 71)
  const drift = time * (0.006 + 0.01 * hash(i, 2, 71))
  const at = vec2(
    fract(hash(i, 3, 71) + drift * (i % 2 === 0 ? 1 : -1) + 0.012 * sin(time * 0.3 + i)) * wide(),
    FOOT + (0.95 - FOOT) * fract(hash(i, 4, 71) - drift * 0.6 + 0.01 * sin(time * 0.41 + i * 2)),
  )
  const sun = through(vec2(at + ray() * z), 2.5)
  const eye = vec2(wide() / 2, HIGH)
  const spot = vec2(eye + (at - eye) / (1 - z / EYE))
  const s = sky.at(vec2(0, 0))
  const r = (0.0016 + 0.0022 * hash(i, 5, 71)) * (1 + z)
  const on = (0.35 + 0.65 * s.z) * (1 - 0.8 * words(vec2(spot.x / wide(), spot.y)))
  const c = vec3((sun + 0.25 * max(sun.r, max(sun.g, sun.b))) * on)
  const pos = vec2((spot + corner(v) * r) / vec2(wide(), 1))
  return { at: vec2(pos * 2 - 1), a: vec4(corner(v), 0, 0), b: vec4(c, 0), hide: max(c.r, max(c.g, c.b)) < 0.03 }
}, s => vec4(vec3(s.b.rgb * sq(max(1 - dot(s.a.xy, s.a.xy), 0))), 0))

export default shader({ fps: 30, passes: [dice, ink, cut, sky, panes, air, stone, show, dust] })
