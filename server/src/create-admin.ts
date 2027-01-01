import { hashPassword } from './auth.ts'
import { Store } from './store.ts'

const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password, DB_PATH } = process.env
if (!email || !password || password.length < 12) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters).')
  process.exit(1)
}
const db = new Store(DB_PATH ?? 'data/foodrescue.db')
db.run(
  `INSERT INTO users (name, email, pass_hash, role, address, lat, lng, created_at)
   VALUES ('Admin', ?, ?, 'admin', 'Office', 12.9716, 77.5946, ?)`,
  email.trim().toLowerCase(), await hashPassword(password), Date.now(),
)
db.close()
console.log(`Admin account created for ${email}.`)
