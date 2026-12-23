// Paper Lantern. A shadow box of cut paper: ridges, a red pagoda, pines and scrolled clouds, one sheet behind another, and a
// lamp at the back of them all.
//
// Each sheet is cut once and kept as a distance to its nearest edge, so one read tells whether paper is there and how softly
// its shadow falls. The lamp shines through: on every sheet lie the shadows of the sheets behind it, thrown from where the lamp
// is, so they slide apart as it goes. The pointer is that lamp. Press and a breath of air sends paper petals up. Claude at work
// (`busy`) turns the lamp up and lets the wind in, each finished turn (`turns`) lights one more of fifteen windows, and while
// Claude waits on you (`asks`) the moon breathes.
import {
  PI, abs, atan, buffer, clamp, composer, cos, dt, dx, dy, exp, first, floor, fract, fresh, int, length, max, min, mix, mod,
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
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)

// Laid out in window heights, y up; the hall keeps its place from the left side, the pagoda from the right. A window as narrow
// as a phone has room for the pagoda alone.
const wide = (): number => size.x / size.y
const isNarrow = (): boolean => size.x < size.y
const PAGODA = 0.27
const HALL = 0.265
const pagodaAt = (): number => (isNarrow() ? wide() / 2 : wide() - PAGODA)

// --- What drives it ----------------------------------------------------------------------------------------------------------------
// Texel 0: the lamp's place, busy and asks, eased. Texel 1: how far the wind has blown, and the windows lit.
const drive: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, p => {
  const a = drive.at(vec2(0, 0))
  const b = drive.at(vec2(1, 0))
  let to = vec2(wide() * (0.5 + 0.27 * sin(time * 0.11 + 0.9)), 0.56 + 0.12 * sin(time * 0.16))
  for (const k of pointers) {
    if (k.gone === 0) {
      to = vec2(k.at / size.y)
    }
  }
  if (p.cell.x < 0.5) {
    if (first || fresh) {
      return vec4(to, live.busy, live.asks)
    }
    // It is carried, not thrown: light that leaps about is a flicker.
    const go = vec2((to - a.xy) * (1 - exp(-dt * 3.5)))
    const far = length(go)
    const most = 0.8 * dt
    return vec4(a.xy + go * (far > most ? most / far : 1), mix(a.zw, vec2(live.busy, live.asks), 1 - exp(-dt * 1.5)))
  }
  return first ? vec4(0, live.turns, 0, 0) : vec4(b.x + dt * (0.0035 + 0.017 * a.z), mix(b.y, live.turns, 1 - exp(-dt * 2)), 0, 0)
})

