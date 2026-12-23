// Aurora. Curtains of light over a frozen range, a still lake, and one lit cabin.
//
// The curtains are what they look like: thin sheets hung from the high air, folded, seen from below, their light added up
// where the folds lie over each other. "land" walks a real landscape once and keeps its slopes, so the snow is lit each
// frame by whatever hangs above it, and the lake shows all of it again. The pointer draws the curtains aside; press the
// sky and a burst runs along them, press the lake for rings. Claude at work (`busy`) brings the storm up, each finished
// turn (`turns`) sends a wave across and a star down, and while Claude waits on you (`asks`) the light turns violet and
// breathes.
import {
  PI, abs, buffer, clamp, cos, dot, dt, exp, first, floor, fract, int, length, max, min, mix, normalize, picture, pointers,
  pow, shader, shapes, sin, size, smoothstep, step, time, unsigned, values, vec2, vec3, vec4,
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
const dice = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => vec4(hash(p.cell.x, p.cell.y, 1), hash(p.cell.x, p.cell.y, 2), hash(p.cell.x, p.cell.y, 3), hash(p.cell.x, p.cell.y, 4)))
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  return dice.sample(vec2((i + f * f * (3 - 2 * f) + 0.5 + vec2(seed * 37, seed * 71)) / 256)).x
}
/** The same, worked out in full: smooth enough to take a slope from. */
const smooth = (q: vec2, seed: number): number => {
  const i = vec2(vec2(floor(q) + vec2(seed * 37, seed * 71)) % 256)
  const f = fract(q)
  const u = vec2(f * f * f * (f * (f * 6 - 15) + 10))
  return mix(mix(hash(i.x, i.y, 5), hash(i.x + 1, i.y, 5), u.x), mix(hash(i.x, i.y + 1, 5), hash(i.x + 1, i.y + 1, 5), u.x), u.y)
}

// The eye is at the water, looking a little up. Everything is measured in window heights from the middle; the horizon is here:
const SKYLINE = 0.262
const wide = (): number => size.x / size.y

// --- The land, once: the slope (x, y, z) and how far away (0: sky) ------------------------------------------------------------
const heightAt = (q: vec2, fine: number): number => {
  let h = 0
  let a = 0.5
  let at = vec2(q * 0.62 + vec2(3.7, 1.3))
  let last = 1
  for (let k = 0; k < 8; k++) {
    if (k >= fine) {
      break
    }
    const r = 1 - abs(smooth(at, 14 + k) * 2 - 1)
    const ridge = r * r
    h += ridge * a * last
    last = clamp(ridge * 1.25, 0, 1)
    a *= 0.47
    at = vec2(at.x * 1.62 + at.y * 1.18, at.y * 1.62 - at.x * 1.18)
  }
  // It rises out of the lake, lower in the middle, higher at the sides and behind.
  const shore = smoothstep(2.6, 5.4, q.y + 0.5 * sin(q.x * 1.7))
  return (h * (1 + 0.32 * smoothstep(0.6, 3.6, abs(q.x - 0.4)) + 0.1 * smoothstep(5, 9, q.y)) * 1.5 - 0.14) * shore - 0.03
}
// How high it stands, for each place across the window (x) and each distance (y): a look along one column finds the land.
const NEAR = 2.3
const FAR = 13
const relief = buffer({ size: [512, 128], float: 16, filter: 'linear', once: true }, p => {
  const z = NEAR * pow(FAR / NEAR, p.uv.y)
  return vec4(heightAt(vec2((p.uv.x - 0.5) * wide() * z, z), 6), 0, 0, 1)
})
const land = buffer({ scale: 0.8, float: 16, once: true }, p => {
  const ray = vec3((p.uv.x - 0.5) * wide(), p.uv.y - SKYLINE, 1)
  if (ray.y < -0.002 || ray.y > 0.46) {
    return vec4(0)
  }
  let t = 0
  let last = 1
  for (let k = 0; k < 64; k++) {
    if (t === 0) {
      for (const j of [0, 1]) {
        const v = (k * 2 + j + 0.5) / 128
        const z = NEAR * pow(FAR / NEAR, v)
        const gap = ray.y * z + 0.02 - relief.sample(vec2(p.uv.x, v)).x
        if (t === 0 && gap < 0) {
          // Between this look and the one before: where the two lines cross.
          t = NEAR * pow(FAR / NEAR, v - gap / min(gap - last, -0.00001) / 128)
        }
        last = gap
      }
    }
  }
  if (t === 0) {
    return vec4(0)
  }
  const at = vec2(ray.x * t, t)
  const e = 0.0022 * t
  const h = heightAt(at, 8)
  const n = normalize(vec3(h - heightAt(vec2(at + vec2(e, 0)), 8), e, h - heightAt(vec2(at + vec2(0, e)), 8)))
  return vec4(n, t)
})

