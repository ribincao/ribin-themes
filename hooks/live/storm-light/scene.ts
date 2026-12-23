// Storm Light. A lighthouse on its rock in a gale at night, and the open sea in front of it.
//
// The sea is a surface in three dimensions. "sea" adds up two dozen trains of waves, each at the speed deep water gives its
// length, and moves the water round as well as up, so crests sharpen and troughs lie wide. Where a crest folds over itself
// "skin" leaves foam, which drifts and thins. That surface is drawn as a mesh, far rows first, and lit a pixel at a time: sky by
// Fresnel, green light through the thin tops, and the lamp. The beam is worked out along each line of sight, through the air
// and onto the water. It goes where the pointer is. Press and a great sea gets up there. Claude at work (`busy`) brings more
// wind and rain, each finished turn (`turns`) brings one more ship in to the roads, up to fifteen, and while Claude waits on you
// (`asks`) the wind drops and the light breathes.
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

// --- Where things are --------------------------------------------------------------------------------------------------------------
// In meters: x to the right, y up from still water, z away from you. The eye is on a cliff, and the picture is laid out in
// window heights, with the horizon at SKYLINE.
const EYE = 4.6
const ZOOM = 1.12
const SKYLINE = 0.475
const ROCK = 36
const LAMP = 15.2
const wide = (): number => size.x / size.y
const isNarrow = (): boolean => size.x < size.y
const towerAt = (): number => ((wide() / 2 - (isNarrow() ? 0.14 : 0.245)) * ROCK) / ZOOM
const lampAt = (): vec3 => vec3(towerAt(), LAMP, ROCK)
/** Where a place shows, in window heights. */
const seen = (p: vec3): vec2 => vec2(wide() / 2 + (p.x * ZOOM) / p.z, SKYLINE + ((p.y - EYE) * ZOOM) / p.z)
/** The way you look through a point of the window. */
const look = (q: vec2): vec3 => normalize(vec3((q.x - wide() / 2) / ZOOM, (q.y - SKYLINE) / ZOOM, 1))
/** The same, as a vertex wants it. Two lanes only: a place with a depth in it (four lanes) is drawn outside the window by the app. */
const placed = (p: vec3): vec2 => {
  const z = max(p.z, 0.5)
  return vec2(((p.x * ZOOM) / z / wide()) * 2, (SKYLINE + ((p.y - EYE) * ZOOM) / z) * 2 - 1)
}

// --- What drives it ----------------------------------------------------------------------------------------------------------------
// Texel 0: the way the beam points, and how bright the lamp is. Texel 1: how high the sea runs, wind, asks, the foam's drift.
// Texels 2 to 4: great seas that were called up: where, how long ago.
const drive: Buffer = buffer({ size: [5, 1], float: 32, filter: 'nearest' }, p => {
  const a = drive.at(vec2(0, 0))
  const b = drive.at(vec2(1, 0))
  const i = p.cell.x
  if (i < 0.5) {
    // Left alone it goes round, slowly: a beam that came by often would be a flicker.
    const spin = time * 0.21 + 2.5
    let goal = vec3(cos(spin), -0.055, sin(spin) * 0.8)
    for (const k of pointers) {
      if (k.gone === 0) {
        const d = look(vec2(k.at / size.y))
        const far = d.y < -0.012 ? min(-EYE / d.y, 110) : ROCK / d.z
        const spot = vec3(vec3(d.x * far, EYE + d.y * far, d.z * far) - lampAt())
        goal = length(spot) > 1.5 ? vec3(spot) : goal
      }
    }
    goal = normalize(goal)
    if (first) {
      return vec4(goal, 1)
    }
    const turn = vec3(goal - a.xyz)
    // It is a heavy lamp, and comes round at its own pace: swept to and fro it would be a flicker, and the app stops a scene for that.
    const most = 0.3 * dt
    const step1 = vec3(turn * (1 - exp(-dt * 1.1)))
    const l = length(step1)
    const next = normalize(vec3(a.xyz + step1 * (l > most ? most / l : 1) + vec3(0, 0, -0.0004)))
    return vec4(next, 1 + b.z * (0.3 * sin(time * 1.9) - 0.12))
  }
  if (i < 1.5) {
    const goal = mix(mix(0.72, 1.28, live.busy), 0.36, live.asks)
    return first ? vec4(goal, live.busy, live.asks, 0) : vec4(mix(b.x, goal, 1 - exp(-dt * 0.5)), mix(b.yz, vec2(live.busy, live.asks), 1 - exp(-dt * 1.1)), mod(b.w + dt * 0.02, 256))
  }
  const was = drive.at(p.cell)
  let next = first ? vec4(0, 0, 99, 0) : vec4(was.xy, was.z + dt, 0)
  for (const k of pointers) {
    // Each of the three has to fall before it can get up again, and no two get up together: that much water leaping about flickers.
    const last = min(drive.at(vec2(2, 0)).z, min(drive.at(vec2(3, 0)).z, drive.at(vec2(4, 0)).z))
    if (k.down > 0.5 && k.age === 0 && floor(time * 1.1) % 3 === i - 2 && was.z > 4.5 && last > 2.6) {
      const d = look(vec2(k.at / size.y))
      const far = d.y < -0.03 ? min(-EYE / d.y, 70) : 45
      next = vec4(d.x * far, max(d.z * far, 9), 0, 0)
    }
  }
  return next
})

