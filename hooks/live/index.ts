// The live scenes: shaders that answer the pointer and Claude's own work, each with a sound and colors of its own.
// Their stills, thumbnails and colors are built by tools/live/build.mjs from the shaders. The last five were plain
// pictures once and keep their old ids, so a project that chose one still has it.
import type { Theme } from '../themes'
import { LIVE_COLORS } from './colors'
import { still as eventHorizonStill } from './event-horizon/still'
import { still as inkMountainsStill } from './ink-mountains/still'
import { still as rainOnGlassStill } from './rain-on-glass/still'
import { still as skyLanternsStill } from './sky-lanterns/still'
import { still as zenGardenStill } from './zen-garden/still'
import { still as soapBubbleStill } from './soap-bubble/still'
import { still as corkboardStill } from './corkboard/still'
import { still as notebookStill } from './notebook/still'
import { still as y2kRiversideStill } from './y2k-riverside/still'
import { still as auroraStill } from './aurora/still'
import { still as y2kAutumnStill } from './y2k-autumn/still'
import {
  AURORA_SOUND,
  CORKBOARD_SOUND,
  EVENT_HORIZON_SOUND,
  INK_MOUNTAINS_SOUND,
  NOTEBOOK_SOUND,
  RAIN_ON_GLASS_SOUND,
  SKY_LANTERNS_SOUND,
  SOAP_BUBBLE_SOUND,
  Y2K_AUTUMN_SOUND,
  Y2K_RIVERSIDE_SOUND,
  ZEN_GARDEN_SOUND,
} from './sounds'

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
  {
    id: 'zen-garden',
    title: 'Zen Garden',
    blurb: 'A dry garden in low sun. Rake the sand with the pointer; Claude rakes it smooth as it works.',
    window: 'light',
    glass: { blur: 2, tint: '#f3ead8', opacity: 0.42 },
    scene: zenGardenStill,
    shader: 'zen-garden',
    ground: 'light',
    sound: ZEN_GARDEN_SOUND,
    colors: LIVE_COLORS['zen-garden'],
  },
  {
    id: 'soap-bubble',
    title: 'Soap Bubble',
    blurb: 'Thin film, real interference. Stir the colors with the pointer, press to blow a bubble.',
    window: 'dark',
    glass: { blur: 3, tint: '#0a0a12', opacity: 0.42 },
    scene: soapBubbleStill,
    shader: 'soap-bubble',
    ground: 'dark',
    sound: SOAP_BUBBLE_SOUND,
    colors: LIVE_COLORS['soap-bubble'],
  },
  {
    id: 'corkboard',
    title: 'Corkboard',
    blurb: 'A scrapbook board of real paper: cards swing from their pins, photographs move, and each turn lights a bulb.',
    window: 'light',
    glass: { blur: 2, tint: '#f3ecdc', opacity: 0.3 },
    scene: corkboardStill,
    shader: 'corkboard',
    ground: 'light',
    sound: CORKBOARD_SOUND,
    colors: LIVE_COLORS['corkboard'],
  },
  {
    id: 'notebook',
    title: 'Notebook',
    blurb: 'A page by a window. Draw on it in pencil or ink; Claude writes in the margin and keeps count of its turns.',
    window: 'light',
    glass: { blur: 2, tint: '#f6f4ee', opacity: 0.36 },
    scene: notebookStill,
    shader: 'notebook',
    ground: 'light',
    sound: NOTEBOOK_SOUND,
    colors: LIVE_COLORS['notebook'],
  },
  {
    id: 'y2k-riverside',
    title: 'Y2K Riverside Night',
    blurb: 'Pixel art that runs: a neon city in moving water, a boat, cars, and fireworks where you press.',
    window: 'dark',
    glass: { blur: 3, tint: '#0f0930', opacity: 0.42 },
    scene: y2kRiversideStill,
    shader: 'y2k-riverside',
    ground: 'dark',
    sound: Y2K_RIVERSIDE_SOUND,
    colors: LIVE_COLORS['y2k-riverside'],
  },
  {
    id: 'aurora',
    title: 'Aurora',
    blurb: 'Curtains of light over snowy peaks, a still lake and one lit cabin. The pointer draws them aside.',
    window: 'dark',
    glass: { blur: 3, tint: '#07111c', opacity: 0.42 },
    scene: auroraStill,
    shader: 'aurora',
    ground: 'dark',
    sound: AURORA_SOUND,
    colors: LIVE_COLORS['aurora'],
  },
  {
    id: 'y2k-autumn',
    title: 'Y2K Autumn Night',
    blurb: 'Pixel art in the wind: maple leaves you can blow about, a lantern on the pointer, a fire indoors.',
    window: 'dark',
    glass: { blur: 3, tint: '#140f1c', opacity: 0.46 },
    scene: y2kAutumnStill,
    shader: 'y2k-autumn',
    ground: 'dark',
    sound: Y2K_AUTUMN_SOUND,
    colors: LIVE_COLORS['y2k-autumn'],
  },
]
