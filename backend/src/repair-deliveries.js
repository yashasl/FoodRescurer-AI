/**
 * repair-deliveries.js
 * Run once to backfill Delivery records for:
 *   1. SALE transactions (customer orders) that have no delivery
 *   2. ACCEPTED donation matches that have no delivery
 *
 * Usage:  node src/repair-deliveries.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');

const Delivery     = require('./models/Delivery');
const Match        = require('./models/Match');
const Transaction  = require('./models/Transaction');
const FoodListing  = require('./models/FoodListing');
const User         = require('./models/User');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB:', process.env.MONGO_URI);

  let created = 0;

  // ── 1. SALE transactions with no delivery ──────────────────────────────
  const saleTransactions = await Transaction.find({ transactionType: 'SALE' });
  console.log(`Found ${saleTransactions.length} SALE transaction(s)`);

  for (const tx of saleTransactions) {
    const exists = await Delivery.findOne({ matchId: tx.matchId });
    if (exists) { console.log(`  skip tx ${tx._id} — delivery already exists`); continue; }

    const listing = await FoodListing.findById(tx.foodId);
    const customer = await User.findById(tx.customerId);

    const d = await Delivery.create({
      matchId:   tx.matchId || new mongoose.Types.ObjectId(), // fallback if null
      foodId:    tx.foodId,
      donorId:   tx.donorId,
      customerId: tx.customerId,
      pickup:    listing?.location || 'Donor location',
      pickupLat: listing?.latitude,
      pickupLng: listing?.longitude,
      drop:      customer?.address || 'Customer location',
      status:    'ASSIGNED',
      urgency:   listing?.urgency || 'NORMAL',
    });
    console.log(`  created delivery ${d._id} for SALE tx ${tx._id} (${tx.foodName})`);
    created++;
  }

  // ── 2. ACCEPTED donation matches with no delivery ─────────────────────
  const acceptedMatches = await Match.find({ status: 'ACCEPTED', matchType: 'DONATION' })
    .populate('foodId');
  console.log(`Found ${acceptedMatches.length} ACCEPTED donation match(es)`);

  for (const m of acceptedMatches) {
    const exists = await Delivery.findOne({ matchId: m._id });
    if (exists) { console.log(`  skip match ${m._id} — delivery already exists`); continue; }

    if (!m.foodId) { console.log(`  skip match ${m._id} — no foodId`); continue; }
    if (!m.receiverId) { console.log(`  skip match ${m._id} — no receiverId`); continue; }

    const receiver = await User.findById(m.receiverId);
    const d = await Delivery.create({
      matchId:    m._id,
      foodId:     m.foodId._id,
      donorId:    m.foodId.donorId,
      receiverId: m.receiverId,
      pickup:     m.foodId.location || 'Donor location',
      pickupLat:  m.foodId.latitude,
      pickupLng:  m.foodId.longitude,
      drop:       receiver?.address || 'Receiver location',
      status:     'ASSIGNED',
      urgency:    m.foodId.urgency || 'NORMAL',
    });
    console.log(`  created delivery ${d._id} for match ${m._id} (${m.foodId.foodName})`);
    created++;
  }

  console.log(`\nDone. Created ${created} delivery record(s).`);
  await mongoose.disconnect();
}

run().catch(err => { console.error(err); process.exit(1); });