// --- The sea -----------------------------------------------------------------------------------------------------------------------
// One square of it, SPAN meters a side, that joins itself on every side: each train fits it a whole number of times.
const SPAN = 52
// Waves to the square, across and away, then height in meters.
const TRAINS = table([
  [1, -2, 0.42], [2, -2, 0.36], [0, -3, 0.34], [2, -3, 0.25], [-1, -3, 0.2], [3, -3, 0.16], [1, -5, 0.15], [4, -4, 0.115], [-2, -5, 0.1], [5, -3, 0.095], [3, -6, 0.085],
  [6, -5, 0.062], [-3, -7, 0.058], [2, -9, 0.05], [7, -7, 0.043], [9, -4, 0.04], [-5, -9, 0.035], [5, -11, 0.032], [11, -8, 0.026], [-8, -10, 0.024], [3, -14, 0.022], [13, -9, 0.018], [-6, -15, 0.016], [15, -12, 0.013],
])
const sea = buffer({ size: [192, 192], float: 16, wrap: 'repeat' }, p => {
  const q = vec2(p.uv * 2 * PI)
  let at = vec3(0)
  let sx = 0
  let sz = 0
  let cross = 0
  for (let i = 0; i < 24; i++) {
    const w = TRAINS.at(i)
    const k = length(w.xy)
    const n = vec2(w.xy / k)
    const pace = sqrt((9.81 * 2 * PI * k) / SPAN) * 0.78
    const t = dot(w.xy, q) - pace * time + i * 2.399
    const s = sin(t)
    const c = cos(t)
    // The water goes round, drawn in toward each crest.
    at = vec3(at + vec3(-n.x * s, c, -n.y * s) * w.z)
    const steep = (w.z * k * 2 * PI) / SPAN
    sx = sx - n.x * n.x * c * steep
    sz = sz - n.y * n.y * c * steep
    cross = cross - n.x * n.y * c * steep
  }
  const run = drive.at(vec2(1, 0)).x
  const pull = 1.25 * run
  // Below 0 the surface has folded: there it breaks.
  const fold = (1 + sx * pull) * (1 + sz * pull) - sq(cross * pull)
  return vec4(at.x * pull, at.y * run, at.z * pull, fold)
})
// Its slope both ways, and the foam, which lasts.
const skin: Buffer = buffer({ size: [192, 192], float: 16, wrap: 'repeat', filter: 'mipmap' }, p => {
  const e = 1 / 192
  const x0 = sea.sample(vec2(p.uv - vec2(e, 0)))
  const x1 = sea.sample(vec2(p.uv + vec2(e, 0)))
  const z0 = sea.sample(vec2(p.uv - vec2(0, e)))
  const z1 = sea.sample(vec2(p.uv + vec2(0, e)))
  const d = (2 * SPAN) / 192
  const slope = vec2((x1.y - x0.y) / max(d + x1.x - x0.x, 0.12), (z1.y - z0.y) / max(d + z1.z - z0.z, 0.12))
  const breaks = smoothstep(0.42, 0.02, sea.sample(p.uv).w)
  const was = first ? 0 : skin.sample(vec2(p.uv + vec2(-0.0011, 0.0016) * dt * 9), 0).z
  return vec4(slope, max(was * exp(-dt / 2.6), breaks), 1)
})
/** What the great seas add at a place: height, slope both ways, foam. */
const surge = (at: vec2): vec4 => {
  let sum = vec4(0)
  for (const i of [2, 3, 4]) {
    const s = drive.at(vec2(i, 0))
    if (s.z < 7) {
      const o = vec2(at - s.xy)
      const d = length(o)
      const grow = smoothstep(0, 1.3, s.z) * exp(-max(s.z - 1.3, 0) * 1.3)
      // It heaps up, falls, and sends a ring away.
      // Longer than it is deep, and a little bowed, as a sea is.
      const bow = o.y + 0.045 * o.x * o.x
      // Close by it would fill the window: there it gets up less.
      const tall = 4.4 * clamp(s.y / 30, 0.36, 1)
      const heap = tall * grow * exp(-sq(o.x / 6.4) - sq(bow / 2.7))
      const reach = max(s.z - 1.3, 0) * 5.4
      const f = (d - reach) / 2.1
      const ring = 0.9 * clamp(s.y / 30, 0.4, 1) * exp(-f * f) * smoothstep(1.1, 2.1, s.z) * exp(-max(s.z - 1.4, 0) * 0.62)
      const rise = (ring * -2 * f) / 2.1
      const lean = vec2(heap * ((-2 * o.x) / 40.96 - (2 * bow * 0.09 * o.x) / 7.29), (heap * -2 * bow) / 7.29)
      const out = vec2(o / max(d, 0.01))
      sum = vec4(sum + vec4(heap + ring, out * rise + lean, smoothstep(1.7, 3, s.z) * (exp(-sq(o.x / 7) - sq(o.y / 4)) * exp(-max(s.z - 2.4, 0) * 0.7) * 0.9 + ring * 0.4) - (heap / 4.4) * 1.3))
    }
  }
  return sum
}

