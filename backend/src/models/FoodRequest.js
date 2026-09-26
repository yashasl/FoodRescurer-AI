const mongoose = require('mongoose');

const foodRequestSchema = new mongoose.Schema({
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  foodType: { type: String, enum: ['VEG', 'NON_VEG', 'VEGAN', 'MIXED', 'ANY'], default: 'ANY' },
  quantity: { type: Number, required: true },
  unit: { type: String, default: 'servings' },
  requiredBefore: { type: Date, required: true },
  location: { type: String },
  latitude: { type: Number, default: 12.9716 },
  longitude: { type: Number, default: 77.5946 },
  specialRequirements: { type: String },
  beneficiaries: { type: Number, default: 1 },
  status: {
    type: String,
    enum: ['PENDING', 'MATCHED', 'ACCEPTED', 'FULFILLED', 'CANCELLED'],
    default: 'PENDING',
  },
  matchedFoodId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodListing' },
}, { timestamps: true });

foodRequestSchema.index({ status: 1 });
foodRequestSchema.index({ receiverId: 1 });

module.exports = mongoose.model('FoodRequest', foodRequestSchema);
