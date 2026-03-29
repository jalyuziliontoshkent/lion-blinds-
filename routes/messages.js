const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Message = require('../models/Message');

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

// Get messages
router.get('/:userId?', isAuth, async (req, res) => {
    try {
        let filter = {};
        if (req.user.role === 'ADMIN') {
            const dealerId = req.params.userId;
            if (dealerId) {
                filter = { dealerId };
            }
            // If no dealerId, return ALL messages (for sidebar)
        } else {
            filter = { dealerId: req.user.id };
        }

        const messages = await Message.find(filter).sort({ createdAt: 1 }).lean();
        res.json(messages.map(m => ({ ...m, id: m._id.toString() })));
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Dealer-specific endpoint for dashboard widget
router.get('/dealer', isAuth, async (req, res) => {
    try {
        if (req.user.role !== 'DEALER') return res.status(403).json({ error: 'Forbidden' });
        const messages = await Message.find({ dealerId: req.user.id }).sort({ createdAt: 1 }).lean();
        res.json({ messages: messages.map(m => ({ ...m, id: m._id.toString() })) });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Post a message
router.post('/', isAuth, async (req, res) => {
    try {
        const { text, toUserId } = req.body;
        if (!text) return res.status(400).json({ error: 'Text required' });

        const dealerId = req.user.role === 'ADMIN' ? toUserId : req.user.id;
        if (req.user.role === 'ADMIN' && !toUserId) {
            return res.status(400).json({ error: 'Must specify dealer' });
        }

        const newMsg = await Message.create({
            senderId: req.user.id,
            senderRole: req.user.role,
            dealerId,
            text
        });

        res.status(201).json({ ...newMsg.toObject(), id: newMsg._id.toString() });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
