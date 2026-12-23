// Brass Orrery. A planetary machine of the 1780s on midnight velvet: five enamel planets round a gilt sun, a dial that shows
// the moon, and the train of gears that turns them.
//
// The gears are a real train. Each one's place and first tooth were worked out from the one that drives it, so every pair
// meshes, and one length of travel, "drive", turns them all at their own rates. Brass is lit as turned metal is: the lathe left
// fine rings in it, and a light across those rings makes a bow of brightness that swings round as the light goes. The pointer
// is that light, a candle. Press to wind the machine. Claude at work (`busy`) runs the planets on, each finished turn (`turns`)
// brings the moon a day nearer the full, and while Claude waits on you (`asks`) the balance slows and the sun breathes.
import {
  PI, abs, atan, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, fresh, int, length, max, min, mix, mod,
  normalize, picture, pointers, pow, shader, shapes, sin, size, smoothstep, sqrt, step, table, time, unsigned, values, vec2, vec3, vec4,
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
const spin = (v: vec2, a: number): vec2 => vec2(v.x * cos(a) - v.y * sin(a), v.x * sin(a) + v.y * cos(a))
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)

// Everything is laid out in window heights, y up. x runs from the left side, or below 0 from the right one. A window as
// narrow as a phone has room for the planets alone.
const wide = (): number => size.x / size.y
const isNarrow = (): boolean => size.x < size.y
const fromSide = (x: number): number => (x < 0 ? (isNarrow() ? wide() / 2 + 0.235 + x : wide() + x) : x)
const SUN = [-0.235, 0.6, 0.205] as const
const MOON = [0.265, 0.66, 0.146] as const
const WHEEL = [0.26419, 0.23017, 0.074] as const

// --- What drives it ----------------------------------------------------------------------------------------------------------------
// Texel 0: how far the teeth have traveled, the planets' year, the balance's swing, how freshly it was wound.
// Texel 1: the candle's place, asks and the moon's age, eased. Texel 2: busy, eased.
const drive: Buffer = buffer({ size: [3, 1], float: 32, filter: 'nearest' }, p => {
  const a = drive.at(vec2(0, 0))
  const b = drive.at(vec2(1, 0))
  const c = drive.at(vec2(2, 0))
  let to = vec2(wide() * (0.5 + 0.3 * sin(time * 0.13 + 1)), 0.72 + 0.16 * sin(time * 0.17))
  let wound = 0
  for (const k of pointers) {
    if (k.gone === 0) {
      to = vec2(k.at / size.y)
    }
    if (k.down > 0.5 && k.age === 0) {
      wound = 1
    }
  }
  if (p.cell.x < 0.5) {
    if (first) {
      return vec4(0, 2.2, 0, 0)
    }
    // Teeth that pass too fast are a flicker, and the app stops a scene that flickers: they go at a walk, whatever is asked.
    const w = max(a.w * exp(-dt / 1.1), wound)
    return vec4(a.x + dt * (0.009 + 0.006 * c.x + 0.013 * w), a.y + dt * (0.1 + 0.75 * c.x + 0.9 * w), a.z + dt * mix(3.3, 1.5, b.z), w)
  }
  if (p.cell.x < 1.5) {
    if (first || fresh) {
      return vec4(to, live.asks, live.turns)
    }
    const go = vec2((to - b.xy) * (1 - exp(-dt * 5)))
    const far = length(go)
    const most = 1.1 * dt
    return vec4(b.xy + go * (far > most ? most / far : 1), mix(b.zw, vec2(live.asks, live.turns), 1 - exp(-dt * 1.7)))
  }
  return vec4(first ? live.busy : mix(c.x, live.busy, 1 - exp(-dt * 1.2)), 0, 0, 1)
})
const candle = (): vec2 => drive.at(vec2(1, 0)).xy

