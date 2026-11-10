export type BusinessStage =
  | 'idea' // Idea Validator
  | 'informal' // Informal Trader
  | 'registered' // Registered Entity
  | 'banked' // Banked Entity
  | 'compliant' // Compliant Operator
  | 'fundable' // Fundable Business
  | 'employing' // Employing Enterprise
  | 'scaling'; // Scaling Champion

// The real values profiles.role can hold (414_field_agent_role.sql,
// 461_agency_role.sql) -- 'smme_owner' and 'small_business' used to be
// listed here too, but neither is ever actually assigned to a user's role:
// 'smme_owner' is a StakeholderCategory (src/lib/stakeholder-management.ts)
// and 'small_business' is a businessType/businessPath choice in onboarding,
// both unrelated fields that had drifted into this type by mistake.
export type UserRole = 'trader' | 'investor' | 'municipal' | 'agency' | 'agent' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  businessName?: string;
  phone?: string;
}

export interface BusinessInfo {
  id?: string;
  certification_level?: string;
  name: string;
  owner: string;
  location: string;
  registered: boolean;
  cipcNumber: string;
  beeLevel: string;
  vatRegistered: boolean;
  established: string;
  employees: number;
  trustScore: number;
  stage: BusinessStage;
  bankAccountOpened: boolean;
  bankAccountNumber?: string;
  bankName?: string;
  monthlyRevenue: number;
  hasSLA: boolean;
  permitStatus: 'none' | 'pending' | 'approved';
  industry?: string;
  businessType?: string;
  sarsNumber?: string;
  uifNumber?: string;
  coidaNumber?: string;
  coursesFinished?: number;
  cipcStatus?: 'verified' | 'registered' | 'pending' | 'expired' | 'deregistered' | 'unregistered' | string;
  sarsStatus?: 'compliant' | 'active' | 'pending' | 'non_compliant' | 'expired' | 'unregistered' | string;
  cipc_verified?: boolean;
  sars_active?: boolean;
  hasActiveCertificate?: boolean;
}

export interface SaleItem {
  id: string;
  item: string;
  quantity: number;
  price: number;
  cost: number;
  time: string;
  type: string;
  date: string;
}

export interface InventoryItem {
  id: string;
  item: string;
  stock: number;
  minStock: number;
  unit: string;
  cost: number;
  price: number;
  category: string;
}

export interface Supplier {
  id: string;
  name: string;
  distance: string;
  minOrder: number;
  deliveryTime: string;
  rating: number;
}

export interface WholesaleItem {
  id: string;
  item: string;
  supplier: string;
  price: number; // Wholesaler price
  costPerUnit: number;
  category: string;
  packSize: string;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  stage: BusinessStage;
  rewardValue: number;
  isCompleted: boolean;
  actionLabel: string;
  type: 'compliance' | 'growth' | 'finance';
}

export interface SLAContract {
  id: string;
  partnerName: string;
  type: 'Delivery' | 'Bulk Supply' | 'Store Rental';
  slaParameters: string;
  status: 'active' | 'pending_review' | 'escalated';
  lastAuditTime: string;
}

export interface SavedCourse {
  id: string;
  title: string;
  category: 'Compliance' | 'Finance' | 'Wholesale logistics' | 'Marketing';
  completed: boolean;
  duration: string;
}

export interface BookkeepingEntry {
  id: string;
  date: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
}
