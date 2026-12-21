# SalonFlow Frontend (Angular 22 + Tailwind CSS v4)

SalonFlow is a salon, barbershop, spa, and beauty studio appointment management platform adapted from the TailAdmin Free Angular 22 template.

Dependencies have not been installed yet. Run `npm install` when you are ready to build, test, or serve the app.

## Architecture Overview

- **Angular 22** standalone components with built-in control flow (`@if`, `@for`, `@switch`).
- **Tailwind CSS v4** with SalonFlow violet/indigo `@theme` tokens in `src/styles.css`.
- **Dark Mode** (`.dark` class toggle via `ThemeService`) and **RTL Logical Layout Support** (`ms-*`, `me-*`, `start-*`, `end-*`, `text-start`, `text-end`).
- **Third-Party Libraries** (matching TailAdmin template): `@spartan-ng/brain`, `ng-apexcharts` / `apexcharts`, `@fullcalendar/angular` / `fullcalendar`, `flatpickr`.
- **Backend-Ready Data Boundary**: All services under `src/app/core/services/` expose Observable APIs matching the Spring Boot 3 REST contract (`/api/auth/*`, `/api/services`, `/api/employees`, `/api/availability`, `/api/appointments`, `/api/payments`, `/api/admin/dashboard`, `/api/admin/reports`).
- **Offline Interactive Mode**: Controlled by `environment.useMockApi = true` in `src/environments/environment.ts` and `environment.development.ts`, backed by `SalonFlowStoreService` persisted in `localStorage`.

## Routes & Portals

- **Public Storefront**: `/book-portal`
- **4-Step Guided Booking Flow**: `/book`
- **Authentication**: `/signin`, `/signup`
- **Administrator Portal** (`ADMIN`): `/admin/dashboard`, `/admin/calendar`, `/admin/services`, `/admin/employees`, `/admin/customers`, `/admin/customers/:id`, `/admin/payments`, `/admin/reports`, `/admin/reviews`, `/admin/notifications`, `/admin/settings`
- **Employee / Service Provider Portal** (`EMPLOYEE`): `/employee/schedule`, `/employee/availability`, `/employee/history`
- **Customer Portal** (`CUSTOMER`): `/customer/dashboard`, `/customer/appointments`, `/customer/profile`

## Accounts

Accounts are created and authenticated by the Spring Boot API. Configure the initial administrator through environment variables described in `backend/.env.example`; do not commit credentials.

## Setup & Verification Commands

```bash
cd C:\Users\User\Desktop\saloon
npm install
npm run build
npm test -- --watch=false
npm start
```

Open `http://localhost:4200/` after running `npm start`.

## Connecting a Spring Boot 3 Backend Later

1. Set `useMockApi: false` and `apiBaseUrl` in `src/environments/environment.ts` and `environment.development.ts`.
2. Ensure CORS allows the Angular dev origin (`http://localhost:4200`).
3. `authInterceptor` (`src/app/core/interceptors/auth.interceptor.ts`) automatically attaches `Authorization: Bearer <token>` on outgoing HTTP requests.
