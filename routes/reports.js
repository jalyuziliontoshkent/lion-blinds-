const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Order = require('../models/Order');
const User = require('../models/User');

const JWT_SECRET = 'super-secret-key-change-in-production';

const isAdmin = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.role === 'ADMIN') {
            req.user = decoded;
            next();
        } else {
            return res.status(403).json({ error: 'Admin access required' });
        }
    } catch (e) {
        return res.status(401).json({ error: 'Invalid token' });
    }
};

// GET Dashboard Stats
router.get('/stats', isAdmin, async (req, res) => {
    try {
        const orders = await Order.find().lean();
        const users = await User.find({ role: 'DEALER' }).lean();

        const totalOrders = orders.length;
        let totalSales = 0, dailySales = 0, monthlySales = 0, yearlySales = 0;

        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();
        const currentDate = now.getDate();

        orders.forEach(o => {
            if (o.status !== 'PENDING' && o.status !== 'REJECTED') {
                totalSales += o.totalPrice;
                const oDate = new Date(o.createdAt);
                if (oDate.getFullYear() === currentYear) {
                    yearlySales += o.totalPrice;
                    if (oDate.getMonth() === currentMonth) {
                        monthlySales += o.totalPrice;
                        if (oDate.getDate() === currentDate) {
                            dailySales += o.totalPrice;
                        }
                    }
                }
            }
        });

        const totalDebts = users.reduce((sum, u) => sum + (u.debtBalance || 0), 0);

        const dealerSales = users.map(dealer => {
            const dealerOrdersCount = orders.filter(o => o.dealerId === dealer._id.toString()).length;
            return {
                name: dealer.name,
                debt: dealer.debtBalance || 0,
                ordersCount: dealerOrdersCount
            };
        });

        const completedOrders = orders.filter(o => o.status === 'COMPLETED').length;

        res.json({
            totalOrders,
            totalSales,
            dailySales,
            monthlySales,
            yearlySales,
            totalDebts,
            completedOrders,
            dealerSales
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Export
router.get('/export', isAdmin, async (req, res) => {
    try {
        const orders = await Order.find().lean();
        const users = await User.find({ role: 'DEALER' }).lean();

        const exportData = orders.map(o => {
            const dealer = users.find(u => u._id.toString() === o.dealerId);
            return {
                Date: o.createdAt ? new Date(o.createdAt).toISOString().split('T')[0] : '',
                Dealer: dealer ? dealer.name : 'Unknown',
                Product: o.productType,
                Material: o.materialName,
                Width: o.width,
                Height: o.height,
                Quantity: o.quantity,
                AdjustedArea: o.adjustedArea,
                TotalPrice: o.totalPrice,
                Status: o.status
            };
        });

        res.json(exportData);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
