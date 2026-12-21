export interface Customer {
  id: string;
  userId?: string | null;
  fullName: string;
  phone: string;
  email: string | null;
  avatarUrl?: string;
  registrationDate: string;
  preferredEmployeeId?: string | null;
  preferences: string;
  internalNotes: string;
  isWalkInOnly?: boolean;
}
