import jwt from 'jsonwebtoken';

import { TOKEN_TYPES } from '../config/constants.js';
import CONFIG from '../config/env.js';
import { UnauthorizedError } from '../utils/errors.utils.js';

/**
 * Access and refresh tokens are signed with different secrets *and* carry a
 * `type` claim. Either check alone would be enough; together they make it
 * impossible to replay a long-lived refresh token as an access token.
 */

function sign(payload, { secret, expiresIn, type }) {
  return jwt.sign({ ...payload, type }, secret, { expiresIn });
}

function verify(token, { secret, type }) {
  let decoded;

  try {
    decoded = jwt.verify(token, secret);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Token has expired');
    }

    throw new UnauthorizedError('Invalid token');
  }

  if (decoded.type !== type) {
    throw new UnauthorizedError(`Expected a ${type} token`);
  }

  return decoded;
}

/**
 * @param {{ id: string, email: string }} user
 * @returns {string}
 */
function signAccessToken(user) {
  return sign(
    { sub: String(user.id), email: user.email },
    {
      secret: CONFIG.JWT_ACCESS_SECRET,
      expiresIn: CONFIG.JWT_ACCESS_EXPIRES_IN,
      type: TOKEN_TYPES.ACCESS,
    }
  );
}

/**
 * @param {{ id: string }} user
 * @returns {string}
 */
function signRefreshToken(user) {
  return sign(
    { sub: String(user.id) },
    {
      secret: CONFIG.JWT_REFRESH_SECRET,
      expiresIn: CONFIG.JWT_REFRESH_EXPIRES_IN,
      type: TOKEN_TYPES.REFRESH,
    }
  );
}

/** @throws {UnauthorizedError} */
function verifyAccessToken(token) {
  return verify(token, { secret: CONFIG.JWT_ACCESS_SECRET, type: TOKEN_TYPES.ACCESS });
}

/** @throws {UnauthorizedError} */
function verifyRefreshToken(token) {
  return verify(token, { secret: CONFIG.JWT_REFRESH_SECRET, type: TOKEN_TYPES.REFRESH });
}

/**
 * Matches `AuthResponse` in `frontend/src/types/auh.d.ts`.
 *
 * @param {{ id: string, email: string }} user
 * @returns {{ accessToken: string, refreshToken: string }}
 */
function generateAuthTokens(user) {
  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  };
}

/**
 * Pulls the bearer token out of an Authorization header.
 *
 * @param {string} [header]
 * @returns {string | null}
 */
function extractBearerToken(header) {
  if (!header || typeof header !== 'string') {
    return null;
  }

  const [scheme, token] = header.split(' ');

  if (scheme?.toLowerCase() !== 'bearer' || !token?.trim()) {
    return null;
  }

  return token.trim();
}

export {
  extractBearerToken,
  generateAuthTokens,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
