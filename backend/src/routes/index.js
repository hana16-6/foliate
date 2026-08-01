import { Router } from 'express';

import healthController from '../controllers/health.controller.js';
import authRoutes from './auth.routes.js';
import discussionRoutes from './discussion.routes.js';
import operationRoutes from './operation.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.get('/health', healthController.health);

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/discussions', discussionRoutes);
router.use('/operations', operationRoutes);

export default router;
