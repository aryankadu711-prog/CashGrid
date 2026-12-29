import cookieParser from 'cookie-parser';
import { Server } from 'socket.io';
import { readSession } from '../middlewares/auth.middleware.js';
import { pricesOf } from './exchange.service.js';
import { movePrices } from './price.service.js';

// With normal requests, the browser asks and the server answers. Socket.IO keeps a
// connection open instead, so the server can send new prices without being asked.
export function startPriceFeed(httpServer, { everyMs = 3000 } = {}) {
  const io = new Server(httpServer, { serveClient: false });

  // Only logged-in users may connect. The browser sends the same login cookie as always.
  io.engine.use(cookieParser());
  io.use((socket, next) => {
    try {
      readSession(socket.request.cookies);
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
