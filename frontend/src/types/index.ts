export type UserRole = 'SUPERADMIN' | 'ADMINISTRATOR' | 'HOA_PRESIDENT' | 'NEIGHBOR';

export interface User {
  id: string;
  username: string;
  role: UserRole;
  firstName?: string;
  lastName?: string;
  neighborhood?: Neighborhood;
}

export interface Neighborhood {
  id: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  adminName?: string;
  adminEmail?: string;
  adminPhone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Neighbor {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address: string;
  familySize: number;
  numPets: number;
  neighborhoodId: string;
  neighborhood?: Neighborhood;
  createdAt: string;
  updatedAt: string;
}

export interface Rule {
  id: string;
  name: string;
  description: string;
  hasFine: boolean;
  fineAmount?: number;
  neighborhoodId: string;
  neighborhood?: Neighborhood;
  createdAt: string;
  updatedAt: string;
}

export type BulletinStatus = 'ACTIVE' | 'EXPIRED';

export interface Bulletin {
  id: string;
  title: string;
  description?: string;
  images: string[];
  phoneNumber?: string;
  date?: string;
  time?: string;
  status: BulletinStatus;
  neighborhoodId: string;
  neighborhood?: Neighborhood;
  createdAt: string;
  updatedAt: string;
}

export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'DENIED';

export interface Request {
  id: string;
  title: string;
  description: string;
  images: string[];
  phoneNumber?: string;
  date?: string;
  time?: string;
  address?: string;
  status: RequestStatus;
  response?: string;
  neighborhoodId: string;
  neighborhood?: Neighborhood;
  neighborId: string;
  neighbor?: Neighbor;
  createdAt: string;
  updatedAt: string;
}

export interface Bill {
  id: string;
  title: string;
  description?: string;
  amount: number;
  dueDate: string;
  invoiceUrl?: string;
  neighborhoods?: Array<{ neighborhood: Neighborhood }>;
  payments?: BillPayment[];
  createdAt: string;
  updatedAt: string;
}

export interface BillPayment {
  id: string;
  billId: string;
  neighborId: string;
  neighbor?: Neighbor;
  isPaid: boolean;
  evidenceUrl?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contractor {
  id: string;
  name: string;
  imageUrl?: string;
  certifications: string[];
  phone?: string;
  email?: string;
  description?: string;
  neighborhoods?: Array<{ neighborhood: Neighborhood }>;
  createdAt: string;
  updatedAt: string;
}
