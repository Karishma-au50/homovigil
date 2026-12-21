export interface BloodBag {
  _id?: string;
  bloodBagId?: string;
  bloodGroup: string;
  bloodcomponent: string;
  volume?: number;
  expiryDate?: string;
  status?: 'in_stock' | 'in_testing' | 'dispatched';
  dispatchedTo?: 'testing' | 'patient' | null;
  patientId?: { firstname?: string; lastname?: string; UHID?: string; haemovigilId?: string } | string | null;
  dispatchedAt?: string;
  createdAt?: string;
}

export interface PatientOption {
  _id: string;
  label: string;
  bloodGroup?: string | null;
  uhid?: string | null;
}

export interface AuditLogEntry {
  _id: string;
  bagRef: string;
  bloodBagId: string;
  bloodGroup: string;
  bloodcomponent: string;
  action: 'REGISTERED' | 'DISPATCH_TESTING' | 'RETURN_TO_STOCK' | 'DISPATCH_PATIENT' | 'REMOVED';
  patientName?: string | null;
  patientUHID?: string | null;
  patientHaemovigilId?: string | null;
  performedByName?: string | null;
  notes?: string | null;
  createdAt: string;
}

export type StockState = 'in_stock' | 'out_of_stock';

export interface StockBucket {
  items: BloodBag[];
  page: number;
  totalCount: number;
  hasMore: boolean;
  loaded: boolean;
  loading: boolean;
  loadingMore: boolean;
  search: string;
  bloodGroup: string | null;
  sortField: string;
  sortOrder: 'asc' | 'desc';
}
