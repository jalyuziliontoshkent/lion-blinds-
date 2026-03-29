const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Category = require('../models/Category');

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
        if (req.user && req.user.role === 'ADMIN') next();
        else return res.status(403).json({ error: 'Admin access required' });
    });
};

// Get all categories (any authenticated user)
router.get('/', isAuth, async (req, res) => {
    try {
        const categories = await Category.find().sort({ name: 1 }).lean();
        res.json(categories.map(c => ({ id: c._id.toString(), name: c.name, image: c.image })));
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Add category (Admin only)
router.post('/', isAdmin, async (req, res) => {
    try {
        const { name, image } = req.body;
        if (!name) return res.status(400).json({ error: 'Category name required' });
        const existing = await Category.findOne({ name });
        if (existing) return res.status(400).json({ error: 'Bu kategoriya allaqachon mavjud' });
        const cat = await Category.create({ name, image });
        res.status(201).json({ id: cat._id.toString(), name: cat.name, image: cat.image });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Delete category (Admin only)
router.delete('/:id', isAdmin, async (req, res) => {
    try {
        await Category.findByIdAndDelete(req.params.id);
        res.json({ message: 'Category deleted' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
