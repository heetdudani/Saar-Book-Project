import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icons.jsx'
import { api, money, fmtDate } from '../api.js'
import { useAuth } from '../auth.jsx'
import { ApplyCodeForm, Badge, ErrorNote, Spinner, Stars, UsageText } from '../components/StoreBits.jsx'
import { useLive } from '../live.js'

function Gallery({ images, title }) {
  const [i, setI] = useState(0)
  const [zoom, setZoom] = useState(false)
  if (!images?.length) return null
  return (
    <div className="gallery">
      <button className="gallery__main" onClick={() => setZoom(true)} aria-label="Enlarge screenshot"><img src={images[i]} alt={`${title} screenshot ${i + 1}`} /></button>
      {images.length > 1 && (
        <div className="gallery__thumbs">
          {images.map((src, k) => <button key={src} className={k === i ? 'is-on' : ''} onClick={() => setI(k)} aria-label={`Show screenshot ${k + 1}`}><img src={src} alt="" /></button>)}
        </div>
      )}
      {zoom && (
        <div className="modal" onClick={() => setZoom(false)}>
          <div className="lightbox" onClick={(e) => e.stopPropagation()}>
            <button className="modal__close" aria-label="Close" onClick={() => setZoom(false)}><Icon name="close" /></button>
            <img src={images[i]} alt="" />
            <div className="lightbox__nav">
              <button className="arrow-btn" aria-label="Previous" onClick={() => setI((i - 1 + images.length) % images.length)}><Icon name="arrowLeft" /></button>
              <span>{i + 1} / {images.length}</span>
              <button className="arrow-btn arrow-btn--active" aria-label="Next" onClick={() => setI((i + 1) % images.length)}><Icon name="arrow" /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** What this user bought of the product: accounts, how many keys are used, until when */
function Purchases({ purchases: b }) {
  if (!b) return null
  const live = b.activated + b.unused
  return (
    <div className="bought">
      <div className="bought__head">
        <Icon name="cart" size={16} />
        <strong>You bought {b.accounts} account{b.accounts > 1 ? 's' : ''}</strong>
        <span className="fine">in {b.orders.length} order{b.orders.length > 1 ? 's' : ''}</span>
      </div>
      <ul className="bought__stats">
        <li><strong>{b.activated}</strong><span>activated</span></li>
        <li><strong>{b.unused}</strong><span>unused</span></li>
        {b.expired > 0 && <li><strong>{b.expired}</strong><span>expired</span></li>}
        {b.revoked > 0 && <li><strong>{b.revoked}</strong><span>revoked</span></li>}
      </ul>
      <p className="bought__exp">
        {live ? <>Keys valid until <strong>{fmtDate(b.expiresAt)}</strong>{b.nextExpiry && b.nextExpiry !== b.expiresAt && <> (first ones expire {fmtDate(b.nextExpiry)})</>}</> : 'All keys from your purchases have ended.'}
      </p>
      <p className="bought__orders">{b.orders.map((o, i) => <span key={o.ref}>{i > 0 && ' · '}<Link to={`/orders/${o.ref}`} className="text-link">{o.ref} ({o.quantity})</Link></span>)}</p>
    </div>
  )
}

function AccessNote({ access, slug }) {
  if (!access) return null
  if (access.status === 'ACTIVE') return (
    <div className="access access--ok">
      <Icon name="check" size={16} strokeWidth={3} />
      <div><p>Active on your account until <strong>{fmtDate(access.expiresAt)}</strong></p><UsageText usage={access.usage} compact /></div>
      <Link to={`/play/${slug}`} className="btn btn--primary btn--sm"><Icon name="play" size={13} /> Open software</Link>
    </div>
  )
  return <p className="access access--bad"><Icon name="clock" size={16} /> Your access {access.status === 'REVOKED' ? 'was revoked' : `expired on ${fmtDate(access.expiresAt)}`}. Apply a new code to continue.</p>
}

export default function ProductPage() {
  const { slug } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const load = () => { setError(null); api(`/products/${slug}`).then(setData).catch(setError) }
  useEffect(() => { setData(null); load() }, [slug, user?.id])
  useLive(['products', 'keys', 'usage'], load)

  if (error) return (
    <section className="section"><div className="container">
      {error.status === 404 ? <div className="empty empty--big"><Icon name="search" size={34} /><h1>Product not found</h1><p>This software does not exist or is not published.</p><Link to="/" className="btn btn--primary">Browse software</Link></div> : <ErrorNote error={error} onRetry={load} />}
    </div></section>
  )
  if (!data) return <section className="section"><div className="container"><Spinner /></div></section>
  const { product: p, access, purchases } = data

  const applyBox = (
    <div className="side-card apply-card" id="apply">
      <h3><Icon name="key" size={18} /> Apply Licence Code</h3>
      <p className="fine">Already have a key for {p.title}? Enter it to activate the software on your account.</p>
      <ApplyCodeForm product={p} onActivated={load} />
    </div>
  )

  // Hidden listing (on hold or deleted): keep only activation for existing key holders
  if (!p.listed && !p.description) {
    return (
      <section className="section">
        <div className="container container--read">
          <div className="unlisted">
            {p.thumbnail && <img src={p.thumbnail} alt="" />}
            <h1>{p.title}</h1>
            <p className="notice"><Icon name="lock" size={18} /> This software is not available for purchase right now. Existing licence keys still work.</p>
            <AccessNote access={access} slug={p.slug} />
            <Purchases purchases={purchases} />
          </div>
          {applyBox}
          <p className="center"><Link to="/" className="text-link">Browse other software</Link></p>
        </div>
      </section>
    )
  }

  return (
    <>
      {!p.listed && <div className="preview-bar"><Icon name="eye" size={16} /> Admin preview — status <Badge status={p.status} />{p.deleted && ' (deleted)'}. Customers {p.status === 'DRAFT' ? 'cannot see this page' : 'can only apply codes here'}.</div>}
      <section className="sw-hero">
        <div className="container sw-hero__inner">
          <div>
            <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Software</Link> <span>/</span> <Link to={`/?category=${encodeURIComponent(p.category)}`}>{p.category}</Link></nav>
            <Gallery images={[p.thumbnail, ...p.screenshots].filter(Boolean)} title={p.title} />
          </div>
          <div className="sw-buy">
            <span className="chip">{p.category}</span>
            <h1>{p.title}</h1>
            <Stars rating={p.rating} count={p.reviewCount} />
            <p className="sw-buy__tag">{p.shortDescription}</p>
            <p className="sw-buy__aud"><Icon name="users" size={16} /> For: {p.audience}</p>
            <ul className="tag-row">{p.tags.map((t) => <li key={t}>#{t}</li>)}</ul>
            <div className="sw-buy__price"><strong>{money(p.price)}</strong><span>per account · {p.validityMonths}-month licence</span></div>
            <AccessNote access={access} slug={p.slug} />
            <Purchases purchases={purchases} />
            <div className="hero__btns">
              <button className="btn btn--primary" disabled={!p.purchasable} onClick={() => nav(`/checkout/${p.slug}`)}>Buy Now</button>
              <a href="#apply" className="btn btn--outline">Apply Licence Code</a>
            </div>
            {!p.purchasable && <p className="fine">Purchases are paused for this product.</p>}
            <ul className="sw-buy__trust">
              <li><Icon name="key" size={15} /> One licence key per account, shown right after payment</li>
              <li><Icon name="users" size={15} /> Buy for a whole class and share the keys</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container sw-detail">
          <div className="sw-detail__main">
            <h2>About {p.title}</h2>
            {p.description.split('\n').filter(Boolean).map((t) => <p key={t}>{t}</p>)}
            <h2>Key features</h2>
            <ul className="check-list">{p.features.map((f) => <li key={f}><span className="tick"><Icon name="check" size={11} strokeWidth={3} /></span><span>{f}</span></li>)}</ul>
            <h2>Who it’s for</h2>
            <p>{p.audience}</p>
            <h2>Reviews</h2>
            <div className="review-sum"><strong>{Number(p.rating).toFixed(1)}</strong><div><Stars rating={p.rating} /><p className="fine">Based on {p.reviewCount} reviews</p></div></div>
            {p.reviews.length ? (
              <ul className="reviews">
                {p.reviews.map((r, i) => (
                  <li key={i}><div className="reviews__head"><span className="user-menu__avatar">{r.name[0]}</span><strong>{r.name}</strong><Stars rating={r.rating} small /></div><p>{r.text}</p></li>
                ))}
              </ul>
            ) : <p className="fine">No written reviews yet.</p>}
          </div>
          <aside className="sw-detail__side">
            {applyBox}
            <div className="side-card">
              <h3><Icon name="calendar" size={18} /> Licence details</h3>
              <ul className="price-table">
                <li><span>Price</span><strong>{money(p.price)} / account</strong></li>
                <li><span>Validity</span><strong>{p.validityMonths} months from issue</strong></li>
                <li><span>Accounts per key</span><strong>1</strong></li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}
