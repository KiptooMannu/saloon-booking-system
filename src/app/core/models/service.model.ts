export interface ServiceCategory {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface SalonService {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  priceKes: number;
  durationMinutes: number;
  imageUrl?: string;
  active: boolean;
  assignedEmployeeIds: string[];
}
