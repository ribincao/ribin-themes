// A stand-in for the app's window, laid over a scene: shared by the GIFs and the docs/live page. A mock, not the app.
const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`

/** The colors a scene's window takes, as CSS variables. */
export const varsOf = s => {
  const dark = s.window === 'dark'
  return `--ink:${s.gray['text-primary']};--soft:${s.gray['text-secondary']};--muted:${s.gray['text-muted']};--accent:${s.roles.accent};--done:${s.roles.success};--ask:${s.roles.warning};--line:${dark ? 'rgba(255,255,255,.12)' : 'rgba(40,30,20,.14)'};--fill:${dark ? 'rgba(255,255,255,.1)' : 'rgba(40,30,20,.07)'};--glass:${rgba(s.glass.tint, 0.62)};--back:${s.gray['surface-0']}`
}
export const MOCK_CSS = `
.win,.win *{box-sizing:border-box}.win{position:absolute;inset:0;color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;pointer-events:none}
.pane{position:absolute;background:var(--glass);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid var(--line);border-radius:14px}
.chat{left:50%;width:min(620px,calc(100% - 32px));transform:translateX(-50%);bottom:104px;padding:18px 22px;display:flex;flex-direction:column;gap:12px}
.me{align-self:flex-end;max-width:80%;padding:7px 13px;border-radius:13px;background:var(--fill)}
.row{display:flex;align-items:center;gap:10px;color:var(--soft)}
.row i{width:9px;height:9px;border-radius:50%;background:var(--accent);flex:none}
.row.done i{background:var(--done)}.row.ask i{background:var(--ask)}
.box{left:50%;width:min(620px,calc(100% - 32px));transform:translateX(-50%);bottom:24px;height:64px;padding:19px 20px;color:var(--muted)}`
/** What the chat says in each state. */
export const SAYS = {
  idle: { cls: 'done', text: 'Ready when you are.' },
  busy: { cls: '', text: 'Claude is working…' },
  asks: { cls: 'ask', text: 'Claude is waiting for your answer.' },
  done: { cls: 'done', text: 'Done. The test passes ten times in a row now.' },
}
export const MOCK_HTML = `<div class="win"><div class="pane chat"><div class="me">Fix the flaky login test</div><div class="row" id="row"><i></i><span id="say"></span></div></div><div class="pane box">Reply…</div></div>`
