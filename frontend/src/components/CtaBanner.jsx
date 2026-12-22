import { Link } from 'react-router-dom'
import Icon from './Icons.jsx'

export default function CtaBanner({ title = 'Ready to bring better software to your classroom?', text = 'Buy accounts for your class today, or apply a licence code you already have.' }) {
  return (
    <section className="cta">
      <div className="container cta__inner">
        <div><h2>{title}</h2><p>{text}</p></div>
        <div className="hero__btns">
          <Link to="/" className="btn btn--white">Browse software <Icon name="arrow" size={16} /></Link>
          <Link to="/account?tab=apply" className="btn btn--ghost-light">Apply licence code</Link>
        </div>
      </div>
    </section>
  )
}
