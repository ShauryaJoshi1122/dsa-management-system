import { Router } from 'express';
import { ApplicationController } from '../controllers/application.controller';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();
const applicationController = new ApplicationController();

router.use(authenticate);

router.get('/', requirePermission('applications:view'), applicationController.getAllApplications);
router.post('/', requirePermission('applications:create'), applicationController.createApplication);
router.get('/:id', requirePermission('applications:view'), applicationController.getApplicationById);
router.patch('/:id', requirePermission('applications:edit'), applicationController.updateApplication);
router.patch('/:id/status', requirePermission('applications:edit'), applicationController.updateStatus);
router.patch('/:id/assign', requirePermission('applications:edit'), applicationController.assignApplication);
router.post('/:id/documents', requirePermission('applications:edit'), applicationController.uploadDocument);
router.delete('/:id/documents/:documentId', requirePermission('applications:edit'), applicationController.deleteDocument);

export default router;
