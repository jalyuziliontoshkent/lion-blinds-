const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Routes mapping
const authRoutes = require('./routes/auth');
const dealersRoutes = require('./routes/dealers');
const ordersRoutes = require('./routes/orders');
const warehouseRoutes = require('./routes/warehouse');
const reportsRoutes = require('./routes/reports');

// Apply routes
app.use('/api/auth', authRoutes);
app.use('/api/dealers', dealersRoutes);
app.use('/api/messages', require('./routes/messages'));
app.use('/api/orders', ordersRoutes);
app.use('/api/warehouse', warehouseRoutes);
app.use('/api/reports', reportsRoutes);

// Catch-all route for frontend
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Create data directory if it doesn't exist
const fs = require('fs');
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

// Ensure JSON db files exist
const initializeDB = () => {
    const files = ['users.json', 'orders.json', 'warehouse.json'];
    files.forEach(file => {
        const filePath = path.join(dataDir, file);
        if (!fs.existsSync(filePath)) {
            // Give admin default for users.json
            if (file === 'users.json') {
                fs.writeFileSync(filePath, JSON.stringify([
                    {
                        id: 'admin_id_1',
                        username: 'lion blinds',
                        password: '121212',
                        role: 'ADMIN',
                        name: 'Main Manager'
                    }
                ], null, 2));
            } else {
                fs.writeFileSync(filePath, JSON.stringify([], null, 2));
            }
        }
    });
};

initializeDB();

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
