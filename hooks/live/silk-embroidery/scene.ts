// Silk Embroidery. A blue and green landscape, the old mineral colors, worked in silk and gold thread on a length of raw silk.
//
// It is made of stitches, not of a picture with a texture on it. "cloth" and "lie" keep them, sewn once: for each point the
// color of its thread, which way that thread runs, and where across its round back the point is. Silk shines across its own
// length, so every field of stitches takes the light at a moment of its own, and gold more than all. The pointer is that light.
// Press and the cloth gives, and a ring goes out through it. Claude at work (`busy`) sews: a needle fills the next blossom petal
// by petal. Each finished turn (`turns`) ends one, up to fifteen, and while Claude waits on you (`asks`) the drawing of the next
// one breathes.
import {
  PI, abs, atan, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, fresh, int, length, max, min, mix, mod, normalize,
  picture, pointers, pow, shader, shapes, sin, size, smoothstep, sqrt, step, table, time, unsigned, values, vec2, vec3, vec4,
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
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)

// Laid out in window heights, y up. x runs from the left side, or below 0 from the right one; a narrow window folds both in.
const wide = (): number => size.x / size.y
const isNarrow = (): boolean => size.x < size.y
const fold = (): number => (isNarrow() ? 0.54 : 1)
const fromSide = (x: number): number => (x < 0 ? wide() + x * fold() : x * fold())
const uvOf = (q: vec2): vec2 => vec2(q / vec2(wide(), 1))

// --- The design --------------------------------------------------------------------------------------------------------------------
// The peaks from the back to the front: where from its side, its foot, how high, how wide.
const PEAKS = table([
  [0.075, 0.33, 0.33, 0.135], [-0.215, 0.32, 0.36, 0.125], [0.325, 0.3, 0.15, 0.105], [-0.375, 0.28, 0.17, 0.11], [0.215, 0.27, 0.27, 0.115], [-0.075, 0.27, 0.31, 0.13],
  [0.09, 0.13, 0.25, 0.155], [-0.275, 0.13, 0.2, 0.135], [0.285, 0.1, 0.15, 0.125], [-0.1, 0.08, 0.23, 0.15],
])
// Clouds between them: place, and the size of the largest coil.
const CLOUDS = table([[0.35, 0.475, 0.036], [0.035, 0.405, 0.04], [-0.375, 0.5, 0.034], [-0.045, 0.62, 0.032], [-0.185, 0.335, 0.032], [0.205, 0.3, 0.028]])
const RED = vec3(0.79, 0.17, 0.13)
/** How far q is from the line a-c bent toward b, and how far along it: x, y. */
const curve = (q: vec2, a: vec2, b: vec2, c: vec2): vec2 => {
  let d = 9
  let at = 0
  let was = vec2(a)
  for (let i = 1; i <= 10; i++) {
    const t = i / 10
    const now = vec2(a * (1 - t) * (1 - t) + b * 2 * t * (1 - t) + c * t * t)
    const run = vec2(now - was)
    const k = clamp(dot(vec2(q - was), run) / max(dot(run, run), 0.000001), 0, 1)
    const off = vec2(q - was - run * k)
    const l = length(off)
    if (l < abs(d)) {
      d = l * (off.x * run.y - off.y * run.x > 0 ? 1 : -1)
      at = t - (1 - k) / 10
    }
    was = vec2(now)
  }
  return vec2(d, at)
}

const LEAVES = table([
  [0.06, 0.87, 1.2, 0.062], [0.17, 0.898, -0.95, 0.06], [0.255, 0.9, 0.75, 0.064], [0.35, 0.882, -1.1, 0.058], [0.42, 0.856, 0.25, 0.062], [0.225, 0.835, -2.5, 0.052],
  [0.05, 0.9, -1.2, 0.06], [0.215, 0.934, -0.75, 0.064], [0.3, 0.925, 0.8, 0.055], [0.37, 0.905, -1.15, 0.062], [0.44, 0.88, 0.1, 0.06], [0.18, 0.83, -0.5, 0.054],
])
const T = 0.0037
const LONG = 0.026

