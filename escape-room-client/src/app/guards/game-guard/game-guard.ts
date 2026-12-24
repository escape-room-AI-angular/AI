import { inject } from '@angular/core/primitives/di';
import { CanActivateFn, Router } from '@angular/router';
import { LogInService } from '../../services/login/login.service';

export const gameGuard: CanActivateFn = (route, state) => {

  const loginService = inject(LogInService);
  const router = inject(Router);

  if (loginService.deatalseUser()) {
    return true;
  }
  return router.createUrlTree(['/login']);
};
