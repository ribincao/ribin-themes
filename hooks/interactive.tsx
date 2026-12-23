import type { ElementConstructor, RenderElement, ShaderProps } from 'claude-code'

import type { ShaderScene } from './themes'
import type { Pulse } from '../types'

/**
 * Lays a theme's shader over its still Svg. A theme with no shader gets the Svg back unchanged.
 *
 * A new scene needs its name in `ShaderScene` and a case of its own here: the type checker refuses a name with no case,
 * and where no checker ran such a theme shows its Svg alone.
 * Claude Code finds shader files by reading this source, and takes only a `module` written as a string in an element
 * named `Shader`: a path from a list, or a renamed parameter, leaves the Svg showing alone.
 */
export function overShader(
  Shader: ElementConstructor<ShaderProps> | undefined,
  shader: ShaderScene | undefined,
  still: RenderElement,
  pulse: Pulse,
): RenderElement {
  // A Claude Code from before shaders gives no Shader: the Svg is the whole scene.
  if (Shader === undefined || shader === undefined) {
    return still
  }

  switch (shader) {
    case 'duck-pond':
      return <Shader module="./scenes/duck-pond/scene.ts">{still}</Shader>
    case 'falling-sand':
      return <Shader module="./scenes/falling-sand/scene.ts">{still}</Shader>
    case 'field-lines':
      return <Shader module="./scenes/field-lines/scene.ts">{still}</Shader>
    case 'garden-beetles':
      return <Shader module="./scenes/garden-beetles/scene.ts">{still}</Shader>
    case 'koi-pond':
      return <Shader module="./scenes/koi-pond/scene.ts">{still}</Shader>
    case 'ripple-tank':
      return <Shader module="./scenes/ripple-tank/scene.ts">{still}</Shader>
    case 'sea-sparkle':
      return <Shader module="./scenes/sea-sparkle/scene.ts">{still}</Shader>
    case 'semicolony':
      return <Shader module="./scenes/semicolony/scene.ts">{still}</Shader>
    case 'star-chart':
      return <Shader module="./scenes/star-chart/scene.ts">{still}</Shader>
  }

  // ribin-themes: my live scenes, each fed what Claude is doing.
  const values = { busy: pulse.busy ? 1 : 0, asks: pulse.asks ? 1 : 0, turns: pulse.turns }

  switch (shader) {
    case 'event-horizon':
      return <Shader module="./live/event-horizon/scene.ts" values={values}>{still}</Shader>
    case 'rain-on-glass':
      return <Shader module="./live/rain-on-glass/scene.ts" values={values}>{still}</Shader>
    case 'ink-mountains':
      return <Shader module="./live/ink-mountains/scene.ts" values={values}>{still}</Shader>
    case 'sky-lanterns':
      return <Shader module="./live/sky-lanterns/scene.ts" values={values}>{still}</Shader>
    case 'zen-garden':
      return <Shader module="./live/zen-garden/scene.ts" values={values}>{still}</Shader>
    case 'soap-bubble':
      return <Shader module="./live/soap-bubble/scene.ts" values={values}>{still}</Shader>
    case 'station-07':
      return <Shader module="./live/station-07/scene.ts" values={values}>{still}</Shader>
    case 'liquid-chrome':
      return <Shader module="./live/liquid-chrome/scene.ts" values={values}>{still}</Shader>
    case 'stained-glass':
      return <Shader module="./live/stained-glass/scene.ts" values={values}>{still}</Shader>
    case 'corkboard':
      return <Shader module="./live/corkboard/scene.ts" values={values}>{still}</Shader>
    case 'notebook':
      return <Shader module="./live/notebook/scene.ts" values={values}>{still}</Shader>
    case 'y2k-riverside':
      return <Shader module="./live/y2k-riverside/scene.ts" values={values}>{still}</Shader>
    case 'aurora':
      return <Shader module="./live/aurora/scene.ts" values={values}>{still}</Shader>
    case 'y2k-autumn':
      return <Shader module="./live/y2k-autumn/scene.ts" values={values}>{still}</Shader>
    case 'brass-orrery':
      return <Shader module="./live/brass-orrery/scene.ts" values={values}>{still}</Shader>
    case 'paper-lantern':
      return <Shader module="./live/paper-lantern/scene.ts" values={values}>{still}</Shader>
    case 'night-train':
      return <Shader module="./live/night-train/scene.ts" values={values}>{still}</Shader>
    case 'living-atlas':
      return <Shader module="./live/living-atlas/scene.ts" values={values}>{still}</Shader>
    case 'silk-embroidery':
      return <Shader module="./live/silk-embroidery/scene.ts" values={values}>{still}</Shader>
    case 'prism':
      return <Shader module="./live/prism/scene.ts" values={values}>{still}</Shader>
    case 'storm-light':
      return <Shader module="./live/storm-light/scene.ts" values={values}>{still}</Shader>
  }

  // Reached only by a name with no case above, which the type checker refuses on this line.
  shader satisfies never

  return still
}
