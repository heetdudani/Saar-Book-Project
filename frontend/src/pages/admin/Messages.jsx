import { useEffect, useState } from 'react'
import Icon from '../../components/Icons.jsx'
import { api, fmtDateTime, timeAgo } from '../../api.js'
import { ErrorNote, Spinner } from '../../components/StoreBits.jsx'
import { AdminHead } from './AdminLayout.jsx'
import { useLive } from '../../live.js'
import { dialog } from '../../components/Dialog.jsx'

/* Messages sent from the Contact page and the demo-request form */
export default function Messages() {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [d, setD] = useState(null)
  const [open, setOpen] = useState(null)
  const [error, setError] = useState(null)
  const load = () => {
    const qs = new URLSearchParams({ ...(q && { q }), ...(status && { status }) }).toString()
    return api(`/admin/messages${qs ? `?${qs}` : ''}`).then((r) => { setD(r); setError(null) }).catch(setError)
  }
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [q, status])
  useLive(['messages'], load)

  const mark = async (m, read) => { try { await api(`/admin/messages/${m.id}`, { method: 'PATCH', body: { read } }); load() } catch (e) { setError(e) } }
  const remove = async (m) => {
    if (!(await dialog.confirm({ title: 'Delete this message?', message: `The message from ${m.name} will be deleted for good. This cannot be undone.`, okText: 'Delete', tone: 'danger' }))) return
    try { await api(`/admin/messages/${m.id}`, { method: 'DELETE' }); setOpen(null); load() } catch (e) { setError(e) }
  }
  const toggle = (m) => { setOpen(open === m.id ? null : m.id); if (!m.readAt) mark(m, true) }

  return (
    <>
      <AdminHead title="Messages" text="Enquiries from the Contact page and demo requests. Opening a message marks it as read." />
      {d && (
        <div className="tabs">
          {[['', 'All', d.total], ['unread', 'Unread', d.unread], ['read', 'Read', d.total - d.unread]].map(([v, l, n]) => (
            <button key={v} className={status === v ? 'is-active' : ''} onClick={() => setStatus(v)}>{l}<span className="tabs__count">{n}</span></button>
          ))}
        </div>
      )}
      <div className="filters-bar"><div className="search-field"><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, school or text" aria-label="Search messages" /></div></div>
      <ErrorNote error={error} onRetry={load} />
      {!d ? <Spinner /> : !d.items.length ? (
        <p className="empty">{q || status ? 'No messages match.' : 'No messages yet. Messages sent from the Contact page will appear here.'}</p>
      ) : (
        <ul className="msg-list">
          {d.items.map((m) => (
            <li key={m.id} className={`msg ${m.readAt ? '' : 'msg--unread'} ${open === m.id ? 'is-open' : ''}`}>
              <button className="msg__head" onClick={() => toggle(m)} aria-expanded={open === m.id}>
                <span className="msg__dot" aria-label={m.readAt ? 'Read' : 'Unread'} />
                <span className="msg__who"><strong className="u-name">{m.name}</strong><small>{m.email}{m.organisation ? ` · ${m.organisation}` : ''}</small></span>
                <span className={`badge badge--${m.kind === 'DEMO' ? 'gold' : 'blue'}`}>{m.kind === 'DEMO' ? 'demo request' : 'contact'}</span>
                <span className="msg__time" title={fmtDateTime(m.createdAt)}>{timeAgo(m.createdAt)}</span>
              </button>
              {open === m.id ? (
                <div className="msg__body">
                  <dl>
                    {m.phone && <><dt>Phone</dt><dd><a href={`tel:${m.phone}`}>{m.phone}</a></dd></>}
                    {m.topic && <><dt>{m.kind === 'DEMO' ? 'They are' : 'Enquiring for'}</dt><dd>{m.topic}</dd></>}
                    {m.grades && <><dt>Grades</dt><dd>{m.grades}</dd></>}
                    <dt>Received</dt><dd>{fmtDateTime(m.createdAt)}</dd>
                  </dl>
                  <p className="msg__text">{m.message || <em className="fine">No message text.</em>}</p>
                  <div className="msg__actions">
                    <a className="btn btn--primary btn--sm" href={`mailto:${m.email}?subject=${encodeURIComponent('Re: your message to Saar Books')}`}><Icon name="mail" size={14} /> Reply by email</a>
                    <button className="btn btn--outline btn--sm" onClick={() => mark(m, false)}>Mark as unread</button>
                    <button className="btn btn--outline btn--sm" onClick={() => remove(m)}>Delete</button>
                  </div>
                </div>
              ) : m.message && <p className="msg__preview">{m.message}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
