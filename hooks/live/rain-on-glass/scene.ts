// Rain on Glass. A wet window over Taipei at night, and a mug on the sill.
//
// The drops are bodies, not a loop: "drops" keeps each one's place, size and speed, and a drop slides once it is too heavy
// for the glass to hold, wiping the mist as it goes. Each is a small lens, so the city hangs upside down in it.
// "glass" is what the window remembers: the mist, which a moving pointer wipes and the night breathes back.
// Claude at work (`busy`) brings heavier rain, each finished turn (`turns`) changes the color of Taipei 101, and while Claude
// waits on you (`asks`) the tower's lights breathe.
import {
  PI, abs, buffer, clamp, cos, dot, dt, exp, first, floor, fract, int, length, max, min, mix, picture,
  pointers, shader, shapes, sin, size, smoothstep, sqrt, step, time, unsigned, values, vec2, vec3, vec4,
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
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  const w = vec2(f * f * (3 - 2 * f))
  return mix(mix(hash(i.x, i.y, seed), hash(i.x + 1, i.y, seed), w.x), mix(hash(i.x, i.y + 1, seed), hash(i.x + 1, i.y + 1, seed), w.x), w.y)
}
const fur = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => {
  const n = (c: number, s: number): number => {
    const q = vec2(p.uv * c)
    const i = floor(q)
    const f = fract(q)
    const w = vec2(f * f * (3 - 2 * f))
    const at = (x: number, y: number): number => hash((i.x + x) % c, (i.y + y) % c, s)
    return mix(mix(at(0, 0), at(1, 0), w.x), mix(at(0, 1), at(1, 1), w.x), w.y)
  }
  return vec4(n(16, 1) * 0.5 + n(32, 2) * 0.3 + n(64, 3) * 0.2, n(8, 4) * 0.6 + n(24, 5) * 0.4, n(64, 6) * 0.6 + n(128, 7) * 0.4, 1)
})

/** The tower's color, eased along with the turns. */
const mind: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  const was = mind.at(vec2(0, 0)).x
  return vec4(first ? live.turns : mix(was, live.turns, 1 - exp(-dt * 1.5)), 0, 0, 1)
})

