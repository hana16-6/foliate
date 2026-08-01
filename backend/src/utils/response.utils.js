import { HTTP_STATUS } from '../config/constants.js';

/**
 * Every response leaves through one of these helpers, so the envelope stays
 * identical across the whole API.
 *
 *   success  → { success: true,  message?, data }
 *   list     → { success: true,  message?, data: [...], meta: {...} }
 *   failure  → { success: false, message, errors: [] }
 */

/**
 * @param {import('express').Response} res
 * @param {object} options
 * @param {*} [options.data]
 * @param {string} [options.message]
 * @param {number} [options.statusCode]
 */
function sendSuccess(res, { data = null, message, statusCode = HTTP_STATUS.OK } = {}) {
  return res.status(statusCode).json({ success: true, message, data });
}

/**
 * @param {import('express').Response} res
 * @param {object} options
 * @param {Array} options.data Page of records.
 * @param {number} options.total Matching records across all pages.
 * @param {number} options.page 1-based page number.
 * @param {number} options.pageSize
 * @param {string} [options.message]
 */
function sendPaginated(res, { data, total, page, pageSize, message }) {
  const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 0;

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message,
    data,
    meta: {
      total,
      page,
      pageSize,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  });
}

/**
 * @param {import('express').Response} res
 * @param {object} options
 * @param {string} options.message
 * @param {number} [options.statusCode]
 * @param {Array<{ field?: string, message: string }>} [options.errors]
 * @param {string} [options.stack] Development only.
 */
function sendError(
  res,
  { message, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, errors = [], stack }
) {
  const payload = { success: false, message, errors };

  if (stack) {
    payload.stack = stack;
  }

  return res.status(statusCode).json(payload);
}

export { sendError, sendPaginated, sendSuccess };
