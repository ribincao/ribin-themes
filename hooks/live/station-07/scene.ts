// Station 07. An oil painting that is still wet: an old courtyard, and a spaceport in the haze behind it.
//
// The still picture is only the subject. "tensor" finds which way its edges run, and strokes are laid along them, large ones
// first, each with its color from the picture and a thickness of its own; they never quite stop, so the paint lives. A lamp
// on the pointer rakes across the thickness. Press and drag for a palette knife: it drags the paint, lays the pencil drawing
// bare, and the painter comes back to it. Claude at work (`busy`) lights the station and fills its sky with ships, each
// finished turn (`turns`) brings one in to dock, and while Claude waits on you (`asks`) the red lamps on the towers breathe.
import {
  PI, abs, atan, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, frame, fresh, int, length, max, min, mix, normalize,
  picture, pointer, pointerCount, pointers, pow, range, scene, shader, shapes, sin, size, smoothstep, step, table, time, unsigned, values, vec2, vec3, vec4,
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
const luma = (c: vec3): number => dot(c, vec3(0.3, 0.59, 0.11))
const spin = (v: vec2, a: number): vec2 => vec2(v.x * cos(a) - v.y * sin(a), v.x * sin(a) + v.y * cos(a))
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)

// The subject is 1600 x 1000, y down, laid over the window as the still is.
const zoom = (): number => max(size.x / 1600, size.y / 1000)
const toPoint = (d: vec2): vec2 => vec2((d.x - 800) * zoom() + size.x / 2, (500 - d.y) * zoom() + size.y / 2)
const toDesign = (at: vec2): vec2 => vec2((at.x - size.x / 2) / zoom() + 800, 500 - (at.y - size.y / 2) / zoom())

// What Claude does, eased (x: busy, y: asks), and for each ship that came in, how long ago.
const mood: Buffer = buffer({ size: [2, 1], float: 16, filter: 'nearest' }, () => {
  const was = mood.at(vec2(0, 0))
  return first ? vec4(live.busy, live.asks, 0, 1) : vec4(mix(was.xy, vec2(live.busy, live.asks), 1 - exp(-dt * vec2(0.8, 1.6))), 0, 1)
})
const berths: Buffer = buffer({ size: [15, 1], float: 16, filter: 'nearest' }, p => {
  const isIn = live.turns > p.cell.x + 0.5
  return vec4(first && isIn ? 60 : isIn ? min(berths.at(p.cell).x + dt, 60) : 0, 0, 0, 1)
})

// --- The subject: its color, softened, and which way its edges run ---------------------------------------------------------
const base = buffer({ scale: 1, filter: 'mipmap', once: true }, p => vec4(scene.sample(p.uv).rgb, 1))
const tensor = buffer({ size: [640, 400], float: 16, filter: 'mipmap', once: true }, p => {
  const e = 1 / vec2(640, 400)
  const at = (x: number, y: number): number => luma(vec3(base.sample(vec2(p.uv + vec2(x, y) * e), 1.4).rgb))
  const g = vec2((at(1, 0) - at(-1, 0)) * 4, (at(0, 1) - at(0, -1)) * 4)
  return vec4(g.x * g.x - g.y * g.y, 2 * g.x * g.y, dot(g, g), 1)
})

