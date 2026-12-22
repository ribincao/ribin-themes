// Sound for the live scenes, as numbers: the desktop app makes it once the person turns theme sound on. Quiet and sparse,
// to sit under hours of work. Cues that ask for you use short, low, falling or rising notes, never a system's chime.
import type { Sound } from '../sounds'

/** A slow, very low drone, and now and then something far away. */
export const EVENT_HORIZON_SOUND: Sound = {
  ambience: {
    reverb: 0.5,
    layers: [
      { wave: 'brown', drone: true, gain: 0.5, filter: { type: 'lowpass', hz: 130, to: 210 }, tremolo: { hz: 0.0625, depth: 0.4 } },
      { wave: 'sine', notes: ['D2'], drone: true, gain: 0.16, tremolo: { hz: 0.125, depth: 0.35 } },
      { wave: 'sine', notes: ['D4', 'A4', 'C5'], scatter: 0.05, glide: -3, attack: 0.4, release: 1.2, gain: 0.07 },
    ],
  },
  cues: {
    click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3', 'F3', 'G3', 'A3', 'C4'], glide: -10, attack: 0.02, release: 0.6, gain: 0.32 }] },
    send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['A3'], glide: 7, attack: 0.03, release: 0.3, gain: 0.26 }] },
    done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D3', 'A3', 'D4'], step: 0.14, attack: 0.05, release: 1, gain: 0.2 }] },
    ask: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['G3', 0, 'C4'], step: 0.14, glide: 3, attack: 0.02, release: 0.25, gain: 0.32 }] },
    error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -9, attack: 0.02, release: 0.7, gain: 0.34 }] },
  },
}

/** Rain on a window: a wash, drops on the sill, a far rumble of the city. */
export const RAIN_ON_GLASS_SOUND: Sound = {
  ambience: {
    reverb: 0.12,
    layers: [
      { wave: 'pink', drone: true, gain: 0.34, filter: { type: 'bandpass', hz: 1500, to: 2100 }, tremolo: { hz: 0.125, depth: 0.25 } },
      { wave: 'white', drone: true, gain: 0.07, filter: { type: 'highpass', hz: 5200 } },
      { wave: 'crackle', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 3200 } },
      { wave: 'brown', drone: true, gain: 0.2, filter: { type: 'lowpass', hz: 160 } },
      { wave: 'triangle', notes: [820, 1040, 1310, 1620], scatter: 0.6, glide: -8, attack: 0.002, release: 0.035, gain: 0.1 },
    ],
  },
  cues: {
    click: { reverb: 0.15, layers: [{ wave: 'sine', notes: [620, 720, 840, 980, 1120], glide: 7, attack: 0.002, release: 0.07, gain: 0.34 }] },
    send: { reverb: 0.15, layers: [{ wave: 'sine', notes: ['D5', 'G5'], step: 0.07, glide: 5, attack: 0.002, release: 0.07, gain: 0.28 }] },
    done: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['G4', 'B4', 'D5'], step: 0.12, attack: 0.01, release: 0.6, gain: 0.16 }] },
    ask: { reverb: 0.1, layers: [{ wave: 'triangle', notes: [520, 520], step: 0.13, glide: -10, attack: 0.002, release: 0.05, gain: 0.45 }] },
    error: { reverb: 0.3, layers: [{ wave: 'brown', attack: 0.05, release: 0.9, gain: 0.5, filter: { type: 'lowpass', hz: 220 } }] },
  },
}

/** Wind through pines and a plucked string, far apart, on the five notes of an old scale. */
export const INK_MOUNTAINS_SOUND: Sound = {
  ambience: {
    reverb: 0.45,
    layers: [
      { wave: 'pink', drone: true, gain: 0.26, filter: { type: 'bandpass', hz: 420, to: 760 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'triangle', notes: ['D3', 'E3', 'G3', 'A3', 'B3', 'D4'], scatter: 0.09, glide: -0.4, attack: 0.004, release: 1.1, gain: 0.12, filter: { type: 'lowpass', hz: 1500 } },
    ],
  },
  cues: {
    click: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['D4', 'E4', 'G4', 'A4', 'B4'], attack: 0.003, release: 0.5, gain: 0.22, filter: { type: 'lowpass', hz: 1900 } }] },
    send: { reverb: 0.3, layers: [{ wave: 'pink', attack: 0.03, release: 0.2, gain: 0.3, filter: { type: 'bandpass', hz: 900, to: 2200 } }] },
    done: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['G3', 'D4', 'E4'], step: 0.17, attack: 0.004, release: 0.9, gain: 0.2, filter: { type: 'lowpass', hz: 1700 } }] },
    ask: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['A3', 'A3'], step: 0.16, attack: 0.003, release: 0.22, gain: 0.32, filter: { type: 'lowpass', hz: 1400 } }] },
    error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['D3'], glide: -3, attack: 0.004, release: 0.7, gain: 0.3, filter: { type: 'lowpass', hz: 700 } }] },
  },
}

/** A river at night, low wind, and a soft bell from across the water. */
export const SKY_LANTERNS_SOUND: Sound = {
  ambience: {
    reverb: 0.4,
    layers: [
      { wave: 'pink', drone: true, gain: 0.26, filter: { type: 'bandpass', hz: 520, to: 700 }, tremolo: { hz: 0.125, depth: 0.3 } },
      { wave: 'brown', drone: true, gain: 0.2, filter: { type: 'lowpass', hz: 240 }, tremolo: { hz: 0.0625, depth: 0.4 } },
      { wave: 'sine', notes: ['C5', 'D5', 'E5', 'G5', 'A5'], scatter: 0.07, attack: 0.02, release: 1.1, gain: 0.07 },
    ],
  },
  cues: {
    click: {
      reverb: 0.4,
      layers: [
        { wave: 'pink', attack: 0.04, release: 0.35, gain: 0.34, filter: { type: 'bandpass', hz: 420, to: 1000 } },
        { wave: 'sine', notes: ['C4', 'D4', 'E4', 'G4', 'A4'], glide: 2, attack: 0.05, release: 0.6, gain: 0.18 },
      ],
    },
    send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E4', 'G4'], step: 0.09, attack: 0.01, release: 0.25, gain: 0.24 }] },
    done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['C4', 'G4', 'E5'], step: 0.2, attack: 0.02, release: 0.9, gain: 0.18 }] },
    ask: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['D4', 0, 'G4'], step: 0.12, glide: 2, attack: 0.008, release: 0.18, gain: 0.34 }] },
    error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E3'], glide: -5, attack: 0.01, release: 0.6, gain: 0.34 }] },
  },
}