// --- Cutting the paper -------------------------------------------------------------------------------------------------------------
const box = (q: vec2, w: number, h: number): number => max(abs(q.x) - w, abs(q.y) - h)
/** A round of cloud or wave with two arcs cut in it. */
const scroll = (q: vec2, r: number): number => {
  const l = length(q)
  const open = q.y + q.x * 0.35 + r * 0.25
  const arc = max(min(abs(l - r * 0.72), abs(l - r * 0.43)) - 0.0021 - r * 0.012, -open)
  return max(l - r, -arc)
}
/** Lays a scroll over what is cut already, a thin line of nothing round it. */
const over = (d: number, q: vec2, r: number): number => min(max(d, r + 0.0024 - length(q)), scroll(q, r))
const hump = (x: number): number => exp(-x * x)
/** One storey of a tower: a body, and over it a roof whose corners turn up. */
const storey = (q: vec2, w: number, h: number): number => {
  const x = abs(q.x)
  const body = box(vec2(x, q.y - h * 0.3), w * 0.6, h * 0.32)
  const y = q.y - h * 0.56 - h * 0.24 * pow(x / (w * 1.2), 3)
  const t = clamp(y / (h * 0.46), 0, 1)
  const roof = max((x - mix(w * 1.24, w * 0.5, pow(t, 0.42))) * 0.8, max(-y, y - h * 0.46))
  // A slit under the eaves, where light gets out.
  const slit = box(vec2(x, q.y - h * 0.53), w * 0.52, h * 0.022)
  return max(min(body, roof), -slit)
}
const pine = (q: vec2, lean: number): number => {
  const bend = lean * (q.y * 0.4 + 0.09 * sin(q.y * 17))
  let d = max(abs(q.x - bend) - 0.0095 * (1.25 - q.y * 1.6), max(q.y - 0.4, -q.y - 0.2))
  // Flat pads of needles, one above another, scalloped on top.
  for (const k of [[0.075, 0.17, 0.078], [-0.055, 0.235, 0.066], [0.075, 0.3, 0.07], [0.0, 0.365, 0.075], [0.09, 0.41, 0.048]] as const) {
    const o = vec2(q - vec2(k[0] * 0.8 * (lean > 0 ? 1 : -1) + lean * k[1] * 0.4, k[1]))
    const top = k[2] * 0.36 * sqrt(max(1 - sq(o.x / k[2]), 0)) * (0.86 + 0.14 * abs(sin((o.x / k[2]) * 8)))
    const pad = max(o.y - top, -o.y - 0.006 - 0.004 * cos((o.x / k[2]) * 12))
    const needles = max(abs(fract((atan(o.x, o.y + k[2] * 0.55) * 11) / PI) - 0.5) * k[2] * 0.2 - 0.0013, abs(length(vec2(o.x, o.y + k[2] * 0.55)) - k[2] * 0.72) - k[2] * 0.09)
    d = min(d, max(max(pad, abs(o.x) - k[2]), -needles))
  }
  return d
}

