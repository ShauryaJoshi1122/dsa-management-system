export type UserRole = 
  | 'super_admin' 
  | 'corporate_admin' 
  | 'branch_manager' 
  | 'dsa_agent' 
  | 'back_office';

export type Permission = 
  | 'users:view' | 'users:create' | 'users:edit' | 'users:delete'
  | 'institutions:view' | 'institutions:create' | 'institutions:edit' | 'institutions:delete'
  | 'products:view' | 'products:create' | 'products:edit' | 'products:delete'
  | 'leads:view' | 'leads:create' | 'leads:edit' | 'leads:delete' | 'leads:assign'
  | 'applications:view' | 'applications:create' | 'applications:edit' | 'applications:approve' | 'applications:reject'
  | 'commissions:view' | 'commissions:manage'
  | 'reports:view' | 'reports:export'
  | 'settings:view' | 'settings:edit';

export interface IUser {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  permissions: Permission[];
  institutionId?: string;
  branchId?: string;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  permissions?: Permission[];
  institutionId?: string;
  branchId?: string;
}

export interface IUserUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string;
  role?: UserRole;
  permissions?: Permission[];
  institutionId?: string;
  branchId?: string;
  isActive?: boolean;
}

export const DEFAULT_PERMISSIONS: Record<UserRole, Permission[]> = {
  super_admin: [
    'users:view', 'users:create', 'users:edit', 'users:delete',
    'institutions:view', 'institutions:create', 'institutions:edit', 'institutions:delete',
    'products:view', 'products:create', 'products:edit', 'products:delete',
    'leads:view', 'leads:create', 'leads:edit', 'leads:delete', 'leads:assign',
    'applications:view', 'applications:create', 'applications:edit', 'applications:approve', 'applications:reject',
    'commissions:view', 'commissions:manage',
    'reports:view', 'reports:export',
    'settings:view', 'settings:edit'
  ],
  corporate_admin: [
    'users:view', 'users:create', 'users:edit',
    'institutions:view',
    'products:view',
    'leads:view', 'leads:create', 'leads:edit', 'leads:assign',
    'applications:view', 'applications:create', 'applications:edit',
    'commissions:view',
    'reports:view', 'reports:export',
    'settings:view'
  ],
  branch_manager: [
    'users:view',
    'institutions:view',
    'products:view',
    'leads:view', 'leads:create', 'leads:edit', 'leads:assign',
    'applications:view', 'applications:create', 'applications:edit',
    'commissions:view',
    'reports:view'
  ],
  dsa_agent: [
    'leads:view', 'leads:create', 'leads:edit',
    'applications:view', 'applications:create',
    'commissions:view'
  ],
  back_office: [
    'users:view',
    'institutions:view',
    'products:view',
    'leads:view', 'leads:edit',
    'applications:view', 'applications:edit', 'applications:approve', 'applications:reject',
    'reports:view', 'reports:export'
  ]
};
