const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  category: {
    type: String,
    required: true,
    enum: ['electronics', 'fashion', 'home', 'beauty', 'sports', 'books', 'other']
  },
  images: [{
    type: String,
    required: true
  }],
  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // For admin moderation
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'hold'],
    default: 'pending'
  },
  swipedByAdmin: {
    type: Boolean,
    default: false
  },
  swipeAction: {
    type: String,
    enum: ['right', 'left', 'up', null],
    default: null
  },
  swipeTimestamp: {
    type: Date,
    default: null
  },
  // Product details
  brand: {
    type: String,
    default: ''
  },
  color: {
    type: String,
    default: ''
  },
  size: {
    type: String,
    default: ''
  },
  weight: {
    type: Number,
    default: 0
  },
  dimensions: {
    length: Number,
    width: Number,
    height: Number
  },
  // Ratings and reviews
  averageRating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },
  reviewCount: {
    type: Number,
    default: 0
  },
  // For swipe discovery
  swipeCount: {
    right: { type: Number, default: 0 },
    left: { type: Number, default: 0 },
    up: { type: Number, default: 0 }
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for search
ProductSchema.index({ name: 'text', description: 'text', category: 'text' });

// Virtual for discounted price (example)
ProductSchema.virtual('discountedPrice').get(function() {
  // Example: 10% discount if featured
  return this.isFeatured ? this.price * 0.9 : this.price;
});

module.exports = mongoose.model('Product', ProductSchema);