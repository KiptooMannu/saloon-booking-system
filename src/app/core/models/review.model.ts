export interface Review {
  id: string;
  appointmentId: string;
  customerId: string;
  employeeId: string;
  serviceId: string;
  rating: number; // 1..5
  comment: string;
  adminResponse?: string;
  createdAt: string;
  respondedAt?: string;
}
