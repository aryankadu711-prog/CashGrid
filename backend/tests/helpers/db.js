import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { app } from '../../src/app.js';

// Gives a test file its own temporary database, emptied before each test.
export function useDatabase() {
  let mongo;

  beforeAll(async () => {
    // A replica set, like Atlas uses, because transactions don't work without one.
    mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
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

// Signs up a user and returns an agent, which keeps the login cookie like a browser.
export async function newUser(name) {
  const agent = request.agent(app);
  await agent
    .post('/api/auth/signup')
    .send({ name, email: `${name}@example.com`, password: 'correct horse' });
  return agent;
}
