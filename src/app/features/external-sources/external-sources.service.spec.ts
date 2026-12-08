import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ExternalSourcesService } from './external-sources.service';

describe('ExternalSourcesService', () => {
  let http: HttpTestingController;
  let service: ExternalSourcesService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ExternalSourcesService);
  });

  afterEach(() => http.verify());

  it('requests GET /api/external-sources', () => {
    service.list().subscribe();
    const req = http.expectOne('/api/external-sources');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('uploads the file as multipart form data to POST /api/external-sources/{code}/uploads', () => {
    const file = new File(['a,b'], 'catalogo_rendimientos_2026.csv', { type: 'text/csv' });
    service.upload('conuee', file).subscribe();
    const req = http.expectOne('/api/external-sources/conuee/uploads');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('file')).toBeInstanceOf(File);
    req.flush({}, { status: 202, statusText: 'Accepted' });
  });

  it('requests GET /api/external-sources/{code}/runs/{id}', () => {
    service.getRun('conuee', 'r1').subscribe();
    const req = http.expectOne('/api/external-sources/conuee/runs/r1');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('requests the errors of a run with pagination', () => {
    service.listErrors('conuee', 'r1').subscribe();
    const req = http.expectOne(
      (request) => request.url === '/api/external-sources/conuee/runs/r1/errors',
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('pageSize')).toBe('50');
    req.flush({ items: [], page: 1, pageSize: 50, total: 0 });
  });
});
