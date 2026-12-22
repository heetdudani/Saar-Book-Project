// Reusable building blocks shared by all inner pages.
import { api } from '../api.js'
import Select from './Select.jsx'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icons.jsx'
import Reveal from './Reveal.jsx'
import { BRAND } from '../data.js'

const COVER_COLORS = ['#F2B705', '#2B3FA8', '#D7262B', '#2FA36B', '#8E44AD', '#F26B1D', '#1AA3C9', '#E35D9B']

export const initials = (name) => name.replace(/^Dr\.?\s*/, '').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()

/* Smart link: internal routes use <Link>, hashes/externals use <a> */
export function Action({ to = '#', children, className = '', ...rest }) {
  if (to.startsWith('/')) return <Link to={to} className={className} {...rest}>{children}</Link>
  return <a href={to} className={className} {...rest}>{children}</a>
}

export function Buttons({ actions = [], light = false }) {
  if (!actions.length) return null
  return (
    <div className="hero__btns">
      {actions.map((a, i) => (
        <Action key={a.label} to={a.to} className={`btn ${i === 0 ? 'btn--primary' : light ? 'btn--ghost-light' : 'btn--outline'} ${a.disabled ? 'is-disabled' : ''}`} aria-disabled={a.disabled}>
          {a.label}{a.arrow && <Icon name="arrow" size={16} />}
        </Action>
      ))}
    </div>
  )
}

/* Book / product cover placeholder drawn with CSS */
export function Cover({ title, label, index = 0, small = false }) {
  const c = COVER_COLORS[index % COVER_COLORS.length]
  return (
    <div className={`cover ${small ? 'cover--sm' : ''}`} style={{ '--c': c }}>
      <span className="cover__brand">{BRAND.name.toLowerCase()}</span>
      <span className="cover__shape" />
      <span className="cover__title">{label || title}</span>
    </div>
  )
}

/* Hero for inner pages.
   tone: blue (PD pages), light, or a programme colour (gold, green, purple, red, teal) */
