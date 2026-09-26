const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['DONOR', 'RECEIVER', 'CUSTOMER', 'DELIVERY_PARTNER', 'ADMIN'],
    required: true,
  },
  phone: { type: String },
  organization: { type: String },
  address: { type: String },
  location: {
    lat: { type: Number, default: 12.9716 },
    lng: { type: Number, default: 77.5946 },
  },
  reliabilityScore: { type: Number, default: 5.0, min: 0, max: 10 },
  completedTransactions: { type: Number, default: 0 },
  cancelledTransactions: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  avgCustomers: { type: Number, default: 0 }, // for donors: avg daily customers (for AI cooking assistant)
}, { timestamps: true });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = async function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.index({ role: 1 });
userSchema.index({ 'location.lat': 1, 'location.lng': 1 });

module.exports = mongoose.model('User', userSchema);