// --- The knife -----------------------------------------------------------------------------------------------------------------
const BLADE = 32
/** How the blade of pointer `i` pushes here: x, y in points, how near its middle, and where along its edge. */
const blade = (i: number, at: vec2): vec4 => {
  const k = pointer(i)
  const go = vec2(k.at - k.was)
  const run = length(go)
  const ap = vec2(at - k.was)
  const near = length(vec2(ap - go * clamp(dot(ap, go) / max(run * run, 0.01), 0, 1)))
  const on = smoothstep(BLADE, BLADE * 0.72, near)
  const way = vec2(go / max(run, 0.01))
  return vec4(way * min(run, 90) * on, on * max(smoothstep(0, 2.5, run), 0.5 * step(k.age, 0.1)), at.x * -way.y + at.y * way.x)
}
const isPressed = (i: number): boolean => i < pointerCount && pointer(i).down > 0.5 && pointer(i).gone === 0
/** A quad round the blade's way since the last frame. */
const swept = (v: number, i: number) => {
  const k = pointer(i)
  const go = vec2(k.at - k.was)
  const run = length(go)
  const way = run > 0.01 ? vec2(go / run) : vec2(1, 0)
  const c = corner(v)
  const spot = vec2((k.at + k.was) / 2 + way * c.x * (run / 2 + BLADE) + vec2(-way.y, way.x) * c.y * BLADE)
  return { at: vec2((spot / size) * 2 - 1), a: vec4(i, 0, 0, 0), hide: !isPressed(i) }
}
// Where paint has been taken off (x), and how long ago (y). A new canvas is bare all over.
const bare: Buffer = buffer({ size: [320, 200], float: 16 }, p => {
  if (first || fresh) {
    return vec4(1, 6, 0, 1)
  }
  let k = 0
  for (const i of range(4)) {
    if (isPressed(i)) {
      k = max(k, blade(i, p.point).z)
    }
  }
  const was = bare.at(p.cell)
  return k > 0.05 ? vec4(max(was.x, k), 0, 0, 1) : vec4(was.x * exp(-dt * 0.4 * step(2.4, was.y)), min(was.y + dt, 9), 0, 1)
})
/** Under the paint: a warm ground, and the drawing in pencil. */
const under = (uv: vec2, at: vec2): vec3 => {
  const tooth = noise(vec2(at / 1.6), 7)
  const line = smoothstep(0.012, 0.12, tensor.sample(uv, 0).z) * (0.35 + 0.65 * tooth)
  return mix(vec3(vec3(0.8, 0.56, 0.38) * (0.92 + 0.14 * tooth)), vec3(0.2, 0.15, 0.14), line * 0.85)
}

// --- The paint: its color, and how thick it lies ----------------------------------------------------------------------------
const wet: Buffer = buffer({ scale: 1 }, p => (first || fresh ? vec4(0.8, 0.6, 0.44, 1) : wet.at(p.cell)))
const thick: Buffer = buffer({ scale: 1 }, p => (first || fresh ? vec4(0.2, 0, 0, 1) : thick.at(p.cell)))
// The paint as it was before the knife, for it to drag from.
const before = buffer({ scale: 0.35 }, p => wet.sample(p.uv))
// Each pass of the knife drags the paint along and takes a little off, in streaks.
const scrape = shapes({ count: 4, instances: 4, draw: 'strip', cover: 0.12, into: wet }, swept, s => {
  const k = blade(s.a.x, s.point)
  const streak = noise(vec2(k.w / 3.4, 5), 9)
  const c = vec3(before.sample(vec2(s.uv - (k.xy * (0.6 + 0.4 * streak)) / size)).rgb)
  const on = step(0.02, k.z)
  return vec4(vec3(mix(c, under(s.uv, s.point), smoothstep(0.36, 0.7, streak) * k.z * 0.4) * on), on)
})
// Flat under the blade, piled up along its two sides.
const flatten = shapes({ count: 4, instances: 4, draw: 'strip', cover: 0.12, into: thick }, swept, s => {
  const k = blade(s.a.x, s.point)
  const isRim = k.z < 0.7
  const on = step(0.02, k.z) * (isRim ? 0.4 : 0.6)
  return vec4((isRim ? 1 : 0.08 + 0.14 * noise(vec2(k.w / 1.8, 5), 11)) * on, 0, 0, on)
})
// How far the painting still is from its subject.
const miss = buffer({ size: [240, 150] }, p => {
  const d = vec3(abs(wet.sample(p.uv).rgb - base.sample(p.uv, 1).rgb))
  return vec4(clamp((d.r + d.g + d.b) * 1.6, 0, 1), 0, 0, 1)
})

