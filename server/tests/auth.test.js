import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init(); // wait until the unique email rule is in place
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(() => User.deleteMany());

const asha = { name: 'Asha', email: 'asha@example.com', password: 'correct horse' };
const signUp = (body = asha, agent = request(app)) => agent.post('/api/auth/signup').send(body);
const logIn = (body) => request(app).post('/api/auth/login').send(body);

describe('sign up', () => {
  it('creates a user with ₹1,00,000 and logs them in', async () => {
    const agent = request.agent(app); // an agent keeps cookies, like a browser
    const res = await signUp(asha, agent);

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Asha',
      email: 'asha@example.com',
      cashPaise: 1_00_00_000,
    });

    const me = await agent.get('/api/auth/me');
    expect(me.body.user.email).toBe('asha@example.com');
  });

  it('stores a hash and never the password', async () => {
    await signUp();
    const user = await User.findOne().select('+passwordHash');

    expect(user.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(JSON.stringify(user)).not.toContain(asha.password);
  });

  it('refuses an email that is already used, in any letter case', async () => {
    await signUp();
    const res = await signUp({ ...asha, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(await User.countDocuments()).toBe(1);
  });

  it('explains what is wrong with each field', async () => {
    const res = await signUp({ name: ' ', email: 'nope', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual({
      name: 'Enter your name',
      email: 'Enter a valid email',
      password: 'Use at least 8 characters',
    });
  });

  it('answers a request with no body with a 400', async () => {
    const res = await request(app).post('/api/auth/signup');
    expect(res.status).toBe(400);
  });

  it('ignores a starting balance sent by the browser', async () => {
    const res = await signUp({ ...asha, cashPaise: 999_999_999 });
    expect(res.body.user.cashPaise).toBe(1_00_00_000);
  });
});

describe('log in', () => {
  it('accepts the right password and sets a cookie JavaScript cannot read', async () => {
    await signUp();
    const res = await logIn({ email: asha.email, password: asha.password });

    expect(res.status).toBe(200);
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Lax/);
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await signUp();
    const wrongPassword = await logIn({ email: asha.email, password: 'wrong' });
    const unknownEmail = await logIn({ email: 'nobody@example.com', password: 'wrong' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('refuses a database query sent in place of an email', async () => {
    await signUp();
    const res = await logIn({ email: { $ne: null }, password: asha.password });
    expect(res.status).toBe(400);
  });
});

describe('staying logged in', () => {
  const me = (cookie) => request(app).get('/api/auth/me').set('Cookie', cookie);

  it('refuses a visitor who is not logged in', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('refuses a token signed with a different secret', async () => {
    const { body } = await signUp();
    const forged = jwt.sign({ sub: body.user.id }, 'some-other-secret-some-other-secret');
    expect((await me(`cashgrid_session=${forged}`)).status).toBe(401);
  });

  it('refuses a deleted user', async () => {
    const res = await signUp();
    await User.deleteMany();
    expect((await me(res.headers['set-cookie'])).status).toBe(401);
  });

  it('forgets the user after logging out', async () => {
    const agent = request.agent(app);
    await signUp(asha, agent);

    expect((await agent.post('/api/auth/logout')).status).toBe(204);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});
