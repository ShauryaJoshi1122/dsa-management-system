import { Request, Response, NextFunction } from 'express';
import { Commission, Application, Product } from '../models';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { ActivityLogService } from '../services/activityLog.service';

export class CommissionController {
  private activityLogService = new ActivityLogService();

  getAllCommissions = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { page = 1, limit = 10, agentId, institutionId, productId, status, startDate, endDate } = req.query;

    const query: any = {};
    
    // Filter by user's role
    if (req.user!.role === 'dsa_agent') {
      query.agentId = req.user!.userId;
    } else if (agentId) {
      query.agentId = agentId;
    }
    
    if (institutionId) query.institutionId = institutionId;
    if (productId) query.productId = productId;
    if (status) query.status = status;
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate as string);
      if (endDate) query.createdAt.$lte = new Date(endDate as string);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [commissions, total] = await Promise.all([
      Commission.find(query)
        .populate('agentId', 'firstName lastName email')
        .populate('applicationId', 'applicationId')
        .populate('leadId', 'leadId customerInfo')
        .populate('institutionId', 'name code')
        .populate('productId', 'name type')
        .populate('paidBy', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Commission.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: commissions,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  });

  getCommissionSummary = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { agentId, startDate, endDate } = req.query;

    const query: any = {};
    
    if (req.user!.role === 'dsa_agent') {
      query.agentId = req.user!.userId;
    } else if (agentId) {
      query.agentId = agentId;
    }
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate as string);
      if (endDate) query.createdAt.$lte = new Date(endDate as string);
    }

    const summary = await Commission.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalCommissions: { $sum: 1 },
          pendingAmount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'pending'] }, '$commissionAmount', 0]
            }
          },
          approvedAmount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'approved'] }, '$commissionAmount', 0]
            }
          },
          paidAmount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'paid'] }, '$commissionAmount', 0]
            }
          },
          totalLoanAmount: { $sum: '$loanAmount' },
        }
      }
    ]);

    const result = summary[0] || {
      totalCommissions: 0,
      pendingAmount: 0,
      approvedAmount: 0,
      paidAmount: 0,
      totalLoanAmount: 0,
    };

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  getAgentCommissions = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { page = 1, limit = 10 } = req.query;
    const agentId = req.params.agentId;

    const skip = (Number(page) - 1) * Number(limit);

    const [commissions, total] = await Promise.all([
      Commission.find({ agentId })
        .populate('applicationId', 'applicationId')
        .populate('leadId', 'leadId customerInfo')
        .populate('institutionId', 'name code')
        .populate('productId', 'name type')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Commission.countDocuments({ agentId }),
    ]);

    res.status(200).json({
      success: true,
      data: commissions,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  });

  calculateCommission = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const application = await Application.findById(req.params.applicationId)
      .populate('productId')
      .populate('leadId');

    if (!application) {
      throw new AppError('Application not found', 404);
    }

    if (application.status !== 'disbursed') {
      throw new AppError('Commission can only be calculated for disbursed applications', 400);
    }

    // Check if commission already exists
    const existingCommission = await Commission.findOne({
      applicationId: application._id,
    });

    if (existingCommission) {
      throw new AppError('Commission already calculated for this application', 400);
    }

    const product = application.productId as any;
    const lead = application.leadId as any;
    const loanAmount = application.disbursedAmount || application.approvedAmount || 0;

    // Calculate commission
    let commissionAmount = 0;
    const commissionStructure = product.commissionStructure;

    if (commissionStructure.type === 'fixed') {
      commissionAmount = commissionStructure.value;
    } else if (commissionStructure.type === 'percentage') {
      // Check for slab-based commission
      if (commissionStructure.slabBased && commissionStructure.slabBased.length > 0) {
        const applicableSlab = commissionStructure.slabBased.find(
          (slab: any) => loanAmount >= slab.minAmount && loanAmount <= slab.maxAmount
        );
        if (applicableSlab) {
          commissionAmount = (loanAmount * applicableSlab.commissionValue) / 100;
        } else {
          commissionAmount = (loanAmount * commissionStructure.value) / 100;
        }
      } else {
        commissionAmount = (loanAmount * commissionStructure.value) / 100;
      }
    }

    const commission = await Commission.create({
      agentId: application.submittedBy,
      applicationId: application._id,
      leadId: application.leadId,
      institutionId: application.institutionId,
      productId: application.productId,
      loanAmount,
      commissionAmount,
      commissionType: commissionStructure.type,
      commissionRate: commissionStructure.value,
      status: 'pending',
    });

    await commission.populate([
      { path: 'agentId', select: 'firstName lastName email' },
      { path: 'applicationId', select: 'applicationId' },
      { path: 'leadId', select: 'leadId customerInfo' },
      { path: 'institutionId', select: 'name code' },
      { path: 'productId', select: 'name type' },
    ]);

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'COMMISSION_CALCULATED',
      entityType: 'commission',
      entityId: commission._id.toString(),
      newData: { commissionAmount, loanAmount },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(201).json({
      success: true,
      message: 'Commission calculated successfully',
      data: commission,
    });
  });

  updateCommissionStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { status, transactionId } = req.body;

    const commission = await Commission.findById(req.params.id);
    if (!commission) {
      throw new AppError('Commission not found', 404);
    }

    commission.status = status;
    
    if (status === 'paid') {
      commission.paidAt = new Date();
      commission.paidBy = req.user!.userId as any;
      if (transactionId) commission.transactionId = transactionId;
    }

    await commission.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'COMMISSION_STATUS_CHANGED',
      entityType: 'commission',
      entityId: commission._id.toString(),
      newData: { status, transactionId },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Commission status updated successfully',
      data: { status: commission.status },
    });
  });
}
