import { HttpError } from '../middlewares/error.middleware.js';
import { getDailyCandles } from '../services/dailyPrice.service.js';
import { candlesOn, EXCHANGES, pointsOn, pricesOf } from '../services/exchange.service.js';
import * as priceService from '../services/price.service.js';
import * as stockService from '../services/stock.service.js';

const publicStock = (stock) => ({
  symbol: stock.symbol,
  name: stock.name,
  sector: stock.sector,
  prices: pricesOf(stock),
});

// The part of the address after ? arrives in req.query, such as ?exchange=BSE.
function chosenExchange(req) {
  const { exchange } = req.query;
  if (!EXCHANGES.includes(exchange)) throw new HttpError(400, 'Choose NSE or BSE');
  return exchange;
}

export async function getStocks(req, res) {
  const stocks = await stockService.listStocks();
  res.json({ stocks: stocks.map(publicStock) });
}

export async function getHistory(req, res) {
  const exchange = chosenExchange(req);
  const stock = await stockService.findStock(req.params.symbol);
  const points = await priceService.getHistory(stock.symbol);
  res.json({ exchange, stock: publicStock(stock), points: pointsOn(exchange, points) });
}

export async function getCandles(req, res) {
  const exchange = chosenExchange(req);
  const stock = await stockService.findStock(req.params.symbol);
  const candles = await getDailyCandles(stock.symbol);
  res.json({ exchange, stock: publicStock(stock), candles: candlesOn(exchange, candles) });
}

export async function getTrends(req, res) {
  const exchange = chosenExchange(req);
  res.json({ exchange, trends: await priceService.getTrends(exchange) });
}
