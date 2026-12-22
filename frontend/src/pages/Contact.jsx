import Icon from '../components/Icons.jsx'
import Reveal from '../components/Reveal.jsx'
import { EnquiryForm } from '../components/Blocks.jsx'
import { BRAND } from '../data.js'

export default function Contact() {
  return (
    <section className="contact">
      <div className="container contact__inner">
        <Reveal className="contact__text">
          <p className="eyebrow eyebrow--red">Contact us</p>
          <h1>Let’s talk about your school.</h1>
          <p className="section-head__text">Curriculum, teacher training or classroom resources — tell us what you are planning and the right person will come back to you.</p>
          <ul className="contact__list">
            <li><a href={`mailto:${BRAND.email}`}><span className="contact-card__icon"><Icon name="mail" size={16} /></span>{BRAND.email}</a></li>
            <li><a href={`tel:${BRAND.phone}`}><span className="contact-card__icon"><Icon name="phone" size={16} /></span>{BRAND.phone}</a></li>
            <li><span><span className="contact-card__icon tone-gold"><Icon name="pin" size={16} /></span>{BRAND.corporateOffice}</span></li>
          </ul>
          <div className="contact__photo" aria-hidden="true">
            <span className="kids-illus__kid kids-illus__kid--a" /><span className="kids-illus__kid kids-illus__kid--b" />
            <span className="contact__thumb">👍</span>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <EnquiryForm contact title="Send us a message" text="Fill this in and the right person will come back to you within two working days." button="Send message" />
        </Reveal>
      </div>
    </section>
  )
}
