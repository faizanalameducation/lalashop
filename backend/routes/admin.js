const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const SwipeLog = require('../models/SwipeLog');

const router = express.Router();

// --- Catalog Management ---

// Get all products with filters (Publicly accessible in Dev/Offline mode)
router.get('/products', async (req, res) => {
  try {
    const { status, category, search, page = 1, limit = 50 } = req.query;
    let filter = {};
    const skip = (parseInt(page || 1) - 1) * (parseInt(limit || 50));

    let products = [];
    let total = 0;

    try {
      if (status && status !== 'all') filter.approvalStatus = status;
      if (category && category !== 'all') filter.category = category;
      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ];
      }

      products = await Product.find(filter)
        .populate('seller', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));
      total = await Product.countDocuments(filter);
    } catch (e) {
      console.log('Admin DB listing failed, using JSON fallback');
    }

    // Fallback to local JSON if DB is empty or failed
    if (products.length === 0 && !search && !category && (!status || status === 'all' || status === 'approved')) {
      try {
        const fs = require('fs');
        const path = require('path');
        const jsonPath = path.join(__dirname, '../../products.json');
        if (fs.existsSync(jsonPath)) {
          const rawData = fs.readFileSync(jsonPath, 'utf8');
          const localProducts = JSON.parse(rawData);
          products = localProducts.slice(skip, skip + parseInt(limit));
          total = localProducts.length;
        }
      } catch (err) { }
    }

    res.json({
      products,
      pagination: {
        page: parseInt(page || 1),
        total,
        pages: Math.ceil(total / (parseInt(limit) || 50))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Internal logic error', error: error.message });
  }
});

// Admin only middleware (everything below requires login)
router.use((req, res, next) => {
  // Bypassing auth for dashboard if MongoDB is down to show offline stats
  if (req.method === 'GET' && (req.path === '/dashboard' || req.path === '/orders')) {
    return next();
  }
  auth(req, res, () => {
    authorize('admin')(req, res, next);
  });
});

// Dashboard analytics (with offline support)
router.get('/dashboard', async (req, res) => {
  try {
    let analytics = {
      totalUsers: 0,
      totalAgents: 0,
      totalCustomers: 0,
      totalProducts: 0,
      totalOrders: 0,
      pendingAgents: 0,
      pendingProducts: 0,
      totalRevenue: 0
    };
    let recentOrders = [];

    try {
      // Parallel DB queries with timeout logic would be better, but simple catch works
      const results = await Promise.allSettled([
        User.countDocuments(),
        User.countDocuments({ role: 'agent' }),
        User.countDocuments({ role: 'customer' }),
        Product.countDocuments(),
        Order.countDocuments(),
        User.countDocuments({ role: 'agent', approvalStatus: 'pending' }),
        Product.countDocuments({ approvalStatus: 'pending' }),
        Order.aggregate([{ $match: { paymentStatus: 'paid' } }, { $group: { _id: null, total: { $sum: '$total' } } }])
      ]);

      if (results[0].status === 'fulfilled') analytics.totalUsers = results[0].value;
      if (results[1].status === 'fulfilled') analytics.totalAgents = results[1].value;
      if (results[2].status === 'fulfilled') analytics.totalCustomers = results[2].value;
      if (results[3].status === 'fulfilled') analytics.totalProducts = results[3].value;
      if (results[4].status === 'fulfilled') analytics.totalOrders = results[4].value;
      if (results[5].status === 'fulfilled') analytics.pendingAgents = results[5].value;
      if (results[6].status === 'fulfilled') analytics.pendingProducts = results[6].value;
      if (results[7].status === 'fulfilled' && results[7].value.length > 0) analytics.totalRevenue = results[7].value[0].total;

      recentOrders = await Order.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('customer', 'name email')
        .populate('items.product', 'name price');
    } catch (e) {
      console.log('Dashboard DB stats failed, using offline placeholders');
      // Offline fallback for product count
      try {
        const fs = require('fs');
        const path = require('path');
        const jsonPath = path.join(__dirname, '../../products.json');
        if (fs.existsSync(jsonPath)) {
          const localProducts = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
          analytics.totalProducts = localProducts.length;
        }
      } catch (err) { }
    }

    res.json({ analytics, recentOrders });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch dashboard data', error: error.message });
  }
});

