import mongoose from 'mongoose';
import { EXCHANGES } from '../services/exchange.service.js';

const paise = { type: Number, min: 1, validate: Number.isInteger };

// An order that waits for a price. When the price gets there, the server places a normal
// order and sets the status to DONE. An Order is a trade that happened, and this is a plan.
const waitingOrderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    stock: { type: mongoose.Schema.Types.ObjectId, ref: 'Stock', required: true },
    exchange: { type: String, enum: EXCHANGES, required: true },
    side: { type: String, enum: ['BUY', 'SELL'], required: true },
    // LIMIT waits for a better price than now. STOP sells when the price falls too far.
    kind: { type: String, enum: ['LIMIT', 'STOP'], required: true },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    pricePaise: { ...paise, required: true }, // the price it waits for
    // Only for buying: the stop-loss and target to set once the shares are bought.
    stopPaise: paise,
    targetPaise: paise,
    // A stop-loss and a target for the same shares have the same pair id.
    // When one goes through, the other is cancelled.
    pair: mongoose.Schema.Types.ObjectId,
    status: { type: String, enum: ['WAITING', 'DONE', 'CANCELLED', 'FAILED'], default: 'WAITING' },
    reason: String, // why it failed or was cancelled
    filledPaise: paise, // the price it really got
    closedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

waitingOrderSchema.index({ status: 1 }); // the server looks for WAITING ones every few seconds
waitingOrderSchema.index({ user: 1, status: 1, closedAt: -1 });

export const WaitingOrder = mongoose.model('WaitingOrder', waitingOrderSchema);
