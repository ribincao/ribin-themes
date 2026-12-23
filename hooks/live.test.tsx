// The live scenes: applied whole, followed by what Claude does, and never at the cost of a theme on an older engine.
import { expect, test } from 'claude-code/testing'

import { LIVE_THEMES } from './live'
import { LIVE_THUMBS } from './live/thumbs'
import { MY_THEMES } from './mine'
import { THEMES, sceneOf } from './themes'

type On = (event: string, hook: (...args: any[]) => unknown) => void

/** Stands for the engine beneath: a store, and a theme noun that keeps what it was given. */
function engine(on: any, refuse?: (args: any) => string | undefined): { sets: any[] } {
  const sets: any[] = []
  const kept = new Map<string, unknown>()
  const say = on as On

  say('command.register', () => ({ value: { command: 'x' } }))
  say('session.start', (_, e) => ({ cwd: e.cwd }))
  say('session.root', () => ({ value: '/p' }))
  say('session.cwd', () => ({ value: '/p' }))
  say('session.id', () => ({ value: 's1' }))
  say('session.repo', () => ({ value: null }))
  say('env.get', () => ({ value: undefined }))
  say('store.get', (_, e) => ({ value: kept.get(e.key) }))
  say('store.set', (_, e) => (kept.set(e.key, e.value), { value: undefined }))
  say('store.delete', (_, e) => (kept.delete(e.key), { value: undefined }))
  say('store.keys', () => ({ value: [...kept.keys()] }))
  say('ui.log', () => ({ value: undefined }))
  say('ui.toast', () => ({ value: undefined }))
  say('turn.start', (_, e) => ({ turnId: e.turnId }))
  say('turn.complete', () => ({ text: '' }))
  say('classic.PermissionRequest', () => ({}))
  say('classic.PostToolUse', () => ({}))
  say('theme.set', (_, e) => {
    const why = refuse?.(e)
    if (why !== undefined) throw new Error(why)
    sets.push(e)
    return { value: { isDrawn: true } }
  })

  return { sets }
}
const backdrop = (scene: string) =>
  ({ plugin: 'ribin-themes', component: 'Backdrop', requestId: 'b', surface: 'desktop', props: { plugin: 'ribin-themes', scene } }) as any

test('every live scene has a still that fits, a thumbnail, a sound and colors', async () => {
  expect(LIVE_THEMES.length).toBe(12)
  for (const theme of LIVE_THEMES) {
    expect(sceneOf(theme).length < 120_000).toBe(true)
    expect(LIVE_THUMBS[theme.id] !== undefined).toBe(true)
    expect(theme.sound !== undefined && theme.colors !== undefined && theme.shader !== undefined).toBe(true)
  }
  expect(new Set(THEMES.map(theme => theme.id)).size).toBe(THEMES.length)
})

test('applying one sets its backdrop, sound and colors together', async ($, on) => {
  const { sets } = engine(on)
  await $.session.start({ cwd: '/p', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'custom-theme', args: 'event-horizon' } as any)

  const set = sets.at(-1)
  expect(set.backdrop.scene).toBe('event-horizon')
  expect(set.overrideColorScheme).toBe('dark')
  expect(set.sound !== undefined && set.colors !== undefined).toBe(true)
})

test('an engine from before sound and colors still gets the scene', async ($, on) => {
  const { sets } = engine(on, e => (e.sound !== undefined ? 'does not know the attribute "sound"' : undefined))
  await $.session.start({ cwd: '/p', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'custom-theme', args: 'sky-lanterns' } as any)

  expect(sets.at(-1).backdrop.scene).toBe('sky-lanterns')
  expect(sets.at(-1).colors).toBe(undefined)
})

test('the scene follows a turn: busy, asking, done, and a stopped or a subagent turn is not counted', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/p', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount(backdrop('ink-mountains'))
  const values = async () => ((await ui.find({ type: 'Shader' })) as any)?.props.values

  expect(await values()).toEqual({ busy: 0, asks: 0, turns: 0 })
  await $.turn.start({ text: 'hi', turnId: 't1' } as any)
  expect(await values()).toEqual({ busy: 1, asks: 0, turns: 0 })
  await $.classic.PermissionRequest({ tool_name: 'Bash', tool_input: {} } as any)
  expect(await values()).toEqual({ busy: 1, asks: 1, turns: 0 })
  await $.classic.PostToolUse({ tool_name: 'Bash', tool_input: {}, tool_response: {}, tool_use_id: 'u' } as any)
  expect(await values()).toEqual({ busy: 1, asks: 0, turns: 0 })
  await $.turn.complete({ turnId: 'x', agentId: 'sub', reason: 'answer', text: '' } as any)
  expect(await values()).toEqual({ busy: 1, asks: 0, turns: 0 })
  await $.turn.complete({ turnId: 't1', reason: 'answer', text: '' } as any)
  expect(await values()).toEqual({ busy: 0, asks: 0, turns: 1 })
  await $.turn.start({ text: 'hi', turnId: 't2' } as any)
  await $.turn.complete({ turnId: 't2', reason: 'aborted', text: '' } as any)
  expect(await values()).toEqual({ busy: 0, asks: 0, turns: 1 })
  await ui.unmount()
})

test('the picker shows all nineteen, and a press applies one', async ($, on) => {
  const { sets } = engine(on)
  await $.session.start({ cwd: '/p', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'my-themes', args: '' } as any)
  const ui = await $.ui.mount({ plugin: 'ribin-themes', component: 'AbovePrompt', requestId: 'a', surface: 'desktop', props: {} } as any)

  for (const theme of [...LIVE_THEMES, ...MY_THEMES]) {
    expect((await ui.find({ key: `tile-btn-${theme.id}` })) !== undefined).toBe(true)
  }
  await ui.press({ key: 'tile-btn-rain-on-glass' })
  expect(sets.at(-1).backdrop.scene).toBe('rain-on-glass')
  // The original has an Aurora of its own: the tile must bring mine, which has a sound.
  await $.command.run({ command: 'my-themes', args: '' } as any)
  await ui.press({ key: 'tile-btn-aurora' })
  expect(sets.at(-1).backdrop.scene).toBe('aurora')
  expect(sets.at(-1).sound !== undefined).toBe(true)
  await ui.unmount()
})
