// A stand-in for the app's window, laid over a scene on the docs/live page. A mock, not the app.
const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`

/** The colors a scene's window takes, as CSS variables. */
export const varsOf = s => {
  const dark = s.window === 'dark'
  return `--ink:${s.gray['text-primary']};--soft:${s.gray['text-secondary']};--muted:${s.gray['text-muted']};--accent:${s.roles.accent};--done:${s.roles.success};--ask:${s.roles.warning};--line:${dark ? 'rgba(255,255,255,.12)' : 'rgba(40,30,20,.14)'};--fill:${dark ? 'rgba(255,255,255,.1)' : 'rgba(40,30,20,.07)'};--glass:${rgba(s.glass.tint, dark ? 0.52 : 0.58)};--back:${s.gray['surface-0']}`
}
export const MOCK_CSS = `
.pane{background:var(--glass);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid var(--line);border-radius:14px}
.chat{display:flex;flex-direction:column;min-height:0;overflow:hidden}
.bar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 18px;border-bottom:1px solid var(--line);font-size:14px}.bar b{font-weight:600}
.row{display:flex;align-items:center;gap:8px;color:var(--soft);font-size:13px}
.row i{width:8px;height:8px;border-radius:50%;background:var(--accent);flex:none}
.row.done i{background:var(--done)}.row.ask i{background:var(--ask)}
.log{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:18px;display:flex;flex-direction:column;gap:12px;scrollbar-width:none;pointer-events:auto;touch-action:pan-y}.log::-webkit-scrollbar{display:none}
.log>:first-child{margin-top:auto}.log>*{flex:none}
.you{align-self:flex-end;max-width:80%;padding:8px 14px;border-radius:14px;background:var(--fill)}.you:not(:first-child){margin-top:10px}
.log code{font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}.said code{padding:1px 5px;border-radius:5px;background:var(--fill)}
.said{text-wrap:pretty}
.tool{color:var(--soft);font-size:14px}.tool .head{display:flex;align-items:baseline;gap:8px;min-width:0}.tool b{color:var(--ink);font-weight:600}.tool code{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tool .out{margin-left:auto;padding-left:8px;flex:none;color:var(--muted);font-size:13px}.tool.on .out{color:var(--accent)}
.diff{margin-top:6px;padding:7px 0;border-radius:9px;background:var(--fill);overflow:hidden}.diff code{display:block;padding:0 12px;color:var(--soft)}.diff .add{color:var(--done)}.diff .cut{color:var(--muted);text-decoration:line-through}
.asks{padding:12px 14px;border:1px solid var(--ask);border-radius:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}.asks div{display:flex;gap:6px}
.write{flex:none;margin:0 12px 12px;padding:11px 12px 10px 14px;border:1px solid var(--line);border-radius:14px;background:var(--fill)}
.write p{color:var(--soft);font-size:14px}.acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;pointer-events:auto}`
/** What the bar over the chat says in each state. */
export const SAYS = {
  idle: { cls: 'done', text: 'Ready' },
  busy: { cls: '', text: 'Working' },
  asks: { cls: 'ask', text: 'Waiting for you' },
  done: { cls: 'done', text: 'Done' },
}
/** The turns the mock Claude takes, one after another and round again. A tool is its name, what it is given, what comes of it. */
export const TURNS = [
  {
    you: 'Fix the flaky login test',
    steps: [
      { say: 'I’ll run it a few times first, to see how it fails.' },
      { tool: ['Bash', 'npm test login -- --repeat 10', '2 of 10 failed'] },
      { tool: ['Read', 'src/session.ts', '84 lines'] },
      { say: 'The test reads the session before the cookie is saved.' },
      { tool: ['Edit', 'src/session.ts', '+1 −1'], diff: ['saveCookie(session)', 'await saveCookie(session)'] },
      { tool: ['Bash', 'npm test login -- --repeat 10', '10 of 10 passed'] },
      { say: 'Fixed. `signIn` now waits for the cookie, and the test passes ten times in a row.' },
    ],
  },
  {
    you: 'Show a loading state on the Save button',
    steps: [
      { say: 'Let me see how the form saves now.' },
      { tool: ['Grep', 'onSave', '3 files'] },
      { tool: ['Read', 'src/SaveButton.tsx', '31 lines'] },
      { tool: ['Edit', 'src/SaveButton.tsx', '+1 −1'], diff: ['<Button onPress={save}>Save</Button>', '<Button onPress={save} isBusy={isSaving}>Save</Button>'] },
      { tool: ['Bash', 'npm test SaveButton', '6 passed'] },
      { say: 'Done. The button shows a spinner while it saves, and a second press does nothing until it finishes.' },
    ],
  },
  {
    you: 'Why is the first page slow to load?',
    steps: [
      { say: 'I’ll measure it before guessing.' },
      { tool: ['Bash', 'npm run build -- --stats', '1.9 MB'] },
      { tool: ['Read', 'src/App.tsx', '112 lines'] },
      { say: 'The chart library is most of it, and only the Reports page uses it.' },
      { tool: ['Edit', 'src/App.tsx', '+1 −1'], diff: ["import Reports from './Reports'", "const Reports = lazy(() => import('./Reports'))"] },
      { tool: ['Bash', 'npm run build -- --stats', '640 KB'] },
      { say: 'The first page now loads 640 KB instead of 1.9 MB. Reports fetches its charts when you open it.' },
    ],
  },
]
