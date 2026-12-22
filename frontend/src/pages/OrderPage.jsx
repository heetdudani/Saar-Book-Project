import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icons.jsx'
import { api, money, fmtDate, fmtDateTime } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Badge, CopyKey, ErrorNote, NeedLogin, Spinner, UsageText } from '../components/StoreBits.jsx'
import { useLive } from '../live.js'

function Keys({ order }) {
  const [copied, setCopied] = useState(false)
  const all = () => { navigator.clipboard?.writeText(order.keys.map((k) => k.code).join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1500) }
  return (
    <div className="keys-box">
      <div className="keys-box__head">
        <h2>Your licence keys ({order.keys.length})</h2>
        {order.keys.length > 1 && <button className="btn btn--outline btn--sm" onClick={all}><Icon name={copied ? 'check' : 'file'} size={14} /> {copied ? 'Copied all' : 'Copy all'}</button>}
      </div>
      <p className="fine">Give one key to each person. They sign in and use <strong>Apply Licence Code</strong> on the product page.</p>
      <ol className="keys-list">
        {order.keys.map((k, i) => (
          <li key={k.code}>
            <span className="keys-list__n">{i + 1}</span>
            <CopyKey value={k.code} />
            <span className="keys-list__meta">
              <Badge status={k.status} />
              <small>{k.status === 'ACTIVATED' ? `by ${k.activatedBy.name}, ${fmtDate(k.activatedAt)}` : `expires ${fmtDate(k.expiresAt)}`}</small>
            </span>
            {k.status === 'ACTIVATED' && <span className="keys-list__usage"><UsageText usage={k.usage} compact /></span>}
          </li>
        ))}
      </ol>
    </div>
  )
}

export default function OrderPage() {
  const { ref } = useParams()
  const { user, ready } = useAuth()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)

  const load = () => api(`/orders/${ref}`).then((d) => setOrder(d.order)).catch(setError)
  useEffect(() => { if (user) load() }, [ref, user?.id])
  useLive(['orders', 'keys', 'usage'], () => { if (user) load() })

  if (!ready) return <Spinner />
  if (!user) return <NeedLogin title="Sign in to see this order" />
  if (error && !order && error.status === 404) return (
    <section className="section"><div className="container empty empty--big">
      <Icon name="file" size={34} /><h1>Order not found</h1>
      <p>There is no order {ref} on your account. Check the order reference, or see all your orders.</p>
      <Link to="/account?tab=orders" className="btn btn--primary">My orders</Link>
    </div></section>
  )
  if (error && !order) return <section className="section"><div className="container"><ErrorNote error={error} /></div></section>
  if (!order) return <section className="section"><div className="container"><Spinner /></div></section>

  const pay = async (outcome) => {
    if (busy) return
    setBusy(outcome); setError(null)
    try { const d = await api(`/orders/${ref}/pay`, { method: 'POST', body: { outcome } }); setOrder(d.order) } catch (ex) { setError(ex); load() } finally { setBusy(null) }
  }
  const s = order.status

  return (
    <section className="section checkout">
      <div className="container container--narrow">
        <div className="order-head">
          <div><p className="eyebrow eyebrow--red">Order {order.ref}</p><h1>{s === 'PAID' ? 'Payment successful' : s === 'CANCELLED' ? 'Order cancelled' : 'Complete your payment'}</h1></div>
          <Badge status={s} />
        </div>

        <div className="order-summary">
          <img src={order.product.thumbnail} alt="" />
          <div><strong>{order.product.title}</strong><small>{order.quantity} account{order.quantity > 1 ? 's' : ''} × {money(order.unitPrice)}</small></div>
          <span className="order-summary__total">{money(order.total)}</span>
        </div>

        <ErrorNote error={error} />

        {(s === 'PENDING' || s === 'FAILED') && (
          <div className="paysim">
            <p className="paysim__label"><Icon name="lock" size={16} /> Simulated payment — no real card or bank details are used.</p>
            {s === 'FAILED' && <p className="paysim__fail" role="alert"><Icon name="close" size={16} /> The last payment attempt failed. No keys were created. You can try again.</p>}
            <p>Choose what the payment gateway should do:</p>
            <div className="paysim__btns">
              <button className="btn btn--primary" disabled={!!busy} onClick={() => pay('success')}>{busy === 'success' ? 'Processing…' : `Pay ${money(order.total)} — success`}</button>
              <button className="btn btn--outline btn--danger" disabled={!!busy} onClick={() => pay('failure')}>{busy === 'failure' ? 'Processing…' : 'Simulate failure'}</button>
              <button className="btn btn--white" disabled={!!busy} onClick={() => pay('cancel')}>{busy === 'cancel' ? 'Cancelling…' : 'Cancel order'}</button>
            </div>
          </div>
        )}

        {s === 'CANCELLED' && (
          <div className="empty"><Icon name="close" size={28} /><h3>This order was cancelled. No payment was taken and no keys were created.</h3>
            {order.product.purchasable && <Link to={`/checkout/${order.product.slug}`} className="btn btn--primary">Start a new checkout</Link>}
          </div>
        )}

        {s === 'PAID' && (
          <>
            <dl className="lic__facts">
              <div><dt>Order reference</dt><dd>{order.ref}</dd></div>
              <div><dt>Paid on</dt><dd>{fmtDateTime(order.paidAt)}</dd></div>
              <div><dt>Keys expire on</dt><dd>{fmtDate(order.keys[0]?.expiresAt)}</dd></div>
              <div><dt>Total paid</dt><dd>{money(order.total)} <small>(simulated)</small></dd></div>
            </dl>
            <Keys order={order} />
            <div className="hero__btns"><Link to="/account?tab=orders" className="btn btn--outline">All my orders</Link><Link to={`/software/${order.product.slug}#apply`} className="btn btn--primary">Activate one for myself</Link></div>
          </>
        )}
      </div>
    </section>
  )
}
