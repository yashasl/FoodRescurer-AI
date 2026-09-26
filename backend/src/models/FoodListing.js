const mongoose = require('mongoose');

const foodListingSchema = new mongoose.Schema({
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  foodName: { type: String, required: true },
  foodType: {
    type: String,
    enum: ['VEG', 'NON_VEG', 'VEGAN', 'MIXED'],
    required: true,
  },
  category: { type: String }, // rice, curry, bread, snacks, etc.
  quantity: { type: Number, required: true },
  unit: { type: String, default: 'servings' },
  preparedAt: { type: Date, required: true },
  availableUntil: { type: Date, required: true },
  storageType: {
    type: String,
    enum: ['ROOM_TEMP', 'REFRIGERATED', 'FROZEN', 'HOT'],
    default: 'ROOM_TEMP',
  },
  location: { type: String },
  latitude: { type: Number, default: 12.9716 },
  longitude: { type: Number, default: 77.5946 },
  donationType: {
    type: String,
    enum: ['FREE', 'SALE'],
    default: 'FREE',
  },
  price: { type: Number, default: 0 },
  pricePerServing: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['AVAILABLE', 'MATCHED', 'RESERVED', 'PICKED_UP', 'COMPLETED', 'EXPIRED', 'SOLD_OUT'],
    default: 'AVAILABLE',
  },
  urgency: {
    type: String,
    enum: ['NORMAL', 'URGENT', 'CRITICAL'],
    default: 'NORMAL',
  },
  riskLevel: {
    type: String,
    enum: ['LOW', 'MODERATE', 'HIGHER'],
    default: 'LOW',
  },
  aiAnalysis: { type: Object },
  images: [{ type: String }],
  notes: { type: String },
}, { timestamps: true });

foodListingSchema.index({ status: 1 });
foodListingSchema.index({ foodType: 1 });
foodListingSchema.index({ availableUntil: 1 });
foodListingSchema.index({ donationType: 1 });
foodListingSchema.index({ latitude: 1, longitude: 1 });

module.exports = mongoose.model('FoodListing', foodListingSchema);
