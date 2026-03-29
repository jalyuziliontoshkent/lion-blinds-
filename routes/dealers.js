const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = 'super-secret-key-change-in-production';

const isAdmin = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(403).json({ error: 'Unauthorized' });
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
        return res.status(403).json({ error: 'Invalid token' });
    }
};

// Get all dealers
router.get('/', isAdmin, async (req, res) => {
    try {
        const dealers = await User.find({ role: 'DEALER' });
        const mapped = dealers.map(d => ({
            id: d._id.toString(),
            name: d.name,
            username: d.username,
            password: d.password,
            role: d.role,
            debtBalance: d.debtBalance || 0,
            createdAt: d.createdAt
        }));
        res.json(mapped);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Add a dealer
router.post('/', isAdmin, async (req, res) => {
    try {
        const { name, username, password, debtBalance } = req.body;
        if (!name || !username || !password) {
            return res.status(400).json({ error: 'Name, username, and password are required' });
        }

        const existing = await User.findOne({ username });
        if (existing) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const newDealer = await User.create({
            name,
            username,
            password,
            role: 'DEALER',
            debtBalance: Number(debtBalance) || 0
        });

        res.status(201).json({
            id: newDealer._id.toString(),
            name: newDealer.name,
            username: newDealer.username,
            password: newDealer.password,
            role: newDealer.role,
            debtBalance: newDealer.debtBalance,
            createdAt: newDealer.createdAt
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Update a dealer
router.put('/:id', isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, username, password, debtBalance } = req.body;

        const dealer = await User.findById(id);
        if (!dealer || dealer.role !== 'DEALER') {
            return res.status(404).json({ error: 'Dealer not found' });
        }

        if (name) dealer.name = name;
        if (username) dealer.username = username;
        if (password) dealer.password = password;
        if (debtBalance !== undefined) dealer.debtBalance = Number(debtBalance);

        await dealer.save();

        res.json({
            id: dealer._id.toString(),
            name: dealer.name,
            username: dealer.username,
            password: dealer.password,
            role: dealer.role,
            debtBalance: dealer.debtBalance,
            createdAt: dealer.createdAt
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Delete a dealer
router.delete('/:id', isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await User.findOneAndDelete({ _id: id, role: 'DEALER' });
        if (!result) {
            return res.status(404).json({ error: 'Dealer not found' });
        }
        res.json({ message: 'Dealer deleted successfully' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
