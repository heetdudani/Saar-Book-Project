import { NextResponse } from 'next/server.js'

const allowed = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173')
  .split(',').map((s) => s.trim()).filter(Boolean)

function corsHeaders(origin) {
  const h = {
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
  if (origin && allowed.includes(origin)) h['Access-Control-Allow-Origin'] = origin
  return h
}

export function middleware(req) {
  const headers = corsHeaders(req.headers.get('origin'))
  if (req.method === 'OPTIONS') return new NextResponse(null, { status: 204, headers })
  const res = NextResponse.next()
  Object.entries(headers).forEach(([k, v]) => res.headers.set(k, v))
  return res
}

export const config = { matcher: '/api/:path*' }
