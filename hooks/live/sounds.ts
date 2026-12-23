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

/** A walled garden: hardly any wind, a bamboo pipe that tips over now and then, and a bowl that rings when work is done. */
export const ZEN_GARDEN_SOUND: Sound = {
  ambience: {
    reverb: 0.35,
    layers: [
      { wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 620, to: 980 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'triangle', notes: [310, 345], scatter: 0.05, glide: -4, attack: 0.002, release: 0.07, gain: 0.2 },
      { wave: 'sine', notes: ['D5', 'A5'], scatter: 0.03, attack: 0.03, release: 1.2, gain: 0.05 },
    ],
  },
  cues: {
    click: { reverb: 0.2, layers: [{ wave: 'white', attack: 0.02, release: 0.16, gain: 0.24, filter: { type: 'bandpass', hz: 2600, to: 1700 } }] },
    send: { reverb: 0.2, layers: [{ wave: 'white', attack: 0.05, release: 0.3, gain: 0.2, filter: { type: 'bandpass', hz: 1500, to: 2700 } }] },
    done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D4', 'A4'], step: 0.02, attack: 0.006, release: 1.2, gain: 0.22 }] },
    ask: { reverb: 0.25, layers: [{ wave: 'triangle', notes: [330, 330], step: 0.17, glide: -4, attack: 0.002, release: 0.09, gain: 0.45 }] },
    error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: [165], glide: -5, attack: 0.003, release: 0.4, gain: 0.4 }] },
  },
}

/** Glass notes with a slow wobble, very soft: something thin, holding. */
export const SOAP_BUBBLE_SOUND: Sound = {
  ambience: {
    reverb: 0.5,
    layers: [
      { wave: 'sine', notes: ['E3', 'B3'], drone: true, gain: 0.09, tremolo: { hz: 0.125, depth: 0.5 } },
      { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'bandpass', hz: 1400, to: 2300 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'sine', notes: ['E5', 'F#5', 'G#5', 'B5', 'C#6'], scatter: 0.09, glide: 0.4, attack: 0.05, release: 1.1, gain: 0.06 },
    ],
  },
  cues: {
    click: { reverb: 0.3, layers: [{ wave: 'sine', notes: [420, 500, 590, 700], glide: 9, attack: 0.012, release: 0.14, gain: 0.32 }] },
    send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['B4', 'E5'], step: 0.08, glide: 3, attack: 0.01, release: 0.2, gain: 0.22 }] },
    done: { reverb: 0.5, layers: [{ wave: 'sine', notes: [480, 620, 800], step: 0.13, glide: 8, attack: 0.01, release: 0.3, gain: 0.24 }] },
    ask: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E4', 0, 'G#4'], step: 0.12, glide: 1, attack: 0.01, release: 0.25, gain: 0.32 }] },
    error: { reverb: 0.3, layers: [{ wave: 'sine', notes: [300], glide: -12, attack: 0.003, release: 0.2, gain: 0.36 }] },
  },
}

/** A quiet room: its air, a card that lifts and settles, pins and paper. */
export const CORKBOARD_SOUND: Sound = {
  ambience: {
    reverb: 0.1,
    layers: [
      { wave: 'brown', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 220 }, tremolo: { hz: 0.0625, depth: 0.3 } },
      { wave: 'white', scatter: 0.08, attack: 0.05, release: 0.18, gain: 0.05, filter: { type: 'bandpass', hz: 2300, to: 3300 } },
    ],
  },
  cues: {
    click: { reverb: 0.1, layers: [{ wave: 'triangle', notes: [180, 205, 230], glide: -8, attack: 0.002, release: 0.06, gain: 0.45 }, { wave: 'white', attack: 0.002, release: 0.03, gain: 0.12, filter: { type: 'bandpass', hz: 2400 } }] },
    send: { reverb: 0.1, layers: [{ wave: 'white', attack: 0.03, release: 0.16, gain: 0.24, filter: { type: 'bandpass', hz: 1900, to: 3600 } }] },
    done: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['C5', 'E5', 'G5'], step: 0.1, attack: 0.004, release: 0.45, gain: 0.14 }] },
    ask: { reverb: 0.15, layers: [{ wave: 'triangle', notes: [260, 260], step: 0.12, glide: -6, attack: 0.002, release: 0.05, gain: 0.46 }] },
    error: { reverb: 0.15, layers: [{ wave: 'triangle', notes: [130], glide: -7, attack: 0.002, release: 0.22, gain: 0.45 }] },
  },
}

