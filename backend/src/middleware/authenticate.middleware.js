import { User } from '../models/index.js';
import { extractBearerToken, verifyAccessToken } from '../services/token.service.js';
import { UnauthorizedError } from '../utils/errors.utils.js';

/**
 * Requires a valid access token and attaches the current user to `req.user`.
 *
 * The user is re-read from the database on every request rather than trusted
 * from the token payload, so a deleted account stops working immediately
 * instead of at token expiry.
 */
async function authenticate(req, _res, next) {
  const token = extractBearerToken(req.headers.authorization);

  if (!token) {
    return next(new UnauthorizedError('Authentication required'));
  }

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub);

  if (!user) {
    return next(new UnauthorizedError('The account for this token no longer exists'));
  }

  req.user = user;
  return next();
}

/**
 * Attaches `req.user` when a valid token is present, but never rejects.
 * Used by endpoints that are readable anonymously yet richer when signed in.
 */
async function optionalAuthenticate(req, _res, next) {
  const token = extractBearerToken(req.headers.authorization);

  if (!token) {
    return next();
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = (await User.findById(payload.sub)) ?? undefined;
  } catch {
    // A bad token is treated as "not signed in" on these routes.
  }

  return next();
}

export { authenticate, optionalAuthenticate };
export default authenticate;