// --- The city, out of focus -------------------------------------------------------------------------------------------
const GROUND = 0.2
const TOWER = 0.795
/** Taipei 101 by its height, 0 to 1: how wide it stands there. Eight flared pods, a stepped crown, a spire. */
const towerWidth = (h: number): number => {
  const pod = clamp((h - 0.2) / 0.52, 0, 0.9999) * 8
  const flare = 0.047 + 0.0135 * fract(pod)
  const foot = mix(0.082, 0.052, smoothstep(0, 0.2, h))
  const crown = h < 0.77 ? 0.034 : h < 0.82 ? 0.022 : mix(0.0085, 0.002, (h - 0.82) / 0.18)
  return h < 0.2 ? foot : h < 0.72 ? flare : crown
}
const skyline = buffer({ scale: 0.5, once: true }, p => {
  const u = min(size.x / 1512, size.y / 945)
  const q = vec2(p.point / u)
  const y = p.uv.y
  // Low cloud lit from under by the city.
  const cloud = noise(vec2(q.x / 210, q.y / 90), 3) * 0.6 + noise(vec2(q.x / 90, q.y / 44), 5) * 0.4
  let c = mix(vec3(0.2, 0.165, 0.27), vec3(0.028, 0.048, 0.125), smoothstep(GROUND, 0.95, y + (cloud - 0.5) * 0.22))
  c = vec3(c + vec3(0.34, 0.17, 0.1) * exp(-sq((y - GROUND) * 4.2)) * (0.5 + 0.8 * cloud))
  // Hills behind.
  const hill = GROUND + 0.105 + 0.05 * sin(q.x / 210 + 1) + 0.022 * sin(q.x / 71)
  c = mix(c, vec3(0.05, 0.062, 0.125), smoothstep(hill + 0.014, hill - 0.014, y) * 0.75)
  // Two rows of blocks, the nearer darker.
  for (const k of [0, 1]) {
    const w = 74 - 16 * k
    const id = floor(q.x / w + k * 0.37)
    const f = fract(q.x / w + k * 0.37)
    const tall = GROUND + (0.05 + 0.2 * sq(hash(id, k, 11))) * (1.15 - 0.4 * k)
    const block = smoothstep(tall + 0.008, tall - 0.008, y) * smoothstep(0, 0.07, f) * smoothstep(1, 0.93, f)
    const wash = vec3(vec3(0.07, 0.068, 0.125) * (1 - 0.35 * k) + vec3(0.2, 0.11, 0.05) * hash(id, k, 13) * smoothstep(tall, GROUND, y))
    c = mix(c, wash, block * 0.92)
  }
  // The tower: x its body, kept in alpha as how much of its own light it shows.
  const h = (y - GROUND) / 0.72
  const half = towerWidth(clamp(h, 0, 1)) * 0.92
  const d = abs(q.x - TOWER * (size.x / u)) / 945 - half
  const soft = 0.0045
  const body = smoothstep(soft, -soft, d) * step(0, h) * smoothstep(1.005, 0.99, h)
  const ledge = fract(clamp((h - 0.2) / 0.52, 0, 1) * 8)
  const lines = (0.24 + 0.76 * smoothstep(0.6, 1, ledge)) * step(0.2, h) * step(h, 0.72) + step(0.72, h) * 0.9 + 0.22 * step(h, 0.2)
  const edge = 0.45 + 0.55 * smoothstep(-0.028, -0.004, d)
  c = mix(c, vec3(0.05, 0.062, 0.098), body)
  const aura = exp(-max(d, 0) * 20) * smoothstep(0.1, 0.5, h) * smoothstep(1.25, 0.8, h) * 0.13
  // The street, wet.
  c = mix(c, vec3(vec3(0.052, 0.04, 0.05) * (0.7 + 0.6 * cloud)), smoothstep(GROUND + 0.012, GROUND - 0.03, y))
  return vec4(c, clamp(body * lines * edge + aura, 0, 1))
})
/** The seven colors the real tower wears through the week, one a turn. */
const towerColor = (t: number): vec3 => {
  const a = (t * 2 * PI) / 7
  return vec3(0.62 + 0.42 * cos(a - 0.45), 0.52 + 0.36 * cos(a - 2.3), 0.56 + 0.44 * cos(a - 4.3))
}
const city = buffer({ scale: 0.75 }, p => {
  const s = skyline.sample(p.uv)
  const tint = towerColor(mind.at(vec2(0, 0)).x)
  const sheen = exp(-sq((p.uv.x - TOWER) * 15)) * smoothstep(GROUND, 0.02, p.uv.y) * smoothstep(-0.02, 0.05, p.uv.y) * 0.13
  return vec4(vec3(s.rgb + tint * (s.a * 0.95 * (1 - live.asks * (0.3 + 0.3 * sin(time * 2.2))) + sheen * step(p.uv.y, GROUND))), 1)
})
// Every light out there is a disk, as a lens left at the wrong distance makes it.
const LAMPS = 330
const CARS = 26
const bokeh = shapes(
  { count: 4, instances: LAMPS + CARS, draw: 'strip', cover: 0.9, into: city, blend: 'add' },
  (v, i) => {
    const u = min(size.x / 1512, size.y / 945)
    const h1 = hash(i, 1, 21)
    const h2 = hash(i, 2, 21)
    const h3 = hash(i, 3, 21)
    const h4 = hash(i, 4, 21)
    const isCar = i >= LAMPS
    // Windows gather low over the roofs; a few lamps stand along the street.
    const onStreet = h3 < 0.2
    let x = h1
    let y = onStreet ? GROUND - 0.012 + 0.07 * h2 * h2 : GROUND + 0.012 + 0.27 * h2 * (0.25 + 0.95 * sq(hash(floor(h1 * 20), 0, 11)))
    let r = (onStreet ? 15 + 13 * h4 : 6 + 12 * h4 * h4) * u
    const pick = h4 * 0.6 + h2 * 0.4
    let tone = pick < 0.52 ? vec3(1, 0.62, 0.26) : pick < 0.7 ? vec3(1, 0.86, 0.66) : pick < 0.8 ? vec3(0.35, 0.8, 0.86) : pick < 0.88 ? vec3(0.98, 0.27, 0.42) : vec3(0.52, 0.56, 1)
    let shine = (onStreet ? 0.34 : 0.22) + 0.3 * hash(i, 5, 21) * h4
    shine = shine * (0.86 + 0.14 * sin(time * (0.4 + h1) + h2 * 30))
    if (isCar) {
      // Two lanes: white lights come, red lights go.
      const coming = step(0.5, h3)
      const go = fract(h1 + time * (0.011 + 0.012 * h2) * (coming * 2 - 1))
      const near = 0.35 + 0.65 * h4
      x = go
      y = GROUND - 0.035 - 0.055 * near
      r = (11 + 13 * near) * u
      tone = coming > 0.5 ? vec3(1, 0.9, 0.72) : vec3(1, 0.16, 0.1)
      shine = 0.42 * smoothstep(0, 0.05, go) * smoothstep(1, 0.95, go)
    }
    const c = vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
    return { at: vec2((vec2(x, y) + (c * r) / size) * 2 - 1), a: vec4(tone, shine), b: vec4(c, r, 0) }
  },
  s => {
    const d = length(s.b.xy)
    const disk = smoothstep(1, 1 - 2.2 / max(s.b.z, 1), d)
    const rim = 0.62 + 0.55 * smoothstep(0.62, 0.97, d)
    return vec4(vec3(s.a.rgb * s.a.a * disk * rim), 0)
  },
)
// The same view, small enough to be read anywhere at once: what the drops bend.
const small = buffer({ size: [320, 200] }, p => {
  const o = vec2(0.5 / 320, 0.5 / 200)
  return vec4((city.sample(vec2(p.uv + o)) + city.sample(vec2(p.uv - o)) + city.sample(vec2(p.uv + vec2(o.x, -o.y))) + city.sample(vec2(p.uv + vec2(-o.x, o.y)))) / 4)
})
// And the view through mist.
const veil = buffer({ size: [96, 60] }, p => {
  let c = vec4(0)
  for (let j = -2; j <= 2; j++) {
    for (let i = -2; i <= 2; i++) {
      c = vec4(c + small.sample(vec2(p.uv + vec2(i, j) * vec2(0.012, 0.018))))
    }
  }
  return vec4(c / 25)
})

