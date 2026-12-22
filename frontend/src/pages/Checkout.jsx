import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icons.jsx'
import { api, money, newIdempotencyKey } from '../api.js'
import { useAuth } from '../auth.jsx'
import { ErrorNote, NeedLogin, Spinner } from '../components/StoreBits.jsx'
import { useLive } from '../live.js'

const MAX = 100

export default function Checkout() {
  const { slug } = useParams()
  const { user, ready } = useAuth()
  const nav = useNavigate()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState(null)
  const [qtyText, setQtyText] = useState('1')
  const [busy, setBusy] = useState(false)
  const idem = useRef(newIdempotencyKey())

  useEffect(() => { if (user) api(`/products/${slug}`).then((d) => setProduct(d.product)).catch(setError) }, [slug, user?.id])
  useEffect(() => { idem.current = newIdempotencyKey() }, [qtyText])
  useLive(['products'], () => { if (user) api(`/products/${slug}`).then((d) => setProduct(d.product)).catch(() => {}) }) // new details → new checkout attempt

  if (!ready) return <Spinner />
  // Buy Now while signed out: sign in here, then this same page continues to checkout
  if (!user) return <NeedLogin title="Sign in to continue to checkout" text="Log in or create an account. You will come straight back to your order." />
  if (error) return <section className="section"><div className="container"><ErrorNote error={error} /></div></section>
  if (!product) return <section className="section"><div className="container"><Spinner /></div></section>

  const digitsOnly = /^\d+$/.test(qtyText.trim())
  const qty = digitsOnly ? Number(qtyText.trim()) : NaN
  const valid = digitsOnly && qty >= 1 && qty <= MAX
  const total = valid ? qty * product.price : 0
  const setQty = (n) => setQtyText(String(Math.min(MAX, Math.max(1, n))))

  const submit = async (e) => {
    e.preventDefault()
    if (!valid || busy) return
    setBusy(true); setError(null)
    try {
      const d = await api('/checkout', { method: 'POST', body: { productId: product.id, quantity: qty, idempotencyKey: idem.current } })
      nav(`/orders/${d.order.ref}`, { replace: true })
    } catch (ex) { setError(ex); setBusy(false) }
  }

  return (
    <section className="section checkout">
      <div className="container container--narrow">
        <nav className="crumbs"><Link to={`/software/${product.slug}`}>← Back to {product.title}</Link></nav>
        <h1>Checkout</h1>
        {!product.purchasable ? (
          <div className="empty empty--big"><Icon name="lock" size={32} /><h2>This product is not available for purchase right now.</h2><Link to="/" className="btn btn--primary">Browse software</Link></div>
        ) : (
          <form className="checkout__grid" onSubmit={submit}>
            <div className="panel-card">
              <div className="checkout__product">
                <img src={product.thumbnail} alt="" />
                <div><h2>{product.title}</h2><p className="fine">{product.validityMonths}-month licence · one key per account</p></div>
              </div>
              <label className="field" htmlFor="qty"><span>Number of accounts</span></label>
              <div className="stepper">
                <button type="button" aria-label="One less" onClick={() => setQty((valid ? qty : 1) - 1)} disabled={qty <= 1}><Icon name="minus" size={16} /></button>
                <input id="qty" inputMode="numeric" value={qtyText} onChange={(e) => setQtyText(e.target.value.slice(0, 6))} aria-describedby="qty-help" aria-invalid={!valid || undefined} />
                <button type="button" aria-label="One more" onClick={() => setQty((valid ? qty : 0) + 1)} disabled={qty >= MAX}><Icon name="plus" size={16} /></button>
              </div>
              <p id="qty-help" className={valid ? 'fine' : 'form-error'}>{valid ? `You will get ${qty} licence key${qty > 1 ? 's' : ''} — one for each account.` : (qtyText.trim() === '' ? `Enter the number of accounts (1 to ${MAX}).` : !digitsOnly ? `Use whole numbers only — no decimals, minus sign or letters (1 to ${MAX}).` : `Choose between 1 and ${MAX} accounts.`)}</p>
            </div>
            <aside className="summary">
              <h2>Order summary</h2>
              <p><span>Product</span><span>{product.title}</span></p>
              <p><span>Price per account</span><span>{money(product.price)}</span></p>
              <p><span>Quantity</span><span>{valid ? qty : '—'}</span></p>
              <p className="summary__total"><span>Total</span><span>{money(total)}</span></p>
              <ErrorNote error={error} />
              <button className="btn btn--primary btn--block" disabled={!valid || busy}>{busy ? 'Starting payment…' : 'Continue to payment'}</button>
              <p className="fine center">Next step is a simulated payment. No card or bank details are asked.</p>
            </aside>
          </form>
        )}
      </div>
    </section>
  )
}
