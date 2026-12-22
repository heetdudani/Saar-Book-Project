import { db, now } from '@/lib/db.js'
import { handle, body, ok, required, ApiError } from '@/lib/http.js'
import { checkPassword, signToken, publicUser } from '@/lib/auth.js'
import { waitSeconds, addAttempt, clearAttempts, inWords } from '@/lib/ratelimit.js'
export const dynamic = 'force-dynamic'

// 5 wrong passwords for one email within 15 minutes locks that email for the rest of the window
const LIMIT = 5
const WINDOW = 15 * 60 * 1000

export const POST = handle(async (req) => {
  const b = await body(req)
  required(b, ['email', 'password'])
  const email = String(b.email).trim().toLowerCase()
  const key = 'login:' + email
  const wait = waitSeconds(key, LIMIT, WINDOW)
  if (wait) throw new ApiError(429, 'TOO_MANY_ATTEMPTS', `Too many wrong attempts. Try again in ${inWords(wait)}.`, { retryAfter: wait })
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
  if (!user || !checkPassword(String(b.password), user.password_hash)) {
    addAttempt(key)
    throw new ApiError(401, 'BAD_LOGIN', 'Email or password is incorrect.')
  }
  clearAttempts(key)
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now(), user.id)
  return ok({ token: await signToken(user), user: publicUser(user) })
})