// --- Light -------------------------------------------------------------------------------------------------------------------------
/** The sky that way: a torn gray ceiling, thinner to the left where a moon is. */
const heaven = (d: vec3): vec3 => {
  const up = max(d.y, 0)
  const moon = exp(-sq((d.x + 0.36) / 0.5) - sq((up - 0.2) / 0.42))
  return vec3(mix(vec3(0.135, 0.18, 0.225), vec3(0.036, 0.056, 0.09), smoothstep(0, 0.5, up)) + vec3(0.17, 0.22, 0.26) * moon)
}
const GOLD = vec3(1, 0.86, 0.6)
/** How much of the beam's light comes to the eye along d out of the wet air, up to `far` meters off. */
const shaft = (d: vec3, far: number): number => {
  const a = drive.at(vec2(0, 0))
  const b = vec3(a.xyz)
  const w = vec3(vec3(0, EYE, 0) - lampAt())
  const along = dot(d, b)
  const den = max(1 - along * along, 0.0025)
  const dw = dot(d, w)
  const bw = dot(b, w)
  // The two lines at their nearest: s along the beam, t along your own.
  const s = max((bw - along * dw) / den, 0)
  const t = max(along * s - dw, 0)
  const gap = length(vec3(w + d * t - b * s))
  const girth = 0.34 + 0.028 * s
  return ((exp(-sq(gap / girth)) * exp(-s * 0.006)) / (0.55 + girth) / sqrt(den)) * smoothstep(far + 1.5, far - 1.5, t) * a.w
}
/** The beam where it falls on something at p. */
const lampOn = (p: vec3): number => {
  const a = drive.at(vec2(0, 0))
  const o = vec3(p - lampAt())
  const l = length(o)
  const off = length(vec3(o / l - a.xyz))
  return (exp(-sq(off / 0.095)) * 3.8 + exp(-sq(off / 0.22)) * 0.5 + 0.04) * a.w * (30 / (18 + l)) * exp(-l * 0.006)
}
const calm = (u: number): number => smoothstep(composer.x - 0.12, composer.x + 0.06, u) * smoothstep(composer.z + 0.12, composer.z - 0.06, u)

