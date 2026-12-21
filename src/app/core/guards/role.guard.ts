import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models';
import { AuthService } from '../services/auth.service';

export function roleGuard(allowedRoles: UserRole[]): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const user = authService.currentUser();

    if (!user) {
      return router.createUrlTree(['/signin']);
    }

    if (!allowedRoles.includes(user.role)) {
      return router.createUrlTree([authService.getDefaultRouteForRole(user.role)]);
    }

    return true;
  };
}
