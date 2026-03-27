const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { readDB } = require('../utils/db');

const JWT_SECRET = 'super-secret-key-change-in-production';

// Common Login Route
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
    }

    const users = readDB('users.json');
    const user = users.find(u => u.username === username && u.password === password);

    if (user) {
        // Create token
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role, name: user.name }, 
            JWT_SECRET, 
            { expiresIn: '24h' }
        );
        
        return res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                name: user.name
            }
        });
    }

    return res.status(401).json({ error: 'Invalid credentials' });
});

module.exports = router;
