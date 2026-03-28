import { Router } from 'express';
import { ActivityController } from '../controllers/activity.controller';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();
const activityController = new ActivityController();

router.use(authenticate);

router.get('/', requirePermission('users:view'), activityController.getAllActivities);
router.get('/user/:userId', requirePermission('users:view'), activityController.getUserActivities);
router.get('/entity/:entityType/:entityId', requirePermission('users:view'), activityController.getEntityActivities);

export default router;
