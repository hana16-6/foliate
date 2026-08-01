import CONFIG from '../config/env.js';

/**
 * Reads pagination out of a query object.
 *
 * Express 5 exposes `req.query` through a getter, so express-validator's
 * `.toInt()` sanitisers do not reliably survive to the controller. Validation
 * still rejects bad input; coercion happens here.
 *
 * @param {object} [query]
 * @returns {{ page: number, pageSize: number, skip: number }}
 */
function parsePagination(query = {}) {
  const rawPage = Number(query.page);
  const rawPageSize = Number(query.pageSize);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize >= 1
      ? Math.min(Math.floor(rawPageSize), CONFIG.MAX_PAGE_SIZE)
      : CONFIG.DEFAULT_PAGE_SIZE;

  return { page, pageSize, skip: (page - 1) * pageSize };
}

/**
 * Builds a Mongoose sort object from a whitelisted field name.
 *
 * @param {object} options
 * @param {string} [options.sortBy]
 * @param {string} [options.sortOrder] 'asc' | 'desc'
 * @param {string[]} options.allowedFields
 * @param {string} options.defaultField
 */
function parseSort({ sortBy, sortOrder, allowedFields, defaultField }) {
  const field = allowedFields.includes(sortBy) ? sortBy : defaultField;
  const direction = String(sortOrder).toLowerCase() === 'asc' ? 1 : -1;

  return { [field]: direction };
}

export { parsePagination, parseSort };
