import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icons.jsx'
import { api, money, fmtDateTime } from '../../api.js'
import { Badge, ErrorNote, Spinner } from '../../components/StoreBits.jsx'
import { AdminHead } from './AdminLayout.jsx'
import { useLive } from '../../live.js'

export const EVENT = { ISSUED: ['Issued', 'blue'], ACTIVATED: ['Activated', 'green'], ACTIVATION_FAILED: ['Activation failed', 'red'], REVOKED: ['Revoked', 'dark'] }
export const EventTag = ({ type }) => <span className={`badge badge--${(EVENT[type] || [])[1] || 'dark'}`}>{(EVENT[type] || [type])[0]}</span>

export default function Dashboard() {
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  const load = () => api('/admin/stats').then(setD).catch(setError)
  useEffect(() => { load() }, [])
  useLive(['products', 'orders', 'keys', 'usage', 'users'], load)
  if (error) return <ErrorNote error={error} onRetry={load} />
  if (!d) return <Spinner />
  const o = (k) => d.orders[k] || { count: 0, total: 0 }

  return (
    <>
      <AdminHead title="Dashboard" text="Products, orders and every licence key at a glance.">
        <Link to="/admin/keys?generate=1" className="btn btn--primary"><Icon name="key" size={16} /> Generate keys</Link>
        <Link to="/admin/products/new" className="btn btn--outline"><Icon name="plus" size={16} /> Add software</Link>
      </AdminHead>
      <ul className="kpis">
        <li><Icon name="laptop" /><span>Published products</span><strong>{d.products.PUBLISHED || 0}</strong><small>{d.products.DRAFT || 0} draft · {d.products.HOLD || 0} on hold</small></li>
        <li><Icon name="cart" /><span>Paid orders</span><strong>{o('PAID').count}</strong><small>{money(o('PAID').total)} (simulated)</small></li>
        <li className="kpi-split">
          <Icon name="close" /><span>Unpaid orders</span>
          <div className="kpi-split__row">
            <Link to="/admin/orders?status=FAILED"><strong>{o('FAILED').count}</strong><em>Failed</em></Link>
            <Link to="/admin/orders?status=CANCELLED"><strong>{o('CANCELLED').count}</strong><em>Cancelled</em></Link>
          </div>
          <small>Total {o('FAILED').count + o('CANCELLED').count} · no keys created</small>
        </li>
        <li><Icon name="key" /><span>Unused keys</span><strong>{d.keys.UNUSED}</strong><Link to="/admin/keys?status=UNUSED">View →</Link></li>
        <li><Icon name="check" /><span>Activated keys</span><strong>{d.keys.ACTIVATED}</strong><small>{d.keys.EXPIRED} expired · {d.keys.REVOKED} revoked</small></li>
      </ul>
      <div className="admin-grid">
        <section className="panel panel--wide">
          <div className="panel__head"><h2><span className="live-dot is-on" /> In use right now ({d.inUse.length})</h2><Link to="/admin/keys" className="text-link">Keys →</Link></div>
          {d.inUse.length ? (
            <ul className="place-chips">{d.inUse.map((u) => <li key={u.code}><strong>{u.user}</strong> · {u.product} · since {new Date(u.since).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</li>)}</ul>
          ) : <p className="fine">Nobody has the software open at the moment.</p>}
        </section>
        <section className="panel">
          <div className="panel__head"><h2>Recent key activity</h2><Link to="/admin/keys" className="text-link">All keys →</Link></div>
          {d.events.length ? (
            <ul className="feed">
              {d.events.map((e, i) => <li key={i}><EventTag type={e.type} /><span><code>{e.code || '—'}</code> {e.product && `· ${e.product}`}{e.user && ` · ${e.user}`}{e.reason && <em> · {e.reason.replace(/_/g, ' ').toLowerCase()}</em>}</span><small>{fmtDateTime(e.at)}</small></li>)}
            </ul>
          ) : <p className="fine">No activity yet.</p>}
        </section>
        <section className="panel">
          <div className="panel__head"><h2>Recent orders</h2><Link to="/admin/orders" className="text-link">All orders →</Link></div>
          {d.recentOrders.length ? (
            <ul className="dash-orders">
              {d.recentOrders.map((r) => (
                <li key={r.ref}>
                  <Badge status={r.status} />
                  <div className="dash-orders__main">
                    <Link to={`/admin/orders?q=${encodeURIComponent(r.ref)}`}><strong>{r.product} × {r.quantity}</strong></Link>
                    <small>{r.ref} · <span className="u-name">{r.buyer}</span></small>
                  </div>
                  <span className="dash-orders__total">{money(r.total)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="fine">No orders yet.</p>}
        </section>
      </div>
    </>
  )
}
