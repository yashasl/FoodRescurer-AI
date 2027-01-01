import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const schema = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  org TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('donor','receiver','customer','courier','admin')),
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  avg_covers INTEGER NOT NULL DEFAULT 0,
  reliability REAL NOT NULL DEFAULT 5,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY,
  donor_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  diet TEXT NOT NULL CHECK (diet IN ('vegan','veg','non_veg','mixed')),
  storage TEXT NOT NULL CHECK (storage IN ('hot','room','chilled','frozen')),
  servings INTEGER NOT NULL CHECK (servings > 0),
  left_over INTEGER NOT NULL CHECK (left_over >= 0),
  cooked_at INTEGER NOT NULL,
  best_before INTEGER NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('donate','sell')),
  price_paise INTEGER NOT NULL DEFAULT 0 CHECK (price_paise >= 0),
  address TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  withdrawn INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS listings_open ON listings (withdrawn, best_before);
CREATE INDEX IF NOT EXISTS listings_donor ON listings (donor_id);

CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY,
  receiver_id INTEGER NOT NULL REFERENCES users(id),
  diet TEXT NOT NULL CHECK (diet IN ('any','vegan','veg','non_veg')),
  servings INTEGER NOT NULL CHECK (servings > 0),
  needed_by INTEGER NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','matched','fulfilled','cancelled')),
  created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS requests_receiver ON requests (receiver_id);

CREATE TABLE IF NOT EXISTS dismissals (
  request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  PRIMARY KEY (request_id, listing_id)
) STRICT;

-- One rescue follows a portion of food from the kitchen to whoever eats it.
CREATE TABLE IF NOT EXISTS rescues (
  id INTEGER PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id),
  request_id INTEGER REFERENCES requests(id),
  donor_id INTEGER NOT NULL REFERENCES users(id),
  recipient_id INTEGER NOT NULL REFERENCES users(id),
  courier_id INTEGER REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('donation','sale')),
  servings INTEGER NOT NULL CHECK (servings > 0),
  amount_paise INTEGER NOT NULL DEFAULT 0,
  drop_address TEXT NOT NULL,
  drop_lat REAL NOT NULL,
  drop_lng REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting'
    CHECK (status IN ('waiting','assigned','picked_up','delivered','failed','cancelled')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS rescues_status ON rescues (status);
CREATE INDEX IF NOT EXISTS rescues_donor ON rescues (donor_id);
CREATE INDEX IF NOT EXISTS rescues_recipient ON rescues (recipient_id);
CREATE INDEX IF NOT EXISTS rescues_courier ON rescues (courier_id);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  sender_id INTEGER NOT NULL REFERENCES users(id),
  recipient_id INTEGER NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS messages_pair ON messages (sender_id, recipient_id);
CREATE INDEX IF NOT EXISTS messages_inbox ON messages (recipient_id, seen);

CREATE TABLE IF NOT EXISTS notices (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  link TEXT NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS notices_user ON notices (user_id, seen);
`

export class Store {
  #db: DatabaseSync

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
    this.#db = new DatabaseSync(path)
    this.#db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;')
    this.#db.exec(schema)
  }

  get<T>(sql: string, ...args: SQLInputValue[]): T | undefined {
    return this.#db.prepare(sql).get(...args) as T | undefined
  }

  all<T>(sql: string, ...args: SQLInputValue[]): T[] {
    return this.#db.prepare(sql).all(...args) as T[]
  }

  run(sql: string, ...args: SQLInputValue[]) {
    const r = this.#db.prepare(sql).run(...args)
    return { changes: Number(r.changes), id: Number(r.lastInsertRowid) }
  }

  /** Runs fn in a write transaction. fn must be synchronous. */
  tx<T>(fn: () => T): T {
    this.#db.exec('BEGIN IMMEDIATE')
    try {
      const out = fn()
      this.#db.exec('COMMIT')
      return out
    } catch (err) {
      this.#db.exec('ROLLBACK')
      throw err
    }
  }

  close() {
    this.#db.close()
  }
}
