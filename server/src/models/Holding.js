import mongoose from 'mongoose';

// How many shares of one stock a user owns now.
const holdingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    stock: { type: mongoose.Schema.Types.ObjectId, ref: 'Stock', required: true },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    // What the user paid for these shares in total. Saving the total instead of the
    // average keeps it a whole number: average price = investedPaise / quantity.
    investedPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
  },
  { timestamps: true },
);

holdingSchema.index({ user: 1, stock: 1 }, { unique: true }); // one per user and stock

export const Holding = mongoose.model('Holding', holdingSchema);
