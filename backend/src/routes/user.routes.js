import { Router } from 'express';

import controller from '../controllers/user.controller.js';
import authenticate from '../middleware/authenticate.middleware.js';
import uploadAvatar from '../middleware/upload.middleware.js';
import validateRequest from '../middleware/validate-request.middleware.js';
import validator from '../validators/user.validator.js';

const router = Router();

router.use(authenticate);

router.patch('/me', validateRequest(validator.updateMeRules), controller.updateMe);

// `authenticate` runs before multer so an unauthenticated request is rejected
// before anything is written to disk.
router.post('/me/avatar', uploadAvatar, controller.uploadAvatar);
router.delete('/me/avatar', controller.removeAvatar);

export default router;
