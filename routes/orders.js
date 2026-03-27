const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId } = require('../utils/db');
const jwt = require('jsonwebtoken');

// Middleware to verify general auth
const isAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, 'super-secret-key-change-in-production');
        req.user = decoded;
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

/* 
Size Calculation Logic
area = width * height
If area < 0.5 -> count as 0.5
If 0.5 < area < 1 -> count as 1
Otherwise -> normal
*/
const calculateOrderMetrics = (width, height, pricePerM2, quantity) => {
    let area = width * height;
    let adjustedArea = area;
    if (area < 0.5) adjustedArea = 0.5;
    else if (area > 0.5 && area < 1.0) adjustedArea = 1.0;

    const totalPrice = adjustedArea * pricePerM2 * quantity;
    return { area, adjustedArea, totalPrice };
};

// Get all orders (Admin sees all, Dealer sees own)
router.get('/', isAuth, (req, res) => {
    let orders = readDB('orders.json');
    if (req.user.role !== 'ADMIN') {
        orders = orders.filter(o => o.dealerId === req.user.id);
    }
    // Embed dealer names for admin visibility
    if (req.user.role === 'ADMIN') {
        const users = readDB('users.json');
        orders = orders.map(o => {
            const dealer = users.find(u => u.id === o.dealerId);
            return { ...o, dealerName: dealer ? dealer.name : 'Unknown' };
        });
    }
    res.json(orders);
});

// Create Order (Dealer)
router.post('/', isAuth, (req, res) => {
    if (req.user.role !== 'DEALER') return res.status(403).json({ error: 'Only dealers can create orders' });

    const { productType, materialName, width, height, quantity, pricePerM2 } = req.body;
    
    // validation
    if (!productType || !materialName || !width || !height || !quantity || !pricePerM2) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const { area, adjustedArea, totalPrice } = calculateOrderMetrics(
        Number(width), Number(height), Number(pricePerM2), Number(quantity)
    );

    const newOrder = {
        id: generateId(),
        dealerId: req.user.id,
        productType,
        materialName,
        width: Number(width),
        height: Number(height),
        quantity: Number(quantity),
        pricePerM2: Number(pricePerM2),
        area,
        adjustedArea,
        totalPrice,
        status: 'PENDING', // PENDING, CONFIRMED (Accepted), COMPLETED
        createdAt: new Date().toISOString()
    };

    let orders = readDB('orders.json');
    orders.push(newOrder);
    writeDB('orders.json', orders);

    res.status(201).json(newOrder);
});

// Edit Order (Dealer - only if PENDING)
router.put('/:id', isAuth, (req, res) => {
    const { id } = req.params;
    let orders = readDB('orders.json');
    const index = orders.findIndex(o => o.id === id);

    if (index === -1) return res.status(404).json({ error: 'Order not found' });
    
    const order = orders[index];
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

    orders[index] = {
        ...order,
        productType: productType || order.productType,
        materialName: materialName || order.materialName,
        width: w,
        height: h,
        quantity: q,
        pricePerM2: p,
        area,
        adjustedArea,
        totalPrice
    };

    writeDB('orders.json', orders);
    res.json(orders[index]);
});

// Update Order Status (Admin) -> Accepts order and updates debt
router.put('/:id/status', isAdmin, (req, res) => {
    const { id } = req.params;
    const { status, rejectReason } = req.body; // 'CONFIRMED' or 'COMPLETED' or 'REJECTED'

    let orders = readDB('orders.json');
    const index = orders.findIndex(o => o.id === id);

    if (index === -1) return res.status(404).json({ error: 'Order not found' });

    // Handle debt addition for dealers if newly confirmed
    if (status === 'CONFIRMED' && orders[index].status === 'PENDING') {
        let users = readDB('users.json');
        let userIndex = users.findIndex(u => u.id === orders[index].dealerId);
        if (userIndex !== -1) {
            users[userIndex].debtBalance += orders[index].totalPrice;
            writeDB('users.json', users);
        }
    }

    orders[index].status = status;
    if (status === 'REJECTED' && rejectReason) {
        orders[index].rejectReason = rejectReason;
    }
    
    writeDB('orders.json', orders);
    res.json(orders[index]);
});

// Add manual payment (Admin reduces dealer debt)
router.post('/payment', isAdmin, (req, res) => {
    const { dealerId, amount } = req.body;
    let users = readDB('users.json');
    let userIndex = users.findIndex(u => u.id === dealerId);
    if (userIndex === -1) return res.status(404).json({ error: 'Dealer not found' });
    
    users[userIndex].debtBalance = Math.max(0, users[userIndex].debtBalance - Number(amount));
    writeDB('users.json', users);
    res.json({ message: 'Payment recorded', newBalance: users[userIndex].debtBalance });
});

// Update Delivery Info (Admin)
router.put('/:id/delivery', isAdmin, (req, res) => {
    const { id } = req.params;
    const { deliveryCar, deliveryDriver, deliveryPhone, deliveryStatus } = req.body;

    let orders = readDB('orders.json');
    const index = orders.findIndex(o => o.id === id);

    if (index === -1) return res.status(404).json({ error: 'Order not found' });

    orders[index].deliveryCar = deliveryCar || '';
    orders[index].deliveryDriver = deliveryDriver || '';
    orders[index].deliveryPhone = deliveryPhone || '';
    orders[index].deliveryStatus = deliveryStatus || 'Kutilmoqda';

    writeDB('orders.json', orders);
    res.json(orders[index]);
});

module.exports = router;
