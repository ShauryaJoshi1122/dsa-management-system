export * from './user';
export * from './institution';
export * from './product';
export * from './lead';
export * from './application';
export * from './commission';
export * from './activity';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DashboardStats {
  totalLeads: number;
  totalApplications: number;
  totalApproved: number;
  totalDisbursed: number;
  totalCommission: number;
  conversionRate: number;
  leadsTrend: number;
  applicationsTrend: number;
  disbursedTrend: number;
}

export interface ChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string;
    borderWidth?: number;
  }>;
}
