// Plain page heading used by listing / utility pages
export default function SimpleHead({ eyebrow, title, text, children }) {
  return (
    <section className="simple-head">
      <div className="container">
        {eyebrow && <p className="eyebrow eyebrow--red">{eyebrow}</p>}
        <h1>{title}</h1>
        {text && <p className="simple-head__text">{text}</p>}
        {children}
      </div>
    </section>
  )
}
