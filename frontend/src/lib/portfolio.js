const add = (list, amountOf) => list.reduce((sum, item) => sum + amountOf(item), 0);

// The sums behind the Portfolio page. holdings are the stocks a user owns, with live prices.
// Amounts are in paise. Shares of the total are fractions, so 0.4 means 40%.
export function summarise(holdings) {
  const stocks = holdings.map((holding) => {
    const value = holding.quantity * holding.pricePaise;
    const profit = value - holding.investedPaise;
    return { ...holding, value, profit, profitShare: profit / holding.investedPaise };
  });

  const value = add(stocks, (stock) => stock.value);
  const invested = add(stocks, (stock) => stock.investedPaise);
  const valueYesterday = add(stocks, (stock) => stock.quantity * stock.previousClosePaise);

  return {
    stocks,
    value,
    invested,
    profit: value - invested,
    profitShare: invested ? (value - invested) / invested : 0,
    sinceYesterday: value - valueYesterday,
    sinceYesterdayShare: valueYesterday ? (value - valueYesterday) / valueYesterday : 0,
  };
}

// The stocks with the largest profit, or with the largest loss, for the money put in.
export function best(stocks, count) {
  return stocks
    .filter((stock) => stock.profit > 0)
    .sort((a, b) => b.profitShare - a.profitShare)
    .slice(0, count);
}

export function worst(stocks, count) {
  return stocks
    .filter((stock) => stock.profit < 0)
    .sort((a, b) => a.profitShare - b.profitShare)
    .slice(0, count);
}

// How the money is split: [{ sector: 'Finance', value: 500000, share: 0.62 }, …], largest first.
export function splitBySector(stocks) {
  const total = add(stocks, (stock) => stock.value);
  const values = {};
  for (const { sector = 'Other', value } of stocks) {
    values[sector] = (values[sector] ?? 0) + value;
  }
  return Object.entries(values)
    .map(([sector, value]) => ({ sector, value, share: value / total }))
    .sort((a, b) => b.value - a.value);
}

const percent = (share) => `${Math.round(share * 100)}%`;

// One sentence or two about how spread out the money is. The first rule that fits wins.
export function describeSpread(stocks) {
  if (stocks.length === 1) {
    return `All of your invested money is in ${stocks[0].name}, so your portfolio moves exactly as that one stock does.`;
  }

  const total = add(stocks, (stock) => stock.value);
  const largest = stocks.reduce((a, b) => (b.value > a.value ? b : a));
  if (largest.value / total > 0.5) {
    return `${largest.name} is ${percent(largest.value / total)} of your portfolio, so that one stock decides most of your result.`;
  }

  const sectors = splitBySector(stocks);
  if (sectors[0].share > 0.5) {
    return `${percent(sectors[0].share)} of your portfolio is in one sector, ${sectors[0].sector}. Stocks in the same sector often rise and fall together.`;
  }
  return `Your money is spread over ${stocks.length} stocks in ${sectors.length} sectors, and none of them is more than half of the total.`;
}
