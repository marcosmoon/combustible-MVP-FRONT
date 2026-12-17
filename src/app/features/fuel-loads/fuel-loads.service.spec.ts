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

  it('lists with paging and no vehicle filter by default', () => {
    service.list({ page: 2, pageSize: 20 }).subscribe();
    const request = http.expectOne((r) => r.url === '/api/fuel-loads');

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('20');
    expect(request.request.params.has('vehicleId')).toBe(false);
    request.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });

  it('sends the vehicle filter when present', () => {
    service.list({ vehicleId: 'v1', page: 1, pageSize: 20 }).subscribe();
    const request = http.expectOne((r) => r.url === '/api/fuel-loads');

    expect(request.request.params.get('vehicleId')).toBe('v1');
    request.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });
});
