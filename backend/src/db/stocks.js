// The stocks people can trade. The companies are real, the prices are made up.
// Each row: symbol, company name, price and previous close in rupees, sector.
const rows = [
  ['ADANIPORTS', 'Adani Ports', 1342.5, 1328.0, 'Infrastructure'],
  ['ASIANPAINT', 'Asian Paints', 2415.0, 2440.75, 'Consumer'],
  ['AXISBANK', 'Axis Bank', 1168.4, 1155.2, 'Finance'],
  ['BAJFINANCE', 'Bajaj Finance', 895.6, 902.3, 'Finance'],
  ['BHARTIARTL', 'Bharti Airtel', 1874.0, 1851.5, 'Infrastructure'],
  ['CIPLA', 'Cipla', 1498.25, 1506.0, 'Health'],
  ['COALINDIA', 'Coal India', 388.7, 385.1, 'Energy'],
  ['HCLTECH', 'HCL Technologies', 1532.0, 1549.4, 'IT'],
  ['HDFCBANK', 'HDFC Bank', 985.3, 978.65, 'Finance'],
  ['HINDUNILVR', 'Hindustan Unilever', 2468.0, 2475.5, 'Consumer'],
  ['ICICIBANK', 'ICICI Bank', 1412.9, 1398.0, 'Finance'],
  ['INFY', 'Infosys', 1526.35, 1541.8, 'IT'],
  ['ITC', 'ITC', 412.6, 410.25, 'Consumer'],
  ['KOTAKBANK', 'Kotak Mahindra Bank', 2104.0, 2089.35, 'Finance'],
  ['LT', 'Larsen & Toubro', 3685.5, 3650.0, 'Infrastructure'],
  ['MARUTI', 'Maruti Suzuki', 12840.0, 12965.0, 'Consumer'],
  ['NESTLEIND', 'Nestle India', 1187.2, 1187.2, 'Consumer'],
  ['NTPC', 'NTPC', 342.15, 338.9, 'Energy'],
  ['ONGC', 'Oil and Natural Gas Corporation', 246.8, 249.35, 'Energy'],
  ['POWERGRID', 'Power Grid Corporation', 291.4, 288.05, 'Energy'],
  ['RELIANCE', 'Reliance Industries', 1438.75, 1421.1, 'Energy'],
  ['SBIN', 'State Bank of India', 862.0, 854.45, 'Finance'],
  ['SUNPHARMA', 'Sun Pharma', 1695.6, 1708.2, 'Health'],
  ['TATASTEEL', 'Tata Steel', 164.85, 162.3, 'Infrastructure'],
  ['TCS', 'Tata Consultancy Services', 3124.0, 3158.6, 'IT'],
  ['TECHM', 'Tech Mahindra', 1486.1, 1472.0, 'IT'],
  ['TITAN', 'Titan Company', 3542.25, 3518.9, 'Consumer'],
  ['ULTRACEMCO', 'UltraTech Cement', 11920.0, 12010.5, 'Infrastructure'],
  ['WIPRO', 'Wipro', 248.4, 251.15, 'IT'],
];

const toPaise = (rupees) => Math.round(rupees * 100);

export const starterStocks = rows.map(([symbol, name, price, previousClose, sector]) => ({
  symbol,
  name,
  pricePaise: toPaise(price),
  previousClosePaise: toPaise(previousClose),
  sector,
}));