/** What is sewn at q: color, metal (0 cloth, 0.5 silk, 1 gold), the way the thread runs, where across it, how high it stands.
 *  First which thread lies uppermost there, layer over layer; then that one stitch alone is worked out. */
const sewn = (q: vec2) => {
  const w = wide()
  // The stitch on top: u across the threads, in threads, v along them, in stitches, and its thread.
  let u = 0
  let v = 0
  let seed = 0
  let along = vec2(1, 0)
  let paint = vec3(0)
  let gold = 0
  const sew = (nu: number, nv: number, ns: number, na: vec2, nc: vec3, ng: number): void => {
    u = nu
    v = nv
    seed = ns
    along = vec2(na)
    paint = vec3(nc)
    gold = ng
  }

  // The sun, in level satin stitch.
  const s = vec2(q - vec2(fromSide(-0.335), 0.715))
  if (length(s) < 0.052) {
    sew(s.y / T, s.x / 0.06, 1, vec2(1, 0.02), mix(vec3(0.9, 0.36, 0.2), RED, smoothstep(-0.05, 0.05, s.y)), 0.5)
  }

  // The peaks. Long and short stitches run down from each top and spread, and give out toward the foot: bare silk for mist.
  let peak = -1
  let deep = 0
  let pu = 0
  for (let i = 0; i < 10; i++) {
    const k = PEAKS.at(i)
    const half = k.w * (isNarrow() ? 0.7 : 1)
    const dx = q.x - fromSide(k.x)
    // One flank is steeper than the other, and carries a shoulder.
    const lean = i % 3 < 0.5 ? 0.17 : i % 3 < 1.5 ? -0.2 : 0.08
    const n = abs(dx) / (half * (1 + lean * (dx > 0 ? 1 : -1)))
    const away = (n - 0.56) / 0.17
    const shoulder = lean * dx > 0 ? 0.13 * exp(-away * away) : 0
    const top = k.y + k.z * (1 - pow(n, 1.62) + shoulder) + 0.022 * (noise(vec2(q.x * 27, i * 3.5), 14) - 0.5) * (1 - 0.4 * n)
    const d = top - q.y
    const rise = ((-1.62 * pow(max(n, 0.001), 0.62) - (shoulder * 2 * away) / 0.17) * (dx > 0 ? 1 : -1) * k.z * n) / max(abs(dx), 0.0001)
    const tilt = sqrt(1 + rise * rise)
    if (n < 1.3 && d > 0) {
      const nu = dx / (1 + 2.3 * d)
      const id = floor(nu / T)
      const row = floor(d / LONG + hash(id, i + 40, 21))
      const foot = (k.y + k.z - q.y) / k.z + 0.1 * sin(q.x * 61 + i)
      if (hash(id, row, i + 70) > smoothstep(0.68, 1.06, foot)) {
        peak = i
        deep = d
        pu = nu
        gold = 0.5
      }
    }
    // Gold laid along the top edge, two cords side by side.
    const edge = d / tilt
    if (n < 0.98 && edge > -0.0052 && edge < 0.0012) {
      peak = -1
      sew((edge + 0.0052) / 0.0032, q.x * tilt * 21, i + 60, vec2(1, rise), vec3(0.93, 0.69, 0.27), 1)
    }
  }
  if (peak > -0.5) {
    const k = PEAKS.at(peak)
    const id = floor(pu / T)
    const shift = hash(id, peak + 40, 21)
    const f = clamp(((floor(deep / LONG + shift) + 0.5 - shift) * LONG) / k.z, 0, 1)
    // Ribs of rock: the flank folds, and each fold has its lit and its dark side.
    const rib = noise(vec2(pu * 62 + peak * 9, deep * 8 + peak), 16) * 0.65 + noise(vec2(pu * 150 + peak * 5, deep * 17), 17) * 0.35
    let c = mix(vec3(0.07, 0.25, 0.54), vec3(0.12, 0.45, 0.62), smoothstep(0.03, 0.3, f))
    c = mix(c, vec3(0.16, 0.55, 0.45), smoothstep(0.24, 0.5, f))
    c = mix(c, vec3(0.6, 0.71, 0.43), smoothstep(0.46, 0.76, f))
    c = mix(c, vec3(0.86, 0.74, 0.51), smoothstep(0.7, 0.95, f))
    c = vec3(c * (0.66 + 0.68 * smoothstep(0.3, 0.68, rib)))
    sew(pu / T, deep / LONG, peak + 40, vec2(pu * 2.3, -1), mix(c, vec3(0.8, 0.82, 0.76), peak < 4 ? 0.3 : 0), 0.5)
  }

  // Water at the foot: lines of running stitch, closer toward you.
  let across = 9
  let high = 0.75
  if (gold < 0.1 && q.y < 0.3) {
    const y = q.y + 0.004 * sin(q.x * 46 + floor(q.y / 0.0135) * 1.9)
    const row = floor(y / 0.0135)
    const f = (fract(y / 0.0135) - 0.5) * 0.0135
    const run = q.x / 0.042 + hash(row, 1, 71)
    const g = fract(run)
    const many = 0.74 * smoothstep(0.3, 0.04, q.y) * mix(0.3, 1, smoothstep(0.6, 0.34, min(q.x, w - q.x)))
    if (abs(f) < 0.0019 && g < 0.8 && hash(floor(run), row, 72) < many) {
      sew(0, 0, 0, vec2(1, 0), mix(vec3(0.2, 0.47, 0.62), vec3(0.42, 0.67, 0.7), hash(floor(run), row, 73)), 0.5)
      across = f / 0.0019
      high = sqrt(max(1 - across * across, 0)) * smoothstep(0, 0.06, g) * smoothstep(0.8, 0.74, g)
    }
  }

  // Clouds in coils of gold and white, couched round and round.
  for (let i = 0; i < 6; i++) {
    const k = CLOUDS.at(i)
    const flip = i % 2 < 0.5 ? 1 : -1
    const o = vec2(q - vec2(fromSide(k.x), k.y))
    const tail = vec2(o.x * flip, o.y + k.z * 0.62)
    if (abs(tail.y) < k.z * 0.38 && tail.x > -k.z * 1.6 && tail.x < k.z * (2.7 - 1.1 * abs(tail.y / (k.z * 0.38) - 0.3))) {
      // Its tail: level threads that end one after another.
      const isGold = mod(floor(tail.y / 0.0036), 3) < 0.5 ? 1 : 0
      sew(tail.y / 0.0036, o.x / 0.05, i + 80, vec2(1, 0.01), isGold > 0.5 ? vec3(0.93, 0.7, 0.3) : vec3(0.96, 0.93, 0.86), isGold > 0.5 ? 1 : 0.5)
      across = 9
    }
    const coil = (x: number, y: number, r: number, n: number): void => {
      const p = vec2(o - vec2(x * flip, y) * k.z)
      const l = length(p)
      const big = r * k.z
      if (l < big) {
        const id = floor((big - l) / 0.0036)
        const isGold = mod(id, 3) < 0.5 ? 1 : 0
        sew((big - l) / 0.0036, l * 22 * (p.y > 0 ? 1 : -1) * (p.x / max(l, 0.0001)), i * 3 + 90 + n, vec2(-p.y, p.x), isGold > 0.5 ? vec3(0.93, 0.7, 0.3) : mix(vec3(0.97, 0.94, 0.88), vec3(0.55, 0.72, 0.76), smoothstep(0.55, 0, l / big)), isGold > 0.5 ? 1 : 0.5)
        across = 9
      }
    }
    coil(-1.05, -0.12, 0.68, 0)
    coil(1.02, -0.2, 0.6, 1)
    coil(0, 0.12, 1, 2)
  }

  // The leaves, and the boughs in rope stitch.
  const isLeft = q.x < w * 0.5
  const m = vec2((isLeft ? q.x : w - q.x) / fold(), q.y)
  const flip = isLeft ? 1 : -1
  if (m.x < 0.52 && m.y > 0.7) {
    for (let i = 0; i < 6; i++) {
      const k = LEAVES.at(isLeft ? i : i + 6)
      const o = vec2(m - k.xy)
      const l = vec2(o.x * cos(k.z) + o.y * sin(k.z), o.y * cos(k.z) - o.x * sin(k.z))
      const t = l.x / k.w
      if (t > 0 && t < 1 && abs(l.y) < 0.36 * k.w * pow(max(4 * t * (1 - t), 0), 0.8) * (1 - 0.35 * t)) {
        // Two banks of slanting stitches meet at the rib.
        const up = l.y > 0 ? 1 : -1
        const run = vec2(0.67 * cos(k.z) - 0.74 * up * sin(k.z), 0.67 * sin(k.z) + 0.74 * up * cos(k.z))
        const c = mix(vec3(0.12, 0.38, 0.24), vec3(0.5, 0.65, 0.3), up > 0 ? 0.25 + 0.6 * t : 0.05 + 0.4 * t)
        sew((l.x - abs(l.y) * 0.9) / 0.0044 + 50, 0.25, 101 + i, vec2(run.x * flip, run.y), abs(l.y) < 0.0011 ? vec3(0.09, 0.27, 0.18) : c, 0.5)
      }
    }
    const rope = (a: vec2, b: vec2, c: vec2, thick: number): void => {
      const d = curve(m, a, b, c)
      const half = thick * (1 - 0.62 * d.y)
      if (abs(d.x) < half) {
        sew((d.y * 0.5 + d.x * 0.5) / 0.0046, 0.3, 120, vec2(0.75 * flip, 0.66), mix(vec3(0.25, 0.15, 0.1), vec3(0.56, 0.37, 0.22), 0.5 + (0.5 * d.x) / half), 0.5)
      }
    }
    rope(isLeft ? vec2(0.13, 0.873) : vec2(0.12, 0.937), isLeft ? vec2(0.22, 0.85) : vec2(0.18, 0.89), isLeft ? vec2(0.275, 0.755) : vec2(0.185, 0.765), 0.0052)
    rope(isLeft ? vec2(-0.02, 0.79) : vec2(-0.02, 0.86), isLeft ? vec2(0.15, 0.965) : vec2(0.17, 1), isLeft ? vec2(0.43, 0.85) : vec2(0.45, 0.875), 0.0085)
  }

  // That stitch: its place in the row, its round back, its ends going down into the cloth.
  if (gold > 0.1) {
    if (across > 8) {
      const id = floor(u)
      const at = v + hash(id, seed, 21)
      const g = fract(at)
      across = fract(u) * 2 - 1
      paint = vec3(paint * (0.9 + 0.2 * hash(id, floor(at), 31)) * (gold > 0.9 ? 0.86 + 0.14 * sin((g * 9 + across * 0.35) * 2 * PI) : 1))
      high = sqrt(max(1 - across * across, 0)) * mix(0.62, 1, smoothstep(0, 0.09, g) * smoothstep(1, 0.91, g))
    }
  } else {
    // Raw silk: fine threads both ways, some of them thicker.
    const slub = noise(vec2(q.x * 9, q.y * 230), 11) * 0.5 + noise(vec2(q.x * 210, q.y * 7), 12) * 0.5
    const weave = 0.5 + 0.25 * sin(q.x * 2 * PI * 260) + 0.25 * sin(q.y * 2 * PI * 260)
    paint = vec3(vec3(0.945, 0.9, 0.81) * (0.9 + 0.11 * slub + 0.05 * weave + 0.04 * noise(vec2(q * 3), 13)))
    across = 0
  }
  return { c: paint, metal: gold, way: normalize(along), across, high }
}
const cloth = buffer({ scale: 1.25, once: true }, p => {
  const s = sewn(vec2(p.point / size.y))
  return vec4(clamp(s.c, vec3(0), vec3(1)), s.metal)
})
const lie = buffer({ scale: 1.25, once: true }, p => {
  const s = sewn(vec2(p.point / size.y))
  return vec4(s.way * 0.5 + 0.5, s.across * 0.5 + 0.5, s.high)
})

