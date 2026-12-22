import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icons.jsx'
import { api, money, fmtDate, fmtDateTime } from '../api.js'
import { useAuth } from '../auth.jsx'
import { ApplyCodeForm, Badge, CopyKey, Empty, ErrorNote, NeedLogin, Spinner, UsageText } from '../components/StoreBits.jsx'
import { useLive } from '../live.js'
import OpenSoftware from '../components/OpenSoftware.jsx'

const TABS = [['software', 'My software'], ['orders', 'My orders'], ['apply', 'Apply licence code']]
const REASONS = { UNKNOWN_KEY: 'key not found', EXPIRED: 'key expired', REVOKED: 'key revoked', WRONG_PRODUCT: 'key for another product', ALREADY_USED: 'already used by another account', ALREADY_YOURS: 'already active on your account', ALREADY_HAS_ACCESS: 'you already have an active key for this software', ASSIGNED_TO_OTHER: 'reserved for another account' }

function MySoftware({ data }) {
  if (!data.products.length) return <Empty icon="laptop" title="No software activated yet"><p>Buy software or apply a licence code you received.</p><div className="hero__btns"><Link to="/" className="btn btn--primary">Browse software</Link><Link to="/account?tab=apply" className="btn btn--outline">Apply licence code</Link></div></Empty>
  return (
    <ul className="lic-list">
      {data.products.map((p) => (
        <li key={p.id} className={`lic lic--${p.status === 'ACTIVE' ? 'active' : p.status.toLowerCase()}`}>
          <div className="lic__top">
            <img src={p.thumbnail} alt="" />
            <div className="lic__head">
              <h3>{p.title} <Badge status={p.status} /></h3>
              <p className="fine">{p.status === 'ACTIVE' ? `Access until ${fmtDate(p.expiresAt)}` : p.status === 'EXPIRED' ? `Expired on ${fmtDate(p.expiresAt)}` : `Revoked: ${p.revokeReason || 'by an administrator'}`}</p>
              <CopyKey value={p.code} />
              {p.status === 'ACTIVE' && <UsageText usage={p.usage} />}
            </div>
            <div className="lic__actions">
              {p.status === 'ACTIVE' ? <Link className="btn btn--primary btn--sm" to={`/play/${p.slug}`}><Icon name="play" size={14} /> {p.usage?.inUse ? 'Open (in use)' : 'Open software'}</Link> : <Link className="btn btn--outline btn--sm" to={`/software/${p.slug}#apply`}>Apply a new code</Link>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function MyOrders({ orders, mine = [], onChange }) {
  const active = (id) => mine.find((p) => p.id === id && p.status === 'ACTIVE')
  if (!orders.length) return <Empty icon="cart" title="No orders yet"><Link to="/" className="btn btn--primary">Browse software</Link></Empty>
  return (
    <ul className="orders">
      {orders.map((o) => (
        <li key={o.ref} className="order-card">
          <div className="order-card__head">
            <img src={o.product.thumbnail} alt="" />
            <div><strong>{o.product.title}</strong><small>{o.ref} · {fmtDateTime(o.createdAt)}</small></div>
            <span>{o.quantity} × {money(o.unitPrice)} = <strong>{money(o.total)}</strong></span>
            <Badge status={o.status} />
          </div>
          {o.status === 'PAID' && (
            <div className="order-card__open">
              <OpenSoftware product={o.product} keys={o.keys} active={!!active(o.product.id)} inUse={active(o.product.id)?.usage?.inUse} onActivated={onChange} />
              <Link to={`/orders/${o.ref}`} className="text-link">Order details</Link>
            </div>
          )}
          {o.status === 'PAID' && (
            <ul className="mini-keys">
              {o.keys.map((k) => (
                <li key={k.code}><CopyKey value={k.code} /><Badge status={k.status} /><small>{k.status === 'ACTIVATED' ? `Activated by ${k.activatedBy.name} on ${fmtDate(k.activatedAt)}` : `Expires ${fmtDate(k.expiresAt)}`}</small>{k.status === 'ACTIVATED' && <UsageText usage={k.usage} compact />}</li>
              ))}
            </ul>
          )}
          {(o.status === 'PENDING' || o.status === 'FAILED') && <p className="order-card__note">No keys yet. <Link className="text-link" to={`/orders/${o.ref}`}>{o.status === 'FAILED' ? 'Retry payment' : 'Complete payment'}</Link></p>}
          {o.status === 'CANCELLED' && <p className="order-card__note">Cancelled — no keys were created.</p>}
        </li>
      ))}
    </ul>
  )
}

export default function Account() {
  const { user, ready } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'software'
  const [lic, setLic] = useState(null)
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState(null)
  const load = () => {
    setError(null)
    api('/me/licenses').then(setLic).catch(setError)
    api('/me/orders').then((d) => setOrders(d.orders)).catch(setError)
  }
  useEffect(() => { if (user) load() }, [user?.id])
  useLive(['orders', 'keys', 'usage'], () => { if (user) load() })

  if (!ready) return <Spinner />
  if (!user) return <NeedLogin title="Log in to your account" text="See your software, orders and licence keys." />

  return (
    <>
      <section className="simple-head">
        <div className="container">
          <p className="eyebrow eyebrow--red">My account</p>
          <h1 className="u-name">Hello, {user.name.split(' ')[0]}</h1>
          <p className="simple-head__text">{user.email}</p>
          <div className="tabs">
            {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'is-active' : ''} onClick={() => setParams({ tab: k })}>{l}</button>)}
          </div>
        </div>
      </section>
      <section className="section section--top0">
        <div className="container">
          <ErrorNote error={error} onRetry={load} />
          {tab === 'software' && (lic ? <MySoftware data={lic} /> : !error && <Spinner />)}
          {tab === 'orders' && (orders ? <MyOrders orders={orders} mine={lic?.products} onChange={load} /> : !error && <Spinner />)}
          {tab === 'apply' && (
            <div className="two-col two-col--top">
              <div className="panel-card">
                <h2 className="h3">Apply a licence code</h2>
                <p className="fine">Enter a key you bought or received from a teacher or admin. It will be linked to <strong>{user.email}</strong>.</p>
                <ApplyCodeForm onActivated={load} />
              </div>
              <div className="panel-card">
                <h2 className="h3">Recent activation attempts</h2>
                {!lic ? <Spinner /> : !lic.attempts.length ? <p className="fine">No attempts yet.</p> : (
                  <ul className="attempts">
                    {lic.attempts.map((a, i) => (
                      <li key={i}>
                        <Badge status={a.type === 'ACTIVATED' ? 'ACTIVATED' : 'FAILED'}>{a.type === 'ACTIVATED' ? 'Activated' : 'Failed'}</Badge>
                        <span><code>{a.code || '—'}</code>{a.product && ` · ${a.product}`}{a.reason && <em> — {REASONS[a.reason] || a.reason}</em>}</span>
                        <small>{fmtDateTime(a.at)}</small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
