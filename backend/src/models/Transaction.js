const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  deliveryPartnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodListing' },
  matchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Match' },
  deliveryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Delivery' },
  transactionType: { type: String, enum: ['DONATION', 'SALE'], default: 'DONATION' },
  quantity: { type: Number },
  amount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'FAILED'],
    default: 'PENDING',
  },
  foodType: { type: String },
  foodName: { type: String },
  area: { type: String },
  dayOfWeek: { type: String },
  timeSlot: { type: String }, // morning, afternoon, evening, night
  rating: { type: Number, min: 1, max: 5 },
  feedback: { type: String },
  impactScore: { type: Number, default: 0 },
}, { timestamps: true });

transactionSchema.index({ status: 1 });
transactionSchema.index({ donorId: 1 });
transactionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
