import mongoose from 'mongoose';
import { EXCHANGES } from '../services/exchange.service.js';

const paise = { type: Number, min: 1, validate: Number.isInteger };

// "Tell me when TCS rises to ₹3,200." It only sends a message and never buys or sells.
const priceAlertSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    stock: { type: mongoose.Schema.Types.ObjectId, ref: 'Stock', required: true },
    exchange: { type: String, enum: EXCHANGES, required: true },
    direction: { type: String, enum: ['RISE', 'FALL'], required: true },
    pricePaise: { ...paise, required: true }, // the price it watches for
    reachedAt: { type: Date, default: null }, // null while it is still watching
    reachedPaise: paise, // the price at that moment
    seen: { type: Boolean, default: false }, // has the user looked at it since it went off?
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

priceAlertSchema.index({ reachedAt: 1 }); // the server looks for the watching ones every few seconds
priceAlertSchema.index({ user: 1, reachedAt: -1 });

export const PriceAlert = mongoose.model('PriceAlert', priceAlertSchema);