// --- Strokes --------------------------------------------------------------------------------------------------------------------
const STROKES = 500
const stroke = (v: number, i: number) => {
  const n = frame % 65536
  const h = hash(i, n, 23)
  const h2 = hash(i, n, 24)
  const h3 = hash(i, n, 26)
  // Of three places, the one that needs it most.
  let at = vec2(hash(i, n, 21), hash(i, n, 22))
  let most = miss.sample(at).x
  for (const k of [1, 2]) {
    const other = vec2(hash(i, n, 30 + k), hash(i, n, 40 + k))
    const m = miss.sample(other).x
    if (m > most) {
      most = m
      at = other
    }
  }
  const lost = bare.sample(at)
  const t = tensor.sample(at, 1.6)
  const wide = tensor.sample(at, 3)
  const detail = smoothstep(0.0009, 0.028, max(tensor.sample(at, 1.6).z, wide.z * 0.7))
  // Large ones first, then to the size the place asks for. After that, a stroke now and then, and all hands to a bare patch.
  const early = smoothstep(3.4, 0, time)
  const need = smoothstep(0.08, 0.3, lost.x) * smoothstep(1.6, 4, lost.y)
  const isBlocked = lost.y < 1.6 && lost.x > 0.05
  const fine = mix(34, 5, pow(detail, 0.6))
  const long = (mix(fine, 76, early * early) * (0.65 + 0.7 * h2) + 2) * zoom()
  const broad = long * mix(0.3, 0.27, detail)
  // No spot is painted over more than about three times a second: more would flicker, and the app stops a scene that does.
  const pace = min((0.0002 * size.x * size.y) / (4 * long * broad), 1)
  const rate = max(0.02 + 0.02 * live.busy, pace * smoothstep(0.04, 0.2, most) * (time > 9 || lost.y < 4 ? need : 1))
  // Along the edge where there is one; where there is none, a loose hand that leans one way.
  const sure = smoothstep(0.0004, 0.006, wide.z)
  const edge = 0.5 * atan(t.y, t.x) + PI / 2
  const loose = 0.3 + 1 * (noise(vec2(at * vec2(7, 5)), 25) - 0.5)
  const turn = mix(loose, edge, sure) + (h - 0.5) * 0.36
  const c = corner(v)
  const mid = vec2(at * size)
  const spot = vec2(mid + spin(vec2(c * vec2(long, broad)), turn))
  const tone = vec3(base.sample(at, mix(0.6, 5, early)).rgb)
  // The painter mixes each one afresh.
  const own = vec3(tone * (1 + (h2 - 0.5) * 0.13) + vec3(0.02, 0.003, -0.02) * (h - 0.5) * 2)
  return { at: vec2((spot / size) * 2 - 1), a: vec4(own, h), b: vec4(c, broad, early), hide: h3 * 0.999 > rate || isBlocked }
}
/** How a stroke covers: ragged where the brush runs dry, combed by its hairs. x: cover, y: thickness. */
const brush = (b: vec4, h: number, own: vec3, uv: vec2): vec2 => {
  const hair = noise(vec2(b.y * (4 + b.z * 0.36) + h * 40, b.x * 1.3 + h * 90), 27)
  const ends = 1 - abs(b.x) - 0.16 * hair * smoothstep(-0.2, 1, b.x)
  const side = 1 - abs(b.y)
  // It keeps inside the lines, mostly.
  const d = vec3(abs(base.sample(uv, 0.5).rgb - own))
  const inside = smoothstep(0.62, 0.3, (d.r + d.g + d.b) * (1 - b.w) * (0.8 + 0.5 * h))
  const cover = smoothstep(0, 0.12, ends) * smoothstep(0, 0.2, side) * smoothstep(0.12, 0.3, hair + (1 - b.x) * 0.45) * inside
  const lip = exp(-sq((side - 0.16) / 0.12)) * 0.3 + exp(-sq((ends - 0.1) / 0.1)) * 0.35 * step(0, b.x)
  return vec2(cover, clamp(0.22 + 0.62 * hair + lip, 0, 1) * smoothstep(0.5, 8, b.z) + 0.12)
}
const paintColor = shapes({ count: 4, instances: STROKES, draw: 'strip', cover: 0.5, into: wet }, stroke, s => {
  const k = brush(s.b, s.a.w, vec3(s.a.rgb), s.uv)
  return vec4(vec3(clamp(vec3(s.a.rgb), vec3(0), vec3(1)) * k.x), k.x)
})
const paintBody = shapes({ count: 4, instances: STROKES, draw: 'strip', cover: 0.5, into: thick }, stroke, s => {
  const k = brush(s.b, s.a.w, vec3(s.a.rgb), s.uv)
  return vec4(k.y * k.x, 0, 0, k.x)
})

// --- What shows ----------------------------------------------------------------------------------------------------------------
/** Which way the paint leans here. */
const slope = (uv: vec2): vec2 => {
  const e = vec2(1 / size)
  const h = (x: number, y: number): number => thick.sample(vec2(uv + vec2(x, y) * e)).x
  const here = h(-0.55, -0.55)
  return vec2(h(0.85, -0.3) - here, h(-0.3, 0.85) - here)
}
/** 1 in the column where the words are. */
const words = (uv: vec2): number => smoothstep(composer.x - 0.07, composer.x + 0.02, uv.x) * smoothstep(composer.z + 0.07, composer.z - 0.02, uv.x)
const SKY = vec3(0.9, 0.78, 0.68)
/** Evening comes over the station while Claude works. */
const evening = (y: number): vec3 => mix(vec3(1), vec3(0.83, 0.67, 0.61), mood.at(vec2(0, 0)).x * smoothstep(620, 330, y))

