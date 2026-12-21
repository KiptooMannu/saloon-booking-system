import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    authService = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('maps roles to their default portals', () => {
    expect(authService.getDefaultRouteForRole('ADMIN')).toBe('/admin/dashboard');
    expect(authService.getDefaultRouteForRole('EMPLOYEE')).toBe('/employee/schedule');
    expect(authService.getDefaultRouteForRole('CUSTOMER')).toBe('/customer/dashboard');
  });

  it('stores a login session returned by the API', () => {
    authService.login({ email: 'user@example.com', password: 'secret' }).subscribe((session) => {
      expect(session.user.role).toBe('CUSTOMER');
      expect(authService.isAuthenticated()).toBeTrue();
    });

    const request = http.expectOne('/api/auth/login');
    request.flush({
      token: 'test-token',
      user: {
        id: 'user-1',
        fullName: 'Test User',
        email: 'user@example.com',
        phone: '',
        role: 'CUSTOMER',
        active: true,
        createdAt: '2026-01-01T00:00:00Z',
      },
    });
  });
});
