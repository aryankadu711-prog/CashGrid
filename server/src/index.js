import mongoose from 'mongoose';
import { app } from './app.js';
import { env } from './config/env.js';

// Connect to the database first, so the server never accepts requests it can't answer.
await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10_000 });
console.log(`Connected to database "${mongoose.connection.name}"`);

app.listen(env.port, (error) => {
  if (error) throw error;
  console.log(`Server running at http://localhost:${env.port}`);
});
