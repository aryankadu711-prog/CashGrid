// The stocks people can trade. The companies are real, the prices are made up.
// Each row: symbol, company name, price and previous close in rupees.
const rows = [
  ['ADANIPORTS', 'Adani Ports', 1342.5, 1328.0],
  ['ASIANPAINT', 'Asian Paints', 2415.0, 2440.75],
  ['AXISBANK', 'Axis Bank', 1168.4, 1155.2],
  ['BAJFINANCE', 'Bajaj Finance', 895.6, 902.3],
  ['BHARTIARTL', 'Bharti Airtel', 1874.0, 1851.5],
  ['CIPLA', 'Cipla', 1498.25, 1506.0],
  ['COALINDIA', 'Coal India', 388.7, 385.1],
  ['HCLTECH', 'HCL Technologies', 1532.0, 1549.4],
  ['HDFCBANK', 'HDFC Bank', 985.3, 978.65],
  ['HINDUNILVR', 'Hindustan Unilever', 2468.0, 2475.5],
  ['ICICIBANK', 'ICICI Bank', 1412.9, 1398.0],
  ['INFY', 'Infosys', 1526.35, 1541.8],
  ['ITC', 'ITC', 412.6, 410.25],
  ['KOTAKBANK', 'Kotak Mahindra Bank', 2104.0, 2089.35],
  ['LT', 'Larsen & Toubro', 3685.5, 3650.0],
  ['MARUTI', 'Maruti Suzuki', 12840.0, 12965.0],
  ['NESTLEIND', 'Nestle India', 1187.2, 1187.2],
  ['NTPC', 'NTPC', 342.15, 338.9],
  ['ONGC', 'Oil and Natural Gas Corporation', 246.8, 249.35],
  ['POWERGRID', 'Power Grid Corporation', 291.4, 288.05],
  ['RELIANCE', 'Reliance Industries', 1438.75, 1421.1],
  ['SBIN', 'State Bank of India', 862.0, 854.45],
  ['SUNPHARMA', 'Sun Pharma', 1695.6, 1708.2],
  ['TATASTEEL', 'Tata Steel', 164.85, 162.3],
  ['TCS', 'Tata Consultancy Services', 3124.0, 3158.6],
  ['TECHM', 'Tech Mahindra', 1486.1, 1472.0],
  ['TITAN', 'Titan Company', 3542.25, 3518.9],
  ['ULTRACEMCO', 'UltraTech Cement', 11920.0, 12010.5],
  ['WIPRO', 'Wipro', 248.4, 251.15],
];

const toPaise = (rupees) => Math.round(rupees * 100);

export const starterStocks = rows.map(([symbol, name, price, previousClose]) => ({
  symbol,
  name,
  pricePaise: toPaise(price),
  previousClosePaise: toPaise(previousClose),
}));
