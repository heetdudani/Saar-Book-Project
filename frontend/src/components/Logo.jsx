import { Link } from 'react-router-dom'
import { BRAND } from '../data.js'

export default function Logo() {
  return (
    <Link to="/" className="logo" aria-label={`${BRAND.name} — home`}>
      <span className="logo__word">{BRAND.name.toLowerCase()}</span>
      <span className="logo__sub">{BRAND.tagline}</span>
      <span className="logo__bar" />
    </Link>
  )
}
