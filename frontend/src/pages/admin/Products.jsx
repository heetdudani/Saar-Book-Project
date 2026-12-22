import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icons.jsx'
import { api, money, fmtDate } from '../../api.js'
import { Badge, ErrorNote, Spinner } from '../../components/StoreBits.jsx'
import { AdminHead } from './AdminLayout.jsx'
import { useLive } from '../../live.js'

export default function Products() {
  const [d, setD] = useState(null)
  const [list, setList] = useState([])
  const [error, setError] = useState(null)
  const [f, setF] = useState({ q: '', category: '', audience: '', status: '' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const drag = useRef(null)
  const filtered = Object.values(f).some(Boolean)

  const load = () => {
    setError(null)
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString()
    api(`/admin/products?${qs}`).then((r) => { setD(r); setList(r.items) }).catch(setError)
  }
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [f])
  useLive(['products', 'keys'], () => { if (!saving) load() })

  const saveOrder = async (next) => {
    setList(next); setSaving(true); setSaved(false)
    try { await api('/admin/products/reorder', { method: 'PUT', body: { ids: next.map((p) => p.id) } }); setSaved(true); setTimeout(() => setSaved(false), 2000) }
    catch (e) { setError(e); load() } finally { setSaving(false) }
  }
  const move = (from, to) => {
    if (to < 0 || to >= list.length || from === to) return
    const next = [...list]; const [it] = next.splice(from, 1); next.splice(to, 0, it); saveOrder(next)
  }
  const setStatus = async (p, status) => { try { await api(`/admin/products/${p.id}`, { method: 'PATCH', body: { status } }); load() } catch (e) { setError(e) } }
  const remove = async (p) => {
    if (!confirm(`Delete “${p.title}”?\n\nThe listing will be removed. Past orders and licence keys are kept, and existing keys keep working.`)) return
    try { await api(`/admin/products/${p.id}`, { method: 'DELETE' }); load() } catch (e) { setError(e) }
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  return (
    <>
      <AdminHead title="Products" text="Drag rows to change the order customers see. Drafts and products on hold stay hidden from the store.">
        <Link to="/admin/products/new" className="btn btn--primary"><Icon name="plus" size={16} /> Add software</Link>
      </AdminHead>
      <div className="filters-bar">
        <div className="search-field"><Icon name="search" size={16} /><input value={f.q} onChange={set('q')} placeholder="Search by title" aria-label="Search by title" /></div>
        <select value={f.category} onChange={set('category')} aria-label="Category"><option value="">All categories</option>{d?.categories.map((c) => <option key={c}>{c}</option>)}</select>
        <select value={f.audience} onChange={set('audience')} aria-label="Audience"><option value="">All audiences</option>{d?.audiences.map((c) => <option key={c}>{c}</option>)}</select>
        <select value={f.status} onChange={set('status')} aria-label="Status"><option value="">All statuses</option><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option><option value="HOLD">On hold</option></select>
        {filtered && <button className="text-link" onClick={() => setF({ q: '', category: '', audience: '', status: '' })}>Clear</button>}
        <span className="fine save-state">{saving ? 'Saving order…' : saved ? '✓ Order saved' : filtered ? 'Clear filters to reorder' : 'Drag ⋮⋮ to reorder'}</span>
      </div>
      <ErrorNote error={error} onRetry={load} />
      {!d ? <Spinner /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th aria-label="Order" /><th>#</th><th>Product</th><th>Price</th><th>Audience</th><th>Status</th><th>Keys</th><th>Updated</th><th /></tr></thead>
            <tbody>
              {list.map((p, i) => (
                <tr key={p.id} draggable={!filtered}
                  onDragStart={() => { drag.current = i }} onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { move(drag.current, i); drag.current = null }} className={filtered ? '' : 'is-draggable'}>
                  <td className="drag-cell">
                    {!filtered && <>
                      <span className="drag-handle" aria-hidden="true">⋮⋮</span>
                      <span className="move-btns"><button aria-label={`Move ${p.title} up`} onClick={() => move(i, i - 1)} disabled={i === 0}>▲</button><button aria-label={`Move ${p.title} down`} onClick={() => move(i, i + 1)} disabled={i === list.length - 1}>▼</button></span>
                    </>}
                  </td>
                  <td>{filtered ? p.sortOrder : i + 1}</td>
                  <td><div className="cell-sw">{p.thumbnail ? <img src={p.thumbnail} alt="" /> : <span className="cell-sw__ph"><Icon name="image" size={16} /></span>}<div><strong>{p.title}</strong><small>{p.category || 'No category'}</small></div></div></td>
                  <td>{money(p.price)}</td>
                  <td><small>{p.audience || '—'}</small></td>
                  <td><Badge status={p.status} /></td>
                  <td>{p.keyCount}</td>
                  <td><small>{fmtDate(p.updatedAt)}</small></td>
                  <td className="cell-actions">
                    <Link to={`/admin/products/${p.id}`} className="btn btn--outline btn--sm">Edit</Link>
                    <Link to={`/software/${p.slug}`} target="_blank" className="btn btn--outline btn--sm" title="Preview" aria-label={`Preview ${p.title}`}><Icon name="eye" size={14} /></Link>
                    {p.status !== 'PUBLISHED' && <button className="btn btn--primary btn--sm" onClick={() => setStatus(p, 'PUBLISHED')}>Publish</button>}
                    {p.status === 'PUBLISHED' && <button className="btn btn--outline btn--sm" onClick={() => setStatus(p, 'HOLD')}>Hold</button>}
                    <button className="icon-btn" aria-label={`Delete ${p.title}`} title="Delete" onClick={() => remove(p)}><Icon name="close" size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length && <p className="empty">{filtered ? 'No products match these filters.' : 'No products yet. Add your first one.'}</p>}
        </div>
      )}
    </>
  )
}