// --- Metal -------------------------------------------------------------------------------------------------------------------------
const BRASS = vec3(0.86, 0.6, 0.25)
const COPPER = vec3(0.83, 0.47, 0.31)
const STEEL = vec3(0.62, 0.66, 0.74)
/** Metal at q, its face toward n, the marks of the tool along t: what the candle and the room make of it. */
const lit = (base: vec3, q: vec2, n: vec3, t: vec2, rough: number): vec3 => {
  const c = candle()
  const to = vec3(c - q, 0.2)
  const far = length(to)
  const l = vec3(to / far)
  const near = 1 / (1 + sq(far / 0.6) * 1.5)
  const h = normalize(vec3(l + vec3(0, 0, 1)))
  const along = t.x * h.x + t.y * h.y
  const face = max(dot(n, l), 0)
  const bow = pow(max(1 - along * along * 1.15, 0), 34) * face
  const shine = pow(max(dot(n, h), 0), 60)
  // The room's own window, cool and high to the left: it keeps the metal metal where the candle is far.
  const hr = vec2(-0.36, 0.44)
  const room = pow(max(1 - sq(t.x * hr.x + t.y * hr.y) * 3.1, 0), 9) * (0.45 + 0.55 * max(dot(n, vec3(-0.5, 0.62, 0.6)), 0))
  const warm = vec3(1, 0.83, 0.58)
  return vec3(base * (0.15 + 0.52 * room * vec3(0.86, 0.94, 1.06)) + base * warm * near * (0.46 * face + 1.2 * bow * rough) + warm * near * (shine * 0.5 + bow * 0.16 * rough))
}

/** A ruby bearing, j from its middle (0) to its rim (1): deep, and only as bright as the light on it. */
const ruby = (p: vec2, q: vec2): vec3 => {
  const near = 1 / (1 + sq(length(vec2(candle() - q)) / 0.4) * 1.5)
  const heart = smoothstep(0.95, 0.1, length(vec2(p - vec2(0.3, -0.4))))
  return vec3(vec3(0.13, 0.008, 0.03) + vec3(0.5, 0.05, 0.12) * heart * (0.16 + near) + vec3(1, 0.82, 0.8) * smoothstep(0.17, 0.05, length(vec2(p - vec2(-0.4, 0.46)))) * (0.2 + 0.7 * near))
}

