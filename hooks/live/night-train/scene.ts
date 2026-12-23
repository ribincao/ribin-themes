// Night Train. The window of a sleeping car on a coast line: the moon on the sea, headlands, a village asleep, and wires that
// rise and dip from pole to pole.
//
// Nothing outside is a loop of film. "drive" keeps the train's speed and how far each distance has slid by, the near ones fast
// and the far ones hardly, and the land is made from that as it comes. "car" is the inside, once: walnut, velvet, a lamp and a
// ticket. The pointer is your hand held to the glass: the room's reflection goes, and you see out. Press for the whistle, and
// steam blows back along the window. Claude at work (`busy`) puts on speed, each finished turn (`turns`) brings a station by
// and punches the ticket, and while Claude waits on you (`asks`) the train slows to a walk and the lamp breathes.
import {
  PI, abs, buffer, clamp, composer, cos, dt, exp, first, floor, fract, fresh, int, length, max, min, mix, mod, normalize, picture, pointers,
  pow, shader, sin, size, smoothstep, sqrt, step, time, unsigned, values, vec2, vec3, vec4,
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
// Its noise comes round again every 256 cells, so a distance kept within 256 never shows a seam.
const dice = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => vec4(hash(p.cell.x, p.cell.y, 1), hash(p.cell.x, p.cell.y, 2), 0, 1))
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  return dice.sample(vec2((i + f * f * (3 - 2 * f) + 0.5 + vec2(seed * 37, seed * 71)) / 256)).x
}

// Laid out in window heights, y up.
const wide = (): number => size.x / size.y
const isNarrow = (): boolean => size.x < size.y
const SILL = 0.128
const POLES = 1.75
const lampAt = (): vec2 => vec2(wide() - (isNarrow() ? 0.1 : 0.165), SILL - 0.02)
const moonAt = (): vec2 => vec2(wide() - (isNarrow() ? 0.17 : 0.33), 0.77)

// --- What drives it ----------------------------------------------------------------------------------------------------------------
// Texel 0: speed, busy, asks, the turns seen. 1: the hand's place, whether it is there, how fresh the whistle is.
// 2: how far the headlands, the hills, the trees and the poles have slid. 3: where the station is, and the ticket's holes.
const drive: Buffer = buffer({ size: [4, 1], float: 32, filter: 'nearest' }, p => {
  const a = drive.at(vec2(0, 0))
  const b = drive.at(vec2(1, 0))
  const c = drive.at(vec2(2, 0))
  const d = drive.at(vec2(3, 0))
  let to = vec2(b.xy)
  let on = 0
  let blown = 0
  for (const k of pointers) {
    if (k.gone === 0) {
      to = vec2(k.at / size.y)
      on = 1
    }
    if (k.down > 0.5 && k.age === 0) {
      blown = 1
    }
  }
  if (p.cell.x < 0.5) {
    const goal = mix(mix(0.15, 0.46, live.busy), 0.035, live.asks)
    return first ? vec4(goal, live.busy, live.asks, live.turns) : vec4(mix(a.x, goal, 1 - exp(-dt * 0.75)), mix(a.yz, vec2(live.busy, live.asks), 1 - exp(-dt * 1.5)), live.turns)
  }
  if (p.cell.x < 1.5) {
    if (first || fresh) {
      return vec4(wide() * 0.75, 0.55, 0, 0)
    }
    return vec4(b.z < 0.03 ? to : mix(b.xy, to, 1 - exp(-dt * 7)), mix(b.z, on, 1 - exp(-dt * 3)), max(b.w * exp(-dt / 0.9), blown))
  }
  const go = a.x * dt
  if (p.cell.x < 2.5) {
    return first ? vec4(3.2, 11.5, 40, 0.9) : vec4(mod(c.x + go * 0.16, 256), mod(c.y + go * 1.15, 256), mod(c.z + go * 9, 256), mod(c.w + go, POLES))
  }
  if (first) {
    return vec4(-9, live.turns, 0, 0)
  }
  // A station comes in from ahead for each finished turn, unless one is going by.
  const isNew = floor(live.turns + 0.02) !== floor(a.w + 0.02)
  const at = d.x < -3.2 ? (isNew ? wide() + 0.15 : -9) : d.x - max(a.x, 0.32) * dt
  return vec4(at, mix(d.y, live.turns, 1 - exp(-dt * 2.4)), 0, 0)
})

