import { Link } from 'react-router-dom'
import Icon from './Icons.jsx'
import Logo from './Logo.jsx'
import { BRAND, FOOTER_COLS, LEGAL } from '../data.js'

const SOCIAL = ['facebook', 'instagram', 'youtube', 'linkedin']

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <Logo />
            <p>Classroom software from {BRAND.name}. Buy accounts for your class, share the licence keys, and track every key from purchase to activation.</p>
            <ul className="footer__social">
              {SOCIAL.map((s) => <li key={s}><a href="#" aria-label={`${BRAND.name} on ${s}`}><Icon name={s} size={15} /></a></li>)}
            </ul>
          </div>
          <nav className="footer__cols footer__cols--3" aria-label="Footer">
            {FOOTER_COLS.map((c) => (
              <div key={c.title}>
                <h2>{c.title}</h2>
                <ul>{c.links.map(([label, to]) => <li key={label}><Link to={to}>{label}</Link></li>)}</ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="footer__contact footer__contact--row">
          <a href={`tel:${BRAND.phone}`} className="contact-card"><span className="contact-card__icon"><Icon name="phone" size={14} /></span><small>Call us</small>{BRAND.phone}</a>
          <a href={`mailto:${BRAND.email}`} className="contact-card"><span className="contact-card__icon"><Icon name="mail" size={14} /></span><small>Email us</small>{BRAND.email}</a>
          <div className="contact-card"><span className="contact-card__icon tone-gold"><Icon name="pin" size={14} /></span><small>Head office</small>{BRAND.headOffice}</div>
        </div>
      </div>
      <div className="footer__legal">
        <div className="container footer__legal-inner">
          <p>© 2026 {BRAND.legal}</p>
          <ul>{LEGAL.map(([l, to]) => <li key={l}><Link to={to}>{l}</Link></li>)}</ul>
        </div>
      </div>
    </footer>
  )
}
