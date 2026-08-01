import mongoose from 'mongoose';

import CONFIG from '../config/env.js';
import { sendSuccess } from '../utils/response.utils.js';

const CONNECTION_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

/** GET /api/health */
async function health(_req, res) {
  return sendSuccess(res, {
    data: {
      status: 'ok',
      environment: CONFIG.NODE_ENV,
      uptime: Math.round(process.uptime()),
      database: CONNECTION_STATES[mongoose.connection.readyState] ?? 'unknown',
      timestamp: new Date().toISOString(),
    },
  });
}

export default { health };