// The sheets that stand still, from the back: far ridge, near ridge, the hill with its towers, the pines.
const sheets = buffer({ scale: 1, float: 16, once: true }, p => {
  const q = vec2(p.point / size.y)
  const w = wide()
  const s = pagodaAt()
  const x = q.x
  const far = 0.4 + 0.13 * hump((x - w * 0.36) / 0.13) + 0.17 * hump((x - w * 0.7) / 0.17) + 0.12 * hump(x / 0.16) + 0.1 * hump((x - w) / 0.12) + 0.016 * sin(x * 31) + 0.009 * sin(x * 67 + 1)
  const near = 0.24 + 0.17 * hump((x - 0.42) / 0.1) + 0.15 * hump((x - w + 0.5) / 0.11) + 0.12 * hump((x - 0.05) / 0.1) + 0.016 * sin(x * 24 + 2) + 0.007 * sin(x * 71)
  // The hill is level where a tower stands on it.
  const underHall = isNarrow() ? 0 : hump(max(abs(x - HALL + 0.01) - 0.075, 0) / 0.115)
  const underPagoda = hump(max(abs(x - s - 0.005) - 0.066, 0) / 0.13)
  const hill = 0.05 + 0.279 * underHall + 0.227 * underPagoda + (0.006 * sin(x * 58) + 0.012 * sin(x * 19 + 1)) * (1 - max(underHall, underPagoda))
  let towers = 9
  for (const k of [0, 1, 2, 3, 4]) {
    towers = min(towers, storey(vec2(x - s, q.y - 0.275 - k * 0.066), 0.088 - 0.0095 * k, 0.07))
  }
  const tip = vec2(x - s, q.y - 0.61)
  towers = min(towers, max(abs(tip.x) - 0.0022 - 0.0065 * hump((fract(tip.y / 0.018) - 0.5) * 4) * step(tip.y, 0.066), max(tip.y - 0.096, -tip.y - 0.01)))
  if (!isNarrow()) {
    for (const k of [0, 1]) {
      towers = min(towers, storey(vec2(x - HALL, q.y - 0.325 - k * 0.088), 0.12 - 0.036 * k, 0.094))
    }
    towers = min(towers, max(abs(x - HALL) - 0.004, abs(q.y - 0.512) - 0.014))
  }
  // Both stand behind the brow of the hill.
  towers = min(towers, box(vec2(x - s, q.y - 0.27), 0.052, 0.012))
  if (!isNarrow()) {
    towers = min(towers, box(vec2(x - HALL, q.y - 0.32), 0.071, 0.012))
  }
  let trees = (q.y - hill) * 0.72
  // Terraces cut in the hill.
  const under = hill - q.y
  trees = max(trees, -max(abs(fract(under / 0.036) - 0.5) * 0.036 - 0.0013, max(0.03 - under, step(0.45, noise(vec2(x * 13, floor(under / 0.036)), 5)) * 9 - 4)))
  trees = min(trees, pine(vec2(vec2(x - w + 0.048, q.y - 0.19) * 1.12), -0.42) / 1.12)
  if (!isNarrow()) {
    trees = min(trees, pine(vec2(vec2(x - 0.062, q.y - 0.24) * 1.12), 0.38) / 1.12)
    // A bridge from the hill toward the middle.
    const b = vec2(x - w + 0.545, q.y - 0.045)
    const deck = 0.105 - 2.6 * b.x * b.x
    const arch = max(abs(b.y - deck) - 0.008, abs(b.x) - 0.15)
    const rail = max(max(abs(fract(b.x / 0.021) - 0.5) * 0.021 - 0.0016, abs(b.y - deck - 0.018) - 0.011), abs(b.x) - 0.14)
    const top = max(abs(b.y - deck - 0.029) - 0.0021, abs(b.x) - 0.145)
    const pier = max(max(b.y - deck, -b.y - 0.02), max(0.078 - length(vec2(b.x, b.y + 0.002)), abs(b.x) - 0.15))
    trees = min(trees, min(min(arch, pier), min(rail, top)))
  }
  return vec4((q.y - far) * 0.7, (q.y - near) * 0.75, towers, trees)
})
// The frame in front: clouds in the upper corners, waves along the foot.
const frame = buffer({ scale: 1, float: 16, once: true }, p => {
  const q = vec2(p.point / size.y)
  const x = min(q.x, wide() - q.x)
  let d = 9
  for (const k of [[0.0, 1.0, 0.13], [0.125, 1.02, 0.085], [0.215, 1.03, 0.062], [0.29, 1.03, 0.045], [-0.01, 0.865, 0.066], [-0.012, 0.79, 0.044]] as const) {
    d = over(d, vec2(x - k[0], k[1] - q.y), k[2])
  }
  for (const row of [0, 1]) {
    const gap = 0.112
    const at = q.x + row * gap * 0.5
    const o = vec2((fract(at / gap) - 0.5) * gap, q.y + 0.035 * (1 + row) - 0.004)
    d = over(d, o, 0.072)
  }
    // Beside it, the grain every sheet shares: fibres both ways, and pulp.
  const pulp = noise(vec2(q * 42), 13)
  const fibre = noise(vec2(q * vec2(300, 90)), 11) * 0.5 + noise(vec2(q * vec2(80, 340)), 12) * 0.5
  return vec4(d, 0.9 + 0.13 * fibre + 0.09 * pulp, pulp, 1)
})
// Clouds that drift, on two sheets of their own, 2 window heights long and joined at the ends.
const CLOUD = 2
const clouds = buffer({ size: [1024, 512], float: 16, once: true, wrap: 'repeat' }, p => {
  const q = vec2(p.uv * vec2(CLOUD, 1))
  const puff = (x: number, y: number, s: number): number => {
    const o = vec2(mod(q.x - x + CLOUD / 2, CLOUD) - CLOUD / 2, q.y - y)
    let d = max(length(vec2(max(abs(o.x) - 0.13 * s, 0), o.y)) - 0.011 * s, -9)
    d = min(d, length(vec2(max(abs(o.x - 0.07 * s) - 0.12 * s, 0), o.y + 0.024 * s)) - 0.008 * s)
    for (const k of [[-0.062, 0.018, 0.034], [0.0, 0.032, 0.048], [0.066, 0.017, 0.032]] as const) {
      d = over(d, vec2(o - vec2(k[0], k[1]) * s), k[2] * s)
    }
    return d
  }
  return vec4(min(min(puff(0.2, 0.62, 1.1), puff(1.0, 0.72, 0.9)), puff(1.55, 0.5, 1.2)), min(min(puff(0.5, 0.36, 1.25), puff(1.2, 0.27, 1.1)), puff(1.85, 0.44, 0.9)), 0, 1)
})

