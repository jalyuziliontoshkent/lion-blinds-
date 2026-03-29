const mongoose = require('mongoose');

const warehouseSchema = new mongoose.Schema({
    productName: { type: String, required: true },
    productCode: { type: String, required: true },
    category: { type: String, default: 'Parda' },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    price: { type: Number, default: 0 },
    quantity: { type: Number, default: 0 },
    status: { type: String, enum: ['Available', 'Sold', 'In production'], default: 'Available' },
    productImage: { type: String, default: '' }
});

module.exports = mongoose.model('Warehouse', warehouseSchema);
