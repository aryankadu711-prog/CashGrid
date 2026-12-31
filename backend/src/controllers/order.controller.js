import { pricesOf } from '../services/exchange.service.js';
import * as orderService from '../services/order.service.js';

const publicOrder = (order) => ({
  id: order.id,
  symbol: order.stock.symbol,
  exchange: order.exchange,
  side: order.side,
  quantity: order.quantity,
  pricePaise: order.pricePaise,
  createdAt: order.createdAt,
});

export async function placeOrder(req, res) {
  const { order, cashPaise } = await orderService.placeOrder(req.user.id, req.body);
  res.status(201).json({ order: publicOrder(order), cashPaise });
}

export async function getOrders(req, res) {
  const orders = await orderService.listOrders(req.user.id);
  res.json({ orders: orders.map(publicOrder), limit: orderService.ORDER_LIST_LIMIT });
}

export async function getHoldings(req, res) {
  const holdings = await orderService.listHoldings(req.user.id);
  res.json({
    holdings: holdings.map(({ stock, quantity, investedPaise }) => ({
      symbol: stock.symbol,
      name: stock.name,
      sector: stock.sector,
      prices: pricesOf(stock),
      quantity,
      investedPaise,
    })),
  });
}
