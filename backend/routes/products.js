const express = require('express');
const Product = require('../models/Product');
const { auth } = require('../middleware/auth');
const SwipeLog = require('../models/SwipeLog');
const mongoose = require('mongoose');

const router = express.Router();

// Get all approved products with filters (with Offline Fallback)
router.get('/', async (req, res) => {
  try {
    const { category, minPrice, maxPrice, search, sort = 'newest', page = 1, limit = 20 } = req.query;
    let filter = { approvalStatus: 'approved', isActive: true };
    const skip = (parseInt(page || 1) - 1) * (parseInt(limit || 20));

    let products = [];
    let total = 0;

    // Verify DB availability to avoid Mongoose buffering hangs
    const isConnected = mongoose.connection.readyState === 1;

    if (isConnected) {
      try {
        if (category && category !== 'all') filter.category = category;

        if (minPrice || maxPrice) {
          filter.price = {};
          if (minPrice) filter.price.$gte = parseFloat(minPrice);
          if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
        }

        if (search) {
          filter.$or = [
            { name: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } }
          ];
        }

        let sortOption = {};
        switch (sort) {
          case 'newest': sortOption = { createdAt: -1 }; break;
          case 'price_low': sortOption = { price: 1 }; break;
          case 'price_high': sortOption = { price: -1 }; break;
          case 'popular': sortOption = { 'swipeCount.right': -1 }; break;
          default: sortOption = { createdAt: -1 };
        }

        products = await Product.find(filter)
          .populate('seller', 'name businessName')
          .sort(sortOption)
          .skip(skip)
          .limit(parseInt(limit));
        total = await Product.countDocuments(filter);
      } catch (dbErr) {
        console.warn('Discovery Engine: Live DB query failed, falling back to JSON.');
      }
    }

    // Fallback to local JSON if DB is empty or disconnected
    if (products.length === 0 && !search && (!category || category === 'all')) {
      try {
        const fs = require('fs');
        const path = require('path');
        const jsonPath = path.join(__dirname, '../../products.json');
        if (fs.existsSync(jsonPath)) {
          console.log('Discovery Engine: Serving local JSON artifacts');
          const rawData = fs.readFileSync(jsonPath, 'utf8');
          const localProducts = JSON.parse(rawData);
          products = localProducts.slice(skip, skip + parseInt(limit));
          total = localProducts.length;
        }
      } catch (err) {
        console.error('Core catalog fallback failure:', err.message);
      }
    }

    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / (parseInt(limit) || 20))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Catalog Protocol Error', error: error.message });
  }
});

// Get featured products
router.get('/featured', async (req, res) => {
  try {
    const products = await Product.find({
      approvalStatus: 'approved',
      isActive: true,
      isFeatured: true
    })
      .limit(8)
      .populate('seller', 'name');

    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch featured products', error: error.message });
  }
});

// Get product by ID
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('seller', 'name email businessName');

    if (!product || product.approvalStatus !== 'approved') {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch product', error: error.message });
  }
});

// Customer swipe actions (requires auth)
router.post('/:id/swipe', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    if (!['right', 'left', 'up'].includes(action)) {
      return res.status(400).json({ message: 'Invalid swipe action' });
    }

    const product = await Product.findById(id);
    if (!product || product.approvalStatus !== 'approved') {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (action === 'right') product.swipeCount.right += 1;
    else if (action === 'left') product.swipeCount.left += 1;
    else if (action === 'up') product.swipeCount.up += 1;
    await product.save();

    const swipeLog = new SwipeLog({
      user: req.user._id,
      targetType: 'product',
      targetId: id,
      action,
      context: 'customer_discovery',
      result: action === 'right' ? 'added_to_cart' : action === 'up' ? 'added_to_wishlist' : 'skipped',
      processed: true
    });
    await swipeLog.save();

    res.json({ message: 'System updated', action, product });
  } catch (error) {
    res.status(500).json({ message: 'Update failed', error: error.message });
  }
});

// Get categories
router.get('/categories/all', async (req, res) => {
  try {
    const categories = [
      { id: 'electronics', name: 'Electronics' },
      { id: 'fashion', name: 'Fashion' },
      { id: 'home', name: 'Home & Living' },
      { id: 'beauty', name: 'Beauty & Health' },
      { id: 'sports', name: 'Sports & Outdoors' },
      { id: 'books', name: 'Books & Media' },
      { id: 'other', name: 'Other' }
    ];
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch categories', error: error.message });
  }
});

module.exports = router;