export type ApplicationStatus = 
  | 'draft' 
  | 'submitted' 
  | 'in_process' 
  | 'under_review' 
  | 'approved' 
  | 'rejected' 
  | 'disbursed';

export interface StatusChange {
  status: ApplicationStatus;
  changedBy: string;
  changedByName: string;
  comment?: string;
  changedAt: Date;
}

export interface IApplication {
  _id: string;
  applicationId: string;
  leadId: string;
  leadInfo?: {
    customerName: string;
    phone: string;
    email: string;
  };
  productId: string;
  productName?: string;
  institutionId: string;
  institutionName?: string;
  formData: Record<string, any>;
  documents: Array<{
    _id: string;
    name: string;
    type: string;
    url: string;
    uploadedAt: Date;
  }>;
  status: ApplicationStatus;
  statusHistory: StatusChange[];
  approvedAmount?: number;
  interestRate?: number;
  tenureApproved?: number;
  disbursedAmount?: number;
  disbursedDate?: Date;
  submittedBy: string;
  submittedByName?: string;
  assignedTo?: string;
  assignedToName?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IApplicationInput {
  leadId: string;
  productId: string;
  institutionId: string;
  formData: Record<string, any>;
}

export interface IApplicationUpdate {
  formData?: Record<string, any>;
  status?: ApplicationStatus;
  approvedAmount?: number;
  interestRate?: number;
  tenureApproved?: number;
  disbursedAmount?: number;
  disbursedDate?: Date;
  assignedTo?: string;
}

export interface ApplicationFilters {
  status?: ApplicationStatus;
  leadId?: string;
  productId?: string;
  institutionId?: string;
  assignedTo?: string;
  submittedBy?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
}
