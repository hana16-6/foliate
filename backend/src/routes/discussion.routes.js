import { Router } from 'express';

import controller from '../controllers/discussion.controller.js';
import authenticate from '../middleware/authenticate.middleware.js';
import validateRequest from '../middleware/validate-request.middleware.js';
import validator from '../validators/discussion.validator.js';

const router = Router();

// Every discussion route requires a signed-in user.
router.use(authenticate);

router.get('/', validateRequest(validator.listDiscussionsRules), controller.list);
router.post('/', validateRequest(validator.createDiscussionRules), controller.create);

// Declared before '/:discussionId' so the literal segment is matched first.
router.get(
  '/:discussionId/tree',
  validateRequest(validator.discussionIdRules),
  controller.getTree
);

router.get('/:discussionId', validateRequest(validator.discussionIdRules), controller.getById);
router.delete('/:discussionId', validateRequest(validator.discussionIdRules), controller.remove);

export default router;
