export type EntityType = 'user' | 'lead' | 'application' | 'institution' | 'product' | 'commission';

export interface IActivityLog {
  _id: string;
  userId: string;
  userName?: string;
  action: string;
  entityType: EntityType;
  entityId: string;
  oldData?: any;
  newData?: any;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
}

export interface IActivityLogInput {
  userId: string;
  action: string;
  entityType: EntityType;
  entityId: string;
  oldData?: any;
  newData?: any;
  ipAddress: string;
  userAgent: string;
}

export interface ActivityFilters {
  userId?: string;
  entityType?: EntityType;
  entityId?: string;
  action?: string;
  startDate?: Date;
  endDate?: Date;
}
