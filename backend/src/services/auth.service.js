import { User } from '../models/index.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors.utils.js';
import { generateAuthTokens, verifyRefreshToken } from './token.service.js';

/**
 * Shapes an auth response to match `AuthResponse` in
 * `frontend/src/types/auh.d.ts`.
 */
function buildAuthResponse(user) {
  return { ...generateAuthTokens(user), user: user.toJSON() };
}

/**
 * @param {{ name: string, email: string, password: string }} input
 * @throws {ConflictError} When the email is already registered.
 */
async function register({ name, email, password }) {
  const existing = await User.exists({ email: email.toLowerCase() });

  if (existing) {
    throw new ConflictError('An account with this email already exists', [
      { field: 'email', message: 'Email is already registered' },
    ]);
  }

  const user = await User.create({ name, email, password });

  return buildAuthResponse(user);
}

/**
 * @param {{ email: string, password: string }} input
 * @throws {UnauthorizedError}
 */
async function login({ email, password }) {
  // `password` is `select: false` on the schema, so ask for it explicitly.
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  // One message for both branches — distinguishing them would let an attacker
  // enumerate registered addresses.
  const isValid = user ? await user.comparePassword(password) : false;

  if (!isValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  return buildAuthResponse(user);
}

/**
 * Exchanges a refresh token for a fresh pair.
 *
 * @param {string} refreshToken
 * @throws {UnauthorizedError}
 */
async function refresh(refreshToken) {
  const payload = verifyRefreshToken(refreshToken);
  const user = await User.findById(payload.sub);

  if (!user) {
    throw new UnauthorizedError('The account for this token no longer exists');
  }

  return buildAuthResponse(user);
}

/**
 * The signed-in user with their discussion and operation references, matching
 * `AuthenticatedUser` on the frontend.
 *
 * @param {string} userId
 */
async function getProfile(userId) {
  const user = await User.findById(userId)
    .populate({ path: 'discussions', select: '_id' })
    .populate({ path: 'operations', select: '_id' });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return user;
}

export default { getProfile, login, refresh, register };
