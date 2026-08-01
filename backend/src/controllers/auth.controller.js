import { HTTP_STATUS } from '../config/constants.js';
import authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.utils.js';

/** POST /api/auth/register */
async function register(req, res) {
  const { name, email, password } = req.body;
  const data = await authService.register({ name, email, password });

  return sendSuccess(res, {
    data,
    message: 'Account created',
    statusCode: HTTP_STATUS.CREATED,
  });
}

/** POST /api/auth/login */
async function login(req, res) {
  const { email, password } = req.body;
  const data = await authService.login({ email, password });

  return sendSuccess(res, { data, message: 'Signed in' });
}

/** POST /api/auth/refresh-token */
async function refreshToken(req, res) {
  const data = await authService.refresh(req.body.refreshToken);

  return sendSuccess(res, { data, message: 'Tokens refreshed' });
}

/** GET /api/auth/me */
async function me(req, res) {
  const user = await authService.getProfile(req.user.id);

  return sendSuccess(res, { data: user });
}

export default { login, me, refreshToken, register };
