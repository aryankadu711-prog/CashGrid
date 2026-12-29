import * as stockService from '../services/stock.service.js';

export async function getStocks(req, res) {
  const stocks = await stockService.listStocks();
  res.json({
    stocks: stocks.map(({ symbol, name, pricePaise, previousClosePaise }) => ({
      symbol,
      name,
      pricePaise,
      previousClosePaise,
    })),
  });
}