const show = picture(p => {
  const q = vec2(p.point / size.y)
  const d = look(q)
  const drift = drive.at(vec2(1, 0)).w
  let c = heaven(d)
  // Two decks of cloud driving over.
  const up = max(d.y, 0.0) + 0.075
  const deck = vec2(d.x / up, d.z / up)
  const n1 = noise(vec2(deck * 0.42 + vec2(drift * 3, -drift * 2)), 11) * 0.56 + noise(vec2(deck * 0.97 + vec2(drift * 5, -drift * 3)), 12) * 0.28 + noise(vec2(deck * 2.3 + vec2(drift * 8, 0)), 13) * 0.16
  const n2 = noise(vec2(deck * 0.8 + vec2(drift * 7 + 9, 3)), 14) * 0.6 + noise(vec2(deck * 1.9 + vec2(drift * 11, 3)), 15) * 0.4
  c = vec3(c * (0.42 + 1.25 * smoothstep(0.3, 0.75, n1)))
  c = mix(c, vec3(0.02, 0.031, 0.05), smoothstep(0.48, 0.8, n2) * 0.55 * smoothstep(0, 0.12, d.y))
  const m = length(vec2(d.x + 0.4, d.y - 0.3))
  c = vec3(c + vec3(0.55, 0.65, 0.72) * exp(-m / 0.1) * smoothstep(0.36, 0.7, n1) * 0.75)
  // Low land on the left, round the roads, and the lights of the town.
  const x = q.x
  const land = SKYLINE + 0.012 + 0.045 * smoothstep(isNarrow() ? 0.22 : 0.46, 0.02, x) * (0.55 + 0.9 * noise(vec2(x * 11, 3.5), 16)) + 0.006 * noise(vec2(x * 60, 1.5), 17) - 0.02 * smoothstep(isNarrow() ? 0.1 : 0.3, isNarrow() ? 0.25 : 0.52, x)
  const e = (p.px / size.y) * 0.8
  const isLand = smoothstep(e, -e, q.y - land)
  c = mix(c, vec3(0.018, 0.026, 0.036), isLand)
  const lot = vec2(floor(x * 95), floor(q.y * 130 + hash(floor(x * 95), 1, 25) * 5))
  const o = vec2((fract(x * 95) - 0.25 - 0.5 * hash(lot.x, lot.y, 26)) / 95, (fract(q.y * 130 + hash(lot.x, 1, 25) * 5) - 0.5) / 130)
  c = vec3(c + vec3(1, 0.66, 0.32) * exp(-sq(length(o) / 0.0012)) * step(0.82, hash(lot.x, lot.y, 18)) * isLand * step(x, isNarrow() ? 0.2 : 0.42) * 0.75)
  // The beam in the rain, ragged where the squalls cross it.
  const air = shaft(d, 400) * (0.7 + 0.6 * noise(vec2(q * vec2(9, 6) + vec2(time * 0.9, time * 1.6)), 19)) * (1 - isLand * 0.6)
  c = vec3(c + GOLD * air * 0.5)
  c = vec3(c * (1 - 0.22 * calm(p.uv.x)))
  return vec4(clamp(vec3(1 - exp(-c * 1.35) + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), vec3(0), vec3(1)), 1)
})

