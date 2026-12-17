import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LocationsService } from './locations.service';

describe('LocationsService', () => {
  let http: HttpTestingController;
  let service: LocationsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(LocationsService);
  });

  afterEach(() => http.verify());

  it('sends only defined list params', () => {
    service.list({ page: 1, pageSize: 20 }).subscribe();
    const bare = http.expectOne((r) => r.url === '/api/locations');
    expect(bare.request.params.keys().sort()).toEqual(['page', 'pageSize']);
    bare.flush({ items: [], page: 1, pageSize: 20, total: 0 });

    service.list({ search: 'mty', activeOnly: true, page: 2, pageSize: 100 }).subscribe();
    const full = http.expectOne((r) => r.url === '/api/locations');
    expect(full.request.params.get('search')).toBe('mty');
    expect(full.request.params.get('activeOnly')).toBe('true');
    expect(full.request.params.get('pageSize')).toBe('100');
    full.flush({ items: [], page: 2, pageSize: 100, total: 0 });
  });

  it('requests GET /api/locations/{id}', () => {
    service.get('l1').subscribe();
    const req = http.expectOne('/api/locations/l1');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('posts the create body', () => {
    const body = { name: 'Planta', state: 'NL', municipality: null, address: null };
    service.create(body).subscribe();
    const req = http.expectOne('/api/locations');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('puts the update body', () => {
    const body = { name: 'Planta', state: null, municipality: 'Apodaca', address: 'Calle 1' };
    service.update('l1', body).subscribe();
    const req = http.expectOne('/api/locations/l1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('puts the status body', () => {
    service.setStatus('l1', { active: false }).subscribe();
    const req = http.expectOne('/api/locations/l1/status');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ active: false });
    req.flush({});
  });
});