// --- Gears -------------------------------------------------------------------------------------------------------------------------
// Worked out one from the next: x, y, pitch radius, teeth. Then which way it turns, its first tooth, spokes, metal (0 brass,
// 1 copper, 2 steel). The last two stand far back, large and in the dark.
const COUNT = 14
const PLACE = table([
  [0.02, 0.05, 0.3, 48], [-0.01, 0.98, 0.27, 44],
  [0.265, 0.66, 0.1625, 65], [0.22984, 0.46058, 0.04, 16], [0.32404, 0.39462, 0.075, 30], [0.26419, 0.23017, 0.1, 40], [0.11383, 0.17545, 0.06, 24], [0.3606, 0.11526, 0.05, 20],
  [-0.235, 0.6, 0.16, 64], [-0.16489, 0.40736, 0.045, 18], [-0.24523, 0.31161, 0.08, 32], [-0.15023, 0.14706, 0.11, 44], [-0.30963, 0.16101, 0.05, 20], [-0.35928, 0.05452, 0.0675, 27],
])
const MAKE = table([
  [1, 0, 6, 0], [-1, 0, 6, 0],
  [1, 0, 0, 0], [-1, 0, 0, 2], [1, 0.00582, 4, 1], [-1, -0.14399, 5, 0], [1, -0.00727, 4, 1], [1, 0.02618, 3, 0],
  [1, 0, 6, 0], [-1, -0.15514, 0, 2], [1, -0.02182, 4, 1], [-1, 0.13487, 5, 0], [1, 0.20944, 3, 2], [-1, -0.15837, 4, 0],
])
/** What falls from the candle past something `high` above the velvet. */
const cast = (at: vec2, high: number): vec2 => {
  const d = vec2(at - candle())
  return vec2(d * min(high / 0.2, 0.05 / max(length(d), 0.001)))
}
const gears = shapes({ count: 4, instances: COUNT * 2, draw: 'strip', cover: 2 }, (v, k) => {
  const i = floor(k / 2)
  const isShade = k % 2 < 0.5
  const g = PLACE.at(i)
  const at = vec2(fromSide(g.x), g.y)
  const off = isShade ? cast(at, 0.018) : vec2(0)
  const whole = vec2(corner(v) * (g.z + (isShade ? 0.03 : 0.012)))
  // Cut to the window: the two at the back stand half outside it.
  const c = vec2(clamp(vec2(at + off + whole), vec2(-0.01), vec2(wide() + 0.01, 1.01)) - at - off)
  return { at: vec2(((at + c + off) / vec2(wide(), 1)) * 2 - 1), a: vec4(c, i, isShade ? 1 : 0), b: vec4(at, 0, 0), hide: isNarrow() && i !== 1 && i < 8 }
}, s => {
  const i = floor(s.a.z + 0.5)
  const g = PLACE.at(i)
  const m = MAKE.at(i)
  const q = vec2(s.a.xy)
  const far = length(q)
  const isBack = i < 2
  const turn = m.y + (m.x * drive.at(vec2(0, 0)).x) / g.z
  const a = atan(q.y, q.x) - turn
  const module = g.z / g.w
  // A tooth: a wave with its top and foot cut flat.
  const w = cos(a * g.w) * 1.5 + 0.12
  const isFlank = step(abs(w), 1)
  const edge = g.z + module * 1.85 * clamp(w, -1, 1)
  const lean = isFlank * 1.5 * 1.85 * sin(a * g.w)
  const outer = (far - edge) / sqrt(1 + lean * lean)
  // The wheel is cut away between hub and rim, but for its spokes.
  const hub = 0.2 * g.z + 0.006
  const rim = g.z * 0.8 - 0.003
  const n = max(m.z, 1)
  const b = mod(a + PI / n, (2 * PI) / n) - PI / n
  const beside = far * sin(b)
  const arm = 0.045 * g.z + 0.0022 - abs(beside)
  const gap = m.z < 0.5 ? 9 : max(max(hub - far, far - rim), arm)
  const d = max(outer, -gap)
  const soft = s.a.w > 0.5 ? 0.012 : (s.px / size.y) * (isBack ? 3.5 : 0.75)
  const cover = smoothstep(soft, -soft, d)
  if (s.a.w > 0.5) {
    return vec4(vec3(0), cover * (isBack ? 0.3 : 0.62))
  }
  const out = vec2(q / max(far, 0.0001))
  const round = vec2(-out.y, out.x)
  // Which way the nearest edge falls away.
  const isArm = gap < 8 && -gap > outer && arm > hub - far && arm > far - rim
  const isRim = gap < 8 && -gap > outer && far - rim > hub - far
  let away = vec2(out - round * lean * 0.7)
  if (isArm) {
    away = spin(vec2(0, beside > 0 ? 1 : -1), turn + a - b)
  } else if (-gap > outer) {
    away = vec2(out * (isRim ? -1 : 1))
  }
  const bevel = smoothstep(0.0034, 0.0004, -d)
  const groove = noise(vec2(far * 900, i + 0.5), 5) - 0.5
  const tilt = vec2(away * bevel * 0.75 + out * groove * 0.1)
  const base = m.w < 0.5 ? BRASS : m.w < 1.5 ? COPPER : STEEL
  // Tarnish, in the hollows and in patches.
  const old = noise(vec2(spin(q, -turn) * 34 + i * 7), 7) * 0.6 + noise(vec2(spin(q, -turn) * 90 + i * 3), 8) * 0.4
  let c = lit(vec3(base * (0.72 + 0.4 * old)), vec2(s.b.xy + q), normalize(vec3(tilt, 1)), round, 0.55 + 0.45 * old + groove * 0.5)
  c = vec3(c * (1 - 0.45 * smoothstep(0.0012, 0, abs(far - g.z * 0.875)) * step(0.05, g.z)))
  // Its pin turns in a ruby, set in gold.
  const j = far / 0.0115
  if (j < 1.3 && !isBack) {
    const p = vec2(q / 0.0115)
    const gem = ruby(p, vec2(s.b.xy + q))
    const ring = lit(vec3(1, 0.74, 0.34), vec2(s.b.xy + q), normalize(vec3(out * (j - 1.1) * 3.5, 1)), round, 1)
    const pin = lit(STEEL, vec2(s.b.xy + q), normalize(vec3(out * j * 1.6, 1)), round, 1)
    c = j < 0.36 ? pin : j < 0.95 ? gem : ring
  }
  if (isBack) {
    c = vec3(c * vec3(0.4, 0.38, 0.44))
  }
  return vec4(vec3(c * cover), cover)
})