// --- The light ---------------------------------------------------------------------------------------------------------------------
// How far each sheet hangs from the lamp: sky, far ridge, clouds, near ridge, clouds, towers, pines, frame.
const DEPTH = table([1, 1.09, 1.16, 1.25, 1.33, 1.44, 1.57, 1.74])
const lamp = (): vec4 => drive.at(vec2(0, 0))
/** The sheets stand apart, so the clouds and the towers slide a little over the ridges as you lean the other way. */
const lean = (i: number): vec2 => {
  const l = lamp()
  return vec2(vec2(l.x - wide() / 2, (l.y - 0.5) * 0.6) * (i === 2 ? 0.006 : i === 4 ? 0.012 : i === 5 || i === 6 ? 0.018 : 0))
}
const uvOf = (q: vec2): vec2 => vec2(q / vec2(wide(), 1))
const cloudUv = (q: vec2, i: number): vec2 => vec2((q.x + drive.at(vec2(1, 0)).x * (i === 2 ? 1 : -1.6)) / CLOUD, q.y)
/** Where the light that reaches q on sheet i went through sheet j, behind it. */
const via = (q: vec2, i: number, j: number): vec2 => {
  const l = lamp()
  return vec2(l.xy + (q - l.xy) * (DEPTH.at(j) / DEPTH.at(i)) + lean(j))
}
const shadow = (d: number, soft: number): number => smoothstep(-soft, soft, d)

// The shadows are soft, so they are worked out small, from small copies.
const small = buffer({ scale: 0.3, float: 16, once: true }, p => sheets.sample(p.uv))
const shades = buffer({ scale: 0.18 }, p => {
  const q = vec2(p.point / size.y)
  return vec4(
    shadow(small.sample(uvOf(via(q, 2, 1))).x, 0.007),
    shadow(small.sample(uvOf(via(q, 3, 1))).x, 0.014) * 0.5 + 0.5 * shadow(clouds.sample(cloudUv(via(q, 3, 2), 2)).x, 0.007),
    shadow(small.sample(uvOf(via(q, 4, 3))).y, 0.007),
    shadow(small.sample(uvOf(via(q, 5, 3))).y, 0.014) * 0.5 + 0.5 * shadow(clouds.sample(cloudUv(via(q, 5, 4), 4)).y, 0.009),
  )
})
const shades2 = buffer({ scale: 0.18 }, p => {
  const q = vec2(p.point / size.y)
  return vec4(shadow(small.sample(uvOf(via(q, 6, 5))).z, 0.009), shadow(small.sample(uvOf(via(q, 7, 6))).w, 0.011), 0, 1)
})

// Where the clouds have got to. A distance keeps a clean edge at less than half the size.
const sails = buffer({ scale: 0.42, float: 16 }, p => {
  const q = vec2(p.point / size.y)
  return vec4(clouds.sample(cloudUv(vec2(q + lean(2)), 2)).x, clouds.sample(cloudUv(vec2(q + lean(4)), 4)).y, 0, 1)
})

