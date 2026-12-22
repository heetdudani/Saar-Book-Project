import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../../components/Icons.jsx'
import { api, downloadCsv, fmtDate, fmtDateTime } from '../../api.js'
import { Badge, CopyKey, ErrorNote, Spinner, UsageText } from '../../components/StoreBits.jsx'
import { AdminHead } from './AdminLayout.jsx'
import { EventTag } from './Dashboard.jsx'
import { useLive } from '../../live.js'
import Select from '../../components/Select.jsx'
import { dialog } from '../../components/Dialog.jsx'

function GenerateModal({ products, onClose, onDone }) {
  const [f, setF] = useState({ productId: '', count: 1, validityMonths: '', emails: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)
  const product = products.find((p) => p.id === Number(f.productId))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const emails = f.emails.split(/[\n,;]+/).map((e) => e.trim()).filter(Boolean)

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(null)
    try {
      const d = await api('/admin/licenses', { method: 'POST', body: { productId: Number(f.productId), count: Number(f.count), validityMonths: Number(f.validityMonths || product?.validityMonths), assignedEmails: emails } })
      setResult(d.items); onDone()
    } catch (ex) { setError(ex) } finally { setBusy(false) }
  }
  const copyAll = () => { navigator.clipboard?.writeText(result.map((k) => k.code + (k.assignedEmail ? `  (${k.assignedEmail})` : '')).join('\n')); setCopied(true) }

  return (
    <div className="modal" onClick={onClose}>
      <div className="auth auth--wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Generate licence keys">
        <button className="auth__close" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
        {result ? (
          <>
            <h2>{result.length} key{result.length > 1 ? 's' : ''} generated</h2>
            <p className="auth__sub">{result[0].product.title} · valid until {fmtDate(result[0].expiresAt)}</p>
            <ul className="gen-list">{result.map((k) => <li key={k.code}><CopyKey value={k.code} />{k.assignedEmail ? <small>for {k.assignedEmail}</small> : <small>anyone can redeem</small>}</li>)}</ul>
            <div className="hero__btns"><button className="btn btn--primary" onClick={copyAll}><Icon name={copied ? 'check' : 'file'} size={15} /> {copied ? 'Copied' : 'Copy all codes'}</button><button className="btn btn--outline" onClick={onClose}>Done</button></div>
          </>
        ) : (
          <>
            <h2>Generate licence keys</h2>
            <p className="auth__sub">Issue keys manually — for schools paying offline, replacements or demos.</p>
            <form className="form" onSubmit={submit}>
              <div className="field"><span>Product *</span>
                <Select name="productId" required aria-label="Product" placeholder="Choose a product" value={f.productId} invalid={!!error?.fields?.productId}
                  onChange={(v) => setF({ ...f, productId: v, validityMonths: products.find((p) => p.id === Number(v))?.validityMonths || '' })}
                  options={products.map((p) => ({ value: String(p.id), label: p.title + (p.status !== 'PUBLISHED' ? ` (${p.status === 'HOLD' ? 'on hold' : p.status.toLowerCase()})` : '') }))} />
                {error?.fields?.productId && <em className="field-err">{error.fields.productId}</em>}
              </div>
              <div className="form-grid">
                <label className="field"><span>Number of keys *</span><input type="number" min="1" max="200" required value={f.count} onChange={set('count')} />{error?.fields?.count && <em className="field-err">{error.fields.count}</em>}</label>
                <label className="field"><span>Valid for (months) *</span><input type="number" min="1" max="36" required value={f.validityMonths} onChange={set('validityMonths')} placeholder="3" />{error?.fields?.validityMonths && <em className="field-err">{error.fields.validityMonths}</em>}</label>
              </div>
              <label className="field"><span>Assign to accounts <em>optional — one email per line</em></span>
                <textarea rows="3" value={f.emails} onChange={set('emails')} placeholder={'student1@school.in\nstudent2@school.in'} />
                <small className="fine">{emails.length ? `${emails.length} of ${f.count} key(s) will be reserved for these accounts; the rest can be redeemed by anyone.` : 'Leave empty and the first account to redeem each key gets it.'}</small>
                {error?.fields?.assignedEmails && <em className="field-err">{error.fields.assignedEmails}</em>}
              </label>
              {error && !Object.keys(error.fields || {}).length && <ErrorNote error={error} />}
              {product && <p className="fine">Expires {f.validityMonths || product.validityMonths} calendar months from now.</p>}
              <button className="btn btn--primary btn--block" disabled={busy}>{busy ? 'Generating…' : /^\d+$/.test(String(f.count)) && Number(f.count) >= 1 ? `Generate ${f.count} key${Number(f.count) > 1 ? 's' : ''}` : 'Generate keys'}</button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}

function Drawer({ id, onClose, onChanged }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  const load = () => api(`/admin/licenses/${id}`).then(setD).catch(setError)
  useEffect(() => { load() }, [id])
  useLive(['keys', 'usage', 'orders'], load)
  const revoke = async () => {
    const reason = await dialog.prompt({
      title: 'Revoke this licence key?', tone: 'danger', okText: 'Revoke key',
      message: 'Access ends immediately and any open software is closed. The key and its history are kept.',
      label: 'Reason (shown to the user)', defaultValue: 'Revoked by admin',
    })
    if (reason === null) return
    try { await api(`/admin/licenses/${id}`, { method: 'PATCH', body: { action: 'revoke', reason } }); load(); onChanged() } catch (e) { setError(e) }
  }
  const k = d?.key
  return (
    <div className="drawer-bg" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Key details">
        <button className="auth__close" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
        {!d ? (error ? <ErrorNote error={error} /> : <Spinner />) : (
          <>
            <p className="eyebrow eyebrow--red">Licence key</p>
            <h2>{k.product.title} <Badge status={k.status} /></h2>
            <CopyKey value={k.code} />
            <dl className="lic__facts lic__facts--2">
              <div><dt>Issued</dt><dd>{fmtDateTime(k.issuedAt)}</dd></div>
              <div><dt>Expires</dt><dd>{fmtDateTime(k.expiresAt)}</dd></div>
              <div><dt>Source</dt><dd>{k.source === 'ORDER' ? <>Purchase <small>{k.order.ref} · {k.order.buyer.name} ({k.order.buyer.email})</small></> : <>Manual <small>by {k.issuedBy?.name} ({k.issuedBy?.email})</small></>}</dd></div>
              <div><dt>Assigned to</dt><dd>{k.assignedEmail || 'Anyone (first to redeem)'}</dd></div>
              <div><dt>Activated by</dt><dd>{k.activatedBy ? <>{k.activatedBy.name}<small>{k.activatedBy.email}</small></> : 'Not yet'}</dd></div>
              <div><dt>Activated at</dt><dd>{fmtDateTime(k.activatedAt)}</dd></div>
              {k.revokedAt && <div><dt>Revoked</dt><dd>{fmtDateTime(k.revokedAt)}<small>by {k.revokedBy} — {k.revokeReason}</small></dd></div>}
            </dl>
            <ErrorNote error={error} />
            {k.status !== 'REVOKED' && <div className="drawer__actions"><button className="btn btn--outline btn--sm btn--danger" onClick={revoke}>Revoke key</button><small className="fine">Ends access at once. History is kept.</small></div>}
            <h3>Software usage</h3>
            {d.sessions.length ? (
              <ul className="sess-list">
                {d.sessions.map((s) => (
                  <li key={s.id} className={s.inUse ? 'is-live' : ''}>
                    <span className={`live-dot ${s.inUse ? 'is-on' : ''}`} />
                    <div><strong>{s.inUse ? 'In use now' : `${s.minutes} min`}</strong><small>Opened {fmtDateTime(s.startedAt)}{s.endedAt && ` · closed ${fmtDateTime(s.endedAt)}`}{s.endReason && s.endReason !== 'CLOSED' && ` (${s.endReason.toLowerCase()})`}</small><small>{s.device}</small></div>
                  </li>
                ))}
              </ul>
            ) : <p className="fine">Not opened yet.</p>}
            <h3>History</h3>
            <ul className="timeline">
              {d.events.map((e, i) => (
                <li key={i}><EventTag type={e.type} /><div><strong className="u-name">{e.user ? `${e.user.name}${e.user.role === 'ADMIN' ? ' (admin)' : ''}` : e.type === 'ISSUED' ? 'System (order paid)' : '—'}</strong>{e.reason && <small>{e.reason.replace(/_/g, ' ').toLowerCase()}</small>}</div><small>{fmtDateTime(e.at)}</small></li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  )
}

export default function Keys() {
  const [params, setParams] = useSearchParams()
  const [d, setD] = useState(null)
  const [products, setProducts] = useState([])
  const [error, setError] = useState(null)
  const [open, setOpen] = useState(null)
  const f = { q: params.get('q') || '', productId: params.get('productId') || '', status: params.get('status') || '', source: params.get('source') || '' }
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString()
  const [q, setQ] = useState(f.q)

  const load = () => { setError(null); api(`/admin/licenses?${qs}`).then(setD).catch(setError) }
  useEffect(load, [qs])
  useLive(['keys', 'usage', 'orders', 'products'], load)
  useEffect(() => { api('/admin/products').then((r) => setProducts(r.items)).catch(() => {}) }, [])
  useEffect(() => { const t = setTimeout(() => setP('q', q), 300); return () => clearTimeout(t) }, [q])
  function setP(k, v) { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); if ((n.get(k) || '') !== (params.get(k) || '')) setParams(n, { replace: true }) }
  const generating = params.get('generate') === '1'

  return (
    <>
      <AdminHead title="Licence keys" text="Every key in one place — from issue to activation.">
        <button className="btn btn--outline" onClick={() => downloadCsv(`/admin/licenses?${qs}&format=csv`, 'licence-keys.csv')}><Icon name="download" size={16} /> Export CSV</button>
        <button className="btn btn--primary" onClick={() => setP('generate', '1')}><Icon name="key" size={16} /> Generate keys</button>
      </AdminHead>
      {d && (
        <div className="tabs">
          {[['', 'All'], ['UNUSED', 'Unused'], ['ACTIVATED', 'Activated'], ['EXPIRED', 'Expired'], ['REVOKED', 'Revoked']].map(([v, l]) => (
            <button key={v} className={f.status === v ? 'is-active' : ''} onClick={() => setP('status', v)}>{l}{v && <span className="tabs__count">{d.counts[v]}</span>}</button>
          ))}
        </div>
      )}
      <div className="filters-bar">
        <div className="search-field"><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search code, user or order" aria-label="Search keys" /></div>
        <Select size="sm" value={String(f.productId || '')} onChange={(v) => setP('productId', v)} aria-label="Product" options={[{ value: '', label: 'All products' }, ...products.map((p) => ({ value: String(p.id), label: p.title }))]} />
        <Select size="sm" value={f.source} onChange={(v) => setP('source', v)} aria-label="Source" options={[{ value: '', label: 'Purchase + manual' }, { value: 'ORDER', label: 'Purchases' }, { value: 'MANUAL', label: 'Manual' }]} />
      </div>
      <ErrorNote error={error} onRetry={load} />
      {!d ? <Spinner /> : (
        <div className="table-wrap">
          <table className="table table--click">
            <thead><tr><th>Code</th><th>Product</th><th>Status</th><th>Issued</th><th>Expires</th><th>Issued via</th><th>Assigned to</th><th>Activated by</th><th>Usage</th></tr></thead>
            <tbody>
              {d.items.map((k) => (
                <tr key={k.id} onClick={() => setOpen(k.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(k.id)}>
                  <td><code>{k.code}</code></td>
                  <td>{k.product.title}</td>
                  <td><Badge status={k.status} /></td>
                  <td><small>{fmtDateTime(k.issuedAt)}</small></td>
                  <td><small>{fmtDate(k.expiresAt)}</small></td>
                  <td>{k.source === 'ORDER' ? <><Badge status="ORDER" /><small>{k.order.ref} · {k.order.buyer.name}</small></> : <><Badge status="MANUAL" /><small>by {k.issuedBy?.name}</small></>}</td>
                  <td><small>{k.assignedEmail || '—'}</small></td>
                  <td>{k.activatedBy ? <><strong>{k.activatedBy.name}</strong><small>{fmtDateTime(k.activatedAt)}</small></> : <small>—</small>}</td>
                  <td>{k.activatedBy ? <UsageText usage={k.usage} compact /> : <small>—</small>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!d.items.length && <div className="empty"><Icon name="key" size={28} /><h3>No keys match.</h3><button className="text-link" onClick={() => setParams({})}>Clear filters</button></div>}
        </div>
      )}
      {generating && <GenerateModal products={products} onClose={() => setP('generate', '')} onDone={load} />}
      {open && <Drawer id={open} onClose={() => setOpen(null)} onChanged={load} />}
      <p className="fine">Tip: open <Link className="text-link" to="/admin/orders">Orders</Link> to see keys grouped by purchase.</p>
    </>
  )
}