// --- What drives it ----------------------------------------------------------------------------------------------------------------
// Texel 0: the light's place, busy and asks, eased. Texel 1: how far the sewing has got, and how far the needle has gone in and out.
const drive: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, p => {
  const a = drive.at(vec2(0, 0))
  const b = drive.at(vec2(1, 0))
  let to = vec2(wide() * (0.5 + 0.34 * sin(time * 0.12 + 2)), 0.66 + 0.2 * sin(time * 0.17))
  for (const k of pointers) {
    if (k.gone === 0) {
      to = vec2(k.at / size.y)
    }
  }
  if (p.cell.x < 0.5) {
    if (first || fresh) {
      return vec4(to, live.busy, live.asks)
    }
    const go = vec2((to - a.xy) * (1 - exp(-dt * 4)))
    const far = length(go)
    const most = 0.9 * dt
    return vec4(a.xy + go * (far > most ? most / far : 1), mix(a.zw, vec2(live.busy, live.asks), 1 - exp(-dt * 1.6)))
  }
  if (first) {
    return vec4(live.turns, 0, 0, 0)
  }
  // The needle leaves the last petal open: the finished turn closes it.
  let far = b.x
  if (far < live.turns) {
    far = min(far + dt * 0.8, live.turns)
  } else if (far > live.turns + 1) {
    far = max(far - dt * 7, live.turns)
  } else if (live.asks < 0.5) {
    far = live.busy > 0.5 ? min(far + dt * 0.055, live.turns + 0.88) : max(far - dt * 0.4, live.turns)
  }
  return vec4(far, b.y + dt * a.z * (1 - a.w) * 4.4, 0, 0)
})
/** How the cloth is pushed at q by a press: the way it goes, and how much it tips. */
const give = (q: vec2): vec4 => {
  let push = vec2(0)
  let tip = vec2(0)
  for (const k of pointers) {
    if (k.down > 0.5) {
      const o = vec2(q - k.at / size.y)
      const d = max(length(o), 0.0001)
      const out = vec2(o / d)
      const fade = exp(-k.age * 2.2) * smoothstep(1, 0.4, k.gone)
      const wave = (d - 0.42 * k.age) / 0.05
      const ring = exp(-wave * wave) * fade * smoothstep(0, 0.12, k.age)
      const dent = exp(-sq(d / 0.045)) * exp(-k.age * 5) * smoothstep(0, 0.08, k.age)
      push = vec2(push + out * (ring * 0.006 - dent * 0.008))
      tip = vec2(tip + out * (-2 * wave * ring * 0.34 + dent * 0.5))
    }
  }
  return vec4(push, tip)
}