/** A desk by an open window: leaves outside, and a pencil now and then. */
export const NOTEBOOK_SOUND: Sound = {
  ambience: {
    reverb: 0.1,
    layers: [
      { wave: 'pink', drone: true, gain: 0.15, filter: { type: 'bandpass', hz: 1100, to: 1700 }, tremolo: { hz: 0.125, depth: 0.5 } },
      { wave: 'white', scatter: 0.12, attack: 0.02, release: 0.09, gain: 0.05, filter: { type: 'bandpass', hz: 3400, to: 2600 } },
    ],
  },
  cues: {
    click: { reverb: 0.08, layers: [{ wave: 'white', attack: 0.006, release: 0.08, gain: 0.26, filter: { type: 'bandpass', hz: 3300, to: 2300 } }] },
    send: { reverb: 0.1, layers: [{ wave: 'white', attack: 0.04, release: 0.2, gain: 0.22, filter: { type: 'bandpass', hz: 1500, to: 3400 } }] },
    done: { reverb: 0.15, layers: [{ wave: 'white', attack: 0.008, release: 0.09, gain: 0.28, filter: { type: 'bandpass', hz: 3000, to: 2100 } }, { wave: 'triangle', notes: ['G4', 'C5'], step: 0.13, attack: 0.004, release: 0.35, gain: 0.13 }] },
    ask: { reverb: 0.1, layers: [{ wave: 'triangle', notes: [440, 440], step: 0.12, glide: -9, attack: 0.002, release: 0.045, gain: 0.44 }] },
    error: { reverb: 0.12, layers: [{ wave: 'white', attack: 0.004, release: 0.28, gain: 0.26, filter: { type: 'bandpass', hz: 1500, to: 600 } }] },
  },
}

/** The river from the railing, and a console from about the year 2000: square waves, kept low. */
export const Y2K_RIVERSIDE_SOUND: Sound = {
  ambience: {
    reverb: 0.3,
    layers: [
      { wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 480, to: 760 }, tremolo: { hz: 0.125, depth: 0.4 } },
      { wave: 'brown', drone: true, gain: 0.18, filter: { type: 'lowpass', hz: 190 } },
      { wave: 'square', notes: ['A3', 'C4', 'E4', 'G4', 'B4'], scatter: 0.07, attack: 0.02, release: 0.7, gain: 0.03, filter: { type: 'lowpass', hz: 900 } },
    ],
  },
  cues: {
    click: { reverb: 0.3, layers: [{ wave: 'white', attack: 0.004, release: 0.35, gain: 0.26, filter: { type: 'lowpass', hz: 1700, to: 300 } }, { wave: 'square', notes: ['E4', 'G4', 'A4'], glide: 7, attack: 0.004, release: 0.1, gain: 0.06, filter: { type: 'lowpass', hz: 1600 } }] },
    send: { reverb: 0.2, layers: [{ wave: 'square', notes: ['A4', 'E5'], step: 0.06, attack: 0.003, release: 0.08, gain: 0.08, filter: { type: 'lowpass', hz: 2200 } }] },
    done: { reverb: 0.35, layers: [{ wave: 'square', notes: ['A4', 'C5', 'E5', 'A5'], step: 0.08, attack: 0.003, release: 0.22, gain: 0.08, filter: { type: 'lowpass', hz: 2400 } }] },
    ask: { reverb: 0.2, layers: [{ wave: 'square', notes: ['E4', 0, 'A4'], step: 0.09, attack: 0.003, release: 0.1, gain: 0.12, filter: { type: 'lowpass', hz: 1700 } }] },
    error: { reverb: 0.2, layers: [{ wave: 'square', notes: ['C4', 'G3'], step: 0.12, attack: 0.003, release: 0.2, gain: 0.11, filter: { type: 'lowpass', hz: 1100 } }] },
  },
}

