import mongoose from 'mongoose';

// Each user has one watchlist. ref tells Mongoose which collection an id points to.
const watchlistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    stocks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Stock' }],
  },
  { timestamps: true },
);

export const Watchlist = mongoose.model('Watchlist', watchlistSchema);
