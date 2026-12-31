import mongoose from 'mongoose';
import { app } from './src/app.js';
import { env } from './src/config/env.js';
import { connectDB } from './src/db/db.js';
import { fillDailyPrices } from './src/services/dailyPrice.service.js';
import { fillPriceHistory } from './src/services/price.service.js';
import { startPriceFeed } from './src/services/priceFeed.service.js';
import { addMissingStocks } from './src/services/stock.service.js';

// Connect to the database first, so the server never accepts requests it can't answer.
await connectDB();
await addMissingStocks();
await fillPriceHistory();
await fillDailyPrices();

const server = app.listen(env.port, (error) => {
  if (error) throw error;
  console.log(`Server running at http://localhost:${env.port}`);
});

const priceFeed = startPriceFeed(server);

// The host sends SIGTERM before it replaces the server with a new version.
// Finish the requests in progress, then stop.
process.on('SIGTERM', async () => {
  await priceFeed.stop(); // also closes the server
  await mongoose.disconnect();
  process.exit(0);
});
