import * as watchlistService from '../services/watchlist.service.js';

// The user always comes from the login cookie (req.user), never from the URL,
// so nobody can open or change another person's watchlists.

export async function getWatchlists(req, res) {
  res.json({ lists: await watchlistService.getLists(req.user.id) });
}

export async function renameWatchlist(req, res) {
  await watchlistService.renameList(req.user.id, req.params.number, req.body.name);
  res.status(204).end();
}

export async function addToWatchlist(req, res) {
  await watchlistService.addStock(req.user.id, req.params.number, req.params.symbol);
  res.status(204).end();
}

export async function removeFromWatchlist(req, res) {
  await watchlistService.removeStock(req.user.id, req.params.number, req.params.symbol);
  res.status(204).end();
}
