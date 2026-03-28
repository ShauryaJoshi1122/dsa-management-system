import { Router } from 'express';
import { ProductController } from '../controllers/product.controller';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();
const productController = new ProductController();

router.use(authenticate);

router.get('/', requirePermission('products:view'), productController.getAllProducts);
router.post('/', requirePermission('products:create'), productController.createProduct);
router.get('/:id', requirePermission('products:view'), productController.getProductById);
router.patch('/:id', requirePermission('products:edit'), productController.updateProduct);
router.delete('/:id', requirePermission('products:delete'), productController.deleteProduct);
router.patch('/:id/toggle-status', requirePermission('products:edit'), productController.toggleProductStatus);
router.get('/institution/:institutionId', requirePermission('products:view'), productController.getProductsByInstitution);

export default router;
