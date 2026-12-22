-- Saar Books software store (SQLite). All times are epoch milliseconds.
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'USER',       -- USER | ADMIN
  created_at    INTEGER NOT NULL,
  last_login_at INTEGER
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  slug              TEXT NOT NULL UNIQUE,
  title             TEXT NOT NULL,
  short_description TEXT NOT NULL DEFAULT '',
  description       TEXT NOT NULL DEFAULT '',
  category          TEXT NOT NULL DEFAULT '',
  audience          TEXT NOT NULL DEFAULT '',
  tags              TEXT NOT NULL DEFAULT '[]',      -- JSON array
  features          TEXT NOT NULL DEFAULT '[]',      -- JSON array
  reviews           TEXT NOT NULL DEFAULT '[]',      -- JSON array of {name, rating, text}
  thumbnail         TEXT,
  screenshots       TEXT NOT NULL DEFAULT '[]',      -- JSON array of URLs
  price             INTEGER NOT NULL DEFAULT 0,      -- rupees per account
  rating            REAL NOT NULL DEFAULT 0,
  review_count      INTEGER NOT NULL DEFAULT 0,
  validity_months   INTEGER NOT NULL DEFAULT 3,
  status            TEXT NOT NULL DEFAULT 'DRAFT',   -- DRAFT | PUBLISHED | HOLD
  sort_order        INTEGER NOT NULL DEFAULT 0,
  deleted_at        INTEGER,                         -- soft delete keeps orders and keys
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL,
  published_at      INTEGER
);

CREATE TABLE IF NOT EXISTS orders (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  ref              TEXT NOT NULL UNIQUE,
  user_id          INTEGER NOT NULL REFERENCES users(id),
  product_id       INTEGER NOT NULL REFERENCES products(id),
  quantity         INTEGER NOT NULL,
  unit_price       INTEGER NOT NULL,
  total            INTEGER NOT NULL,
  status           TEXT NOT NULL DEFAULT 'PENDING',  -- PENDING | PAID | FAILED | CANCELLED
  idempotency_key  TEXT NOT NULL,
  attempts         INTEGER NOT NULL DEFAULT 0,
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL,
  paid_at          INTEGER,
  UNIQUE (user_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS licenses (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  code           TEXT NOT NULL UNIQUE,
  product_id     INTEGER NOT NULL REFERENCES products(id),
  source         TEXT NOT NULL,                      -- ORDER | MANUAL
  order_id       INTEGER REFERENCES orders(id),
  issued_by      INTEGER REFERENCES users(id),       -- admin, for manual keys
  assigned_email TEXT COLLATE NOCASE,                -- only this account may redeem
  issued_at      INTEGER NOT NULL,
  expires_at     INTEGER NOT NULL,
  activated_by   INTEGER REFERENCES users(id),
  activated_at   INTEGER,
  revoked_at     INTEGER,
  revoked_by     INTEGER REFERENCES users(id),
  revoke_reason  TEXT
);

CREATE TABLE IF NOT EXISTS license_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  license_id  INTEGER REFERENCES licenses(id),
  code        TEXT,                                  -- what was typed (for unknown keys)
  type        TEXT NOT NULL,                         -- ISSUED | ACTIVATED | ACTIVATION_FAILED | REVOKED
  reason      TEXT,
  user_id     INTEGER REFERENCES users(id),
  created_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lic_product ON licenses(product_id);
CREATE INDEX IF NOT EXISTS idx_lic_order ON licenses(order_id);
CREATE INDEX IF NOT EXISTS idx_lic_user ON licenses(activated_by);
CREATE INDEX IF NOT EXISTS idx_events_lic ON license_events(license_id);

-- Extra feature: when an activated key is used (software opened / closed)
CREATE TABLE IF NOT EXISTS sessions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  token         TEXT NOT NULL UNIQUE,
  license_id    INTEGER NOT NULL REFERENCES licenses(id),
  user_id       INTEGER NOT NULL REFERENCES users(id),
  device        TEXT,
  started_at    INTEGER NOT NULL,
  last_seen_at  INTEGER NOT NULL,
  ended_at      INTEGER,
  end_reason    TEXT,                     -- CLOSED | TIMEOUT | REPLACED | REOPENED | REVOKED | EXPIRED
  client_id     TEXT                      -- random id of the browser that opened it
);
CREATE INDEX IF NOT EXISTS idx_sessions_license ON sessions(license_id, ended_at);

-- Messages from the Contact page and the demo-request form
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'CONTACT',      -- CONTACT | DEMO
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  organisation TEXT,
  topic TEXT,                                 -- "Enquiring for" / "You are"
  grades TEXT,
  message TEXT,
  created_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at);
