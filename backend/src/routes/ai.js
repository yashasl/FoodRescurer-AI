const express = require('express');
const router = express.Router();
const axios = require('axios');
const { authenticate } = require('../middleware/auth');
const Transaction = require('../models/Transaction');
const FoodListing = require('../models/FoodListing');

const AI_URL = () => process.env.AI_ENGINE_URL || 'http://localhost:8000';

// POST /api/ai/analyze-food
router.post('/analyze-food', authenticate, async (req, res) => {
  try {
    const result = await axios.post(`${AI_URL()}/ai/analyze-food`, req.body, { timeout: 20000 });
    res.json(result.data);
  } catch (err) {
    res.json({ fallback: true, urgency: { level: 'NORMAL', reason: 'AI unavailable' }, safety: { level: 'LOW', reason: 'AI unavailable' } });
  }
});

// POST /api/ai/chat — AI assistant
router.post('/chat', authenticate, async (req, res) => {
  try {
    const result = await axios.post(`${AI_URL()}/ai/chat`, {
      message: req.body.message,
      role: req.user.role,
      userId: req.user._id,
    }, { timeout: 30000 });
    res.json(result.data);
  } catch (err) {
    res.json({ answer: 'AI assistant is currently unavailable. Please try again shortly.', fallback: true });
  }
});

// POST /api/ai/cooking-plan — pre-cooking AI support
router.post('/cooking-plan', authenticate, async (req, res) => {
  try {
    const result = await axios.post(`${AI_URL()}/ai/cooking-plan`, {
      ...req.body,
      userId: req.user._id,
      userAvgCustomers: req.user.avgCustomers,
    }, { timeout: 30000 });
    res.json(result.data);
  } catch (err) {
    res.json({ fallback: true, recommendation: 'AI unavailable. Use your historical average as a baseline.' });
  }
});

// GET /api/ai/impact — impact stats
router.get('/impact', authenticate, async (req, res) => {
  try {
    const result = await axios.get(`${AI_URL()}/ai/impact`, { timeout: 10000 });
    res.json(result.data);
  } catch (err) {
    // Fallback: compute from DB
    const completed = await Transaction.countDocuments({ status: 'COMPLETED' });
    const totalQty = await Transaction.aggregate([{ $group: { _id: null, total: { $sum: '$quantity' } } }]);
    res.json({
      fallback: true,
      completedTransactions: completed,
      totalFoodRescued: totalQty[0]?.total || 0,
      peopleServed: (totalQty[0]?.total || 0),
    });
  }
});

// GET /api/ai/demand-insights
router.get('/demand-insights', authenticate, async (req, res) => {
  try {
    const result = await axios.get(`${AI_URL()}/ai/demand-insights`, { timeout: 15000 });
    res.json(result.data);
  } catch (err) {
    res.json({ fallback: true, insights: [] });
  }
});

module.exports = router;
