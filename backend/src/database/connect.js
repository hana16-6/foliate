import mongoose from 'mongoose';

import CONFIG from '../config/env.js';
import logger from '../utils/logger.utils.js';

// Reject query filters containing paths that are not in the schema, rather
// than silently matching every document.
mongoose.set('strictQuery', 'throw');

let connectionPromise = null;

function registerConnectionListeners() {
  const { connection } = mongoose;

  connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  connection.on('reconnected', () => logger.info('MongoDB reconnected'));
  connection.on('error', (error) => logger.error('MongoDB connection error', error));
}

/**
 * Opens the shared Mongoose connection. Safe to call more than once — the
 * in-flight promise is reused so parallel callers share a single connection.
 *
 * @returns {Promise<typeof mongoose>}
 */
async function connectDatabase() {
  if (connectionPromise) {
    return connectionPromise;
  }

  registerConnectionListeners();

  connectionPromise = mongoose
    .connect(CONFIG.MONGODB_URI, {
      serverSelectionTimeoutMS: 10_000,
      // Index builds are convenient in development but a foot-gun against a
      // populated production collection.
      autoIndex: !CONFIG.IS_PRODUCTION,
    })
    .then((instance) => {
      logger.info(`MongoDB connected → ${instance.connection.name}`);
      return instance;
    })
    .catch((error) => {
      // Clear the memo so a caller can retry instead of re-awaiting a
      // permanently rejected promise.
      connectionPromise = null;
      throw error;
    });

  return connectionPromise;
}

/** Closes the connection. Used by the seed script and graceful shutdown. */
async function disconnectDatabase() {
  connectionPromise = null;
  await mongoose.disconnect();
  logger.info('MongoDB connection closed');
}

export { connectDatabase, disconnectDatabase };
