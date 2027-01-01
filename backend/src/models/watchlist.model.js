import mongoose from 'mongoose';

// ref tells Mongoose which collection an id points to.
const stocks = [{ type: mongoose.Schema.Types.ObjectId, ref: 'Stock' }];

// Each user has one document with five lists in it, so that a user can sort stocks into groups.
const watchlistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    lists: [{ _id: false, name: { type: String, required: true }, stocks }],
    // From before there were five lists. watchlist.service.js copies these into the first list.
    stocks,
  },
  { timestamps: true },
);

export const Watchlist = mongoose.model('Watchlist', watchlistSchema);
