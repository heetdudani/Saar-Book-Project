// "Open software" straight from an order: opens it if it is active on this account,
// otherwise offers to use one of the order's unused keys on this account first.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from './Icons.jsx'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { dialog } from './Dialog.jsx'

export default function OpenSoftware({ product, keys = [], active, onActivated, size = 'sm', inUse }) {
  const { user } = useAuth()
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  const cls = `btn btn--green${size === 'sm' ? ' btn--sm' : ''}`

  if (active) return <Link className={cls} to={`/play/${product.slug}`}><Icon name="play" size={14} /> {inUse ? 'Open (in use)' : 'Open software'}</Link>

  const unused = keys.filter((k) => k.status === 'UNUSED')
  if (!unused.length) return null

  const useOne = async () => {
    const key = unused[0]
    const ok = await dialog.confirm({
      title: `Use one key on your account?`, tone: 'info', okText: 'Use key and open', cancelText: 'Not now',
      message: `Key ${key.code} will be activated for ${user.email}, and ${product.title} opens right away.\n${unused.length - 1} unused key${unused.length - 1 === 1 ? '' : 's'} will be left to share.`,
    })
    if (!ok) return
    setBusy(true)
    try {
      await api('/licenses/activate', { method: 'POST', body: { code: key.code, productId: product.id } })
      onActivated?.()
      nav(`/play/${product.slug}`)
    } catch (e) {
      await dialog.alert({ title: 'Could not use this key', message: e.message, tone: 'danger' })
    } finally { setBusy(false) }
  }
  return <button className={cls} onClick={useOne} disabled={busy}><Icon name="play" size={14} /> {busy ? 'Activating…' : 'Use a key & open'}</button>
}