/** Cold air over a lake, a chord that never quite resolves, and ice, far off. */
export const AURORA_SOUND: Sound = {
  ambience: {
    reverb: 0.6,
    layers: [
      { wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 340, to: 620 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'sine', notes: ['G2', 'D3'], drone: true, gain: 0.12, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'sine', notes: ['B4', 'D5', 'F#5', 'A5'], scatter: 0.06, glide: 0.5, attack: 0.4, release: 1.2, gain: 0.06 },
      { wave: 'sine', notes: [1500, 1900], scatter: 0.03, glide: -14, attack: 0.002, release: 0.16, gain: 0.05 },
    ],
  },
  cues: {
    click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['G4', 'B4', 'D5', 'F#5'], glide: 2, attack: 0.05, release: 0.8, gain: 0.2 }] },
    send: { reverb: 0.4, layers: [{ wave: 'pink', attack: 0.06, release: 0.35, gain: 0.26, filter: { type: 'bandpass', hz: 700, to: 2100 } }] },
    done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['G3', 'D4', 'B4'], step: 0.16, attack: 0.04, release: 1.1, gain: 0.18 }] },
    ask: { reverb: 0.35, layers: [{ wave: 'sine', notes: ['D4', 0, 'F#4'], step: 0.13, glide: 1, attack: 0.012, release: 0.28, gain: 0.32 }] },
    error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['G3'], glide: -5, attack: 0.012, release: 0.7, gain: 0.32 }] },
  },
}

/** Crickets, dry leaves, and a fire behind the glass. */
export const Y2K_AUTUMN_SOUND: Sound = {
  ambience: {
    reverb: 0.2,
    layers: [
      { wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 700, to: 1300 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'crackle', drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 1500 } },
      { wave: 'triangle', notes: [3900, 3900, 4050], scatter: 0.25, attack: 0.01, release: 0.05, gain: 0.018 },
    ],
  },
  cues: {
    click: { reverb: 0.15, layers: [{ wave: 'white', attack: 0.015, release: 0.24, gain: 0.26, filter: { type: 'bandpass', hz: 3000, to: 1500 } }] },
    send: { reverb: 0.2, layers: [{ wave: 'square', notes: ['D4', 'A4'], step: 0.07, attack: 0.003, release: 0.09, gain: 0.08, filter: { type: 'lowpass', hz: 1900 } }] },
    done: { reverb: 0.35, layers: [{ wave: 'square', notes: ['D4', 'F#4', 'A4', 'D5'], step: 0.1, attack: 0.003, release: 0.24, gain: 0.08, filter: { type: 'lowpass', hz: 2000 } }] },
    ask: { reverb: 0.15, layers: [{ wave: 'triangle', notes: [240, 0, 240], step: 0.1, glide: -5, attack: 0.002, release: 0.07, gain: 0.46 }] },
    error: { reverb: 0.2, layers: [{ wave: 'square', notes: ['D4', 'G#3'], step: 0.12, attack: 0.003, release: 0.2, gain: 0.11, filter: { type: 'lowpass', hz: 1000 } }] },
  },
}

/** Late afternoon in the yard: warm air, the station's hum a long way off, a ship going over; a platform chime when one docks. */
export const STATION_07_SOUND: Sound = {
  ambience: {
    reverb: 0.4,
    layers: [
      { wave: 'pink', drone: true, gain: 0.13, filter: { type: 'bandpass', hz: 520, to: 860 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'sine', notes: ['D2', 'A2'], drone: true, gain: 0.12, tremolo: { hz: 0.125, depth: 0.4 } },
      { wave: 'sine', notes: ['A3', 'D4'], scatter: 0.02, glide: -3, attack: 0.9, release: 1.2, gain: 0.05 },
    ],
  },
  cues: {
    click: { reverb: 0.1, layers: [{ wave: 'white', attack: 0.015, release: 0.13, gain: 0.26, filter: { type: 'bandpass', hz: 1500, to: 2900 } }] },
    send: { reverb: 0.2, layers: [{ wave: 'pink', attack: 0.04, release: 0.26, gain: 0.3, filter: { type: 'bandpass', hz: 700, to: 1500 } }] },
    done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D4', 'F#4', 'A4', 'D5'], step: 0.17, attack: 0.008, release: 0.7, gain: 0.2 }] },
    ask: { reverb: 0.35, layers: [{ wave: 'sine', notes: ['A4', 0, 'F#4'], step: 0.14, attack: 0.008, release: 0.35, gain: 0.28 }] },
    error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['D3', 'G#2'], step: 0.14, attack: 0.006, release: 0.35, gain: 0.34 }] },
  },
}

