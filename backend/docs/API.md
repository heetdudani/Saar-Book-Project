# API reference

Base URL `http://localhost:4000/api`. JSON in, JSON out. Errors look like `{ "error": { "code", "message", "fields"? } }`.
Authenticated calls send `Authorization: Bearer <token>` (from login/register).

## Auth
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` | returns `{ token, user }`. Name 2–60 characters |
| POST | `/auth/login` | `{ email, password }` | returns `{ token, user }`. 5 wrong passwords for one email in 15 min → `429 TOO_MANY_ATTEMPTS` |
| GET | `/auth/me` | — | current user |

## Storefront
| Method | Path | Notes |
|---|---|---|
| GET | `/products` | published products in admin order + categories |
| GET | `/products/:slug` | full product; hidden products return a minimal object (`listed: false`) so codes can still be applied; drafts are admin-only. Includes `access` (the signed-in user's own key) and `purchases` (what they bought: accounts, activated, unused, valid until, orders) |
| POST | `/checkout` | `{ productId, quantity, idempotencyKey }` → PENDING order. Same key returns the same order |
| GET | `/orders/:ref` | order with its keys (buyer or admin) |
| POST | `/orders/:ref/pay` | `{ outcome: 'success' \| 'failure' \| 'cancel' }`. Success issues exactly `quantity` keys once; repeats are no-ops |
| POST | `/licenses/activate` | `{ code, productId? }`. Errors: `UNKNOWN_KEY`, `WRONG_PRODUCT`, `EXPIRED`, `REVOKED`, `ALREADY_USED`, `ALREADY_YOURS`, `ALREADY_HAS_ACCESS` (another key for this software is still active on the account), `ASSIGNED_TO_OTHER`. 10 failures in 10 min → `429 TOO_MANY_ATTEMPTS` |
| GET | `/me/orders` | my orders with keys and who activated them |
| GET | `/me/licenses` | my active / expired / revoked products, my keys, recent attempts |
| POST | `/contact` | `{ kind: 'CONTACT'\|'DEMO', name, email, phone?, organisation?, topic?, grades?, message }`. 5 per email per hour |

## Software usage (extra feature)
| Method | Path | Notes |
|---|---|---|
| POST | `/sessions/start` | `{ productId, clientId?, force? }` — needs an activated key. Same `clientId` (same browser) takes the session over; another browser gets `409 IN_USE_ELSEWHERE`; `force: true` takes over |
| POST | `/sessions/heartbeat` | `{ token }` every 30 s → `ACTIVE` or `ENDED` (`REPLACED`, `REVOKED`, `EXPIRED`, `TIMEOUT`) |
| POST | `/sessions/end` | `{ token }` (JSON or text/plain for `sendBeacon`) |

## Real-time
| Method | Path | Notes |
|---|---|---|
| GET | `/events` | Server-Sent Events. `event: change` with `{ topic }` — `products`, `orders`, `keys`, `usage`, `users`, `settings`, `messages`. Clients reload their data through the normal endpoints |

## Admin (role ADMIN)
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/stats` | dashboard numbers |
| GET / POST | `/admin/products` | list (`q, category, audience, status`) / create (`publish: true` to publish) |
| PUT | `/admin/products/reorder` | `{ ids: [...] }` full list in new order |
| GET / PUT / PATCH / DELETE | `/admin/products/:id` | read / edit (+`status`) / quick status `{ status }` / soft delete |
| POST | `/admin/upload` | multipart `files` (PNG, JPG, WEBP, GIF ≤ 5 MB) → `{ urls }` |
| GET | `/admin/licenses` | `q, productId, status, source, inUse, format=csv` (each key includes `usage`) |
| POST | `/admin/licenses` | `{ productId, count, validityMonths, assignedEmails[] }` manual issue. `count` 1–200, `validityMonths` 1–36 (left out → 1 key / product default) |
| GET / PATCH | `/admin/licenses/:id` | key + history + usage sessions / `{ action: 'revoke', reason }` (also closes open sessions) |
| GET | `/admin/orders` | `q, status` |
| GET | `/admin/users` | `q` |
| GET / PUT | `/admin/settings` | `{ defaultValidityMonths }` |
| GET | `/admin/messages` | `q, status=unread\|read` → `{ items, unread, total }` |
| PATCH / DELETE | `/admin/messages/:id` | `{ read: true\|false }` / delete |
| GET | `/uploads/*` | images |
