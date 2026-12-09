import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SelectedCompanyService } from '../selected-company/selected-company.service';
import { companyHeaderInterceptor } from './company-header.interceptor';

describe('companyHeaderInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let selectedCompany: SelectedCompanyService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([companyHeaderInterceptor])),
        provideHttpClientTesting(),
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
});
