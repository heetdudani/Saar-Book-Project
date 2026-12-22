import { useEffect, useState } from 'react'
import Icon from '../../components/Icons.jsx'
import { api, fmtDate } from '../../api.js'
import { ErrorNote, Spinner } from '../../components/StoreBits.jsx'
import { AdminHead } from './AdminLayout.jsx'

const addMonths = (d, m) => { const x = new Date(d); const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + m); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x }

export default function Settings() {
  const [v, setV] = useState(null)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)
  useEffect(() => { api('/admin/settings').then((d) => setV(String(d.defaultValidityMonths))).catch(setError) }, [])
  const save = async (e) => {
    e.preventDefault(); setError(null); setSaved(false)
    try { const d = await api('/admin/settings', { method: 'PUT', body: { defaultValidityMonths: Number(v) } }); setV(String(d.defaultValidityMonths)); setSaved(true) } catch (ex) { setError(ex) }
  }
  if (v === null) return error ? <ErrorNote error={error} /> : <Spinner />
  return (
    <>
      <AdminHead title="Settings" />
      <form className="panel settings" onSubmit={save}>
        <h2>Default licence validity</h2>
        <p className="fine">Used for new products and as the starting value when generating keys. Existing products and keys are not changed.</p>
        <label className="field"><span>Months from issue</span><input type="number" min="1" max="36" value={v} onChange={(e) => { setV(e.target.value); setSaved(false) }} /></label>
        <p className="fine">Example: a key issued now expires on <strong>{Number(v) > 0 ? fmtDate(addMonths(Date.now(), Number(v))) : '—'}</strong> at the same time of day. Activation does not restart the clock.</p>
        <ErrorNote error={error} />
        {saved && <p className="form-ok"><Icon name="check" size={16} /> Saved. New keys will use {v} months.</p>}
        <button className="btn btn--primary">Save</button>
      </form>
    </>
  )
}
