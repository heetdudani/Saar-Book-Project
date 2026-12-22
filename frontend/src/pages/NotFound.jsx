import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="section">
      <div className="container empty empty--big">
        <p className="nf-code">404</p>
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist or has moved.</p>
        <div className="hero__btns"><Link to="/" className="btn btn--primary">Go home</Link><Link to="/contact" className="btn btn--outline">Contact us</Link></div>
      </div>
    </section>
  )
}
