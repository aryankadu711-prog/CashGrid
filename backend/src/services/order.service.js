import mongoose from 'mongoose';
import { HttpError } from '../middlewares/error.middleware.js';
import { Holding } from '../models/holding.model.js';
import { Order } from '../models/order.model.js';
import { Stock } from '../models/stock.model.js';
import { User } from '../models/user.model.js';
import { WaitingOrder } from '../models/waitingOrder.model.js';
import { pricesOf } from './exchange.service.js';

export const ORDER_LIST_LIMIT = 100;

// A stop-loss must be below the price you pay and a target above it.
// Otherwise the shares would be sold again straight away.
export function checkExits({ stopPaise, targetPaise }, pricePaise) {
  const fields = {};
  if (stopPaise >= pricePaise) fields.stopPaise = 'The stop-loss must be below the price you pay';
  if (targetPaise <= pricePaise) fields.targetPaise = 'The target must be above the price you pay';
  if (Object.keys(fields).length > 0) throw new HttpError(400, 'Please check the form', fields);
}

// After buying, saves the stop-loss and the target as orders that wait to sell those shares.
export async function saveExits({ stopPaise, targetPaise }, { userId, stock, exchange, quantity, session }) {
  const pair = stopPaise && targetPaise ? new mongoose.Types.ObjectId() : undefined;
  const exit = { user: userId, stock: stock._id, exchange, side: 'SELL', quantity, pair };
  const exits = [];
  if (stopPaise) exits.push({ ...exit, kind: 'STOP', pricePaise: stopPaise });
  if (targetPaise) exits.push({ ...exit, kind: 'LIMIT', pricePaise: targetPaise });
  if (exits.length > 0) await WaitingOrder.create(exits, { session, ordered: true });
}

// Buys or sells at the price of this moment. Needs a transaction: see placeOrder.
export async function runTrade({ userId, stock, exchange, side, quantity, session }) {
  const { pricePaise } = pricesOf(stock)[exchange];
  const trade = side === 'BUY' ? buy : sell;
  const user = await trade({ userId, stock, pricePaise, quantity, session });

  const [order] = await Order.create(
    [{ user: userId, stock: stock._id, exchange, side, quantity, pricePaise }],
    { session },
  );
  order.stock = stock;
  return { order, user };
}

// A trade changes cash, holdings and orders. A transaction saves all three or none,
// so nobody can pay for shares they don't get. If two trades touch the same data
// at the same moment, MongoDB runs one of them again with the new numbers.
export function placeOrder(userId, { symbol, exchange, side, quantity, ...exits }) {
  return mongoose.connection.withSession((session) =>
    session.withTransaction(async () => {
      // The price comes from the database. The browser only says what, where and how many.
      const stock = await Stock.findOne({ symbol }).session(session);
      if (!stock) throw new HttpError(404, 'Stock not found');

      if (side === 'BUY') checkExits(exits, pricesOf(stock)[exchange].pricePaise);
      const { order, user } = await runTrade({ userId, stock, exchange, side, quantity, session });
      if (side === 'BUY') await saveExits(exits, { userId, stock, exchange, quantity, session });
      return { order, cashPaise: user.cashPaise };
    }),
  );
}

async function buy({ userId, stock, pricePaise, quantity, session }) {
  const totalPaise = pricePaise * quantity;

  // Checks the balance and takes the money in one step. It finds nobody when cash is short.
  const user = await User.findOneAndUpdate(
    { _id: userId, cashPaise: { $gte: totalPaise } },
    { $inc: { cashPaise: -totalPaise } },
    { session, returnDocument: 'after' },
  );
  if (!user) throw new HttpError(400, 'You do not have enough cash for this order');

  await Holding.updateOne(
    { user: userId, stock: stock._id },
    { $inc: { quantity, investedPaise: totalPaise } },
    { session, upsert: true },
  );
  return user;
}

// Shares belong to the user, not to an exchange, so it doesn't matter where they were bought.
async function sell({ userId, stock, pricePaise, quantity, session }) {
  const holding = await Holding.findOne({ user: userId, stock: stock._id }).session(session);
  const owned = holding?.quantity ?? 0;
  if (owned < quantity) {
    throw new HttpError(400, owned === 0 ? 'You do not own this stock' : `You only own ${owned}`);
  }

  if (owned === quantity) {
    await holding.deleteOne({ session });
  } else {
    // Selling a quarter of the shares removes a quarter of what they cost,
    // so the average price of the rest stays the same.
    holding.investedPaise -= Math.round((holding.investedPaise * quantity) / owned);
    holding.quantity -= quantity;
    await holding.save({ session });
  }

  return User.findOneAndUpdate(
    { _id: userId },
    { $inc: { cashPaise: pricePaise * quantity } },
    { session, returnDocument: 'after' },
  );
}

export function listOrders(userId) {
  return Order.find({ user: userId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(ORDER_LIST_LIMIT)
    .populate('stock');
}

export async function listHoldings(userId) {
  const holdings = await Holding.find({ user: userId }).populate('stock');
  return holdings.sort((a, b) => a.stock.symbol.localeCompare(b.stock.symbol));
}
