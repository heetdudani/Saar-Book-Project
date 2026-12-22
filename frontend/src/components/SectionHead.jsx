export default function SectionHead({ eyebrow, title, highlight, text, tone = 'red', highlightTone }) {
  return (
    <div className="section-head">
      <p className={`eyebrow eyebrow--${tone}`}>{eyebrow}</p>
      <h2>
        {title}
        {highlight && <><br /><span className={`text-${highlightTone || tone}`}>{highlight}</span></>}
      </h2>
      {text && <p className="section-head__text">{text}</p>}
    </div>
  )
}
