import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuditLogService } from './audit-log.service';

describe('AuditLogService', () => {
  let http: HttpTestingController;
  let service: AuditLogService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(AuditLogService);
  });

  afterEach(() => http.verify());

  it('lists with only the paging when there are no filters', () => {
    service.list({ page: 1, pageSize: 20 }).subscribe();
    const request = http.expectOne('/api/audit-log?page=1&pageSize=20');

    expect(request.request.method).toBe('GET');
    request.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('omits empty filters', () => {
    service
      .list({
        companyId: '',
        entityType: '',
        userName: '',
        from: '',
        to: '',
        page: 1,
        pageSize: 20,
      })
      .subscribe();
    const request = http.expectOne('/api/audit-log?page=1&pageSize=20');
    request.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('sends every filter as a query parameter', () => {
    service
      .list({
        companyId: 'c1',
        entityType: 'Vehicle',
        userName: 'ana',
        from: '2026-12-01',
        to: '2026-12-15',
        page: 3,
        pageSize: 20,
      })
      .subscribe();
    const request = http.expectOne((r) => r.url === '/api/audit-log');

    expect(request.request.params.get('companyId')).toBe('c1');
    expect(request.request.params.get('entityType')).toBe('Vehicle');
    expect(request.request.params.get('userName')).toBe('ana');
    expect(request.request.params.get('from')).toBe('2026-12-01');
    expect(request.request.params.get('to')).toBe('2026-12-15');
    expect(request.request.params.get('page')).toBe('3');
    expect(request.request.params.get('pageSize')).toBe('20');
    request.flush({ items: [], page: 3, pageSize: 20, total: 0 });
  });
});