// --- The near shore, once: snow, firs and the cabin. Color, and how much it covers -------------------------------------------
const bank = (x: number): number => {
  const l = x + wide() / 2
  const r = wide() / 2 - x
  return 0.028 + 0.105 * smoothstep(0.62, 0, l) + 0.115 * smoothstep(0.66, 0.05, r) + 0.006 + 0.005 * sin(x * 5.3 + 1) + 0.002 * sin(x * 13.7) + 0.0008 * sin(x * 41)
}
const cabinAt = (): vec2 => vec2(wide() / 2 - 0.27, 0.112)
const box = (q: vec2, l: number, b: number, r: number, t: number): number => {
  const e = 0.7 / size.y
  return smoothstep(-e, e, q.x - l) * smoothstep(-e, e, r - q.x) * smoothstep(-e, e, q.y - b) * smoothstep(-e, e, t - q.y)
}
const near = buffer({ scale: 1, once: true }, p => {
  const x = (p.uv.x - 0.5) * wide()
  const y = p.uv.y
  const e = 0.8 / size.y
  let c = vec3(0)
  let a = 0
  // Firs behind the cabin and down the left side, the far ones first.
  for (let k = 0; k < 34; k++) {
    const isLeft = k % 2 === 0
    const u = hash(k, 3, 41)
    const off = isLeft ? 0.42 * u * u + 0.01 * (k % 5) : 0.5 * u * u - 0.01
    const bx = isLeft ? -wide() / 2 + off : wide() / 2 - off
    const tall = (0.085 + 0.12 * hash(k, 5, 41)) * (1 - 0.5 * u) * (0.75 + k / 70)
    const by = bank(bx) - 0.008
    const qy = (y - by) / tall
    const qx = (x - bx) / tall
    if (qy > -0.03 && qy < 1 && abs(qx) < 0.3 && !(abs(bx - cabinAt().x) < 0.07 && k > 16)) {
      const tiers = qy * 9 + 0.5 * abs(qx) * 9
      const saw = fract(tiers)
      const ragged = noise(vec2(x * 420, y * 230), 43)
      const half = 0.215 * (1 - qy) * (1.12 - 0.62 * saw) + 0.012 - 0.03 * ragged * (1 - qy)
      const m = max(smoothstep(e / tall, -e / tall, abs(qx) - half) * step(0.05, qy), step(abs(qx), 0.014) * step(qy, 0.08))
      const snow = smoothstep(0.42, 0.75, saw) * smoothstep(0.3, 0.6, ragged + 0.25 * step(qx, 0)) * step(0.07, qy)
      c = mix(c, mix(vec3(0.022, 0.034, 0.045), vec3(0.42, 0.5, 0.6), snow * 0.8), m)
      a = max(a, m)
    }
  }
  // The cabin: logs, a snowed roof, a chimney.
  const q = vec2(vec2(x, y) - cabinAt())
  const logs = 0.6 + 0.4 * sin(q.y * 620)
  const wall = box(q, -0.052, -0.006, 0.052, 0.038)
  c = mix(c, vec3(vec3(0.115, 0.07, 0.045) * (0.55 + 0.6 * logs)), wall)
  const roofY = 0.036 + 0.036 * (1 - abs(q.x) / 0.068)
  const roof = smoothstep(-e, e, roofY - q.y) * smoothstep(-e, e, q.y - 0.033) * step(abs(q.x), 0.068)
  c = mix(c, vec3(0.085, 0.055, 0.04), roof)
  const pot = box(q, 0.022, 0.05, 0.034, 0.086)
  c = mix(c, vec3(0.1, 0.08, 0.075), pot)
  const cap = smoothstep(-e, e, roofY + 0.011 * (1 - 0.3 * abs(q.x) / 0.068) - q.y) * smoothstep(-e, e, q.y - roofY + 0.004) * smoothstep(0.072, 0.07, abs(q.x))
  const capPot = box(q, 0.02, 0.084, 0.036, 0.0895)
  c = mix(c, vec3(0.62, 0.69, 0.78), max(cap, capPot))
  a = max(a, max(max(wall, roof), max(pot, max(cap, capPot))))
  // The snow it all stands in.
  const top = bank(x)
  const s = smoothstep(-e, e, top - y)
  const drift = smooth(vec2(x * 7 + y * 9, y * 34), 45) * 0.5 + smooth(vec2(x * 19, y * 80), 47) * 0.3 + 0.2 * hash(p.cell.x, p.cell.y, 49)
  c = mix(c, vec3(vec3(0.5, 0.58, 0.68) * (0.62 + 0.5 * drift) * (0.8 + 0.35 * smoothstep(0.03, 0, top - y))), s)
  return vec4(c, max(a, s))
})