export function PageHero({ eyebrow, badge, collab, title, highlight, text, actions, tags, meta, aside, anchors, tone = 'blue', status, children }) {
  const dark = tone === 'blue' || tone === 'red' || tone === 'purple' || tone === 'teal'
  return (
    <>
      <section className={`page-hero page-hero--${tone}`}>
        <div className={`container page-hero__inner ${aside ? 'page-hero__inner--split' : ''}`}>
          <Reveal className="page-hero__text">
            {badge && <span className="page-hero__badge"><Icon name="sparkle" size={14} /> {badge}</span>}
            {eyebrow && <p className="eyebrow eyebrow--hero">{eyebrow}</p>}
            {collab && <p className="page-hero__collab">{collab}</p>}
            <h1>{title}{highlight && <> <span className="page-hero__hl">{highlight}</span></>}</h1>
            {status && <p className="page-hero__status"><Icon name="clock" size={15} /> {status}</p>}
            {text && <p className="page-hero__lead">{text}</p>}
            {meta && (
              <dl className="page-hero__meta">
                {meta.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
            )}
            <Buttons actions={actions} light={dark} />
            {tags && (
              <ul className="tag-list">
                {tags.map((t) => <li key={t}><Icon name="check" size={13} strokeWidth={3} /> {t}</li>)}
              </ul>
            )}
            {children}
          </Reveal>
          {aside && <Reveal className="page-hero__aside" delay={150}>{aside}</Reveal>}
        </div>
      </section>
      {anchors && <AnchorBar anchors={anchors} />}
    </>
  )
}

export function AnchorBar({ anchors, cta }) {
  return (
    <nav className="anchor-bar" aria-label="On this page">
      <div className="container anchor-bar__inner">
        <ul>{anchors.map(([label, id]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
        {cta && <Action to={cta.to} className="btn btn--primary btn--sm">{cta.label}</Action>}
      </div>
    </nav>
  )
}

export function Section({ id, tint, eyebrow, title, highlight, text, tone = 'red', center, aside, children, narrow }) {
  return (
    <section id={id} className={`section ${tint ? `section--${tint}` : ''}`}>
      <div className={`container ${narrow ? 'container--narrow' : ''}`}>
        {(title || eyebrow) && (
          <Reveal className={`section-top ${center ? 'section-top--center' : ''}`}>
            <div className="section-head">
              {eyebrow && <p className={`eyebrow eyebrow--${tone}`}>{eyebrow}</p>}
              {title && <h2>{title}{highlight && <><br /><span className={`text-${tone === 'gold' ? 'blue' : tone}`}>{highlight}</span></>}</h2>}
              {text && <p className="section-head__text">{text}</p>}
            </div>
            {aside}
          </Reveal>
        )}
        {children}
      </div>
    </section>
  )
}

/* Grid of icon cards. items: { icon, title, text, tag, list } */
export function IconCards({ items, cols = 3, numbered, tone = 'blue', compact }) {
  return (
    <ul className={`icon-cards icon-cards--${cols} ${compact ? 'icon-cards--compact' : ''}`}>
      {items.map((it, i) => (
        <Reveal as="li" key={it.title} delay={(i % cols) * 90} className={`icon-card tone-card-${it.tone || tone}`}>
          <div className="icon-card__top">
            {numbered ? <span className="icon-card__num">{String(i + 1).padStart(2, '0')}</span> : null}
            {it.icon && <span className="icon-card__icon"><Icon name={it.icon} size={22} /></span>}
            {it.tag && <span className="chip chip--status">{it.tag}</span>}
          </div>
          <h3>{it.title}</h3>
          {it.sub && <p className="icon-card__sub">{it.sub}</p>}
          {it.text && <p>{it.text}</p>}
          {it.list && <ul className="mini-list">{it.list.map((l) => <li key={l}>{l}</li>)}</ul>}
          {it.link && <Action to={it.link.to} className="text-link">{it.link.label} <Icon name="arrow" size={14} /></Action>}
        </Reveal>
      ))}
    </ul>
  )
}

export function CheckList({ items, cols = 1 }) {
  return (
    <ul className={`check-list check-list--${cols}`}>
      {items.map((it) => (
        <li key={typeof it === 'string' ? it : it.title}>
          <span className="tick"><Icon name="check" size={11} strokeWidth={3} /></span>
          {typeof it === 'string' ? <span>{it}</span> : <span><strong>{it.title}</strong>{it.text && <> — {it.text}</>}</span>}
        </li>
      ))}
    </ul>
  )
}

/* Vertical numbered timeline. items: { title, text, time } */
export function Steps({ items }) {
  return (
    <ol className="steps">
      {items.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 60} className="steps__item">
          <span className="steps__num">{i + 1}</span>
          <div>
            {s.time && <p className="steps__time">{s.time}</p>}
            <h3>{s.title}</h3>
            {s.text && <p>{s.text}</p>}
          </div>
        </Reveal>
      ))}
    </ol>
  )
}

export function Faq({ items }) {
  const [open, setOpen] = useState(0)
  return (
    <div className="faq">
      {items.map(([q, a], i) => (
        <div key={q} className={`faq__item ${open === i ? 'is-open' : ''}`}>
          <button className="faq__q" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            {q} <Icon name={open === i ? 'minus' : 'plus'} size={18} />
          </button>
          <div className="faq__a"><p>{a}</p></div>
        </div>
      ))}
    </div>
  )
}

/* Pricing cards. plans: { name, price, was, note, badge, features[], cta, disabled } */
export function Pricing({ plans }) {
  return (
    <div className="pricing">
      {plans.map((p, i) => (
        <Reveal key={p.name} delay={i * 100} className={`price-card ${p.badge ? 'price-card--featured' : ''}`}>
          {p.badge && <span className="price-card__badge">{p.badge}</span>}
          <h3>{p.name}</h3>
          <p className="price-card__price">{p.price} {p.was && <del>{p.was}</del>}</p>
          {p.note && <p className="price-card__note">{p.note}</p>}
          <CheckList items={p.features} />
          <button className={`btn ${p.badge ? 'btn--primary' : 'btn--outline'} btn--block ${p.disabled ? 'is-disabled' : ''}`} disabled={p.disabled}>{p.cta}</button>
        </Reveal>
      ))}
    </div>
  )
}

/* People grid with initials avatars. people: { name, role, tag, extra } */
export function PeopleGrid({ people, cols = 4 }) {
  return (
    <ul className={`people people--${cols}`}>
      {people.map((p, i) => (
        <Reveal as="li" key={p.name} delay={(i % cols) * 70} className="person">
          <span className="person__avatar" style={{ '--c': COVER_COLORS[i % COVER_COLORS.length] }}>{initials(p.name)}</span>
          {p.tag && <span className="chip">{p.tag}</span>}
          <h3>{p.name}</h3>
          <p>{p.role}</p>
          {p.extra && <p className="person__extra">{p.extra}</p>}
        </Reveal>
      ))}
    </ul>
  )
}

/* Shared enquiry form ("Request a demo or sample pack") */
/** A dropdown that works inside a plain form (value is read with FormData) */
function FormSelect({ name, required, options, 'aria-label': label }) {
  const [v, setV] = useState('')
  return <Select name={name} required={required} value={v} onChange={setV} options={options} placeholder="Choose one" aria-label={label} />
}

export function EnquiryForm({ title = 'Request a demo or sample pack', text = 'Tell us what you teach and we will bring the right books.', button = 'Request a demo', contact }) {
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const fe = err?.fields || {}
  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const v = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true); setErr(null)
    try {
      await api('/contact', { method: 'POST', body: { ...v, kind: contact ? 'CONTACT' : 'DEMO' } })
      setSent(true)
    } catch (ex) { setErr(ex) } finally { setBusy(false) }
  }
  return (
    <form className="form-card" onSubmit={submit}>
      <h3>{title}</h3>
      <p className="form-card__text">{text}</p>
      {sent ? (
        <div className="form-success">
          <Icon name="check" size={20} strokeWidth={3} />
          <div><strong>Thank you! Your message has been sent.</strong><p>Our team will reply by email soon.</p><button type="button" className="text-link" onClick={() => setSent(false)}>Send another message</button></div>
        </div>
      ) : (
        <>
          <div className="form-grid">
            <label className="field"><span>Full name</span><input name="name" required minLength={2} maxLength={80} placeholder="Priya Sharma" />{fe.name && <em className="field-err">{fe.name}</em>}</label>
            <label className="field"><span>Work email</span><input name="email" type="email" required maxLength={254} placeholder="priya@school.edu.in" />{fe.email && <em className="field-err">{fe.email}</em>}</label>
            <label className="field"><span>Phone {contact && <em>Optional</em>}</span><input name="phone" type="tel" maxLength={30} required={!contact} placeholder="+91 98765 43210" /></label>
            <label className="field"><span>{contact ? 'School or organisation' : 'School'}</span><input name="organisation" required maxLength={120} placeholder="Sunrise Public School" /></label>
            {contact ? (
              <div className="field field--full"><span>Enquiring for</span>
                <FormSelect name="topic" aria-label="Enquiring for" options={['School', 'Organisation', 'Parent', 'Other']} />
              </div>
            ) : (
              <>
                <div className="field"><span>You are</span>
                  <FormSelect name="topic" required aria-label="You are" options={['Principal / Director', 'Coordinator', 'Teacher', 'Parent', 'Other']} />
                </div>
                <label className="field"><span>Grades <em>Optional</em></span><input name="grades" maxLength={60} placeholder="Grades 1–3" /></label>
              </>
            )}
            <label className="field field--full"><span>{contact ? 'How can we help?' : <>Anything else? <em>Optional</em></>}</span>
              <textarea name="message" rows="4" maxLength={3000} minLength={contact ? 5 : undefined} required={contact} placeholder={contact ? 'Curriculum for pre-primary, teacher training, a catalogue…' : 'When you are planning to adopt, how many sections, anything you want to see.'} />
              {fe.message && <em className="field-err">{fe.message}</em>}
            </label>
          </div>
          {err && !Object.keys(fe).length && <p className="form-error" role="alert">{err.code === 'OFFLINE' ? 'Server not reachable. Please try again in a moment.' : err.message}</p>}
          <button className="btn btn--primary btn--block" disabled={busy}>{busy ? 'Sending…' : <>{button} <Icon name="arrow" size={16} /></>}</button>
          <p className="form-card__note"><Icon name="lock" size={13} /> We use your details only to answer this enquiry.</p>
        </>
      )}
    </form>
  )
}

