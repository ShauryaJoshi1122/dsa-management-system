import { Request, Response, NextFunction } from 'express';
import { Product } from '../models';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { ActivityLogService } from '../services/activityLog.service';

export class ProductController {
  private activityLogService = new ActivityLogService();

  getAllProducts = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { page = 1, limit = 10, search, type, institutionId, isActive } = req.query;

    const query: any = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }
    
    if (type) query.type = type;
    if (institutionId) query.institutionId = institutionId;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('institutionId', 'name code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Product.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: products,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  });

  getProductById = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const product = await Product.findById(req.params.id)
      .populate('institutionId', 'name code');

    if (!product) {
      throw new AppError('Product not found', 404);
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  });

  getProductsByInstitution = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const products = await Product.find({
      institutionId: req.params.institutionId,
      isActive: true,
    })
      .populate('institutionId', 'name code')
      .sort({ name: 1 })
      .lean();

    res.status(200).json({
      success: true,
      data: products,
    });
  });

  createProduct = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const {
      institutionId,
      name,
      type,
      description,
      eligibilityCriteria,
      commissionStructure,
      formSchema,
    } = req.body;

    const product = await Product.create({
      institutionId,
      name,
      type,
      description,
      eligibilityCriteria,
      commissionStructure,
      formSchema,
      isActive: true,
    });

    await product.populate('institutionId', 'name code');

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'PRODUCT_CREATED',
      entityType: 'product',
      entityId: product._id.toString(),
      newData: { name, type, institutionId },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  });

  updateProduct = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const {
      name,
      type,
      description,
      eligibilityCriteria,
      commissionStructure,
      formSchema,
    } = req.body;

    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    const oldData = { ...product.toObject() };

    if (name) product.name = name;
    if (type) product.type = type;
    if (description) product.description = description;
    if (eligibilityCriteria) product.eligibilityCriteria = { ...product.eligibilityCriteria, ...eligibilityCriteria };
    if (commissionStructure) product.commissionStructure = commissionStructure;
    if (formSchema) product.formSchema = formSchema;

    await product.save();
    await product.populate('institutionId', 'name code');

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'PRODUCT_UPDATED',
      entityType: 'product',
      entityId: product._id.toString(),
      oldData,
      newData: { name, type, description, eligibilityCriteria, commissionStructure, formSchema },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  });

  deleteProduct = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    await Product.findByIdAndDelete(req.params.id);

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'PRODUCT_DELETED',
      entityType: 'product',
      entityId: product._id.toString(),
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  });

  toggleProductStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    product.isActive = !product.isActive;
    await product.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: product.isActive ? 'PRODUCT_ACTIVATED' : 'PRODUCT_DEACTIVATED',
      entityType: 'product',
      entityId: product._id.toString(),
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: `Product ${product.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { isActive: product.isActive },
    });
  });
}
