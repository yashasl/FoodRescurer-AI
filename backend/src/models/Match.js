const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodListing', required: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodRequest' },
  matchType: { type: String, enum: ['DONATION', 'SALE'], default: 'DONATION' },
  score: { type: Number, default: 0 },
  factors: {
    foodCompatibility: Number,
    quantityScore: Number,
    distanceScore: Number,
    timeScore: Number,
    urgencyScore: Number,
    reliabilityScore: Number,
  },
  reason: { type: String },
  warnings: [{ type: String }],
  status: {
    type: String,
    enum: ['PROPOSED', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED'],
    default: 'PROPOSED',
  },
  aiRecommendation: { type: Object },
}, { timestamps: true });

module.exports = mongoose.model('Match', matchSchema);