/** Thread in the light: `way` along it, `across` its back from -1 to 1. */
const silk = (c: vec3, q: vec2, metal: number, way: vec2, across: number, high: number, tip: vec2): vec3 => {
  const l = drive.at(vec2(0, 0))
  const to = vec3(l.xy - q, 0.3)
  const far = length(to)
  const ray = vec3(to / far)
  const near = 1 / (1 + sq(length(vec2(l.xy - q)) / 0.5) * 1.3)
  const isThread = smoothstep(0.1, 0.4, metal)
  const isGold = smoothstep(0.65, 0.9, metal)
  const n = normalize(vec3(vec2(-way.y, way.x) * across * 0.62 * isThread + tip, 1))
  // Along its length it is a mirror to anything square to it.
  const h = normalize(vec3(ray + vec3(0, 0, 1)))
  const hang = way.x * h.x + way.y * h.y + dot(tip, way) * 0.7
  const sheen = pow(max(1 - hang * hang, 0), 13) * max(dot(n, h), 0)
  // The window of the room, high on the left, always there.
  const sky = normalize(vec3(-0.62, 0.55, 1))
  const hang2 = way.x * sky.x + way.y * sky.y + dot(tip, way) * 0.7
  const sheen2 = pow(max(1 - hang2 * hang2, 0), 5) * max(dot(n, sky), 0)
  const face = max(dot(n, normalize(vec3(-0.45, 0.6, 0.95))), 0)
  const dark = mix(1, 0.42 + 0.58 * high, isThread)
  const body = vec3(c * (0.62 + 0.4 * face + near * 0.16 * max(dot(n, ray), 0)))
  const gleam = mix(vec3(c * 0.75 + 0.25), vec3(1, 0.86, 0.5), isGold)
  const shine = isThread * (sheen * near * mix(0.5, 1.05, isGold) + (sheen2 - 0.3) * mix(0.26, 0.4, isGold))
  return vec3((body + gleam * shine) * dark)
}

