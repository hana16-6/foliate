import { Router } from 'express';

import controller from '../controllers/auth.controller.js';
import authenticate from '../middleware/authenticate.middleware.js';
import validateRequest from '../middleware/validate-request.middleware.js';
import validator from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validateRequest(validator.registerRules), controller.register);
router.post('/login', validateRequest(validator.loginRules), controller.login);
router.post(
  '/refresh-token',
  validateRequest(validator.refreshTokenRules),
  controller.refreshToken
);
router.get('/me', authenticate, controller.me);

export default router;
