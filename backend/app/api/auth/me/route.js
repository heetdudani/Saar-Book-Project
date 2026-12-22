import { handle, ok } from '@/lib/http.js'
import { requireUser, publicUser } from '@/lib/auth.js'
export const dynamic = 'force-dynamic'
export const GET = handle(async (req) => ok({ user: publicUser(await requireUser(req)) }))