const show = picture(p => {
  const q = vec2(p.point / size.y)
  const g = give(q)
  const at = uvOf(vec2(q - g.xy))
  const c = cloth.sample(at)
  const t = lie.sample(at)
  const l = drive.at(vec2(0, 0))
  // The cloth hangs, and air moves it a little.
  const air = vec2(noise(vec2(q.x * 2.1 - time * 0.13, q.y * 1.3), 61) - 0.5, noise(vec2(q.x * 1.7 - time * 0.1, q.y * 1.9 + 7), 62) - 0.5)
  const tip = vec2(g.zw + air * (0.12 + 0.16 * l.z))
  const way = vec2(t.xy * 2 - 1)
  let k = silk(vec3(c.rgb), q, c.a, normalize(way), t.z * 2 - 1, t.w, tip)
  const calm = smoothstep(composer.x - 0.1, composer.x + 0.05, p.uv.x) * smoothstep(composer.z + 0.1, composer.z - 0.05, p.uv.x)
  k = mix(k, vec3(0.95, 0.915, 0.835), calm * 0.34)
  k = vec3(k * (1 + tip.x * 0.32 - tip.y * 0.26) * (1 - vec3(0.12, 0.15, 0.19) * smoothstep(0.42, 0.82, length(vec2(p.uv - 0.5)))))
  return vec4(clamp(vec3(k + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), vec3(0), vec3(1)), 1)
})

