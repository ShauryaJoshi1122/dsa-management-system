import { Request, Response, NextFunction } from 'express';
import { Lead, User } from '../models';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { ActivityLogService } from '../services/activityLog.service';
import { sendLeadAssignmentEmail } from '../utils/email';

export class LeadController {
  private activityLogService = new ActivityLogService();

  getAllLeads = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { page = 1, limit = 10, search, stage, assignedTo, institutionId, source, startDate, endDate } = req.query;

    const query: any = {};
    
    // Filter by user's role and permissions
    if (req.user!.role === 'dsa_agent') {
      query.assignedTo = req.user!.userId;
    }
    
    if (search) {
      query.$or = [
        { 'customerInfo.firstName': { $regex: search, $options: 'i' } },
        { 'customerInfo.lastName': { $regex: search, $options: 'i' } },
        { 'customerInfo.email': { $regex: search, $options: 'i' } },
        { 'customerInfo.phone': { $regex: search, $options: 'i' } },
        { leadId: { $regex: search, $options: 'i' } },
      ];
    }
    
    if (stage) query.stage = stage;
    if (assignedTo) query.assignedTo = assignedTo;
    if (institutionId) query.institutionId = institutionId;
    if (source) query.source = source;
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate as string);
      if (endDate) query.createdAt.$lte = new Date(endDate as string);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [leads, total] = await Promise.all([
      Lead.find(query)
        .populate('assignedTo', 'firstName lastName email')
        .populate('institutionId', 'name code')
        .populate('createdBy', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Lead.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: leads,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  });

  getLeadById = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const lead = await Lead.findById(req.params.id)
      .populate('assignedTo', 'firstName lastName email phone')
      .populate('institutionId', 'name code')
      .populate('createdBy', 'firstName lastName')
      .populate('loanRequirements.productId', 'name type');

    if (!lead) {
      throw new AppError('Lead not found', 404);
    }

    res.status(200).json({
      success: true,
      data: lead,
    });
  });

  createLead = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const {
      customerInfo,
      kycDetails,
      incomeDetails,
      loanRequirements,
      institutionId,
      source = 'manual',
    } = req.body;

    const lead = await Lead.create({
      customerInfo,
      kycDetails,
      incomeDetails,
      loanRequirements,
      institutionId,
      source,
      stage: 'new',
      createdBy: req.user!.userId,
      notes: [],
    });

    await lead.populate([
      { path: 'institutionId', select: 'name code' },
      { path: 'createdBy', select: 'firstName lastName' },
    ]);

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'LEAD_CREATED',
      entityType: 'lead',
      entityId: lead._id.toString(),
      newData: { leadId: lead.leadId, customerInfo, loanRequirements },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(201).json({
      success: true,
      message: 'Lead created successfully',
      data: lead,
    });
  });

  updateLead = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const {
      customerInfo,
      kycDetails,
      incomeDetails,
      loanRequirements,
      followUpDate,
    } = req.body;

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      throw new AppError('Lead not found', 404);
    }

    const oldData = { ...lead.toObject() };

    if (customerInfo) lead.customerInfo = { ...lead.customerInfo, ...customerInfo };
    if (kycDetails) lead.kycDetails = { ...lead.kycDetails, ...kycDetails };
    if (incomeDetails) lead.incomeDetails = { ...lead.incomeDetails, ...incomeDetails };
    if (loanRequirements) lead.loanRequirements = { ...lead.loanRequirements, ...loanRequirements };
    if (followUpDate !== undefined) lead.followUpDate = followUpDate;

    await lead.save();
    await lead.populate([
      { path: 'assignedTo', select: 'firstName lastName email' },
      { path: 'institutionId', select: 'name code' },
    ]);

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'LEAD_UPDATED',
      entityType: 'lead',
      entityId: lead._id.toString(),
      oldData,
      newData: { customerInfo, kycDetails, incomeDetails, loanRequirements, followUpDate },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Lead updated successfully',
      data: lead,
    });
  });

  deleteLead = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      throw new AppError('Lead not found', 404);
    }

    await Lead.findByIdAndDelete(req.params.id);

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'LEAD_DELETED',
      entityType: 'lead',
      entityId: lead._id.toString(),
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Lead deleted successfully',
    });
  });

  assignLead = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { assignedTo } = req.body;

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      throw new AppError('Lead not found', 404);
    }

    const agent = await User.findById(assignedTo);
    if (!agent) {
      throw new AppError('Agent not found', 404);
    }

    lead.assignedTo = assignedTo;
    await lead.save();

    await lead.populate([
      { path: 'assignedTo', select: 'firstName lastName email' },
      { path: 'institutionId', select: 'name code' },
    ]);

    // Send email notification
    try {
      await sendLeadAssignmentEmail(
        agent.email,
        agent.firstName,
        {
          leadId: lead.leadId,
          customerName: `${lead.customerInfo.firstName} ${lead.customerInfo.lastName}`,
        }
      );
    } catch (error) {
      console.error('Failed to send lead assignment email:', error);
    }

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'LEAD_ASSIGNED',
      entityType: 'lead',
      entityId: lead._id.toString(),
      newData: { assignedTo },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Lead assigned successfully',
      data: lead,
    });
  });

  updateLeadStage = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { stage, note } = req.body;

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      throw new AppError('Lead not found', 404);
    }

    const oldStage = lead.stage;
    lead.stage = stage;

    // Add note if provided
    if (note) {
      lead.notes.push({
        _id: new Date().toISOString(),
        content: note,
        createdBy: req.user!.userId,
        createdByName: req.user!.email,
        createdAt: new Date(),
      });
    }

    await lead.save();

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'LEAD_STAGE_CHANGED',
      entityType: 'lead',
      entityId: lead._id.toString(),
      oldData: { stage: oldStage },
      newData: { stage },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(200).json({
      success: true,
      message: 'Lead stage updated successfully',
      data: { stage: lead.stage },
    });
  });

  addNote = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { content } = req.body;

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      throw new AppError('Lead not found', 404);
    }

    const note = {
      _id: new Date().toISOString(),
      content,
      createdBy: req.user!.userId,
      createdByName: req.user!.email,
      createdAt: new Date(),
    };

    lead.notes.push(note);
    await lead.save();

    res.status(201).json({
      success: true,
      message: 'Note added successfully',
      data: note,
    });
  });

  importLeads = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { leads } = req.body;

    if (!Array.isArray(leads) || leads.length === 0) {
      throw new AppError('No leads provided for import', 400);
    }

    const createdLeads = [];
    const errors = [];

    for (const leadData of leads) {
      try {
        const lead = await Lead.create({
          ...leadData,
          source: 'upload',
          stage: 'new',
          createdBy: req.user!.userId,
        });
        createdLeads.push(lead);
      } catch (error: any) {
        errors.push({ data: leadData, error: error.message });
      }
    }

    // Log activity
    await this.activityLogService.logActivity({
      userId: req.user!.userId,
      action: 'LEADS_IMPORTED',
      entityType: 'lead',
      entityId: 'bulk',
      newData: { count: createdLeads.length },
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
    });

    res.status(201).json({
      success: true,
      message: `${createdLeads.length} leads imported successfully`,
      data: {
        imported: createdLeads.length,
        failed: errors.length,
        errors: errors.slice(0, 10), // Return first 10 errors
      },
    });
  });
}
