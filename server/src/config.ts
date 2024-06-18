import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve repository root whether running from server/src (tsx) or server/dist/server/src (node)
const isCompiled = __dirname.includes(`${path.sep}dist${path.sep}`);
const PROJECT_ROOT = isCompiled
  ? path.resolve(__dirname, '../../../..')
  : path.resolve(__dirname, '../..');

export const CONFIG = {
  PORT: Number(process.env.PORT ?? 3001),
  HOST: process.env.HOST ?? '0.0.0.0',
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PROJECT_ROOT,
  DB_PATH: process.env.DB_PATH ?? path.resolve(PROJECT_ROOT, 'server/data/redorblue.sqlite'),
  CLIENT_DIST_PATH: path.resolve(PROJECT_ROOT, 'client/dist'),
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? true,
} as const;
