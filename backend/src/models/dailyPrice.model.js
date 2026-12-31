import mongoose from 'mongoose';

const paise = { type: Number, required: true };

// The four prices of one stock on one day: first, highest, lowest and last.
const candleSchema = new mongoose.Schema(
  { open: paise, high: paise, low: paise, close: paise },
  { _id: false }, // a candle is part of a day, so it needs no id of its own
);

// One document a day, with a candle for every stock, such as { TCS: { open, high, low, close } }.
// Unlike the minute prices in PriceSnapshot, these are kept forever.
const dailyPriceSchema = new mongoose.Schema({
  day: { type: String, required: true, unique: true }, // such as 2026-12-31
  candles: { type: Map, of: candleSchema, required: true },
});

export const DailyPrice = mongoose.model('DailyPrice', dailyPriceSchema);
