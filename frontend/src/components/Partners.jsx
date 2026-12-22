import Icon from './Icons.jsx'
import Reveal from './Reveal.jsx'
import { PARTNERS } from '../data.js'

// Simplified continent shapes (viewBox 0 0 100 60)
const CONTINENTS = [
  'M6 14 C10 8 22 6 30 9 C34 12 33 18 29 22 C26 26 24 28 22 33 C19 33 16 30 14 26 C10 24 7 20 6 14Z', // North America
  'M23 36 C27 35 31 38 31 43 C30 49 27 54 25 57 C23 55 22 49 21 44 C21 40 21 37 23 36Z', // South America
  'M43 12 C47 9 53 9 56 12 C55 16 51 18 47 19 C44 18 42 15 43 12Z', // Europe
  'M44 23 C49 21 56 22 58 27 C59 33 56 40 52 45 C49 45 47 40 46 35 C43 31 42 26 44 23Z', // Africa
  'M56 10 C65 6 80 7 90 11 C92 16 88 21 82 23 C78 27 74 30 70 33 C67 30 64 27 60 25 C57 21 55 15 56 10Z', // Asia
  'M77 44 C82 42 88 43 90 47 C89 51 84 53 80 52 C77 50 76 47 77 44Z', // Australia
]

export default function Partners() {
  return (
    <section className="section">
      <div className="container partners">
        <Reveal className="partners__text">
          <div className="section-head">
            <p className="eyebrow eyebrow--gold">Our Global Partners</p>
            <h2>Learning knows <br /><span className="text-blue">no boundaries.</span></h2>
            <p className="section-head__text">
              We collaborate with like-minded partners across the world to bring expert-led programs, innovative tools and
              joyful learning experiences to classrooms everywhere.
            </p>
          </div>
          <figure className="quote-card">
            <span className="quote-card__icon"><Icon name="quote" size={16} /></span>
            <blockquote>The more I learn, the more I realise, how much I don’t know.</blockquote>
            <figcaption>– Albert Einstein</figcaption>
          </figure>
          <p className="partners__para">
            This quote keeps us motivated to explore the depth and breadth of pedagogical advancements across the globe.
            Our collaborations show that we intend to walk the talk, and inspire us to create and curate resources that
            make our vision a reality in every classroom of the country.
          </p>
        </Reveal>

        <Reveal className="map" delay={150}>
          <svg viewBox="0 0 100 60" className="map__svg" aria-hidden="true">
            {CONTINENTS.map((d, i) => <path key={i} d={d} />)}
          </svg>
          <ul>
            {PARTNERS.map((p) => (
              <li key={p.name} className="map__pin" style={{ left: `${p.x}%`, top: `${p.y}%`, '--c': p.color }}>
                <span className="map__marker"><Icon name="pin" size={26} /></span>
                <span className="map__label">
                  <strong>{p.name}</strong>
                  <small>{p.country}</small>
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