const show = picture(p => {
  const q = vec2(p.point / size.y)
  const l = lamp()
  const e = (p.px / size.y) * 0.75
  const far = length(vec2(q - l.xy))
  const front = frame.sample(p.uv)
  const grain = front.y
  const pulp = front.z
  const glow = (1.12 + 0.42 * l.z) / (1 + sq(far / 0.4) * 1.55)
  const warm = vec3(1, 0.77, 0.47)
  const cool = vec3(0.2, 0.225, 0.32)
  /** A sheet of paper, `lit` the share of the lamp that gets to it, `dim` what the sheets before it keep from it. */
  const lay = (under: vec3, d: number, color: vec3, lit: number, dim: number): vec3 => {
    const on = smoothstep(e, -e, d)
    const n = normalize(vec2(dx(d), dy(d)))
    const to = vec2((l.xy - q) / max(far, 0.001))
    // The cut edge has a thickness, and it faces the lamp or it does not.
    const edge = smoothstep(0.0026, 0.0006, abs(d + 0.0012)) * max(n.x * to.x + n.y * to.y, 0)
    const c = vec3(color * grain * (cool + warm * glow * lit) + warm * color * edge * glow * 0.75)
    // What is under it is darker close by.
    const shade = 1 - 0.42 * smoothstep(0.024, 0, d) * dim
    return vec3(mix(vec3(under * shade), c, on))
  }

  // The sky, and the moon and stars cut out of it.
  const sky = q.y * 0.75 + 0.12 * pulp
  let c = vec3(mix(vec3(0.3, 0.36, 0.6), vec3(0.13, 0.2, 0.47), sky) * grain * (cool * 0.95 + warm * glow * 0.98) + vec3(0.13, 0.055, 0.015) * glow * glow * grain)
  const m = vec2(q - vec2(pagodaAt() + (isNarrow() ? 0.08 : 0.115), 0.79))
  const moon = length(m)
  const breath = 1 + l.w * (0.32 * sin(time * 1.9) - 0.05)
  c = vec3(c + vec3(0.95, 0.68, 0.36) * exp(-sq(max(moon - 0.09, 0) / 0.075)) * 0.2 * breath)
  c = mix(c, vec3(vec3(1, 0.885, 0.68) * (0.74 + 0.12 * glow + 0.2 * noise(vec2(m * 24), 15)) * breath), smoothstep(e, -e, moon - 0.088))
  const cell = vec2(floor(q * 15))
  const f = vec2(fract(q * 15) - 0.2 - 0.6 * vec2(hash(cell.x, cell.y, 21), hash(cell.x, cell.y, 22)))
  c = vec3(c + vec3(1, 0.85, 0.6) * step(0.8, hash(cell.x, cell.y, 23)) * smoothstep(0.045, 0.02, length(f)) * step(0.13, moon) * (0.25 + 0.6 * glow))

  // Sheet by sheet toward you, each with the shadows of those behind it.
  // (The ridges and the frame hold still: a read that slides costs several that do not.)
  const back = sheets.sample(p.uv)
  const fore = sheets.sample(uvOf(vec2(q + lean(5))))
  const drift = sails.sample(p.uv)
  const s = shades.sample(p.uv)
  const t = shades2.sample(p.uv)
  c = lay(c, back.x, vec3(0.56, 0.34, 0.62), 0.86, 0.8)
  c = lay(c, drift.x, vec3(0.95, 0.74, 0.62), 0.42 + 0.36 * s.x, 1)
  c = lay(c, back.y, vec3(0.16, 0.42, 0.52), 0.34 + 0.46 * s.y, 1)
  c = lay(c, drift.y, vec3(0.93, 0.6, 0.45), 0.3 + 0.38 * s.z, 1)
  c = lay(c, fore.z, vec3(0.88, 0.17, 0.12), 0.3 + 0.5 * s.w, 1)
  c = lay(c, fore.w, vec3(0.07, 0.36, 0.36), 0.26 + 0.44 * t.x, 1)
  c = lay(c, front.x, vec3(0.21, 0.19, 0.5), 0.26 + 0.42 * t.y, 1)

  const words = smoothstep(composer.x - 0.12, composer.x + 0.14, p.uv.x) * smoothstep(composer.z + 0.12, composer.z - 0.14, p.uv.x)
  c = vec3(c * (1 - 0.24 * words) * (1 - 0.25 * smoothstep(0.42, 0.8, length(vec2(p.uv - 0.5)))))
  return vec4(clamp(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), vec3(0), vec3(1)), 1)
})

