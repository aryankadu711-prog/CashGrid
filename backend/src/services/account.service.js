import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { HttpError } from '../middlewares/error.middleware.js';
import { Holding } from '../models/holding.model.js';
import { Order } from '../models/order.model.js';
import { STARTING_CASH_PAISE, User } from '../models/user.model.js';
import { WaitingOrder } from '../models/waitingOrder.model.js';
import { replay } from './analytics.service.js';
import { HASH_ROUNDS } from './auth.service.js';
import { indianDay } from './dailyPrice.service.js';

// Every order of a user, oldest first, with its stock.
const findOrders = (userId) => Order.find({ user: userId }).sort({ createdAt: 1, _id: 1 }).populate('stock').lean();

// The profit of each sale. With no prices to look up, one day is enough for all orders.
const findSales = (orders) => replay(orders, [{ day: indianDay(Date.now()), prices: {} }], 0).sales;

const countDifferent = (list) => new Set(list).size;

// The goals on the Account page. count is how far the user is, and goal is where the badge is won.
// To add a badge, add a line here.
export function makeBadges({ orders, sales, sectors }) {
  const wins = sales.filter((sale) => sale.profitPaise > 0).length;
  const exchanges = countDifferent(orders.map((order) => order.exchange ?? 'NSE'));
  return [
    { name: 'First step', text: 'Place your first order', count: orders.length, goal: 1 },
    { name: 'First win', text: 'Sell a stock for a profit', count: wins, goal: 1 },
    { name: 'Two markets', text: 'Trade on both NSE and BSE', count: exchanges, goal: 2 },
    { name: 'Well spread', text: 'Own stocks in 3 sectors', count: sectors, goal: 3 },
    { name: 'Sharp eye', text: 'Make 5 sales with a profit', count: wins, goal: 5 },
    { name: 'Regular', text: 'Place 25 orders', count: orders.length, goal: 25 },
  ];
}

export async function getAccount(user) {
  const [orders, holdings] = await Promise.all([
    findOrders(user.id),
    Holding.find({ user: user.id }).populate('stock').lean(),
  ]);

  return {
    memberId: `CG${user.id.slice(-6).toUpperCase()}`, // a short name for the account, not a secret
    memberSince: user.createdAt,
    badges: makeBadges({
      orders,
      sales: findSales(orders),
      sectors: countDifferent(holdings.map(({ stock }) => stock.sector)),
    }),
  };
}

export async function changeName(user, name) {
  user.name = name;
  return user.save();
}

// Asks for the current password too, so that someone who finds an open laptop
// can't take over the account.
export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'Please check the form', { currentPassword: 'This is not your current password' });
  }

  user.passwordHash = await bcrypt.hash(newPassword, HASH_ROUNDS);
  user.passwordChangedAt = new Date(); // requireAuth refuses logins from before this moment
  return user.save();
}

// Back to the first day: no stocks, no orders and the starting cash. The watchlist and alerts stay.
// A transaction does all three or none, and waits for a trade that is happening right now.
export function startAgain(userId, cashPaise = STARTING_CASH_PAISE) {
  return mongoose.connection.withSession((session) =>
    session.withTransaction(async () => {
      const user = await User.findByIdAndUpdate(
        userId,
        { cashPaise },
        { session, returnDocument: 'after' },
      );
      await Holding.deleteMany({ user: userId }, { session });
      await Order.deleteMany({ user: userId }, { session });
      await WaitingOrder.deleteMany({ user: userId }, { session });
      return user;
    }),
  );
}
