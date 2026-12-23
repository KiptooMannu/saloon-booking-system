import { Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';
import { AppLayoutComponent } from './layout/shell/app-layout/app-layout.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'book-portal',
    pathMatch: 'full',
  },
  // Public & Booking Storefront
  {
    path: 'book-portal',
    loadComponent: () =>
      import('./pages/public/booking-portal/booking-portal.component').then(
        (m) => m.BookingPortalComponent,
      ),
    title: 'SalonFlow - Beauty & Appointment Booking Portal',
  },
  {
    path: 'book',
    loadComponent: () =>
      import('./pages/public/book-flow/book-flow.component').then(
        (m) => m.BookFlowComponent,
      ),
    title: 'Book an Appointment | SalonFlow',
  },
  {
    path: 'track',
    loadComponent: () =>
      import('./pages/public/track-booking/track-booking.component').then(
        (m) => m.TrackBookingComponent,
      ),
    title: 'Track My Booking | SalonFlow',
  },
  // Authentication Pages
  {
    path: 'signin',
    loadComponent: () =>
      import('./pages/auth-pages/sign-in/sign-in.component').then(
        (m) => m.SignInComponent,
      ),
    title: 'Sign In | SalonFlow',
  },
  {
    path: 'signup',
    loadComponent: () =>
      import('./pages/auth-pages/sign-up/sign-up.component').then(
        (m) => m.SignUpComponent,
      ),
    title: 'Create Account | SalonFlow',
  },
  // Administrator Portal
  {
    path: 'admin',
    component: AppLayoutComponent,
    canActivate: [roleGuard(['ADMIN'])],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/admin/dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent,
          ),
        title: 'Admin Dashboard | SalonFlow',
      },
      {
        path: 'calendar',
        loadComponent: () =>
          import('./pages/admin/calendar/admin-calendar.component').then(
            (m) => m.AdminCalendarComponent,
          ),
        title: 'Appointment Calendar | SalonFlow',
      },
      {
        path: 'services',
        loadComponent: () =>
          import('./pages/admin/services/admin-services.component').then(
            (m) => m.AdminServicesComponent,
          ),
        title: 'Service Management | SalonFlow',
      },
      {
        path: 'employees',
        loadComponent: () =>
          import('./pages/admin/employees/admin-employees.component').then(
            (m) => m.AdminEmployeesComponent,
          ),
        title: 'Employee Management | SalonFlow',
      },
      {
        path: 'customers',
        loadComponent: () =>
          import('./pages/admin/customers/admin-customers.component').then(
            (m) => m.AdminCustomersComponent,
          ),
        title: 'Customer CRM | SalonFlow',
      },
      {
        path: 'customers/:id',
        loadComponent: () =>
          import('./pages/admin/customers/admin-customer-detail.component').then(
            (m) => m.AdminCustomerDetailComponent,
          ),
        title: 'Customer Profile | SalonFlow',
      },
      {
        path: 'payments',
        loadComponent: () =>
          import('./pages/admin/payments/admin-payments.component').then(
            (m) => m.AdminPaymentsComponent,
          ),
        title: 'Payments & Receipts | SalonFlow',
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./pages/admin/reports/admin-reports.component').then(
            (m) => m.AdminReportsComponent,
          ),
        title: 'Reports & Analytics | SalonFlow',
      },
      {
        path: 'reviews',
        loadComponent: () =>
          import('./pages/admin/reviews/admin-reviews.component').then(
            (m) => m.AdminReviewsComponent,
          ),
        title: 'Reviews & Feedback | SalonFlow',
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./pages/admin/notifications/admin-notifications.component').then(
            (m) => m.AdminNotificationsComponent,
          ),
        title: 'Notifications & Audit Log | SalonFlow',
      },
      {
        path: 'inbox',
        loadComponent: () =>
          import('./pages/admin/inbox/admin-inbox.component').then(
            (m) => m.AdminInboxComponent,
          ),
        title: 'Inbox & Live Chat | SalonFlow',
      },
      {
        path: 'promos',
        loadComponent: () =>
          import('./pages/admin/promos/admin-promos.component').then(
            (m) => m.AdminPromosComponent,
          ),
        title: 'Promo Codes | SalonFlow',
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./pages/admin/settings/admin-settings.component').then(
            (m) => m.AdminSettingsComponent,
          ),
        title: 'Business Settings | SalonFlow',
      },
    ],
  },
  // Employee / Service Provider Portal
  {
    path: 'employee',
    component: AppLayoutComponent,
    canActivate: [roleGuard(['EMPLOYEE'])],
    children: [
      { path: '', redirectTo: 'schedule', pathMatch: 'full' },
      {
        path: 'schedule',
        loadComponent: () =>
          import('./pages/employee/schedule/employee-schedule.component').then(
            (m) => m.EmployeeScheduleComponent,
          ),
        title: 'My Schedule | SalonFlow',
      },
      {
        path: 'availability',
        loadComponent: () =>
          import('./pages/employee/availability/employee-availability.component').then(
            (m) => m.EmployeeAvailabilityComponent,
          ),
        title: 'My Availability | SalonFlow',
      },
      {
        path: 'history',
        loadComponent: () =>
          import('./pages/employee/history/employee-history.component').then(
            (m) => m.EmployeeHistoryComponent,
          ),
        title: 'Appointment History | SalonFlow',
      },
      {
        path: 'messages',
        loadComponent: () =>
          import('./pages/shared/portal-inbox/portal-inbox.component').then(
            (m) => m.PortalInboxComponent,
          ),
        title: 'Messages | SalonFlow',
      },
    ],
  },
  // Customer Portal
  {
    path: 'customer',
    component: AppLayoutComponent,
    canActivate: [roleGuard(['CUSTOMER'])],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/customer/dashboard/customer-dashboard.component').then(
            (m) => m.CustomerDashboardComponent,
          ),
        title: 'My Dashboard | SalonFlow',
      },
      {
        path: 'appointments',
        loadComponent: () =>
          import('./pages/customer/appointments/customer-appointments.component').then(
            (m) => m.CustomerAppointmentsComponent,
          ),
        title: 'My Appointments | SalonFlow',
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/customer/profile/customer-profile.component').then(
            (m) => m.CustomerProfileComponent,
          ),
        title: 'My Profile | SalonFlow',
      },
      {
        path: 'messages',
        loadComponent: () =>
          import('./pages/shared/portal-inbox/portal-inbox.component').then(
            (m) => m.PortalInboxComponent,
          ),
        title: 'My Messages | SalonFlow',
      },
    ],
  },
  // Error fallback
  {
    path: 'error-404',
    loadComponent: () =>
      import('./pages/other-page/not-found/not-found.component').then(
        (m) => m.NotFoundComponent,
      ),
    title: 'Page Not Found | SalonFlow',
  },
  {
    path: '**',
    loadComponent: () =>
      import('./pages/other-page/not-found/not-found.component').then(
        (m) => m.NotFoundComponent,
      ),
    title: 'Page Not Found | SalonFlow',
  },
];
