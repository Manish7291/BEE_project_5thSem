const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const User = require('../models/User');
const { listSupportAgents } = require('../supportRegistry');
const ChatMessage = require('../models/ChatMessage');
const mongoose = require('mongoose');

// GET /api/support/start - assign an online support agent (or fallback to any support user)
router.get('/start', auth, async (req, res, next) => {
  try {
    const fixedEmail = (process.env.SUPPORT_AGENT_EMAIL || '').toLowerCase().trim();
    let agentDoc = null;
    if (fixedEmail) {
      agentDoc = await User.findOne({ email: fixedEmail, role: 'support' }).select('_id name email role');
    }
    if (!agentDoc) {
      // fallback: first support user
      agentDoc = await User.findOne({ role: 'support' }).select('_id name email role');
    }
    if (!agentDoc) {
      return res.status(503).json({ error: 'No support agent configured' });
    }
    const online = listSupportAgents().some(a => String(a.id) === String(agentDoc._id));
    const agent = { id: agentDoc._id, name: agentDoc.name, email: agentDoc.email, online };
    return res.json({ agent });
  } catch (err) { next(err); }
});

// GET /api/support/agents - list online support agents (basic status)
router.get('/agents', auth, (req, res) => {
  const agents = listSupportAgents().map(a => ({ id: a.id, name: a.name, email: a.email }));
  res.json(agents);
});

module.exports = router;

// GET /api/support/conversations - list distinct user conversations for the fixed support agent
router.get('/conversations', auth, async (req, res, next) => {
  try {
    // Ensure requester is support agent
    const requester = await User.findById(req.user.id).select('role email');
    const fixedEmail = (process.env.SUPPORT_AGENT_EMAIL || '').toLowerCase().trim();
    if (!requester || requester.email.toLowerCase() !== fixedEmail || requester.role !== 'support') {
      return res.status(403).json({ error: 'Forbidden: not support agent' });
    }
    const supportId = new mongoose.Types.ObjectId(req.user.id);
    const pipeline = [
      { $match: { $or: [ { fromUserId: supportId }, { toUserId: supportId } ] } },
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
          otherUserId: { $cond: [ { $eq: ['$fromUserId', supportId] }, '$toUserId', '$fromUserId' ] }
        }
      },
      { $group: {
          _id: '$otherUserId',
          lastMessageAt: { $first: '$createdAt' },
          lastContent: { $first: '$content' },
          sample: { $first: '$$ROOT' }
        }
      },
      { $limit: 50 }
    ];
    const agg = await ChatMessage.aggregate(pipeline);
    const userIds = agg.map(a => a._id).filter(Boolean);
    const users = userIds.length ? await User.find({ _id: { $in: userIds } }).select('_id name email') : [];
    const map = new Map(users.map(u => [String(u._id), u]));
    const conversations = agg.map(a => {
      const key = String(a._id);
      const u = map.get(key);
      const sample = a.sample || {};
      return {
        userId: key,
        name: (u && u.name) || sample.fromName || sample.toName || 'User',
        email: (u && u.email) || sample.fromEmail || sample.toEmail || null,
        lastContent: a.lastContent,
        lastMessageAt: a.lastMessageAt
      };
    }).sort((a,b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
    res.json(conversations);
  } catch (err) { next(err); }
});
