import { Router } from 'express';
import { InstitutionController } from '../controllers/institution.controller';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();
const institutionController = new InstitutionController();

router.use(authenticate);

router.get('/', requirePermission('institutions:view'), institutionController.getAllInstitutions);
router.post('/', requirePermission('institutions:create'), institutionController.createInstitution);
router.get('/:id', requirePermission('institutions:view'), institutionController.getInstitutionById);
router.patch('/:id', requirePermission('institutions:edit'), institutionController.updateInstitution);
router.delete('/:id', requirePermission('institutions:delete'), institutionController.deleteInstitution);
router.patch('/:id/toggle-status', requirePermission('institutions:edit'), institutionController.toggleInstitutionStatus);

export default router;
