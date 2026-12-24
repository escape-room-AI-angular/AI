import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rooms } from '../../services/rooms/rooms';

export const endGuardGuard: CanActivateFn = (route, state) => {
  const roomService = inject(Rooms);
  const router = inject(Router);

  if (roomService.finished()) {
    return true;
  }
  return router.createUrlTree(['/home']);
};