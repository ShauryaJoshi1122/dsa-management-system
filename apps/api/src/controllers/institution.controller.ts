import { Request, Response, NextFunction } from 'express';
import { Institution } from '../models';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { ActivityLogService } from '../services/activityLog.service';

export class InstitutionController {
  private activityLogService = new ActivityLogService();

  getAllInstitutions = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { page = 1, limit = 10, search, type, isActive } = req.query;

    const query: any = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
      ];
    }
    
    if (type) query.type = type;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const skip = (Number(page) - 1) * Number(limit);

    const [institutions, total] = await Promise.all([
      Institution.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Institution.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: institutions,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  });

  getInstitutionById = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const institution = await Institution.findById(req.params.id);

    if (!institution) {
      throw new AppError('Institution not found', 404);
    }

    res.status(200).json({
      success: true,
      data: institution,
    });
  });

  createInstitution = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { name, code, type, logo, contactInfo } = req.body;

    // Check if code already exists
    const existingInstitution = await Institution.findOne({ code: code.toUpperCase() });
    if (existingInstitution) {
      throw new AppError('Institution with this code already exists', 400);
    }

    const institution = await Institution.create({
      name,
      code: code.toUpperCase(),
      type,
      logo,
      contactInfo,
      isActive: true,
    });

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'INSTITUTION_CREATED',
      entityType: 'institution',
      entityId: institution._id.toString(),
      newData: { name, code, type },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(201).json({
      success: true,
      message: 'Institution created successfully',
      data: institution,
    });
  });

  updateInstitution = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { name, type, logo, contactInfo } = req.body;

    const institution = await Institution.findById(req.params.id);
    if (!institution) {
      throw new AppError('Institution not found', 404);
    }

    const oldData = { ...institution.toObject() };

    if (name) institution.name = name;
    if (type) institution.type = type;
    if (logo !== undefined) institution.logo = logo;
    if (contactInfo) institution.contactInfo = { ...institution.contactInfo, ...contactInfo };

    await institution.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'INSTITUTION_UPDATED',
      entityType: 'institution',
      entityId: institution._id.toString(),
      oldData,
      newData: { name, type, logo, contactInfo },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Institution updated successfully',
      data: institution,
    });
  });

  deleteInstitution = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const institution = await Institution.findById(req.params.id);
    if (!institution) {
      throw new AppError('Institution not found', 404);
    }

    await Institution.findByIdAndDelete(req.params.id);

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'INSTITUTION_DELETED',
      entityType: 'institution',
      entityId: institution._id.toString(),
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Institution deleted successfully',
    });
  });

  toggleInstitutionStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const institution = await Institution.findById(req.params.id);
    if (!institution) {
      throw new AppError('Institution not found', 404);
    }

    institution.isActive = !institution.isActive;
    await institution.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: institution.isActive ? 'INSTITUTION_ACTIVATED' : 'INSTITUTION_DEACTIVATED',
      entityType: 'institution',
      entityId: institution._id.toString(),
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: `Institution ${institution.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { isActive: institution.isActive },
    });
  });
}