// --- The windows -------------------------------------------------------------------------------------------------------------------
// Two on each floor of the pagoda, from the ground up, then five in the hall: x from its tower's middle, y, half its width and height.
const PANES = table([
  [-0.024, 0.294, 0.0125, 0.0145], [0.024, 0.294, 0.0125, 0.0145], [-0.021, 0.36, 0.011, 0.0145], [0.021, 0.36, 0.011, 0.0145],
  [-0.018, 0.426, 0.0095, 0.0145], [0.018, 0.426, 0.0095, 0.0145], [-0.0155, 0.492, 0.008, 0.0145], [0.0155, 0.492, 0.008, 0.0145],
  [-0.0125, 0.558, 0.0068, 0.0145], [0.0125, 0.558, 0.0068, 0.0145],
  [-0.044, 0.35, 0.015, 0.019], [0, 0.35, 0.015, 0.019], [0.044, 0.35, 0.015, 0.019], [-0.021, 0.439, 0.0125, 0.018], [0.021, 0.439, 0.0125, 0.018],
])
const panes = shapes({ count: 4, instances: 15, draw: 'strip', cover: 0.22 }, (v, i) => {
  const w = PANES.at(i)
  const at = vec2(vec2(i < 10 ? pagodaAt() : HALL, 0) + w.xy - lean(5))
  const on = smoothstep(i + 0.1, i + 0.95, drive.at(vec2(1, 0)).y)
  const c = vec2(corner(v) * (w.zw + 0.04))
  return { at: vec2(uvOf(vec2(at + c)) * 2 - 1), a: vec4(c, w.zw), b: vec4(on, i, 0, 0), hide: isNarrow() && i > 9.5 }
}, s => {
  const q = vec2(s.a.xy)
  const h = vec2(s.a.zw)
  const e = (s.px / size.y) * 0.75
  // An arched opening with a lattice in it.
  const d = q.y > h.y - h.x ? max(length(vec2(q.x, q.y - h.y + h.x)) - h.x, -9) : max(abs(q.x) - h.x, -q.y - h.y)
  const bars = min(abs(q.x), abs(fract(q.y / 0.0125 + 0.5) - 0.5) * 0.0125) - 0.001
  const hole = smoothstep(e, -e, d)
  const open = hole * smoothstep(-e, e, bars)
  const l = lamp()
  const near = 1 / (1 + sq(length(vec2(s.uv * vec2(wide(), 1) - l.xy)) / 0.4) * 1.55)
  const dark = vec3(vec3(0.13, 0.05, 0.09) + vec3(0.3, 0.13, 0.06) * near)
  const flame = 0.95 + 0.05 * sin(time * 2.3 + s.b.y * 2.1)
  const lit = vec3(vec3(1, 0.8, 0.42) * (0.86 + 0.24 * smoothstep(h.y, -h.y, q.y)) * flame)
  const halo = exp(-sq(max(d, 0) / 0.013)) * smoothstep(0.04, 0.025, max(abs(q.x) - h.x, abs(q.y) - h.y)) * 0.42 * s.b.x * (1 - open)
  const a = open
  return vec4(vec3(mix(dark, lit, s.b.x) * a + vec3(1, 0.5, 0.17) * halo), a)
})

