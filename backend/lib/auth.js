import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { db } from './db.js'
import { ApiError } from './http.js'

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'dev-only-secret-change-me')

export const hashPassword = (p) => bcrypt.hashSync(p, 10)
export const checkPassword = (p, h) => bcrypt.compareSync(p, h)

export async function signToken(user) {
  return new SignJWT({ sub: String(user.id), role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret)
}

export const publicUser = (u) => u && ({ id: u.id, name: u.name, email: u.email, role: u.role })

/** Returns the logged-in user or null (never throws). */
export async function getUser(req) {
  const h = req.headers.get('authorization') || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : null
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret)
    return db.prepare('SELECT * FROM users WHERE id = ?').get(Number(payload.sub)) || null
  } catch {
    return null
  }
}

export async function requireUser(req) {
  const u = await getUser(req)
  if (!u) throw new ApiError(401, 'UNAUTHORIZED', 'Please log in.')
  return u
}

export async function requireAdmin(req) {
  const u = await requireUser(req)
  if (u.role !== 'ADMIN') throw new ApiError(403, 'FORBIDDEN', 'Admins only.')
  return u
}
