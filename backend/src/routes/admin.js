const express = require('express');
const router = express.Router();
const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const Transaction = require('../models/Transaction');
const Delivery = require('../models/Delivery');
const FoodRequest = require('../models/FoodRequest');
const Match = require('../models/Match');
const { authenticate, authorize } = require('../middleware/auth');

// GET /api/admin/stats
router.get('/stats', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const [
      totalDonors, totalReceivers, totalCustomers, totalDelivery,
      activeListings, completedTransactions, urgentListings,
      totalQuantityResult, deliveries, orders
    ] = await Promise.all([
      User.countDocuments({ role: 'DONOR' }),
      User.countDocuments({ role: 'RECEIVER' }),
      User.countDocuments({ role: 'CUSTOMER' }),
      User.countDocuments({ role: 'DELIVERY_PARTNER' }),
      FoodListing.countDocuments({ status: 'AVAILABLE' }),
      Transaction.countDocuments({ status: 'COMPLETED' }),
      FoodListing.countDocuments({ urgency: { $in: ['URGENT', 'CRITICAL'] }, status: 'AVAILABLE' }),
      Transaction.aggregate([{ $match: { status: 'COMPLETED' } }, { $group: { _id: null, total: { $sum: '$quantity' } } }]),
      Delivery.countDocuments({ status: 'DELIVERED' }),
      Transaction.countDocuments({ transactionType: 'SALE' }),
    ]);

    // Recent by day (last 7 days)
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const dailyRescued = await Transaction.aggregate([
      { $match: { status: 'COMPLETED', createdAt: { $gte: weekAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, qty: { $sum: '$quantity' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const byFoodType = await Transaction.aggregate([
      { $match: { status: 'COMPLETED' } },
      { $group: { _id: '$foodType', count: { $sum: 1 }, qty: { $sum: '$quantity' } } },
    ]);

    res.json({
      users: { donors: totalDonors, receivers: totalReceivers, customers: totalCustomers, deliveryPartners: totalDelivery },
      food: { activeListings, urgentListings },
      impact: {
        completedTransactions,
        foodRescued: totalQuantityResult[0]?.total || 0,
        deliveries,
        marketplaceOrders: orders,
        peopleServed: totalQuantityResult[0]?.total || 0,
      },
      charts: { dailyRescued, byFoodType },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/users
router.get('/users', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/listings
router.get('/listings', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const listings = await FoodListing.find()
      .populate('donorId', 'name organization')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ listings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
