import { pricesOf } from '../services/exchange.service.js';
import * as priceAlertService from '../services/priceAlert.service.js';

export const publicAlert = (alert) => ({
  id: alert.id,
  symbol: alert.stock.symbol,
  name: alert.stock.name,
  prices: pricesOf(alert.stock),
  exchange: alert.exchange,
  direction: alert.direction,
  pricePaise: alert.pricePaise,
  reachedAt: alert.reachedAt,
  reachedPaise: alert.reachedPaise,
  seen: alert.seen,
});

export async function addAlert(req, res) {
  const alert = await priceAlertService.addAlert(req.user.id, req.body);
  res.status(201).json({ alert: publicAlert(alert) });
}

export async function getAlerts(req, res) {
  const { watching, reached } = await priceAlertService.listAlerts(req.user.id);
  res.json({ watching: watching.map(publicAlert), reached: reached.map(publicAlert) });
}

export async function markSeen(req, res) {
  await priceAlertService.markSeen(req.user.id);
  res.status(204).end();
}

export async function deleteAlert(req, res) {
  await priceAlertService.deleteAlert(req.user.id, req.params.id);
  res.status(204).end();
}
