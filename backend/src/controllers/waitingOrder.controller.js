import { pricesOf } from '../services/exchange.service.js';
import * as waitingOrderService from '../services/waitingOrder.service.js';

export const publicWaitingOrder = (waiting) => ({
  id: waiting.id,
  symbol: waiting.stock.symbol,
  name: waiting.stock.name,
  prices: pricesOf(waiting.stock),
  exchange: waiting.exchange,
  side: waiting.side,
  kind: waiting.kind,
  quantity: waiting.quantity,
  pricePaise: waiting.pricePaise,
  stopPaise: waiting.stopPaise,
  targetPaise: waiting.targetPaise,
  isPair: Boolean(waiting.pair),
  status: waiting.status,
  reason: waiting.reason,
  filledPaise: waiting.filledPaise,
  closedAt: waiting.closedAt,
});

export async function placeWaitingOrder(req, res) {
  const waiting = await waitingOrderService.placeWaitingOrder(req.user.id, req.body);
  res.status(201).json({ waiting: publicWaitingOrder(waiting) });
}

export async function getWaitingOrders(req, res) {
  const { waiting, finished } = await waitingOrderService.listWaitingOrders(req.user.id);
  res.json({ waiting: waiting.map(publicWaitingOrder), finished: finished.map(publicWaitingOrder) });
}

export async function cancelWaitingOrder(req, res) {
  await waitingOrderService.cancelWaitingOrder(req.user.id, req.params.id);
  res.status(204).end();
}
