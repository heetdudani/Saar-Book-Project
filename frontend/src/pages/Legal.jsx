import { Link } from 'react-router-dom'
import Icon from '../components/Icons.jsx'
import { BRAND, LEGAL } from '../data.js'

const PAGES = {
  privacy: {
    title: 'Privacy Policy', sub: 'How we collect, use and protect your information.',
    sections: ['About this policy', 'Collection of IP addresses and cookies', 'Information you give us', 'How we use your information', 'Personal information and your consent', 'Who we share information with', 'Data security on the internet', 'How long we keep information', 'Your rights and choices', 'Children’s privacy', 'Privacy policy for our mobile application', 'Third-party websites and services', 'Important security information (email scams)', 'Changes to this policy', 'Contact and grievance redressal'],
  },
  terms: {
    title: 'Terms & Conditions', sub: 'The rules for using this website and buying from us.',
    sections: ['Acceptance of terms', 'Use of the website', 'Accounts and registration', 'Orders and pricing', 'Payment', 'Shipping and delivery', 'Intellectual property', 'User content', 'Limitation of liability', 'Governing law', 'Changes to these terms', 'Contact us'],
  },
  refund: {
    title: 'Refunds & Returns', sub: 'What to do if something is not right with your order.',
    sections: ['Eligibility for returns', 'Damaged or wrong items', 'How to request a return', 'Refund timelines', 'Non-returnable items', 'Webinar and event refunds', 'Contact us'],
  },
  disclaimer: {
    title: 'Disclaimer', sub: 'Important information about the content on this website.',
    sections: ['General information', 'Educational content', 'External links', 'Accuracy of information', 'Limitation of liability', 'Contact us'],
  },
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export default function Legal({ page }) {
  const p = PAGES[page]
  return (
    <section className="legal">
      <div className="container legal__inner">
        <aside className="legal__side">
          <p className="filters__title">Legal</p>
          <ul>{LEGAL.map(([l, to]) => <li key={to}><Link to={to} className={l === p.title ? 'is-active' : ''}>{l}</Link></li>)}</ul>
          <p className="filters__title">On this page</p>
          <ol>{p.sections.map((s, i) => <li key={s}><a href={`#${slug(s)}`}>{String(i + 1).padStart(2, '0')}. {s}</a></li>)}</ol>
        </aside>
        <div className="legal__body">
          <h1>{p.title}</h1>
          <p className="simple-head__text">{p.sub}</p>
          <p className="fine">Last updated 2 Sept 2026 · {BRAND.legal}</p>
          {p.sections.map((s, i) => (
            <div key={s} id={slug(s)} className="legal__section">
              <h2><span>{String(i + 1).padStart(2, '0')}</span>{s}</h2>
              <p>This is placeholder text for the “{s.toLowerCase()}” section of this demo website. In a real site this section would explain, in plain language, how {BRAND.name} handles this topic and what it means for you.</p>
              <p>Sample policy wording goes here. Replace it with your own content before publishing.</p>
            </div>
          ))}
          <div className="doc-card"><Icon name="chat" size={26} /><div><h3>Questions about this page?</h3><p>Write to us and we will reply within two working days.</p></div><Link to="/contact" className="btn btn--primary btn--sm">Contact us</Link></div>
        </div>
      </div>
    </section>
  )
}
