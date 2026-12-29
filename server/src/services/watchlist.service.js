import { HttpError } from '../middleware/errors.js';
import { Stock } from '../models/Stock.js';
import { Watchlist } from '../models/Watchlist.js';

async function findStock(symbol) {
  const stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
  if (!stock) throw new HttpError(404, 'Stock not found');
  return stock;
}

export async function getSymbols(userId) {
  // populate swaps each stock id for the stock itself
  const watchlist = await Watchlist.findOne({ user: userId }).populate('stocks', 'symbol');
  return watchlist?.stocks.map((stock) => stock.symbol) ?? [];
}

export async function addStock(userId, symbol) {
  const stock = await findStock(symbol);
  // $addToSet skips a stock that is already there.
  // upsert creates the watchlist the first time.
  await Watchlist.updateOne(
    { user: userId },
    { $addToSet: { stocks: stock._id } },
    { upsert: true },
  );
}

export async function removeStock(userId, symbol) {
  const stock = await findStock(symbol);
  await Watchlist.updateOne({ user: userId }, { $pull: { stocks: stock._id } });
}
