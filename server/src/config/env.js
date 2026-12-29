import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The one place that reads environment variables.
// The rest of the server imports settings from here.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url));

// .env is optional: the values below work without it.
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const env = {
  port: Number(process.env.PORT) || 4000,
};