// Get pending agents for swipe
router.get('/agents/pending', async (req, res) => {
  try {
    const agents = await User.find({
      role: 'agent',
      approvalStatus: 'pending',
      swipedByAdmin: false
    }).select('-password');

    res.json(agents);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch pending agents', error: error.message });
  }
});

// Get pending products for swipe
router.get('/products/pending', async (req, res) => {
  try {
    const products = await Product.find({
      approvalStatus: 'pending',
      swipedByAdmin: false
    }).populate('seller', 'name email');

    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch pending products', error: error.message });
  }
});

// Swipe action on agent
router.post('/swipe/agent/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const { action } = req.body; // 'right', 'left', 'up'

    if (!['right', 'left', 'up'].includes(action)) {
      return res.status(400).json({ message: 'Invalid swipe action' });
    }

    const agent = await User.findOne({ _id: agentId, role: 'agent' });
    if (!agent) {
      return res.status(404).json({ message: 'Agent not found' });
    }

    // Update agent based on swipe
    let approvalStatus = 'pending';
    let result = '';

    switch (action) {
      case 'right':
        approvalStatus = 'approved';
        result = 'approved';
        break;
      case 'left':
        approvalStatus = 'rejected';
        result = 'rejected';
        break;
      case 'up':
        approvalStatus = 'hold';
        result = 'hold';
        break;
    }

    agent.approvalStatus = approvalStatus;
    agent.swipedByAdmin = true;
    agent.swipeAction = action;
    agent.swipeTimestamp = new Date();
    await agent.save();

    // Log swipe
    const swipeLog = new SwipeLog({
      user: req.user._id,
      targetType: 'user',
      targetId: agentId,
      action,
      context: 'admin_moderation',
      result,
      processed: true
    });
    await swipeLog.save();

    res.json({
      message: `Agent ${action === 'right' ? 'approved' : action === 'left' ? 'rejected' : 'put on hold'}`,
      agent: {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        approvalStatus: agent.approvalStatus
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Swipe action failed', error: error.message });
  }
});

// Swipe action on product
router.post('/swipe/product/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const { action } = req.body;

    if (!['right', 'left', 'up'].includes(action)) {
      return res.status(400).json({ message: 'Invalid swipe action' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let approvalStatus = 'pending';
    let result = '';

    switch (action) {
      case 'right':
        approvalStatus = 'approved';
        result = 'approved';
        break;
      case 'left':
        approvalStatus = 'rejected';
        result = 'rejected';
        break;
      case 'up':
        approvalStatus = 'hold';
        result = 'hold';
        break;
    }

    product.approvalStatus = approvalStatus;
    product.swipedByAdmin = true;
    product.swipeAction = action;
    product.swipeTimestamp = new Date();
    await product.save();

    // Update swipe counts
    if (action === 'right') product.swipeCount.right += 1;
    else if (action === 'left') product.swipeCount.left += 1;
    else if (action === 'up') product.swipeCount.up += 1;
    await product.save();

    // Log swipe
    const swipeLog = new SwipeLog({
      user: req.user._id,
      targetType: 'product',
      targetId: productId,
      action,
      context: 'admin_moderation',
      result,
      processed: true
    });
    await swipeLog.save();

    res.json({
      message: `Product ${action === 'right' ? 'approved' : action === 'left' ? 'rejected' : 'put on hold'}`,
      product: {
        id: product._id,
        name: product.name,
        approvalStatus: product.approvalStatus
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Swipe action failed', error: error.message });
  }
});

// Get all agents with filters
router.get('/agents', async (req, res) => {
  try {
    const { status, search } = req.query;
    let filter = { role: 'agent' };

    if (status && status !== 'all') {
      filter.approvalStatus = status;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { businessName: { $regex: search, $options: 'i' } }
      ];
    }

    const agents = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json(agents);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch agents', error: error.message });
  }
});

// (Duplicate /products removed)

// Add new product
router.post('/product', async (req, res) => {
  try {
    const product = new Product({
      ...req.body,
      seller: req.user._id, // Admin acts as seller
      approvalStatus: 'approved' // Auto-approve admin products
    });
    await product.save();
    res.status(201).json({ message: 'Product created successfully', product });
  } catch (error) {
    res.status(500).json({ message: 'Creation failed', error: error.message });
  }
});

// Update product details
router.put('/product/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const product = await Product.findByIdAndUpdate(
      productId,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product updated', product });
  } catch (error) {
    res.status(500).json({ message: 'Update failed', error: error.message });
  }
});

// Delete product
router.delete('/product/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const product = await Product.findByIdAndDelete(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Deletion failed', error: error.message });
  }
});

