import { starterStocks } from '../db/stocks.js';
import { HttpError } from '../middlewares/error.middleware.js';
import { Stock } from '../models/stock.model.js';

// Adds any starter stock that is missing. Runs each time the server starts.
// $setOnInsert only applies to new stocks, so existing prices are left alone.
// $set applies every time, so stocks saved before sectors existed get one too.
export async function addMissingStocks() {
  await Stock.init(); // make sure the unique symbol rule is in place first
  await Stock.bulkWrite(
    starterStocks.map(({ symbol, sector, ...rest }) => ({
            updateOne: {
        filter: { symbol },
        update: { $set: { sector }, $setOnInsert: rest },
        upsert: true,
      },
    })),
  );
}

export async function findStock(symbol) {
  const stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
  if (!stock) throw new HttpError(404, 'Stock not found');
  return stock;
}

export function listStocks() {
  return Stock.find().sort('symbol');
}
