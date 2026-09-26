const express = require('express');
const router = express.Router();
const Delivery = require('../models/Delivery');
const Match = require('../models/Match');
const FoodListing = require('../models/FoodListing');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const { authenticate, authorize } = require('../middleware/auth');

// GET /api/delivery/available — jobs for delivery partner
router.get('/available', authenticate, authorize('DELIVERY_PARTNER'), async (req, res) => {
  try {
    const jobs = await Delivery.find({
      status: 'ASSIGNED',
      $or: [{ partnerId: null }, { partnerId: { $exists: false } }],
    })
      .populate('foodId', 'foodName quantity urgency foodType')
      .populate('donorId', 'name organization')
      .populate('receiverId', 'name organization')
      .populate('customerId', 'name')
      .sort({ createdAt: -1 });
    res.json({ jobs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/delivery/my — partner's active deliveries
router.get('/my', authenticate, authorize('DELIVERY_PARTNER'), async (req, res) => {
  try {
    const deliveries = await Delivery.find({ partnerId: req.user._id })
      .populate('foodId', 'foodName quantity urgency foodType')
      .populate('donorId', 'name phone organization')
      .populate('receiverId', 'name phone organization')
      .sort({ createdAt: -1 });
    res.json({ deliveries });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/delivery/:id/accept
router.post('/:id/accept', authenticate, authorize('DELIVERY_PARTNER'), async (req, res) => {
  try {
    // Only accept if still unassigned
    const delivery = await Delivery.findOneAndUpdate(
      { _id: req.params.id, status: 'ASSIGNED', $or: [{ partnerId: null }, { partnerId: { $exists: false } }] },
      { status: 'ACCEPTED', partnerId: req.user._id },
      { new: true }
    ).populate('foodId', 'foodName quantity urgency foodType')
     .populate('donorId', 'name organization')
     .populate('receiverId', 'name organization')
     .populate('customerId', 'name');

    if (!delivery) return res.status(409).json({ error: 'Job already taken or not found' });

    // Notify donor that a delivery partner accepted
    if (delivery.donorId) {
      await Notification.create({
        userId: delivery.donorId._id || delivery.donorId,
        title: 'Delivery Partner Assigned',
        message: `${req.user.name} has accepted the delivery job for your listing.`,
        type: 'DELIVERY',
      });
    }

    // Broadcast to all delivery partners so their available list updates
    if (req.io) {
      req.io.emit('delivery:accepted', { deliveryId: String(delivery._id), partnerId: String(req.user._id) });
    }

    res.json({ delivery });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/delivery/:id/status — update delivery status
router.post('/:id/status', authenticate, authorize('DELIVERY_PARTNER'), async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'];
    if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

    const update = { status };
    if (status === 'DELIVERED') {
      update.completedAt = new Date();
      // Update food listing and transaction
      const delivery = await Delivery.findById(req.params.id);
      if (delivery) {
        await FoodListing.findByIdAndUpdate(delivery.foodId, { status: 'COMPLETED' });
        await Transaction.findOneAndUpdate(
          { deliveryId: delivery._id },
          { status: 'COMPLETED' }
        );
        await Match.findByIdAndUpdate(delivery.matchId, { status: 'COMPLETED' });
        // Notify receiver
        if (delivery.receiverId) {
          await Notification.create({
            userId: delivery.receiverId,
            title: 'Food Delivered!',
            message: 'Your food has been delivered. Thank you!',
            type: 'DELIVERY',
          });
        }
      }
    }

    const delivery = await Delivery.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('foodId', 'foodName quantity urgency foodType')
      .populate('donorId', 'name organization')
      .populate('receiverId', 'name organization')
      .populate('customerId', 'name');

    // Broadcast status change so donor/receiver dashboards can react
    if (req.io) {
      req.io.emit('delivery:statusUpdate', {
        deliveryId: String(delivery._id),
        status: delivery.status,
        partnerId: String(req.user._id),
      });
    }

    res.json({ delivery });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: create delivery task
router.post('/', authenticate, authorize('ADMIN', 'DONOR'), async (req, res) => {
  try {
    const delivery = await Delivery.create(req.body);
    res.status(201).json({ delivery });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
