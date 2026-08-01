import { NotFoundError } from '../utils/errors.utils.js';

/**
 * Terminal route. Anything that reaches this point matched no route, so it
 * becomes a 404 in the standard envelope instead of Express's HTML page.
 */
function notFound(req, _res, next) {
  next(new NotFoundError(`Cannot ${req.method} ${req.originalUrl}`));
}

export default notFound;
