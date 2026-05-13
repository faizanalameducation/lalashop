const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['customer', 'agent', 'admin'],
    default: 'customer'
  },
  avatar: {
    type: String,
    default: ''
  },
  phone: {
    type: String,
    default: ''
  },
  address: {
    street: String,
    city: String,
    state: String,
    zip: String,
    country: String
  },
  // For agent specific fields
  businessName: {
    type: String,
    default: ''
  },
  businessDescription: {
    type: String,
    default: ''
  },
  businessLicense: {
    type: String,
    default: ''
  },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'hold'],
    default: 'pending'
  },
  // For admin swipe tracking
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
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Hash password before saving
UserSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
UserSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Virtual for full address
UserSchema.virtual('fullAddress').get(function() {
  const parts = [this.address?.street, this.address?.city, this.address?.state, this.address?.zip, this.address?.country];
  return parts.filter(p => p && p.trim() !== '').join(', ');
});

module.exports = mongoose.model('User', UserSchema);