/** A soft synth pad out of a 2000 media player, with a slow shine over it; cues that slide like liquid. */
export const LIQUID_CHROME_SOUND: Sound = {
  ambience: {
    reverb: 0.5,
    layers: [
      { wave: 'triangle', notes: ['E2', 'B2', 'F#3'], drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 420 }, tremolo: { hz: 0.125, depth: 0.4 } },
      { wave: 'pink', drone: true, gain: 0.06, filter: { type: 'bandpass', hz: 1900, to: 3100 }, tremolo: { hz: 0.0625, depth: 0.6 } },
      { wave: 'sine', notes: ['B4', 'E5', 'F#5', 'G#5'], scatter: 0.06, glide: 2, attack: 0.08, release: 1.2, gain: 0.05 },
    ],
  },
  cues: {
    click: { reverb: 0.25, layers: [{ wave: 'sine', notes: [260, 310, 370], glide: 12, attack: 0.004, release: 0.13, gain: 0.34 }] },
    send: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['E4', 'B4'], step: 0.07, glide: 5, attack: 0.006, release: 0.18, gain: 0.24 }] },
    done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'B4', 'G#4', 'E4'], step: 0.09, glide: -2, attack: 0.006, release: 0.7, gain: 0.2 }] },
    ask: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['B4', 0, 'E5'], step: 0.11, glide: 2, attack: 0.006, release: 0.28, gain: 0.3 }] },
    error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['E3'], glide: -9, attack: 0.004, release: 0.45, gain: 0.36 }] },
  },
}

/** A stone hall: its air, a pipe held very low, and glass that rings now and then. */
export const STAINED_GLASS_SOUND: Sound = {
  ambience: {
    reverb: 0.6,
    layers: [
      { wave: 'brown', drone: true, gain: 0.18, filter: { type: 'lowpass', hz: 200 }, tremolo: { hz: 0.0625, depth: 0.3 } },
      { wave: 'triangle', notes: ['D3', 'A3'], drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 520 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'sine', notes: ['D5', 'F#5', 'A5', 'B5', 'D6'], scatter: 0.04, attack: 0.01, release: 1.2, gain: 0.045 },
    ],
  },
  cues: {
    click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'E5', 'F#5', 'A5', 'B5'], attack: 0.003, release: 0.5, gain: 0.2 }, { wave: 'triangle', notes: ['D6', 'E6', 'F#6', 'A6', 'B6'], attack: 0.002, release: 0.12, gain: 0.06 }] },
    send: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A4', 'D5'], step: 0.09, attack: 0.008, release: 0.3, gain: 0.2 }] },
    done: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['D4', 'F#4', 'A4'], step: 0.16, attack: 0.02, release: 1.1, gain: 0.18 }] },
    ask: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['A3', 0, 'D4'], step: 0.13, attack: 0.012, release: 0.24, gain: 0.32, filter: { type: 'lowpass', hz: 1300 } }] },
    error: { reverb: 0.45, layers: [{ wave: 'triangle', notes: ['D3'], glide: -3, attack: 0.01, release: 0.8, gain: 0.32, filter: { type: 'lowpass', hz: 620 } }] },
  },
}