// --- Blossoms ----------------------------------------------------------------------------------------------------------------------
// Where each stands, how large, and how it is turned: the left bough's eight, then the right one's.
const BLOOMS = table([
  [0.045, 0.825, 0.034, 0.3], [0.115, 0.9, 0.036, 1.1], [0.21, 0.928, 0.033, 0.2], [0.262, 0.86, 0.037, 0.8], [0.283, 0.752, 0.034, 0.5], [0.2, 0.805, 0.028, 1.4], [0.345, 0.905, 0.031, 0.1], [0.4, 0.82, 0.034, 0.9],
  [-0.045, 0.84, 0.033, 0.7], [-0.11, 0.925, 0.036, 0.2], [-0.19, 0.76, 0.035, 1], [-0.155, 0.85, 0.028, 0.4], [-0.255, 0.9, 0.037, 1.3], [-0.335, 0.935, 0.032, 0.6], [-0.41, 0.85, 0.034, 0],
])
const FIVE = (2 * PI) / 5
const bloomAt = (i: number): vec2 => {
  const b = BLOOMS.at(i)
  return vec2(fromSide(b.x), b.y)
}
const blooms = shapes({ count: 4, instances: 15, draw: 'strip', cover: 0.08 }, (v, i) => {
  const b = BLOOMS.at(i)
  const at = bloomAt(i)
  const c = vec2(corner(v) * (b.z * 1.12))
  const spot = vec2(at + c + give(at).xy)
  return { at: vec2(uvOf(spot) * 2 - 1), a: vec4(c / b.z, i, b.w), b: vec4(at, b.z, 0) }
}, s => {
  const q = vec2(s.a.xy)
  const i = floor(s.a.z + 0.5)
  const here = vec2(s.b.xy + q * s.b.z)
  const e = (s.px / size.y / s.b.z) * 0.8
  const far = drive.at(vec2(1, 0)).x
  const r = length(q)
  const a = atan(q.y, q.x) - s.a.w
  const k = floor(a / FIVE + 0.5)
  const f = a / FIVE - k
  const petal = mod(k, 5)
  // Broad petals with a dent in the tip; each lies a little over the next.
  const edge = 0.985 - 1.5 * pow(abs(f), 2.6) - 0.085 * exp(-sq(f / 0.09))
  const d = max(r - edge, (abs(f) - 0.478) * r * FIVE)
  const isIn = smoothstep(e, -e, d)
  // Petal by petal, and across each one.
  const order = i + ((petal + f + 0.5) / 5) * 0.9
  const isSewn = smoothstep(order, order + 0.006, far)
  // Threads run out from the heart, long and short.
  const threads = 15
  const u = (f + 0.5) * threads
  const id = floor(u)
  const x = fract(u) * 2 - 1
  const v = r * 2.3 + hash(id, petal + i * 5, 81)
  const g = fract(v)
  const mid = clamp((floor(v) + 0.5 - hash(id, petal + i * 5, 81)) / 2.3, 0, 1)
  const high = sqrt(max(1 - x * x, 0)) * smoothstep(0, 0.05, g) * smoothstep(1, 0.95, g)
  let paint = mix(vec3(0.78, 0.12, 0.27), vec3(0.95, 0.5, 0.56), smoothstep(0.08, 0.45, mid))
  paint = mix(paint, vec3(1, 0.88, 0.86), smoothstep(0.38, 0.8, mid))
  paint = vec3(paint * (0.92 + 0.14 * hash(id, petal + i * 5, 82)) * (1 - 0.2 * smoothstep(0.32, 0.48, abs(f))))
  const out = vec2(q / max(r, 0.001))
  const side = vec2(-out.y, out.x)
  // Padded: it stands up from the cloth and rounds off at its edge.
  const tip = vec2(out * smoothstep(-0.32, 0, d) * 0.5 + side * f * 0.5 + give(vec2(s.b.xy)).zw)
  let c = silk(paint, here, 0.5, out, x, high, tip)
  let cover = isIn * isSewn
  // The heart: a green eye and knots of gold.
  const heart = smoothstep(i + 0.9, i + 0.99, far)
  if (r < 0.5) {
    const n = floor(((a + 0.3) / (2 * PI)) * 10 + 0.5)
    const t = (n / 10) * 2 * PI - 0.3 + s.a.w
    const long = mod(n, 2) < 0.5 ? 0.36 : 0.27
    const o = vec2(q - vec2(cos(t), sin(t)) * long)
    const knot = length(o) / 0.058
    const stem = smoothstep(0.02, 0.008, abs(r * sin(a + 0.3 - (n / 10) * 2 * PI))) * step(r, long)
    c = mix(c, vec3(0.86, 0.62, 0.22), stem * heart * 0.8)
    const eye = smoothstep(0.12 + e, 0.12 - e, r)
    c = mix(c, vec3(vec3(0.46, 0.58, 0.24) * (0.75 + 0.4 * (q.y - q.x) / 0.12)), eye * heart)
    const bead = smoothstep(1 + e / 0.058, 1 - e / 0.058, knot)
    const ball = silk(vec3(0.93, 0.68, 0.24), here, 1, vec2(vec2(-o.y, o.x) / max(length(o), 0.001)), 0, 1, vec2((o / 0.058) * 0.8))
    c = mix(c, vec3(ball * (0.8 + 0.2 * sin(knot * 9))), bead * heart)
    cover = max(cover, max(bead, eye) * heart)
  }
  // Not sewn yet: the drawing, in blue chalk.
  const asks = drive.at(vec2(0, 0)).w * (i === floor(live.turns + 0.02) ? 0.5 + 0.5 * sin(time * 1.9) : 0)
  const chalk = max(smoothstep(e * 2.2, e * 0.6, abs(d)), smoothstep(e * 2, e * 0.6, abs(r - 0.2))) * (0.42 + 0.58 * asks) * (1 - isSewn) * (1 - cover)
  const tint = mix(vec3(0.3, 0.42, 0.58), RED, asks)
  const glow = asks * 0.2 * isIn * (1 - cover)
  // Its shade on the cloth.
  const shade = smoothstep(0.12, 0, d) * (1 - isIn) * isSewn * 0.34
  const all = max(max(cover, chalk), max(shade, glow))
  const under = mix(vec3(0.16, 0.1, 0.09), tint, clamp((chalk + glow) / max(chalk + glow + shade, 0.001), 0, 1))
  const paintAll = mix(under, c, cover / max(all, 0.001))
  return vec4(vec3(paintAll * all), all)
})

