const express = require('express');
const router = express.Router();
const { readDB } = require('../utils/db');
const jwt = require('jsonwebtoken');

const isAdmin = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, 'super-secret-key-change-in-production');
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
router.get('/stats', isAdmin, (req, res) => {
    const orders = readDB('orders.json');
    const users = readDB('users.json');

    const totalOrders = orders.length;
    let totalSales = 0;
    let dailySales = 0;
    let monthlySales = 0;
    let yearlySales = 0;
    
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const currentDate = now.getDate();
    
    // Total sales value of all CONFIRMED & COMPLETED orders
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

    const totalDebts = users.filter(u => u.role === 'DEALER')
                            .reduce((sum, u) => sum + (u.debtBalance || 0), 0);

    // Grouping orders per dealer
    const dealerSales = users.filter(u => u.role === 'DEALER').map(dealer => {
        const dealerOrdersCount = orders.filter(o => o.dealerId === dealer.id).length;
        return {
            name: dealer.name,
            debt: dealer.debtBalance,
            ordersCount: dealerOrdersCount
        };
    });

    res.json({
        totalOrders,
        totalSales,
        dailySales,
        monthlySales,
        yearlySales,
        totalDebts,
        dealerSales
    });
});

// Export Orders to Excel (Mock integration - actually can use excel4node but we will return CSV for simplicity if module lacks)
// Since we set up `excel4node` in package, we assume it'll be installed. I'll provide a CSV backup if required.
// For now, let's provide JSON data directly that the frontend can parse and export as CSV/Excel effortlessly without backend crash if Node missing deps
router.get('/export', isAdmin, (req, res) => {
    const orders = readDB('orders.json');
    const users = readDB('users.json');

    const exportData = orders.map(o => {
        const dealer = users.find(u => u.id === o.dealerId);
        return {
            Date: o.createdAt.split('T')[0],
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
});

module.exports = router;
