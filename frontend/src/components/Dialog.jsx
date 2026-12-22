// Website-styled dialog boxes in place of the browser's alert / confirm / prompt.
//   await dialog.confirm({ title, message, okText, tone: 'danger' })   → true / false
//   await dialog.prompt({ title, message, label, defaultValue })      → text / null
//   await dialog.alert({ title, message })                           → true
// <DialogHost /> is mounted once in main.jsx.
import { useEffect, useRef, useState } from 'react'
import Icon from './Icons.jsx'

let show = null
const queue = []

function open(opts) {
  return new Promise((resolve) => {
    const d = { ...opts, resolve }
    if (show) show(d)
    else queue.push(d)
  })
}

export const dialog = {
  confirm: (o) => open({ kind: 'confirm', ...o }),
  prompt: (o) => open({ kind: 'prompt', ...o }),
  alert: (o) => open({ kind: 'alert', ...o }),
}

const ICONS = { danger: 'close', warning: 'clock', success: 'check', info: 'file' }

export function DialogHost() {
  const [d, setD] = useState(null)
  const [text, setText] = useState('')
  const okRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    show = (next) => setD((cur) => { if (cur) { queue.push(next); return cur } return next })
    if (queue.length) setD(queue.shift())
    return () => { show = null }
  }, [])

  useEffect(() => {
    if (!d) return
    setText(d.defaultValue ?? '')
    const t = setTimeout(() => (d.kind === 'prompt' ? inputRef.current?.select() : okRef.current?.focus()), 30)
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(false) } }
    window.addEventListener('keydown', onKey)
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey) }
  }, [d])

  if (!d) return null
  const tone = d.tone || (d.kind === 'alert' ? 'info' : 'warning')

  function finish(ok) {
    const cur = d
    const value = cur.kind === 'prompt' ? (ok ? text : null) : cur.kind === 'alert' ? true : ok
    setD(queue.length ? queue.shift() : null)
    cur.resolve(value)
  }

  return (
    <div className="dlg-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) finish(false) }}>
      <form className={`dlg dlg--${tone}`} role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-msg"
        onSubmit={(e) => { e.preventDefault(); finish(true) }}>
        <span className="dlg__icon" aria-hidden="true"><Icon name={ICONS[tone] || 'file'} size={22} strokeWidth={2.4} /></span>
        <h2 id="dlg-title">{d.title}</h2>
        {d.message && <p id="dlg-msg" className="dlg__msg">{d.message}</p>}
        {d.kind === 'prompt' && (
          <label className="field dlg__field">
            {d.label && <span>{d.label}</span>}
            <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} placeholder={d.placeholder} maxLength={d.maxLength || 200} />
          </label>
        )}
        <div className="dlg__btns">
          {d.kind !== 'alert' && <button type="button" className="btn btn--neutral" onClick={() => finish(false)}>{d.cancelText || 'Cancel'}</button>}
          <button ref={okRef} type="submit" className={`btn ${tone === 'danger' ? 'btn--danger' : tone === 'success' ? 'btn--green' : 'btn--blue'}`}>{d.okText || 'OK'}</button>
        </div>
      </form>
    </div>
  )
}
