import { Router } from 'express';
import { CommissionController } from '../controllers/commission.controller';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();
const commissionController = new CommissionController();

router.use(authenticate);

router.get('/', requirePermission('commissions:view'), commissionController.getAllCommissions);
router.get('/summary', requirePermission('commissions:view'), commissionController.getCommissionSummary);
router.get('/agent/:agentId', requirePermission('commissions:view'), commissionController.getAgentCommissions);
router.patch('/:id/status', requirePermission('commissions:manage'), commissionController.updateCommissionStatus);
router.post('/calculate/:applicationId', requirePermission('commissions:manage'), commissionController.calculateCommission);

export default router;
