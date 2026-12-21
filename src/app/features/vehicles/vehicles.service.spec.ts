import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { VehiclesService } from './vehicles.service';

describe('VehiclesService', () => {
  let http: HttpTestingController;
  let service: VehiclesService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(VehiclesService);
  });

  afterEach(() => http.verify());

  it('sends only defined list params', () => {
    service.list({ page: 1, pageSize: 20 }).subscribe();
    const bare = http.expectOne((r) => r.url === '/api/vehicles');
    expect(bare.request.params.keys().sort()).toEqual(['page', 'pageSize']);
    bare.flush({ items: [], page: 1, pageSize: 20, total: 0 });

    service.list({ search: 'abc', page: 2, pageSize: 20 }).subscribe();
    const full = http.expectOne((r) => r.url === '/api/vehicles');
    expect(full.request.params.get('search')).toBe('abc');
    full.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });

  it('requests GET /api/vehicles/{id}', () => {
    service.get('v1').subscribe();
    const req = http.expectOne('/api/vehicles/v1');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('posts the create body', () => {
    const body = { plate: 'ABC-123', vehicleModelId: 'm1' };
    service.create(body).subscribe();
    const req = http.expectOne('/api/vehicles');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('puts the update body', () => {
    const body = { tankLiters: 55, combinedKmPerLiter: 12.5, kmPerDay: 85 };
    service.update('v1', body).subscribe();
    const req = http.expectOne('/api/vehicles/v1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('puts the status body', () => {
    service.setStatus('v1', { active: false }).subscribe();
    const req = http.expectOne('/api/vehicles/v1/status');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ active: false });
    req.flush({});
  });

  it('gets the performance of the period', () => {
    service.performance(90).subscribe();
    const req = http.expectOne('/api/vehicles/performance?days=90');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('posts the rows of the file to the batch endpoint with the apply flag', () => {
    const rows = [
      {
        plate: 'ABC-123',
        brand: 'Nissan',
        model: 'Versa',
        year: 2024,
        fuelType: null,
        tankLiters: null,
        kmPerLiter: null,
        kmPerDay: null,
      },
    ];
    service.import(rows, false).subscribe();
    const request = http.expectOne('/api/vehicles/batch');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ rows, apply: false });
    request.flush({ applied: false, created: 1, updated: 0, errors: [] });
  });

  it('exports the performance of the period as a file', () => {
    service.exportPerformance(30).subscribe();
    const request = http.expectOne('/api/vehicles/performance/export?days=30');

    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['a']));
  });
});
