import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { serveFrontend } from '../src/middlewares/serveFrontend.middleware.js';

const app = express();
let folder;

beforeAll(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'cashgrid-'));
  await mkdir(path.join(folder, 'assets'));
  await writeFile(path.join(folder, 'index.html'), '<title>CashGrid</title>');
  await writeFile(path.join(folder, 'assets', 'app-123.js'), 'run()');
  app.use(serveFrontend(folder));
});

afterAll(() => rm(folder, { recursive: true }));

it.each(['/', '/dashboard'])('sends the React app for %s', async (url) => {
  const res = await request(app).get(url);
  expect(res.status).toBe(200);
  expect(res.text).toContain('CashGrid');
  expect(res.headers['cache-control']).not.toContain('immutable');
});

it('lets browsers keep built files', async () => {
  const res = await request(app).get('/assets/app-123.js');
  expect(res.headers['cache-control']).toBe('public, max-age=31536000, immutable');
});

it('answers a missing built file with a 404, not a page', async () => {
  const res = await request(app).get('/assets/old-456.js');
  expect(res.status).toBe(404);
});