// --- The car, once: rgb over what is outside, and how much of that it hides -----------------------------------------------------------
const box = (q: vec2, half: vec2, r: number): number => {
  const d = vec2(abs(q) - half + r)
  return length(vec2(max(d, vec2(0)))) + min(max(d.x, d.y), 0) - r
}
/** How far outside the opening of the window q is. */
const pane = (q: vec2): number => {
  const low = SILL + 0.012
  const high = 0.955
  return box(vec2(q - vec2(wide() / 2, (low + high) / 2)), vec2(wide() / 2 - 0.036, (high - low) / 2), 0.05)
}
const TICKET = [0.335, 0.058] as const
const ticket = (q: vec2): vec2 => {
  const o = vec2(q - vec2(isNarrow() ? 0.13 : TICKET[0], TICKET[1]))
  // It lies on the table, a little turned, and flattened by the angle we see it at.
  const t = vec2(o.x + o.y * 0.3, o.y * 1.5 - o.x * 0.12)
  return vec2(t / 0.075)
}
const car = buffer({ scale: 1, float: 16, once: true }, p => {
  const q = vec2(p.point / size.y)
  const e = 0.8 / size.y
  const l = lampAt()
  const bulb = vec2(l + vec2(0, 0.15))
  const far = length(vec2((q - bulb) * vec2(1, 1.1)))
  const glow = 1 / (1 + sq(far / 0.17) * 1.7)
  const warm = vec3(1, 0.68, 0.36)
  const room = vec3(0.125, 0.105, 0.125)
  const d = pane(q)
  // Walnut, its grain along the frame.
  const isLevel = q.y < SILL || q.y > 0.9
  const g = isLevel ? vec2(q.x * 7, q.y * 95) : vec2(q.y * 7, q.x * 95)
  const wave = noise(vec2(g * vec2(0.6, 0.12) + 3), 3) * 5
  const grain = noise(vec2(g.x, g.y + wave), 5) * 0.55 + noise(vec2(g.x * 3, g.y * 2.7 + wave), 6) * 0.45
  const wood = mix(vec3(0.2, 0.085, 0.04), vec3(0.47, 0.235, 0.11), grain)
  let c = vec3(wood * (room * 2.2 + warm * glow * 0.95))
  // The frame is rounded toward the glass, with a brass bead at its lip.
  const lip = smoothstep(0.017, 0.004, d)
  const n = vec2(pane(vec2(q + vec2(e, 0))) - d, pane(vec2(q + vec2(0, e))) - d)
  const face = (n.x * (bulb.x - q.x) + n.y * (bulb.y - q.y)) / max(length(n) * far, 0.0001)
  c = vec3(c * (1 - lip * (0.35 + 0.4 * face)))
  const bead = smoothstep(0.0032, 0.0014, abs(d - 0.0045))
  c = mix(c, vec3(vec3(0.95, 0.66, 0.32) * (0.09 + glow * (0.75 - 0.45 * face))), bead)
  if (q.y < SILL) {
    // The table under the window, waxed: the lamp stands in it.
    const deep = 1 - q.y / SILL
    const pool = exp(-sq((q.x - l.x) / 0.1)) * exp(-sq((q.y - SILL + 0.03) / 0.07))
    c = vec3(wood * (room * 2 + warm * (0.6 * glow + 0.5 / (1 + sq(length(vec2(q - l)) / 0.2) * 1.4))) + warm * pool * 0.24)
    c = vec3(c * (1 + 0.9 * smoothstep(0.006, 0.001, SILL - q.y)) * (1 - 0.25 * deep))
  }
  let a = max(smoothstep(-e, e, d), smoothstep(e, -e, q.y - SILL))

  // Velvet at both sides, tied back.
  const side = min(q.x, wide() - q.x)
  const tie = exp(-sq((q.y - 0.4) / 0.09))
  const reach = (q.y > 0.4 ? mix(0.068, isNarrow() ? 0.075 : 0.135, smoothstep(0.4, 0.95, q.y)) : mix(0.068, 0.094, smoothstep(0.4, 0.13, q.y))) - 0.012 * tie
  const fold = side / reach
  const x = fold * 6.2 + 0.25 * sin(q.y * 6)
  const velvet = smoothstep(e, -e, side - reach + 0.004 * cos(x * PI * 2) * (1 - tie)) * step(SILL, q.y)
  const sheen = pow(0.5 + 0.5 * cos(x * PI * 2), 1.6)
  const toLamp = q.x > wide() / 2 ? 1 : 0.55
  let cloth = vec3(mix(vec3(0.13, 0.014, 0.03), vec3(0.52, 0.075, 0.095), sheen) * (room * 2.6 + warm * glow * 1.05 * toLamp + warm * 0.05))
  cloth = vec3(cloth * (0.9 + 0.2 * noise(vec2(q * 400), 7)))
  const cord = smoothstep(0.011, 0.008, abs(q.y - 0.4 + 0.02 * fold))
  cloth = mix(cloth, vec3(vec3(0.95, 0.68, 0.3) * (0.1 + glow * 0.8 + 0.05) * (0.65 + 0.35 * sin((q.x + q.y) * 900))), cord)
  c = mix(c, cloth, velvet)
  // Its shade on the glass and the wood.
  const under = (1 - velvet) * smoothstep(0.03, 0, side - reach) * step(SILL, q.y)
  c = vec3(c * (1 - 0.5 * under))
  a = max(max(a, velvet), under * 0.35 * (1 - a))

  // The lamp: a brass foot and stem, and a pleated shade with the light in it.
  const o = vec2(q - l)
  const foot = max(length(vec2(o / vec2(0.036, 0.0095))) - 1, -9) * 0.0095
  const stem = max(abs(o.x) - 0.0032 - 0.006 * exp(-sq((o.y - 0.045) / 0.011)) - 0.004 * exp(-sq((o.y - 0.02) / 0.008)), max(-o.y, o.y - 0.13))
  const brass = smoothstep(e, -e, min(foot, stem))
  const turn = clamp(o.x / (o.y < 0.009 ? 0.036 : 0.007), -1, 1)
  c = mix(c, vec3(vec3(0.95, 0.63, 0.27) * (0.16 + 0.95 * exp(-sq((turn + 0.25) / 0.3)) + 0.4 * exp(-sq((turn - 0.6) / 0.14)))), brass)
  a = max(a, brass)
  const h = (o.y - 0.112) / 0.086
  const w = mix(0.069, 0.039, clamp(h, 0, 1)) - 0.004 * sin(clamp(h, 0, 1) * PI)
  const hang = 0.003 * abs(cos((o.x / w) * 19))
  const shade = smoothstep(e, -e, max(abs(o.x) - w, max(0.112 - hang - o.y, o.y - 0.198)))
  const across = o.x / w
  const pleat = 0.9 + 0.1 * cos((across / sqrt(1.25 - across * across * 0.8)) * 34)
  const inside = exp(-sq(across / 0.62)) * exp(-sq((h - 0.36) / 0.55))
  const paper = vec3(mix(vec3(0.72, 0.27, 0.075), vec3(1, 0.83, 0.52), inside) * pleat)
  c = mix(c, vec3(paper * (1 - 0.45 * max(smoothstep(0.045, 0.02, h), smoothstep(0.955, 0.98, h)))), shade)
  a = max(a, shade)
  // An enamel mug beside it.
  const m = vec2(q - vec2(l.x - (isNarrow() ? 0.085 : 0.125), SILL - 0.035))
  const mug = max(abs(m.x) - 0.0215, max(-m.y - 0.003 * sqrt(max(1 - sq(m.x / 0.0215), 0)), m.y - 0.042))
  const ear = abs(length(vec2((m.x + 0.024) * 1.1, m.y - 0.021)) - 0.0115) - 0.0026
  const isMug = smoothstep(e, -e, min(mug, ear))
  const mx = clamp(m.x / 0.0215, -1, 1)
  let tin = vec3(vec3(0.8, 0.8, 0.74) * (0.07 + warm * glow * (0.42 + 0.75 * smoothstep(-0.7, 0.95, mx))))
  tin = mix(tin, vec3(0.03, 0.05, 0.11), smoothstep(0.0375, 0.0385, m.y))
  c = mix(c, tin, isMug)
  a = max(a, isMug)

  // The ticket: buff card, a printed edge, and places for fifteen holes.
  const t = ticket(q)
  const card = smoothstep(e / 0.075, -e / 0.075, box(t, vec2(1, 0.52), 0.05))
  const print = max(smoothstep(0.012, 0.004, abs(box(t, vec2(0.93, 0.45), 0.03))), step(abs(t.y - 0.31), 0.055) * step(abs(t.x + 0.1), 0.62) * step(0.35, noise(vec2(t.x * 26, 1.5), 9)))
  const cut = step(0.0, max(abs(t.y) - 0.52, 0)) * smoothstep(0.052, 0.045, abs(length(vec2(abs(t.x) - 1, t.y)) - 0.0))
  const buff = vec3(mix(vec3(0.88, 0.76, 0.52), vec3(0.42, 0.13, 0.1), print * 0.75) * (0.2 + warm * 0.7 * (0.4 + 1.6 * glow)) * (0.94 + 0.1 * noise(vec2(t * 60), 10)))
  c = mix(vec3(c * (1 - 0.5 * smoothstep(0.1, -0.02, box(vec2(t - vec2(-0.03, -0.05)), vec2(1, 0.52), 0.05)))), buff, card * (1 - cut))
  return vec4(vec3(c * a), a)
})

