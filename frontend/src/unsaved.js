// Remembers if a page has unsaved edits, so links can ask before leaving.
let dirty = false
export const setUnsaved = (v) => { dirty = !!v }
export const hasUnsaved = () => dirty
export function confirmLeave() {
  if (!dirty) return true
  const ok = window.confirm('You have unsaved changes. Leave this page without saving?')
  if (ok) dirty = false
  return ok
}
/** For <Link onClick>: stops the navigation if the user chooses to stay. */
export const guardLink = (e) => { if (!confirmLeave()) e.preventDefault() }
