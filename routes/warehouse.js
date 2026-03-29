const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Warehouse = require('../models/Warehouse');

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

// GET all inventory
router.get('/', isAuth, async (req, res) => {
    try {
        const items = await Warehouse.find().lean();
        res.json(items.map(i => ({ ...i, id: i._id.toString() })));
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// POST add product
router.post('/', isAdmin, async (req, res) => {
    try {
        const { productName, productCode, category, width, height, price, quantity, status, productImage } = req.body;
        if (!productName || !productCode) return res.status(400).json({ error: 'Name and Code are required' });

        const newProduct = await Warehouse.create({
            productName, productCode,
            category: category || 'Parda',
            width: Number(width) || 0,
            height: Number(height) || 0,
            price: Number(price) || 0,
            quantity: Number(quantity) || 0,
            status: status || 'Available',
            productImage: productImage || ''
        });

        res.status(201).json({ ...newProduct.toObject(), id: newProduct._id.toString() });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// PUT update product
router.put('/:id', isAdmin, async (req, res) => {
    try {
        const item = await Warehouse.findById(req.params.id);
        if (!item) return res.status(404).json({ error: 'Product not found' });

        const { productName, productCode, category, width, height, price, quantity, status, productImage } = req.body;

        if (productName) item.productName = productName;
        if (productCode) item.productCode = productCode;
        if (category) item.category = category;
        if (width !== undefined) item.width = Number(width);
        if (height !== undefined) item.height = Number(height);
        if (price !== undefined) item.price = Number(price);
        if (quantity !== undefined) item.quantity = Number(quantity);
        if (status) item.status = status;
        if (productImage !== undefined) item.productImage = productImage;

        await item.save();
        res.json({ ...item.toObject(), id: item._id.toString() });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// DELETE product
router.delete('/:id', isAdmin, async (req, res) => {
    try {
        await Warehouse.findByIdAndDelete(req.params.id);
        res.json({ message: 'Product deleted' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
