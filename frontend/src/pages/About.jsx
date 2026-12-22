import { useState } from 'react'
import Icon from '../components/Icons.jsx'
import Reveal from '../components/Reveal.jsx'
import Stats from '../components/Stats.jsx'
import Partners from '../components/Partners.jsx'
import { PageHero, Section, IconCards, initials } from '../components/Blocks.jsx'

const PEDAGOGIES = [
  { name: 'Reggio Emilia', tag: 'Italy, 1945', text: 'The environment as a teaching partner.' },
  { name: 'Jerome Bruner', tag: 'Cognitive psychology', text: 'Revisiting big ideas with growing depth.' },
  { name: 'Maria Montessori', tag: 'Child-led practice', text: 'Letting the child guide the work.' },
  { name: 'Waldorf', tag: 'Steiner education', text: 'Head, heart and hands taught together.' },
  { name: 'Howard Gardner', tag: 'Multiple intelligences', text: 'Intelligence takes many forms.' },
  { name: 'Jean Piaget', tag: 'Developmental stages', text: 'Children build knowledge through doing.' },
  { name: 'Gijubhai Badheka', tag: 'India, 1885–1939', text: 'Teaching through story, play and patience.' },
]

const DOMAINS = [
  { icon: 'hand', title: 'Physical and Motor', text: 'Gross and fine motor control, balance, hand strength.', tone: 'red' },
  { icon: 'heart', title: 'Personal, Social and Emotional', text: 'Naming feelings, taking turns, repairing conflicts.', tone: 'gold' },
  { icon: 'brain', title: 'Cognitive', text: 'Sorting, sequencing, reasoning.', tone: 'blue' },
  { icon: 'chat', title: 'Language', text: 'Listening, speaking, reading, writing.', tone: 'green' },
  { icon: 'laptop', title: 'Technology', text: 'Deliberate, purposeful use of digital tools.', tone: 'purple' },
  { icon: 'palette', title: 'Creativity', text: 'Making, imagining, finding alternative answers.', tone: 'red' },
]

const PROMOTE = [
  { icon: 'layers', title: 'Spiral and cross-curricular learning', text: 'Concepts return with more depth and connect across subjects.' },
  { icon: 'palette', title: 'Art integration and appreciation', text: 'Art as a route into every subject.' },
  { icon: 'hand', title: 'Experiential learning', text: 'Doing first, naming the idea second.' },
  { icon: 'target', title: 'Holistic development', text: 'Progress tracked across all six domains.' },
  { icon: 'chart', title: 'Effective assessment', text: 'Assessment that guides the next teaching step.' },
  { icon: 'users', title: 'Differentiated learning', text: 'One lesson with routes for every level.' },
]

const APPROACHES = [
  { icon: 'hand', title: 'Multisensory', text: 'Seeing, hearing, saying and touching the same idea.' },
  { icon: 'chat', title: 'Synthetic Phonics', text: 'Letter sounds blended into words.' },
  { icon: 'layers', title: 'Concrete–Pictorial–Abstract', text: 'Objects, then pictures, then symbols.' },
  { icon: 'heart', title: 'Child Centred', text: 'Starting from what the child already knows.' },
  { icon: 'rocket', title: 'Exploratory', text: 'Room to try, err and retry, with the teacher as guide.' },
]

const SKILLS = [
  { icon: 'bulb', title: 'Critical Thinking', text: 'Weighing evidence and asking the next question.', tone: 'blue' },
  { icon: 'palette', title: 'Creativity', text: 'Making something that is not in the instructions.', tone: 'red' },
  { icon: 'users', title: 'Collaboration', text: 'Working well with people who think differently.', tone: 'gold' },
  { icon: 'chat', title: 'Communication', text: 'Being understood across different registers.', tone: 'green' },
]

function VideoCard() {
  const [play, setPlay] = useState(false)
  return (
    <figure className="about-video">
      <div className="hero__video">
        <div className="hero__art" aria-hidden="true"><span className="hero__art-text">THE ESSENCE</span><div className="hero__blob" /></div>
        <button className="play-btn" aria-label="Watch the film" onClick={() => setPlay(true)}><Icon name="play" size={26} /></button>
      </div>
      <figcaption><strong>Watch the film</strong> · 2:15 — who we are and what we build.</figcaption>
      {play && (
        <div className="modal" onClick={() => setPlay(false)}>
          <div className="modal__box" onClick={(e) => e.stopPropagation()}>
            <button className="modal__close" aria-label="Close video" onClick={() => setPlay(false)}><Icon name="close" /></button>
            <div className="modal__video">Video placeholder</div>
          </div>
        </div>
      )}
    </figure>
  )
}

export default function About() {
  return (
    <>
      <PageHero
        tone="light"
        eyebrow="Why the name Saar?"
        title="‘Saar’ means"
        highlight="the essence."
        text="We build on the essence of what good teaching has always been, and add software that helps every classroom do it better."
        actions={[{ label: 'Explore our software', to: '/' }, { label: 'Talk to Saar Books', to: '/contact' }]}
        aside={<VideoCard />}
      />

      <Section id="impact" eyebrow="What we believe" title="The world changed." highlight="Classrooms didn’t.">
        <Reveal className="prose-cols">
          <p>Society, work and technology have changed faster in the last two decades than in the century before. Most classrooms still teach the way they did fifty years ago — the same rows, the same rote, the same tests.</p>
          <p>The 21st century needs a shift in how we think about education: from covering a syllabus to building capable, curious, confident learners.</p>
          <p>Saar Books exists to supply schools with proven, research-based resources and to stand beside teachers while they put them to work.</p>
        </Reveal>
      </Section>
      <div className="about-stats"><Stats /></div>

      <Section tint="tint" eyebrow="Inspired by famous pedagogies" tone="blue" title="The people whose thinking sits" highlight="inside every Saar Books book." text="We did not invent a new method. We built on seven existing, classroom-tested approaches.">
        <div className="carousel" tabIndex={0}>
          {PEDAGOGIES.map((p, i) => (
            <Reveal key={p.name} delay={i * 60} className="pedagogy">
              <span className="pedagogy__portrait">{initials(p.name)}</span>
              <p className="chip">{p.tag}</p>
              <h3>{p.name}</h3>
              <p>{p.text}</p>
            </Reveal>
          ))}
        </div>
        <p className="carousel__hint">Scroll or swipe to see all seven →</p>
      </Section>

      <Section eyebrow="Focused on every learning domain" title="A child is more than" highlight="literacy and numeracy." text="Every resource is mapped to six domains, so progress in one never comes at another’s expense.">
        <IconCards items={DOMAINS} />
      </Section>

      <Section tint="soft" eyebrow="What our resources promote" tone="gold" title="Six things every resource" highlight="has to earn.">
        <IconCards items={PROMOTE} tone="gold" />
      </Section>

      <Section eyebrow="Approaches we build on" tone="blue" title="Five methods, chosen" highlight="because they hold up.">
        <IconCards items={APPROACHES} cols={5} numbered compact />
      </Section>

      <Section tint="tint" eyebrow="21st-century skills" title="Everything above adds up" highlight="to four things." text="Skills a child keeps long after the syllabus is forgotten.">
        <IconCards items={SKILLS} cols={4} />
      </Section>

      <div id="partners"><Partners /></div>
    </>
  )
}
