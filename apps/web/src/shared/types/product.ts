export type LoanType = 
  | 'home_loan' 
  | 'personal_loan' 
  | 'business_loan' 
  | 'vehicle_loan' 
  | 'gold_loan' 
  | 'education_loan' 
  | 'loan_against_property';

export type CommissionType = 'percentage' | 'fixed';

export type FormFieldType = 
  | 'text' 
  | 'number' 
  | 'email' 
  | 'phone' 
  | 'select' 
  | 'radio' 
  | 'checkbox' 
  | 'date' 
  | 'file' 
  | 'textarea';

export interface CommissionSlab {
  minAmount: number;
  maxAmount: number;
  commissionValue: number;
}

export interface FormField {
  id: string;
  name: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder?: string;
  options?: { label: string; value: string }[];
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    message?: string;
  };
  conditional?: {
    field: string;
    value: string;
  };
  order: number;
}

export interface IProduct {
  _id: string;
  institutionId: string;
  name: string;
  type: LoanType;
  description: string;
  eligibilityCriteria: {
    minIncome: number;
    minAge: number;
    maxAge: number;
    cibilScoreMin: number;
  };
  commissionStructure: {
    type: CommissionType;
    value: number;
    slabBased?: CommissionSlab[];
  };
  formSchema: FormField[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProductInput {
  institutionId: string;
  name: string;
  type: LoanType;
  description: string;
  eligibilityCriteria: {
    minIncome: number;
    minAge: number;
    maxAge: number;
    cibilScoreMin: number;
  };
  commissionStructure: {
    type: CommissionType;
    value: number;
    slabBased?: CommissionSlab[];
  };
  formSchema: FormField[];
}

export interface IProductUpdate {
  name?: string;
  type?: LoanType;
  description?: string;
  eligibilityCriteria?: {
    minIncome?: number;
    minAge?: number;
    maxAge?: number;
    cibilScoreMin?: number;
  };
  commissionStructure?: {
    type?: CommissionType;
    value?: number;
    slabBased?: CommissionSlab[];
  };
  formSchema?: FormField[];
  isActive?: boolean;
}
