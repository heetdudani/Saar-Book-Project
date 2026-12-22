import { useEffect, useState } from 'react'
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom'
import Icon from '../../components/Icons.jsx'
import { useAuth } from '../../auth.jsx'
import { NeedLogin, Spinner } from '../../components/StoreBits.jsx'
import { useLive, useLiveStatus } from '../../live.js'
import { api } from '../../api.js'
import { guardLink, confirmLeave, setNavigator } from '../../unsaved.js'

const NAV = [
  ['', 'Dashboard', 'grid'],
  ['products', 'Products', 'laptop'],
  ['keys', 'Licence keys', 'key'],
  ['orders', 'Orders', 'cart'],
  ['users', 'Users', 'users'],
  ['messages', 'Messages', 'mail'],
  ['settings', 'Settings', 'filter'],
]

export default function AdminLayout() {
  const { user, ready, logout } = useAuth()
  const navigate = useNavigate()
  useEffect(() => { setNavigator(navigate); return () => setNavigator(null) }, [navigate])
  const live = useLiveStatus()
  const [unread, setUnread] = useState(0)
  const isAdmin = user?.role === 'ADMIN'
  const loadUnread = () => { if (isAdmin) api('/admin/messages?status=unread').then((d) => setUnread(d.unread)).catch(() => {}) }
  useEffect(loadUnread, [isAdmin])
  useLive(['messages'], loadUnread)
  if (!ready) return <Spinner />
  if (!user) return <NeedLogin title="Admin login" />
  if (user.role !== 'ADMIN') return <section className="section"><div className="container empty empty--big"><Icon name="lock" size={34} /><h1>Admins only</h1><p>You are logged in as {user.email}.</p><Link to="/" className="btn btn--primary">Go home</Link></div></section>

  return (
    <div className="admin">
      <aside className="admin__side">
        <Link to="/" className="admin__brand" title="Back to store" onClick={guardLink}>Saar Books <span>admin</span></Link>
        <nav>
          {NAV.map(([to, label, icon]) => (
            <NavLink key={to} to={`/admin${to ? '/' + to : ''}`} end={!to} className={({ isActive }) => (isActive ? 'is-active' : '')} onClick={guardLink}>
              <Icon name={icon} size={18} /> {label}{to === 'messages' && unread > 0 && <span className="nav-badge">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <p className={`admin__live ${live === 'live' ? 'is-on' : ''}`}><span className={`live-dot ${live === 'live' ? 'is-on' : ''}`} /> {live === 'live' ? 'Live updates on' : 'Reconnecting…'}</p>
        <div className="admin__me">
          <span className="user-menu__avatar">{user.name[0]}</span>
          <div><strong>{user.name}</strong><small>{user.email}</small></div>
          <button className="icon-btn" aria-label="Log out" onClick={async () => { if (await confirmLeave()) logout() }}><Icon name="logout" size={18} /></button>
        </div>
      </aside>
      <main className="admin__main"><Outlet /></main>
    </div>
  )
}

export function AdminHead({ title, text, children }) {
  return (
    <div className="admin-head">
      <div><h1>{title}</h1>{text && <p>{text}</p>}</div>
      {children && <div className="admin-head__actions">{children}</div>}
    </div>
  )
}
