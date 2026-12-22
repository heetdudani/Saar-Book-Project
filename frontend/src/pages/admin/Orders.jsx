import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icons.jsx'
import { api, money, fmtDateTime } from '../../api.js'
import { Badge, CopyKey, ErrorNote, Spinner, UsageText } from '../../components/StoreBits.jsx'
import { AdminHead } from './AdminLayout.jsx'
import { useLive } from '../../live.js'
import Select from '../../components/Select.jsx'

export default function Orders() {
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  const [q, setQ] = useState(() => new URLSearchParams(window.location.search).get('q') || '') // dashboard links here with ?q=<order ref>
  const [status, setStatus] = useState(() => new URLSearchParams(window.location.search).get('status') || '') // dashboard links here with ?status=
  const [open, setOpen] = useState(null)
  const load = () => api(`/admin/orders?${new URLSearchParams({ q, status })}`).then(setD).catch(setError)
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [q, status])
  useLive(['orders', 'keys', 'usage'], load)

  return (
    <>
      <AdminHead title="Orders" text="Every checkout, including failed and cancelled payments (which never create keys)." />
      <div className="filters-bar">
        <div className="search-field"><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order reference or buyer" aria-label="Search orders" /></div>
        <Select size="sm" value={status} onChange={setStatus} aria-label="Status" options={[{ value: '', label: 'All statuses' }, { value: 'PAID', label: 'Paid' }, { value: 'PENDING', label: 'Awaiting payment' }, { value: 'FAILED', label: 'Failed' }, { value: 'CANCELLED', label: 'Cancelled' }]} />
      </div>
      <ErrorNote error={error} onRetry={load} />
      {!d ? <Spinner /> : (
        <div className="table-wrap">
          <table className="table table--click">
            <thead><tr><th>Order</th><th>Buyer</th><th>Product</th><th>Qty × price</th><th>Total</th><th>Status</th><th>Keys</th><th>Date</th></tr></thead>
            <tbody>
              {d.items.map((o) => (
                <Fragment key={o.ref}>
                  <tr key={o.ref} onClick={() => setOpen(open === o.ref ? null : o.ref)}>
                    <td><code>{o.ref}</code></td>
                    <td className="cell-name"><strong className="u-name">{o.buyer.name}</strong><small>{o.buyer.email}</small></td>
                    <td>{o.product.title}</td>
                    <td>{o.quantity} × {money(o.unitPrice)}</td>
                    <td><strong>{money(o.total)}</strong></td>
                    <td><Badge status={o.status} /></td>
                    <td>{o.keySummary.total ? <small>{o.keySummary.activated} activated · {o.keySummary.unused} unused</small> : <small>none</small>}</td>
                    <td><small>{fmtDateTime(o.createdAt)}</small></td>
                  </tr>
                  {open === o.ref && o.keys.length > 0 && (
                    <tr key={o.ref + '-k'} className="row-detail"><td colSpan="8">
                      <ul className="mini-keys">{o.keys.map((k) => <li key={k.code}><CopyKey value={k.code} /><Badge status={k.status} /><small>{k.activatedBy ? `${k.activatedBy.name} · ${fmtDateTime(k.activatedAt)}` : 'not redeemed yet'}</small>{k.activatedBy && <UsageText usage={k.usage} compact />}</li>)}</ul>
                      <Link className="text-link" to={`/admin/keys?q=${o.ref}`}>Open in Licence keys →</Link>
                    </td></tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
          {!d.items.length && <p className="empty">No orders match.</p>}
        </div>
      )}
    </>
  )
}
