import mongoose from 'mongoose';
import { HttpError } from '../middlewares/error.middleware.js';
import { Holding } from '../models/holding.model.js';
import { Stock } from '../models/stock.model.js';
import { User } from '../models/user.model.js';
import { WaitingOrder } from '../models/waitingOrder.model.js';
import { pricesOf } from './exchange.service.js';
import { checkExits, runTrade, saveExits } from './order.service.js';

const MOST_WAITING = 50; // for each user
const FINISHED_SHOWN = 20;

// Is this the price that the order waits for? Only selling for more waits for a rise.
export function isReached({ side, kind, pricePaise }, nowPaise) {
  return side === 'SELL' && kind === 'LIMIT' ? nowPaise >= pricePaise : nowPaise <= pricePaise;
}

// Saves an order for later. Cash and shares are checked now, so that a mistake shows straight
// away, and again when the price gets there, because the user can trade in the meantime.
export async function placeWaitingOrder(userId, form) {
  const { symbol, exchange, side, kind, quantity, pricePaise, stopPaise, targetPaise } = form;
  const stock = await Stock.findOne({ symbol });
  if (!stock) throw new HttpError(404, 'Stock not found');

  if (side === 'BUY') {
    if (kind === 'STOP') throw new HttpError(400, 'A stop-loss can only sell');
    checkExits(form, pricePaise);
    const user = await User.findById(userId);
    if (user.cashPaise < quantity * pricePaise) {
      throw new HttpError(400, 'You do not have enough cash for this order');
    }
  } else {
    const holding = await Holding.findOne({ user: userId, stock: stock._id });
    const owned = holding?.quantity ?? 0;
    if (owned < quantity) {
      throw new HttpError(400, owned === 0 ? 'You do not own this stock' : `You only own ${owned}`);
    }
    if (kind === 'STOP' && pricePaise >= pricesOf(stock)[exchange].pricePaise) {
      throw new HttpError(400, 'Please check the form', { pricePaise: 'A stop-loss must be below the price now' });
    }
  }

  if ((await WaitingOrder.countDocuments({ user: userId, status: 'WAITING' })) >= MOST_WAITING) {
    throw new HttpError(400, `You can have ${MOST_WAITING} waiting orders. Cancel one first.`);
  }

  const waiting = await WaitingOrder.create({
    user: userId,
    stock: stock._id,
    exchange,
    side,
    kind,
    quantity,
    pricePaise,
    ...(side === 'BUY' && { stopPaise, targetPaise }),
  });
  waiting.stock = stock;
  return waiting;
}

// The waiting ones, newest first, and the last few that are finished.
export async function listWaitingOrders(userId) {
  const [waiting, finished] = await Promise.all([
    WaitingOrder.find({ user: userId, status: 'WAITING' }).sort({ createdAt: -1, _id: -1 }).populate('stock'),
    WaitingOrder.find({ user: userId, status: { $ne: 'WAITING' } })
      .sort({ closedAt: -1, _id: -1 })
      .limit(FINISHED_SHOWN)
      .populate('stock'),
  ]);
  return { waiting, finished };
}

export async function cancelWaitingOrder(userId, id) {
  const cancelled =
    mongoose.isValidObjectId(id) &&
    (await WaitingOrder.findOneAndUpdate(
      { _id: id, user: userId, status: 'WAITING' },
      { status: 'CANCELLED', reason: 'You cancelled it', closedAt: new Date() },
    ));
  if (!cancelled) throw new HttpError(404, 'This order is not waiting any more');
}

// Buys or sells for one waiting order. Everything happens in one transaction, and the first
// step changes the status, so two servers can never fill the same order twice.
function fill(id) {
  return mongoose.connection.withSession((session) =>
    session.withTransaction(async () => {
      const waiting = await WaitingOrder.findOne({ _id: id, status: 'WAITING' }).session(session);
      if (!waiting) return null; // cancelled, or already filled

      const stock = await Stock.findById(waiting.stock).session(session);
      const { pricePaise } = pricesOf(stock)[waiting.exchange];
      if (!isReached(waiting, pricePaise)) return null; // the price has moved away again

      waiting.set({ status: 'DONE', filledPaise: pricePaise, closedAt: new Date() });
      await waiting.save({ session });

      const { user: userId, exchange, side, quantity, pair } = waiting;
      const { user } = await runTrade({ userId, stock, exchange, side, quantity, session });
      if (side === 'BUY') await saveExits(waiting, { userId, stock, exchange, quantity, session });
      if (pair) {
        await WaitingOrder.updateMany(
          { pair, status: 'WAITING' },
          { status: 'CANCELLED', reason: 'The other order of this pair went through', closedAt: new Date() },
          { session },
        );
      }

      waiting.stock = stock;
      return { waiting, cashPaise: user.cashPaise };
    }),
  );
}

// Runs after every price change. moved is the answer of movePrices().
// Returns the orders that went through or failed: [{ waiting, cashPaise }, …].
export async function fillWaitingOrders(moved) {
  const prices = Object.fromEntries(moved.map((stock) => [stock.symbol, pricesOf(stock)]));
  const all = await WaitingOrder.find({ status: 'WAITING' }).sort({ createdAt: 1, _id: 1 }).populate('stock');
  const reached = all.filter((waiting) => {
    const price = prices[waiting.stock.symbol]?.[waiting.exchange].pricePaise;
    return price && isReached(waiting, price);
  });

  const closed = [];
  for (const { id } of reached) {
    try {
      const result = await fill(id);
      if (result) closed.push(result);
    } catch (error) {
      if (!(error instanceof HttpError)) {
        console.error('Could not fill a waiting order:', error.message); // the next round tries again
        continue;
      }
      // Such as too little cash. The transaction has undone everything, so only save why.
      const failed = await WaitingOrder.findOneAndUpdate(
        { _id: id, status: 'WAITING' },
        { status: 'FAILED', reason: error.message, closedAt: new Date() },
        { returnDocument: 'after' },
      ).populate('stock');
      if (failed) closed.push({ waiting: failed });
    }
  }
  return closed;
}
