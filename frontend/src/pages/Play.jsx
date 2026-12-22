// Extra feature: a demo "software window". Opening it starts a usage session; closing it ends the session.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icons.jsx'
import { api, API_URL, fmtDate } from '../api.js'
import { useAuth } from '../auth.jsx'
import { NeedLogin, Spinner } from '../components/StoreBits.jsx'
import { useLive } from '../live.js'

const ENDED = {
  REPLACED: ['Opened somewhere else', 'This software was opened on another device or browser, so it was closed here. Only one place at a time is allowed.'],
  REOPENED: ['Opened in another tab', 'You opened this software again in another tab of this browser, so this window was closed.'],
  REVOKED: ['Licence revoked', 'An administrator revoked your licence key, so the software was closed.'],
  EXPIRED: ['Licence expired', 'Your licence expired, so the software was closed.'],
  TIMEOUT: ['Session timed out', 'The connection was lost for too long. Open the software again to continue.'],
  CLOSED: ['Software closed', 'You closed the software.'],
  UNKNOWN: ['Session not found', 'Open the software again.'],
}
// A random id for this browser, so re-opening here (reload, second tab, quick re-open) is never "somewhere else"
const clientId = (() => {
  try {
    let id = localStorage.getItem('sb-device')
    if (!id) { id = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)); localStorage.setItem('sb-device', id) }
    return id
  } catch { return null }
})()
const timeOnly = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })

