import { HttpError } from '../middlewares/error.middleware.js';
import { EXCHANGES, pointsOn, pricesOf } from '../services/exchange.service.js';
import * as priceService from '../services/price.service.js';
import * as stockService from '../services/stock.service.js';

const publicStock = (stock) => ({
  symbol: stock.symbol,
  name: stock.name,
  sector: stock.sector,
  prices: pricesOf(stock),
});

export async function getStocks(req, res) {
  const stocks = await stockService.listStocks();
  res.json({ stocks: stocks.map(publicStock) });
}

// The part of the address after ? arrives in req.query, such as ?exchange=BSE.
export async function getHistory(req, res) {
  const { exchange } = req.query;
  if (!EXCHANGES.includes(exchange)) throw new HttpError(400, 'Choose NSE or BSE');

  const stock = await stockService.findStock(req.params.symbol);
  const points = await priceService.getHistory(stock.symbol);
  res.json({ exchange, stock: publicStock(stock), points: pointsOn(exchange, points) });
}
