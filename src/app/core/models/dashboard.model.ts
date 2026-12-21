export interface PopularServiceStat {
  serviceId: string;
  serviceName: string;
  bookingsCount: number;
  percentage: number;
  revenueKes: number;
}

export interface MonthlyRevenuePoint {
  label: string;
  revenueKes: number;
  bookingsCount: number;
}

export interface DashboardSummary {
  totalAppointments: number;
  todaysAppointments: number;
  pendingBookings: number;
  completedAppointments: number;
  recordedRevenueKes: number;
  unpaidBalancesKes: number;
  activeEmployees: number;
  popularServices: PopularServiceStat[];
  monthlyRevenue: MonthlyRevenuePoint[];
}

export interface ReportSummary {
  totalRevenueKes: number;
  pendingRevenueKes: number;
  refundedRevenueKes: number;
  totalBookings: number;
  completedBookings: number;
  cancelledOrRejectedBookings: number;
  noShowBookings: number;
  conversionRatePercent: number;
  popularServices: PopularServiceStat[];
  monthlyTrend: MonthlyRevenuePoint[];
}
