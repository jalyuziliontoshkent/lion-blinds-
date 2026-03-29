const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const dns = require('dns');
const app = express();
const PORT = process.env.PORT || 3000;

// Fix DNS resolution for MongoDB Atlas SRV on restrictive networks
dns.setServers(['8.8.8.8', '8.8.4.4']);

// MongoDB Connection
const MONGO_URI = 'mongodb+srv://jalyuziliontoshkent_db_user:cTSq1Pi60Us380vC@saytuchundb.jnyiton.mongodb.net/lionblinds?retryWrites=true&w=majority&appName=saytuchundb';

mongoose.connect(MONGO_URI)
    .then(async () => {
        console.log('✅ MongoDB Atlas ga muvaffaqiyatli ulandi!');
        
        // Seed default admin if no users exist
        const User = require('./models/User');
        const count = await User.countDocuments();
        if (count === 0) {
            await User.create({
                name: 'Main Manager',
                username: 'lion blinds',
                password: '121212',
                role: 'ADMIN',
                debtBalance: 0
            });
            console.log('✅ Default admin yaratildi (lion blinds / 121212)');
        }
    })
    .catch(err => {
        console.error('❌ MongoDB ulanish xatosi:', err.message);
        console.error('To\'liq xato:', err);
        console.log('⚠️  Server davom etadi, lekin DB ishlamaydi!');
    });

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Routes mapping
app.use('/api/auth', require('./routes/auth'));
app.use('/api/dealers', require('./routes/dealers'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/warehouse', require('./routes/warehouse'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/categories', require('./routes/categories'));

// Catch-all route for frontend
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
