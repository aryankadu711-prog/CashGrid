import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middlewares/error.middleware.js';
import { serveFrontend } from './middlewares/serveFrontend.middleware.js';
import { accountRouter } from './routes/account.routes.js';
import { analyticsRouter } from './routes/analytics.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { chatRouter } from './routes/chat.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { holdingRouter, orderRouter } from './routes/order.routes.js';
import { priceAlertRouter } from './routes/priceAlert.routes.js';
import { stockRouter } from './routes/stock.routes.js';
import { watchlistRouter } from './routes/watchlist.routes.js';

// app.js builds the app and server.js starts it.
// Keeping them apart lets the tests use the app without opening a port.
export const app = express();

app.use(helmet()); // adds headers that tell browsers to block common attacks
app.use(express.json()); // turns JSON sent by the browser into req.body
app.use(cookieParser()); // turns the Cookie header into req.cookies

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/stocks', stockRouter);
app.use('/api/watchlist', watchlistRouter);
app.use('/api/orders', orderRouter);
app.use('/api/holdings', holdingRouter);
app.use('/api/alerts', priceAlertRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/account', accountRouter);
app.use('/api/chat', chatRouter);
app.use('/api', notFound); // an unknown /api address gets JSON, not a web page

if (env.isProduction) {
  app.use(serveFrontend(fileURLToPath(new URL('../../frontend/dist', import.meta.url))));
}

// These go last: they only run when nothing above has answered.
app.use(notFound);
app.use(errorHandler);