/** A clockmaker's room at night: soft ticks out of step, a low hum of the case, and a small bell far off. */
export const BRASS_ORRERY_SOUND: Sound = {
  ambience: {
    reverb: 0.25,
    layers: [
      { wave: 'brown', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 180 }, tremolo: { hz: 0.0625, depth: 0.3 } },
      { wave: 'triangle', notes: [1180, 1320, 1470], scatter: 0.5, glide: -5, attack: 0.002, release: 0.022, gain: 0.05 },
      { wave: 'sine', notes: ['E5', 'G5', 'B5'], scatter: 0.025, attack: 0.004, release: 1.2, gain: 0.04 },
    ],
  },
  cues: {
    click: { reverb: 0.2, layers: [{ wave: 'triangle', notes: [640, 720, 810, 720, 640], step: 0.05, glide: -6, attack: 0.002, release: 0.035, gain: 0.26 }, { wave: 'white', attack: 0.002, release: 0.02, gain: 0.08, filter: { type: 'bandpass', hz: 3400 } }] },
    send: { reverb: 0.2, layers: [{ wave: 'triangle', notes: [880, 1100], step: 0.07, glide: -4, attack: 0.002, release: 0.04, gain: 0.24 }] },
    done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['E5', 'B4'], step: 0.24, attack: 0.004, release: 1, gain: 0.17 }, { wave: 'sine', notes: ['E6', 'B5'], step: 0.24, attack: 0.003, release: 0.35, gain: 0.045 }] },
    ask: { reverb: 0.2, layers: [{ wave: 'triangle', notes: [520, 0, 520], step: 0.12, glide: -5, attack: 0.002, release: 0.06, gain: 0.42 }] },
    error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: [210], glide: -8, attack: 0.003, release: 0.4, gain: 0.4 }] },
  },
}

/** A courtyard on a festival night: air through paper, a wind bell now and then, and a string plucked far off. */
export const PAPER_LANTERN_SOUND: Sound = {
  ambience: {
    reverb: 0.4,
    layers: [
      { wave: 'pink', drone: true, gain: 0.18, filter: { type: 'bandpass', hz: 480, to: 820 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'white', scatter: 0.1, attack: 0.03, release: 0.14, gain: 0.035, filter: { type: 'bandpass', hz: 2600, to: 3500 } },
      { wave: 'sine', notes: ['A5', 'C6', 'D6', 'E6'], scatter: 0.035, attack: 0.003, release: 1.1, gain: 0.04 },
      { wave: 'triangle', notes: ['A3', 'C4', 'D4', 'E4', 'G4'], scatter: 0.05, glide: -0.3, attack: 0.004, release: 1, gain: 0.08, filter: { type: 'lowpass', hz: 1400 } },
    ],
  },
  cues: {
    click: { reverb: 0.25, layers: [{ wave: 'white', attack: 0.012, release: 0.15, gain: 0.2, filter: { type: 'bandpass', hz: 1800, to: 3600 } }, { wave: 'triangle', notes: ['A4', 'C5', 'D5', 'E5', 'G5'], attack: 0.003, release: 0.35, gain: 0.13, filter: { type: 'lowpass', hz: 2000 } }] },
    send: { reverb: 0.2, layers: [{ wave: 'white', attack: 0.03, release: 0.2, gain: 0.2, filter: { type: 'bandpass', hz: 1500, to: 3100 } }] },
    done: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['A3', 'E4', 'A4'], step: 0.15, attack: 0.004, release: 0.9, gain: 0.18, filter: { type: 'lowpass', hz: 1900 } }] },
    ask: { reverb: 0.25, layers: [{ wave: 'triangle', notes: ['D4', 'D4'], step: 0.15, attack: 0.003, release: 0.2, gain: 0.34, filter: { type: 'lowpass', hz: 1500 } }] },
    error: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['A2'], glide: -3, attack: 0.004, release: 0.7, gain: 0.34, filter: { type: 'lowpass', hz: 700 } }] },
  },
}

