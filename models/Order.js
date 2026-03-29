const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    dealerId: { type: String, required: true },
    productType: { type: String, required: true },
    materialName: { type: String, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    quantity: { type: Number, required: true },
    pricePerM2: { type: Number, required: true },
    area: { type: Number },
    adjustedArea: { type: Number },
    totalPrice: { type: Number },
    status: { type: String, enum: ['PENDING', 'CONFIRMED', 'COMPLETED', 'REJECTED'], default: 'PENDING' },
    rejectReason: { type: String },
    deliveryCar: { type: String, default: '' },
    deliveryDriver: { type: String, default: '' },
    deliveryPhone: { type: String, default: '' },
    deliveryStatus: { type: String, default: 'Kutilmoqda' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);