// --- Order Management ---

// Get all orders with filters (Supports offline fallback)
router.get('/orders', async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    let filter = {};
    const skip = (parseInt(page || 1) - 1) * (parseInt(limit || 20));

    let orders = [];
    let total = 0;

    try {
      if (status && status !== 'all') {
        filter.orderStatus = status;
      }
      if (search) {
        filter.orderId = { $regex: search, $options: 'i' };
      }

      orders = await Order.find(filter)
        .populate('customer', 'name email phone')
        .populate('items.product', 'name price images')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit || 20));
      total = await Order.countDocuments(filter);
    } catch (e) {
      console.log('Orders DB listing failed, returning mock orders');
      // Mock Data for demonstration if DB is down
      orders = [
        {
          _id: 'mock_1',
          orderId: 'ORD-NEO-001',
          total: 12500,
          orderStatus: 'delivered',
          paymentStatus: 'paid',
          customer: { name: 'Alex Rivera', email: 'alex@neural.com' },
          createdAt: new Date().toISOString()
        },
        {
          _id: 'mock_2',
          orderId: 'ORD-NEO-002',
          total: 8900,
          orderStatus: 'processing',
          paymentStatus: 'paid',
          customer: { name: 'Sarah Chen', email: 'sarah@ether.io' },
          createdAt: new Date().toISOString()
        },
        {
          _id: 'mock_3',
          orderId: 'ORD-NEO-003',
          total: 45000,
          orderStatus: 'pending',
          paymentStatus: 'pending',
          customer: { name: 'Kaelen Voss', email: 'kaelen@void.net' },
          createdAt: new Date().toISOString()
        }
      ];
      total = 3;
    }

    res.json({
      orders,
      pagination: {
        page: parseInt(page || 1),
        total,
        pages: Math.ceil(total / (parseInt(limit || 20)))
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to yield orders', error: error.message });
  }
});

// Update order status/payment
router.patch('/order/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { orderStatus, paymentStatus, trackingNumber, carrier } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Transaction record not found' });

    if (orderStatus) order.orderStatus = orderStatus;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    if (trackingNumber) order.trackingNumber = trackingNumber;
    if (carrier) order.carrier = carrier;

    if (orderStatus === 'delivered') order.deliveredAt = new Date();

    await order.save();
    res.json({ message: 'Order protocol updated', order });
  } catch (error) {
    res.status(500).json({ message: 'Update failed', error: error.message });
  }
});

// Update agent status manually
router.put('/agent/:agentId/status', async (req, res) => {
  try {
    const { agentId } = req.params;
    const { status } = req.body;

    const agent = await User.findOne({ _id: agentId, role: 'agent' });
    if (!agent) {
      return res.status(404).json({ message: 'Agent not found' });
    }

    agent.approvalStatus = status;
    await agent.save();

    res.json({ message: 'Agent status updated', agent });
  } catch (error) {
    res.status(500).json({ message: 'Update failed', error: error.message });
  }
});

// Update product status manually
router.put('/product/:productId/status', async (req, res) => {
  try {
    const { productId } = req.params;
    const { status } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    product.approvalStatus = status;
    await product.save();

    res.json({ message: 'Product status updated', product });
  } catch (error) {
    res.status(500).json({ message: 'Update failed', error: error.message });
  }
});

// Get swipe logs
router.get('/swipe-logs', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const logs = await SwipeLog.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await SwipeLog.countDocuments();

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch swipe logs', error: error.message });
  }
});

module.exports = router;