// --- Petals ------------------------------------------------------------------------------------------------------------------------
const PETALS = 36
// Row 0: place and speed. Row 1: how long each has flown, and 1 while it flies.
const air: Buffer = buffer({ size: [PETALS, 2], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const a = air.at(vec2(i, 0))
  const b = air.at(vec2(i, 1))
  const h = hash(i, floor(time * 7), 61)
  const h2 = hash(i, floor(time * 7), 62)
  if (first || fresh) {
    return p.cell.y < 0.5 ? vec4(hash(i, 1, 63) * wide(), hash(i, 2, 63), 0, -0.02) : vec4(i, i < 5 ? 1 : 0, 0, 0)
  }
  let at = vec2(a.xy)
  let v = vec2(a.zw)
  let age = b.x + dt
  let on = b.y
  // The wind, and the air that holds a leaf up as it rocks.
  const gust = 0.03 + 0.13 * lamp().z
  const rock = sin(age * 2.6 + i * 1.7)
  const pull = vec2(gust + 0.05 * rock + 0.03 * sin(at.y * 9 + time * 0.6), -0.055 + 0.02 * rock * rock)
  v = vec2(v + (pull - v) * (1 - exp(-dt * 1.5)))
  at = vec2(at + v * dt)
  if (at.y < -0.04 || at.x > wide() + 0.05 || at.x < -0.05) {
    on = 0
  }
  // While Claude works they come in on the wind; a few are always about.
  const often = i % 4 === 3 ? 0 : i < 4 ? 0.3 : 0.42 * lamp().z
  if (on < 0.5 && h2 < often * dt) {
    at = vec2(h * wide() * 0.9 - 0.03, 1.03)
    v = vec2(gust, -0.05)
    on = 1
    age = 0
  }
  // A press sends up a handful: every other one, by turns.
  for (const k of pointers) {
    if (k.down > 0.5 && k.age === 0 && (i + floor(time * 1.7)) % 3 < 0.5) {
      const w = hash(i, 5, 64) * 2 * PI
      at = vec2(k.at / size.y + vec2(cos(w), sin(w)) * 0.012)
      v = vec2(vec2(cos(w), sin(w) * 0.7 + 0.55) * (0.22 + 0.3 * hash(i, 6, 64)))
      on = 1
      age = i
    }
  }
  return p.cell.y < 0.5 ? vec4(at, v) : vec4(age, on, 0, 0)
})
const petals = shapes({ count: 4, instances: PETALS, draw: 'strip', cover: 0.02 }, (v, i) => {
  const a = air.at(vec2(i, 0))
  const b = air.at(vec2(i, 1))
  const r = 0.0085 + 0.006 * hash(i, 7, 64)
  const turn = b.x * (0.7 + hash(i, 8, 64)) + i
  const flat = 0.35 + 0.65 * abs(cos(b.x * 1.6 + i))
  const c = corner(v)
  const o = vec2(c.x * r * flat, c.y * r)
  const spot = vec2(a.xy + vec2(o.x * cos(turn) - o.y * sin(turn), o.x * sin(turn) + o.y * cos(turn)))
  return { at: vec2(uvOf(spot) * 2 - 1), a: vec4(c, hash(i, 9, 64), flat), b: vec4(a.xy, r, 0), hide: b.y < 0.5 }
}, s => {
  // A petal with a notch, folded down its middle.
  const q = vec2(s.a.xy)
  const w = 0.72 * sqrt(max(1 - q.y * q.y, 0)) * (0.62 + 0.38 * q.y)
  const d = max(abs(q.x) - w, q.y - 0.86 + 0.5 * max(0.24 - abs(q.x), 0))
  const e = s.px / size.y / s.b.z
  const on = smoothstep(e, -e, d)
  const l = lamp()
  const glow = (1 + 0.4 * l.z) / (1 + sq(length(vec2(s.b.xy - l.xy)) / 0.4) * 1.55)
  const color = s.a.z < 0.6 ? vec3(0.93, 0.25, 0.2) : vec3(1, 0.8, 0.62)
  const c = vec3(color * (vec3(0.17, 0.17, 0.22) + vec3(1, 0.77, 0.47) * glow * (q.x > 0 ? 0.86 : 0.6)))
  return vec4(vec3(c * on), on)
})

export default shader({ fps: 30, passes: [dice, drive, sheets, frame, clouds, small, shades, shades2, sails, show, panes, air, petals] })
