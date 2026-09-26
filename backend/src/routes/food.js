const express = require('express');
const router = express.Router();
const axios = require('axios');
const FoodListing = require('../models/FoodListing');
const Notification = require('../models/Notification');
const { authenticate, authorize } = require('../middleware/auth');

// POST /api/food — donor posts surplus
router.post('/', authenticate, authorize('DONOR'), async (req, res) => {
  try {
    const listing = await FoodListing.create({ ...req.body, donorId: req.user._id });

    // Call AI engine for urgency + safety analysis
    let aiAnalysis = null;
    try {
      const aiRes = await axios.post(`${process.env.AI_ENGINE_URL}/ai/analyze-food`, {
        foodName: listing.foodName,
        foodType: listing.foodType,
        quantity: listing.quantity,
        preparedAt: listing.preparedAt,
        availableUntil: listing.availableUntil,
        storageType: listing.storageType,
        currentTime: new Date().toISOString(),
      }, { timeout: 15000 });
      aiAnalysis = aiRes.data;

      await FoodListing.findByIdAndUpdate(listing._id, {
        urgency: aiAnalysis.urgency?.level || 'NORMAL',
        riskLevel: aiAnalysis.safety?.level || 'LOW',
        aiAnalysis,
      });
    } catch (aiErr) {
      console.warn('AI engine unavailable, using defaults:', aiErr.message);
    }

    const updated = await FoodListing.findById(listing._id);

    // Notify admin
    await Notification.create({
      userId: req.user._id,
      title: 'Food Listed Successfully',
      message: `Your listing "${listing.foodName}" (${listing.quantity} ${listing.unit}) is now active.`,
      type: 'SYSTEM',
    });

    // Broadcast to all connected clients so live feeds refresh immediately
    if (req.io) {
      req.io.emit('listing:new', {
        listingId: String(updated._id),
        foodName: updated.foodName,
        donationType: updated.donationType,
        urgency: updated.urgency,
      });
    }

    res.status(201).json({ listing: updated, aiAnalysis });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/food — all available listings (for receivers/customers)
router.get('/', authenticate, async (req, res) => {
  try {
    const { foodType, donationType, status, limit = 50 } = req.query;
    const filter = {};
    if (foodType) filter.foodType = foodType;
    if (donationType) filter.donationType = donationType;
    filter.status = status || 'AVAILABLE';
    filter.availableUntil = { $gt: new Date() };

    const listings = await FoodListing.find(filter)
      .populate('donorId', 'name organization location phone')
      .sort({ urgency: -1, createdAt: -1 })
      .limit(Number(limit));

    res.json({ listings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/food/my — donor's own listings
router.get('/my', authenticate, authorize('DONOR'), async (req, res) => {
  try {
    const listings = await FoodListing.find({ donorId: req.user._id }).sort({ createdAt: -1 });
    res.json({ listings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/food/live-suggestions — for customer live feed
router.get('/live-suggestions', authenticate, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const listings = await FoodListing.find({
      status: 'AVAILABLE',
      availableUntil: { $gt: new Date() },
    })
      .populate('donorId', 'name organization location phone')
      .sort({ urgency: -1, createdAt: -1 })
      .limit(Number(limit));
    res.json({ listings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/food/donation-feed — for receiver live feed (free donations only)
router.get('/donation-feed', authenticate, async (req, res) => {
  try {
    const { limit = 15 } = req.query;
    const listings = await FoodListing.find({
      status: 'AVAILABLE',
      donationType: 'FREE',
      availableUntil: { $gt: new Date() },
    })
      .populate('donorId', 'name organization location phone reliabilityScore')
      .sort({ urgency: -1, createdAt: -1 })
      .limit(Number(limit));
    res.json({ listings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
router.get('/marketplace', authenticate, async (req, res) => {
  try {
    const { foodType, maxPrice, limit = 50 } = req.query;
    const filter = { donationType: 'SALE', status: 'AVAILABLE', availableUntil: { $gt: new Date() } };
    if (foodType && foodType !== 'ALL') filter.foodType = foodType;
    if (maxPrice) filter.pricePerServing = { $lte: Number(maxPrice) };

    const listings = await FoodListing.find(filter)
      .populate('donorId', 'name organization location')
      .sort({ urgency: -1, pricePerServing: 1 })
      .limit(Number(limit));

    res.json({ listings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/food/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id).populate('donorId', 'name organization phone location');
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    res.json({ listing });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/food/:id
router.patch('/:id', authenticate, authorize('DONOR', 'ADMIN'), async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);
    if (!listing) return res.status(404).json({ error: 'Not found' });
    if (req.user.role !== 'ADMIN' && listing.donorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    const updated = await FoodListing.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ listing: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