// --- The velvet --------------------------------------------------------------------------------------------------------------------
const show = picture(p => {
  const q = vec2(p.point / size.y)
  const c = candle()
  const far = length(vec2(q - c))
  const nap = noise(vec2(q * vec2(330, 210)), 11) * 0.6 + noise(vec2(q * 520), 12) * 0.4
  const fold = noise(vec2(q * 2.2), 13) * 0.6 + noise(vec2(q * 5.1 + 3), 14) * 0.4
  let k = vec3(mix(vec3(0.02, 0.029, 0.075), vec3(0.042, 0.06, 0.138), fold) * (0.75 + 0.5 * nap))
  k = vec3(k + vec3(0.17, 0.115, 0.12) * (0.55 + 0.6 * nap) * (0.6 + 0.6 * fold) * exp(-sq(far / 0.4)) * 0.75)
  // A chart of the sky, worked in gold thread: circles about the sun, hour lines, and stars.
  const o = vec2(q - vec2(fromSide(SUN[0]), SUN[1]))
  const r = length(o)
  const e = 0.8 / size.y
  const ring = abs(fract(r / 0.115 - 0.5) - 0.5) * 0.115
  const ang = atan(o.y, o.x)
  const hour = abs(fract((ang / (2 * PI)) * 24) - 0.5) * ((2 * PI) / 24) * r
  const stitch = step(0.32, fract(ang * floor(r / 0.115 + 0.5) * 11))
  const thread = max(smoothstep(e * 1.6, e * 0.4, ring) * stitch, smoothstep(e * 1.4, e * 0.3, hour) * 0.45 * step(0.35, fract(r * 90)))
  const cell = vec2(floor(q * 17))
  const f = vec2(fract(q * 17) - 0.2 - 0.6 * vec2(hash(cell.x, cell.y, 21), hash(cell.x, cell.y, 22)))
  const star = step(0.72, hash(cell.x, cell.y, 23)) * smoothstep(0.062, 0.02, length(f) + 0.3 * min(abs(f.x), abs(f.y)))
  const calm = 1 - 0.8 * smoothstep(composer.x - 0.02, composer.x + 0.1, p.uv.x) * smoothstep(composer.z + 0.02, composer.z - 0.1, p.uv.x)
  k = vec3(k + vec3(1, 0.72, 0.36) * (thread * 0.2 + star * 0.5) * calm * (0.5 + 1.1 * exp(-sq(far / 0.42))) * step(0.21, r))
  k = vec3(k * (1 - 0.35 * smoothstep(0.4, 0.8, length(vec2(p.uv - 0.5)))))
  return vec4(vec3(k + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})

// --- The dials ---------------------------------------------------------------------------------------------------------------------
/** The moon's own face: seas, and craters with a lit wall. */
const moonFace = (n: vec2): number => {
  const sea = noise(vec2(n * 1.9 + 4), 31) * 0.6 + noise(vec2(n * 4.4 + 1), 32) * 0.4
  const fine = noise(vec2(n * 13), 33) * 0.6 + noise(vec2(n * 29), 34) * 0.4
  return 0.98 - 0.42 * smoothstep(0.42, 0.62, sea) + 0.22 * (fine - 0.5)
}
const PLATES = 3
// 0 the frame the planets go in, 1 the moon's dial, 2 the balance.
const plates = shapes({ count: 4, instances: PLATES * 2, draw: 'strip', cover: 0.95 }, (v, k) => {
  const i = floor(k / 2)
  const isShade = k % 2 < 0.5
  const r = i === 0 ? SUN[2] : i === 1 ? MOON[2] : WHEEL[2]
  const at = i === 0 ? vec2(fromSide(SUN[0]), SUN[1]) : i === 1 ? vec2(MOON[0], MOON[1]) : vec2(WHEEL[0], WHEEL[1])
  const c = vec2(corner(v) * (r * 1.04 + (isShade ? 0.03 : 0.004)))
  const off = isShade ? cast(at, 0.03) : vec2(0)
  return { at: vec2(((at + c + off) / vec2(wide(), 1)) * 2 - 1), a: vec4(c / r, i, isShade ? 1 : 0), b: vec4(at, r, 0), hide: isNarrow() && i > 0 }
}, s => {
  const i = floor(s.a.z + 0.5)
  const isShade = s.a.w > 0.5
  const q = vec2(s.a.xy)
  const r = length(q)
  const out = vec2(q / max(r, 0.0001))
  const round = vec2(-out.y, out.x)
  const e = (s.px / size.y / s.b.z) * 0.75
  const soft = isShade ? 0.05 : e
  const here = vec2(s.b.xy + q * s.b.z)
  const on = (d: number): number => smoothstep(soft, -soft, d)
  const ang = atan(q.x, q.y)
  const groove = noise(vec2(r * 190, i + 0.5), 5) - 0.5
  if (i === 0) {
    // A divided ring, five thin tracks, three stays; dark glass between, so the train shows behind.
    const ring = abs(r - 0.935) - 0.065
    let track = 9
    for (const t of [0.25, 0.385, 0.53, 0.68, 0.82]) {
      track = min(track, abs(r - t) - 0.0045)
    }
    const b = mod(ang, (2 * PI) / 3) - PI / 3
    const stay = max(abs(r * sin(b)) - 0.009, r - 0.9)
    const body = max(on(ring), max(on(track), on(stay)))
    if (isShade) {
      return vec4(vec3(0), body * 0.6)
    }
    const n = normalize(vec3(out * (smoothstep(0.985, 1, r) - smoothstep(0.885, 0.87, r)) * 0.9 + out * groove * 0.1, 1))
    let c = lit(vec3(BRASS * vec3(1.06, 1.04, 1)), here, n, round, 0.95 + groove * 0.4)
    // Engraved and filled with black: a mark each three degrees, longer each fifteen, a dot each thirty.
    const fine = abs(fract((ang / (2 * PI)) * 120 + 0.5) - 0.5) * ((2 * PI) / 120) * r
    const main = abs(fract((ang / (2 * PI)) * 24 + 0.5) - 0.5) * ((2 * PI) / 24) * r
    const mark = max(on(max(fine - 0.0022, abs(r - 0.965) - 0.012)), on(max(main - 0.0035, abs(r - 0.955) - 0.022)))
    const id = floor((ang / (2 * PI)) * 12 + 0.5) * (PI / 6)
    const dot2 = on(length(vec2(q - vec2(sin(id), cos(id)) * 0.905)) - 0.0105)
    c = vec3(c * (1 - 0.85 * max(max(mark, dot2), on(abs(r - 0.932) - 0.0016))))
    const glass = smoothstep(0.9, 0.86, r)
    const a = max(body, glass * 0.5)
    return vec4(vec3(mix(vec3(vec3(0.012, 0.02, 0.06) * a), c, body)), a)
  }
  if (i === 1) {
    if (isShade) {
      return vec4(vec3(0), on(r - 1) * 0.7)
    }
    // A turned bezel, a ring of ivory enamel, and night inside it.
    const lip = (r - 0.95) / 0.05
    const ringIn = (r - 0.725) / 0.02
    const isBezel = r > 0.9
    const isInner = abs(ringIn) < 1
    let c = vec3(0)
    if (isBezel || isInner) {
      const x = isBezel ? lip : ringIn
      c = lit(vec3(BRASS * 1.08), here, normalize(vec3(out * x * 1.1, 1)), round, 0.9)
    } else if (r > 0.725) {
      c = lit(vec3(0.62, 0.58, 0.49), here, vec3(0, 0, 1), round, 0.12)
      const to = vec2(candle() - here)
      c = vec3(c + vec3(0.23, 0.21, 0.17) + vec3(0.34, 0.27, 0.17) * exp(-dot(to, to) / 0.07))
      // Fifteen days to the full: each one passed is a gold bead.
      const day = floor((ang / (2 * PI)) * 15 + 0.5)
      const t = (day * 2 * PI) / 15
      const at = vec2(q - vec2(sin(t), cos(t)) * 0.825)
      const isOn = smoothstep(mod(day - 1, 15) + 0.4, mod(day - 1, 15) + 0.9, drive.at(vec2(1, 0)).w)
      const l = length(at)
      const min5 = abs(fract((ang / (2 * PI)) * 75 + 0.5) - 0.5) * ((2 * PI) / 75) * r
      c = vec3(c * (1 - 0.7 * on(max(min5 - 0.0026, abs(r - 0.885) - 0.009))))
      c = mix(c, vec3(0.07, 0.075, 0.13), on(l - 0.047))
      const bead = lit(vec3(1, 0.72, 0.3), here, normalize(vec3(at / 0.036, 0.75)), vec2(0), 0.35)
      c = mix(c, vec3(bead * 1.25 + vec3(0.2, 0.12, 0.03)), on(l - 0.036) * isOn)
    } else {
      // Blue enamel over engine turning, so waves of light run in it, and gold stars let in.
      const wave = sin(r * 95 + 2.2 * sin(ang * 18))
      const near = exp(-dot(vec2(candle() - here), vec2(candle() - here)) / 0.09)
      c = vec3(mix(vec3(0.014, 0.03, 0.12), vec3(0.03, 0.075, 0.27), 0.5 + 0.5 * wave) * (0.55 + 1.6 * near))
      const cell = vec2(floor(q * 7))
      const f = vec2(fract(q * 7) - 0.22 - 0.56 * vec2(hash(cell.x + 20, cell.y, 41), hash(cell.x + 20, cell.y, 42)))
      const star = step(0.38, hash(cell.x + 20, cell.y, 43)) * smoothstep(0.13, 0.08, length(f) + 1.1 * min(abs(f.x), abs(f.y)))
      c = mix(c, vec3(vec3(1, 0.76, 0.38) * (0.42 + 0.8 * near)), star)
      const m = vec2(q / 0.5)
      const d = length(m)
      c = vec3(c * (1 - 0.6 * smoothstep(1.22, 1, d)))
      if (d < 1.02) {
        const n = vec3(m, sqrt(max(1 - d * d, 0)))
        // The sun goes round from behind it to before it.
        const age = PI * 0.86 * (1 - drive.at(vec2(1, 0)).w / 15)
        const day = smoothstep(-0.03, 0.2, dot(n, vec3(sin(age), 0, cos(age))))
        const face = moonFace(vec2(m / (0.62 + 0.38 * n.z)))
        const moon = vec3(vec3(1, 0.93, 0.76) * face * (0.045 * vec3(0.7, 0.95, 1.5) + day * (0.62 + 0.36 * n.z)))
        c = mix(c, moon, smoothstep(1 + e * 2, 1 - e * 2, d))
        c = vec3(c + vec3(1, 0.8, 0.5) * 0.07 * near * step(d, 1))
      }
    }
    // The bezel's shade on what it holds.
    c = vec3(c * (1 - 0.5 * smoothstep(0.84, 0.9, r) * step(r, 0.9)) * (1 - 0.45 * smoothstep(0.64, 0.705, r) * step(r, 0.705)))
    const a = on(r - 1)
    return vec4(vec3(c * a), a)
  }
  // The balance: a gold rim with its timing screws, one arm across, and a blued spring that breathes in and out.
  const swing = 1.35 * sin(drive.at(vec2(0, 0)).z)
  const t = ang + swing
  const screw = mod(t, PI / 7) - PI / 14
  const nut = max(abs(r * sin(screw)) - 0.021, abs(r - 0.965) - 0.035)
  const ring = abs(r - 0.885) - 0.05
  const bar = max(abs(r * sin(t)) - 0.035 - 0.05 * smoothstep(0.35, 0.05, r), r - 0.87)
  const body = max(max(on(ring), on(nut)), on(bar))
  // One coil outward each turn; the swing winds it tighter or lets it go.
  const pitch = 0.062
  const coil = max(abs(fract((r - ((ang + swing * r * 1.1) / (2 * PI)) * pitch) / pitch) - 0.5) * pitch - 0.0105, abs(r - 0.36) - 0.225)
  const spring = on(coil)
  if (isShade) {
    return vec4(vec3(0), max(body, spring * 0.4) * 0.6)
  }
  const isBar = on(ring) < 0.5 && on(nut) < 0.5
  const n = normalize(vec3(out * (isBar ? 0 : ((r - 0.885) / 0.05) * 0.8), 1))
  let c = lit(vec3(1, 0.72, 0.34), here, n, isBar ? vec2(sin(swing), -cos(swing)) : round, 0.8)
  c = mix(vec3(lit(vec3(0.16, 0.3, 0.95), here, vec3(0, 0, 1), round, 1) * 1.3), c, body * (1 - spring * 0.999))
  const a = max(body, spring)
  const j = r / 0.13
  const gem = ruby(vec2(q / 0.13), here)
  const cap = lit(vec3(1, 0.74, 0.34), here, normalize(vec3(out * (j - 1) * 3, 1)), round, 1)
  const isCap = smoothstep(1.3 + e * 8, 1.3 - e * 8, j)
  c = mix(c, j < 0.8 ? gem : cap, isCap)
  const all = max(a, isCap)
  return vec4(vec3(c * all), all)
})

// --- The planets -------------------------------------------------------------------------------------------------------------------
// How far out, how large (in radii of the frame), how fast, where it began.
const WORLDS = table([[0.25, 0.042, 1, 0.6], [0.385, 0.058, 0.62, 2.5], [0.53, 0.066, 0.4, 4.6], [0.68, 0.094, 0.2, 1.2], [0.82, 0.07, 0.12, 5.4]])
const WORLD_COUNT = 5
// Each is its shade, its arm, then itself; last the sun.
const worlds = shapes({ count: 4, instances: WORLD_COUNT * 3 + 1, draw: 'strip', cover: 0.12 }, (v, k) => {
  const i = min(floor(k / 3), WORLD_COUNT - 1)
  const part = k === WORLD_COUNT * 3 ? 3 : k % 3
  const w = WORLDS.at(i)
  const o = vec2(fromSide(SUN[0]), SUN[1])
  const turn = w.w + drive.at(vec2(0, 0)).y * w.z
  const way = vec2(cos(turn), sin(turn))
  const at = vec2(o + way * w.x * SUN[2])
  const c = corner(v)
  let pos = vec2(0)
  let half = 0.2
  if (part === 1) {
    const mid = vec2(o + way * w.x * SUN[2] * 0.5)
    half = w.x * 0.5
    pos = vec2(mid + (way * c.x * half + vec2(-way.y, way.x) * c.y * 0.035) * SUN[2])
  } else if (part === 3) {
    half = 0.4
    pos = vec2(o + c * half * SUN[2])
  } else {
    half = w.y * (i === 4 ? 2.3 : 1.3) * (part === 0 ? 1.4 : 1)
    pos = vec2(at + c * half * SUN[2] + (part === 0 ? cast(at, 0.045) : vec2(0)))
  }
  return { at: vec2((pos / vec2(wide(), 1)) * 2 - 1), a: vec4(c.x * half, part === 1 ? c.y * 0.035 : c.y * half, i, part), b: vec4(pos, turn, part === 1 ? half : w.y) }
}, s => {
  const part = floor(s.a.w + 0.5)
  const i = floor(s.a.z + 0.5)
  const q = vec2(s.a.xy)
  const e = (s.px / size.y / SUN[2]) * 0.75
  const here = vec2(s.b.xy)
  const way = vec2(cos(s.b.z), sin(s.b.z))
  const r = length(q)
  if (part > 2.5) {
    // The sun: a gilt ball in a ring of rays, long and short.
    const a = atan(q.y, q.x)
    const ray = abs(fract((a / (2 * PI)) * 16) - 0.5) * 2
    const isLong = step(0.5, fract((a / (2 * PI)) * 8))
    const tip = mix(0.135, 0.185, isLong)
    const star = smoothstep(e * 1.5, -e * 1.5, (r - mix(0.095, tip, ray)) * 0.55)
    const breath = drive.at(vec2(1, 0)).z * (0.5 + 0.5 * sin(time * 1.9))
    const n = r < 0.1 ? vec3(q / 0.1, sqrt(max(1 - sq(r / 0.1), 0.02))) : normalize(vec3(vec2(-q.y, q.x) / max(r, 0.001) * (fract((a / (2 * PI)) * 16) < 0.5 ? 0.6 : -0.6), 1))
    let c = lit(vec3(1, 0.73, 0.3), here, n, vec2(0), 0.42)
    c = vec3(c * 0.72 + vec3(0.25, 0.125, 0.025) + vec3(1, 0.62, 0.2) * breath * 0.55)
    const glow = pow(max(1 - r / 0.4, 0), 2.6) * (0.2 + 0.75 * breath)
    return vec4(vec3(c * star + vec3(1, 0.6, 0.22) * glow * (1 - star)), star)
  }
  if (part > 0.5 && part < 1.5) {
    const d = abs(q.y) - mix(0.014, 0.0065, smoothstep(-s.b.w, s.b.w, q.x))
    const a = smoothstep(e, -e, d)
    const side = vec2(-way.y, way.x)
    const c = lit(STEEL, here, normalize(vec3(side * (q.y / 0.011) * 0.9, 1)), way, 0.9)
    return vec4(vec3(c * a), a)
  }
  const big = s.b.w
  // The last wears a ring, seen a little from above.
  const flat = length(vec2(q.x, q.y * 2.7 + q.x * 0.5))
  const hoop = i > 3.5 ? smoothstep(e, -e, abs(flat - big * 1.75) - big * 0.32) : 0
  if (part < 0.5) {
    return vec4(vec3(0), smoothstep(big * 1.25, big * 0.7, r) * 0.6)
  }
  const ball = smoothstep(e, -e, r - big)
  const n = vec3(q / max(big, r), sqrt(max(1 - sq(r / big), 0)))
  // Enamel, fired on: each its own color and marks.
  const y = n.y + 0.25 * n.x
  const mark = noise(vec2(n.xy / (0.6 + 0.4 * n.z) * 2.1 + vec2(s.b.z * 0.9, i * 5)), 51)
  let base = mix(vec3(0.6, 0.55, 0.52), vec3(0.42, 0.38, 0.4), smoothstep(0.4, 0.6, mark))
  if (i > 0.5) {
    base = mix(vec3(0.93, 0.8, 0.55), vec3(0.8, 0.58, 0.32), smoothstep(0.35, 0.7, mark))
  }
  if (i > 1.5) {
    base = mix(vec3(0.05, 0.22, 0.62), vec3(0.16, 0.5, 0.3), smoothstep(0.52, 0.58, mark))
    base = mix(base, vec3(0.92, 0.95, 1), smoothstep(0.78, 0.88, abs(n.y)))
  }
  if (i > 2.5) {
    const band = 0.5 + 0.5 * sin(y * 13 + mark * 1.4)
    base = mix(vec3(0.9, 0.76, 0.58), vec3(0.66, 0.32, 0.17), band)
    base = mix(base, vec3(0.72, 0.16, 0.08), smoothstep(0.24, 0.17, length(vec2((n.x - 0.25) * 0.6, n.y + 0.34))))
  }
  if (i > 3.5) {
    base = mix(vec3(0.88, 0.74, 0.46), vec3(0.7, 0.52, 0.28), 0.5 + 0.5 * sin(y * 9))
  }
  // Lit by the gilt sun at the middle, and by the candle.
  const c0 = candle()
  const l = normalize(vec3(c0 - here, 0.2))
  const near = 1 / (1 + sq(length(vec2(c0 - here)) / 0.6) * 1.5)
  const h = normalize(vec3(l + vec3(0, 0, 1)))
  const inner = max(dot(n, normalize(vec3(-way, 0.55))), 0)
  let c = vec3(base * (0.1 + 0.62 * inner + 0.6 * near * max(dot(n, l), 0)) + vec3(1, 0.92, 0.8) * pow(max(dot(n, h), 0), 70) * (0.25 + near) + vec3(0.5, 0.62, 0.9) * pow(max(dot(n, normalize(vec3(-0.4, 0.5, 0.9))), 0), 50) * 0.35)
  const band2 = lit(vec3(1, 0.76, 0.4), here, vec3(0, 0, 1), vec2(way.y, way.x), 0.7)
  // Its near half passes before the ball.
  const isFront = step(q.y * 2.7 + q.x * 0.5, 0)
  const a = max(ball, hoop)
  c = mix(c, vec3(band2 * 1.2 + vec3(0.09, 0.06, 0.025)), hoop * max(isFront, 1 - ball))
  return vec4(vec3(c * a), a)
})

export default shader({ fps: 30, passes: [dice, drive, show, gears, plates, worlds] })
