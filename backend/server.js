import app from './app.js';
import CONFIG from './src/config/env.js';
import { connectDatabase, disconnectDatabase } from './src/database/connect.js';
import logger from './src/utils/logger.utils.js';

let server;

async function shutdown(reason) {
  logger.info(`Shutting down (${reason})`);

  // Stop accepting connections before closing the database, so no in-flight
  // request finds the connection gone underneath it.
  await new Promise((resolve) => (server ? server.close(resolve) : resolve()));
  await disconnectDatabase();

  process.exit(0);
}

async function start() {
  // Connect first: booting a server that cannot reach its database only turns
  // a startup failure into a stream of 500s.
  await connectDatabase();

  server = app.listen(CONFIG.PORT, () => {
    logger.info(`API listening on http://localhost:${CONFIG.PORT}/api (${CONFIG.NODE_ENV})`);
  });
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    shutdown(signal).catch((error) => {
      logger.error('Error during shutdown', error);
      process.exit(1);
    });
  });
}

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', reason);
});

start().catch((error) => {
  logger.error('Failed to start the server', error);
  process.exit(1);
});
