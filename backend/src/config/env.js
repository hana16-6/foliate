import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_VARS = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];

/**
 * Fail fast: a misconfigured server should never reach the "listening" log
 * line, because the failure would otherwise surface as a 500 on the first
 * request that happens to need the missing value.
 */
function assertRequiredVars() {
  const missing = REQUIRED_VARS.filter((key) => !process.env[key]?.trim());

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Copy .env.example to .env and fill them in.'
    );
  }
}

function readNumber(key, fallback) {
  const raw = process.env[key];

  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }

  const parsed = Number(raw);

  if (!Number.isFinite(parsed)) {
    throw new Error(`Environment variable ${key} must be a number, received "${raw}".`);
  }

  return parsed;
}

function readList(key) {
  return (process.env[key] ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const PASSWORD_PLACEHOLDER = '<DATABASE_PASSWORD>';

/**
 * Atlas hands out connection strings containing a `<DATABASE_PASSWORD>`
 * placeholder. Keeping the password in its own variable avoids a second copy
 * of the credential and, more importantly, URL-encodes it — an unescaped `@`
 * or `/` in a password silently breaks the URI parser.
 */
function resolveMongoUri() {
  const uri = process.env.MONGODB_URI.trim();

  if (!uri.includes(PASSWORD_PLACEHOLDER)) {
    return uri;
  }

  const password = process.env.DATABASE_PASSWORD?.trim();

  if (!password) {
    throw new Error(
      `MONGODB_URI contains ${PASSWORD_PLACEHOLDER} but DATABASE_PASSWORD is not set.`
    );
  }

  return uri.replace(PASSWORD_PLACEHOLDER, encodeURIComponent(password));
}

assertRequiredVars();

const NODE_ENV = process.env.NODE_ENV ?? 'development';

const CONFIG = Object.freeze({
  NODE_ENV,
  IS_PRODUCTION: NODE_ENV === 'production',
  IS_TEST: NODE_ENV === 'test',
  PORT: readNumber('PORT', 5000),

  MONGODB_URI: resolveMongoUri(),

  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',

  // An empty list means "allow any origin" — intended for local development.
  ALLOWED_ORIGINS: readList('ALLOWED_ORIGINS'),
  BCRYPT_SALT_ROUNDS: readNumber('BCRYPT_SALT_ROUNDS', 10),

  DEFAULT_PAGE_SIZE: readNumber('DEFAULT_PAGE_SIZE', 10),
  MAX_PAGE_SIZE: readNumber('MAX_PAGE_SIZE', 100),
  MAX_TREE_DEPTH: readNumber('MAX_TREE_DEPTH', 10),
});

export default CONFIG;
