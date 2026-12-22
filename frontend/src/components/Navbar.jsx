import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icons.jsx'
import Logo from './Logo.jsx'
import { NAV } from '../data.js'
import { api, money } from '../api.js'
import { useAuth } from '../auth.jsx'
import { LoginForm } from './StoreBits.jsx'

function AuthModal() {
  const { modal, setModal } = useAuth()
  if (!modal) return null
  return (
    <div className="modal" role="dialog" aria-modal="true" onClick={() => setModal(null)}>
      <div className="auth" onClick={(e) => e.stopPropagation()}>
        <button className="auth__close" aria-label="Close" onClick={() => setModal(null)}><Icon name="close" /></button>
        <LoginForm key={modal} initial={modal} />
      </div>
    </div>
  )
}

function SearchModal({ onClose }) {
  const [q, setQ] = useState('')
  const [items, setItems] = useState(null)
  const navigate = useNavigate()
  useEffect(() => { api('/products').then((d) => setItems(d.items)).catch(() => setItems([])) }, [])
  const results = (items || []).filter((p) => `${p.title} ${p.category} ${p.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="modal modal--top" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="search" onClick={(e) => e.stopPropagation()}>
        <div className="search__bar">
          <Icon name="search" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search software…" aria-label="Search software" />
          <button aria-label="Close search" onClick={onClose}><Icon name="close" /></button>
        </div>
        <ul className="search__list">
          {items === null && <li className="search__empty">Loading…</li>}
          {results.map((p) => (
            <li key={p.id}><button onClick={() => { navigate(`/software/${p.slug}`); onClose() }}>
              <span><strong>{p.title}</strong> <small>{p.category} · {money(p.price)}</small></span><Icon name="arrow" size={14} />
            </button></li>
          ))}
          {items && !results.length && <li className="search__empty">Nothing found for “{q}”.</li>}
        </ul>
      </div>
    </div>
  )
}

function UserMenu() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  return (
    <div className="user-menu" onMouseLeave={() => setOpen(false)}>
      <button className="user-menu__btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="user-menu__avatar">{user.name[0]}</span><span className="user-menu__name">{user.name.split(' ')[0]}</span><Icon name="chevron" size={14} />
      </button>
      <ul className={`dropdown dropdown--right ${open ? 'is-open' : ''}`}>
        <li className="user-menu__who"><strong className="u-name">{user.name}</strong><small>{user.email}</small></li>
        <li><Link to="/account" onClick={() => setOpen(false)}>My software</Link></li>
        <li><Link to="/account?tab=orders" onClick={() => setOpen(false)}>My orders</Link></li>
        <li><Link to="/account?tab=apply" onClick={() => setOpen(false)}>Apply licence code</Link></li>
        {user.role === 'ADMIN' && <li><Link to="/admin" onClick={() => setOpen(false)}>Admin panel</Link></li>}
        <li><button onClick={() => { logout(); setOpen(false); nav('/') }}>Log out</button></li>
      </ul>
    </div>
  )
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState(false)
  const { user, openLogin, openSignup, logout } = useAuth()
  const { pathname, search: qs } = useLocation()

  useEffect(() => { setOpen(false) }, [pathname, qs])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        <Logo />
        <nav className={`navbar__nav ${open ? 'is-open' : ''}`} aria-label="Main">
          <ul>
            {NAV.map((item) => (
              <li key={item.label} className="navbar__item">
                <NavLink className="navbar__link" to={item.to} end={item.to === '/'}>{item.label}</NavLink>
              </li>
            ))}
            {user?.role === 'ADMIN' && <li className="navbar__item"><NavLink className="navbar__link" to="/admin">Admin</NavLink></li>}
          </ul>
          <div className="navbar__mobile-auth">
            {user
              ? <button className="btn btn--outline" onClick={logout}>Log out (<span className="clip-name">{user.name.split(' ')[0]}</span>)</button>
              : <><button className="btn btn--outline" onClick={openLogin}>Log in</button><button className="btn btn--primary" onClick={openSignup}>Create account</button></>}
          </div>
        </nav>
        <div className="navbar__actions">
          <button className="icon-btn" aria-label="Search software" onClick={() => setSearch(true)}><Icon name="search" /></button>
          <span className="navbar__divider" />
          {user ? <UserMenu /> : (
            <>
              <button className="navbar__login" onClick={openLogin}>Log in</button>
              <button className="btn btn--primary btn--sm" onClick={openSignup}>Create account</button>
            </>
          )}
          <button className="icon-btn navbar__burger" aria-label={open ? 'Close menu' : 'Open navigation menu'} onClick={() => setOpen(!open)}>
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>
      <AuthModal />
      {search && <SearchModal onClose={() => setSearch(false)} />}
    </header>
  )
}
