import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { SelectedCompanyService } from '../selected-company/selected-company.service';

/** A superadmin must pick a company before opening client screens; dispatchers already have one. */
export const companyRequiredGuard: CanActivateFn = () => {
  const needsCompany =
    inject(SessionService).isSuperadmin() && inject(SelectedCompanyService).companyId() === null;
  return needsCompany ? inject(Router).parseUrl('/company-required') : true;
};
