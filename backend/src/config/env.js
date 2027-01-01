import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// The one place that reads environment variables.
// The rest of the server imports settings from here.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

// Empty counts as missing, because Render and .env files can hold empty values.
const optional = (rule) => z.preprocess((value) => value || undefined, rule.optional());

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().default(4000),
  MONGODB_URI: z.string('is missing').startsWith('mongodb', 'must start with mongodb'),
  RENDER: z.string().optional(), // Render sets this to 'true'
  JWT_SECRET: z.string('is missing').min(32, 'must be at least 32 characters'),
  // CashGrid takes no real money, so it refuses Razorpay's live keys.
  RAZORPAY_KEY_ID: optional(z.string().startsWith('rzp_test_', 'must be a test key, which starts with rzp_test_')),
  RAZORPAY_KEY_SECRET: optional(z.string()),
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
  razorpayKeyId: result.data.RAZORPAY_KEY_ID,
  razorpayKeySecret: result.data.RAZORPAY_KEY_SECRET,
};
