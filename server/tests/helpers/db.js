import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach } from 'vitest';

// Gives a test file its own temporary database, emptied before each test.
export function useDatabase() {
  let mongo;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    // Wait until rules such as "email must be unique" are in place.
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  });

  beforeEach(() => Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany())));

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
  });
}
