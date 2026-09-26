const mongoose = require('mongoose');

const deliverySchema = new mongoose.Schema({
  matchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
  foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodListing' },
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  partnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  pickup: { type: String },
  pickupLat: { type: Number },
  pickupLng: { type: Number },
  drop: { type: String },
  dropLat: { type: Number },
  dropLng: { type: Number },
  status: {
    type: String,
    enum: ['ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'],
    default: 'ASSIGNED',
  },
  etaMinutes: { type: Number, default: 30 },
  distanceKm: { type: Number, default: 0 },
  urgency: { type: String, enum: ['NORMAL', 'URGENT', 'CRITICAL'], default: 'NORMAL' },
  completedAt: { type: Date },
  rating: { type: Number, min: 1, max: 5 },
  notes: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Delivery', deliverySchema);
