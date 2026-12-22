import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icons.jsx'
import Reveal from '../components/Reveal.jsx'
import Stats from '../components/Stats.jsx'
import CtaBanner from '../components/CtaBanner.jsx'
import { api, money } from '../api.js'
import { ErrorNote, Spinner, Stars, Empty } from '../components/StoreBits.jsx'
import { useLive } from '../live.js'

export function ProductCard({ p, i = 0 }) {
  return (
    <Reveal as="li" delay={(i % 3) * 70}>
      <Link to={`/software/${p.slug}`} className="sw-card">
        <div className="sw-card__img"><img src={p.thumbnail} alt="" loading="lazy" /></div>
        <div className="sw-card__body">
          <span className="chip">{p.category}</span>
          <h3>{p.title}</h3>
          <p>{p.shortDescription}</p>
          <ul className="tag-row">{p.tags.map((t) => <li key={t}>#{t}</li>)}</ul>
          <Stars rating={p.rating} count={p.reviewCount} small />
          <div className="sw-card__foot">
            <span><strong>{money(p.price)}</strong> <small>per account</small></span>
            <span className="text-link">View details <Icon name="arrow" size={14} /></span>
          </div>
        </div>
      </Link>
    </Reveal>
  )
}

export default function Store() {
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const category = params.get('category') || ''
  const q = params.get('q') || ''

  const load = (silent) => { setError(null); if (!silent) setData(null); api('/products').then(setData).catch(setError) }
  useEffect(() => load(), [])
  useLive(['products'], () => load(true))

  // Filtering keeps the admin's display order
  const items = useMemo(() => (data?.items || []).filter((p) =>
    (!category || p.category === category) &&
    (!q || `${p.title} ${p.shortDescription} ${p.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase()))), [data, category, q])
  const setP = (k, v) => { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); setParams(n, { replace: true }) }

  return (
    <>
      <section className="hero">
        <div className="container hero__inner hero__inner--store">
          <div className="hero__text">
            <p className="eyebrow eyebrow--red">Saar Books software store</p>
            <h1>Software that helps schools teach <br />for a <span className="text-red">changing world.</span></h1>
            <p>Interactive classroom software for children aged 2–14. Buy one account or a whole class, share the licence keys, and every child is ready in minutes.</p>
            <div className="hero__btns">
              <a href="#catalogue" className="btn btn--primary">Browse software</a>
              <Link to="/account?tab=apply" className="btn btn--outline">Apply licence code</Link>
            </div>
          </div>
          <ol className="how">
            {[['cart', 'Buy accounts', 'Choose a product and how many accounts you need.'], ['key', 'Get one key per account', 'Keys appear instantly after payment, ready to copy.'], ['check', 'Students apply the code', 'Each key activates the software on one account.']].map(([icon, t, d], i) => (
              <li key={t}><span className="how__num">{i + 1}</span><Icon name={icon} size={22} /><div><strong>{t}</strong><p>{d}</p></div></li>
            ))}
          </ol>
        </div>
      </section>
      <Stats />

      <section className="section" id="catalogue">
        <div className="container">
          <div className="section-top">
            <div className="section-head">
              <p className="eyebrow eyebrow--red">Our software</p>
              <h2>Everything a classroom needs to <span className="text-red">learn better</span></h2>
            </div>
          </div>
          {data && (
            <div className="store-tools">
              <div className="tabs tabs--inline">
                {['', ...data.categories].map((c) => <button key={c || 'all'} className={category === c ? 'is-active' : ''} onClick={() => setP('category', c)}>{c || 'All'}</button>)}
              </div>
              <div className="search-field"><Icon name="search" size={18} /><input value={q} onChange={(e) => setP('q', e.target.value)} placeholder="Search software" aria-label="Search software" /></div>
            </div>
          )}
          <ErrorNote error={error} onRetry={() => load()} />
          {!data && !error && <Spinner label="Loading software…" />}
          {data && !data.items.length && <Empty icon="laptop" title="No software published yet">Check back soon.</Empty>}
          {data && data.items.length > 0 && !items.length && <Empty title="No software matches your search"><button className="text-link" onClick={() => setParams({})}>Clear filters</button></Empty>}
          <ul className="sw-grid">{items.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</ul>
        </div>
      </section>
      <CtaBanner />
    </>
  )
}
