const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

/**
 * In-memory chat store for hackathon demo.
 * Key: roomId (sorted userId1_userId2 or deliveryId)
 * Value: array of messages
 */
const chatStore = {};

function getRoomId(userA, userB) {
  return [String(userA), String(userB)].sort().join('_');
}

// GET /api/chat/rooms — list rooms the user participates in
router.get('/rooms', authenticate, async (req, res) => {
  try {
    const userId = String(req.user._id);
    const rooms = Object.entries(chatStore)
      .filter(([roomId]) => roomId.includes(userId))
      .map(([roomId, messages]) => {
        const last = messages[messages.length - 1] || null;
        const unread = messages.filter(m => !m.read && m.senderId !== userId).length;
        return { roomId, last, unread, messageCount: messages.length };
      });
    res.json({ rooms });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/chat/:roomId — get messages in a room
router.get('/:roomId', authenticate, async (req, res) => {
  try {
    const msgs = chatStore[req.params.roomId] || [];
    // Mark as read
    const userId = String(req.user._id);
    msgs.forEach(m => { if (m.senderId !== userId) m.read = true; });
    res.json({ messages: msgs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/:roomId — send a message (also emits via Socket.IO)
router.post('/:roomId', authenticate, async (req, res) => {
  try {
    const { text, recipientId } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Message text required' });

    const msg = {
      id: Date.now().toString(),
      roomId: req.params.roomId,
      senderId: String(req.user._id),
      senderName: req.user.name,
      senderRole: req.user.role,
      text: text.trim(),
      read: false,
      createdAt: new Date().toISOString(),
    };

    if (!chatStore[req.params.roomId]) chatStore[req.params.roomId] = [];
    chatStore[req.params.roomId].push(msg);

    // Real-time emit to both participants via Socket.IO
    if (req.io) {
      req.io.to(req.params.roomId).emit('chat:message', msg);
      if (recipientId) {
        req.io.to(String(recipientId)).emit('chat:notification', {
          roomId: req.params.roomId,
          from: req.user.name,
          text: text.trim(),
        });
      }
    }

    res.status(201).json({ message: msg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
module.exports.getRoomId = getRoomId;
