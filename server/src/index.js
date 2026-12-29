import mongoose from 'mongoose';
import { app } from './app.js';
import { env } from './config/env.js';
import { startPriceFeed } from './live/priceFeed.js';
import { fillPriceHistory } from './services/price.service.js';
import { addMissingStocks } from './services/stock.service.js';

// Connect to the database first, so the server never accepts requests it can't answer.
try {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10_000 });
} catch (error) {
  console.error(`Could not connect to the database: ${error.message}`);
  console.error('Check MONGODB_URI, and that Atlas allows this IP address under Network Access.');
  process.exit(1);
}
console.log(`Connected to database "${mongoose.connection.name}"`);
await addMissingStocks();
await fillPriceHistory();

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
