require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const FoodListing = require('./models/FoodListing');
const FoodRequest = require('./models/FoodRequest');
const Transaction = require('./models/Transaction');

const DEMO_PASSWORD = 'Demo@1234';

const locations = [
  { lat: 12.9716, lng: 77.5946, area: 'Koramangala' },
  { lat: 12.9352, lng: 77.6245, area: 'HSR Layout' },
  { lat: 12.9279, lng: 77.6271, area: 'Bellandur' },
  { lat: 13.0100, lng: 77.5545, area: 'Hebbal' },
  { lat: 12.9719, lng: 77.6412, area: 'Indiranagar' },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear existing
  await Promise.all([
    User.deleteMany({}),
    FoodListing.deleteMany({}),
    FoodRequest.deleteMany({}),
    Transaction.deleteMany({}),
  ]);
  console.log('Cleared existing data');

  // Pre-hash password ONCE — insertMany bypasses the pre-save hook, so we supply the hash directly.
  // User.create() triggers the hook and would double-hash, so we use insertMany for ALL users.
  const hash = await bcrypt.hash(DEMO_PASSWORD, 12);

  // Create users
  const donors = await User.insertMany([
    { name: 'Spice Garden Restaurant', email: 'donor@demo.com', password: hash, role: 'DONOR', phone: '9876543210', organization: 'Spice Garden', address: 'Koramangala, Bangalore', location: locations[0], avgCustomers: 120, reliabilityScore: 9.2 },
    { name: 'Grand Hotel Catering', email: 'donor2@demo.com', password: hash, role: 'DONOR', phone: '9876543211', organization: 'Grand Hotel', address: 'HSR Layout, Bangalore', location: locations[1], avgCustomers: 200, reliabilityScore: 8.8 },
    { name: 'Campus Canteen IISC', email: 'donor3@demo.com', password: hash, role: 'DONOR', phone: '9876543212', organization: 'IISC Canteen', address: 'Yeshwanthpur, Bangalore', location: locations[2], avgCustomers: 350, reliabilityScore: 9.5 },
    { name: 'Taj Events', email: 'donor4@demo.com', password: hash, role: 'DONOR', phone: '9876543213', organization: 'Taj Catering', address: 'Indiranagar, Bangalore', location: locations[4], avgCustomers: 500, reliabilityScore: 8.5 },
    { name: 'Cloud Kitchen by Ramesh', email: 'donor5@demo.com', password: hash, role: 'DONOR', phone: '9876543214', organization: 'Ramesh Kitchen', address: 'Hebbal, Bangalore', location: locations[3], avgCustomers: 80, reliabilityScore: 7.9 },
  ]);

  const receivers = await User.insertMany([
    { name: 'Akshaya Patra Foundation', email: 'receiver@demo.com', password: hash, role: 'RECEIVER', phone: '9876543220', organization: 'Akshaya Patra', address: 'Whitefield, Bangalore', location: { lat: 12.9698, lng: 77.7500 }, reliabilityScore: 9.8 },
    { name: 'Robin Hood Army', email: 'receiver2@demo.com', password: hash, role: 'RECEIVER', phone: '9876543221', organization: 'Robin Hood Army', address: 'Koramangala, Bangalore', location: locations[0], reliabilityScore: 9.5 },
    { name: 'Bangalore City NGO', email: 'receiver3@demo.com', password: hash, role: 'RECEIVER', phone: '9876543222', organization: 'City NGO', address: 'Hebbal, Bangalore', location: locations[3], reliabilityScore: 8.7 },
    { name: 'Smile Foundation', email: 'receiver4@demo.com', password: hash, role: 'RECEIVER', phone: '9876543223', organization: 'Smile Foundation', address: 'HSR Layout', location: locations[1], reliabilityScore: 9.1 },
    { name: 'Food Bank Bangalore', email: 'receiver5@demo.com', password: hash, role: 'RECEIVER', phone: '9876543224', organization: 'Food Bank', address: 'Bellandur', location: locations[2], reliabilityScore: 8.9 },
    { name: 'Community Kitchen Trust', email: 'receiver6@demo.com', password: hash, role: 'RECEIVER', phone: '9876543225', organization: 'Community Kitchen', address: 'Indiranagar', location: locations[4], reliabilityScore: 8.3 },
  ]);

  const customers = await User.insertMany([
    { name: 'Rahul Sharma', email: 'customer@demo.com', password: hash, role: 'CUSTOMER', phone: '9876543230', address: 'Koramangala', location: locations[0] },
    { name: 'Priya Nair', email: 'customer2@demo.com', password: hash, role: 'CUSTOMER', phone: '9876543231', address: 'HSR Layout', location: locations[1] },
    { name: 'Arjun Singh', email: 'customer3@demo.com', password: hash, role: 'CUSTOMER', phone: '9876543232', address: 'Indiranagar', location: locations[4] },
  ]);

  const deliveryPartners = await User.insertMany([
    { name: 'Ravi Kumar', email: 'delivery@demo.com', password: hash, role: 'DELIVERY_PARTNER', phone: '9876543240', address: 'Koramangala', location: locations[0], reliabilityScore: 9.0 },
    { name: 'Suresh Babu', email: 'delivery2@demo.com', password: hash, role: 'DELIVERY_PARTNER', phone: '9876543241', address: 'HSR Layout', location: locations[1], reliabilityScore: 8.6 },
    { name: 'Meena Devi', email: 'delivery3@demo.com', password: hash, role: 'DELIVERY_PARTNER', phone: '9876543242', address: 'Hebbal', location: locations[3], reliabilityScore: 9.2 },
  ]);

  const admin = await User.insertMany([{
    name: 'Platform Admin', email: 'admin@demo.com', password: hash, role: 'ADMIN',
    phone: '9876543250', organization: 'FoodRescue AI', location: locations[0],
  }]);

  console.log('Users created');

  // Create food listings
  const now = new Date();
  const foodListings = await FoodListing.insertMany([
    // CRITICAL — expires in < 2 hours
    { donorId: donors[0]._id, foodName: 'Biryani (Event Surplus)', foodType: 'NON_VEG', category: 'rice', quantity: 80, unit: 'servings', preparedAt: new Date(now - 4*3600000), availableUntil: new Date(now + 1.5*3600000), storageType: 'HOT', location: 'Koramangala', latitude: 12.9716, longitude: 77.5946, donationType: 'FREE', status: 'AVAILABLE', urgency: 'CRITICAL', riskLevel: 'MODERATE' },
    { donorId: donors[3]._id, foodName: 'Dal Makhani + Roti (Conference)', foodType: 'VEG', category: 'curry', quantity: 120, unit: 'servings', preparedAt: new Date(now - 3*3600000), availableUntil: new Date(now + 1*3600000), storageType: 'HOT', location: 'Indiranagar', latitude: 12.9719, longitude: 77.6412, donationType: 'FREE', status: 'AVAILABLE', urgency: 'CRITICAL', riskLevel: 'LOW' },
    // URGENT
    { donorId: donors[1]._id, foodName: 'Paneer Butter Masala', foodType: 'VEG', category: 'curry', quantity: 50, unit: 'servings', preparedAt: new Date(now - 2*3600000), availableUntil: new Date(now + 3*3600000), storageType: 'REFRIGERATED', location: 'HSR Layout', latitude: 12.9352, longitude: 77.6245, donationType: 'FREE', status: 'AVAILABLE', urgency: 'URGENT', riskLevel: 'LOW' },
    { donorId: donors[2]._id, foodName: 'Sambar Rice', foodType: 'VEG', category: 'rice', quantity: 200, unit: 'servings', preparedAt: new Date(now - 1*3600000), availableUntil: new Date(now + 4*3600000), storageType: 'HOT', location: 'Yeshwanthpur', latitude: 12.9279, longitude: 77.5730, donationType: 'FREE', status: 'AVAILABLE', urgency: 'URGENT', riskLevel: 'LOW' },
    // NORMAL + SALE
    { donorId: donors[0]._id, foodName: 'Masala Dosa Combo', foodType: 'VEG', category: 'snacks', quantity: 30, unit: 'servings', preparedAt: new Date(now - 1*3600000), availableUntil: new Date(now + 6*3600000), storageType: 'ROOM_TEMP', location: 'Koramangala', latitude: 12.9716, longitude: 77.5946, donationType: 'SALE', price: 990, pricePerServing: 33, status: 'AVAILABLE', urgency: 'NORMAL', riskLevel: 'LOW' },
    { donorId: donors[1]._id, foodName: 'Veg Pulao + Raita', foodType: 'VEG', category: 'rice', quantity: 40, unit: 'servings', preparedAt: new Date(now - 2*3600000), availableUntil: new Date(now + 5*3600000), storageType: 'REFRIGERATED', location: 'HSR Layout', latitude: 12.9352, longitude: 77.6245, donationType: 'SALE', price: 2400, pricePerServing: 60, status: 'AVAILABLE', urgency: 'NORMAL', riskLevel: 'LOW' },
    { donorId: donors[4]._id, foodName: 'Chicken Curry + Rice', foodType: 'NON_VEG', category: 'curry', quantity: 25, unit: 'servings', preparedAt: new Date(now - 1.5*3600000), availableUntil: new Date(now + 4*3600000), storageType: 'HOT', location: 'Hebbal', latitude: 13.0100, longitude: 77.5545, donationType: 'SALE', price: 2250, pricePerServing: 90, status: 'AVAILABLE', urgency: 'NORMAL', riskLevel: 'MODERATE' },
    { donorId: donors[2]._id, foodName: 'Mixed Veg Thali', foodType: 'VEG', category: 'thali', quantity: 60, unit: 'servings', preparedAt: new Date(now - 3*3600000), availableUntil: new Date(now + 8*3600000), storageType: 'REFRIGERATED', location: 'Yeshwanthpur', latitude: 12.9279, longitude: 77.5730, donationType: 'SALE', price: 3000, pricePerServing: 50, status: 'AVAILABLE', urgency: 'NORMAL', riskLevel: 'LOW' },
  ]);

  console.log('Food listings created');

  // Create requests
  await FoodRequest.insertMany([
    { receiverId: receivers[0]._id, foodType: 'VEG', quantity: 100, requiredBefore: new Date(now + 2*3600000), location: 'Whitefield', latitude: 12.9698, longitude: 77.7500, beneficiaries: 100, status: 'PENDING' },
    { receiverId: receivers[1]._id, foodType: 'ANY', quantity: 60, requiredBefore: new Date(now + 3*3600000), location: 'Koramangala', latitude: 12.9716, longitude: 77.5946, beneficiaries: 60, status: 'PENDING' },
    { receiverId: receivers[2]._id, foodType: 'VEG', quantity: 80, requiredBefore: new Date(now + 4*3600000), location: 'Hebbal', latitude: 13.0100, longitude: 77.5545, beneficiaries: 80, status: 'PENDING' },
  ]);

  // Create historical transactions for AI pattern analysis
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const slots = ['morning', 'afternoon', 'evening', 'night'];
  const areas = ['Koramangala', 'HSR Layout', 'Indiranagar', 'Hebbal', 'Bellandur'];
  const ftypes = ['VEG', 'NON_VEG', 'VEGAN', 'MIXED'];

  const histTx = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(now - (i + 1) * 24 * 3600000);
    histTx.push({
      donorId: donors[i % donors.length]._id,
      receiverId: receivers[i % receivers.length]._id,
      foodId: foodListings[i % foodListings.length]._id,
      transactionType: 'DONATION',
      quantity: 30 + Math.floor(Math.random() * 120),
      status: 'COMPLETED',
      foodName: ['Biryani', 'Dal Rice', 'Sambar Rice', 'Roti Sabzi', 'Pulao'][i % 5],
      foodType: ftypes[i % ftypes.length],
      area: areas[i % areas.length],
      dayOfWeek: days[d.getDay()],
      timeSlot: slots[i % slots.length],
      createdAt: d,
      updatedAt: d,
    });
  }
  await Transaction.insertMany(histTx);

  console.log('Historical transactions created');
  console.log('\n✅ Seed complete! Demo accounts:');
  console.log('  donor@demo.com / Demo@1234');
  console.log('  receiver@demo.com / Demo@1234');
  console.log('  customer@demo.com / Demo@1234');
  console.log('  delivery@demo.com / Demo@1234');
  console.log('  admin@demo.com / Demo@1234');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