// --- The mesh ----------------------------------------------------------------------------------------------------------------------
const COLUMNS = 128
const FAR_ROWS = 46
const NEAR_ROWS = 116
/** Row u from 0, far off, to 1, under the eye: closer together as they near. */
const water = (v: number, row: number, from: number, to: number, rows: number) => {
  const side = v % 2
  const z = from * pow(to / from, (row + side) / rows)
  const u = floor(v / 2) / (COLUMNS - 1)
  const x = ((u * 1.16 - 0.08 - 0.5) * wide() * (z + 2)) / ZOOM
  const s = sea.sample(vec2(vec2(x, z) / SPAN), 0)
  const g = surge(vec2(x, z))
  // Far off the rows are too wide for the waves: the sea lies down.
  const flat = smoothstep(170, 60, z)
  const at = vec3(x + s.x * flat, (s.y + g.x) * flat, z + s.z * flat)
  return { at: placed(at), a: vec4(x, z, at.x, at.z), b: vec4(at.y, g.yzw) }
}
const wash = (s: { a: vec4; b: vec4; uv: vec2; pixel: vec2 }): vec4 => {
  const grid = vec2(s.a.xy)
  const at = vec3(s.a.z, s.b.x, s.a.w)
  const k = skin.sample(vec2(grid / SPAN))
  // The same sea again, small and turned, for the ripples on it.
  const fine = skin.sample(vec2(vec2(grid.x * 0.8 - grid.y * 0.6, grid.x * 0.6 + grid.y * 0.8) / 11.3 + vec2(0, time * 0.021)))
  const z = at.z
  const near = exp(-z / 46)
  const slope = vec2(k.xy + s.b.yz + vec2(fine.x * 0.8 + fine.y * 0.6, fine.y * 0.8 - fine.x * 0.6) * (0.3 + 0.42 * near))
  const n = normalize(vec3(-slope.x, 1, -slope.y))
  const from = vec3(vec3(0, EYE, 0) - at)
  const far = length(from)
  const v = vec3(from / far)
  const face = max(dot(n, v), 0.02)
  const fresnel = 0.02 + 0.98 * pow(1 - face, 5)
  const back = vec3(n * 2 * dot(n, v) - v)
  const sky = heaven(vec3(back.x, abs(back.y), back.z))
  const lit = lampOn(at)
  const to = normalize(vec3(lampAt() - at))
  // Down into the water: near black, but green where a crest is thin and there is light behind it.
  const crest = clamp(at.y * 0.42 + 0.22, 0, 1)
  const deep = vec3(vec3(0.009, 0.033, 0.044) + vec3(0.02, 0.1, 0.098) * crest * crest * (0.7 + lit * 1.5))
  let c = mix(deep, sky, fresnel)
  const h = normalize(vec3(to + v))
  c = vec3(c + GOLD * lit * (pow(max(dot(n, h), 0), 44) * 0.62 + pow(max(dot(n, h), 0), 12) * 0.12 + max(dot(n, to), 0) * 0.13))
  // The moon, in scales.
  const moon = normalize(vec3(-0.4, 0.3, 1))
  c = vec3(c + vec3(0.42, 0.52, 0.58) * pow(max(dot(n, normalize(vec3(moon + v))), 0), 130) * 0.75)
  // Foam: laces where it is old, white where it is new.
  const web = 1 - abs(2 * noise(vec2(grid * 1.5 + k.xy * 0.4), 21) - 1)
  const lace = web * web * 0.4 + (1 - abs(2 * noise(vec2(grid * 3.7), 22) - 1)) * 0.32 + noise(vec2(grid * 12), 23) * 0.28
  const much = k.z * 0.66 + s.b.w * 0.8 + fine.z * 0.12
  const foam = smoothstep(0.92 - much, 1.24 - much, 0.5 + (lace - 0.52) * 1.75)
  const pale = vec3(vec3(0.25, 0.31, 0.345) * (0.7 + 0.5 * max(n.x * -0.5 + n.y * 0.7, 0)) + GOLD * lit * (0.12 + 0.34 * max(dot(n, to), 0)))
  c = mix(c, pale, clamp(foam, 0, 1) * 0.9)
  // Spray and distance.
  const haze = 1 - exp(-far / 105)
  c = mix(c, vec3(0.1, 0.137, 0.172), haze * haze)
  const d = vec3(v * -1)
  c = vec3(c + GOLD * shaft(d, far) * 0.42)
  c = vec3(c * (1 - 0.22 * calm(s.uv.x)) * (1 - 0.25 * smoothstep(0.2, 0, s.uv.y)))
  return vec4(clamp(vec3(1 - exp(-c * 1.35) + (hash(s.pixel.x, s.pixel.y, 3) - 0.5) / 255), vec3(0), vec3(1)), 1)
}
const farSea = shapes({ count: COLUMNS * 2, instances: FAR_ROWS, draw: 'strip', cover: 0.7 }, (v, i) => water(v, i, 420, ROCK + 0.5, FAR_ROWS), wash)
const nearSea = shapes({ count: COLUMNS * 2, instances: NEAR_ROWS, draw: 'strip', cover: 3 }, (v, i) => water(v, i, ROCK + 0.5, 5.4, NEAR_ROWS), wash)

