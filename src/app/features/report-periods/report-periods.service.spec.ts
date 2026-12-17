import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReportPeriodsService } from './report-periods.service';

describe('ReportPeriodsService', () => {
  let service: ReportPeriodsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReportPeriodsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists the periods of a scope', () => {
    service.list('Performance').subscribe();

    const request = http.expectOne('/api/report-periods?scope=Performance');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('creates a period', () => {
    const body = { scope: 'Dashboard', days: 15, isDefault: false } as const;
    service.create(body).subscribe();

    const request = http.expectOne('/api/report-periods');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush({});
  });

  it('updates a period', () => {
    service.update('p1', { days: 20, isDefault: true }).subscribe();

    const request = http.expectOne('/api/report-periods/p1');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ days: 20, isDefault: true });
    request.flush({});
  });

  it('deletes a period', () => {
    service.delete('p1').subscribe();

    const request = http.expectOne('/api/report-periods/p1');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
  });
});
