// Real-time change notifications (Server-Sent Events).
// Any change publishes a small event; open pages listen and reload their own data.
import { EventEmitter } from 'node:events'

const g = globalThis
export const bus = g.__sbBus || (g.__sbBus = new EventEmitter())
bus.setMaxListeners(1000)

/**
 * topic: 'products' | 'orders' | 'keys' | 'usage'
 * Events carry no private data — clients refetch through the normal (authorised) API.
 */
export function publish(topic, info = {}) {
  bus.emit('change', { topic, ...info, at: Date.now() })
}