// --- Ships -------------------------------------------------------------------------------------------------------------------------
// Each finished turn one comes in from the open sea to its berth in the roads.
const SHIPS = 15
const fleet: Buffer = buffer({ size: [SHIPS, 1], float: 32, filter: 'nearest' }, p => {
  const isHere = live.turns > p.cell.x + 0.5 ? 1 : 0
  const was = fleet.at(p.cell).x
  return first ? vec4(isHere, 0, 0, 0) : vec4(isHere > 0.5 ? min(was + dt / 13, 1) : max(was - dt * 0.8, 0), 0, 0, 0)
})
const ships = shapes({ count: 4, instances: SHIPS, draw: 'strip', cover: 0.18 }, (v, i) => {
  const f = fleet.at(vec2(i, 0)).x
  const go = 1 - sq(1 - f)
  // Three lines of them, the nearer ones larger.
  const line = i % 3
  const z = 76 + 27 * line + 8 * hash(i, 1, 31)
  const home = (isNarrow() ? 0.03 : 0.055) + ((floor((i * 7) % 15 / 3) + 0.15 + 0.3 * hash(i, 2, 31) + line * 0.24) / 5) * (isNarrow() ? 0.2 : 0.38)
  const across = mix(isNarrow() ? 0.3 : 0.74, home, go)
  const away = mix(190, z, go)
  const x = ((across - wide() / 2) * away) / ZOOM
  const s = sea.sample(vec2(vec2(x, away) / SPAN), 0)
  const c = corner(v)
  const half = vec2(4.6, 5.6)
  const tilt = 0.07 * sin(time * 0.9 + i * 2)
  const o = vec2(c * half)
  const at = vec3(x + o.x * cos(tilt) - o.y * sin(tilt), s.y * 0.55 + o.y * cos(tilt) + o.x * sin(tilt), away)
  return { at: placed(at), a: vec4(o, i, smoothstep(0, 0.08, f)), b: vec4(away, go, 0, 0), hide: f < 0.002 }
}, s => {
  const q = vec2(s.a.xy)
  const i = floor(s.a.z + 0.5)
  const e = ((s.px / size.y) * s.b.x) / ZOOM
  const on = (d: number): number => smoothstep(e, -e, d)
  const way = 1
  const x = q.x * way
  // Hull with a sheer, wheelhouse, two masts and a stay.
  const deck = 0.95 + 0.055 * x * x * 0.5 + (x < 0 ? 0.03 * x * x : 0)
  const hull = max(max(q.y - deck, -0.12 - 0.12 * sin(x * 2.2 + time * 1.3) - q.y), abs(x + 0.1) - 3.1 - 0.42 * q.y)
  const house = max(abs(x - 1) - 0.8, abs(q.y - 1.7) - 0.85)
  const mast = min(max(abs(x + 0.9) - 0.07, abs(q.y - 2.6) - 1.9), max(abs(x - 1.3) - 0.055, abs(q.y - 3) - 1))
  const stay = max(abs(q.y - 4.4 + abs(x + 0.9) * 1.15) - 0.03, max(q.y - 4.45, abs(x + 0.9) - 2.8))
  const body = max(on(min(min(hull, house), mast)), on(stay) * 0.5)
  const pane = max(abs(abs(x - 1) - 0.36) - 0.2, abs(q.y - 1.95) - 0.2)
  const lamp = length(vec2(x + 0.9, q.y - 4.45))
  const warm = 0.9 + 0.1 * sin(time * 1.7 + i * 2.4)
  const lit = lampOn(vec3(((s.uv.x - 0.5) * wide() * s.b.x) / ZOOM, 1.5, s.b.x))
  let c = vec3(mix(vec3(0.02, 0.028, 0.038), vec3(0.055, 0.035, 0.03), step(q.y, 0.2)) + GOLD * lit * 0.1)
  c = mix(c, vec3(vec3(1, 0.7, 0.34) * warm), on(pane))
  const glow = (exp(-lamp / 0.36) * 0.95 + exp(-lamp / 1.35) * 0.3) * warm
  // Its lamp in the water under it.
  const trail = exp(-sq((x + 0.9) / 0.32)) * smoothstep(-0.1, -0.5, q.y) * smoothstep(-5.4, -1.2, q.y) * (0.3 + 0.7 * noise(vec2(q.x * 1.1, q.y * 3.4 + time * 1.4), 33)) * 0.55
  const a = body * s.a.w
  return vec4(vec3(c * a + vec3(1, 0.68, 0.32) * (glow + trail * (1 - body)) * s.a.w), a)
})