// --- What moves in the sky -----------------------------------------------------------------------------------------------------
// Row 0, by place across the window: how far the curtains are drawn aside, its speed, a burst running left, one running right.
// Row 1: 0 turns seen, seconds since; 1 the last ring on the lake (x, y, age).
const WIDE = 192
const veilState: Buffer = buffer({ size: [WIDE, 2], float: 32, filter: 'nearest' }, p => {
  const was = veilState.at(p.cell)
  if (first) {
    return p.cell.y < 0.5 ? vec4(0) : p.cell.x < 0.5 ? vec4(live.turns, 60, 0, 1) : vec4(0, 0, 60, 1)
  }
  const book = veilState.at(vec2(0, 1))
  const isTurn = live.turns > book.x + 0.6
  if (p.cell.y > 0.5) {
    if (p.cell.x < 0.5) {
      return vec4(isTurn ? floor(live.turns + 0.5) : min(was.x, live.turns + 0.5), isTurn ? 0 : min(was.y + dt, 60), 0, 1)
    }
    let ring = vec4(was.xy, min(was.z + dt, 60), 1)
    for (const k of pointers) {
      if (k.down > 0.5 && k.age === 0 && k.at.y / size.y < SKYLINE) {
        ring = vec4(vec2(k.at / size), 0, 1)
      }
    }
    return ring
  }
  const x = (p.cell.x + 0.5) / WIDE
  const l = veilState.at(vec2(max(p.cell.x - 1, 0), 0))
  const r = veilState.at(vec2(min(p.cell.x + 1, WIDE - 1), 0))
  let v = was.y + ((l.x + r.x - 2 * was.x) * 260 - was.x * 3.2) * dt
  let toLeft = mix(was.z, r.z, min(dt * 62, 1)) * exp(-dt * 0.75)
  let toRight = mix(was.w, l.w, min(dt * 62, 1)) * exp(-dt * 0.75)
  for (const k of pointers) {
    const at = vec2(k.at / size)
    if (k.gone === 0 && at.y > SKYLINE) {
      const near = exp(-sq((x - at.x) / 0.055))
      v += near * clamp((k.at.x - k.was.x) / size.x / max(dt, 0.008), -1.2, 1.2) * dt * 6
      if (k.down > 0.5 && k.age === 0) {
        toLeft += near * 0.9
        toRight += near * 0.9
      }
    }
  }
  if (isTurn) {
    toRight += 1.7 * exp(-sq((x - 0.02) / 0.06))
  }
  return vec4(clamp(was.x + v * dt, -0.16, 0.16), v * exp(-dt * 1.9), min(toLeft, 1.2), min(toRight, 1.4))
})
const power = (): number => 0.66 + 0.5 * live.busy + 0.1 * sin(time * 0.23)

