const express = require('express');
const router = express.Router();
const axios = require('axios');
const FoodRequest = require('../models/FoodRequest');
const FoodListing = require('../models/FoodListing');
const Match = require('../models/Match');
const Notification = require('../models/Notification');
const { authenticate, authorize } = require('../middleware/auth');

// POST /api/requests
router.post('/', authenticate, authorize('RECEIVER'), async (req, res) => {
  try {
    const request = await FoodRequest.create({ ...req.body, receiverId: req.user._id });

    // Call AI matching
    let matchResult = null;
    try {
      const availableFood = await FoodListing.find({
        status: 'AVAILABLE',
        availableUntil: { $gt: new Date() },
      }).populate('donorId', 'name reliabilityScore location');

      const aiRes = await axios.post(`${process.env.AI_ENGINE_URL}/ai/match`, {
        request: {
          id: request._id,
          foodType: request.foodType,
          quantity: request.quantity,
          requiredBefore: request.requiredBefore,
          latitude: request.latitude,
          longitude: request.longitude,
        },
        receiver: {
          id: req.user._id,
          reliabilityScore: req.user.reliabilityScore,
          location: req.user.location,
        },
        availableFood: availableFood.slice(0, 20).map(f => ({
          id: f._id,
          foodName: f.foodName,
          foodType: f.foodType,
          quantity: f.quantity,
          availableUntil: f.availableUntil,
          urgency: f.urgency,
          latitude: f.latitude,
          longitude: f.longitude,
          donorReliability: f.donorId?.reliabilityScore || 5,
        })),
      }, { timeout: 20000 });

      matchResult = aiRes.data;

      // Save top matches
      if (matchResult.matches && matchResult.matches.length > 0) {
        for (const m of matchResult.matches.slice(0, 3)) {
          await Match.create({
            foodId: m.foodId,
            receiverId: req.user._id,
            requestId: request._id,
            matchType: 'DONATION',
            score: m.score,
            factors: m.factors,
            reason: m.reason,
            warnings: m.warnings || [],
            aiRecommendation: matchResult.recommendedMatch,
          });
        }
        await FoodRequest.findByIdAndUpdate(request._id, { status: 'MATCHED' });
      }
    } catch (aiErr) {
      console.warn('AI match unavailable:', aiErr.message);
    }

    res.status(201).json({ request, matchResult });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requests/my
router.get('/my', authenticate, authorize('RECEIVER'), async (req, res) => {
  try {
    const requests = await FoodRequest.find({ receiverId: req.user._id }).sort({ createdAt: -1 });
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requests/matches — receiver's matches
router.get('/matches', authenticate, authorize('RECEIVER'), async (req, res) => {
  try {
    const matches = await Match.find({ receiverId: req.user._id, status: 'PROPOSED' })
      .populate('foodId')
      .populate('foodId.donorId')
      .sort({ score: -1 });
    res.json({ matches });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests/matches/:matchId/accept
router.post('/matches/:matchId/accept', authenticate, authorize('RECEIVER'), async (req, res) => {
  try {
    const match = await Match.findById(req.params.matchId).populate('foodId');
    if (!match) return res.status(404).json({ error: 'Match not found' });

    await Match.findByIdAndUpdate(match._id, { status: 'ACCEPTED' });
    await FoodListing.findByIdAndUpdate(match.foodId._id, { status: 'MATCHED' });

    await Notification.create({
      userId: match.foodId.donorId,
      title: 'Your food was accepted!',
      message: `A receiver accepted your listing. Pickup will be arranged.`,
      type: 'MATCH',
    });

    res.json({ success: true, match });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests/matches/:matchId/reject
router.post('/matches/:matchId/reject', authenticate, authorize('RECEIVER'), async (req, res) => {
  try {
    await Match.findByIdAndUpdate(req.params.matchId, { status: 'REJECTED' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
