// Small messages that slide in at the top right and go away by themselves.
//   toast({ title: 'Welcome back, Priya!', text: 'You are signed in.', tone: 'success', avatar: 'P' })
import { useEffect, useState } from 'react'
import Icon from './Icons.jsx'

let push = null
export function toast(t) { push?.({ id: Date.now() + Math.random(), tone: 'success', ms: 4000, ...t }) }

export function ToastHost() {
  const [list, setList] = useState([])
  useEffect(() => { push = (t) => setList((l) => [...l, t]); return () => { push = null } }, [])
  const drop = (id) => setList((l) => l.filter((t) => t.id !== id))
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => <Toast key={t.id} t={t} onDone={() => drop(t.id)} />)}
    </div>
  )
}

function Toast({ t, onDone }) {
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    const a = setTimeout(() => setLeaving(true), t.ms)
    const b = setTimeout(onDone, t.ms + 300)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [])
  return (
    <div className={`toast toast--${t.tone}${leaving ? ' is-leaving' : ''}`} role="status">
      {t.avatar ? <span className="toast__avatar">{t.avatar}</span> : <span className="toast__icon"><Icon name="check" size={16} strokeWidth={2.6} /></span>}
      <div><strong>{t.title}</strong>{t.text && <p>{t.text}</p>}</div>
      <button className="toast__x" aria-label="Close" onClick={() => { setLeaving(true); setTimeout(onDone, 250) }}><Icon name="close" size={14} /></button>
      <span className="toast__bar" style={{ animationDuration: `${t.ms}ms` }} />
    </div>
  )
}
