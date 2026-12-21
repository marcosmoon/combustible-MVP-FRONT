import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SpendReportService } from './spend-report.service';

describe('SpendReportService', () => {
  let service: SpendReportService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SpendReportService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets the report with days and grouping', () => {
    service.get(30, 'driver').subscribe();

    const request = http.expectOne('/api/reports/spend?days=30&groupBy=driver');
    expect(request.request.method).toBe('GET');
    request.flush({});
  });

  it('downloads the export as a blob', () => {
    service.export(90, 'vehicle').subscribe();

    const request = http.expectOne('/api/reports/spend/export?days=90&groupBy=vehicle');
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['x']));
  });
});
