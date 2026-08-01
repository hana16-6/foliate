import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import CONFIG from './src/config/env.js';
import { UPLOADS_DIR, UPLOADS_ROUTE } from './src/config/paths.js';
import errorHandler from './src/middleware/error-handler.middleware.js';
import notFound from './src/middleware/not-found.middleware.js';
import routes from './src/routes/index.js';
import { ForbiddenError } from './src/utils/errors.utils.js';

const app = express();

// Behind a reverse proxy this makes req.ip and rate limiting see the real
// client address rather than the proxy's.
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

app.use(
  cors({
    origin(origin, callback) {
      // No origin: same-origin requests, curl, Postman.
      // Empty allow-list: development convenience, permits everything.
      if (!origin || CONFIG.ALLOWED_ORIGINS.length === 0) {
        return callback(null, true);
      }

      if (CONFIG.ALLOWED_ORIGINS.includes(origin)) {
        return callback(null, true);
      }

      return callback(new ForbiddenError(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (!CONFIG.IS_TEST) {
  app.use(morgan(CONFIG.IS_PRODUCTION ? 'combined' : 'dev'));
}

// Uploaded avatars. helmet's crossOriginResourcePolicy is set to
// 'cross-origin' above so the frontend on another port can display them.
app.use(
  UPLOADS_ROUTE,
  express.static(UPLOADS_DIR, {
    maxAge: '7d',
    // Filenames are random UUIDs, so a missing file is a 404, not a directory
    // listing or an index lookup.
    index: false,
    fallthrough: true,
  })
);

app.use('/api', routes);

// Order matters: unmatched routes become a 404, then everything funnels into
// the single error handler.
app.use(notFound);
app.use(errorHandler);

export default app;
