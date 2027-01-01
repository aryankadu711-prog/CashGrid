import cookieParser from 'cookie-parser';
import { Server } from 'socket.io';
import { publicAlert } from '../controllers/priceAlert.controller.js';
import { publicWaitingOrder } from '../controllers/waitingOrder.controller.js';
import { findUser } from '../middlewares/auth.middleware.js';
import { pricesOf } from './exchange.service.js';
import { movePrices } from './price.service.js';
import { checkAlerts } from './priceAlert.service.js';
import { fillWaitingOrders } from './waitingOrder.service.js';

// With normal requests, the browser asks and the server answers. Socket.IO keeps a
// connection open instead, so the server can send new prices without being asked.
export function startPriceFeed(httpServer, { everyMs = 3000 } = {}) {
  const io = new Server(httpServer, { serveClient: false });

  // Only logged-in users may connect. The browser sends the same login cookie as always.
  io.engine.use(cookieParser());
  io.use(async (socket, next) => {
    try {
      const user = await findUser(socket.request.cookies);
      socket.join(user.id); // a room with this user's tabs and devices, for private messages
      next();
    } catch {
      next(new Error('Please log in'));
    }
  });

  let timer;
  let stopped = false;

  // Each round starts after the last one has finished, so rounds never overlap.
  async function round() {
    try {
      // Prices rest while nobody is watching, which saves work for the free database.
      if (io.of('/').sockets.size > 0) {
        const moved = await movePrices();
        io.emit('prices', moved.map((stock) => ({ symbol: stock.symbol, prices: pricesOf(stock) })));

        // Some waiting orders may have reached their price. Tell only their owners.
        for (const { waiting, cashPaise } of await fillWaitingOrders(moved)) {
          io.to(String(waiting.user)).emit('orderClosed', { waiting: publicWaitingOrder(waiting), cashPaise });
        }
        for (const alert of await checkAlerts(moved)) {
          io.to(String(alert.user)).emit('alertReached', { alert: publicAlert(alert) });
        }
      }
    } catch (error) {
      console.error('Could not update prices:', error.message);
    }
    if (!stopped) timer = setTimeout(round, everyMs);
  }
  timer = setTimeout(round, everyMs);

  return {
    async stop() {
      stopped = true;
      clearTimeout(timer);
      await io.close();
    },
  };
}
