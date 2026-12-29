import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// The one place that reads environment variables.
// The rest of the server imports settings from here.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().default(4000),
  MONGODB_URI: z.string('is missing').startsWith('mongodb', 'must start with mongodb'),
  RENDER: z.string().optional(), // Render sets this to 'true'
  JWT_SECRET: z.string('is missing').min(32, 'must be at least 32 characters'),
});

const result = schema.safeParse(process.env);

// Stop straight away with a clear message instead of failing later in a confusing way.
if (!result.success) {
  const problems = result.error.issues.map((issue) => `  ${issue.path[0]} ${issue.message}`);
  throw new Error(
    `Check backend/.env (see backend/.env.example):\n${problems.join('\n')}`,
  );
}

export const env = {
  isProduction: result.data.NODE_ENV === 'production',
  isTest: result.data.NODE_ENV === 'test',
  isRender: result.data.RENDER === 'true',
  port: result.data.PORT,
  mongoUri: result.data.MONGODB_URI,
  jwtSecret: result.data.JWT_SECRET,
};
