import * as priceService from '../services/price.service.js';
import * as stockService from '../services/stock.service.js';

const publicStock = ({ symbol, name, pricePaise, previousClosePaise }) => ({
  symbol,
  name,
  pricePaise,
  previousClosePaise,
});

export async function getStocks(req, res) {
  const stocks = await stockService.listStocks();
  res.json({ stocks: stocks.map(publicStock) });
}

export async function getHistory(req, res) {
  const stock = await stockService.findStock(req.params.symbol);
  const points = await priceService.getHistory(stock.symbol);
  res.json({ stock: publicStock(stock), points });
}
