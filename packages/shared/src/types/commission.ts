export type CommissionStatus = 'pending' | 'approved' | 'paid';

export interface ICommission {
  _id: string;
  agentId: string;
  agentName?: string;
  applicationId: string;
  applicationNumber?: string;
  leadId: string;
  customerName?: string;
  institutionId: string;
  institutionName?: string;
  productId: string;
  productName?: string;
  loanAmount: number;
  commissionAmount: number;
  commissionType: 'percentage' | 'fixed';
  commissionRate: number;
  status: CommissionStatus;
  paidAt?: Date;
  paidBy?: string;
  paidByName?: string;
  transactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICommissionInput {
  agentId: string;
  applicationId: string;
  leadId: string;
  institutionId: string;
  productId: string;
  loanAmount: number;
  commissionAmount: number;
  commissionType: 'percentage' | 'fixed';
  commissionRate: number;
}

export interface ICommissionUpdate {
  status?: CommissionStatus;
  paidAt?: Date;
  paidBy?: string;
  transactionId?: string;
}

export interface CommissionFilters {
  agentId?: string;
  institutionId?: string;
  productId?: string;
  status?: CommissionStatus;
  startDate?: Date;
  endDate?: Date;
}

export interface CommissionSummary {
  totalCommissions: number;
  pendingAmount: number;
  approvedAmount: number;
  paidAmount: number;
  totalLoanAmount: number;
}
