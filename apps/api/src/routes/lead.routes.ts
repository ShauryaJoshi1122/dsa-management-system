import { Router } from 'express';
import { LeadController } from '../controllers/lead.controller';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();
const leadController = new LeadController();

router.use(authenticate);

router.get('/', requirePermission('leads:view'), leadController.getAllLeads);
router.post('/', requirePermission('leads:create'), leadController.createLead);
router.get('/:id', requirePermission('leads:view'), leadController.getLeadById);
router.patch('/:id', requirePermission('leads:edit'), leadController.updateLead);
router.delete('/:id', requirePermission('leads:delete'), leadController.deleteLead);
router.patch('/:id/assign', requirePermission('leads:assign'), leadController.assignLead);
router.patch('/:id/stage', requirePermission('leads:edit'), leadController.updateLeadStage);
router.post('/:id/notes', requirePermission('leads:edit'), leadController.addNote);
router.post('/import', requirePermission('leads:create'), leadController.importLeads);

export default router;
