const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { authenticate } = require('../middleware/auth');

// ── Inline Message schema (persisted in MongoDB) ──────────────────────────
const messageSchema = new mongoose.Schema({
  roomId:     { type: String, required: true, index: true },
  senderId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String },
  senderRole: { type: String },
  recipientId:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  text:       { type: String, required: true },
  read:       { type: Boolean, default: false },
}, { timestamps: true });

messageSchema.index({ roomId: 1, createdAt: 1 });

const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);

// ── Room ID helper ────────────────────────────────────────────────────────
function getRoomId(userA, userB) {
  return [String(userA), String(userB)].sort().join('_');
}

// ── GET /api/chat/unread/count — total unread for badge ──────────────────
router.get('/unread/count', authenticate, async (req, res) => {
  try {
    const count = await Message.countDocuments({ recipientId: req.user._id, read: false });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/chat/contacts — who can this user chat with? ─────────────────
router.get('/contacts', authenticate, async (req, res) => {
  try {
    const userId = req.user._id;
    const role   = req.user.role;
    const User   = require('../models/User');
    const seen   = new Set();
    let contacts = [];

    const addContact = (person, nameOverride) => {
      if (!person) return;
      const id = String(person._id);
      if (seen.has(id) || id === String(userId)) return;
      seen.add(id);
      contacts.push({ _id: person._id, name: nameOverride || person.organization || person.name, role: person.role });
    };

    if (role === 'DONOR') {
      const Delivery    = require('../models/Delivery');
      const Match       = require('../models/Match');
      const FoodListing = require('../models/FoodListing');
      const myListings  = await FoodListing.find({ donorId: userId }).select('_id');
      const listingIds  = myListings.map(l => l._id);
      const [deliveries, matches] = await Promise.all([
        Delivery.find({ donorId: userId }).populate('partnerId', 'name role organization'),
        Match.find({ foodId: { $in: listingIds } })
             .populate('receiverId', 'name role organization')
             .populate('customerId', 'name role'),
      ]);
      for (const d of deliveries) addContact(d.partnerId);
      for (const m of matches) addContact(m.receiverId || m.customerId);
    }

    else if (role === 'RECEIVER') {
      const Match    = require('../models/Match');
      const Delivery = require('../models/Delivery');
      const [matches, deliveries] = await Promise.all([
        Match.find({ receiverId: userId })
             .populate({ path: 'foodId', populate: { path: 'donorId', select: 'name role organization' } }),
        Delivery.find({ receiverId: userId }).populate('partnerId', 'name role'),
      ]);
      for (const m of matches) addContact(m.foodId?.donorId);
      for (const d of deliveries) addContact(d.partnerId);
    }

    else if (role === 'CUSTOMER') {
      const Transaction = require('../models/Transaction');
      const Delivery    = require('../models/Delivery');
      const [txns, deliveries] = await Promise.all([
        Transaction.find({ customerId: userId }).populate('donorId', 'name role organization'),
        Delivery.find({ customerId: userId }).populate('partnerId', 'name role'),
      ]);
      for (const t of txns) addContact(t.donorId);
      for (const d of deliveries) addContact(d.partnerId);
    }

    else if (role === 'DELIVERY_PARTNER') {
      const Delivery = require('../models/Delivery');
      const deliveries = await Delivery.find({ partnerId: userId })
        .populate('donorId', 'name role organization')
        .populate('receiverId', 'name role organization')
        .populate('customerId', 'name role');
      for (const d of deliveries) {
        addContact(d.donorId);
        addContact(d.receiverId || d.customerId);
      }
    }

    else if (role === 'ADMIN') {
      const users = await User.find({ _id: { $ne: userId } }).select('name role organization').limit(50);
      for (const u of users) addContact(u);
    }

    // Also include anyone who has already messaged this user (covers cases
    // where a receiver chatted with a donor before a formal match exists)
    const msgHistory = await Message.find({
      $or: [{ senderId: userId }, { recipientId: userId }],
    }).distinct('roomId');

    if (msgHistory.length > 0) {
      const otherIds = msgHistory.map(roomId => {
        const parts = roomId.split('_');
        return parts.find(p => p !== String(userId));
      }).filter(Boolean);

      const mongoose = require('mongoose');
      const extraUsers = await User.find({
        _id: { $in: otherIds.map(id => { try { return new mongoose.Types.ObjectId(id); } catch { return null; } }).filter(Boolean) },
      }).select('name role organization');

      for (const u of extraUsers) addContact(u);
    }

    // Attach last message + unread count per contact
    const enriched = await Promise.all(contacts.map(async (c) => {
      const roomId = getRoomId(userId, c._id);
      const [lastMsg, unread] = await Promise.all([
        Message.findOne({ roomId }).sort({ createdAt: -1 }).select('text createdAt senderId'),
        Message.countDocuments({ roomId, recipientId: userId, read: false }),
      ]);
      return { ...c, roomId, lastMessage: lastMsg?.text || null, lastAt: lastMsg?.createdAt || null, unread };
    }));

    enriched.sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
    res.json({ contacts: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/chat/rooms — rooms the user has messages in ─────────────────
router.get('/rooms', authenticate, async (req, res) => {
  try {
    const userId = String(req.user._id);
    const rooms = await Message.aggregate([
      { $match: { $or: [{ senderId: req.user._id }, { recipientId: req.user._id }] } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$roomId', lastMessage: { $first: '$$ROOT' } } },
    ]);
    res.json({ rooms });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/chat/:roomId — get messages ─────────────────────────────────
router.get('/:roomId', authenticate, async (req, res) => {
  try {
    const userId = req.user._id;
    const msgs = await Message.find({ roomId: req.params.roomId })
      .sort({ createdAt: 1 })
      .limit(100);

    // Mark incoming messages as read
    await Message.updateMany(
      { roomId: req.params.roomId, recipientId: userId, read: false },
      { read: true }
    );

    res.json({ messages: msgs.map(m => ({
      id: m._id,
      roomId: m.roomId,
      senderId: String(m.senderId),
      senderName: m.senderName,
      senderRole: m.senderRole,
      text: m.text,
      read: m.read,
      createdAt: m.createdAt,
    })) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/chat/:roomId — send message ────────────────────────────────
router.post('/:roomId', authenticate, async (req, res) => {
  try {
    const { text, recipientId } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Message text required' });
    if (!recipientId)  return res.status(400).json({ error: 'recipientId required' });

    // Validate roomId matches the two participants
    const expectedRoom = getRoomId(req.user._id, recipientId);
    if (req.params.roomId !== expectedRoom) {
      return res.status(400).json({ error: 'Invalid roomId' });
    }

    // Cast recipientId to ObjectId so DB queries on recipientId work correctly
    let recipientObjId;
    try { recipientObjId = new mongoose.Types.ObjectId(recipientId); }
    catch { return res.status(400).json({ error: 'Invalid recipientId' }); }

    const msg = await Message.create({
      roomId:      req.params.roomId,
      senderId:    req.user._id,
      senderName:  req.user.name,
      senderRole:  req.user.role,
      recipientId: recipientObjId,
      text:        text.trim(),
    });

    const payload = {
      id:         String(msg._id),
      roomId:     msg.roomId,
      senderId:   String(msg.senderId),
      senderName: msg.senderName,
      senderRole: msg.senderRole,
      text:       msg.text,
      read:       msg.read,
      createdAt:  msg.createdAt,
    };

    // Emit to room (both participants if both joined)
    if (req.io) {
      req.io.to(req.params.roomId).emit('chat:message', payload);
      // Notify recipient's personal room
      req.io.to(String(recipientId)).emit('chat:notification', {
        roomId:  req.params.roomId,
        from:    req.user.name,
        fromRole: req.user.role,
        text:    text.trim(),
      });
    }

    res.status(201).json({ message: payload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
module.exports.getRoomId = getRoomId;