// --- Rain ------------------------------------------------------------------------------------------------------------
// One texel a drop: x, y (0 to 1), its size in points, its speed in points a second. The first four are yours.
const DROPS = 44
const YOURS = 4
const drops: Buffer = buffer({ size: [DROPS, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const u = min(size.x / 1512, size.y / 945)
  const was = drops.at(vec2(i, 0))
  const h = hash(i, floor(time * 7), 31)
  const seed = hash(i, 0, 33)
  let x = was.x
  let y = was.y
  let r = was.z
  let v = was.w
  const on = i < YOURS ? 0 : step(i, YOURS + 13 + live.busy * 27)
  if (first) {
    x = hash(i, 1, 35)
    y = 0.15 + 0.85 * hash(i, 2, 35)
    r = i < YOURS ? 0 : (3 + 4 * hash(i, 3, 35)) * u * on
    v = 0
  }
  // Too heavy for the glass, it goes, in fits and starts. It leaves some of itself behind and picks some up.
  const heavy = max(0, r / u - 6)
  const grip = noise(vec2(time * 1.1 + seed * 90, i), 37)
  const want = heavy * (12 + 70 * smoothstep(0.35, 0.75, grip)) * u
  v = mix(v, want, 1 - exp(-dt * 5))
  y -= (v * dt) / size.y
  x += (sin(y * 34 + seed * 40) * 0.24 + (noise(vec2(y * 16, seed * 70), 39) - 0.5) * 0.55) * ((v * dt) / size.x)
  r += on * (0.5 + 0.6 * live.busy) * (0.4 + seed) * u * dt * step(r / u, 9.5) - step(4, v) * 0.42 * u * dt
  if (y < 0.03 || (r < 1 && i >= YOURS)) {
    x = hash(i, floor(time * 13), 41)
    y = 1.02 - 0.75 * h * h
    r = on * (2 + 2.5 * h) * u
    v = 0
  }
  if (i < YOURS) {
    if (y < 0.04) {
      r = 0
    }
    let k = 0
    for (const q of pointers) {
      if (q.down > 0.5 && q.age === 0 && k === i) {
        x = q.where.x
        y = q.where.y
        r = 11.5 * u
        v = 0
      }
      k += 1
    }
  }
  return vec4(x, y, r, v)
})
// The running drops, as slopes: xy which way the glass bends light, z how thick, w where there is water.
const lens = buffer({ scale: 1 })
const running = shapes(
  { count: 4, instances: DROPS, draw: 'strip', cover: 0.12, into: lens, clear: true },
  (v, i) => {
    const d = drops.at(vec2(i, 0))
    const c = vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
    const long = 1.15 + min(d.w / 190, 0.9)
    const at = vec2(d.xy + (c * vec2(d.z, d.z * long)) / size)
    return { at: vec2(at * 2 - 1), a: vec4(c, long, d.z), hide: d.z < 0.5 }
  },
  s => {
    // Round below, drawn out above.
    const q = vec2(s.a.x * (1 + 0.5 * max(s.a.y, 0) * (s.a.z - 0.9)), s.a.y)
    const d = length(q)
    const m = smoothstep(1, 1 - 1.6 / max(s.a.w, 1), d)
    return vec4(vec3(q * 0.5 + 0.5, sqrt(max(0, 1 - d * d))) * m, m)
  },
)
// x: mist, 0 to 1. y: how lately something wiped the small beads away, 1 to 0.
const glass: Buffer = buffer({ scale: 0.5 }, p => {
  const was = glass.sample(p.uv)
  const l = lens.sample(p.uv)
  const n = fur.sample(vec2(p.point / 420)).g
  const cool = 0.34 + 0.5 * smoothstep(0.75, 0.1, p.uv.y) + (n - 0.5) * 0.5
  let mist = first ? cool : was.x + (cool - was.x) * dt * 0.075 + (hash(p.pixel.x, p.pixel.y, floor(time * 30)) - 0.5) * 0.004
  let dry = first ? 0 : was.y - dt * 0.05 - 0.0021 * hash(p.pixel.x, p.pixel.y, floor(time * 30) + 9)
  for (const q of pointers) {
    if (q.gone === 0) {
      const ab = vec2(q.at - q.was)
      const ap = vec2(p.point - q.was)
      const t = clamp(dot(ap, ab) / max(dot(ab, ab), 0.001), 0, 1)
      const d = length(vec2(ap - ab * t))
      const finger = smoothstep(27, 13, d) * step(0.2, length(ab) + q.down * step(q.age, 0.2) * 9)
      mist = mix(mist, 0, finger * 0.8)
      dry = max(dry, finger)
    }
  }
  mist = mix(mist, 0.02, l.a)
  dry = max(dry, l.a)
  return vec4(clamp(mist, 0, 1), clamp(dry, 0, 1), 0, 1)
})

// --- The window ------------------------------------------------------------------------------------------------------
/** The small beads that sit still: xy the slope, z how much water. */
const bead = (pt: vec2, cell: number, seed: number, dry: number): vec3 => {
  // Turned and bent, with bare patches, so no grid shows.
  const w = vec2(pt.x * 0.83 - pt.y * 0.56 + 9 * sin(pt.y / 47), pt.x * 0.56 + pt.y * 0.83 + 9 * sin(pt.x / 39))
  const g = vec2(w / cell)
  const i = floor(g)
  const h1 = hash(i.x, i.y, seed)
  const h2 = hash(i.x, i.y, seed + 1)
  const life = fract(h1 * 7 + time * (0.012 + 0.02 * h2))
  const r = (0.08 + 0.22 * h2 * h2 * h2) * smoothstep(0, 0.35, life) * smoothstep(1, 0.96, life) * smoothstep(0.75 - 0.3 * h1, 0.15, dry) * step(h1, 0.62)
  const e = vec2(fract(g) - vec2(0.3 + 0.4 * fract(h2 * 17), 0.3 + 0.4 * fract(h1 * 13)))
  const d = vec2(e.x * 0.83 + e.y * 0.56, e.y * 0.83 - e.x * 0.56)
  const q = vec2(d / max(r, 0.001))
  const m = smoothstep(1, 1 - 1.3 / max(r * cell, 1.31), length(q)) * step(0.02, r)
  return vec3(q * m, m)
}

const pane = picture(p => {
  const u = min(size.x / 1512, size.y / 945)
  const keep = glass.sample(p.uv)
  const l = lens.sample(p.uv)
  const b1 = bead(p.point, 25 * u, 51, keep.y)
  const b2 = bead(vec2(p.point + 7), 11 * u, 53, keep.y)
  let slope = b2.z > 0 ? b2.xy : vec2(0, 0)
  let water = b2.z
  slope = mix(slope, b1.xy, b1.z)
  water = max(water, b1.z)
  const big = vec2((vec2(l.xy / max(l.a, 0.01)) - 0.5) * 2)
  slope = mix(slope, big, l.a)
  water = max(water, l.a)

  // Through mist: soft, pale. Through wiped glass: the city's disks.
  const clear = city.sample(p.uv).rgb
  const mist = veil.sample(p.uv).rgb
  let c = mix(clear, vec3(mist * 0.86 + vec3(0.042, 0.048, 0.07)), smoothstep(0.06, 0.72, keep.x) * 0.88)
  // Through water: the city upside down, dark at the rim, a glint of the lamp behind you.
  const k = dot(slope, slope)
  const bent = small.sample(vec2(p.uv - slope * vec2(0.075, 0.17) * (0.5 + k) + vec2(0, 0.03))).rgb
  const inside = vec3(bent * (1.6 - 1.15 * k * k) + 0.012)
  const glint = smoothstep(0.34, 0.1, length(vec2(slope - vec2(-0.42, 0.46)))) * 0.42 + smoothstep(0.75, 1, dot(slope, vec2(0.35, -0.85))) * 0.16
  c = mix(c, vec3(inside + vec3(0.86, 0.9, 1) * glint), water)
  // A smear of light where a finger or a drop just went.
  c = vec3(c + clear * keep.y * (1 - water) * 0.1)

  // The sill, wet with the city's light.
  const sill = 58 * u
  const below = smoothstep(sill + 1, sill - 1, p.point.y)
  const wood = fur.sample(vec2(p.point.x / (900 * u), p.point.y / (60 * u))).r
  const back = veil.sample(vec2(p.uv.x, 0.1 + (sill - p.point.y) / size.y * 2.5)).rgb
  const plank = vec3(vec3(0.062, 0.042, 0.036) * (0.55 + 0.9 * wood) + back * 0.3 * smoothstep(0, sill, p.point.y))
  c = mix(c, vec3(plank + vec3(0.16, 0.13, 0.15) * smoothstep(sill - 4 * u, sill, p.point.y) * 0.5), below)

  // A mug at the left, still hot.
  const q = vec2((p.point - vec2(262 * u, sill - 16 * u)) / u)
  const side = 21 - q.y * 0.03
  const cup = max(abs(q.x) - side, max(-q.y, q.y - 50))
  const ear = abs(length(vec2((q.x - 23) * 1.05, q.y - 27)) - 12) - 3
  const mug = smoothstep(0.8, -0.8, min(cup, max(ear, 19 - q.x)))
  const round = q.x / 21
  const clay = vec3(vec3(0.25, 0.115, 0.085) * (0.5 + 0.55 * smoothstep(0.7, -0.7, round)) + vec3(0.2, 0.17, 0.24) * smoothstep(0.7, 1, abs(round)) * 0.4)
  c = vec3(c * (1 - 0.4 * smoothstep(34, 14, length(vec2(q.x * 0.8, q.y * 3))) * below))
  c = mix(c, vec3(clay + vec3(0.2) * smoothstep(1.5, 0, abs(q.y - 48.5))), mug)
  const rise = (q.y - 50) / 120
  const drift = (fur.sample(vec2(q.x / 260 + 0.3, q.y / 300 - time * 0.055)).g - 0.5) * 46 * rise
  const wisp = fur.sample(vec2((q.x + drift) / 110, q.y / 260 - time * 0.075)).r
  const steam = smoothstep(0, 0.12, rise) * smoothstep(1, 0.2, rise) * exp(-sq((q.x + drift) / (11 + 20 * max(rise, 0)))) * smoothstep(0.34, 0.75, wisp)
  c = vec3(c + vec3(0.36, 0.35, 0.4) * steam * 0.5)

  // The room closes in at the edges.
  const v = vec2(p.uv - 0.5)
  c = vec3(c * (1 - 0.55 * dot(v, v)))
  return vec4(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})

export default shader({ fps: 30, passes: [fur, mind, skyline, city, bokeh, small, veil, drops, lens, running, glass, pane] })
