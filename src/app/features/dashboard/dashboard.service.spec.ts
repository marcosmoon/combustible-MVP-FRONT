import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  it('gets the dashboard of the period', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);

    TestBed.inject(DashboardService).get(30).subscribe();
    const request = http.expectOne('/api/dashboard?days=30');

    expect(request.request.method).toBe('GET');
    request.flush({});
    http.verify();
  });

  it('gets the loss file of the period', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);

    TestBed.inject(DashboardService).exportLoss(30).subscribe();
    const request = http.expectOne('/api/dashboard/loss/export?days=30');

    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob());
    http.verify();
  });
});
