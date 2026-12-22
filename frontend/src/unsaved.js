// Remembers if a page has unsaved edits, so links can ask before leaving.
import { dialog } from './components/Dialog.jsx'

let dirty = false
let go = null // router navigate, set by AdminLayout
export const setUnsaved = (v) => { dirty = !!v }
export const hasUnsaved = () => dirty
export const setNavigator = (fn) => { go = fn }

/** Resolves true when it is fine to leave (no edits, or the user chose to leave). */
export async function confirmLeave() {
  if (!dirty) return true
  const ok = await dialog.confirm({
    title: 'Leave without saving?',
    message: 'You have unsaved changes on this page. If you leave now they will be lost.',
    okText: 'Leave page', cancelText: 'Stay here', tone: 'warning',
  })
  if (ok) dirty = false
  return ok
}

/** For <Link onClick>: stops the navigation and asks first when there are unsaved edits. */
export function guardLink(e) {
  if (!dirty) return
  e.preventDefault()
  const href = e.currentTarget.getAttribute('href')
  confirmLeave().then((ok) => { if (ok && href) (go ? go(href) : (window.location.href = href)) })
}