const show = picture(p => {
  const d = toDesign(p.point)
  const calm = words(p.uv)
  let c = vec3(wet.sample(p.uv).rgb)
  // Deeper darks and warmer lights than the flat shapes under it.
  c = mix(c, vec3(c * c * (3 - 2 * c)), 0.42)
  c = vec3(c * evening(d.y))
  const lean = vec2(slope(p.uv) * (1 - 0.5 * calm))
  const n = normalize(vec3(lean * -1.25, 1))
  const sun = vec3(-0.62, 0.5, 0.605)
  let light = vec3(0.45 + (0.55 * dot(n, sun)) / 0.605)
  // The lamp: low and warm, so each ridge of paint catches it.
  for (const k of pointers) {
    const to = vec3(k.at - p.point, 60)
    const far = length(to)
    const on = smoothstep(0, 0.4, k.age) * smoothstep(0.8, 0, k.gone) * exp(-sq(far / 250))
    const rake = max(dot(n, vec3(to / far)), 0)
    light = vec3(light + vec3(1, 0.72, 0.4) * on * rake * 0.66)
  }
  c = vec3(c * light)
  c = mix(c, vec3(0.93, 0.86, 0.76), calm * 0.26)
  return vec4(clamp(c, vec3(0), vec3(1)), 1)
})

// --- Ships ------------------------------------------------------------------------------------------------------------------------
const CRUISE = 4
const BERTHS = table([[934, 262], [958, 296], [1012, 320], [1076, 334], [1146, 340], [1218, 338]])
const ship = (v: number, i: number) => {
  const c = corner(v)
  const m = mood.at(vec2(0, 0))
  let at = vec2(0)
  let long = 0
  let see = 0
  let haze = 0
  let run = 1
  let flip = 1
  if (i < CRUISE) {
    // Out from behind the tower and across the sky, or the other way.
    const lap = time / (52 + 9 * i) + 0.42 + i * 0.37
    const f = fract(lap)
    flip = i % 2 === 0 ? 1 : -1
    const g = flip > 0 ? f : 1 - f
    at = vec2(520 + 1240 * g, 150 - 34 * i + (i === 0 ? -70 : 26) * g + 5 * sin(time * 0.5 + i * 2))
    long = 74 - 13 * i
    see = i === 0 ? 1 : m.x
    haze = 0.12 + 0.13 * i
  } else {
    // One for each finished turn: in from far off, slower and slower, to its berth.
    const n = i - CRUISE
    const age = berths.at(vec2(n, 0)).x
    const f = 1 - pow(1 - clamp(age / 8, 0, 1), 3)
    const home = BERTHS.at(n % 6)
    at = vec2(mix(vec2(700, 40), home, vec2(f, f * f)))
    long = mix(14, 40, f)
    see = smoothstep(0, 1.5, age) * step(live.turns, n + 6.5)
    haze = mix(0.6, 0.2, f)
    run = 1 - f
  }
  const spot = toPoint(vec2(at + vec2(c.x * flip, -c.y * 0.5) * long * 1.15))
  return { at: vec2((spot / size) * 2 - 1), a: vec4(c.x * 1.15, c.y * 0.575, long, run), b: vec4(see, haze, i, 0), hide: see < 0.01 }
}
const ships = shapes({ count: 4, instances: CRUISE + 15, draw: 'strip', cover: 0.08 }, ship, s => {
  const d = toDesign(s.point)
  const lean = slope(s.uv)
  // The paint it is made of pulls its outline about.
  const q = vec2(s.a.xy + (vec2(noise(vec2(s.point / 5), 41), noise(vec2(s.point / 5), 42)) - 0.5) * 0.05)
  const soft = 1.6 / s.a.z
  const inside = (e: number): number => smoothstep(soft, -soft, e)
  // Hull, bridge, tail fin, the pod under it.
  const hull = abs(q.y + 0.02) - (q.y > -0.02 ? 0.2 : 0.17) * pow(max(1 - pow(abs(q.x), q.x > 0 ? 2.2 : 3.4), 0), 0.8)
  const bridge = max(abs(q.x - 0.16) - 0.34 + (q.y - 0.14) * 1.4, abs(q.y - 0.2) - 0.09)
  const fin = max(max(q.x + 0.42 + (q.y - 0.1) * 0.9, -q.x - 0.9 - (q.y - 0.1) * 0.35), abs(q.y - 0.2) - 0.2)
  const pod = max(abs(q.x + 0.34) - 0.34, abs(q.y + 0.2) - 0.075)
  const body = inside(min(min(hull, bridge), min(fin, pod)))
  let c = mix(vec3(0.42, 0.35, 0.32), vec3(0.95, 0.88, 0.78), smoothstep(-0.24, 0.12, q.y + 0.05 * q.x))
  c = mix(c, vec3(0.76, 0.33, 0.17), max(inside(abs(q.y + 0.03) - 0.022) * step(q.x, 0.62), inside(abs(q.x + 0.64) - 0.06)) * 0.8)
  c = mix(c, vec3(0.2, 0.19, 0.22), inside(max(abs(q.x - 0.3) - 0.13 + (q.y - 0.2) * 0.9, abs(q.y - 0.2) - 0.04)))
  c = mix(c, SKY, s.b.y)
  c = vec3(c * evening(d.y) * (1 + dot(lean, vec2(0.9, -0.7)) * 0.7))
  // Its drive glows, more in the evening.
  const m = mood.at(vec2(0, 0)).x
  const fire = exp(-sq((q.x + 1) / 0.13) - sq((q.y + 0.03) / 0.08)) * s.a.w * (0.5 + 0.5 * m)
  // The tower stands in front.
  const tower = d.y < 80 ? 645 : d.y < 160 ? 668 : d.y < 235 ? 652 : 708
  const see = s.b.x * smoothstep(tower, tower + 4, d.x)
  const a = max(body, fire) * see
  return vec4(vec3(mix(vec3(1, 0.72, 0.42), c, body) * a), a)
})

