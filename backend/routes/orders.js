const express = require('express');
const { auth } = require('../middleware/auth');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

const router = express.Router();

// Customer orders (requires auth)
router.use(auth);

// Create order
router.post('/', async (req, res) => {
  try {
    const { items, shippingAddress, billingAddress, paymentMethod } = req.body;
    
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }
    
    // Calculate totals and validate products
    let subtotal = 0;
    const orderItems = [];
    
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product || product.approvalStatus !== 'approved') {
        return res.status(400).json({ message: `Product ${item.productId} not available` });
      }
      
      if (product.stock < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
      }
      
      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;
      
      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        price: product.price,
        total: itemTotal
      });
      
      // Reduce stock
      product.stock -= item.quantity;
      await product.save();
    }
    
    // Calculate tax and shipping (simplified)
    const tax = subtotal * 0.1; // 10% tax
    const shipping = subtotal > 100 ? 0 : 10; // Free shipping over $100
    const total = subtotal + tax + shipping;
    
    // Create order
    const order = new Order({
      customer: req.user._id,
      items: orderItems,
      subtotal,
      tax,
      shipping,
      total,
      shippingAddress,
      billingAddress: billingAddress || shippingAddress,
      paymentMethod,
      paymentStatus: 'pending',
      orderStatus: 'pending'
    });
    
    await order.save();
    
    // Assign to an agent (round-robin or based on category)
    const agents = await User.find({ role: 'agent', approvalStatus: 'approved' });
    if (agents.length > 0) {
      // Simple round-robin: assign to first agent for now
      order.assignedAgent = agents[0]._id;
      await order.save();
    }
    
    res.status(201).json({
      message: 'Order created successfully',
      order: {
        id: order._id,
        orderId: order.orderId,
        total: order.total,
        status: order.orderStatus
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create order', error: error.message });
  }
});

// Get customer's orders
router.get('/', async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    let filter = { customer: req.user._id };
    
    if (status && status !== 'all') {
      filter.orderStatus = status;
    }
    
    const skip = (page - 1) * limit;
    
    const orders = await Order.find(filter)
      .populate('items.product', 'name price images')
      .populate('assignedAgent', 'name email')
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

// Get order by ID
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      customer: req.user._id
    })
    .populate('items.product', 'name price images category')
    .populate('assignedAgent', 'name email phone')
    .populate('customer', 'name email phone');
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch order', error: error.message });
  }
});

// Cancel order
router.put('/:id/cancel', async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      customer: req.user._id
    });
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Only allow cancellation if not shipped/delivered
    if (['shipped', 'delivered'].includes(order.orderStatus)) {
      return res.status(400).json({ message: 'Cannot cancel order that is already shipped' });
    }
    
    order.orderStatus = 'cancelled';
    await order.save();
    
    // Restore stock
    for (const item of order.items) {
      const product = await Product.findById(item.product);
      if (product) {
        product.stock += item.quantity;
        await product.save();
      }
    }
    
    res.json({ message: 'Order cancelled successfully', order });
  } catch (error) {
    res.status(500).json({ message: 'Failed to cancel order', error: error.message });
  }
});

// Track order
router.get('/:id/tracking', async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      customer: req.user._id
    }).select('orderStatus trackingNumber carrier estimatedDelivery deliveredAt');
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Mock tracking events
    const trackingEvents = [
      {
        date: order.createdAt,
        status: 'Order Placed',
        description: 'Your order has been received'
      },
      {
        date: order.orderStatus === 'processing' ? new Date(order.createdAt.getTime() + 3600000) : null,
        status: 'Processing',
        description: 'Order is being prepared'
      },
      {
        date: order.orderStatus === 'shipped' ? new Date() : null,
        status: 'Shipped',
        description: `Order shipped via ${order.carrier || 'standard shipping'}`
      },
      {
        date: order.deliveredAt,
        status: 'Delivered',
        description: 'Order delivered successfully'
      }
    ].filter(event => event.date !== null);
    
    res.json({
      orderId: order.orderId,
      status: order.orderStatus,
      trackingNumber: order.trackingNumber,
      carrier: order.carrier,
      estimatedDelivery: order.estimatedDelivery,
      deliveredAt: order.deliveredAt,
      trackingEvents
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch tracking', error: error.message });
  }
});

module.exports = router;