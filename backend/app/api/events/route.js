import { bus } from '@/lib/events.js'
import { closeStale } from '@/lib/usage.js'
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// Background check every 5s: closes timed-out sessions and sessions whose key expired, and tells open pages
const g = globalThis
if (!g.__sbStaleTimer) g.__sbStaleTimer = setInterval(() => { try { closeStale() } catch { /* db busy */ } }, 5000)

/*
  GET /api/events — Server-Sent Events stream.
  Sends `event: change` with { topic } whenever products, orders, keys or usage change,
  plus a ping every 20s to keep the connection open.
*/
export function GET(req) {
  const enc = new TextEncoder()
  let cleanup = () => {}
  const stream = new ReadableStream({
    start(controller) {
      const send = (text) => { try { controller.enqueue(enc.encode(text)) } catch { cleanup() } }
      const onChange = (e) => send(`event: change\ndata: ${JSON.stringify(e)}\n\n`)
      const ping = setInterval(() => send(': ping\n\n'), 20000)
      bus.on('change', onChange)
      cleanup = () => { clearInterval(ping); bus.off('change', onChange) }
      req.signal?.addEventListener('abort', () => { cleanup(); try { controller.close() } catch {} })
      send('retry: 3000\n\n')
      send(`event: ready\ndata: {}\n\n`)
    },
    cancel() { cleanup() },
  })
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
