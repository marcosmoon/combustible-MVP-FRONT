import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { SelectedCompanyService } from '../selected-company/selected-company.service';
import { panelGuard } from './panel.guard';

function run(isSuperadmin: boolean, companyId: string | null) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: SessionService, useValue: { isSuperadmin: signal(isSuperadmin) } },
    ],
  });
  TestBed.inject(SelectedCompanyService).select(companyId, companyId && 'PEPSI');
  return TestBed.runInInjectionContext(() => panelGuard({} as never, {} as never));
}

describe('panelGuard', () => {
  it('sends a superadmin without company to the clients list', () => {
    const result = run(true, null);
    expect(result instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/clients');
  });

  it('lets a superadmin with a company in', () => {
    expect(run(true, 'c1')).toBe(true);
  });

  it('lets a dispatcher in', () => {
    expect(run(false, null)).toBe(true);
  });
});
