import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();
const userController = new UserController();

// All routes require authentication
router.use(authenticate);

// Routes requiring user management permissions
router.get('/', requirePermission('users:view'), userController.getAllUsers);
router.post('/', requirePermission('users:create'), userController.createUser);
router.get('/:id', requirePermission('users:view'), userController.getUserById);
router.patch('/:id', requirePermission('users:edit'), userController.updateUser);
router.delete('/:id', requirePermission('users:delete'), userController.deleteUser);
router.patch('/:id/toggle-status', requirePermission('users:edit'), userController.toggleUserStatus);

export default router;
