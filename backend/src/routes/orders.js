const express = require('express');
const router = express.Router();
const FoodListing = require('../models/FoodListing');
const Match = require('../models/Match');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const { authenticate, authorize } = require('../middleware/auth');

// POST /api/orders — customer buys surplus food
router.post('/', authenticate, authorize('CUSTOMER'), async (req, res) => {
  try {
    const { foodId, quantity } = req.body;
    const listing = await FoodListing.findById(foodId);
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.status !== 'AVAILABLE') return res.status(400).json({ error: 'Food not available' });
    if (listing.donationType !== 'SALE') return res.status(400).json({ error: 'This food is not for sale' });
    if (quantity > listing.quantity) return res.status(400).json({ error: 'Insufficient quantity' });

    const match = await Match.create({
      foodId: listing._id,
      customerId: req.user._id,
      matchType: 'SALE',
      score: 100,
      reason: 'Direct customer purchase',
      status: 'ACCEPTED',
    });

    const amount = listing.pricePerServing * quantity;
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const hour = new Date().getHours();
    const timeSlot = hour < 10 ? 'morning' : hour < 14 ? 'afternoon' : hour < 18 ? 'evening' : 'night';

    const transaction = await Transaction.create({
      customerId: req.user._id,
      donorId: listing.donorId,
      foodId: listing._id,
      matchId: match._id,
      transactionType: 'SALE',
      quantity,
      amount,
      status: 'IN_PROGRESS',
      foodName: listing.foodName,
      foodType: listing.foodType,
      dayOfWeek: days[new Date().getDay()],
      timeSlot,
    });

    // Deduct quantity
    const newQty = listing.quantity - quantity;
    await FoodListing.findByIdAndUpdate(foodId, {
      quantity: newQty,
      status: newQty <= 0 ? 'SOLD_OUT' : 'AVAILABLE',
    });

    // Notify donor
    await Notification.create({
      userId: listing.donorId,
      title: 'Marketplace Sale!',
      message: `${quantity} ${listing.unit} of ${listing.foodName} was purchased. Demo payment: ₹${amount}`,
      type: 'ORDER',
    });

    res.status(201).json({
      transaction,
      message: 'Demo Payment Successful',
      amount,
      match,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/my
router.get('/my', authenticate, authorize('CUSTOMER'), async (req, res) => {
  try {
    const orders = await Transaction.find({ customerId: req.user._id, transactionType: 'SALE' })
      .populate('foodId', 'foodName foodType images')
      .populate('donorId', 'name organization')
      .sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
