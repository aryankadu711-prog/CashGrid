import { starterStocks } from '../data/stocks.js';
import { Stock } from '../models/Stock.js';

// Adds any starter stock that is missing. Runs each time the server starts.
// $setOnInsert only applies to new stocks, so existing prices are left alone.
export async function addMissingStocks() {
  await Stock.init(); // make sure the unique symbol rule is in place first
  await Stock.bulkWrite(
    starterStocks.map(({ symbol, ...rest }) => ({
      updateOne: { filter: { symbol }, update: { $setOnInsert: rest }, upsert: true },
    })),
  );
}

export function listStocks() {
  return Stock.find().sort('symbol');
}
