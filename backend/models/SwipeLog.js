const mongoose = require('mongoose');

const SwipeLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetType: {
    type: String,
    enum: ['user', 'product', 'order'],
    required: true
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  action: {
    type: String,
    enum: ['right', 'left', 'up'],
    required: true
  },
  // Context
  context: {
    type: String,
    enum: ['admin_moderation', 'customer_discovery', 'agent_management'],
    required: true
  },
  // Metadata
  ipAddress: {
    type: String,
    default: ''
  },
  userAgent: {
    type: String,
    default: ''
  },
  location: {
    type: String,
    default: ''
  },
  // Result of swipe (if applicable)
  result: {
    type: String,
    enum: ['approved', 'rejected', 'hold', 'added_to_cart', 'skipped', 'added_to_wishlist', null],
    default: null
  },
  processed: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for faster queries
SwipeLogSchema.index({ user: 1, targetType: 1, targetId: 1 });
SwipeLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('SwipeLog', SwipeLogSchema);