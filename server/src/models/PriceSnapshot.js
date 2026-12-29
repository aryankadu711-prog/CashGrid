import mongoose from 'mongoose';

const WEEK_IN_SECONDS = 7 * 24 * 60 * 60;

// The price of every stock at one minute, such as { TCS: 312400, INFY: 152635 }.
// One small document a minute takes far less space than one for each stock.
const priceSnapshotSchema = new mongoose.Schema({
  time: { type: Date, required: true },
  prices: { type: Map, of: Number, required: true },
});

// expireAfterSeconds makes MongoDB delete old snapshots by itself.
priceSnapshotSchema.index({ time: 1 }, { unique: true, expireAfterSeconds: WEEK_IN_SECONDS });

export const PriceSnapshot = mongoose.model('PriceSnapshot', priceSnapshotSchema);
