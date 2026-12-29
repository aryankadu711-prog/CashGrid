import mongoose from 'mongoose';
import { env } from '../config/env.js';

// Connects to MongoDB, or stops the server with a clear message.
export async function connectDB() {
  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10_000 });
  } catch (error) {
    console.error(`Could not connect to the database: ${error.message}`);
    console.error('Check MONGODB_URI, and that Atlas allows this IP address under Network Access.');
    process.exit(1);
  }
  console.log(`Connected to database "${mongoose.connection.name}"`);
}