// --- Lamps ------------------------------------------------------------------------------------------------------------------------
// x, y, how large, and 1 for the red ones on the masts.
const LAMPS = table([
  [332, 74, 5, 0], [424, 216, 5, 0], [424, 236, 5, 0], [560, 104, 5, 0], [591, 104, 5, 0], [622, 106, 5, 0], [652, 116, 5, 0],
  [606, 138, 4, 0], [642, 138, 4, 0], [614, 372, 5, 0], [642, 396, 5, 0], [690, 282, 5, 0], [676, 352, 5, 0], [726, 410, 4, 0],
  [764, 416, 4, 0], [812, 421, 4, 0], [862, 426, 4, 0], [910, 431, 4, 0], [960, 434, 4, 0], [1010, 437, 4, 0], [942, 274, 4, 0],
  [974, 302, 4, 0], [1022, 322, 4, 0], [1084, 331, 4, 0], [1156, 335, 4, 0], [1058, 228, 5, 0], [1108, 220, 5, 0], [1170, 212, 5, 0],
  [1244, 212, 5, 0], [1330, 220, 5, 0], [1416, 232, 5, 0], [1478, 252, 4, 0], [1188, 290, 5, 0], [1244, 296, 5, 0], [1306, 326, 5, 0],
  [1206, 358, 5, 0], [1232, 394, 5, 0], [640, 8, 8, 1], [568, 56, 6, 1], [1250, 110, 8, 1], [1116, 188, 6, 1], [1298, 160, 6, 1], [1467, 172, 6, 1],
])
const lamps = shapes({ count: 4, instances: 43, draw: 'strip', cover: 0.12, blend: 'add' }, (v, i) => {
  const l = LAMPS.at(i)
  const m = mood.at(vec2(0, 0))
  const h = hash(i, 3, 51)
  // Windows come on one by one; the masts breathe while Claude waits on you.
  const on = l.w > 0.5 ? m.y * (0.55 + 0.45 * sin(time * 1.9)) + 0.12 * m.x : smoothstep(h * 0.75, h * 0.75 + 0.2, m.x) * (0.85 + 0.15 * sin(time * (0.4 + h) + h * 30))
  const c = corner(v)
  const spot = vec2(toPoint(vec2(l.xy)) + c * l.z * 4.5 * zoom())
  return { at: vec2((spot / size) * 2 - 1), a: vec4(c, on, l.w), hide: on < 0.01 }
}, s => {
  const r = length(s.a.xy)
  const core = smoothstep(0.24, 0.12, max(abs(s.a.x), abs(s.a.y) * 0.75))
  const glow = sq(max(1 - r, 0)) * 0.5
  return vec4(vec3(mix(vec3(1, 0.62, 0.26), vec3(1, 0.2, 0.1), s.a.w) * (core * 0.8 + glow) * s.a.z), 0)
})

export default shader({ fps: 30, passes: [dice, mood, berths, base, tensor, bare, wet, before, scrape, thick, flatten, miss, paintColor, paintBody, show, ships, lamps] })
