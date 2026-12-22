// Dummy content for the assessment clone. All names below are fictional.

export const BRAND = {
  name: 'Saar Books',
  legal: 'Saar Books software store (assignment demo).',
  tagline: 'SOFTWARE STORE',
  phone: '+91-00000-00000',
  email: 'store@saarbooks.test',
  headOffice: 'Demo address — Mumbai, Maharashtra',
  corporateOffice: 'Demo address — Noida, Uttar Pradesh',
}

export const NAV = [
  { label: 'Software', to: '/' },
  { label: 'Apply Licence Code', to: '/account?tab=apply' },
  { label: 'My Account', to: '/account' },
  { label: 'About', to: '/about-us' },
  { label: 'Contact Us', to: '/contact' },
]

export const STATS = [
  { value: 750, suffix: '+', label: 'Schools', icon: 'school', tone: 'red' },
  { value: 450, suffix: 'K+', label: 'Learners', icon: 'user', tone: 'blue' },
  { value: 25, suffix: 'K+', label: 'Educators trained', icon: 'cap', tone: 'gold' },
  { value: 10, suffix: '+', label: 'Years of impact', icon: 'shield', tone: 'dark' },
]

export const PARTNERS = [
  { name: 'ReadWorks Co.', country: 'USA', x: 20, y: 52, color: '#2FA36B' },
  { name: 'Phonix Lab', country: 'United Kingdom', x: 44, y: 30, color: '#E53935' },
  { name: 'KidSteps', country: 'Finland', x: 54, y: 20, color: '#2B3FA8' },
  { name: 'LearnLoop', country: 'Hungary', x: 53, y: 44, color: '#F26B1D' },
  { name: 'Shiksha Plus', country: 'India', x: 69, y: 50, color: '#F2B705' },
  { name: 'Lion Readers', country: 'Australia', x: 76, y: 84, color: '#8E44AD' },
  { name: 'Asia Books', country: 'Singapore', x: 77, y: 58, color: '#2FA36B' },
  { name: 'Gumtree Soft', country: 'Australia', x: 91, y: 74, color: '#2B3FA8' },
]

export const FOOTER_COLS = [
  { title: 'Software', links: [['All software', '/'], ['Apply licence code', '/account?tab=apply']] },
  { title: 'My account', links: [['My software', '/account'], ['My orders', '/account?tab=orders']] },
  { title: 'About Saar Books', links: [['About Us', '/about-us'], ['Our Vision & Impact', '/about-us#impact'], ['Global Partners', '/about-us#partners'], ['Contact Us', '/contact']] },
]

export const LEGAL = [
  ['Privacy Policy', '/privacy-policy'],
  ['Terms & Conditions', '/terms-condition'],
  ['Refunds & Returns', '/refund-return-policy'],
  ['Disclaimer', '/disclaimer'],
]
