import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();
const dashboardController = new DashboardController();

router.use(authenticate);

router.get('/stats', requirePermission('reports:view'), dashboardController.getDashboardStats);
router.get('/charts/leads', requirePermission('reports:view'), dashboardController.getLeadChartData);
router.get('/charts/applications', requirePermission('reports:view'), dashboardController.getApplicationChartData);
router.get('/charts/commissions', requirePermission('reports:view'), dashboardController.getCommissionChartData);
router.get('/performance/agents', requirePermission('reports:view'), dashboardController.getAgentPerformance);
router.get('/performance/institutions', requirePermission('reports:view'), dashboardController.getInstitutionPerformance);

export default router;
