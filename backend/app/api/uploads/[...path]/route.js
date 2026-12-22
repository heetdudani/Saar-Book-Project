import fs from 'node:fs'
import path from 'node:path'
import { UPLOAD_DIR } from '@/lib/db.js'
export const dynamic = 'force-dynamic'

const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' }

export function GET(req, { params }) {
  const file = path.join(UPLOAD_DIR, ...params.path)
  if (!file.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(file)) return new Response('Not found', { status: 404 })
  return new Response(fs.readFileSync(file), {
    headers: {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=86400',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
