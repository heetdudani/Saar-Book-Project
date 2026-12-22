// Simple in-memory limit on failed attempts (login, key activation, contact form).
// Kept on globalThis so it survives hot reload in dev. Resets when the server restarts.
const g = globalThis
const store = g.__sbLimits || (g.__sbLimits = new Map())

const fresh = (key, windowMs) => {
  const t = Date.now()
  const list = (store.get(key) || []).filter((at) => t - at < windowMs)
  store.set(key, list)
  return list
}

/** Throws-style check: returns seconds to wait if the limit is reached, else 0. */
export function waitSeconds(key, limit, windowMs) {
  const list = fresh(key, windowMs)
  if (list.length < limit) return 0
  return Math.max(1, Math.ceil((list[0] + windowMs - Date.now()) / 1000))
}
export function addAttempt(key) { const list = store.get(key) || []; list.push(Date.now()); store.set(key, list) }
export function clearAttempts(key) { store.delete(key) }
export const inWords = (s) => (s >= 90 ? `${Math.ceil(s / 60)} minutes` : `${s} seconds`)
