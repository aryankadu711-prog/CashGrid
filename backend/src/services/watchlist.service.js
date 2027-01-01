import { HttpError } from '../middlewares/error.middleware.js';
import { Watchlist } from '../models/watchlist.model.js';
import { findStock } from './stock.service.js';

const FIRST_NAMES = ['List 1', 'List 2', 'List 3', 'List 4', 'List 5'];
const DUPLICATE_KEY = 11000; // MongoDB's error number when a unique value already exists

// Makes the five lists the first time. Someone with an old watchlist finds it in the first list.
async function makeLists(userId) {
  const lists = FIRST_NAMES.map((name, i) => ({ name, stocks: i === 0 ? { $ifNull: ['$stocks', []] } : [] }));
  try {
    // The square brackets let the update read a value of the document itself, here $stocks.
    // upsert creates the document when there is none.
    await Watchlist.updateOne({ user: userId, 'lists.0': { $exists: false } }, [{ $set: { lists } }], {
      upsert: true,
      updatePipeline: true,
    });
  } catch (error) {
    // The lists exist already, because another request made them a moment ago.
    if (error.code !== DUPLICATE_KEY) throw error;
  }
}

async function loadLists(userId) {
  // populate swaps each stock id for the stock itself
  const find = () => Watchlist.findOne({ user: userId }).populate('lists.stocks', 'symbol');
  let watchlist = await find();
  if (!watchlist?.lists.length) {
    await makeLists(userId);
    watchlist = await find();
  }
  return watchlist.lists;
}

// The address holds 1 to 5, and the array counts from 0. Gives the place in the array.
function findPlace(number) {
  const place = FIRST_NAMES.findIndex((_, i) => String(i + 1) === number);
  if (place === -1) throw new HttpError(404, 'Watchlist not found');
  return place;
}

// The path of the stocks inside the document, for one list or for 'all' of them.
function stockPaths(number) {
  const places = number === 'all' ? [...FIRST_NAMES.keys()] : [findPlace(number)];
  return places.map((place) => `lists.${place}.stocks`);
}

// Gives [{ number: 1, name: 'Banks', symbols: ['SBIN'] }, …], always five.
export async function getLists(userId) {
  const lists = await loadLists(userId);
  return lists.map(({ name, stocks }, i) => ({ number: i + 1, name, symbols: stocks.map((stock) => stock.symbol) }));
}

export async function renameList(userId, number, name) {
  const place = findPlace(number);
  const lists = await loadLists(userId);
  if (lists.some((list, i) => i !== place && list.name.toLowerCase() === name.toLowerCase())) {
    throw new HttpError(400, 'Please check the form', { name: 'Another list has this name' });
  }
  await Watchlist.updateOne({ user: userId }, { $set: { [`lists.${place}.name`]: name } });
}

// number is 1 to 5, or 'all'.
export async function addStock(userId, number, symbol) {
  const paths = stockPaths(number);
  const stock = await findStock(symbol);
  await loadLists(userId); // makes the lists if this is the first time
  // $addToSet skips a stock that is already there.
  await Watchlist.updateOne({ user: userId }, { $addToSet: Object.fromEntries(paths.map((path) => [path, stock._id])) });
}

export async function removeStock(userId, number, symbol) {
  const paths = stockPaths(number);
  const stock = await findStock(symbol);
  await loadLists(userId);
  await Watchlist.updateOne({ user: userId }, { $pull: Object.fromEntries(paths.map((path) => [path, stock._id])) });
}
