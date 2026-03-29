const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Order = require('../models/Order');
const User = require('../models/User');

const JWT_SECRET = 'super-secret-key-change-in-production';

const isAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const token = authHeader.split(' ')[1];
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (e) {
        return res.status(401).json({ error: 'Invalid token' });
    }
};

const isAdmin = (req, res, next) => {
    isAuth(req, res, () => {
        if (req.user.role === 'ADMIN') next();
        else return res.status(403).json({ error: 'Admin access required' });
    });
};

const calculateOrderMetrics = (width, height, pricePerM2, quantity) => {
    let area = width * height;
    let adjustedArea = area;
    if (area < 0.5) adjustedArea = 0.5;
    else if (area > 0.5 && area < 1.0) adjustedArea = 1.0;
    const totalPrice = adjustedArea * pricePerM2 * quantity;
    return { area, adjustedArea, totalPrice };
};

// Get all orders
router.get('/', isAuth, async (req, res) => {
    try {
        let orders;
        if (req.user.role === 'ADMIN') {
            orders = await Order.find().sort({ createdAt: -1 }).lean();
            // Embed dealer names
            const users = await User.find({ role: 'DEALER' }).lean();
            orders = orders.map(o => {
                const dealer = users.find(u => u._id.toString() === o.dealerId);
                return { ...o, id: o._id.toString(), dealerName: dealer ? dealer.name : 'Unknown' };
            });
        } else {
            orders = await Order.find({ dealerId: req.user.id }).sort({ createdAt: -1 }).lean();
            orders = orders.map(o => ({ ...o, id: o._id.toString() }));
        }
        res.json(orders);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Create Order (Dealer)
router.post('/', isAuth, async (req, res) => {
    try {
        if (req.user.role !== 'DEALER') return res.status(403).json({ error: 'Only dealers can create orders' });

        const { productType, materialName, width, height, quantity, pricePerM2 } = req.body;
        if (!productType || !materialName || !width || !height || !quantity || !pricePerM2) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        const { area, adjustedArea, totalPrice } = calculateOrderMetrics(
            Number(width), Number(height), Number(pricePerM2), Number(quantity)
        );

        const newOrder = await Order.create({
            dealerId: req.user.id,
            productType, materialName,
            width: Number(width), height: Number(height),
            quantity: Number(quantity), pricePerM2: Number(pricePerM2),
            area, adjustedArea, totalPrice,
            status: 'PENDING'
        });

        res.status(201).json({ ...newOrder.toObject(), id: newOrder._id.toString() });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Edit Order (Dealer - only if PENDING)
router.put('/:id', isAuth, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        if (req.user.role !== 'ADMIN' && order.dealerId !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        if (order.status !== 'PENDING') {
            return res.status(400).json({ error: 'Can only edit pending orders' });
        }

        const { productType, materialName, width, height, quantity, pricePerM2 } = req.body;
        const w = width ? Number(width) : order.width;
        const h = height ? Number(height) : order.height;
        const q = quantity ? Number(quantity) : order.quantity;
        const p = pricePerM2 ? Number(pricePerM2) : order.pricePerM2;

        const { area, adjustedArea, totalPrice } = calculateOrderMetrics(w, h, p, q);

        order.productType = productType || order.productType;
        order.materialName = materialName || order.materialName;
        order.width = w; order.height = h; order.quantity = q; order.pricePerM2 = p;
        order.area = area; order.adjustedArea = adjustedArea; order.totalPrice = totalPrice;

        await order.save();
        res.json({ ...order.toObject(), id: order._id.toString() });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Update Order Status (Admin)
router.put('/:id/status', isAdmin, async (req, res) => {
    try {
        const { status, rejectReason } = req.body;
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ error: 'Order not found' });

        // Handle debt addition
        if (status === 'CONFIRMED' && order.status === 'PENDING') {
            await User.findByIdAndUpdate(order.dealerId, { $inc: { debtBalance: order.totalPrice } });
        }

        order.status = status;
        if (status === 'REJECTED' && rejectReason) order.rejectReason = rejectReason;
        await order.save();

        res.json({ ...order.toObject(), id: order._id.toString() });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Payment (Admin reduces dealer debt)
router.post('/payment', isAdmin, async (req, res) => {
    try {
        const { dealerId, amount } = req.body;
        const user = await User.findById(dealerId);
        if (!user) return res.status(404).json({ error: 'Dealer not found' });

        user.debtBalance = Math.max(0, user.debtBalance - Number(amount));
        await user.save();
        res.json({ message: 'Payment recorded', newBalance: user.debtBalance });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Update Delivery Info (Admin)
router.put('/:id/delivery', isAdmin, async (req, res) => {
    try {
        const { deliveryCar, deliveryDriver, deliveryPhone, deliveryStatus } = req.body;
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ error: 'Order not found' });

        order.deliveryCar = deliveryCar || '';
        order.deliveryDriver = deliveryDriver || '';
        order.deliveryPhone = deliveryPhone || '';
        order.deliveryStatus = deliveryStatus || 'Kutilmoqda';
        await order.save();

        res.json({ ...order.toObject(), id: order._id.toString() });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
