import mongoose from 'mongoose';
import { EXCHANGES } from '../services/exchange.service.js';

// A record of one buy or sell. Orders are never changed after they are saved.
const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    stock: { type: mongoose.Schema.Types.ObjectId, ref: 'Stock', required: true },
    // Orders from before BSE was added have no exchange, so they count as NSE.
    exchange: { type: String, enum: EXCHANGES, default: 'NSE' },
    side: { type: String, enum: ['BUY', 'SELL'], required: true },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    pricePaise: { type: Number, required: true, min: 1, validate: Number.isInteger }, // for one share
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// An index lets MongoDB find one user's newest orders without reading everyone's.
orderSchema.index({ user: 1, createdAt: -1 });

export const Order = mongoose.model('Order', orderSchema);
