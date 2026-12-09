import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SelectedCompanyService } from '../selected-company/selected-company.service';

export const companyHeaderInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) {
    return next(request);
  }

  const companyId = inject(SelectedCompanyService).companyId();
  if (companyId === null) {
    return next(request);
  }

  return next(request.clone({ setHeaders: { 'X-Company-Id': companyId } }));
};
