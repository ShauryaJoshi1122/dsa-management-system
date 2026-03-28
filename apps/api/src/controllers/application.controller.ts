import { Request, Response, NextFunction } from 'express';
import { Application, Lead, Product } from '../models';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { ActivityLogService } from '../services/activityLog.service';

export class ApplicationController {
  private activityLogService = new ActivityLogService();

  getAllApplications = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { page = 1, limit = 10, search, status, leadId, productId, institutionId, assignedTo } = req.query;

    const query: any = {};
    
    // Filter by user's role
    if (req.user!.role === 'dsa_agent') {
      query.submittedBy = req.user!.userId;
    }
    
    if (search) {
      query.$or = [
        { applicationId: { $regex: search, $options: 'i' } },
      ];
    }
    
    if (status) query.status = status;
    if (leadId) query.leadId = leadId;
    if (productId) query.productId = productId;
    if (institutionId) query.institutionId = institutionId;
    if (assignedTo) query.assignedTo = assignedTo;

    const skip = (Number(page) - 1) * Number(limit);

    const [applications, total] = await Promise.all([
      Application.find(query)
        .populate('leadId', 'leadId customerInfo')
        .populate('productId', 'name type')
        .populate('institutionId', 'name code')
        .populate('submittedBy', 'firstName lastName')
        .populate('assignedTo', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Application.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: applications,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  });

  getApplicationById = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const application = await Application.findById(req.params.id)
      .populate('leadId', 'leadId customerInfo')
      .populate('productId', 'name type formSchema')
      .populate('institutionId', 'name code')
      .populate('submittedBy', 'firstName lastName')
      .populate('assignedTo', 'firstName lastName');

    if (!application) {
      throw new AppError('Application not found', 404);
    }

    res.status(200).json({
      success: true,
      data: application,
    });
  });

  createApplication = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { leadId, productId, institutionId, formData } = req.body;

    // Verify lead exists
    const lead = await Lead.findById(leadId);
    if (!lead) {
      throw new AppError('Lead not found', 404);
    }

    // Verify product exists
    const product = await Product.findById(productId);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    const application = await Application.create({
      leadId,
      productId,
      institutionId,
      formData,
      status: 'submitted',
      statusHistory: [{
        status: 'submitted',
        changedBy: req.user!.userId,
        changedByName: req.user!.email,
        comment: 'Application submitted',
        changedAt: new Date(),
      }],
      submittedBy: req.user!.userId,
    });

    await application.populate([
      { path: 'leadId', select: 'leadId customerInfo' },
      { path: 'productId', select: 'name type' },
      { path: 'institutionId', select: 'name code' },
    ]);

    // Update lead stage
    lead.stage = 'logged_in';
    await lead.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'APPLICATION_CREATED',
      entityType: 'application',
      entityId: application._id.toString(),
      newData: { applicationId: application.applicationId, leadId, productId },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(201).json({
      success: true,
      message: 'Application created successfully',
      data: application,
    });
  });

  updateApplication = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { formData } = req.body;

    const application = await Application.findById(req.params.id);
    if (!application) {
      throw new AppError('Application not found', 404);
    }

    // Only allow updates if status is draft or submitted
    if (!['draft', 'submitted'].includes(application.status)) {
      throw new AppError('Cannot update application in current status', 400);
    }

    if (formData) {
      application.formData = { ...application.formData, ...formData };
    }

    await application.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'APPLICATION_UPDATED',
      entityType: 'application',
      entityId: application._id.toString(),
      newData: { formData },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Application updated successfully',
      data: application,
    });
  });

  updateStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { status, comment, approvedAmount, interestRate, tenureApproved, disbursedAmount } = req.body;

    const application = await Application.findById(req.params.id);
    if (!application) {
      throw new AppError('Application not found', 404);
    }

    const oldStatus = application.status;
    application.status = status;

    // Add status change to history
    application.statusHistory.push({
      status,
      changedBy: req.user!.userId,
      changedByName: req.user!.email,
      comment: comment || `Status changed from ${oldStatus} to ${status}`,
      changedAt: new Date(),
    });

    // Update additional fields based on status
    if (status === 'approved') {
      if (approvedAmount) application.approvedAmount = approvedAmount;
      if (interestRate) application.interestRate = interestRate;
      if (tenureApproved) application.tenureApproved = tenureApproved;
      
      // Update lead stage
      await Lead.findByIdAndUpdate(application.leadId, { stage: 'approved' });
    }

    if (status === 'rejected') {
      // Update lead stage
      await Lead.findByIdAndUpdate(application.leadId, { stage: 'rejected' });
    }

    if (status === 'disbursed') {
      if (disbursedAmount) application.disbursedAmount = disbursedAmount;
      application.disbursedDate = new Date();
      
      // Update lead stage
      await Lead.findByIdAndUpdate(application.leadId, { stage: 'disbursed' });
    }

    await application.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'APPLICATION_STATUS_CHANGED',
      entityType: 'application',
      entityId: application._id.toString(),
      oldData: { status: oldStatus },
      newData: { status, approvedAmount, interestRate, tenureApproved, disbursedAmount },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Application status updated successfully',
      data: { status: application.status },
    });
  });

  assignApplication = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { assignedTo } = req.body;

    const application = await Application.findById(req.params.id);
    if (!application) {
      throw new AppError('Application not found', 404);
    }

    application.assignedTo = assignedTo;
    await application.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'APPLICATION_ASSIGNED',
      entityType: 'application',
      entityId: application._id.toString(),
      newData: { assignedTo },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Application assigned successfully',
      data: { assignedTo },
    });
  });

  uploadDocument = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { name, type, url, size } = req.body;

    const application = await Application.findById(req.params.id);
    if (!application) {
      throw new AppError('Application not found', 404);
    }

    const document = {
      _id: new Date().toISOString(),
      name,
      type,
      url,
      uploadedAt: new Date(),
    };

    application.documents.push(document);
    await application.save();

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      data: document,
    });
  });

  deleteDocument = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { documentId } = req.params;

    const application = await Application.findById(req.params.id);
    if (!application) {
      throw new AppError('Application not found', 404);
    }

    application.documents = application.documents.filter(
      (doc: any) => doc._id !== documentId
    );
    await application.save();

    res.status(200).json({
      success: true,
      message: 'Document deleted successfully',
    });
  });
}