/** A sleeping car: the rumble of the wheels, air along the window, and a joint in the rail now and then. */
export const NIGHT_TRAIN_SOUND: Sound = {
  ambience: {
    reverb: 0.15,
    layers: [
      { wave: 'brown', drone: true, gain: 0.42, filter: { type: 'lowpass', hz: 150, to: 210 }, tremolo: { hz: 0.1875, depth: 0.3 } },
      { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 700, to: 1100 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'triangle', notes: [92, 104], scatter: 0.35, glide: -5, attack: 0.003, release: 0.07, gain: 0.13, filter: { type: 'lowpass', hz: 420 } },
    ],
  },
  cues: {
    click: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['D4', 'E4', 'F4', 'G4', 'A4'], glide: -0.6, attack: 0.09, release: 0.8, gain: 0.13, filter: { type: 'lowpass', hz: 1300 } }, { wave: 'pink', attack: 0.06, release: 0.7, gain: 0.16, filter: { type: 'bandpass', hz: 1500, to: 800 } }] },
    send: { reverb: 0.15, layers: [{ wave: 'triangle', notes: [120, 105], step: 0.11, glide: -5, attack: 0.002, release: 0.07, gain: 0.38 }] },
    done: { reverb: 0.45, layers: [{ wave: 'sine', notes: ['G4', 'E4', 'C4'], step: 0.22, attack: 0.008, release: 0.9, gain: 0.17 }] },
    ask: { reverb: 0.25, layers: [{ wave: 'sine', notes: ['A4', 0, 'A4'], step: 0.14, attack: 0.005, release: 0.2, gain: 0.26 }] },
    error: { reverb: 0.25, layers: [{ wave: 'brown', attack: 0.04, release: 0.9, gain: 0.5, filter: { type: 'lowpass', hz: 260 } }] },
  },
}

/** High ground on a clear day: wind over a ridge, a little water, and a far-off note. */
export const LIVING_ATLAS_SOUND: Sound = {
  ambience: {
    reverb: 0.3,
    layers: [
      { wave: 'pink', drone: true, gain: 0.2, filter: { type: 'bandpass', hz: 360, to: 680 }, tremolo: { hz: 0.0625, depth: 0.55 } },
      { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 2100, to: 2900 }, tremolo: { hz: 0.125, depth: 0.4 } },
      { wave: 'triangle', notes: ['G4', 'A4', 'C5', 'D5', 'E5'], scatter: 0.04, attack: 0.03, release: 1.1, gain: 0.055, filter: { type: 'lowpass', hz: 1600 } },
    ],
  },
  cues: {
    click: { reverb: 0.2, layers: [{ wave: 'pink', attack: 0.03, release: 0.4, gain: 0.24, filter: { type: 'bandpass', hz: 2400, to: 1400 } }, { wave: 'sine', notes: [720, 830, 950, 1080, 1210], glide: 6, attack: 0.003, release: 0.08, gain: 0.2 }] },
    send: { reverb: 0.1, layers: [{ wave: 'white', attack: 0.03, release: 0.18, gain: 0.2, filter: { type: 'bandpass', hz: 1700, to: 3000 } }] },
    done: { reverb: 0.3, layers: [{ wave: 'triangle', notes: ['G4', 'C5', 'E5'], step: 0.12, attack: 0.005, release: 0.6, gain: 0.15 }, { wave: 'triangle', notes: [190], glide: -6, attack: 0.002, release: 0.08, gain: 0.3 }] },
    ask: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['C4', 0, 'E4'], step: 0.13, attack: 0.004, release: 0.2, gain: 0.32 }] },
    error: { reverb: 0.25, layers: [{ wave: 'triangle', notes: [150], glide: -6, attack: 0.003, release: 0.4, gain: 0.4 }] },
  },
}

/** A room where someone sews: its air, thread drawn through cloth now and then, and a zither a long way off. */
export const SILK_EMBROIDERY_SOUND: Sound = {
  ambience: {
    reverb: 0.3,
    layers: [
      { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 540, to: 820 }, tremolo: { hz: 0.0625, depth: 0.4 } },
      { wave: 'white', scatter: 0.1, attack: 0.08, release: 0.16, gain: 0.035, filter: { type: 'bandpass', hz: 3100, to: 4300 } },
      { wave: 'triangle', notes: ['D4', 'E4', 'G4', 'A4', 'B4', 'D5'], scatter: 0.055, glide: -0.3, attack: 0.003, release: 1, gain: 0.08, filter: { type: 'lowpass', hz: 1700 } },
    ],
  },
  cues: {
    click: { reverb: 0.15, layers: [{ wave: 'triangle', notes: [150, 168, 188], glide: -6, attack: 0.003, release: 0.1, gain: 0.34 }, { wave: 'white', attack: 0.01, release: 0.09, gain: 0.1, filter: { type: 'bandpass', hz: 2600 } }] },
    send: { reverb: 0.1, layers: [{ wave: 'white', attack: 0.07, release: 0.18, gain: 0.18, filter: { type: 'bandpass', hz: 2500, to: 4200 } }] },
    done: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['D4', 'A4', 'D5'], step: 0.13, attack: 0.003, release: 0.8, gain: 0.18, filter: { type: 'lowpass', hz: 2100 } }] },
    ask: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['G4', 'G4'], step: 0.15, attack: 0.003, release: 0.18, gain: 0.32, filter: { type: 'lowpass', hz: 1700 } }] },
    error: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['D3'], glide: -4, attack: 0.003, release: 0.4, gain: 0.36, filter: { type: 'lowpass', hz: 800 } }] },
  },
}

