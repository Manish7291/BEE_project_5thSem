const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const ChatMessage = require('../models/ChatMessage');
const User = require('../models/User');
const mongoose = require('mongoose');

// GET /api/chat/by-email/:email - fetch conversation using recipient email
router.get('/by-email/:email', auth, async (req, res, next) => {
  try {
    const email = String(req.params.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ error: 'Email required' });

    const recipient = await User.findOne({ email }).select('_id name email');
    if (!recipient) return res.status(404).json({ error: 'Recipient not found' });

    const me = req.user.id;
    const otherId = String(recipient._id);

    const messages = await ChatMessage.find({
      $or: [
        { fromUserId: me, toUserId: otherId },
        { fromUserId: otherId, toUserId: me }
      ]
    }).sort({ createdAt: 1 });

    res.json(messages.map(m => ({
      id: m._id,
      fromUserId: m.fromUserId,
      fromName: m.fromName,
      fromEmail: m.fromEmail,
      toUserId: m.toUserId,
      toName: m.toName,
      toEmail: m.toEmail,
      content: m.content,
      createdAt: m.createdAt
    })));
  } catch (err) {
    next(err);
  }
});

// GET /api/chat/recent - recent chat partners with last message
router.get('/recent', auth, async (req, res, next) => {
  try {
    const me = String(req.user.id);
    const meObj = new mongoose.Types.ObjectId(me);

    const pipeline = [
      { $match: { $or: [ { fromUserId: meObj }, { toUserId: meObj } ] } },
      { $sort: { createdAt: -1 } },
      { $project: {
          createdAt: 1,
          content: 1,
          fromUserId: 1,
          toUserId: 1,
          fromName: 1,
          toName: 1,
          fromEmail: 1,
          toEmail: 1,
          otherUserId: { $cond: [ { $eq: ['$fromUserId', meObj] }, '$toUserId', '$fromUserId' ] }
        }
      },
      { $group: {
          _id: '$otherUserId',
          lastMessageAt: { $first: '$createdAt' },
          lastContent: { $first: '$content' },
          sample: { $first: '$$ROOT' }
        }
      },
      { $limit: 15 }
    ];

    const agg = await ChatMessage.aggregate(pipeline);
    const partnerIds = agg.map(a => a._id).filter(Boolean);
    const users = partnerIds.length ? await User.find({ _id: { $in: partnerIds } }).select('_id name email') : [];
    const userMap = new Map(users.map(u => [String(u._id), u]));

    const results = agg.map(a => {
      const key = String(a._id);
      const u = userMap.get(key);
      // Prefer canonical User values; fall back to denormalized message fields
      const sample = a.sample || {};
      return {
        userId: key,
        name: (u && u.name) || sample.fromName || sample.toName || 'User',
        email: (u && u.email) || sample.fromEmail || sample.toEmail || null,
        lastContent: a.lastContent,
        lastMessageAt: a.lastMessageAt
      };
    }).sort((a,b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));

    res.json(results);
  } catch (err) {
    next(err);
  }
});

// GET /api/chat/:userId - fetch conversation between current user and :userId
router.get('/:userId', auth, async (req, res, next) => {
  try {
    const otherId = req.params.userId;
    const me = req.user.id;
    const messages = await ChatMessage.find({
      $or: [
        { fromUserId: me, toUserId: otherId },
        { fromUserId: otherId, toUserId: me }
      ]
    })
    .sort({ createdAt: 1 });

    res.json(messages.map(m => ({
      id: m._id,
      fromUserId: m.fromUserId,
      fromName: m.fromName,
      toUserId: m.toUserId,
      toName: m.toName,
      content: m.content,
      createdAt: m.createdAt
    })));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