const COLUMNS = 260
const veil = buffer({ scale: 0.5, float: 16, filter: 'linear' })
const sheets = shapes(
  { count: COLUMNS * 2, instances: 4, draw: 'strip', cover: 5, into: veil, clear: true, blend: 'add' },
  (v, i) => {
    const u = floor(v / 2) / (COLUMNS - 1)
    const up = v % 2
    const t = time * (0.045 + 0.02 * i) * (1 + 0.5 * live.busy)
    // Seen from above, a curtain is a long wandering line with folds in it, and smaller folds in those.
    const s = u * 2 - 1
    const back = 2.5 + i * 0.95
    const slow = sin(s * 2.3 + t * 2 + i * 1.9)
    const fold = sin(s * 7.1 - t * 5 + i * 2.7 + 1.2 * slow)
    const tight = sin(s * 19 + t * 11 + i * 5.1 + 2.2 * fold)
    let x = s * back * wide() * 0.8 + 0.42 * fold + 0.13 * cos(s * 19 + t * 11 + 2.2 * fold) * (0.7 + live.busy)
    const z = back + 0.95 * slow * (i === 0 ? 0.55 : 1) + 0.62 * fold + 0.2 * tight + s * (i % 2 === 0 ? 0.7 : -0.6)
    const on = clamp((x / max(z, 0.8) / wide() + 0.5) * WIDE, 0, WIDE - 1)
    const st = veilState.at(vec2(on, 0))
    x += st.x * z * 1.7
    const kick = st.z + st.w
    const foot = 0.86 + 0.05 * fold + 0.03 * tight + 0.05 * i
    const tall = 1.75 + 0.5 * kick
    // What hangs above the window is not drawn: the app counts all of it, and drops a draw that covers more than it says.
    const top = up * clamp(((1.04 - SKYLINE) * max(z, 0.8) - foot) / tall, 0.02, 1)
    const y = foot + top * tall
    const depth = max(z - top * 0.12, 0.8)
    return { at: vec2(clamp(((x + top * 0.1) / depth / wide()) * 2, -1.12, 1.12), (SKYLINE + y / depth) * 2 - 1), a: vec4(u, top, kick, i), b: vec4(depth, slow, fold, min(abs(st.y) * 3.5, 1)) }
  },
  s => {
    const u = s.a.x
    const v = s.a.y
    const k = floor(s.a.w + 0.5)
    const t = time * (0.5 + 0.5 * live.busy)
    // Rays: fine ones that flicker past, broad ones that stay.
    const fine = noise(vec2(u * 330 + t * 1.3, k * 9 + t * 0.35), 51)
    const broad = noise(vec2(u * 74 - t * 0.5, k * 13 + t * 0.16), 53)
    const patch = smoothstep(0.2, 0.72, noise(vec2(u * 7 + t * 0.07, k * 5 + t * 0.045), 55))
    // Swept aside fast, they run together: bright and dark bars must not beat past a spot.
    const ray = mix(0.3 + 0.95 * fine * broad + 0.55 * sq(broad), 0.68, s.b.w * 0.85)
    const tall = 1.2 + 3.6 * (1 - broad) + 1.5 * (1 - fine)
    const rise = smoothstep(0, 0.035 + 0.03 * fine, v)
    const body = rise * exp(-v * tall) * smoothstep(1, 0.7, v)
    const hem = rise * exp(-sq((v - 0.03) / 0.035))
    const far = 1 / (1 + 0.28 * k)
    const force = (power() + 1.1 * s.a.z) * (0.18 + 0.95 * patch) * far * smoothstep(0, 0.08, u) * smoothstep(1, 0.92, u)
    // Green where it is densest, then teal, violet and a last dull red up high. A strong one has a pink hem.
    const breath = live.asks * (0.62 + 0.38 * sin(time * 1.9))
    const low = mix(vec3(0.1, 1, 0.42), vec3(0.85, 0.36, 1.25), breath * 0.85)
    const high = mix(vec3(0.42, 0.2, 0.95), vec3(0.95, 0.3, 0.78), 0.35 + 0.4 * breath)
    const tone = mix(mix(low, vec3(0.1, 0.72, 0.8), smoothstep(0.08, 0.34, v) * 0.7 * (1 - live.asks * 0.8)), high, smoothstep(0.12, 0.5, v))
    const c = vec3(tone * body * ray * 1.25 + vec3(1, 0.32, 0.72) * hem * ray * 0.5 * clamp(force - 0.42, 0, 1.2))
    return vec4(vec3(c * force), 0)
  },
)

