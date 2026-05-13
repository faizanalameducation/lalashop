const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// Configure Cloudinary (use environment variables in production)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'demo',
  api_key: process.env.CLOUDINARY_API_KEY || 'demo',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'demo'
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'lalashop/products',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 800, height: 800, crop: 'limit' }]
  }
});

const upload = multer({ storage });

const router = express.Router();

// Agent only middleware
router.use(auth, authorize('agent'));

// Check agent approval status
router.get('/status', async (req, res) => {
  try {
    const agent = await User.findById(req.user._id).select('approvalStatus businessName');
    res.json({
      approvalStatus: agent.approvalStatus,
      businessName: agent.businessName,
      isApproved: agent.approvalStatus === 'approved'
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch status', error: error.message });
  }
});

// Agent dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments({ seller: req.user._id });
    const totalOrders = await Order.countDocuments({ assignedAgent: req.user._id });
    const pendingOrders = await Order.countDocuments({
      assignedAgent: req.user._id,
      orderStatus: { $in: ['pending', 'processing'] }
    });
    
    const recentOrders = await Order.find({ assignedAgent: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('customer', 'name email')
      .populate('items.product', 'name price');
    
    const revenueResult = await Order.aggregate([
      { $match: { assignedAgent: req.user._id, paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    const totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;
    
    res.json({
      analytics: {
        totalProducts,
        totalOrders,
        pendingOrders,
        totalRevenue
      },
      recentOrders
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch dashboard data', error: error.message });
  }
});

// Product management

// Create product with image upload
router.post('/products', upload.array('images', 5), async (req, res) => {
  try {
    const { name, description, price, category, stock, brand, color, size } = req.body;
    
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'At least one image is required' });
    }
    
    const imageUrls = req.files.map(file => file.path);
    
    const product = new Product({
      name,
      description,
      price: parseFloat(price),
      category,
      stock: parseInt(stock),
      images: imageUrls,
      seller: req.user._id,
      brand,
      color,
      size,
      approvalStatus: 'pending' // Requires admin approval
    });
    
    await product.save();
    
    res.status(201).json({
      message: 'Product created successfully, awaiting admin approval',
      product
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create product', error: error.message });
  }
});

// Get agent's products
router.get('/products', async (req, res) => {
  try {
    const { status, search } = req.query;
    let filter = { seller: req.user._id };
    
    if (status && status !== 'all') {
      filter.approvalStatus = status;
    }
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch products', error: error.message });
  }
});

// Update product
router.put('/products/:productId', upload.array('images', 5), async (req, res) => {
  try {
    const { productId } = req.params;
    const updates = req.body;
    
    const product = await Product.findOne({ _id: productId, seller: req.user._id });
    if (!product) {
      return res.status(404).json({ message: 'Product not found or unauthorized' });
    }
    
    // If new images uploaded, replace images
    if (req.files && req.files.length > 0) {
      const imageUrls = req.files.map(file => file.path);
      updates.images = imageUrls;
    }
    
    // Reset approval status if significant changes
    if (updates.name || updates.description || updates.price || updates.category) {
      updates.approvalStatus = 'pending';
    }
    
    Object.keys(updates).forEach(key => {
      if (key !== 'images' || req.files) {
        product[key] = updates[key];
      }
    });
    
    await product.save();
    
    res.json({
      message: 'Product updated successfully, may require re-approval',
      product
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update product', error: error.message });
  }
});

// Delete product
router.delete('/products/:productId', async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.productId,
      seller: req.user._id
    });
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found or unauthorized' });
    }
    
    // TODO: Delete images from Cloudinary
    
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete product', error: error.message });
  }
});

// Order management

// Get assigned orders
router.get('/orders', async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    let filter = { assignedAgent: req.user._id };
    
    if (status && status !== 'all') {
      filter.orderStatus = status;
    }
    
    const skip = (page - 1) * limit;
    
    const orders = await Order.find(filter)
      .populate('customer', 'name email phone')
      .populate('items.product', 'name price images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Order.countDocuments(filter);
    
    res.json({
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch orders', error: error.message });
  }
});

// Update order status
router.put('/orders/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, trackingNumber, carrier, notes } = req.body;
    
    const order = await Order.findOne({ _id: orderId, assignedAgent: req.user._id });
    if (!order) {
      return res.status(404).json({ message: 'Order not found or unauthorized' });
    }
    
    if (status) order.orderStatus = status;
    if (trackingNumber) order.trackingNumber = trackingNumber;
    if (carrier) order.carrier = carrier;
    if (notes) order.notes = notes;
    
    if (status === 'shipped' && !order.trackingNumber) {
      return res.status(400).json({ message: 'Tracking number required when shipping' });
    }
    
    if (status === 'delivered') {
      order.deliveredAt = new Date();
    }
    
    await order.save();
    
    res.json({
      message: 'Order updated successfully',
      order
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update order', error: error.message });
  }
});

// Get order details
router.get('/orders/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.orderId,
      assignedAgent: req.user._id
    })
    .populate('customer', 'name email phone address')
    .populate('items.product', 'name price images category');
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found or unauthorized' });
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch order', error: error.message });
  }
});

// Inventory management
router.get('/inventory', async (req, res) => {
  try {
    const products = await Product.find({
      seller: req.user._id,
      approvalStatus: 'approved'
    }).select('name stock price category images');
    
    const lowStock = products.filter(p => p.stock < 10);
    const outOfStock = products.filter(p => p.stock === 0);
    
    res.json({
      totalProducts: products.length,
      totalStockValue: products.reduce((sum, p) => sum + (p.stock * p.price), 0),
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      lowStock,
      outOfStock
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch inventory', error: error.message });
  }
});

// Update stock
router.put('/products/:productId/stock', async (req, res) => {
  try {
    const { productId } = req.params;
    const { stock } = req.body;
    
    const product = await Product.findOne({ _id: productId, seller: req.user._id });
    if (!product) {
      return res.status(404).json({ message: 'Product not found or unauthorized' });
    }
    
    product.stock = parseInt(stock);
    await product.save();
    
    res.json({
      message: 'Stock updated successfully',
      product: { id: product._id, name: product.name, stock: product.stock }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update stock', error: error.message });
  }
});

module.exports = router;