import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RoutesService } from './routes.service';

describe('RoutesService', () => {
  let http: HttpTestingController;
  let service: RoutesService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(RoutesService);
  });

  afterEach(() => http.verify());

  it('sends only defined list params', () => {
    service.list({ page: 1, pageSize: 20 }).subscribe();
    const bare = http.expectOne((r) => r.url === '/api/routes');
    expect(bare.request.params.keys().sort()).toEqual(['page', 'pageSize']);
    bare.flush({ items: [], page: 1, pageSize: 20, total: 0 });

    service.list({ search: 'norte', page: 2, pageSize: 20 }).subscribe();
    const full = http.expectOne((r) => r.url === '/api/routes');
    expect(full.request.params.get('search')).toBe('norte');
    full.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });

  it('requests GET /api/routes/{id}', () => {
    service.get('r1').subscribe();
    const req = http.expectOne('/api/routes/r1');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('posts the create body', () => {
    const body = {
      name: 'Norte',
      originId: 'l1',
      destinationId: 'l2',
      distanceKm: 85,
      estimatedMinutes: null,
    };
    service.create(body).subscribe();
    const req = http.expectOne('/api/routes');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('puts the update body', () => {
    const body = {
      name: 'Norte',
      originId: 'l1',
      destinationId: 'l2',
      distanceKm: 90.5,
      estimatedMinutes: 75,
    };
    service.update('r1', body).subscribe();
    const req = http.expectOne('/api/routes/r1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('puts the status body', () => {
    service.setStatus('r1', { active: false }).subscribe();
    const req = http.expectOne('/api/routes/r1/status');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ active: false });
    req.flush({});
  });
});
