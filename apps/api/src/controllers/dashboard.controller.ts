import { Request, Response, NextFunction } from 'express';
import { Lead, Application, Commission, User, Institution } from '../models';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';

export class DashboardController {
  getDashboardStats = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { startDate, endDate } = req.query;
    
    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate as string);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate as string);
    }

    // Base query for user role
    const userQuery: any = {};
    if (req.user!.role === 'dsa_agent') {
      userQuery.assignedTo = req.user!.userId;
    }

    const [
      totalLeads,
      totalApplications,
      totalApproved,
      totalDisbursed,
      totalCommission,
      leadsTrend,
      applicationsTrend,
      disbursedTrend,
    ] = await Promise.all([
      Lead.countDocuments({ ...dateFilter, ...userQuery }),
      Application.countDocuments({ ...dateFilter, ...(req.user!.role === 'dsa_agent' ? { submittedBy: req.user!.userId } : {}) }),
      Application.countDocuments({ ...dateFilter, status: 'approved', ...(req.user!.role === 'dsa_agent' ? { submittedBy: req.user!.userId } : {}) }),
      Application.countDocuments({ ...dateFilter, status: 'disbursed', ...(req.user!.role === 'dsa_agent' ? { submittedBy: req.user!.userId } : {}) }),
      Commission.aggregate([
        { $match: { ...(req.user!.role === 'dsa_agent' ? { agentId: req.user!.userId } : {}), ...dateFilter } },
        { $group: { _id: null, total: { $sum: '$commissionAmount' } } },
      ]),
      // Calculate trends (compare with previous period)
      this.calculateTrend(Lead, { ...userQuery }),
      this.calculateTrend(Application, req.user!.role === 'dsa_agent' ? { submittedBy: req.user!.userId } : {}),
      this.calculateTrend(Application, { status: 'disbursed', ...(req.user!.role === 'dsa_agent' ? { submittedBy: req.user!.userId } : {}) }),
    ]);

    const conversionRate = totalApplications > 0 
      ? Math.round((totalApproved / totalApplications) * 100) 
      : 0;

    res.status(200).json({
      success: true,
      data: {
        totalLeads,
        totalApplications,
        totalApproved,
        totalDisbursed,
        totalCommission: totalCommission[0]?.total || 0,
        conversionRate,
        leadsTrend,
        applicationsTrend,
        disbursedTrend,
      },
    });
  });

  private async calculateTrend(model: any, query: any): Promise<number> {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const [currentCount, previousCount] = await Promise.all([
      model.countDocuments({
        ...query,
        createdAt: { $gte: currentMonthStart },
      }),
      model.countDocuments({
        ...query,
        createdAt: { $gte: previousMonthStart, $lte: previousMonthEnd },
      }),
    ]);

    if (previousCount === 0) return currentCount > 0 ? 100 : 0;
    return Math.round(((currentCount - previousCount) / previousCount) * 100);
  }

  getLeadChartData = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { months = 6 } = req.query;
    
    const userQuery: any = {};
    if (req.user!.role === 'dsa_agent') {
      userQuery.assignedTo = req.user!.userId;
    }

    const data = await Lead.aggregate([
      {
        $match: {
          ...userQuery,
          createdAt: {
            $gte: new Date(new Date().setMonth(new Date().getMonth() - Number(months))),
          },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const labels = data.map((d: any) => `${d._id.month}/${d._id.year}`);
    const values = data.map((d: any) => d.count);

    res.status(200).json({
      success: true,
      data: { labels, values },
    });
  });

  getApplicationChartData = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userQuery: any = {};
    if (req.user!.role === 'dsa_agent') {
      userQuery.submittedBy = req.user!.userId;
    }

    const data = await Application.aggregate([
      { $match: userQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const statusLabels = ['draft', 'submitted', 'in_process', 'under_review', 'approved', 'rejected', 'disbursed'];
    const statusMap = new Map(data.map((d: any) => [d._id, d.count]));
    const values = statusLabels.map(status => statusMap.get(status) || 0);

    res.status(200).json({
      success: true,
      data: {
        labels: statusLabels.map(s => s.replace('_', ' ').toUpperCase()),
        values,
      },
    });
  });

  getCommissionChartData = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userQuery: any = {};
    if (req.user!.role === 'dsa_agent') {
      userQuery.agentId = req.user!.userId;
    }

    const data = await Commission.aggregate([
      {
        $match: {
          ...userQuery,
          createdAt: {
            $gte: new Date(new Date().setMonth(new Date().getMonth() - 6)),
          },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          amount: { $sum: '$commissionAmount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const labels = data.map((d: any) => `${d._id.month}/${d._id.year}`);
    const values = data.map((d: any) => d.amount);

    res.status(200).json({
      success: true,
      data: { labels, values },
    });
  });

  getAgentPerformance = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { limit = 10 } = req.query;

    const data = await Application.aggregate([
      {
        $match: {
          status: { $in: ['approved', 'disbursed'] },
        },
      },
      {
        $group: {
          _id: '$submittedBy',
          totalApplications: { $sum: 1 },
          approvedApplications: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] },
          },
          disbursedApplications: {
            $sum: { $cond: [{ $eq: ['$status', 'disbursed'] }, 1, 0] },
          },
          totalAmount: { $sum: '$disbursedAmount' },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'agent',
        },
      },
      { $unwind: '$agent' },
      {
        $project: {
          agentName: { $concat: ['$agent.firstName', ' ', '$agent.lastName'] },
          totalApplications: 1,
          approvedApplications: 1,
          disbursedApplications: 1,
          totalAmount: 1,
          conversionRate: {
            $multiply: [
              { $divide: ['$approvedApplications', '$totalApplications'] },
              100,
            ],
          },
        },
      },
      { $sort: { totalApplications: -1 } },
      { $limit: Number(limit) },
    ]);

    res.status(200).json({
      success: true,
      data,
    });
  });

  getInstitutionPerformance = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const data = await Application.aggregate([
      {
        $match: {
          status: { $in: ['approved', 'disbursed'] },
        },
      },
      {
        $group: {
          _id: '$institutionId',
          totalApplications: { $sum: 1 },
          approvedApplications: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] },
          },
          disbursedApplications: {
            $sum: { $cond: [{ $eq: ['$status', 'disbursed'] }, 1, 0] },
          },
          totalDisbursedAmount: { $sum: '$disbursedAmount' },
        },
      },
      {
        $lookup: {
          from: 'institutions',
          localField: '_id',
          foreignField: '_id',
          as: 'institution',
        },
      },
      { $unwind: '$institution' },
      {
        $project: {
          institutionName: '$institution.name',
          institutionCode: '$institution.code',
          totalApplications: 1,
          approvedApplications: 1,
          disbursedApplications: 1,
          totalDisbursedAmount: 1,
          approvalRate: {
            $multiply: [
              { $divide: ['$approvedApplications', '$totalApplications'] },
              100,
            ],
          },
        },
      },
      { $sort: { totalApplications: -1 } },
    ]);

    res.status(200).json({
      success: true,
      data,
    });
  });
}
