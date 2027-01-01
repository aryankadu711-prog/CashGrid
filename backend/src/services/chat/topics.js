// What Harshad knows about using CashGrid. To teach him something new, add a topic here.
// words are what people may type. A phrase beats a single word, and after
// that the first topic in this list wins, so put special topics before general ones.
// Keep the facts the same as on the Support page.
export const topics = [
  {
    words: ['limit', 'limit order', 'limit orders', 'my price', 'automatically', 'automatic'],
    text: 'A limit order waits for your price. To buy, it waits until the price falls to yours. To sell, it waits until the price rises to yours. Press Buy or Sell on a stock and choose Limit. Your cash is not set aside, so keep enough of it.',
    link: { to: '/orders', label: 'See your waiting orders' },
  },
  {
    words: ['stop loss', 'stop-loss', 'stoploss', 'target'],
    text: 'A stop-loss sells by itself when a price falls too far, so that you don’t lose more. A target sells by itself when the price has risen enough. You can switch both on while you buy. When one of them sells, the other is cancelled.',
    link: { to: '/orders', label: 'See your waiting orders' },
  },
  {
    words: ['market order'],
    text: 'A market order buys or sells right now, at the price of this moment. The price can move a little between your click and the order.',
  },
  {
    words: ['cancel', 'cancel an order', 'cancel order', 'waiting order', 'waiting orders', 'order fail', 'order failed'],
    text: 'Orders that wait for a price are at the top of the Orders page, each with a Cancel button. A waiting order fails when you no longer have enough cash or shares, and the page says why. An order that went through can’t be undone.',
    link: { to: '/orders', label: 'Open Orders' },
  },
  {
    words: ['alert', 'alerts', 'price alert', 'notify', 'notification', 'bell'],
    text: 'Price alerts are part of CashGrid Pro. Open a stock, press the bell next to Buy and choose a price. You get a message when the price gets there, and nothing is bought or sold.',
    link: { to: '/alerts', label: 'Open Alerts' },
  },
  {
    words: ['watchlist', 'watchlists', 'star', 'favourite', 'favorite', 'rename'],
    text: 'You have five watchlists on the Dashboard, and you can rename each one. Press the star next to a stock to choose its lists, or press Select all to put it in every list.',
    link: { to: '/dashboard', label: 'Open Dashboard' },
  },
  {
    words: ['compare', 'compare stocks', 'comparison'],
    text: 'The Compare page puts two or three stocks on one chart and shows which one grew more, over one month to five years.',
    link: { to: '/compare', label: 'Compare stocks' },
  },
  {
    words: ['buy', 'buying', 'purchase', 'place an order', 'invest', 'start trading'],
    text: 'Open a stock from the Dashboard or Markets and press Buy. Choose NSE or BSE, type how many shares you want, and press Buy again. The money comes out of your virtual cash straight away.',
    link: { to: '/markets', label: 'Open Markets' },
  },
  {
    words: ['sell', 'selling'],
    text: 'Go to your Portfolio and press Sell next to a stock that you own. Type how many shares to sell. The money goes back to your virtual cash.',
    link: { to: '/portfolio', label: 'Open Portfolio' },
  },
  {
    words: ['chart', 'charts', 'candle', 'candles', 'candlestick', 'graph', 'zoom'],
    text: 'Each candle is a stretch of time. Blue means that the price rose, and red means that it fell. The thick part runs from the first to the last price, and the thin lines show the highest and the lowest. Choose Candles above any stock chart, and use the plus and minus buttons to zoom.',
    link: { to: '/dashboard', label: 'See a chart' },
  },
  {
    words: ['nse', 'bse', 'exchange', 'exchanges'],
    text: 'NSE and BSE are India’s two big stock exchanges. The same share has a slightly different price on each. In CashGrid you can buy on one and sell on the other.',
    link: { to: '/markets', label: 'Open Markets' },
  },
  {
    words: ['portfolio', 'holdings', 'holding'],
    text: 'Your portfolio is all the stocks that you own now. The Portfolio page shows what they are worth, your profit or loss, and how your money is split between sectors.',
    link: { to: '/portfolio', label: 'Open Portfolio' },
  },
  {
    words: ['analytics', 'realised', 'realized'],
    text: 'The Analytics page shows your total value day by day, and how much you gained or lost on each sale.',
    link: { to: '/analytics', label: 'Open Analytics' },
  },
  {
    words: ['sector', 'sectors', 'diversify', 'diversification'],
    text: 'A sector is a group of companies in the same kind of business, such as Finance or IT. Stocks in one sector often rise and fall together, so owning several sectors spreads the risk.',
    link: { to: '/markets', label: 'Open Markets' },
  },
  {
    words: ['real', 'real money', 'simulated', 'fake', 'real price', 'real prices', 'live price', 'live prices', 'prices updated', 'prices change', 'prices move', 'how prices move'],
    text: 'Nothing here is real money, and the prices are simulated. They start from made-up values and move in small random steps every 3 seconds, while somebody has CashGrid open.',
  },
  {
    words: ['add money', 'more money', 'more cash', 'withdraw', 'deposit', 'start again', 'reset', 'fresh start', 'restart'],
    text: 'Everybody starts with ₹1,00,000 of virtual cash, and you can’t add or withdraw real money. To start again with the full amount, open Account, then Settings. That deletes your stocks and orders.',
    link: { to: '/account', label: 'Open Account' },
  },
  {
    words: ['cashgrid pro', 'pro plan', 'pro', 'subscription', 'subscribe', 'upgrade', 'premium', 'free trial', 'pricing', 'cancel my plan', 'cancel my subscription', 'credit card', 'debit card', 'upi'],
    text: 'CashGrid Pro adds price alerts, price bands and RSI on charts, your overall trading report, and a fresh start with up to ₹50,00,000 of virtual cash. You can try it free for 7 days. Payments are only practice, so no real money is taken, and you can cancel at any time on the Pro page.',
    link: { to: '/pro', label: 'See CashGrid Pro' },
  },
  {
    words: ['rsi', 'price band', 'price bands', 'bollinger'],
    text: 'These are two Pro tools on charts. RSI goes from 0 to 100: above 70 a price rose fast lately, and below 30 it fell fast. Price bands show where the price usually stays, so a price outside the bands made an unusual move. Neither can tell what happens next.',
    link: { to: '/pro', label: 'See CashGrid Pro' },
  },
  {
    words: ['password', 'change password', 'forgot password', 'forgot my password'],
    text: 'You can change your password on the Account page, if you know the old one. A forgotten password can’t be reset yet. The eye button in a password box shows what you typed.',
    link: { to: '/account', label: 'Open Account' },
  },
  {
    words: ['name', 'change name', 'change my name'],
    text: 'You can change your name on the Account page, under Settings.',
    link: { to: '/account', label: 'Open Account' },
  },
  {
    words: ['badge', 'badges'],
    text: 'Badges are small goals, such as your first order or your first sale with a profit. They are on the Account page.',
    link: { to: '/account', label: 'See your badges' },
  },
  {
    words: ['tradebook', 'download', 'export', 'excel', 'csv', 'spreadsheet'],
    text: 'You can download all your trades in one Excel file: a summary, the result of each stock, and every buy and sell. The button is on the Portfolio page, and on the Account page too.',
    link: { to: '/portfolio', label: 'Open Portfolio' },
  },
  {
    words: ['dark mode', 'light mode', 'theme', 'dark', 'day mode', 'night mode'],
    text: 'The switch with the sun and the moon changes between light and dark mode.',
  },
  {
    words: ['log out', 'logout', 'sign out'],
    text: 'Log out is at the bottom of the menu on a computer, and at the bottom of the Account page on a phone.',
    link: { to: '/portfolio', label: 'Open Portfolio' },
  },
  {
    words: ['use this website', 'use this site', 'use this app', 'use cashgrid', 'website work', 'site work', 'app work', 'cashgrid work', 'what is cashgrid', 'this website', 'this site', 'get started', 'start', 'begin'],
    text: 'CashGrid lets you practise trading without real money. You start with ₹1,00,000 of virtual cash. Find a stock in Markets, press Buy, and watch it in your Portfolio as the prices move. The Orders page lists everything you did, and Analytics shows how it went.',
    link: { to: '/markets', label: 'Find a stock' },
  },
  {
    words: ['delete my account', 'delete account', 'change my email', 'change email', 'email change', 'email'],
    text: 'Your email address can’t be changed, and an account can’t be deleted yet. On the Account page you can change your name and password, or start again with fresh cash.',
    link: { to: '/account', label: 'Open Account' },
  },
  {
    words: ['my data', 'data safe', 'privacy', 'safe', 'secure'],
    text: 'Your password is stored scrambled, so nobody can read it, and only you can see your orders. What you type to me is used for the answer and is not saved on the server.',
    link: { to: '/account', label: 'Open Account' },
  },
  {
    words: ['slow', 'not loading', 'sleep'],
    text: 'CashGrid goes to sleep when nobody has used it for a while. The first visit after that can take about a minute.',
  },
  {
    words: ['stock', 'share', 'shares', 'stocks', 'stock market'],
    text: 'A share is a small piece of a company, and stock is another word for it. When people think that the company is worth more, the price of a share rises, and you can sell it for more than you paid.',
    link: { to: '/markets', label: 'Open Markets' },
  },
  {
    words: ['profit', 'loss', 'profit and loss'],
    text: 'Your profit is what your shares are worth now, or what you sold them for, minus what you paid. When you paid more, it is a loss.',
    link: { to: '/analytics', label: 'Open Analytics' },
  },
];

// The best topic for a question, or null. has comes from makeHas in understand.js.
export function findTopic(has) {
  const isPhrase = (word) => word.includes(' ');
  return (
    topics.find(({ words }) => words.some((word) => isPhrase(word) && has(word))) ??
    topics.find(({ words }) => words.some((word) => !isPhrase(word) && has(word))) ??
    null
  );
}