// --- The rock and the tower --------------------------------------------------------------------------------------------------------
const tower = shapes({ count: 4, instances: 1, draw: 'strip', cover: 0.58 }, v => {
  const c = corner(v)
  const o = vec2(c.x * 11, c.y * 10.5 + 8.5)
  return { at: placed(vec3(towerAt() + o.x, o.y, ROCK)), a: vec4(o, 0, 0) }
}, s => {
  const q = vec2(s.a.xy)
  const x = q.x
  const y = q.y
  const e = ((s.px / size.y) * ROCK) / ZOOM
  const on = (d: number): number => smoothstep(e, -e, d)
  const a = drive.at(vec2(0, 0))
  const moon = vec3(0.17, 0.215, 0.25)
  let c = vec3(0)
  let cover = 0
  const put = (d: number, k: vec3): void => {
    const o = on(d)
    c = mix(c, k, o)
    cover = max(cover, o)
  }
  /** A round wall: lit from the left by the sky, a rim on the other side. */
  const round = (k: vec3, t: number): vec3 => vec3(k * (vec3(moon) * (1.25 * smoothstep(0.9, -0.75, t) + 0.14) + GOLD * 0.03))

  // The keeper's house, behind.
  const hx = x + 3.9
  const wall = max(abs(hx) - 1.75, abs(y - 4.6) - 1.05)
  put(wall, vec3(vec3(0.82, 0.8, 0.76) * moon * (hx < -0.2 ? 1.05 : 0.8)))
  put(max(abs(hx) * 0.62 + (y - 5.6) * 0.9 - 1.24, 5.58 - y), vec3(0.03, 0.032, 0.04))
  put(max(abs(hx - 0.95) - 0.16, abs(y - 6.7) - 0.5), vec3(0.045, 0.036, 0.036))
  const win = max(abs(abs(hx) - 0.85) - 0.24, abs(y - 4.75) - 0.32)
  put(win, vec3(vec3(1, 0.66, 0.3) * (hx > 0 ? 0.95 : 0.7) * step(0.045, abs(abs(hx) - 0.85))))

  // The tower: white with two red bands, thinner as it goes up.
  const half = 1.55 - 0.062 * (y - 3)
  const t = x / half
  if (y > 2 && y < 13.2) {
    const course = 0.93 + 0.07 * smoothstep(0.02, 0.09, abs(fract(y * 1.65) - 0.5) * 1.2)
    const band = max(on(abs(y - 6.5) - 1.05), on(abs(y - 10.7) - 1.05))
    const stain = 0.86 + 0.22 * noise(vec2(x * 2.6, y * 0.55), 41)
    put(max(abs(x) - half, max(2 - y, y - 13.2)), vec3(round(mix(vec3(0.95, 0.94, 0.9), vec3(0.78, 0.13, 0.1), band), t) * course * stain))
    for (const w of [4.1, 8.6, 11.95]) {
      put(max(abs(x + 0.25) - 0.17, abs(y - w) - 0.34), vec3(vec3(1, 0.7, 0.34) * (w === 8.6 ? 0.9 : 0.62)))
    }
  }
  // The gallery and its rail, the lantern, the dome.
  put(max(abs(x) - 1.42 + abs(y - 13.35) * 0.5, abs(y - 13.35) - 0.2), vec3(round(vec3(0.42, 0.42, 0.45), x / 1.42)))
  const rail = min(max(abs(y - 14.35) - 0.045, abs(x) - 1.36), max(max(abs(fract(x / 0.34 + 0.5) - 0.5) * 0.34 - 0.028, abs(x) - 1.38), max(13.5 - y, y - 14.35)))
  put(rail, vec3(moon * 0.5))
  const room = max(abs(x) - 0.86, max(13.5 - y, y - 16.4))
  const turned = a.x
  // Seen end on, the lamp blinds; from the side it glows.
  const eye = max(dot(a.xyz, normalize(vec3(vec3(0, EYE, 0) - lampAt()))), 0)
  const core = exp(-sq((x - turned * 0.2) / 0.36) - sq((y - LAMP) / 0.62))
  put(room, vec3(vec3(0.16, 0.125, 0.075) + GOLD * core * 1.35 * a.w))
  put(max(room, abs(fract(x / 0.58 + 0.5) - 0.5) * 0.58 - 0.035), vec3(0.03, 0.032, 0.037))
  put(max(abs(x) - 0.98, abs(y - 16.45) - 0.11), vec3(round(vec3(0.6, 0.13, 0.1), x / 0.98)))
  put(max(length(vec2(x, (y - 16.5) * 1.12)) - 0.94, 16.5 - y), vec3(round(vec3(0.62, 0.12, 0.09), x / 0.94)))
  put(min(max(abs(x) - 0.045, abs(y - 17.75) - 0.5), length(vec2(x, y - 17.5)) - 0.15), vec3(0.05, 0.05, 0.055))

  // The rock: broken faces, wet, darker toward the water.
  const crag = noise(vec2(x * 0.72, 2.5), 42) * 1.5 + noise(vec2(x * 1.9, 4.5), 43) * 0.7 + noise(vec2(x * 5.2, 6.5), 44) * 0.24
  const top = 3.55 * smoothstep(10.2, 3.6, abs(x + 0.9)) + (crag - 1.15) * (0.35 + 0.65 * smoothstep(3.2, 6, abs(x + 1.6))) - 0.9 * smoothstep(7, 11, abs(x))
  // Its height is a noise with creases in it; a step to the upper left tells which way each face looks.
  const face = (u: number, v: number): number => abs(noise(vec2(u * 0.8 + v * 0.45, v * 1.05 - u * 0.2), 45) - 0.5) * 1.5 + abs(noise(vec2(u * 2.1 - v * 0.8, v * 2.4), 46) - 0.5) * 0.62 + noise(vec2(u * 6, v * 7), 47) * 0.1
  const f0 = face(x, y)
  const tip = clamp(0.42 + (f0 - face(x - 0.2, y + 0.16)) * 2.6, 0, 1)
  const rough = vec3(vec3(0.5, 0.52, 0.55) * moon * (0.12 + 1.7 * tip * tip) * (0.5 + 0.9 * smoothstep(0.02, 0.3, f0)) * mix(0.4, 1, smoothstep(0, 2.2, y)))
  put(y - top, vec3(rough + moon * 0.6 * smoothstep(0.2, 0.02, top - y) * tip))

  // Seas that burst on it.
  let spray = 0
  for (const i of [0, 1, 2, 3, 4]) {
    const beat = time / (3.7 + i * 0.63) + i * 0.37
    const f = fract(beat)
    const where = -7.6 + 3.7 * i + 1.6 * (hash(floor(beat), i, 48) - 0.5)
    const high = (1.6 + 3.4 * hash(floor(beat), i, 49)) * drive.at(vec2(1, 0)).x
    const o = vec2(x - where - f * 1.4, y - 0.1 - high * 4 * f * (1 - f))
    const wideAt = 0.7 + 2 * f
    const puff = exp(-sq(o.x / wideAt) - sq(o.y / (0.6 + 1.3 * f * high * 0.4))) * smoothstep(0, 0.1, f) * smoothstep(1, 0.35, f)
    spray = spray + puff * smoothstep(0.22, 0.75, noise(vec2(o * 0.95 + vec2(i * 7, beat * 1.2)), 50) * 0.6 + noise(vec2(o * 2.3 + vec2(i * 3, beat * 3)), 51) * 0.4 + puff * 0.32)
  }
  const mist = clamp(spray, 0, 1) * 0.8
  c = mix(c, vec3(0.36, 0.42, 0.46), mist)
  cover = cover + mist * (1 - cover)

  // Light round the lantern.
  const r = length(vec2(x, y - LAMP))
  const halo = (exp(-r / 0.9) * 0.55 + exp(-r / 3.4) * 0.15) * a.w * (0.55 + 1.6 * eye * eye) * smoothstep(10.4, 6, max(abs(x), abs(y - 8.5)))
  const final = vec3(1 - exp(-c * 1.6))
  return vec4(vec3(clamp(vec3(final * cover + GOLD * halo), vec3(0), vec3(1))), clamp(cover, 0, 1))
})

