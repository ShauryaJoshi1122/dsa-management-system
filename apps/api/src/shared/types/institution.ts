export type InstitutionType = 'bank' | 'nbfc' | 'loan_provider';

export interface IInstitution {
  _id: string;
  name: string;
  code: string;
  type: InstitutionType;
  logo?: string;
  contactInfo: {
    email: string;
    phone: string;
    address: string;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IInstitutionInput {
  name: string;
  code: string;
  type: InstitutionType;
  logo?: string;
  contactInfo: {
    email: string;
    phone: string;
    address: string;
  };
}

export interface IInstitutionUpdate {
  name?: string;
  code?: string;
  type?: InstitutionType;
  logo?: string;
  contactInfo?: {
    email?: string;
    phone?: string;
    address?: string;
  };
  isActive?: boolean;
}
