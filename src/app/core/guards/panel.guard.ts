import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { SelectedCompanyService } from '../selected-company/selected-company.service';

/** The panel shows one company: a superadmin without a selected company lands on the clients list. */
export const panelGuard: CanActivateFn = () => {
  const needsCompany =
    inject(SessionService).isSuperadmin() && inject(SelectedCompanyService).companyId() === null;
  return needsCompany ? inject(Router).parseUrl('/clients') : true;
};
