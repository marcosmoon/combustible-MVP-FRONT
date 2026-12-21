import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AlertsService } from './alerts.service';

describe('AlertsService', () => {
  let http: HttpTestingController;
  let service: AlertsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(AlertsService);
  });

  afterEach(() => http.verify());

  it('lists with only the paging when there are no filters', () => {
    service.list({ page: 1, pageSize: 20 }).subscribe();
    const request = http.expectOne('/api/alerts?page=1&pageSize=20');

    expect(request.request.method).toBe('GET');
    request.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('sends every filter as a query parameter', () => {
    service
      .list({
        status: 'Open',
        severity: 'Critical',
        vehicleId: 'v1',
        from: '2026-12-01',
        to: '2026-12-15',
        page: 2,
        pageSize: 20,
      })
      .subscribe();
    const request = http.expectOne((r) => r.url === '/api/alerts');

    expect(request.request.params.get('status')).toBe('Open');
    expect(request.request.params.get('severity')).toBe('Critical');
    expect(request.request.params.get('vehicleId')).toBe('v1');
    expect(request.request.params.get('from')).toBe('2026-12-01');
    expect(request.request.params.get('to')).toBe('2026-12-15');
    expect(request.request.params.get('page')).toBe('2');
    request.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });

  it('puts the review note', () => {
    service.review('c1', { reason: 'Justified', note: 'Justificada' }).subscribe();
    const request = http.expectOne('/api/alerts/c1/review');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ reason: 'Justified', note: 'Justificada' });
    request.flush({});
  });

  it('puts the reopen without a body', () => {
    service.reopen('c1').subscribe();
    const request = http.expectOne('/api/alerts/c1/reopen');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toBeNull();
    request.flush({});
  });

  it('exports with the filters and without paging, as a file', () => {
    service.export({ status: 'Open', severity: 'Critical', page: 3, pageSize: 20 }).subscribe();
    const request = http.expectOne('/api/alerts/export?status=Open&severity=Critical');

    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['a']));
  });
});
