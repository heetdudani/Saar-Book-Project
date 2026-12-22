import { useEffect, useState } from 'react'
import Icon from './Icons.jsx'
import { useInView } from './Reveal.jsx'
import { STATS } from '../data.js'

function CountUp({ end, start }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!start) return
    let raf
    const t0 = performance.now()
    const dur = 1600
    const tick = (t) => {
      const p = Math.min((t - t0) / dur, 1)
      setN(Math.round(end * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [start, end])
  return n
}

export default function Stats() {
  const [ref, inView] = useInView()
  return (
    <div className="container">
      <div className="stats" ref={ref}>
        {STATS.map((s) => (
          <div className="stats__item" key={s.label}>
            <span className={`stats__icon tone-${s.tone}`}><Icon name={s.icon} size={18} /></span>
            <div>
              <div className="stats__value"><CountUp end={s.value} start={inView} />{s.suffix}</div>
              <div className="stats__label">{s.label}</div>
            </div>
          </div>
        ))}
        <p className="stats__note">Trusted by schools and educators across India</p>
      </div>
    </div>
  )
}
