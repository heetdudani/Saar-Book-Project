import { db, now } from '@/lib/db.js'
import { handle, body, ok, required, ApiError } from '@/lib/http.js'
import { hashPassword, signToken, publicUser } from '@/lib/auth.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

export const POST = handle(async (req) => {
  const b = await body(req)
  required(b, ['name', 'email', 'password'])
  const email = String(b.email).trim().toLowerCase()
  const name = String(b.name).trim().replace(/\s+/g, ' ')
  if (name.length < 2 || name.length > 60) throw new ApiError(422, 'VALIDATION', 'Enter your name (2 to 60 characters).', { fields: { name: '2–60 characters' } })
  if (email.length > 254) throw new ApiError(422, 'VALIDATION', 'Email address is too long.', { fields: { email: 'Too long' } })
  if (String(b.password).length > 128) throw new ApiError(422, 'VALIDATION', 'Password must be at most 128 characters.', { fields: { password: 'Too long' } })
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(422, 'VALIDATION', 'Enter a valid email address.', { fields: { email: 'Invalid email' } })
  if (String(b.password).length < 6) throw new ApiError(422, 'VALIDATION', 'Password must be at least 6 characters.', { fields: { password: 'Too short' } })
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Log in instead.')
  const t = now()
  const id = db.prepare("INSERT INTO users (name, email, password_hash, role, created_at, last_login_at) VALUES (?, ?, ?, 'USER', ?, ?)")
    .run(name, email, hashPassword(String(b.password)), t, t).lastInsertRowid
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  publish('users')
  return ok({ token: await signToken(user), user: publicUser(user) }, 201)
})
