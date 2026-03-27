const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId } = require('../utils/db');

// Middleware to check if Admin
const isAdmin = (req, res, next) => {
    // Basic check, in production we'd verify the JWT properly using middleware
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(403).json({ error: 'Unauthorized' });
    // Assuming the frontend sends valid tokens for now or we decode here
    const jwt = require('jsonwebtoken');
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
        return res.status(403).json({ error: 'Invalid token' });
    }
};

// Get all dealers
router.get('/', isAdmin, (req, res) => {
    const users = readDB('users.json');
    const dealers = users.filter(u => u.role === 'DEALER').map(d => {
        // Never send back password in a real app, but for this demo keeping it simple or omitting
        const { password, ...dealerInfo } = d;
        return dealerInfo;  // We need to show login & pass to admin as per requirements ("Add / Edit / Delete dealers - name, login, pass, debt")
        // Wait, user requirements say Admin can edit and view passwords. So let's send them.
    });
    
    // Admin needs to see passwords per requirements: "Each dealer has: name, login, password, debt balance"
    const dealersFull = users.filter(u => u.role === 'DEALER');
    res.json(dealersFull);
});

// Add a dealer
router.post('/', isAdmin, (req, res) => {
    const { name, username, password, debtBalance } = req.body;
    if (!name || !username || !password) {
        return res.status(400).json({ error: 'Name, username, and password are required' });
    }

    const users = readDB('users.json');
    if (users.find(u => u.username === username)) {
        return res.status(400).json({ error: 'Username already exists' });
    }

    const newDealer = {
        id: generateId(),
        name,
        username,
        password,
        role: 'DEALER',
        debtBalance: Number(debtBalance) || 0,
        createdAt: new Date().toISOString()
    };

    users.push(newDealer);
    writeDB('users.json', users);
    res.status(201).json(newDealer);
});

// Update a dealer
router.put('/:id', isAdmin, (req, res) => {
    const { id } = req.params;
    const { name, username, password, debtBalance } = req.body;
    
    let users = readDB('users.json');
    const index = users.findIndex(u => u.id === id && u.role === 'DEALER');
    
    if (index === -1) {
        return res.status(404).json({ error: 'Dealer not found' });
    }

    users[index] = {
        ...users[index],
        name: name || users[index].name,
        username: username || users[index].username,
        password: password || users[index].password,
        debtBalance: debtBalance !== undefined ? Number(debtBalance) : users[index].debtBalance
    };

    writeDB('users.json', users);
    res.json(users[index]);
});

// Delete a dealer
router.delete('/:id', isAdmin, (req, res) => {
    const { id } = req.params;
    let users = readDB('users.json');
    
    if (!users.find(u => u.id === id && u.role === 'DEALER')) {
        return res.status(404).json({ error: 'Dealer not found' });
    }

    users = users.filter(u => u.id !== id);
    writeDB('users.json', users);
    res.json({ message: 'Dealer deleted successfully' });
});

module.exports = router;
