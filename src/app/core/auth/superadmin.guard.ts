import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from './session.service';

/** Routes for internal staff only; anyone else goes to the client rules. */
export const superadminGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  return session.isSuperadmin() ? true : inject(Router).parseUrl('/rules');
};
