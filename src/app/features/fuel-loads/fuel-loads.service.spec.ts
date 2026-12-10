import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CaptureFuelLoadRequest } from './fuel-load.model';
import { FuelLoadsService } from './fuel-loads.service';

describe('FuelLoadsService', () => {
  let http: HttpTestingController;
  let service: FuelLoadsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(FuelLoadsService);
  });

  afterEach(() => http.verify());

  it('posts the capture body', () => {
    const body: CaptureFuelLoadRequest = {
      cardNumber: 'T-123',
      fuelStationId: 's1',
      loadDate: '2026-12-09',
      amount: 500,
      pricePerLiter: 25,
    };

    service.create(body).subscribe();
    const request = http.expectOne('/api/fuel-loads');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush({});
  });
});
