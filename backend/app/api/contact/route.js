import { db, now } from '@/lib/db.js'
import { handle, body, ok, ApiError } from '@/lib/http.js'
import { publish } from '@/lib/events.js'
import { waitSeconds, addAttempt, inWords } from '@/lib/ratelimit.js'
export const dynamic = 'force-dynamic'

const clip = (v, n) => String(v ?? '').trim().slice(0, n)

/* Public: save a message from the Contact page or the demo-request form. */
export const POST = handle(async (req) => {
  const b = await body(req)
  const m = {
    kind: b.kind === 'DEMO' ? 'DEMO' : 'CONTACT',
    name: clip(b.name, 80), email: clip(b.email, 254).toLowerCase(), phone: clip(b.phone, 30),
    organisation: clip(b.organisation, 120), topic: clip(b.topic, 60), grades: clip(b.grades, 60), message: clip(b.message, 3000),
  }
  const fields = {}
  if (m.name.length < 2) fields.name = 'Enter your name.'
  if (!/^\S+@\S+\.\S+$/.test(m.email)) fields.email = 'Enter a valid email.'
  if (m.kind === 'CONTACT' && m.message.length < 5) fields.message = 'Write a short message.'
  if (Object.keys(fields).length) throw new ApiError(422, 'VALIDATION', 'Please fix the highlighted fields.', { fields })

  const key = 'contact:' + m.email
  const wait = waitSeconds(key, 5, 60 * 60 * 1000) // 5 messages per email per hour
  if (wait) throw new ApiError(429, 'TOO_MANY_ATTEMPTS', `You have sent several messages already. Try again in ${inWords(wait)}.`)
  addAttempt(key)

  db.prepare(`INSERT INTO contact_messages (kind, name, email, phone, organisation, topic, grades, message, created_at)
              VALUES (@kind, @name, @email, @phone, @organisation, @topic, @grades, @message, @t)`).run({ ...m, t: now() })
  publish('messages')
  return ok({ saved: true }, 201)
})
