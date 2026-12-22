// Small UI pieces shared by the store, account pages and admin.
import { BookLoader } from './BookLoader.jsx'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icons.jsx'
import { api, fmtDate } from '../api.js'
import { useAuth } from '../auth.jsx'

const STATUS = {
  UNUSED: ['Unused', 'blue'], ACTIVATED: ['Activated', 'green'], EXPIRED: ['Expired', 'red'], REVOKED: ['Revoked', 'dark'],
  ACTIVE: ['Active', 'green'],
  PUBLISHED: ['Published', 'green'], DRAFT: ['Draft', 'gold'], HOLD: ['On hold', 'dark'],
  PAID: ['Paid', 'green'], PENDING: ['Awaiting payment', 'gold'], FAILED: ['Payment failed', 'red'], CANCELLED: ['Cancelled', 'dark'],
  ORDER: ['Purchase', 'blue'], MANUAL: ['Manual', 'gold'],
}
export function Badge({ status, children }) {
  const [label, tone] = STATUS[status] || [status, 'dark']
  return <span className={`badge badge--${tone}`}>{children || label}</span>
}

export function Stars({ rating, count, small }) {
  const full = Math.round(rating * 2) / 2
  return (
    <span className={`stars ${small ? 'stars--sm' : ''}`} aria-label={`Rated ${rating} out of 5${count != null ? ` from ${count} reviews` : ''}`}>
      <span className="stars__icons" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= full ? 'on' : i - 0.5 === full ? 'half' : ''}>★</span>)}
      </span>
      <strong>{Number(rating).toFixed(1)}</strong>
      {count != null && <span className="stars__count">({count.toLocaleString('en-IN')})</span>}
    </span>
  )
}

export function CopyKey({ value }) {
  const [done, setDone] = useState(false)
  const copy = () => { navigator.clipboard?.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500) }
  return (
    <span className="key">
      <code>{value}</code>
      <button type="button" onClick={copy} aria-label={`Copy key ${value}`}><Icon name={done ? 'check' : 'file'} size={14} />{done ? 'Copied' : 'Copy'}</button>
    </span>
  )
}

export function LoginForm({ initial = 'login', onDone, note }) {
  const { login, register } = useAuth()
  const [mode, setMode] = useState(initial)
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState(null)
  const [shake, setShake] = useState(0)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (err) setErr((x) => x && { ...x, stale: true }) }
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null)
    try {
      const u = mode === 'login' ? await login(f.email, f.password) : await register(f.name, f.email, f.password)
      onDone?.(u)
    } catch (ex) {
      setErr({ message: ex.message, code: ex.code, status: ex.status, fields: ex.fields }); setShake((n) => n + 1)
    } finally { setBusy(false) }
  }
  const badLogin = err && !err.stale && err.status === 401
  const title = !err ? '' : err.code === 'OFFLINE' ? 'Server not reachable' : err.status === 429 ? 'Too many attempts'
    : badLogin ? 'Invalid email or password' : mode === 'login' ? 'Could not log in' : 'Could not create account'
  return (
    <div className="auth-box">
      {busy && <div className="auth-box__overlay"><BookLoader size="sm" label={mode === 'login' ? 'Logging you in' : 'Creating your account'} /></div>}
      <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
      <p className="auth__sub">{note || (mode === 'login' ? 'Log in to buy software and manage your licence keys.' : 'Buy software and activate licence keys in one place.')}</p>
      <form className={`form${badLogin ? ' form--invalid' : ''}`} onSubmit={submit}>
        {err && (
          <div key={shake} className="login-alert" role="alert">
            <span className="login-alert__icon">!</span>
            <div>
              <strong>{title}</strong>
              <p>{badLogin ? 'Please check your email and password and try again.' : err.message}</p>
            </div>
          </div>
        )}
        {mode === 'signup' && <label className="field"><span>Full name</span><input required minLength={2} maxLength={60} pattern=".*\S.*\S.*" title="Enter your name (2 to 60 characters)" value={f.name} onChange={set('name')} placeholder="Priya Sharma" autoComplete="name" aria-invalid={!!err?.fields?.name || undefined} />{err?.fields?.name && <em className="field-err">{err.fields.name}</em>}</label>}
        <label className="field"><span>Email</span><input type="email" required value={f.email} onChange={set('email')} placeholder="you@school.edu.in" autoComplete="email" aria-invalid={badLogin || !!err?.fields?.email || undefined} />{err?.fields?.email && <em className="field-err">{err.fields.email}</em>}</label>
        <label className="field"><span>Password</span><input type="password" required minLength={mode === 'signup' ? 6 : undefined} value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} aria-invalid={badLogin || undefined} aria-invalid={!!err?.fields?.password || undefined} />{err?.fields?.password && <em className="field-err">{err.fields.password}</em>}</label>
        <button className="btn btn--primary btn--block" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
      </form>
      <p className="auth__switch">
        {mode === 'login' ? 'New here? ' : 'Already have an account? '}
        <button onClick={() => { setErr(null); setMode(mode === 'login' ? 'signup' : 'login') }}>{mode === 'login' ? 'Create account' : 'Log in'}</button>
      </p>
      {mode === 'login' && <p className="fine center demo-hint">Demo: teacher@saarbooks.test · student1@saarbooks.test (Demo@123) · admin@saarbooks.test (Admin@123)</p>}
    </div>
  )
}

