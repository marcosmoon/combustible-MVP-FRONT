import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SessionService } from '../auth/session.service';
import { SelectedCompanyService } from '../selected-company/selected-company.service';

/** Only a superadmin chooses the company; a dispatcher's company comes from the API. */

export const companyHeaderInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/') || !inject(SessionService).isSuperadmin()) {
    return next(request);
  }

  const companyId = inject(SelectedCompanyService).companyId();
  if (companyId === null) {
    return next(request);
  }

  return next(request.clone({ setHeaders: { 'X-Company-Id': companyId } }));
};
