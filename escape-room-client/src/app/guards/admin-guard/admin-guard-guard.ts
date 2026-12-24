import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { LogInService } from '../../services/login/login.service';

export const adminGuard: CanActivateFn = (route, state) => {
  const loginService = inject(LogInService);
  const router = inject(Router);

  if (loginService.deatalseUser()?.isAdmin) {
    return true;
  }
  return router.createUrlTree(['/login']);
};