/** Shown in place of a page that needs login. */
export function NeedLogin({ title = 'Please log in', text, onDone }) {
  return (
    <section className="section">
      <div className="container need-login">
        <Icon name="lock" size={32} />
        <h1>{title}</h1>
        {text && <p className="simple-head__text">{text}</p>}
        <div className="need-login__card"><LoginForm onDone={onDone} /></div>
      </div>
    </section>
  )
}

export function ErrorNote({ error, onRetry }) {
  if (!error) return null
  return (
    <div className="error-note" role="alert">
      <Icon name="close" size={18} />
      <div><strong>{error.code === 'OFFLINE' ? 'Server not reachable' : 'Something went wrong'}</strong><p>{error.message}</p></div>
      {onRetry && <button className="btn btn--outline btn--sm" onClick={onRetry}>Try again</button>}
    </div>
  )
}

export const Spinner = ({ label = 'Loading' }) => <BookLoader label={label} />

export function Empty({ icon = 'search', title, children }) {
  return <div className="empty"><Icon name={icon} size={30} /><h3>{title}</h3>{children}</div>
}

const REASON_TITLE = {
  UNKNOWN_KEY: 'Key not found', EXPIRED: 'Key expired', REVOKED: 'Key revoked', WRONG_PRODUCT: 'Key is for another product',
  ALREADY_USED: 'Key already used', ALREADY_YOURS: 'Already active on your account', ASSIGNED_TO_OTHER: 'Key reserved for another account', EMPTY: 'Enter a key',
}

/** Apply Licence Code form. Pass product to restrict to one product (product page). */
export function ApplyCodeForm({ product, onActivated }) {
  const { user, openLogin } = useAuth()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null) // { ok, ... }

  const submit = async (e) => {
    e.preventDefault()
    if (!user) return openLogin()
    setBusy(true); setResult(null)
    try {
      const d = await api('/licenses/activate', { method: 'POST', body: { code, productId: product?.id } })
      setResult({ ok: true, ...d }); setCode(''); onActivated?.(d)
    } catch (ex) { setResult({ ok: false, code: ex.code, message: ex.message, product: ex.data?.product }) } finally { setBusy(false) }
  }

  return (
    <div className="apply">
      <form className="apply__form" onSubmit={submit}>
        <label className="field">
          <span>Licence key</span>
          <input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setResult(null) }} placeholder="SB-XXXX-XXXX-XXXX" className="mono" spellCheck="false" autoComplete="off" required />
        </label>
        <button className="btn btn--primary" disabled={busy}>{busy ? 'Checking…' : user ? 'Activate' : 'Log in to activate'}</button>
      </form>
      {result?.ok && (
        <div className="apply__result apply__result--ok" role="status">
          <Icon name="check" size={20} strokeWidth={3} />
          <div><strong>{result.product.title} is now active on your account.</strong><p>Access until {fmtDate(result.expiresAt)}. <Link to="/account" className="text-link">See my software</Link></p></div>
        </div>
      )}
      {result && !result.ok && (
        <div className={`apply__result ${result.code === 'ALREADY_YOURS' ? 'apply__result--info' : 'apply__result--bad'}`} role="alert">
          <Icon name={result.code === 'ALREADY_YOURS' ? 'check' : 'close'} size={20} />
          <div>
            <strong>{REASON_TITLE[result.code] || 'Could not activate'}</strong>
            <p>{result.message}</p>
            {result.code === 'WRONG_PRODUCT' && result.product && <p><Link className="text-link" to={`/software/${result.product.slug}`}>Go to {result.product.title}</Link></p>}
            {result.code !== 'ALREADY_YOURS' && <p className="fine">The key was not changed. Check it and try again.</p>}
          </div>
        </div>
      )}
    </div>
  )
}

/* Extra feature: software usage summary for a key */
const timeOnly = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
const dayShort = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const END = { CLOSED: 'closed', TIMEOUT: 'closed (no signal)', REPLACED: 'moved to another device', REOPENED: 'reopened in another tab', REVOKED: 'ended — key revoked', EXPIRED: 'ended — key expired' }
export function UsageText({ usage, compact }) {
  if (!usage) return null
  if (usage.inUse) return <span className="usage usage--live"><span className="live-dot is-on" /> In use now · opened {timeOnly(usage.last.startedAt)}{!compact && usage.last.device ? ` on ${usage.last.device}` : ''}</span>
  if (!usage.last) return <span className="usage">Never opened</span>
  const l = usage.last
  return <span className="usage"><span className="live-dot" /> Last used {dayShort(l.startedAt)}, {timeOnly(l.startedAt)} – {timeOnly(l.endedAt)} ({l.minutes} min){!compact && END[l.endReason] && l.endReason !== 'CLOSED' ? ` · ${END[l.endReason]}` : ''}</span>
}
