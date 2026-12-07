import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ConueeCatalogService } from './conuee-catalog.service';

describe('ConueeCatalogService', () => {
  let http: HttpTestingController;
  let service: ConueeCatalogService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ConueeCatalogService);
  });

  afterEach(() => http.verify());

  it('requests GET /api/conuee-catalog/versions', () => {
    service.versions().subscribe();
    const req = http.expectOne('/api/conuee-catalog/versions');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('sends only the defined params', () => {
    service.list({ page: 1, pageSize: 20 }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/conuee-catalog');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys().sort()).toEqual(['page', 'pageSize']);
    req.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('sends every filter when present, including applicable=false', () => {
    service
      .list({
        year: 2026,
        versionId: 'v1',
        search: 'nissan',
        applicable: false,
        page: 2,
        pageSize: 20,
      })
      .subscribe();
    const req = http.expectOne((r) => r.url === '/api/conuee-catalog');
    expect(req.request.params.get('year')).toBe('2026');
    expect(req.request.params.get('versionId')).toBe('v1');
    expect(req.request.params.get('search')).toBe('nissan');
    expect(req.request.params.get('applicable')).toBe('false');
    expect(req.request.params.get('page')).toBe('2');
    req.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });
});