export default function Play() {
  const { slug } = useParams()
  const { user, ready } = useAuth()
  const nav = useNavigate()
  const [state, setState] = useState({ phase: 'loading' })
  const session = useRef(null)
  const pendingEnd = useRef(null)
  const starting = useRef(false) // stops a second "open" while the first is still on its way

  const endSession = (useBeacon) => {
    const s = session.current
    if (!s) return
    session.current = null
    const payload = JSON.stringify({ token: s.token })
    if (useBeacon && navigator.sendBeacon) navigator.sendBeacon(`${API_URL}/api/sessions/end`, new Blob([payload], { type: 'text/plain' }))
    else fetch(`${API_URL}/api/sessions/end`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: payload, keepalive: true }).catch(() => {})
  }

  const start = async (force = false) => {
    if (starting.current) return
    starting.current = true
    setState({ phase: 'loading' })
    try {
      const p = await api(`/products/${slug}`)
      const d = await api('/sessions/start', { method: 'POST', body: { productId: p.product.id, force, clientId } })
      session.current = d
      setState({ phase: 'open', data: d, lastBeat: Date.now() })
    } catch (e) {
      setState({ phase: e.code === 'IN_USE_ELSEWHERE' ? 'elsewhere' : 'error', error: e })
    } finally { starting.current = false }
  }

  useEffect(() => {
    if (!user) return
    // React StrictMode mounts twice in development: keep the same session instead of opening two
    if (pendingEnd.current) { clearTimeout(pendingEnd.current); pendingEnd.current = null }
    if (!session.current) start()
    const onHide = () => endSession(true)
    window.addEventListener('pagehide', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      pendingEnd.current = setTimeout(() => endSession(false), 250) // leaving the page = closing the software
    }
  }, [user?.id, slug])

  // Ask the server if this session is still allowed (heartbeat). Ends the window if not.
  const check = async () => {
    if (!session.current) return
    try {
      const r = await api('/sessions/heartbeat', { method: 'POST', body: { token: session.current.token } })
      if (r.status === 'ENDED') { session.current = null; setState({ phase: 'ended', reason: r.reason }) }
      else setState((s) => (s.phase === 'open' ? { ...s, lastBeat: Date.now() } : s))
    } catch { /* offline for a moment: keep trying */ }
  }

  // Regular heartbeat while open
  useEffect(() => {
    if (state.phase !== 'open') return
    const t = setInterval(check, (state.data.heartbeatSeconds || 30) * 1000)
    return () => clearInterval(t)
  }, [state.phase])

  // Close at the exact moment the key expires
  useEffect(() => {
    if (state.phase !== 'open') return
    const ms = new Date(state.data.key.expiresAt).getTime() - Date.now() + 500
    if (ms > 2 ** 31 - 1) return // more than ~24 days away: the heartbeat will catch it
    const t = setTimeout(check, Math.max(0, ms))
    return () => clearTimeout(t)
  }, [state.phase])

  // Revoked by an admin (or any key/usage change): check straight away instead of waiting for the heartbeat
  useLive(['keys', 'usage'], () => { if (session.current) check() })

  if (!ready) return <Spinner />
  if (!user) return <NeedLogin title="Log in to open your software" />

  const close = () => { endSession(false); setState({ phase: 'ended', reason: 'CLOSED' }) }

  if (state.phase === 'loading') return <section className="section"><div className="container"><Spinner label="Opening software…" /></div></section>

  if (state.phase === 'elsewhere') {
    const o = state.error.data.session
    return (
      <section className="section"><div className="container container--read play-msg">
        <Icon name="laptop" size={34} />
        <h1>Already open somewhere else</h1>
        <p>This software is open on <strong>{o?.device || 'another device'}</strong> (another browser) since {o ? timeOnly(o.startedAt) : '—'}. One place at a time is allowed.</p>
        <div className="hero__btns"><button className="btn btn--primary" onClick={() => start(true)}>Open here instead</button><Link to="/account" className="btn btn--outline">Back to my software</Link></div>
        <p className="fine">“Open here instead” closes it on the other device.</p>
      </div></section>
    )
  }
  if (state.phase === 'error') {
    return (
      <section className="section"><div className="container container--read play-msg">
        <Icon name="lock" size={34} />
        <h1>Can’t open this software</h1>
        <p>{state.error.message}</p>
        <div className="hero__btns"><Link to={`/software/${slug}#apply`} className="btn btn--primary">Apply a licence code</Link><Link to="/account" className="btn btn--outline">My software</Link></div>
      </div></section>
    )
  }
  if (state.phase === 'ended') {
    const [t, d] = ENDED[state.reason] || ENDED.CLOSED
    return (
      <section className="section"><div className="container container--read play-msg">
        <Icon name={state.reason === 'CLOSED' ? 'check' : 'clock'} size={34} />
        <h1>{t}</h1><p>{d}</p>
        <div className="hero__btns">{!['REVOKED', 'EXPIRED'].includes(state.reason) && <button className="btn btn--primary" onClick={() => start(state.reason === 'REPLACED')}>Open again</button>}<button className="btn btn--outline" onClick={() => nav('/account')}>My software</button></div>
      </div></section>
    )
  }

  const { data, lastBeat } = state
  return (
    <section className="play">
      <div className="container">
        <div className="play__window">
          <header className="play__bar">
            <img src={data.product.thumbnail} alt="" />
            <strong>{data.product.title}</strong>
            <span className="play__status"><span className="live-dot is-on" /> Licensed · opened {timeOnly(data.session.startedAt)}</span>
            <button className="btn btn--white btn--sm" onClick={close}><Icon name="close" size={14} /> Close software</button>
          </header>
          <div className="play__body">
            <p className="play__note">Demo software — real software delivery is outside this assignment. While this window is open your usage is recorded; closing it records the close time.</p>
            <div className="play__grid">
              {['Lesson 1', 'Lesson 2', 'Practice', 'Quiz', 'Worksheets', 'My progress'].map((t, i) => (
                <div key={t} className="play__tile" style={{ '--h': i * 40 }}><Icon name={['book', 'book', 'puzzle', 'bulb', 'file', 'chart'][i]} size={26} /><span>{t}</span></div>
              ))}
            </div>
            <p className="fine">Licence {data.key.code} · valid until {fmtDate(data.key.expiresAt)} · last signal to server {timeOnly(lastBeat)}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
