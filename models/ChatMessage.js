const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fromName: { type: String, required: true },
  fromEmail: { type: String },
  toUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  toName: { type: String },
  toEmail: { type: String },
  content: { type: String, required: true, trim: true, maxlength: 2000 }
}, { timestamps: true });

chatMessageSchema.index({ fromUserId: 1, toUserId: 1, createdAt: 1 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
