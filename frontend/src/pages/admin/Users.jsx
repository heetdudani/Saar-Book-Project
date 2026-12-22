import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icons.jsx'
import { api, money, fmtDate, timeAgo } from '../../api.js'
import { ErrorNote, Spinner } from '../../components/StoreBits.jsx'
import { AdminHead } from './AdminLayout.jsx'
import { useLive } from '../../live.js'

export default function Users() {
  const [q, setQ] = useState('')
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  const load = () => api(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`).then(setD).catch(setError)
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [q])
  useLive(['users', 'orders', 'keys'], load)
  return (
    <>
      <AdminHead title="Users" text="Customers and admins. Only admins can manage products and issue or revoke keys." />
      <div className="filters-bar"><div className="search-field"><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" aria-label="Search users" /></div></div>
      <ErrorNote error={error} onRetry={load} />
      {!d ? <Spinner /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>User</th><th>Role</th><th>Joined</th><th>Paid orders</th><th>Spent</th><th>Keys activated</th><th>Last login</th><th /></tr></thead>
            <tbody>
              {d.items.map((u) => (
                <tr key={u.id}>
                  <td className="cell-name"><strong className="u-name">{u.name}</strong><small>{u.email}</small></td>
                  <td><span className={`badge badge--${u.role === 'ADMIN' ? 'red' : 'dark'}`}>{u.role.toLowerCase()}</span></td>
                  <td>{fmtDate(u.createdAt)}</td>
                  <td>{u.orders}</td>
                  <td>{money(u.spent)}</td>
                  <td>{u.activatedKeys}</td>
                  <td><small>{timeAgo(u.lastLoginAt)}</small></td>
                  <td><Link className="text-link" to={`/admin/keys?q=${encodeURIComponent(u.email)}`}>Keys →</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!d.items.length && <p className="empty">No users match.</p>}
        </div>
      )}
    </>
  )
}