/** A quiet laboratory: clean air, and tones as if a wet finger went round the rim of a glass. */
export const PRISM_SOUND: Sound = {
  ambience: {
    reverb: 0.5,
    layers: [
      { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 900, to: 1500 }, tremolo: { hz: 0.0625, depth: 0.5 } },
      { wave: 'sine', notes: ['A3', 'E4'], drone: true, gain: 0.05, tremolo: { hz: 0.125, depth: 0.6 } },
      { wave: 'sine', notes: ['A4', 'B4', 'C#5', 'E5', 'F#5', 'A5'], scatter: 0.07, attack: 0.25, release: 1.2, gain: 0.05 },
    ],
  },
  cues: {
    click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['E5', 'F#5', 'A5', 'B5', 'C#6'], attack: 0.002, release: 0.4, gain: 0.2 }, { wave: 'sine', notes: ['B6', 'C#7', 'E7', 'F#7', 'G#7'], attack: 0.002, release: 0.08, gain: 0.05 }] },
    send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['A4', 'E5'], step: 0.07, glide: 2, attack: 0.01, release: 0.25, gain: 0.2 }] },
    done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['A4', 'C#5', 'E5', 'A5'], step: 0.09, attack: 0.01, release: 0.8, gain: 0.14 }] },
    ask: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E4', 0, 'B4'], step: 0.13, attack: 0.012, release: 0.25, gain: 0.3 }] },
    error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['A3'], glide: -6, attack: 0.006, release: 0.5, gain: 0.34 }] },
  },
}

/** A gale heard from the cliff: surf that comes and goes, wind, and a buoy's bell a long way out. */
export const STORM_LIGHT_SOUND: Sound = {
  ambience: {
    reverb: 0.3,
    layers: [
      { wave: 'brown', drone: true, gain: 0.42, filter: { type: 'lowpass', hz: 260, to: 480 }, tremolo: { hz: 0.125, depth: 0.55 } },
      { wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 480, to: 1050 }, tremolo: { hz: 0.0625, depth: 0.6 } },
      { wave: 'white', drone: true, gain: 0.035, filter: { type: 'highpass', hz: 4600 }, tremolo: { hz: 0.1875, depth: 0.4 } },
      { wave: 'sine', notes: ['E4', 'E4', 'G4'], scatter: 0.03, attack: 0.004, release: 1.2, gain: 0.05 },
    ],
  },
  cues: {
    click: { reverb: 0.35, layers: [{ wave: 'brown', attack: 0.12, release: 0.9, gain: 0.55, filter: { type: 'lowpass', hz: 300, to: 900 } }, { wave: 'white', attack: 0.25, release: 0.6, gain: 0.08, filter: { type: 'bandpass', hz: 2600, to: 1500 } }] },
    send: { reverb: 0.3, layers: [{ wave: 'pink', attack: 0.05, release: 0.35, gain: 0.28, filter: { type: 'bandpass', hz: 600, to: 1500 } }] },
    done: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['E3', 'B3'], attack: 0.07, release: 1, gain: 0.2, filter: { type: 'lowpass', hz: 700 } }, { wave: 'sine', notes: ['E5'], attack: 0.004, release: 0.9, gain: 0.08 }] },
    ask: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['B4', 0, 'B4'], step: 0.14, attack: 0.004, release: 0.24, gain: 0.28 }] },
    error: { reverb: 0.35, layers: [{ wave: 'triangle', notes: ['E2'], glide: -2, attack: 0.05, release: 0.9, gain: 0.36, filter: { type: 'lowpass', hz: 420 } }] },
  },
}