// --- Rain --------------------------------------------------------------------------------------------------------------------------
const rain = shapes({ count: 2, instances: 420, draw: 'lines', cover: 0.02, blend: 'add' }, (v, i) => {
  const b = drive.at(vec2(1, 0))
  const near = hash(i, 1, 61)
  const f = fract(time * (0.85 + 0.75 * near) + hash(i, 2, 61))
  const lap = floor(time * (0.85 + 0.75 * near) + hash(i, 2, 61))
  const lean = 0.2 + 0.16 * b.y
  const x = (hash(i, lap, 62) * 1.35 - 0.05) * wide() - f * lean
  const y = 1.08 - f * 1.2
  const long = 0.022 + 0.04 * near
  const end = v < 0.5 ? vec2(x, y) : vec2(x + lean * long, y + 1.2 * long)
  const light = shaft(look(vec2(x, y)), 300)
  const on = step(hash(i, 3, 61), 0.32 + 0.68 * b.y - 0.24 * b.z)
  const c = vec3((vec3(0.13, 0.16, 0.18) * (0.35 + 0.5 * near) + GOLD * min(light, 1) * 0.3) * (1 - 0.65 * calm(x / wide())) * (v < 0.5 ? 0.25 : 1))
  return { at: vec2((end / vec2(wide(), 1)) * 2 - 1), a: vec4(c, 0), hide: on < 0.5 }
}, s => vec4(vec3(s.a.rgb), 0))

export default shader({ fps: 30, passes: [dice, drive, sea, skin, fleet, show, farSea, ships, tower, nearSea, rain] })
