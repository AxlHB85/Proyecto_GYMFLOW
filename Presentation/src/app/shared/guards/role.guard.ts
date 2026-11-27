import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export function roleGuard(allowedRoles: string[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.isAuthenticated()) return router.createUrlTree(['/login']);
    const role = auth.user()?.role?.toLowerCase();
    return role && allowedRoles.some(allowed => allowed.toLowerCase() === role)
      ? true
      : router.createUrlTree(['/dashboard']);
  };
}
