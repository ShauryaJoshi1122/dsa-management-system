export type LeadStage = 
  | 'new' 
  | 'contacted' 
  | 'interested' 
  | 'logged_in' 
  | 'approved' 
  | 'rejected' 
  | 'disbursed';

export type LeadSource = 'manual' | 'api' | 'upload' | 'website' | 'referral' | 'walk_in';

export type EmploymentType = 'salaried' | 'self_employed' | 'business';

export interface LeadNote {
  _id: string;
  content: string;
  createdBy: string;
  createdByName: string;
  createdAt: Date;
}

export interface Document {
  _id: string;
  name: string;
  type: string;
  url: string;
  size: number;
  uploadedAt: Date;
  uploadedBy: string;
}

export interface ILead {
  _id: string;
  leadId: string;
  customerInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    alternatePhone?: string;
    address: {
      street: string;
      city: string;
      state: string;
      pincode: string;
    };
  };
  kycDetails: {
    panNumber: string;
    aadharNumber: string;
    documents: Document[];
  };
  incomeDetails: {
    employmentType: EmploymentType;
    monthlyIncome: number;
    companyName?: string;
    workExperience?: number;
  };
  loanRequirements: {
    productId: string;
    loanAmount: number;
    tenure: number;
    purpose?: string;
  };
  stage: LeadStage;
  assignedTo?: string;
  assignedToName?: string;
  institutionId: string;
  institutionName?: string;
  source: LeadSource;
  notes: LeadNote[];
  followUpDate?: Date;
  createdBy: string;
  createdByName?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ILeadInput {
  customerInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    alternatePhone?: string;
    address: {
      street: string;
      city: string;
      state: string;
      pincode: string;
    };
  };
  kycDetails: {
    panNumber: string;
    aadharNumber: string;
  };
  incomeDetails: {
    employmentType: EmploymentType;
    monthlyIncome: number;
    companyName?: string;
    workExperience?: number;
  };
  loanRequirements: {
    productId: string;
    loanAmount: number;
    tenure: number;
    purpose?: string;
  };
  institutionId: string;
  source?: LeadSource;
}

export interface ILeadUpdate {
  customerInfo?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    alternatePhone?: string;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      pincode?: string;
    };
  };
  kycDetails?: {
    panNumber?: string;
    aadharNumber?: string;
  };
  incomeDetails?: {
    employmentType?: EmploymentType;
    monthlyIncome?: number;
    companyName?: string;
    workExperience?: number;
  };
  loanRequirements?: {
    productId?: string;
    loanAmount?: number;
    tenure?: number;
    purpose?: string;
  };
  stage?: LeadStage;
  assignedTo?: string;
  followUpDate?: Date;
}

export interface LeadFilters {
  stage?: LeadStage;
  assignedTo?: string;
  institutionId?: string;
  source?: LeadSource;
  startDate?: Date;
  endDate?: Date;
  search?: string;
}
