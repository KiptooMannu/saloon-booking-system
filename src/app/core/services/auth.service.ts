import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthSession,
  LoginRequest,
  RegisterRequest,
  User,
  UserRole,
} from '../models';

const SESSION_KEY = 'salonflow_auth_session_v1';

export interface BootstrapStatus {
  adminConfigured: boolean;
}

export interface ProfileUpdatePayload {
  fullName: string;
  phone: string;
  preferredEmployeeId?: string;
  preferences?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly sessionSignal = signal<AuthSession | null>(this.loadSession());

  readonly session = this.sessionSignal.asReadonly();
  readonly currentUser = computed(() => this.sessionSignal()?.user ?? null);
  readonly isAuthenticated = computed(() => !!this.sessionSignal()?.token);
  readonly currentRole = computed<UserRole | null>(() => this.sessionSignal()?.user.role ?? null);

  getBootstrapStatus(): Observable<BootstrapStatus> {
    return this.http.get<BootstrapStatus>(`${environment.apiBaseUrl}/auth/bootstrap-status`);
  }

  setupInitialAdmin(payload: RegisterRequest): Observable<AuthSession> {
    return this.http
      .post<AuthSession>(`${environment.apiBaseUrl}/auth/setup-admin`, payload)
      .pipe(tap((session) => this.setSession(session)));
  }

  login(payload: LoginRequest): Observable<AuthSession> {
    return this.http
      .post<AuthSession>(`${environment.apiBaseUrl}/auth/login`, payload)
      .pipe(tap((session) => this.setSession(session)));
  }

  registerCustomer(payload: RegisterRequest): Observable<AuthSession> {
    return this.http
      .post<AuthSession>(`${environment.apiBaseUrl}/auth/register`, payload)
      .pipe(tap((session) => this.setSession(session)));
  }

  refreshCurrentUser(): Observable<User> {
    return this.http.get<User>(`${environment.apiBaseUrl}/auth/me`).pipe(
      tap((user) => {
        const active = this.sessionSignal();
        if (active) {
          this.setSession({ ...active, user });
        }
      }),
    );
  }

  updateCurrentUserProfile(patch: ProfileUpdatePayload): Observable<User> {
    return this.http.put<User>(`${environment.apiBaseUrl}/auth/me`, patch).pipe(
      tap((updatedUser) => {
        const active = this.sessionSignal();
        if (active) {
          this.setSession({ ...active, user: updatedUser });
        }
      }),
    );
  }

  logout(redirectTo = '/signin'): void {
    this.sessionSignal.set(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(SESSION_KEY);
    }
    this.router.navigate([redirectTo]);
  }

  getDefaultRouteForRole(role: UserRole | null): string {
    switch (role) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'EMPLOYEE':
        return '/employee/schedule';
      case 'CUSTOMER':
        return '/customer/dashboard';
      default:
        return '/book-portal';
    }
  }

  getToken(): string | null {
    return this.sessionSignal()?.token ?? null;
  }

  private setSession(session: AuthSession): void {
    this.sessionSignal.set(session);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } catch {
        // Ignore storage failure
      }
    }
  }

  private loadSession(): AuthSession | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthSession;
      if (!parsed?.token || !parsed?.user?.role) return null;
      return parsed;
    } catch {
      return null;
    }
  }
}