// --- The whole of it above the water --------------------------------------------------------------------------------------------
// The sheets again, softened: air has no edges. Its smaller copies are the light they give.
const haze = buffer({ scale: 0.5, float: 16, filter: 'mipmap' }, p => {
  let c = vec3(0)
  for (const k of [-2, -1, 0, 1, 2]) {
    const o = vec2(k * 2.3, 0.9 * (k % 2)) / size as vec2
    c = vec3(c + veil.sample(vec2(p.uv + o)).rgb * (k === 0 ? 0.3 : abs(k) === 1 ? 0.22 : 0.13))
  }
  return vec4(c, 1)
})
const light = (at: vec2, lod: number): vec3 => vec3(haze.sample(at, lod).rgb)
const above = (uv: vec2, isWater: boolean): vec3 => {
  const x = (uv.x - 0.5) * wide()
  const y = uv.y - SKYLINE
  const glow = vec3(light(uv, 4.4) * 0.74)
  const l = land.sample(uv)
  const own = vec3(veil.sample(uv).rgb * 0.22 + light(uv, 0) * 0.46 + light(uv, 2) * 0.22)
  // The night itself, a little green low down.
  let c = mix(vec3(0.021, 0.05, 0.088), vec3(0.008, 0.014, 0.041), smoothstep(0, 0.6, y))
  if (l.w < 2.25) {
    if (!isWater) {
      for (const k of [0, 1]) {
        const g = vec2(vec2(x, y) * (k === 0 ? 46 : 96))
        const four = dice.sample(vec2((floor(g) + 0.5 + k * 91) / 256))
        const h = four.g
        if (h > 0.72) {
          const at = vec2(four.ba * 0.7 + 0.15)
          const d = length(vec2(fract(g) - at)) * (size.y / (k === 0 ? 46 : 96))
          const big = sq(sq(sq(fract(four.r * 37))))
          const twinkle = 0.75 + 0.25 * sin(time * (1.1 + 2 * h) + h * 190)
          const r = 0.55 + 1.1 * big
          c = vec3(c + mix(vec3(0.72, 0.84, 1), vec3(1, 0.86, 0.7), fract(h * 91)) * exp((-d * d) / (r * r)) * (0.3 + 1.1 * big) * twinkle * (k === 0 ? 1 : 0.55))
        }
      }
    }
    // A star falls for each turn.
    const since = veilState.at(vec2(0, 1)).y
    if (since < 1.7) {
      const u = since / 1.1
      const q = vec2(vec2(x, y) - vec2(wide() * (0.36 - 0.42 * u), 0.7 - 0.24 * u))
      const run = normalize(vec2(-0.42 * wide(), -0.24))
      const along = -dot(q, run)
      const off = abs(q.x * run.y - q.y * run.x) * size.y
      c = vec3(c + vec3(0.9, 0.97, 1) * step(0, along) * exp(-along * 9) * exp(-off * off / 1.6) * smoothstep(1.55, 0.9, u) * 1.4)
    }
    return vec3(c + own + glow * 0.3)
  }
  // Snow on what is not too steep, rock where it is; lit by the curtains above, from the side they hang on.
  const n = normalize(vec3(l.xyz))
  const grain = noise(vec2(uv * size / 2.3), 67)
  const snow = smoothstep(0.34, 0.6, n.y + 0.22 * (grain - 0.5))
  const west = light(vec2(clamp(uv.x - 0.2, 0.04, 0.96), 0.68), 5.6)
  const east = light(vec2(clamp(uv.x + 0.2, 0.04, 0.96), 0.68), 5.6)
  const lw = clamp(dot(n, normalize(vec3(-0.75, 0.55, -0.35))), 0, 1)
  const le = clamp(dot(n, normalize(vec3(0.75, 0.55, -0.35))), 0, 1)
  const sky = vec3(vec3(0.07, 0.1, 0.17) * (0.35 + 0.65 * n.y) + (west * lw + east * le) * 0.62 + (west + east) * 0.08 * n.y + vec3(0.05, 0.075, 0.12) * sq(lw))
  const rock = vec3(0.17, 0.18, 0.21)
  let m = vec3(sky * mix(rock, vec3(0.92, 0.96, 1), snow))
  // Air between: the farther, the more of the sky's own color.
  const air = 1 - exp(-max(l.w - 3, 0) * 0.13)
  m = mix(m, vec3(vec3(0.022, 0.05, 0.085) + glow * 0.32), air * 0.8)
  const mist = exp(-y * 26) * (0.35 + 0.65 * noise(vec2(x * 3.4 - time * 0.03, y * 30), 69))
  return vec3(m + (vec3(0.04, 0.075, 0.11) + glow * 0.22) * mist)
}

