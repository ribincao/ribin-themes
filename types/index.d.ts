export type ThemeChoice = {
  /** The theme this session shows, by its own choice or its project's; absent, none. */
  applied?: string
  /**
   * Whose choice `applied` is: this session's own, or its project's. A session's own choice stays
   * at every later start; any other follows the project. Absent in a choice kept before this was.
   */
  scope?: 'session' | 'project'
  /** A theme shown for a look only, until it is applied or the look ends. */
  preview?: string
  /** The card shows above the prompt: the surface draws no placed rows yet. */
  cardInBand?: boolean
  /** The placed card was put away: the hook that draws it passes until the command shows it again. */
  cardAway?: boolean
  /** ribin-themes: the /my-themes thumbnail picker shows above the prompt. */
  gallery?: boolean
}

/** ribin-themes: what Claude is doing, as the live scenes see it. Nothing of what is said. */
export type Pulse = {
  /** A turn runs. */
  busy: boolean
  /** Claude waits on the person: a permission, a question. */
  asks: boolean
  /** How many turns Claude has finished, from 0 to 15 and round again. */
  turns: number
}

declare module 'claude-code' {
  interface PluginState {
    'ribin-themes': { choice: Shaped<ThemeChoice>; pulse: Shaped<Pulse> }
  }
}
