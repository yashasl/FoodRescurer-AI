import { hashPassword } from './auth.ts'
import { Store } from './store.ts'

// Demo data for a local copy. It refuses to touch a database that already has accounts.
const PASSWORD = 'rescue-demo'
const HOUR = 3600_000
const DAY = 24 * HOUR
const now = Date.now()

const db = new Store(process.env.DB_PATH ?? 'data/foodrescue.db')
if (process.env.NODE_ENV === 'production' || db.get('SELECT 1 FROM users')) {
  console.error('Seeding only works on an empty, non-production database.')
  process.exit(1)
}
const hash = await hashPassword(PASSWORD)

const person = (role: string, name: string, org: string, address: string, lat: number, lng: number, covers = 0) =>
  db.run(
    `INSERT INTO users (name, org, email, pass_hash, role, phone, address, lat, lng, avg_covers, reliability, created_at)
     VALUES (?, ?, ?, ?, ?, '00000 00000', ?, ?, ?, ?, ?, ?)`,
    name, org, `${name.toLowerCase()}@demo.test`, hash, role, address, lat, lng, covers, 6.5, now - 60 * DAY,
  ).id

const meera = person('donor', 'Meera', 'Indira Tiffin House', '100 Feet Road, Indiranagar', 12.9719, 77.6412, 180)
const arjun = person('donor', 'Arjun', 'Basavanagudi Caterers', 'Gandhi Bazaar, Basavanagudi', 12.9422, 77.5738, 320)
const asha = person('receiver', 'Asha', 'Open Hands Shelter', 'Shivajinagar', 12.9857, 77.6057)
const kabir = person('customer', 'Kabir', '', 'Koramangala 5th Block', 12.9352, 77.6199)
const ravi = person('courier', 'Ravi', '', 'Ulsoor', 12.9817, 77.6286)
person('admin', 'Nila', '', 'MG Road', 12.9756, 77.6068)

const list = (
  donor: number, title: string, diet: string, storage: string, servings: number, left: number,
  cookedAgo: number, lastsFor: number, price = 0,
) => {
  const u = db.get<{ address: string; lat: number; lng: number }>('SELECT address, lat, lng FROM users WHERE id = ?', donor)!
  return db.run(
    `INSERT INTO listings (donor_id, title, diet, storage, servings, left_over, cooked_at, best_before, mode,
       price_paise, address, lat, lng, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    donor, title, diet, storage, servings, left, now - cookedAgo, now - cookedAgo + lastsFor,
    price ? 'sell' : 'donate', price, u.address, u.lat, u.lng, now - cookedAgo,
  ).id
}
const rescue = (listing: number, donor: number, to: number, servings: number, status: string, at: number, price = 0) => {
  const u = db.get<{ address: string; lat: number; lng: number }>('SELECT address, lat, lng FROM users WHERE id = ?', to)!
  db.run(
    `INSERT INTO rescues (listing_id, donor_id, recipient_id, courier_id, kind, servings, amount_paise,
       drop_address, drop_lat, drop_lng, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    listing, donor, to, status === 'waiting' ? null : ravi, price ? 'sale' : 'donation', servings, price * servings,
    u.address, u.lat, u.lng, status, at, at,
  )
}

// Two weeks of finished rescues, so the charts and the planner have something to read.
const past = ['Lemon rice', 'Chapati and dal', 'Vegetable biryani', 'Idli and sambar', 'Curd rice']
for (let d = 1; d <= 27; d++) {
  const donor = d % 2 ? meera : arjun
  const servings = 18 + ((d * 7) % 25)
  const forSale = d % 4 === 0
  const price = forSale ? 4500 : 0
  const id = list(donor, past[d % past.length], d % 3 ? 'veg' : 'vegan', 'hot', servings, 0, d * DAY, 5 * HOUR, price)
  rescue(id, donor, forSale ? kabir : asha, servings, 'delivered', now - d * DAY + HOUR, price)
}

list(meera, 'Vegetable pulao', 'veg', 'hot', 40, 40, 2 * HOUR, 5 * HOUR)
list(meera, 'Masala dosa batter', 'vegan', 'chilled', 25, 25, 10 * HOUR, 40 * HOUR)
list(arjun, 'Chicken curry and rice', 'non_veg', 'hot', 30, 30, 4.5 * HOUR, 5.8 * HOUR)
list(arjun, 'Wedding sweets box', 'veg', 'room', 60, 48, 2 * HOUR, 26 * HOUR, 3000)
list(meera, 'Paneer wraps', 'veg', 'chilled', 16, 16, 3 * HOUR, 12 * HOUR, 6000)
rescue(list(arjun, 'Sambar and rice', 'vegan', 'hot', 35, 0, 1.5 * HOUR, 5 * HOUR), arjun, asha, 35, 'waiting', now - HOUR / 2)
db.run(
  "INSERT INTO requests (receiver_id, diet, servings, needed_by, notes, created_at) VALUES (?, 'veg', 45, ?, 'Dinner for the night shelter', ?)",
  asha, now + 5 * HOUR, now - HOUR,
)
db.close()
console.log(`Demo data ready. Sign in as meera, arjun, asha, kabir, ravi or nila @demo.test with "${PASSWORD}".`)
