const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema({
    productos: [{
        productoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        cantidad: Number,
        precioUnitario: Number
    }],
    total: { type: Number, required: true },
    vendedorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Aquí guardamos quién vendió
    fecha: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Sale', saleSchema);