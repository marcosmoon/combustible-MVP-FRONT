import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { SessionService } from '../auth/session.service';
import { SelectedCompanyService } from '../selected-company/selected-company.service';
import { companyHeaderInterceptor } from './company-header.interceptor';

describe('companyHeaderInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let selectedCompany: SelectedCompanyService;
  const isSuperadmin = signal(true);

  beforeEach(() => {
    isSuperadmin.set(true);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([companyHeaderInterceptor])),
        provideHttpClientTesting(),
        { provide: SessionService, useValue: { isSuperadmin } },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    selectedCompany = TestBed.inject(SelectedCompanyService);
  });

  afterEach(() => controller.verify());

  it('adds the selected company to API requests', () => {
    selectedCompany.select('company-1');

    http.get('/api/my/settings').subscribe();

    const request = controller.expectOne('/api/my/settings');
    expect(request.request.headers.get('X-Company-Id')).toBe('company-1');
    request.flush({});
  });

  it('leaves API requests untouched when no company is selected', () => {
    http.get('/api/my/settings').subscribe();

    const request = controller.expectOne('/api/my/settings');
    expect(request.request.headers.has('X-Company-Id')).toBe(false);
    request.flush({});
  });

  it('does not add the header to requests outside the API', () => {
    selectedCompany.select('company-1');

    http.get('https://example.test/api/other').subscribe();

    const request = controller.expectOne('https://example.test/api/other');
    expect(request.request.headers.has('X-Company-Id')).toBe(false);
    request.flush({});
  });

  it('never sends the company header for a dispatcher', () => {
    isSuperadmin.set(false);
    selectedCompany.select('company-1');

    http.get('/api/my/settings').subscribe();

    const request = controller.expectOne('/api/my/settings');
    expect(request.request.headers.has('X-Company-Id')).toBe(false);
    request.flush({});
  });
});
