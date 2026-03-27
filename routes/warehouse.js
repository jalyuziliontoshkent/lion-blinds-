const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId } = require('../utils/db');
const jwt = require('jsonwebtoken');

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
        if (req.user && req.user.role === 'ADMIN') next();
        else return res.status(403).json({ error: 'Admin access required' });
    });
};

// GET all inventory
router.get('/', isAuth, (req, res) => {
    const warehouse = readDB('warehouse.json');
    res.json(warehouse);
});

// POST add product
router.post('/', isAdmin, (req, res) => {
    const { productName, productCode, width, height, price, quantity, status } = req.body;
    if (!productName || !productCode) return res.status(400).json({ error: 'Name and Code are required' });

    const newProduct = {
        id: generateId(),
        productName,
        productCode,
        width: Number(width) || 0,
        height: Number(height) || 0,
        price: Number(price) || 0,
        quantity: Number(quantity) || 0,
        status: status || 'Available', // Available, Sold, In production
        productImage: req.body.productImage || ''
    };

    let warehouse = readDB('warehouse.json');
    warehouse.push(newProduct);
    writeDB('warehouse.json', warehouse);
    res.status(201).json(newProduct);
});

// PUT update product inventory
router.put('/:id', isAdmin, (req, res) => {
    const { id } = req.params;
    const { productName, productCode, width, height, price, quantity, status } = req.body;

    let warehouse = readDB('warehouse.json');
    const index = warehouse.findIndex(p => p.id === id);

    if (index === -1) return res.status(404).json({ error: 'Product not found' });

    warehouse[index] = {
        ...warehouse[index],
        productName: productName || warehouse[index].productName,
        productCode: productCode || warehouse[index].productCode,
        width: width !== undefined ? Number(width) : warehouse[index].width,
        height: height !== undefined ? Number(height) : warehouse[index].height,
        price: price !== undefined ? Number(price) : warehouse[index].price,
        quantity: quantity !== undefined ? Number(quantity) : warehouse[index].quantity,
        status: status || warehouse[index].status,
        productImage: req.body.productImage !== undefined ? req.body.productImage : warehouse[index].productImage
    };

    writeDB('warehouse.json', warehouse);
    res.json(warehouse[index]);
});

// DELETE product
router.delete('/:id', isAdmin, (req, res) => {
    const { id } = req.params;
    let warehouse = readDB('warehouse.json');
    warehouse = warehouse.filter(p => p.id !== id);
    writeDB('warehouse.json', warehouse);
    res.json({ message: 'Product deleted' });
});

module.exports = router;
