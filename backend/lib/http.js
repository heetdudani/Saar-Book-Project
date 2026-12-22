import { NextResponse } from 'next/server.js'

export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

export const ok = (data, status = 200) => NextResponse.json(data, { status })

export function fail(status, code, message, extra) {
  return NextResponse.json({ error: { code, message, ...extra } }, { status })
}

/** Wraps a route handler: turns thrown ApiErrors into JSON responses. */
export function handle(fn) {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx || {})
    } catch (e) {
      if (e instanceof ApiError) return fail(e.status, e.code, e.message, e.extra)
      console.error(e)
      return fail(500, 'SERVER_ERROR', 'Something went wrong on the server.')
    }
  }
}

export async function body(req) {
  try { return await req.json() } catch { throw new ApiError(400, 'BAD_JSON', 'Request body must be JSON.') }
}

export function required(obj, fields) {
  const missing = fields.filter((f) => obj[f] === undefined || obj[f] === null || obj[f] === '')
  if (missing.length) throw new ApiError(400, 'VALIDATION', `Missing: ${missing.join(', ')}`, { fields: missing })
}

export function toCsv(rows, columns) {
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [columns.map((c) => esc(c.label)).join(',')]
  for (const r of rows) lines.push(columns.map((c) => esc(typeof c.value === 'function' ? c.value(r) : r[c.value])).join(','))
  return lines.join('\n')
}

export function csvResponse(name, csv) {
  return new NextResponse(csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"` },
  })
}
