import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.url.includes('api.cloudinary.com')) {
    return next(req);
  }
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  const requestToSend = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
    : req;

  return next(requestToSend).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && token && error.status === 401) {
        authService.logout('/signin');
      } else if (
        error instanceof HttpErrorResponse &&
        token &&
        error.status === 403 &&
        req.url.includes('/api/admin/dashboard')
      ) {
        authService.logout('/signin');
        void router.navigate(['/signin']);
      }
      return throwError(() => error);
    }),
  );
};
