import type { UserRole } from '@/types/common.types';

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  allowedStampIds: string[];
  createdAt: string;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  role: UserRole;
  allowedStampIds: string[];
}
