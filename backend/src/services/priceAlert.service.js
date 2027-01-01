import mongoose from 'mongoose';
import { HttpError } from '../middlewares/error.middleware.js';
import { PriceAlert } from '../models/priceAlert.model.js';
import { Stock } from '../models/stock.model.js';
import { pricesOf } from './exchange.service.js';

const MOST_WATCHING = 50; // for each user
const REACHED_SHOWN = 20;

// The user only chooses a price. Whether it has to rise or fall follows from the price now.
export async function addAlert(userId, { symbol, exchange, pricePaise }) {
  const stock = await Stock.findOne({ symbol });
  if (!stock) throw new HttpError(404, 'Stock not found');

  const { pricePaise: nowPaise } = pricesOf(stock)[exchange];
  if (pricePaise === nowPaise) {
    throw new HttpError(400, 'Please check the form', { pricePaise: 'This is the price now. Choose another one.' });
  }
  if ((await PriceAlert.countDocuments({ user: userId, reachedAt: null })) >= MOST_WATCHING) {
    throw new HttpError(400, `You can have ${MOST_WATCHING} alerts. Delete one first.`);
  }

  const direction = pricePaise > nowPaise ? 'RISE' : 'FALL';
  const alert = await PriceAlert.create({ user: userId, stock: stock._id, exchange, direction, pricePaise });
  alert.stock = stock;
  return alert;
}

// The ones still watching, newest first, and the last few that went off.
export async function listAlerts(userId) {
  const [watching, reached] = await Promise.all([
    PriceAlert.find({ user: userId, reachedAt: null }).sort({ createdAt: -1, _id: -1 }).populate('stock'),
    PriceAlert.find({ user: userId, reachedAt: { $ne: null } })
      .sort({ reachedAt: -1, _id: -1 })
      .limit(REACHED_SHOWN)
      .populate('stock'),
  ]);
  return { watching, reached };
}

// Marks the alerts that went off as seen, so the bell stops counting them.
export function markSeen(userId) {
  return PriceAlert.updateMany({ user: userId, reachedAt: { $ne: null }, seen: false }, { seen: true });
}

export async function deleteAlert(userId, id) {
  const deleted = mongoose.isValidObjectId(id) && (await PriceAlert.findOneAndDelete({ _id: id, user: userId }));
  if (!deleted) throw new HttpError(404, 'This alert does not exist any more');
}

// Runs after every price change. moved is the answer of movePrices().
// Returns the alerts that just went off.
export async function checkAlerts(moved) {
  const prices = Object.fromEntries(moved.map((stock) => [stock.symbol, pricesOf(stock)]));
  const watching = await PriceAlert.find({ reachedAt: null }).sort({ createdAt: 1, _id: 1 }).populate('stock');

  const wentOff = [];
  for (const { id, stock, exchange, direction, pricePaise } of watching) {
    const nowPaise = prices[stock.symbol]?.[exchange].pricePaise;
    if (!nowPaise || (direction === 'RISE' ? nowPaise < pricePaise : nowPaise > pricePaise)) continue;

    // Looking for reachedAt: null again makes sure that two servers never announce the same alert.
    const alert = await PriceAlert.findOneAndUpdate(
      { _id: id, reachedAt: null },
      { reachedAt: new Date(), reachedPaise: nowPaise },
      { returnDocument: 'after' },
    ).populate('stock');
    if (alert) wentOff.push(alert);
  }
  return wentOff;
}