// --- Outside -----------------------------------------------------------------------------------------------------------------------
const SEA = 0.455
// Steam from the whistle, carried back along the train.
const steam: Buffer = buffer({ scale: 0.2, float: 16 }, p => {
  const q = vec2(p.point / size.y)
  const s = drive.at(vec2(0, 0))
  const eddy = (k: number, t: number): vec2 => vec2(noise(vec2(q * k + vec2(t, 0)), 41) - 0.5, noise(vec2(q * k + vec2(t, 9)), 42) - 0.5)
  const roll = vec2(eddy(8, time * 1.1) * 0.7 + eddy(21, time * 1.9) * 0.75)
  const from = vec2(q + vec2(0.1 + s.x * 0.62, -0.03) * dt + roll * 0.42 * dt)
  let d = steam.sample(vec2(from / vec2(wide(), 1))).x * step(from.x, wide()) * exp(-dt * 0.4)
  for (const k of pointers) {
    if (k.down > 0.5 && k.age < 0.8) {
      d = d + dt * 12 * exp(-sq(length(vec2(q - k.at / size.y + roll * 0.09)) / (0.05 + 0.07 * k.age)))
    }
  }
  // At speed a little always comes by, high up.
  d = d + dt * 1.5 * s.y * exp(-sq((q.y - 0.9) / 0.045)) * smoothstep(wide() - 0.12, wide(), q.x) * noise(vec2(time * 1.3, 3), 43)
  return first ? vec4(0) : vec4(min(d, 1.7), 0, 0, 1)
})

