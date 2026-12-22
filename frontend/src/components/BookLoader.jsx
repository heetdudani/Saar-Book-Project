import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../auth.jsx'

const Page = () => <div className="bl-page"><div className="bl-face" /><div className="bl-face bl-face--back" /></div>

/** Open book with pages turning. Used for every loading state. */
export function BookLoader({ label = 'Loading', size, brand = false }) {
  return (
    <div className={`bl${size === 'sm' ? ' bl--sm' : ''}`} role="status" aria-live="polite">
      <div>
        <div className="bl-book">
          <div className="bl-tilt">
            <div className="bl-cover" /><div className="bl-side bl-side--l" /><div className="bl-side bl-side--r" />
            <Page /><Page /><Page /><Page />
          </div>
        </div>
        <div className="bl-shadow" />
      </div>
      <div className="bl-text">
        {brand && <span className="bl-brand"><b>Saar</b> Books</span>}
        <span className="bl-label">{String(label).replace(/[.…]+$/, '')}<i /></span>
      </div>
    </div>
  )
}

/**
 * Full-screen loader: shown for a short moment when moving to another page
 * (URL path changes), and on refresh while the saved login is checked.
 */
const REDIRECT_MS = 450

export function PageLoader() {
  const { pathname } = useLocation()
  const { ready } = useAuth()
  const [moving, setMoving] = useState(false)
  const last = useRef(pathname)

  useEffect(() => {
    if (last.current === pathname) return // first load (and React dev double-run)
    last.current = pathname
    setMoving(true)
    const t = setTimeout(() => setMoving(false), REDIRECT_MS)
    return () => clearTimeout(t)
  }, [pathname])

  const show = moving || !ready
  return (
    <div className={`page-loader${show ? '' : ' page-loader--hide'}`} aria-hidden={!show}>
      {show && <BookLoader brand label="Loading" />}
    </div>
  )
}