const show = picture(p => {
  const x = (p.uv.x - 0.5) * wide()
  const y = p.uv.y
  // What is seen here: the sky and the range themselves, or the same again in the lake. Worked out once, for either.
  let look = vec2(p.uv)
  const down = SKYLINE - y
  if (down >= 0) {
    // The lake: still far off, stirred near you. Rings go out from a touch, a hand over it leaves a shiver.
    const near = down / SKYLINE
    let shake = (noise(vec2(x * 14 / (0.25 + near), 7 / (0.05 + near) + time * 0.5), 71) - 0.5) * 0.03 * near + (noise(vec2(x * 46 / (0.2 + near), 26 / (0.05 + near) - time * 0.8), 73) - 0.5) * 0.013 * near
    const ring = veilState.at(vec2(1, 1))
    if (ring.z < 5) {
      const d = length(vec2((p.uv.x - ring.x) * wide(), (y - ring.y) * 3.6))
      const r = ring.z * 0.2
      shake += sin((d - r) * 95) * exp(-sq((d - r) / 0.075)) * exp(-ring.z * 0.8) * 0.0095
    }
    for (const k of pointers) {
      const at = vec2(k.at / size)
      if (k.gone === 0 && at.y < SKYLINE) {
        const d = length(vec2((p.uv.x - at.x) * wide(), (y - at.y) * 3))
        shake += sin(d * 130 - time * 9) * exp(-d * 17) * 0.004
      }
    }
    look = vec2(p.uv.x + shake * 0.45, SKYLINE + down * 1.45 + shake * 2.6)
  }
  let c = above(look, down >= 0)
  if (down >= 0) {
    c = vec3(c * mix(0.88, 0.66, down / SKYLINE) * vec3(0.86, 0.97, 1.02))
    c = vec3(c + vec3(0.006, 0.014, 0.024) + vec3(0.03, 0.05, 0.065) * exp(-down * 70))
  }
  // The near shore, in the light of the sky; the cabin's own light on the snow round it.
  const s = near.sample(p.uv)
  const q = vec2(vec2(x, y) - cabinAt())
  const flame = 0.93 + 0.07 * noise(vec2(time * 2.3, 5), 75)
  if (s.a > 0.003) {
    const over = vec3(light(vec2(p.uv.x, 0.66), 5.8) * 0.6 + vec3(0.1, 0.13, 0.2))
    const d = length(vec2(q.x, (q.y + 0.004) * 2.1))
    const lamp = vec3(vec3(1, 0.55, 0.2) * (0.62 * exp(-d * 17) + 0.22 * exp(-d * 6)) * flame * mix(0.3, 1, smoothstep(0.05, -0.015, q.y)))
    c = mix(c, vec3(s.rgb * (over * 1.25 + lamp * 1.5)), s.a)
  }
  // Windows, a door ajar, and smoke going up.
  const pane = max(box(q, -0.036, 0.011, -0.014, 0.027), box(q, 0.016, 0.011, 0.038, 0.027))
  const bar = max(step(abs(abs(q.x) - 0.026), 0.0012), step(abs(q.y - 0.019), 0.0009))
  c = mix(c, vec3(vec3(1, 0.72, 0.32) * (1.02 - 0.75 * bar) * flame), pane)
  c = vec3(c + vec3(1, 0.5, 0.16) * exp(-length(vec2(q.x, q.y - 0.018)) * 21) * 0.2 * flame)
  const rise = q.y - 0.09
  if (rise > 0 && rise < 0.3) {
    const drift = 0.028 + rise * 0.24 + 0.03 * sin(rise * 17 - time * 0.55) * rise * 6
    const w = 0.006 + rise * 0.12
    const puff = noise(vec2((q.x - drift) * 60, rise * 34 - time * 1.1), 77) * 0.65 + noise(vec2((q.x - drift) * 130, rise * 80 - time * 2.1), 79) * 0.35
    const a = exp(-sq((q.x - drift) / w)) * smoothstep(0.3, 0.02, rise) * smoothstep(0.15, 0.7, puff) * 0.42
    c = mix(c, vec3(vec3(0.2, 0.25, 0.32) + light(p.uv, 5) * 0.3), a)
  }
  // Quieter where the words are.
  c = vec3(c * (1 - 0.42 * smoothstep(0.38, 0.16, abs(p.uv.x - 0.5))))
  const v = vec2(p.uv - 0.5)
  c = vec3(c * (1 - 0.5 * dot(v, v)))
  c = vec3(1 - exp(-c * 1.5))
  return vec4(vec3(c + (dice.sample(vec2((p.pixel + 0.5) / 256)).g - 0.5) / 255), 1)
})

export default shader({ fps: 30, passes: [dice, relief, land, near, veilState, veil, sheets, haze, show] })
