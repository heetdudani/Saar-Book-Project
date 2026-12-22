import { iso } from './db.js'

export const msgOut = (m) => ({
  id: m.id, kind: m.kind, name: m.name, email: m.email, phone: m.phone, organisation: m.organisation,
  topic: m.topic, grades: m.grades, message: m.message, createdAt: iso(m.created_at), readAt: iso(m.read_at),
})
