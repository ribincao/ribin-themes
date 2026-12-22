// The live scenes: shaders that answer the pointer and Claude's own work, each with a sound and colors of its own.
// Their stills, thumbnails and colors are built by tools/live/build.mjs from the shaders.
import type { Theme } from '../themes'
import { LIVE_COLORS } from './colors'
import { still as eventHorizonStill } from './event-horizon/still'
import { still as inkMountainsStill } from './ink-mountains/still'
import { still as rainOnGlassStill } from './rain-on-glass/still'
import { still as skyLanternsStill } from './sky-lanterns/still'
import { EVENT_HORIZON_SOUND, INK_MOUNTAINS_SOUND, RAIN_ON_GLASS_SOUND, SKY_LANTERNS_SOUND } from './sounds'

export const LIVE_THEMES: Theme[] = [
  {
    id: 'event-horizon',
    title: 'Event Horizon',
    blurb: 'A black hole that bends real light paths. Move to look around it, press to drop gas in; work feeds the disk.',
    window: 'dark',
    glass: { blur: 3, tint: '#08070d', opacity: 0.42 },
    scene: eventHorizonStill,
    shader: 'event-horizon',
    ground: 'dark',
    sound: EVENT_HORIZON_SOUND,
    colors: LIVE_COLORS['event-horizon'],
  },
  {
    id: 'rain-on-glass',
    title: 'Rain on Glass',
    blurb: 'Taipei through a wet window. Wipe the mist with the pointer; it rains harder while Claude works.',
    window: 'dark',
    glass: { blur: 3, tint: '#0b0d1a', opacity: 0.42 },
    scene: rainOnGlassStill,
    shader: 'rain-on-glass',
    ground: 'dark',
    sound: RAIN_ON_GLASS_SOUND,
    colors: LIVE_COLORS['rain-on-glass'],
  },
  {
    id: 'ink-mountains',
    title: 'Ink Mountains',
    blurb: 'A scroll in wet ink that runs under the pointer and settles. Each finished turn opens a plum blossom.',
    window: 'light',
    glass: { blur: 2, tint: '#f7f1e3', opacity: 0.42 },
    scene: inkMountainsStill,
    shader: 'ink-mountains',
    ground: 'light',
    sound: INK_MOUNTAINS_SOUND,
    colors: LIVE_COLORS['ink-mountains'],
  },
  {
    id: 'sky-lanterns',
    title: 'Sky Lanterns',
    blurb: 'Pingxi on festival night. Press to let a lantern go; three more rise when Claude finishes a turn.',
    window: 'dark',
    glass: { blur: 3, tint: '#0d0a16', opacity: 0.42 },
    scene: skyLanternsStill,
    shader: 'sky-lanterns',
    ground: 'dark',
    sound: SKY_LANTERNS_SOUND,
    colors: LIVE_COLORS['sky-lanterns'],
  },
]
