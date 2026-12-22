import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { UPLOAD_DIR } from '@/lib/db.js'
import { handle, ok, ApiError } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
export const dynamic = 'force-dynamic'

const EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' }

// multipart/form-data with one or more "files". Returns public URLs.
export const POST = handle(async (req) => {
  await requireAdmin(req)
  const form = await req.formData().catch(() => null)
  const files = form ? form.getAll('files').filter((f) => typeof f === 'object') : []
  if (!files.length) throw new ApiError(400, 'NO_FILE', 'Choose at least one image.')
  const base = process.env.PUBLIC_API_URL || new URL(req.url).origin
  const urls = []
  for (const f of files) {
    if (!EXT[f.type]) throw new ApiError(415, 'BAD_TYPE', `${f.name}: only PNG, JPG, WEBP or GIF images are allowed.`)
    if (f.size > 5 * 1024 * 1024) throw new ApiError(413, 'TOO_BIG', `${f.name} is larger than 5 MB.`)
    const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${EXT[f.type]}`
    fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(await f.arrayBuffer()))
    urls.push(`${base}/api/uploads/${name}`)
  }
  return ok({ urls }, 201)
})
