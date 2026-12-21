import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TripsService } from './trips.service';

describe('TripsService', () => {
  let http: HttpTestingController;
  let service: TripsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(TripsService);
  });

  afterEach(() => http.verify());

  it('posts the rows of the file to the batch endpoint', () => {
    const rows = [{ date: '2026-12-21', driver: 'Ana', plate: 'AAA-111', route: 'Puebla' }];
    service.import(rows).subscribe();
    const request = http.expectOne('/api/assignments/batch');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ rows });
    request.flush({ imported: 1, created: 1, updated: 0, errors: [] });
  });
});
