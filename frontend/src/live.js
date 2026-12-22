// Real-time updates: one shared EventSource to /api/events.
// Pages call useLive(topics, reload) and reload their own data when something changes.
import { useEffect, useRef, useState } from 'react'
import { API_URL } from './api.js'

let source = null
let status = 'connecting'
let hadError = false
const listeners = new Set()
const statusListeners = new Set()

function setStatus(s) { status = s; statusListeners.forEach((fn) => fn(s)) }

function connect() {
  if (source || typeof EventSource === 'undefined') return
  source = new EventSource(`${API_URL}/api/events`)
  source.addEventListener('ready', () => {
    setStatus('live')
    // After a reconnect we may have missed events: tell every page to reload once
    if (hadError) { hadError = false; listeners.forEach((fn) => fn({ topic: '*' })) }
  })
  source.addEventListener('change', (e) => {
    let data = {}
    try { data = JSON.parse(e.data) } catch { /* ignore */ }
    listeners.forEach((fn) => fn(data))
  })
  source.onerror = () => { hadError = true; setStatus('reconnecting') } // EventSource retries by itself
}

/** Calls reload() (debounced) whenever one of the topics changes. Topics: products, orders, keys, usage, users, settings, messages */
export function useLive(topics, reload) {
  const cb = useRef(reload)
  cb.current = reload
  const key = topics.join(',')
  useEffect(() => {
    connect()
    let t
    const fn = (e) => {
      if (e.topic !== '*' && !topics.includes(e.topic)) return
      clearTimeout(t)
      t = setTimeout(() => cb.current?.(), 250)
    }
    listeners.add(fn)
    return () => { clearTimeout(t); listeners.delete(fn) }
  }, [key])
}

export function useLiveStatus() {
  const [s, setS] = useState(status)
  useEffect(() => { connect(); statusListeners.add(setS); setS(status); return () => statusListeners.delete(setS) }, [])
  return s
}
