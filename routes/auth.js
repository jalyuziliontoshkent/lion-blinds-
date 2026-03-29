const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = 'super-secret-key-change-in-production';

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password required' });
        }

        const user = await User.findOne({ username, password });
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: user._id.toString(), username: user.username, role: user.role, name: user.name },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user._id.toString(),
                username: user.username,
                role: user.role,
                name: user.name
            }
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Get all users (for chat user list)
router.get('/users', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });
        const token = authHeader.split(' ')[1];
        jwt.verify(token, JWT_SECRET);
        
        const users = await User.find({}, '-password');
        // Map _id to id for frontend compatibility
        const mapped = users.map(u => ({
            id: u._id.toString(),
            name: u.name,
            username: u.username,
            role: u.role,
            debtBalance: u.debtBalance
        }));
        res.json(mapped);
    } catch (e) {
        res.status(401).json({ error: 'Invalid token' });
    }
});

module.exports = router;
