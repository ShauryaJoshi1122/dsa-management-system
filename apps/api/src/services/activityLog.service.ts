import { ActivityLog } from '../models';
import { IActivityLogInput, ActivityFilters } from '../shared/types';

export class ActivityLogService {
  async logActivity(data: IActivityLogInput) {
    try {
      await ActivityLog.create(data);
    } catch (error) {
      console.error('Failed to log activity:', error);
    }
  }

  async getActivities(filters: ActivityFilters, page: number = 1, limit: number = 20) {
    const query: any = {};

    if (filters.userId) query.userId = filters.userId;
    if (filters.entityType) query.entityType = filters.entityType;
    if (filters.entityId) query.entityId = filters.entityId;
    if (filters.action) query.action = filters.action;
    if (filters.startDate || filters.endDate) {
      query.createdAt = {};
      if (filters.startDate) query.createdAt.$gte = filters.startDate;
      if (filters.endDate) query.createdAt.$lte = filters.endDate;
    }

    const skip = (page - 1) * limit;

    const [activities, total] = await Promise.all([
      ActivityLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLog.countDocuments(query),
    ]);

    return {
      data: activities,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
