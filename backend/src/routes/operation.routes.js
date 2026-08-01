import { Router } from 'express';

import controller from '../controllers/operation.controller.js';
import authenticate from '../middleware/authenticate.middleware.js';
import validateRequest from '../middleware/validate-request.middleware.js';
import validator from '../validators/operation.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', validateRequest(validator.listOperationsRules), controller.list);
router.post('/', validateRequest(validator.createOperationRules), controller.create);
router.get('/:operationId', validateRequest(validator.operationIdRules), controller.getById);
router.delete('/:operationId', validateRequest(validator.operationIdRules), controller.remove);

export default router;
