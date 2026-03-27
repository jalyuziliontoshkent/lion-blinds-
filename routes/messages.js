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

// Get messages for a dealer (if admin queries, they must provide dealerId)
router.get('/:userId?', isAuth, (req, res) => {
    const messages = readDB('messages.json') || [];
    let filtered = [];
    if (req.user.role === 'ADMIN') {
        const dealerId = req.params.userId;
        if (dealerId) {
            filtered = messages.filter(m => m.dealerId === dealerId);
        } else {
            // Admin getting all messages? Or maybe getting dealer list?
            return res.json([]);
        }
    } else {
        filtered = messages.filter(m => m.dealerId === req.user.id);
    }
    res.json(filtered.sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt)));
});

// Post a message
router.post('/', isAuth, (req, res) => {
    const { text, toUserId } = req.body;
    if (!text) return res.status(400).json({ error: 'Text required' });

    const messages = readDB('messages.json') || [];
    const dealerId = req.user.role === 'ADMIN' ? toUserId : req.user.id;
    
    if (req.user.role === 'ADMIN' && !toUserId) {
        return res.status(400).json({ error: 'Must specify dealer' });
    }

    const newMsg = {
        id: generateId(),
        senderId: req.user.id,
        senderRole: req.user.role,
        dealerId: dealerId,
        text,
        createdAt: new Date().toISOString()
    };
    messages.push(newMsg);
    writeDB('messages.json', messages);
    res.status(201).json(newMsg);
});

module.exports = router;
