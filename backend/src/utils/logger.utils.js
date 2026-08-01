import CONFIG from '../config/env.js';

/**
 * A deliberately tiny console wrapper. Request logging is handled by morgan;
 * this covers lifecycle and error output only. Swap in pino or winston here if
 * structured logs are ever needed — nothing else imports `console` directly.
 */

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };

const activeLevel = CONFIG.IS_TEST ? LEVELS.error : LEVELS.debug;

function timestamp() {
  return new Date().toISOString();
}

function log(level, method, args) {
  if (LEVELS[level] > activeLevel) {
    return;
  }

  console[method](`[${timestamp()}] ${level.toUpperCase()}:`, ...args);
}

const logger = {
  error: (...args) => log('error', 'error', args),
  warn: (...args) => log('warn', 'warn', args),
  info: (...args) => log('info', 'log', args),
  debug: (...args) => log('debug', 'log', args),
};

export default logger;