// --- The needle --------------------------------------------------------------------------------------------------------------------
// It waits, stuck in the cloth, by the next blossom, and works on it when Claude does. First its shade.
const needle = shapes({ count: 4, instances: 2, draw: 'strip', cover: 0.02 }, (v, k) => {
  const far = drive.at(vec2(1, 0)).x
  const i = min(floor(far + 0.001), 14)
  const b = BLOOMS.at(i)
  const at = bloomAt(i)
  const t = (clamp((far - i) / 0.9, 0, 1) * 5 - 0.5) * FIVE + b.w
  const work = drive.at(vec2(0, 0)).z * (1 - drive.at(vec2(0, 0)).w)
  const dip = 0.5 + 0.5 * cos(drive.at(vec2(1, 0)).y)
  // In at the rim of the petal, out toward its heart, over and over.
  const reach = mix(0.98, 0.98 - 0.62 * dip, work)
  const tip = vec2(at + vec2(cos(t), sin(t)) * b.z * reach)
  const lift = 0.006 + 0.013 * (1 - dip) * work
  const run = normalize(vec2(at.x < wide() / 2 ? 0.62 : -0.62, -0.78))
  const c = corner(v)
  const long = 0.043
  const spot = vec2(tip + run * (c.x * 0.5 + 0.5) * long * 2 + vec2(-run.y, run.x) * c.y * 0.02 + (k === 0 ? vec2(0.5, -0.9) * lift : vec2(0)))
  return { at: vec2(uvOf(spot) * 2 - 1), a: vec4((c.x * 0.5 + 0.5) * 2, c.y * 0.02, k, long), b: vec4(run, live.turns > 14.5 ? 0 : 1, work), hide: live.turns > 14.9 }
}, s => {
  const e = (s.px / size.y) * 0.8
  const x = s.a.x
  const y = s.a.y
  const isShade = s.a.z < 0.5
  const half = 0.0019 * smoothstep(0, 0.35, x) * smoothstep(1.02, 0.96, x)
  const steel = smoothstep(e, -e, abs(y) - half) * step(x, 1)
  const eye = smoothstep(e, -e, max(abs(y) - 0.0006, abs(x - 0.9) - 0.045))
  // The thread through its eye, hanging in a curve.
  const bend = 0.011 * sq(x - 0.9) * 3 * (s.b.x > 0 ? 1 : -1) + 0.0012 * sin(x * 9 + time * 1.4) * step(0.95, x)
  const line = smoothstep(e, -e, abs(y - bend) - 0.0011) * step(0.9, x) * smoothstep(2, 1.75, x)
  const a = max(steel * (1 - eye), line)
  if (isShade) {
    return vec4(vec3(vec3(0.14, 0.09, 0.08) * a * 0.32), a * 0.32)
  }
  const f = y / max(half, 0.0001)
  const metal = vec3(vec3(0.5, 0.53, 0.58) + vec3(0.5) * exp(-sq((f - 0.35) / 0.3)) - vec3(0.24) * smoothstep(0, -1, f))
  const c = mix(metal, vec3(0.9, 0.36, 0.45), line * (1 - steel))
  return vec4(vec3(clamp(c, vec3(0), vec3(1)) * a), a)
})

export default shader({ fps: 30, passes: [dice, cloth, lie, drive, show, blooms, needle] })