const show = picture(p => {
  const q = vec2(p.point / size.y)
  const s = drive.at(vec2(0, 0))
  const hand = drive.at(vec2(1, 0))
  const slid = drive.at(vec2(2, 0))
  const stop = drive.at(vec2(3, 0))
  const e = (p.px / size.y) * 0.8
  const inside = car.sample(p.uv)
  // You lean a little with your hand, and the far things follow you.
  const lean = (hand.x - wide() * 0.5) * hand.z
  const x = q.x
  const y = q.y
  const m = vec2(moonAt() + vec2(lean * 0.012, 0))
  const fromMoon = length(vec2(q - m))

  // The sky: moon, thin cloud, stars.
  let c = mix(vec3(0.1, 0.165, 0.3), vec3(0.015, 0.031, 0.1), smoothstep(SEA, 0.95, y))
  const veil = noise(vec2(x * 1.9 + slid.x * 0.7, y * 7), 11) * 0.6 + noise(vec2(x * 4.8 + slid.x * 1.7, y * 17), 12) * 0.4
  const cloud = smoothstep(0.5, 0.82, veil)
  const cell = vec2(floor(q * 26))
  const f = vec2(fract(q * 26) - 0.2 - 0.6 * vec2(hash(cell.x, cell.y, 21), hash(cell.x, cell.y, 22)))
  c = vec3(c + vec3(0.75, 0.84, 1) * step(0.72, hash(cell.x, cell.y, 23)) * smoothstep(0.075, 0.01, length(f)) * hash(cell.x, cell.y, 24) * (1 - cloud) * smoothstep(0.5, 0.75, y))
  const shine = exp(-fromMoon / 0.17)
  c = vec3(c + vec3(0.36, 0.44, 0.58) * shine * (0.42 + 0.75 * cloud) + vec3(0.05, 0.07, 0.115) * cloud)
  const disc = smoothstep(0.0445 + e, 0.0445 - e, fromMoon)
  const seas = noise(vec2((q - m) * 58 + 5), 13)
  c = mix(c, vec3(vec3(0.99, 0.965, 0.86) * (1 - 0.24 * smoothstep(0.45, 0.7, seas)) * (1 - 0.12 * cloud)), disc)

  // The sea, and the moon's road on it.
  if (y < SEA) {
    const t = (SEA - y) / 0.2
    const swell = noise(vec2(x * 38 / (0.35 + t) + time * 0.5, (y * 330) / (0.5 + 1.6 * t) - time * 0.9), 15) * 0.6 + noise(vec2(x * 90 / (0.35 + t) - time * 0.7, (y * 560) / (0.5 + 1.6 * t)), 16) * 0.4
    const road = exp(-sq((x - m.x) / (0.035 + 0.17 * t)))
    c = vec3(mix(vec3(0.1, 0.16, 0.28), vec3(0.022, 0.05, 0.11), smoothstep(0, 0.8, t)) * (0.8 + 0.4 * swell))
    c = vec3(c + vec3(0.8, 0.83, 0.8) * road * smoothstep(0.42 + 0.12 * t, 0.72, swell) * (0.85 - 0.3 * t) + vec3(0.12, 0.15, 0.19) * road)
  }
  // Boats fishing with their lamps lit.
  for (const i of [0, 1, 2]) {
    const bx = mod(0.35 + i * 0.77 - slid.x * 0.33, wide() + 0.3) - 0.15
    const by = SEA - 0.013 - 0.011 * i
    const o = vec2(x - bx, y - by)
    c = vec3(c + vec3(1, 0.86, 0.55) * (exp(-sq(length(o) / 0.0024)) + 0.22 * exp(-sq(length(o) / 0.013)) + 0.3 * exp(-sq(o.x / 0.0028)) * smoothstep(-0.05, 0, o.y) * step(o.y, 0)))
  }

  // Headlands, one behind the other, paler as they stand farther off.
  const u1 = x * 2.1 + slid.x * 2
  const n1 = noise(vec2(u1, 1.5), 17) * 0.68 + noise(vec2(u1 * 3, 4.5), 18) * 0.22 + noise(vec2(u1 * 8, 7.5), 19) * 0.1
  const top1 = SEA - 0.004 + max(n1 - 0.44, 0) * 0.62
  const land1 = smoothstep(e, -e, y - top1) * step(SEA - 0.001, y)
  const rim = exp(-max(top1 - y, 0) / 0.012)
  c = mix(c, vec3(vec3(0.045, 0.075, 0.145) + vec3(0.05, 0.065, 0.09) * smoothstep(0.1, 0, y - SEA) + vec3(0.15, 0.18, 0.23) * rim * (0.12 + 0.6 * exp(-abs(x - m.x) / 0.3))), land1)

  // The hills this side of the water, with a village in their folds.
  const u2 = x * 2.6 + slid.y * 2.6
  const n2 = noise(vec2(u2, 1.5), 25) * 0.6 + noise(vec2(u2 * 2, 4.5), 26) * 0.25 + noise(vec2(u2 * 6, 7.5), 27) * 0.1 + noise(vec2(u2 * 17, 9.5), 28) * 0.05
  const top2 = 0.235 + 0.235 * n2
  const land2 = smoothstep(e, -e, y - top2)
  const dusk = smoothstep(0, 0.1, top2 - y)
  c = mix(c, vec3(mix(vec3(0.03, 0.053, 0.092), vec3(0.014, 0.025, 0.044), dusk) + vec3(0.075, 0.095, 0.125) * exp(-max(top2 - y, 0) / 0.008)), land2)
  const col = floor(u2 * 15)
  const c1 = mod(col, 3840)
  const grid = y * 40 + hash(c1, 1, 36) * 7
  const row = floor(grid)
  const at = vec2((fract(u2 * 15) - 0.5 + 0.36 * (hash(c1, row, 31) - 0.5)) / 39, (fract(grid) - 0.5 + 0.36 * (hash(c1, row, 32) - 0.5)) / 40)
  const town = smoothstep(0.5, 0.75, noise(vec2(u2 * 0.5, 2.5), 33))
  const home = step(1 - 0.62 * town, hash(c1, row, 34)) * smoothstep(0.008, 0.02, top2 - y) * smoothstep(0.2, 0.06, top2 - y)
  const off = length(at)
  const spark = exp(-sq(off / 0.0017)) + 0.2 * exp(-sq(off / 0.0042))
  c = vec3(c + mix(vec3(1, 0.6, 0.25), vec3(1, 0.86, 0.62), hash(c1, row, 35)) * home * spark * (0.55 + 0.5 * hash(c1, row, 37)))

  // Trees along the line, drawn out by the speed, and the bank in the light of our own windows.
  const blur = smoothstep(0.1, 0.45, s.x)
  const u3 = x * 9 + slid.z
  const crown = (k: number, seed: number): number => 1 - abs(2 * noise(vec2(u3 * k, seed), seed) - 1)
  const n3 = smoothstep(0.25, 0.75, noise(vec2(u3 * 0.42, 1.5), 45)) * (0.5 + 0.5 * noise(vec2(u3 * 1.3, 4.5), 46))
  const top3 = 0.13 + 0.2 * n3 + (0.034 * crown(2.4, 47) + 0.013 * crown(8, 48) * (1 - 0.8 * blur)) * (0.3 + n3)
  const soft3 = e + 0.012 * blur
  const land3 = smoothstep(soft3, -soft3, y - top3)
  const lit = exp(-sq((y - 0.13) / 0.05))
  const grass = noise(vec2(u3 * (1.5 - blur), y * 190), 49)
  c = mix(c, vec3(vec3(0.007, 0.013, 0.02) + vec3(0.03, 0.04, 0.055) * exp(-max(top3 - y, 0) / 0.006) * (1 - 0.6 * blur) + vec3(0.21, 0.145, 0.06) * lit * (0.45 + 0.75 * grass)), land3)

  // Wires, and the poles that carry them.
  const u = mod(x + slid.w, POLES)
  const w = u / POLES
  const dip = 4 * w * (1 - w)
  let wire = 9
  for (const i of [0, 1, 2]) {
    wire = min(wire, abs(y - (0.842 - 0.036 * i) + (0.075 + 0.006 * i) * dip))
  }
  c = mix(c, vec3(0.006, 0.009, 0.018), smoothstep(0.0011 + e, 0.0011 - e * 0.5, wire) * 0.8)
  const post = min(u, POLES - u)
  const wideBlur = e + 0.01 * s.x
  let pole = smoothstep(0.0062 + wideBlur, 0.0062 - wideBlur, post) * step(y, 0.865)
  for (const i of [0, 1, 2]) {
    pole = max(pole, smoothstep(0.038 + wideBlur, 0.038 - wideBlur, post) * smoothstep(0.0034 + e, 0.0034 - e, abs(y - 0.834 + 0.036 * i)))
  }
  c = mix(c, vec3(vec3(0.008, 0.011, 0.02) + vec3(0.16, 0.105, 0.045) * exp(-sq((y - 0.13) / 0.12))), pole)

  // A station: platform, posts, lamps under a roof, a bench, and a board with the name on it too quick to read.
  const sx = x - stop.x
  if (sx > -0.15 && sx < 3.05) {
    const ends = smoothstep(0, 0.02, sx) * smoothstep(2.9, 2.88, sx)
    const bay = 0.58
    const k = mod(sx - 0.29, bay) - bay / 2
    const isUnder = smoothstep(-0.12, 0.2, sx) * smoothstep(3.02, 2.7, sx)
    const cone = exp(-sq(k / (0.05 + 0.42 * max(0.6 - y, 0)))) * smoothstep(0.6, 0.55, y) * smoothstep(0.2, 0.3, y)
    const lampGlow = exp(-length(vec2(k, y - 0.585)) / 0.045)
    // Behind it, a wall of boards, softly lit.
    const wall = ends * step(0.225, y) * step(y, 0.4)
    c = mix(c, vec3(vec3(0.17, 0.135, 0.085) * (0.5 + 0.9 * cone) * (0.9 + 0.1 * step(0.08, fract(y * 38)))), wall)
    c = vec3(c + vec3(1, 0.74, 0.4) * (cone * 0.1 + lampGlow * 0.42) * isUnder)
    const board = box(vec2(mod(sx - 0.87, 1.16) - 0.29, y - 0.45), vec2(0.105, 0.036), 0.004)
    c = mix(c, vec3(0.86, 0.86, 0.78) * 0.82, smoothstep(e * 2, -e * 2, board) * ends)
    c = mix(c, vec3(0.07, 0.2, 0.36), smoothstep(e * 2, -e * 2, max(board, abs(y - 0.4275) - 0.0065)) * ends)
    c = mix(c, vec3(0.1, 0.1, 0.12), smoothstep(e * 2, -e * 2, max(board + 0.012, max(abs(y - 0.458) - 0.0085, 0.3 - noise(vec2(sx * 58, 1.5), 51)))) * ends * 0.85)
    const legs = min(abs(mod(sx, bay) - bay / 2) - 0.0075, 9)
    c = mix(c, vec3(0.055, 0.045, 0.04), smoothstep(e * 2, -e * 2, max(legs, abs(y - 0.43) - 0.2)) * ends)
    const seat = max(abs(mod(sx - 0.29, 1.16) - 0.58) - 0.12, min(abs(y - 0.268) - 0.005, max(abs(abs(mod(sx - 0.29, 1.16) - 0.58) - 0.09) - 0.005, abs(y - 0.248) - 0.022)))
    c = mix(c, vec3(0.32, 0.17, 0.075), smoothstep(e * 2, -e * 2, seat) * ends)
    const floor1 = ends * smoothstep(0.226 + e, 0.226 - e, y)
    c = mix(c, vec3(mix(vec3(0.4, 0.35, 0.27) * (0.42 + 0.55 * exp(-sq(k / 0.2))), vec3(0.07, 0.06, 0.05), step(y, 0.196)) + vec3(0.42, 0.3, 0.03) * step(abs(y - 0.206), 0.0045)), floor1)
    const roof = ends * smoothstep(0.013 + e, 0.013 - e, abs(y - 0.632 - 0.012 * abs(k)))
    c = mix(c, vec3(vec3(0.03, 0.028, 0.032) + vec3(0.32, 0.22, 0.11) * smoothstep(0.632, 0.62, y) * exp(-sq(k / 0.14))), roof)
    c = mix(c, vec3(1, 0.88, 0.62), ends * smoothstep(e * 2, -e * 2, box(vec2(k, y - 0.59), vec2(0.034, 0.0055), 0.005)))
  }

  // Steam goes by between it and us.
  const puff = steam.sample(p.uv).x
  const curl = noise(vec2(q * 11 + vec2(slid.w * 6, time * 0.25)), 52) * 0.6 + noise(vec2(q * 25 + vec2(slid.w * 13, time * 0.4)), 53) * 0.4
  const body = 1 - exp(-max(puff - 0.55 * curl * smoothstep(0, 0.3, puff), 0) * 2.1)
  const mist = vec3(vec3(0.4, 0.45, 0.56) * (0.62 + 0.9 * shine) + vec3(0.5, 0.33, 0.17) * exp(-sq((y - 0.2) / 0.3)))
  c = mix(c, vec3(mist * (0.7 + 0.5 * curl)), body * 0.86)

  // --- The glass: the room stands in it, but not where your hand keeps the light off.
  const l = lampAt()
  const breath = 1 + s.z * (0.34 * sin(time * 1.9) - 0.06)
  const near = hand.z * exp(-sq(length(vec2(q - hand.xy)) / 0.2))
  const ghost = vec2(q - l - vec2(-0.1, 0.05))
  const gh = (ghost.y - 0.112) / 0.086
  const shade = smoothstep(0.008, -0.008, max(abs(ghost.x) - mix(0.069, 0.039, clamp(gh, 0, 1)), abs(gh - 0.5) * 0.086 - 0.043))
  const wash = 0.018 + 0.075 * exp(-sq(length(vec2(q - l - vec2(-0.05, 0.16))) / 0.3))
  const mirror = vec3(vec3(1, 0.62, 0.3) * (wash + shade * 0.2 + exp(-sq(length(vec2(ghost.x, ghost.y - 0.155)) / 0.075)) * 0.1))
  c = vec3(c * (1 + 0.5 * near) + mirror * (1 - near) * breath)
  const calm = smoothstep(composer.x - 0.12, composer.x + 0.1, p.uv.x) * smoothstep(composer.z + 0.12, composer.z - 0.1, p.uv.x)
  c = vec3(c * (1 - 0.24 * calm))

  // --- The car before it.
  c = vec3(c * (1 - inside.a) + inside.rgb * mix(1, breath, 0.85))
  const halo = length(vec2(q - l - vec2(0, 0.155)))
  c = vec3(c + vec3(1, 0.6, 0.27) * (0.2 * exp(-halo / 0.075) + 0.05 * exp(-halo / 0.2)) * breath)
  // Holes in the ticket, one for each turn.
  const t = ticket(q)
  if (abs(t.x) < 1 && abs(t.y) < 0.52) {
    const col = clamp(floor((t.x + 0.8) / 0.32), 0, 4)
    const row = clamp(floor((0.2 - t.y) / 0.2), 0, 2)
    const o = vec2(t.x + 0.64 - col * 0.32, t.y - 0.1 + row * 0.2)
    const i = row * 5 + col
    const r = length(o)
    const ring = smoothstep(0.012, 0.004, abs(r - 0.062))
    const hole = smoothstep(0.066, 0.056, r) * smoothstep(i + 0.3, i + 0.9, stop.y)
    c = vec3(c * (1 - 0.45 * ring * (1 - hole)))
    c = mix(c, vec3(0.022, 0.012, 0.01), hole)
  }
  return vec4(clamp(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), vec3(0), vec3(1)), 1)
})

export default shader({ fps: 30, passes: [dice, drive, car, steam, show] })
