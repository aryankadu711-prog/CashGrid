import mongoose from 'mongoose';

const paise = { type: Number, required: true, min: 1, validate: Number.isInteger };

const stockSchema = new mongoose.Schema(
  {
    symbol: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    sector: { type: String, trim: true }, // the kind of business, such as Finance
    pricePaise: paise,
    previousClosePaise: paise, // the last price of the day before, used to show the change
    tradingDay: String, // the day the current price belongs to, such as 2026-12-29
  },
  { timestamps: true },
);

export const Stock = mongoose.model('Stock', stockSchema);
